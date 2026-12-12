\set ON_ERROR_STOP on
-- Run only on the dedicated, disposable database, with synthetic accounts.
DO $$ BEGIN
  IF current_database() <> 'pazo_push_journey_test' THEN RAISE EXCEPTION 'Disposable push journey database required'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role; END IF;
END $$;
CREATE SCHEMA auth;
CREATE SCHEMA marketing_private;
CREATE SCHEMA admin_private;
CREATE TABLE auth.users (id uuid PRIMARY KEY, email_confirmed_at timestamptz, is_anonymous boolean NOT NULL DEFAULT false,
  raw_app_meta_data jsonb NOT NULL DEFAULT '{}', raw_user_meta_data jsonb NOT NULL DEFAULT '{}');
CREATE TABLE admin_private.admin_grants (user_id uuid PRIMARY KEY REFERENCES auth.users);
CREATE TABLE public.pets (id uuid PRIMARY KEY, owner_id uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE);
CREATE TABLE marketing_private.behavior_suppression (owner_id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('request.jwt.claim.sub',true),'')::uuid;
$$;
CREATE FUNCTION public.pazo_is_admin() RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
  SELECT EXISTS (SELECT 1 FROM admin_private.admin_grants WHERE user_id=auth.uid());
$$;
CREATE FUNCTION public.pazo_maintenance_data_allowed() RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT true; $$;
CREATE FUNCTION marketing_private.is_reporting_owner(owner uuid) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM auth.users WHERE id=owner AND raw_app_meta_data->>'pazo_marketing_qa' IS DISTINCT FROM 'true')
    AND NOT EXISTS (SELECT 1 FROM admin_private.admin_grants WHERE user_id=owner);
$$;
-- Shape of the hosted administrator projection that the migration extends.
CREATE FUNCTION admin_private.signup_summary_v1(p_user_ids uuid[]) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT jsonb_object_agg(a.id, jsonb_build_object('confirmed', a.confirmed, 'signed_in', a.signed_in))
  FROM (SELECT id, email_confirmed_at IS NOT NULL AS confirmed, true AS signed_in FROM auth.users WHERE id = ANY(p_user_ids)) a;
$$;

\ir ../migrations/20261211120000_pazo_push_journey.sql

-- 1 real, 2 real with pet, 3 QA, 4 admin, 5 unconfirmed, 6 anonymous.
INSERT INTO auth.users(id,email_confirmed_at,is_anonymous,raw_app_meta_data) VALUES
  ('00000000-0000-0000-0000-000000000001',now(),false,'{}'),
  ('00000000-0000-0000-0000-000000000002',now(),false,'{}'),
  ('00000000-0000-0000-0000-000000000003',now(),false,'{"pazo_marketing_qa":true}'),
  ('00000000-0000-0000-0000-000000000004',now(),false,'{}'),
  ('00000000-0000-0000-0000-000000000005',NULL,false,'{}'),
  ('00000000-0000-0000-0000-000000000006',now(),true,'{}');
INSERT INTO admin_private.admin_grants VALUES ('00000000-0000-0000-0000-000000000004');
INSERT INTO public.pets VALUES
  ('10000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000003');

DO $$ BEGIN
  IF has_function_privilege('anon','public.pazo_push_journey_record(text,text,text,uuid)','EXECUTE')
    OR has_function_privilege('anon','public.pazo_admin_push_journey_summary()','EXECUTE')
    OR has_function_privilege('authenticated','push_journey_private.store(uuid,text,text,text,uuid)','EXECUTE')
    OR has_function_privilege('authenticated','push_journey_private.account_state(uuid)','EXECUTE')
    OR has_table_privilege('authenticated','push_journey_private.steps','SELECT,INSERT,UPDATE,DELETE')
    OR has_table_privilege('service_role','push_journey_private.steps','SELECT,INSERT,UPDATE,DELETE') THEN
    RAISE EXCEPTION 'Client privilege too broad';
  END IF;
END $$;

-- Gate off: nothing is stored, and the signup input still leaves Auth metadata.
INSERT INTO auth.users(id,raw_user_meta_data) VALUES ('00000000-0000-0000-0000-000000000007','{"pazo_push_signup":"in_app_browser","keep":"x"}');
DO $$ BEGIN
  IF (SELECT raw_user_meta_data FROM auth.users WHERE id='00000000-0000-0000-0000-000000000007') <> '{"keep":"x"}'::jsonb THEN
    RAISE EXCEPTION 'Signup input stayed in Auth metadata';
  END IF;
END $$;
SET ROLE authenticated;
SET "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000001';
DO $$ BEGIN
  IF public.pazo_push_journey_record('device','','prompt') THEN RAISE EXCEPTION 'Off gate recorded a step'; END IF;
  BEGIN
    PERFORM public.pazo_admin_push_journey_summary();
    RAISE EXCEPTION 'Non-admin received the summary';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
SET "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000004';
DO $$ BEGIN
  IF public.pazo_admin_push_journey_summary() <> '{"enabled":false}'::jsonb THEN RAISE EXCEPTION 'Off gate summary leaked'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM push_journey_private.steps) THEN RAISE EXCEPTION 'Off gate stored data'; END IF;
END $$;

UPDATE push_journey_private.collection_gate SET enabled=true;

-- Signup category through Auth metadata; invalid values and anonymous rows are dropped.
INSERT INTO auth.users(id,raw_user_meta_data) VALUES
  ('00000000-0000-0000-0000-000000000008','{"pazo_push_signup":"in_app_browser"}'),
  ('00000000-0000-0000-0000-000000000009','{"pazo_push_signup":"Mozilla/5.0 Instagram"}');
INSERT INTO auth.users(id,is_anonymous,raw_user_meta_data) VALUES
  ('00000000-0000-0000-0000-000000000010',true,'{"pazo_push_signup":"available"}');
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM auth.users WHERE raw_user_meta_data ? 'pazo_push_signup') THEN RAISE EXCEPTION 'Signup input kept'; END IF;
  IF (SELECT count(*) FROM push_journey_private.steps) <> 1
    OR NOT EXISTS (SELECT 1 FROM push_journey_private.steps WHERE owner_id='00000000-0000-0000-0000-000000000008'
      AND step='signup' AND outcome='in_app_browser') THEN
    RAISE EXCEPTION 'Signup category not stored exactly once';
  END IF;
END $$;
UPDATE auth.users SET email_confirmed_at=now() WHERE id='00000000-0000-0000-0000-000000000008';

SET ROLE authenticated;
SET "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000008';
DO $$ BEGIN
  IF NOT public.pazo_push_journey_record('device','','in_app_browser') THEN RAISE EXCEPTION 'Device step refused'; END IF;
END $$;
-- Later, in a normal browser: the latest device state is the one that counts.
DO $$ BEGIN
  PERFORM pg_sleep(0.01);
  IF NOT public.pazo_push_journey_record('device','','subscribed') THEN RAISE EXCEPTION 'Device step refused'; END IF;
  IF NOT public.pazo_push_journey_record('signup_permission',NULL,'granted') THEN RAISE EXCEPTION 'Null context refused'; END IF;
END $$;

SET "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000002';
DO $$ BEGIN
  IF NOT public.pazo_push_journey_record('offer','care','shown') THEN RAISE EXCEPTION 'Offer refused'; END IF;
  IF NOT public.pazo_push_journey_record('offer','care','shown') THEN RAISE EXCEPTION 'Repeat refused'; END IF;
  IF NOT public.pazo_push_journey_record('care_suggestion','first_pet','shown','10000000-0000-0000-0000-000000000002') THEN
    RAISE EXCEPTION 'Own pet refused';
  END IF;
  IF NOT public.pazo_push_journey_record('social_exit','','opened')
    OR NOT public.pazo_push_journey_record('offer','home','shown') THEN
    RAISE EXCEPTION 'Steps 2-3 refused';
  END IF;
  -- Closed categories, owned pets and required pets only.
  IF public.pazo_push_journey_record('offer','care','opened_settings')
    OR public.pazo_push_journey_record('device','care','prompt')
    OR public.pazo_push_journey_record('offer','feed','shown')
    OR public.pazo_push_journey_record('social_exit','','tapped')
    OR public.pazo_push_journey_record('social_exit','home','opened')
    OR public.pazo_push_journey_record('care_suggestion','first_pet','shown')
    OR public.pazo_push_journey_record('care_suggestion','first_pet','started','10000000-0000-0000-0000-000000000003') THEN
    RAISE EXCEPTION 'Invalid step accepted';
  END IF;
END $$;

-- Unconfirmed and anonymous accounts are not recorded.
SET "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000005';
DO $$ BEGIN IF public.pazo_push_journey_record('device','','prompt') THEN RAISE EXCEPTION 'Unconfirmed recorded'; END IF; END $$;
SET "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000006';
DO $$ BEGIN IF public.pazo_push_journey_record('device','','prompt') THEN RAISE EXCEPTION 'Anonymous recorded'; END IF; END $$;

-- QA and admin accounts are stored but kept out of the figures.
SET "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000003';
DO $$ BEGIN IF NOT public.pazo_push_journey_record('device','','denied') THEN RAISE EXCEPTION 'QA refused'; END IF; END $$;
RESET ROLE;

DO $$ BEGIN
  IF (SELECT times FROM push_journey_private.steps WHERE owner_id='00000000-0000-0000-0000-000000000002' AND step='offer' AND context='care') <> 2 THEN
    RAISE EXCEPTION 'Repeat not counted on one row';
  END IF;
END $$;

SET ROLE authenticated;
SET "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000004';
DO $$
DECLARE summary jsonb := public.pazo_admin_push_journey_summary();
BEGIN
  IF summary->>'accounts' <> '2' OR summary->>'left_social_browser' <> '1'
    OR (summary->'device_now'->>'subscribed') IS DISTINCT FROM '1'
    OR summary->'device_now' ? 'denied'
    OR jsonb_array_length(summary->'steps') <> 6
    OR NOT summary->'steps' @> '[{"step":"social_exit","outcome":"opened","accounts":1},{"step":"offer","context":"home","outcome":"shown","accounts":1}]' THEN
    RAISE EXCEPTION 'Unexpected summary: %', summary;
  END IF;
END $$;
RESET ROLE;
DO $$
DECLARE projection jsonb := admin_private.signup_summary_v1(ARRAY['00000000-0000-0000-0000-000000000008'::uuid]);
BEGIN
  IF projection->'00000000-0000-0000-0000-000000000008'->'push_state'->>'signup' <> 'in_app_browser'
    OR projection->'00000000-0000-0000-0000-000000000008'->'push_state'->>'device' <> 'subscribed' THEN
    RAISE EXCEPTION 'Unexpected account projection: %', projection;
  END IF;
END $$;
RESET ROLE;

-- Pet deletion keeps the account step; withdrawal and account deletion remove everything.
DELETE FROM public.pets WHERE id='10000000-0000-0000-0000-000000000002';
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM push_journey_private.steps WHERE owner_id='00000000-0000-0000-0000-000000000002'
    AND step='care_suggestion' AND pet_id IS NULL) THEN RAISE EXCEPTION 'Pet deletion lost the step'; END IF;
END $$;
INSERT INTO marketing_private.behavior_suppression VALUES ('00000000-0000-0000-0000-000000000002');
SET ROLE authenticated;
SET "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000002';
DO $$ BEGIN IF public.pazo_push_journey_record('device','','prompt') THEN RAISE EXCEPTION 'Withdrawn account recorded'; END IF; END $$;
RESET ROLE;
DELETE FROM auth.users WHERE id='00000000-0000-0000-0000-000000000008';
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM push_journey_private.steps WHERE owner_id IN
    ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000008')) THEN
    RAISE EXCEPTION 'Withdrawn or deleted account kept steps';
  END IF;
END $$;

\echo 'Push journey: PASS'
