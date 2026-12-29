-- Back to Raw v2.6 Migration (0021)
-- Expand notification_logs.event_type CHECK constraint to include 'session_reinvite'

do $$
declare
  v_con text;
begin
  for v_con in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'notification_logs'
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) like '%event_type%'
  loop
    execute format('alter table public.notification_logs drop constraint if exists %I', v_con);
  end loop;
end $$;

alter table public.notification_logs
  add constraint notification_logs_event_type_check
  check (
    event_type in (
      'registration_confirmed',
      'registration_pending',
      'host_new_applicant',
      'status_approved',
      'status_cancelled',
      'dday_reminder',
      'host_notice',
      'session_reinvite'
    )
  );
