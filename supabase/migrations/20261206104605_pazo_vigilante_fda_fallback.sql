-- FDA's public RSS can reject Edge egress (401) while accepting pg_net.
-- One outstanding GET; URL and headers are fixed, with no user data or secrets.
create table vigilante_private.fda_request (
 singleton boolean primary key default true check(singleton),
 request_id bigint,
 requested_at timestamptz
);
alter table vigilante_private.fda_request enable row level security;
alter table vigilante_private.fda_request force row level security;
revoke all on vigilante_private.fda_request from public, anon, authenticated, service_role;
insert into vigilante_private.fda_request(singleton) values(true);

create function public.pazo_vigilante_fda_feed() returns jsonb
language plpgsql security definer set search_path='' as $fn$
declare
 v_request vigilante_private.fda_request%rowtype;
 v_response net._http_response%rowtype;
 v_id bigint;
begin
 if not coalesce((select enabled from vigilante_private.settings),false)
    or not coalesce((select enabled from vigilante_private.sources where key='fda_recalls'),false) then
  return jsonb_build_object('pending',true);
 end if;
 select * into strict v_request from vigilante_private.fda_request where singleton for update;
 if v_request.request_id is not null then
  select * into v_response from net._http_response where id=v_request.request_id;
  if found then
   update vigilante_private.fda_request set request_id=null,requested_at=null where singleton;
   if v_request.requested_at<now()-interval '30 minutes' then
    return jsonb_build_object('status',504);
   end if;
   if v_response.timed_out or v_response.error_msg is not null then
    return jsonb_build_object('status',504);
   end if;
   if v_response.status_code<>200 or v_response.status_code is null then
    return jsonb_build_object('status',coalesce(v_response.status_code,502));
   end if;
   if v_response.content is null or octet_length(v_response.content)>1000000 then
    return jsonb_build_object('status',502);
   end if;
   return jsonb_build_object('status',200,'body',v_response.content);
  end if;
  if v_request.requested_at>now()-interval '2 minutes' then
   return jsonb_build_object('pending',true);
  end if;
  -- A missing/expired pg_net response is a failure, never a healthy empty feed.
  update vigilante_private.fda_request set request_id=null,requested_at=null where singleton;
  return jsonb_build_object('status',504);
 end if;
 v_id := net.http_get(
  url:='https://www.fda.gov/about-fda/contact-fda/stay-informed/rss-feeds/recalls/rss.xml',
  headers:='{"accept":"application/rss+xml","user-agent":"PAZO-Vigilante/1.0 (appdigital.corp@gmail.com)"}'::jsonb,
  timeout_milliseconds:=15000);
 update vigilante_private.fda_request set request_id=v_id,requested_at=now() where singleton;
 return jsonb_build_object('pending',true);
end
$fn$;
revoke all on function public.pazo_vigilante_fda_feed() from public, anon, authenticated;
grant execute on function public.pazo_vigilante_fda_feed() to service_role;
