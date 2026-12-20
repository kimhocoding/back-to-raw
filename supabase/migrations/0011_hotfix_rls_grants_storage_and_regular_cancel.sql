-- ============================================================================
-- Back to Raw — Migration 0011: Hotfix RLS Helper Grants, Storage UPDATE RLS,
-- and Regular Session Cancellation Deadline Rollover
-- ============================================================================

-- 1. [P0] Restore authenticated EXECUTE grants on RLS helper functions
--    (Keep anon revoked for least-privilege security)
revoke execute on function public.is_session_owner(uuid, uuid) from anon;
revoke execute on function public.is_session_manager(uuid, uuid) from anon;
revoke execute on function public.is_session_staff(uuid, uuid) from anon;

grant execute on function public.is_session_owner(uuid, uuid) to authenticated;
grant execute on function public.is_session_manager(uuid, uuid) to authenticated;
grant execute on function public.is_session_staff(uuid, uuid) to authenticated;

-- 2. [P1] Add Storage UPDATE RLS policy for posters bucket (own folder only)
drop policy if exists "posters_authenticated_update_own" on storage.objects;
create policy "posters_authenticated_update_own"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'posters'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'posters'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

-- 3. [P1] Fix cancel_my_registration deadline calculation for regular recurring sessions
create or replace function public.cancel_my_registration(p_registration_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_reg public.registrations%rowtype;
  v_session public.sessions%rowtype;
  v_next public.registrations%rowtype;
  v_effective_start timestamptz;
  v_guard integer := 0;
  v_promoted_name text := null;
  v_promoted_status text := null;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'message', '로그인이 필요합니다.');
  end if;

  select * into v_reg from public.registrations where id = p_registration_id for update;
  if not found or v_reg.user_id <> v_uid then
    return jsonb_build_object('ok', false, 'message', '취소할 신청 내역을 찾을 수 없습니다.');
  end if;

  select * into v_session from public.sessions where id = v_reg.session_id;

  -- Compute effective start timestamp (roll forward weekly for regular recurring sessions)
  if v_session.schedule_type = 'regular' then
    v_effective_start := coalesce(v_session.next_occurrence_at, v_session.starts_at);
    while v_effective_start <= now() and v_guard < 52 loop
      v_effective_start := v_effective_start + interval '7 days';
      v_guard := v_guard + 1;
    end loop;
  else
    v_effective_start := v_session.starts_at;
  end if;

  -- Enforce cancellation deadline for confirmed registrations only
  -- (waitlisted and pending_payment can cancel anytime)
  if v_reg.status = 'confirmed'
     and coalesce(v_session.cancel_deadline_hours, 0) > 0
     and now() > (v_effective_start - make_interval(hours => v_session.cancel_deadline_hours)) then
    return jsonb_build_object(
      'ok', false,
      'message', format('취소 마감 기한(시작 %s시간 전)이 지나 직접 취소할 수 없습니다. 호스트에게 문의해 주세요.', v_session.cancel_deadline_hours)
    );
  end if;

  update public.registrations set status = 'cancelled', updated_at = now() where id = p_registration_id;

  if v_reg.status in ('confirmed', 'pending_payment') then
    select * into v_next
    from public.registrations
    where session_id = v_reg.session_id and status = 'waitlisted'
    order by created_at asc
    limit 1
    for update;

    if found then
      if v_session.pricing_type in ('paid', 'deposit') or v_session.approval_required then
        v_promoted_status := 'pending_payment';
      else
        v_promoted_status := 'confirmed';
      end if;
      update public.registrations set status = v_promoted_status, updated_at = now() where id = v_next.id;
      v_promoted_name := v_next.applicant_name;
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'promoted_name', v_promoted_name,
    'promoted_status', v_promoted_status
  );
end;
$$;

grant execute on function public.cancel_my_registration(uuid) to authenticated;
