-- One transaction, the same validation and capacity checks as a single signup.
-- Acquire the two profile locks in the same order regardless of test preference.
create or replace function public.register_for_both_profiles(
  p_profile_id uuid, p_other_id uuid, p_form jsonb
) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  first_registration uuid;
begin
  if p_profile_id is null or p_other_id is null or p_profile_id = p_other_id then
    raise exception 'invalid_profile_pair';
  end if;
  if p_other_id < p_profile_id then
    perform public.register_for_olympiad_profile(p_other_id, p_form);
  end if;
  first_registration := public.register_for_olympiad_profile(p_profile_id, p_form);
  if p_other_id > p_profile_id then
    perform public.register_for_olympiad_profile(p_other_id, p_form);
  end if;
  return first_registration;
end;
$$;

revoke all on function public.register_for_both_profiles(uuid, uuid, jsonb) from public, anon;
grant execute on function public.register_for_both_profiles(uuid, uuid, jsonb) to authenticated;
