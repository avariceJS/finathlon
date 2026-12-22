-- The earlier attempt tables were scaffolding. Stop if a deployment has
-- already used them, because legacy IDs refer to a different entity.
do $$
begin
  lock table public.olympiad_attempts in access exclusive mode;
  if exists (select 1 from public.olympiad_attempts) then
    raise exception 'Map legacy olympiad attempts to registrations before applying this migration';
  end if;
end;
$$;

alter table public.olympiads
  add column qualifying_closes_at timestamptz,
  add column qualifying_results_published boolean not null default false;

alter table public.olympiad_attempts
  drop constraint olympiad_attempts_registration_id_fkey,
  add foreign key (registration_id) references public.olympiad_registrations(id) on delete cascade,
  add unique (registration_id),
  add column closes_at timestamptz not null,
  add column completion_reason text check (completion_reason in ('participant', 'deadline')),
  add column duration_seconds bigint,
  add column answered_count integer,
  add column correct_count integer,
  add column question_count integer,
  add column max_score numeric;

create index olympiad_attempts_in_progress_idx
  on public.olympiad_attempts (registration_id) where status = 'in_progress';

alter table public.olympiad_attempt_questions
  add column question_type text not null,
  add column display_options jsonb not null,
  add column solution jsonb not null;

revoke insert, update, delete on public.olympiad_attempts, public.olympiad_attempt_questions
  from authenticated, anon, public;

-- Validate the participant-facing format. Zero represents an unfilled slot
-- in matching and ordering drafts. SQL NULL represents a cleared answer.
create function public.qualifying_answer_complete(p_kind text, p_size integer, p_answer jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select case
    when p_kind = 'short_answer' then
      case when jsonb_typeof(p_answer) = 'string'
        then (p_answer #>> '{}') ~ '[^[:space:]]' and length(p_answer #>> '{}') <= 2000
        else false end
    when jsonb_typeof(p_answer) = 'array' then
      (case p_kind
        when 'single_choice' then jsonb_array_length(p_answer) = 1
        when 'multiple_choice' then jsonb_array_length(p_answer) between 1 and p_size
        else jsonb_array_length(p_answer) = p_size
      end)
      and (select count(distinct value) = count(*)
        and bool_and(value in (select to_jsonb(n) from generate_series(1, p_size) n))
        from jsonb_array_elements(p_answer))
    else false
  end;
$$;

create function public.grade_qualifying_attempt(p_attempt uuid, p_reason text, p_finished timestamptz)
returns void language plpgsql set search_path = '' as $$
begin
  update public.olympiad_attempt_questions q
  set awarded_points = case
    when not public.qualifying_answer_complete(q.question_type, jsonb_array_length(q.display_options), q.user_answer) then 0
    when q.question_type = 'short_answer' and q.solution @> jsonb_build_array(q.user_answer) then v.points
    when q.question_type = 'multiple_choice' and q.user_answer @> q.solution and q.solution @> q.user_answer then v.points
    when q.question_type not in ('short_answer', 'multiple_choice') and q.user_answer = q.solution then v.points
    else 0 end
  from public.question_variant_versions v
  where q.attempt_id = p_attempt and v.id = q.version_id;

  update public.olympiad_attempts
  set status = 'graded',
      submitted_at = greatest(started_at, p_finished),
      completion_reason = p_reason,
      duration_seconds = floor(extract(epoch from greatest(interval '0 seconds', p_finished - started_at))),
      answered_count = totals.answered,
      correct_count = totals.correct,
      total_score = totals.score
  from (
    select count(*) filter (where public.qualifying_answer_complete(
      question_type, jsonb_array_length(display_options), user_answer)) as answered,
      count(*) filter (where awarded_points > 0) as correct,
      coalesce(sum(awarded_points), 0) as score
    from public.olympiad_attempt_questions where attempt_id = p_attempt
  ) totals
  where id = p_attempt and status = 'in_progress';
end;
$$;

create function public.qualifying_test(
  p_profile_id uuid, p_action text, p_number integer default null, p_answer jsonb default null
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  registration public.olympiad_registrations%rowtype;
  profile public.olympiads%rowtype;
  attempt public.olympiad_attempts%rowtype;
  bank uuid;
  category text;
  deadline timestamptz;
  current_time_at_server timestamptz;
  task_count integer;
  question_count integer;
  max_points numeric;
  question public.olympiad_attempt_questions%rowtype;
  missing jsonb;
begin
  if p_action is null or p_action not in ('open', 'save', 'finish') then
    raise exception 'invalid_test_action';
  end if;

  select * into registration from public.olympiad_registrations
    where profile_id = p_profile_id and user_id = auth.uid() and status = 'registered' for update;
  if not found then return jsonb_build_object('status', 'unregistered'); end if;
  select * into profile from public.olympiads where id = p_profile_id;
  select * into attempt from public.olympiad_attempts
    where registration_id = registration.id for update;

  deadline := coalesce(profile.qualifying_closes_at, attempt.closes_at);
  current_time_at_server := clock_timestamp();
  if attempt.status = 'graded' then
    return jsonb_build_object('status', 'completed');
  end if;
  if deadline is null then return jsonb_build_object('status', 'unavailable'); end if;
  if current_time_at_server >= deadline then
    if attempt.id is null then return jsonb_build_object('status', 'closed'); end if;
    perform public.grade_qualifying_attempt(attempt.id, 'deadline', deadline);
    return jsonb_build_object('status', 'completed');
  end if;

  if attempt.id is null then
    if p_action <> 'open' or profile.status <> 'published' or not profile.is_published then
      return jsonb_build_object('status', 'unavailable');
    end if;
    category := case registration.form_data ->> 'class_course'
      when '6-7' then '6-7' when '8' then '8-9' when '9' then '8-9'
      when '10' then '10-11' when '11' then '10-11' end;
    select id into bank from public.question_banks
      where olympiad_id = p_profile_id and grade_category = category;
    if bank is null then return jsonb_build_object('status', 'unavailable'); end if;

    select count(*) into task_count from public.question_bank_tasks where bank_id = bank;
    if task_count = 0 then return jsonb_build_object('status', 'unavailable'); end if;

    insert into public.olympiad_attempts (registration_id, bank_id, started_at, closes_at)
      values (registration.id, bank, clock_timestamp(), deadline) returning * into attempt;

    insert into public.olympiad_attempt_questions
      (attempt_id, task_number, variant_id, version_id, question_type, display_options, solution)
    select attempt.id, t.task_number, v.variant_id, v.id, t.question_type,
      case t.question_type
        when 'matching' then (
          select jsonb_agg(jsonb_build_object('left', v.options -> (n::integer - 1) -> 'left',
            'right', v.options -> (original::integer - 1) -> 'right') order by n)
          from unnest(shuffled.positions) with ordinality as x(original, n))
        when 'sequence' then (
          select jsonb_agg(v.options -> (original - 1) order by n)
          from unnest(shuffled.positions) with ordinality as x(original, n))
        else v.options end,
      case t.question_type
        when 'single_choice' then jsonb_build_array(v.correct_answer)
        when 'matching' then (
          select jsonb_agg(n order by original)
          from unnest(shuffled.positions) with ordinality as x(original, n))
        when 'sequence' then (
          select jsonb_agg(n order by original)
          from unnest(shuffled.positions) with ordinality as x(original, n))
        else v.correct_answer end
    from public.question_bank_tasks t
    cross join lateral (
      select ver.* from public.question_bank_variants candidate
      join public.question_variant_versions ver
        on ver.variant_id = candidate.id and ver.version_number = candidate.current_version
      where candidate.task_id = t.id and candidate.bank_id = bank
      order by random() limit 1
    ) v
    cross join lateral (
      select array_agg(n order by random()) as positions
      from generate_series(1, jsonb_array_length(v.options)) n
    ) shuffled
    where t.bank_id = bank;

    get diagnostics question_count = row_count;
    if question_count <> task_count then
      delete from public.olympiad_attempts where id = attempt.id;
      return jsonb_build_object('status', 'unavailable');
    end if;
    select sum(v.points) into max_points
      from public.olympiad_attempt_questions q
      join public.question_variant_versions v on q.version_id = v.id
      where q.attempt_id = attempt.id;
    update public.olympiad_attempts set question_count = task_count, max_score = max_points
      where id = attempt.id;
  end if;

  if clock_timestamp() >= deadline then
    perform public.grade_qualifying_attempt(attempt.id, 'deadline', deadline);
    return jsonb_build_object('status', 'completed');
  end if;

  if p_action = 'save' then
    select * into question from public.olympiad_attempt_questions
      where attempt_id = attempt.id and task_number = p_number;
    if not found then raise exception 'unknown_test_question'; end if;
    if p_answer = 'null'::jsonb then p_answer := null; end if;
    if p_answer is not null and not public.qualifying_answer_complete(
      question.question_type, jsonb_array_length(question.display_options), p_answer
    ) then
      -- Grouped drafts may contain zeroes but all selected indices must be valid and unique.
      if question.question_type not in ('matching', 'sequence') or jsonb_typeof(p_answer) <> 'array' then
        raise exception 'invalid_test_answer';
      end if;
      if jsonb_array_length(p_answer) <> jsonb_array_length(question.display_options)
        or exists (select 1 from jsonb_array_elements(p_answer) x(value)
          where value not in (select to_jsonb(n)
            from generate_series(0, jsonb_array_length(question.display_options)) n))
        or exists (select 1 from jsonb_array_elements(p_answer) x(value)
          where value <> '0'::jsonb group by value having count(*) > 1)
      then raise exception 'invalid_test_answer'; end if;
    end if;
    update public.olympiad_attempt_questions set user_answer = p_answer where id = question.id;
    return jsonb_build_object('status', 'saved');
  end if;

  if p_action = 'finish' then
    select jsonb_agg(task_number order by task_number) into missing
      from public.olympiad_attempt_questions where attempt_id = attempt.id
      and not public.qualifying_answer_complete(question_type, jsonb_array_length(display_options), user_answer);
    if missing is not null then return jsonb_build_object('status', 'missing', 'numbers', missing); end if;
    current_time_at_server := clock_timestamp();
    if current_time_at_server >= deadline then
      perform public.grade_qualifying_attempt(attempt.id, 'deadline', deadline);
    else
      perform public.grade_qualifying_attempt(attempt.id, 'participant', current_time_at_server);
    end if;
    return jsonb_build_object('status', 'completed');
  end if;

  return jsonb_build_object(
    'status', 'in_progress', 'deadline', deadline, 'serverTime', clock_timestamp(),
    'questions', (select jsonb_agg(jsonb_build_object(
      'number', q.task_number, 'kind', q.question_type, 'prompt', v.question_text,
      'options', q.display_options, 'answer', q.user_answer) order by q.task_number)
      from public.olympiad_attempt_questions q join public.question_variant_versions v on v.id = q.version_id
      where q.attempt_id = attempt.id)
  );
end;
$$;

create function public.qualifying_test_summaries()
returns table (registration_id uuid, completed boolean, score numeric, max_score numeric)
language sql stable security definer set search_path = '' as $$
  select r.id, a.status = 'graded',
    case when a.status = 'graded' and p.qualifying_results_published
      and now() >= coalesce(p.qualifying_closes_at, a.closes_at) then a.total_score end,
    case when a.status = 'graded' and p.qualifying_results_published
      and now() >= coalesce(p.qualifying_closes_at, a.closes_at) then a.max_score end
  from public.olympiad_registrations r
  join public.olympiad_attempts a on a.registration_id = r.id
  join public.olympiads p on p.id = r.profile_id
  where r.user_id = auth.uid() and r.status = 'registered';
$$;

-- Only the application server can run a background batch.
create function public.close_expired_qualifying_tests()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  item record;
  closed_count integer := 0;
begin
  for item in
    select a.id, coalesce(p.qualifying_closes_at, a.closes_at) deadline
    from public.olympiad_attempts a
    join public.olympiad_registrations r on r.id = a.registration_id
    join public.olympiads p on p.id = r.profile_id
    where a.status = 'in_progress' and coalesce(p.qualifying_closes_at, a.closes_at) <= clock_timestamp()
    order by deadline, a.id
    limit 100
    for update of a skip locked
  loop
    perform public.grade_qualifying_attempt(item.id, 'deadline', item.deadline);
    closed_count := closed_count + 1;
  end loop;
  return closed_count;
end;
$$;

revoke all on function public.close_expired_qualifying_tests() from public, anon, authenticated;
grant execute on function public.close_expired_qualifying_tests() to service_role;

revoke all on function public.qualifying_answer_complete(text, integer, jsonb),
  public.grade_qualifying_attempt(uuid, text, timestamptz),
  public.qualifying_test(uuid, text, integer, jsonb), public.qualifying_test_summaries()
  from public, anon, authenticated;
grant execute on function public.qualifying_test(uuid, text, integer, jsonb),
  public.qualifying_test_summaries() to authenticated;
