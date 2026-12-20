-- ============================================================================
-- Back to Raw — Migration 0014: Host-Owned Session Safe Delete RPC
-- ============================================================================

create or replace function public.delete_my_session(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_owner_id uuid;
  v_paid_orders integer := 0;
  v_active_others integer := 0;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'message', '로그인이 필요합니다.');
  end if;

  select h.owner_id
    into v_owner_id
  from public.sessions s
  join public.hosts h on h.id = s.host_id
  where s.id = p_session_id
  for update of s;

  if not found or v_owner_id <> v_uid then
    return jsonb_build_object(
      'ok', false,
      'message', '본인이 개설한 세션만 삭제할 수 있습니다.'
    );
  end if;

  -- Safety guard 1: block deletion if any paid payment_order exists
  select count(*)
    into v_paid_orders
  from public.payment_orders po
  where po.session_id = p_session_id
    and po.status = 'paid';

  -- Safety guard 2: block deletion if any other user has an active registration
  select count(*)
    into v_active_others
  from public.registrations r
  where r.session_id = p_session_id
    and r.user_id <> v_uid
    and r.status in ('confirmed', 'attended', 'pending_payment');

  if v_active_others > 0 then
    return jsonb_build_object(
      'ok', false,
      'message', format(
        '이미 참여 중인 신청자(%s명)가 있는 세션은 바로 삭제할 수 없습니다. 신청 취소·환불 처리 후 삭제해 주세요.',
        v_active_others
      )
    );
  end if;

  if v_paid_orders > 0 then
    return jsonb_build_object(
      'ok', false,
      'message', format(
        '결제 완료 내역(%s건)이 있는 세션은 바로 삭제할 수 없습니다. 환불 처리 후 삭제해 주세요.',
        v_paid_orders
      )
    );
  end if;

  delete from public.sessions where id = p_session_id;

  return jsonb_build_object(
    'ok', true,
    'message', '세션이 삭제되었습니다.'
  );
end;
$$;

revoke all on function public.delete_my_session(uuid) from public, anon;
grant execute on function public.delete_my_session(uuid) to authenticated;
