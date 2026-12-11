BEGIN;
SET LOCAL lock_timeout='5s';

-- Paso 1 de docs/reatraccion/HOJA_DE_RUTA_ALCANCE_AVISOS_20261208.md.
-- Where alerts get lost, per account and pet. Decided by the PO on 2026-12-08 and
-- 2026-12-11: kept while the account exists (no 14-day window), closed categories
-- only, deleted with the account, never sent to third parties, and not recorded for
-- anyone who withdrew measurement (the browser also checks GPC and the local control).

CREATE SCHEMA push_journey_private;
REVOKE ALL ON SCHEMA push_journey_private FROM PUBLIC, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA push_journey_private TO authenticated;

CREATE TABLE push_journey_private.collection_gate (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  enabled boolean NOT NULL DEFAULT false
);
INSERT INTO push_journey_private.collection_gate DEFAULT VALUES;

-- The only accepted combinations. Anything else is refused before it is stored.
CREATE FUNCTION push_journey_private.valid_step(p_step text, p_context text, p_outcome text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path='' AS $$
  SELECT CASE p_step
    WHEN 'signup' THEN p_context = '' AND p_outcome IN ('in_app_browser','ios_needs_install','unsupported','denied','available')
    WHEN 'signup_permission' THEN p_context = '' AND p_outcome IN ('granted','denied','dismissed')
    WHEN 'device' THEN p_context = '' AND p_outcome IN ('in_app_browser','ios_needs_install','unsupported','denied',
      'prompt','subscribed','granted_not_subscribed','turned_off')
    WHEN 'offer' THEN p_context IN ('care','lost_alert','bell','home') AND p_outcome IN ('shown','tapped','active','dismissed','failed')
    WHEN 'care_suggestion' THEN p_context = 'first_pet' AND p_outcome IN ('shown','started','dismissed')
    -- Paso 2: el salto automático desde Instagram/Facebook a Chrome o Safari.
    WHEN 'social_exit' THEN p_context = '' AND p_outcome IN ('opened','stayed')
    ELSE false END;
$$;

-- One row per account and step result: when it first and last happened, and how often.
CREATE TABLE push_journey_private.steps (
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  step text NOT NULL,
  context text NOT NULL DEFAULT '',
  outcome text NOT NULL,
  pet_id uuid REFERENCES public.pets(id) ON DELETE SET NULL,
  first_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  last_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  times integer NOT NULL DEFAULT 1 CHECK (times BETWEEN 1 AND 1000000),
  PRIMARY KEY (owner_id, step, context, outcome),
  CHECK (push_journey_private.valid_step(step, context, outcome))
);
CREATE INDEX pazo_push_journey_pet ON push_journey_private.steps(pet_id) WHERE pet_id IS NOT NULL;

ALTER TABLE push_journey_private.collection_gate ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_journey_private.collection_gate FORCE ROW LEVEL SECURITY;
ALTER TABLE push_journey_private.steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_journey_private.steps FORCE ROW LEVEL SECURITY;
REVOKE ALL ON push_journey_private.collection_gate, push_journey_private.steps FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION push_journey_private.enabled() RETURNS boolean
LANGUAGE sql STABLE SET search_path='' AS $$
  SELECT EXISTS (SELECT 1 FROM push_journey_private.collection_gate WHERE singleton AND enabled);
$$;

CREATE FUNCTION push_journey_private.store(p_owner uuid, p_step text, p_context text, p_outcome text, p_pet uuid)
RETURNS void LANGUAGE sql SET search_path='' AS $$
  INSERT INTO push_journey_private.steps AS s(owner_id, step, context, outcome, pet_id)
  VALUES (p_owner, p_step, p_context, p_outcome, p_pet)
  ON CONFLICT (owner_id, step, context, outcome) DO UPDATE
    SET last_at = statement_timestamp(), times = least(s.times + 1, 1000000), pet_id = coalesce(excluded.pet_id, s.pet_id);
$$;

CREATE FUNCTION push_journey_private.record(p_step text, p_context text, p_outcome text, p_pet_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  owner uuid := auth.uid();
  v_context text := coalesce(p_context, '');
BEGIN
  IF owner IS NULL OR NOT push_journey_private.enabled()
     OR NOT public.pazo_maintenance_data_allowed()
     OR NOT coalesce(push_journey_private.valid_step(p_step, v_context, p_outcome), false)
     OR (p_step = 'care_suggestion' AND p_pet_id IS NULL)
     OR NOT EXISTS (SELECT 1 FROM auth.users WHERE id = owner AND email_confirmed_at IS NOT NULL AND NOT is_anonymous)
     OR EXISTS (SELECT 1 FROM marketing_private.behavior_suppression WHERE owner_id = owner)
     OR (p_pet_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.pets WHERE id = p_pet_id AND owner_id = owner)) THEN
    RETURN false;
  END IF;
  PERFORM push_journey_private.store(owner, p_step, v_context, p_outcome, p_pet_id);
  RETURN true;
END;
$$;

-- Email signup: the browser sends only a closed category in Auth metadata, which is
-- removed at once. Only the private row may persist.
CREATE FUNCTION push_journey_private.stage_signup() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET lock_timeout='200ms' AS $$
DECLARE
  supplied text := NEW.raw_user_meta_data->>'pazo_push_signup';
BEGIN
  UPDATE auth.users SET raw_user_meta_data = raw_user_meta_data - 'pazo_push_signup' WHERE id = NEW.id;
  BEGIN
    IF push_journey_private.enabled() AND NOT NEW.is_anonymous
       AND coalesce(push_journey_private.valid_step('signup', '', supplied), false) THEN
      PERFORM push_journey_private.store(NEW.id, 'signup', '', supplied, NULL);
    END IF;
  EXCEPTION WHEN OTHERS THEN
    -- Optional measurement must never prevent a signup.
    NULL;
  END;
  RETURN NEW;
END;
$$;
CREATE TRIGGER pazo_stage_push_journey_signup AFTER INSERT ON auth.users
  FOR EACH ROW WHEN (NEW.raw_user_meta_data ? 'pazo_push_signup')
  EXECUTE FUNCTION push_journey_private.stage_signup();

-- Withdrawing measurement also removes what was already kept.
CREATE FUNCTION push_journey_private.forget_suppressed() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  DELETE FROM push_journey_private.steps WHERE owner_id = NEW.owner_id;
  RETURN NEW;
END;
$$;
CREATE TRIGGER pazo_push_journey_forget AFTER INSERT ON marketing_private.behavior_suppression
  FOR EACH ROW EXECUTE FUNCTION push_journey_private.forget_suppressed();

-- Administration: where accounts are lost on the way to alerts. Counts are of accounts.
CREATE FUNCTION push_journey_private.summary() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.pazo_is_admin() THEN
    RAISE EXCEPTION 'Administrator required' USING ERRCODE = '42501';
  END IF;
  IF NOT push_journey_private.enabled() THEN RETURN jsonb_build_object('enabled', false); END IF;
  RETURN (
    WITH s AS (
      SELECT * FROM push_journey_private.steps WHERE marketing_private.is_reporting_owner(owner_id)
    ), latest_device AS (
      SELECT DISTINCT ON (owner_id) owner_id, outcome FROM s WHERE step = 'device' ORDER BY owner_id, last_at DESC, outcome
    ), counted AS (
      SELECT step, context, outcome, count(DISTINCT owner_id) AS accounts FROM s
      WHERE step IN ('signup', 'signup_permission', 'offer', 'care_suggestion', 'social_exit') GROUP BY step, context, outcome
    )
    SELECT jsonb_build_object(
      'enabled', true,
      'accounts', (SELECT count(DISTINCT owner_id) FROM s),
      'steps', coalesce((SELECT jsonb_agg(jsonb_build_object('step', step, 'context', context, 'outcome', outcome, 'accounts', accounts)
        ORDER BY step, context, outcome) FROM counted), '[]'::jsonb),
      'device_now', coalesce((SELECT jsonb_object_agg(outcome, accounts) FROM
        (SELECT outcome, count(*) AS accounts FROM latest_device GROUP BY outcome) d), '{}'::jsonb),
      'left_social_browser', (SELECT count(DISTINCT a.owner_id) FROM s a JOIN s b ON b.owner_id = a.owner_id
        WHERE a.step = 'signup' AND a.outcome = 'in_app_browser' AND b.step = 'device' AND b.outcome <> 'in_app_browser')
    )
  );
END;
$$;

-- Per account, next to the sign-up details in Administration → Users.
CREATE FUNCTION push_journey_private.account_state(p_owner uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT CASE WHEN push_journey_private.enabled() THEN jsonb_build_object(
    'signup', (SELECT outcome FROM push_journey_private.steps WHERE owner_id = p_owner AND step = 'signup' ORDER BY last_at DESC LIMIT 1),
    'device', (SELECT outcome FROM push_journey_private.steps WHERE owner_id = p_owner AND step = 'device' ORDER BY last_at DESC, outcome LIMIT 1)
  ) END;
$$;

DO $migration$
DECLARE
  definition text := pg_get_functiondef('admin_private.signup_summary_v1(uuid[])'::regprocedure);
  marker text := $mark$'confirmed', a.confirmed, 'signed_in', a.signed_in$mark$;
BEGIN
  IF length(definition) - length(replace(definition, marker, '')) <> length(marker) THEN
    RAISE EXCEPTION 'Unexpected administrator signup projection';
  END IF;
  EXECUTE replace(definition, marker, marker || $extension$,
     'push_state', push_journey_private.account_state(a.id)$extension$);
END;
$migration$;

CREATE FUNCTION public.pazo_push_journey_record(p_step text, p_context text, p_outcome text, p_pet_id uuid DEFAULT NULL)
RETURNS boolean LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$
  SELECT push_journey_private.record(p_step, p_context, p_outcome, p_pet_id);
$$;
CREATE FUNCTION public.pazo_admin_push_journey_summary()
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
  SELECT push_journey_private.summary();
$$;

REVOKE ALL ON FUNCTION push_journey_private.valid_step(text,text,text), push_journey_private.enabled(),
  push_journey_private.store(uuid,text,text,text,uuid), push_journey_private.record(text,text,text,uuid),
  push_journey_private.stage_signup(), push_journey_private.forget_suppressed(), push_journey_private.summary(),
  push_journey_private.account_state(uuid), public.pazo_push_journey_record(text,text,text,uuid),
  public.pazo_admin_push_journey_summary() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION push_journey_private.record(text,text,text,uuid), push_journey_private.summary(),
  public.pazo_push_journey_record(text,text,text,uuid), public.pazo_admin_push_journey_summary() TO authenticated;

COMMIT;
