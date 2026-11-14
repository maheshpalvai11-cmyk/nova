create extension if not exists pgcrypto;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  education_level text,
  school_or_college text,
  academic_year text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.public_profiles (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  display_name text not null default '',
  bio text not null default '',
  avatar_url text,
  is_discoverable boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.user_preferences (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  interests text[] not null default '{}',
  skills_to_learn text[] not null default '{}',
  current_skill_level text not null default 'beginner'
    check (current_skill_level in ('beginner', 'intermediate', 'advanced')),
  daily_study_minutes integer not null default 30 check (daily_study_minutes between 5 and 600),
  learning_style text not null default 'mixed',
  preferred_language text not null default 'English',
  study_reminder_enabled boolean not null default false,
  study_reminder_time time not null default '18:00',
  updated_at timestamptz not null default now()
);

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category text not null default 'general',
  created_at timestamptz not null default now()
);

create table public.user_skills (
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  skill_type text not null check (skill_type in ('offered', 'wanted', 'learning')),
  level text not null default 'beginner'
    check (level in ('beginner', 'intermediate', 'advanced')),
  created_at timestamptz not null default now(),
  primary key (user_id, skill_id, skill_type)
);

create table public.student_connections (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(user_id) on delete cascade,
  addressee_id uuid not null references public.profiles(user_id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'blocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> addressee_id),
  unique (requester_id, addressee_id)
);

create table public.study_groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(user_id) on delete cascade,
  name text not null,
  description text not null default '',
  topic text not null default '',
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  status text not null default 'active' check (status in ('active', 'pending', 'left')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table public.group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups(id) on delete cascade,
  sender_id uuid not null references public.profiles(user_id) on delete cascade,
  content text not null check (char_length(content) between 1 and 10000),
  created_at timestamptz not null default now()
);

create table public.roadmaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  title text not null,
  goal text not null,
  current_level text not null,
  daily_study_minutes integer not null check (daily_study_minutes between 5 and 600),
  duration_days integer not null check (duration_days between 1 and 365),
  preferred_language text not null default 'English',
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.roadmap_days (
  id uuid primary key default gen_random_uuid(),
  roadmap_id uuid not null references public.roadmaps(id) on delete cascade,
  day_number integer not null check (day_number > 0),
  topic text not null,
  objectives jsonb not null default '[]'::jsonb,
  concepts jsonb not null default '[]'::jsonb,
  explanation text not null default '',
  practical_example text not null default '',
  practice_task text not null default '',
  estimated_minutes integer not null default 30 check (estimated_minutes > 0),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (roadmap_id, day_number)
);

create table public.daily_lessons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  roadmap_day_id uuid references public.roadmap_days(id) on delete set null,
  title text not null,
  topic text not null,
  content jsonb not null default '{}'::jsonb,
  difficulty text not null default 'beginner'
    check (difficulty in ('beginner', 'intermediate', 'advanced')),
  estimated_minutes integer not null default 30 check (estimated_minutes > 0),
  created_at timestamptz not null default now()
);

create table public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  daily_lesson_id uuid not null references public.daily_lessons(id) on delete cascade,
  completed_at timestamptz,
  minutes_spent integer not null default 0 check (minutes_spent >= 0),
  updated_at timestamptz not null default now(),
  unique (user_id, daily_lesson_id)
);

create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  roadmap_day_id uuid references public.roadmap_days(id) on delete set null,
  title text not null,
  topic text not null,
  difficulty text not null default 'beginner'
    check (difficulty in ('beginner', 'intermediate', 'advanced')),
  created_at timestamptz not null default now()
);

create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  question_number integer not null check (question_number > 0),
  question text not null,
  options jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (quiz_id, question_number)
);

create table public.quiz_question_answers (
  question_id uuid primary key references public.quiz_questions(id) on delete cascade,
  correct_answer text not null,
  explanation text not null default ''
);

create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  score integer not null default 0 check (score >= 0),
  total_questions integer not null check (total_questions > 0),
  completed_at timestamptz not null default now()
);

create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 30000),
  created_at timestamptz not null default now()
);

create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  group_id uuid references public.study_groups(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  content text not null check (char_length(content) between 1 and 5000),
  created_at timestamptz not null default now()
);

create table public.post_likes (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null default '',
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.saved_resources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  title text not null,
  url text,
  resource_type text not null default 'note'
    check (resource_type in ('note', 'link', 'video', 'reference')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table public.skill_exchange_reviews (
  id uuid primary key default gen_random_uuid(),
  reviewer_id uuid not null references public.profiles(user_id) on delete cascade,
  reviewed_id uuid not null references public.profiles(user_id) on delete cascade,
  connection_id uuid not null references public.student_connections(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now(),
  check (reviewer_id <> reviewed_id),
  unique (reviewer_id, connection_id)
);

create index user_skills_skill_idx on public.user_skills(skill_id, skill_type);
create unique index student_connections_pair_unique_idx
  on public.student_connections (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index connections_addressee_status_idx on public.student_connections(addressee_id, status);
create index group_members_user_status_idx on public.group_members(user_id, status);
create index group_messages_group_created_idx on public.group_messages(group_id, created_at desc);
create index roadmaps_user_created_idx on public.roadmaps(user_id, created_at desc);
create index roadmap_days_roadmap_day_idx on public.roadmap_days(roadmap_id, day_number);
create index daily_lessons_user_created_idx on public.daily_lessons(user_id, created_at desc);
create unique index daily_lessons_roadmap_day_unique_idx
  on public.daily_lessons(roadmap_day_id) where roadmap_day_id is not null;
create index lesson_progress_user_completed_idx on public.lesson_progress(user_id, completed_at);
create index quizzes_user_created_idx on public.quizzes(user_id, created_at desc);
create index quiz_questions_quiz_idx on public.quiz_questions(quiz_id, question_number);
create index quiz_attempts_user_completed_idx on public.quiz_attempts(user_id, completed_at desc);
create index ai_conversations_user_updated_idx on public.ai_conversations(user_id, updated_at desc);
create index ai_messages_conversation_created_idx on public.ai_messages(conversation_id, created_at);
create index community_posts_created_idx on public.community_posts(created_at desc);
create index post_comments_post_created_idx on public.post_comments(post_id, created_at);
create index notifications_user_created_idx on public.notifications(user_id, created_at desc);
create unique index notifications_daily_reminder_unique
  on public.notifications(user_id, (data ->> 'reminderDate'))
  where kind = 'reminder';
create index saved_resources_user_created_idx on public.saved_resources(user_id, created_at desc);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, '')
  );
  insert into public.public_profiles (user_id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  insert into public.user_preferences (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
for each row execute procedure public.touch_updated_at();
create trigger public_profiles_updated_at before update on public.public_profiles
for each row execute procedure public.touch_updated_at();
create trigger user_preferences_updated_at before update on public.user_preferences
for each row execute procedure public.touch_updated_at();
create trigger connections_updated_at before update on public.student_connections
for each row execute procedure public.touch_updated_at();
create trigger groups_updated_at before update on public.study_groups
for each row execute procedure public.touch_updated_at();
create trigger roadmaps_updated_at before update on public.roadmaps
for each row execute procedure public.touch_updated_at();
create trigger ai_conversations_updated_at before update on public.ai_conversations
for each row execute procedure public.touch_updated_at();
create trigger community_posts_updated_at before update on public.community_posts
for each row execute procedure public.touch_updated_at();

create function public.is_active_group_member(p_group_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.group_members gm
    where gm.group_id = p_group_id and gm.user_id = p_user_id and gm.status = 'active'
  );
$$;

create function public.is_group_owner(p_group_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.study_groups g
    where g.id = p_group_id and g.owner_id = p_user_id
  );
$$;

create function public.public_group_member_counts(p_group_ids uuid[])
returns table (group_id uuid, member_count bigint)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select g.id, count(gm.user_id)
  from public.study_groups g
  left join public.group_members gm on gm.group_id = g.id and gm.status = 'active'
  where auth.uid() is not null
    and g.id = any(p_group_ids)
    and (g.visibility = 'public' or g.owner_id = auth.uid() or public.is_active_group_member(g.id, auth.uid()))
  group by g.id;
$$;

create function public.sync_public_profile_name()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.public_profiles
  set display_name = new.full_name
  where user_id = new.user_id;
  return new;
end;
$$;

create function public.notify_connection_request()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.notifications (user_id, kind, title, body, data)
  values (new.addressee_id, 'connection', 'A student would like to connect', 'Someone in SkillX sent you a connection request.', jsonb_build_object('connectionId', new.id));
  return new;
end;
$$;

create function public.notify_connection_accepted()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if old.status = 'pending' and new.status = 'accepted' then
    insert into public.notifications (user_id, kind, title, body, data)
    values (new.requester_id, 'connection', 'Your connection request was accepted', 'You can now learn and share skills together.', jsonb_build_object('connectionId', new.id));
  end if;
  return new;
end;
$$;

create function public.prevent_connection_identity_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.requester_id <> old.requester_id or new.addressee_id <> old.addressee_id
    or old.status <> 'pending' or new.status not in ('accepted', 'declined') then
    raise exception 'Connection participants cannot be changed';
  end if;
  return new;
end;
$$;

create function public.notify_group_message()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_group_name text;
begin
  select name into v_group_name from public.study_groups where id = new.group_id;
  insert into public.notifications (user_id, kind, title, body, data)
  select gm.user_id, 'message', 'New study group message', 'There is a new message in ' || coalesce(v_group_name, 'your study group') || '.',
    jsonb_build_object('groupId', new.group_id)
  from public.group_members gm
  where gm.group_id = new.group_id and gm.status = 'active' and gm.user_id <> new.sender_id;
  return new;
end;
$$;

create function public.notify_roadmap_milestone()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_owner_id uuid;
  v_total_days integer;
  v_completed_days integer;
  v_title text;
begin
  if old.completed_at is null and new.completed_at is not null then
    select user_id, title, duration_days into v_owner_id, v_title, v_total_days
    from public.roadmaps where id = new.roadmap_id;
    select count(*) into v_completed_days from public.roadmap_days
    where roadmap_id = new.roadmap_id and completed_at is not null;
    if v_completed_days = v_total_days then
      insert into public.notifications (user_id, kind, title, body, data)
      values (v_owner_id, 'milestone', 'Roadmap complete', 'You completed ' || v_title || '. Celebrate how far you have come.', jsonb_build_object('roadmapId', new.roadmap_id));
    elsif v_completed_days % 5 = 0 then
      insert into public.notifications (user_id, kind, title, body, data)
      values (v_owner_id, 'milestone', 'A learning milestone', 'You completed ' || v_completed_days || ' days in ' || v_title || '.', jsonb_build_object('roadmapId', new.roadmap_id));
    end if;
  end if;
  return new;
end;
$$;

create function public.notify_group_invite()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_group_name text;
begin
  if new.status = 'pending' then
    select name into v_group_name from public.study_groups where id = new.group_id;
    insert into public.notifications (user_id, kind, title, body, data)
    values (new.user_id, 'group', 'You have a study group invitation', 'You were invited to join ' || coalesce(v_group_name, 'a study group') || '.', jsonb_build_object('groupId', new.group_id));
  end if;
  return new;
end;
$$;

create function public.notify_post_interaction()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_owner_id uuid;
begin
  select user_id into v_owner_id from public.community_posts where id = new.post_id;
  if v_owner_id is not null and v_owner_id <> new.user_id then
    insert into public.notifications (user_id, kind, title, body, data)
    values (v_owner_id, 'community', 'Someone appreciated your post', 'Your community post received a new like.', jsonb_build_object('postId', new.post_id));
  end if;
  return new;
end;
$$;

create function public.notify_post_comment()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_owner_id uuid;
begin
  select user_id into v_owner_id from public.community_posts where id = new.post_id;
  if v_owner_id is not null and v_owner_id <> new.user_id then
    insert into public.notifications (user_id, kind, title, body, data)
    values (v_owner_id, 'community', 'Someone commented on your post', 'There is a new comment on your community post.', jsonb_build_object('postId', new.post_id));
  end if;
  return new;
end;
$$;

create function public.enqueue_due_study_reminders()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_inserted integer;
begin
  insert into public.notifications (user_id, kind, title, body, data)
  select p.user_id, 'reminder', 'A little time for learning?', 'Your NOVA study reminder is here. Even a small step counts.',
    jsonb_build_object('reminderDate', current_date)
  from public.user_preferences p
  where p.study_reminder_enabled
    and extract(hour from p.study_reminder_time) = extract(hour from (now() at time zone 'UTC'))
    and not exists (
      select 1 from public.lesson_progress lp
      where lp.user_id = p.user_id and lp.completed_at is not null
        and (lp.completed_at at time zone 'UTC')::date = current_date
    )
    and not exists (
      select 1 from public.quiz_attempts qa
      where qa.user_id = p.user_id and (qa.completed_at at time zone 'UTC')::date = current_date
    )
  on conflict do nothing;
  get diagnostics v_inserted = row_count;
  return v_inserted;
end;
$$;

create trigger sync_profile_public_name after update of full_name on public.profiles
for each row execute procedure public.sync_public_profile_name();
create trigger connection_request_notification after insert on public.student_connections
for each row execute procedure public.notify_connection_request();
create trigger connection_accepted_notification after update of status on public.student_connections
for each row execute procedure public.notify_connection_accepted();
create trigger connection_identity_immutable before update on public.student_connections
for each row execute procedure public.prevent_connection_identity_change();
create trigger group_message_notification after insert on public.group_messages
for each row execute procedure public.notify_group_message();
create trigger roadmap_milestone_notification after update of completed_at on public.roadmap_days
for each row execute procedure public.notify_roadmap_milestone();
create trigger group_invite_notification after insert on public.group_members
for each row execute procedure public.notify_group_invite();
create trigger post_like_notification after insert on public.post_likes
for each row execute procedure public.notify_post_interaction();
create trigger post_comment_notification after insert on public.post_comments
for each row execute procedure public.notify_post_comment();

create function public.create_quiz_with_questions(
  p_title text,
  p_topic text,
  p_difficulty text,
  p_roadmap_day_id uuid,
  p_questions jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_quiz_id uuid;
  v_question_id uuid;
  v_item jsonb;
  v_question_number integer := 0;
begin
  if auth.uid() is null or p_questions is null
    or jsonb_typeof(p_questions) is distinct from 'array' then
    raise exception 'Invalid quiz request' using errcode = '22023';
  end if;
  if jsonb_array_length(p_questions) not between 1 and 10 then
    raise exception 'Invalid quiz request' using errcode = '22023';
  end if;

  if p_roadmap_day_id is not null and not exists (
    select 1 from public.roadmap_days rd
    join public.roadmaps r on r.id = rd.roadmap_id
    where rd.id = p_roadmap_day_id and r.user_id = auth.uid()
  ) then
    raise exception 'Roadmap day not found' using errcode = '42501';
  end if;

  insert into public.quizzes (user_id, roadmap_day_id, title, topic, difficulty)
  values (auth.uid(), p_roadmap_day_id, p_title, p_topic, p_difficulty)
  returning id into v_quiz_id;

  for v_item in select value from jsonb_array_elements(p_questions)
  loop
    v_question_number := v_question_number + 1;
    insert into public.quiz_questions (quiz_id, question_number, question, options)
    values (v_quiz_id, v_question_number, v_item ->> 'question', v_item -> 'options')
    returning id into v_question_id;
    insert into public.quiz_question_answers (question_id, correct_answer, explanation)
    values (v_question_id, v_item ->> 'correctAnswer', coalesce(v_item ->> 'explanation', ''));
  end loop;

  return v_quiz_id;
end;
$$;

create function public.grade_quiz(p_quiz_id uuid, p_answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_score integer;
  v_total integer;
  v_attempt_id uuid;
  v_details jsonb;
  v_feedback text;
begin
  if p_answers is null or jsonb_typeof(p_answers) is distinct from 'object'
    or octet_length(p_answers::text) > 10000 then
    raise exception 'Invalid quiz answers' using errcode = '22023';
  end if;
  if auth.uid() is null or not exists (
    select 1 from public.quizzes q where q.id = p_quiz_id and q.user_id = auth.uid()
  ) then
    raise exception 'Quiz not found' using errcode = '42501';
  end if;

  select count(*),
    count(*) filter (where p_answers ->> qq.id::text = qa.correct_answer),
    jsonb_agg(jsonb_build_object(
      'questionId', qq.id,
      'correctAnswer', qa.correct_answer,
      'explanation', qa.explanation,
      'isCorrect', p_answers ->> qq.id::text = qa.correct_answer
    ) order by qq.question_number)
  into v_total, v_score, v_details
  from public.quiz_questions qq
  join public.quiz_question_answers qa on qa.question_id = qq.id
  where qq.quiz_id = p_quiz_id;

  if v_total = 0 then
    raise exception 'Quiz has no questions' using errcode = '22023';
  end if;

  v_feedback := case
    when v_score = v_total then 'Excellent work. You have a strong grasp of these ideas.'
    when v_score * 2 >= v_total then 'You are building a good foundation. Review the explanations and keep going.'
    else 'This is a useful starting point. Revisit the explanations and try another practice round when you are ready.'
  end;

  insert into public.quiz_attempts (user_id, quiz_id, answers, score, total_questions)
  values (auth.uid(), p_quiz_id, coalesce(p_answers, '{}'::jsonb), v_score, v_total)
  returning id into v_attempt_id;

  return jsonb_build_object(
    'attemptId', v_attempt_id,
    'score', v_score,
    'totalQuestions', v_total,
    'feedback', v_feedback,
    'answers', v_details
  );
end;
$$;

revoke all on function public.is_active_group_member(uuid, uuid) from public;
revoke all on function public.is_group_owner(uuid, uuid) from public;
revoke all on function public.public_group_member_counts(uuid[]) from public;
revoke all on function public.create_quiz_with_questions(text, text, text, uuid, jsonb) from public;
revoke all on function public.grade_quiz(uuid, jsonb) from public;
revoke all on function public.enqueue_due_study_reminders() from public, anon, authenticated;
grant execute on function public.is_active_group_member(uuid, uuid) to authenticated;
grant execute on function public.is_group_owner(uuid, uuid) to authenticated;
grant execute on function public.public_group_member_counts(uuid[]) to authenticated;
grant execute on function public.create_quiz_with_questions(text, text, text, uuid, jsonb) to authenticated;
grant execute on function public.grade_quiz(uuid, jsonb) to authenticated;

alter table public.profiles enable row level security;
alter table public.public_profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.skills enable row level security;
alter table public.user_skills enable row level security;
alter table public.student_connections enable row level security;
alter table public.study_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_messages enable row level security;
alter table public.roadmaps enable row level security;
alter table public.roadmap_days enable row level security;
alter table public.daily_lessons enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_question_answers enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.community_posts enable row level security;
alter table public.post_comments enable row level security;
alter table public.post_likes enable row level security;
alter table public.notifications enable row level security;
alter table public.saved_resources enable row level security;
alter table public.skill_exchange_reviews enable row level security;

create policy "Profiles are private to their owner" on public.profiles
for all to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy "Users manage their public profile" on public.public_profiles
for all to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy "Discoverable profiles are visible" on public.public_profiles
for select to authenticated using (is_discoverable or user_id = (select auth.uid()));
create policy "Users manage their preferences" on public.user_preferences
for all to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy "Authenticated users read skill catalog" on public.skills
for select to authenticated using (true);
create policy "Authenticated users add skill names" on public.skills
for insert to authenticated with check (true);
create policy "Users read public skills and manage own" on public.user_skills
for select to authenticated using (
  user_id = (select auth.uid()) or exists (
    select 1 from public.public_profiles p
    where p.user_id = user_skills.user_id and p.is_discoverable
  )
);
create policy "Users manage own skills" on public.user_skills
for all to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy "Participants read connections" on public.student_connections
for select to authenticated using (
  requester_id = (select auth.uid()) or addressee_id = (select auth.uid())
);
create policy "Users request connections" on public.student_connections
for insert to authenticated with check (
  requester_id = (select auth.uid()) and exists (
    select 1 from public.public_profiles p
    where p.user_id = addressee_id and p.is_discoverable
  )
);
create policy "Participants update connection status" on public.student_connections
for update to authenticated using (
  addressee_id = (select auth.uid()) and status = 'pending'
) with check (
  addressee_id = (select auth.uid()) and status in ('accepted', 'declined')
);
create policy "Users delete their connection requests" on public.student_connections
for delete to authenticated using (
  requester_id = (select auth.uid()) or addressee_id = (select auth.uid())
);
create policy "Public groups are discoverable; members see private groups" on public.study_groups
for select to authenticated using (
  visibility = 'public' or owner_id = (select auth.uid())
  or public.is_active_group_member(id, (select auth.uid()))
  or exists (
    select 1 from public.group_members invitation
    where invitation.group_id = study_groups.id
      and invitation.user_id = (select auth.uid())
      and invitation.status = 'pending'
  )
);
create policy "Owners create groups" on public.study_groups
for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "Owners update groups" on public.study_groups
for update to authenticated using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));
create policy "Owners delete groups" on public.study_groups
for delete to authenticated using (owner_id = (select auth.uid()));
create policy "Members can see their group membership" on public.group_members
for select to authenticated using (
  user_id = (select auth.uid()) or exists (
    select 1 where public.is_active_group_member(group_id, (select auth.uid()))
  )
);
create policy "Users request group membership" on public.group_members
for insert to authenticated with check (
  user_id = (select auth.uid()) and status = 'active' and role = 'member'
  and exists (select 1 from public.study_groups g where g.id = group_id and g.visibility = 'public')
);
create policy "Group owners invite members" on public.group_members
for insert to authenticated with check (
  public.is_group_owner(group_id, (select auth.uid()))
  and role = 'member' and status = 'pending'
);
create policy "Group owners add themselves as owners" on public.group_members
for insert to authenticated with check (
  user_id = (select auth.uid()) and role = 'owner' and status = 'active'
  and exists (select 1 from public.study_groups g where g.id = group_id and g.owner_id = (select auth.uid()))
);
create policy "Group owners manage memberships" on public.group_members
for update to authenticated using (public.is_group_owner(group_id, (select auth.uid())))
with check (public.is_group_owner(group_id, (select auth.uid())));
create policy "Invited users accept group invitations" on public.group_members
for update to authenticated using (
  user_id = (select auth.uid()) and status = 'pending' and role = 'member'
) with check (
  user_id = (select auth.uid()) and status = 'active' and role = 'member'
);
create policy "Group members leave or owners remove memberships" on public.group_members
for delete to authenticated using (
  user_id = (select auth.uid()) or public.is_group_owner(group_id, (select auth.uid()))
);
create policy "Active members read group messages" on public.group_messages
for select to authenticated using (public.is_active_group_member(group_id, (select auth.uid())));
create policy "Active members send their own group messages" on public.group_messages
for insert to authenticated with check (
  sender_id = (select auth.uid()) and public.is_active_group_member(group_id, (select auth.uid()))
);
create policy "Users manage their roadmaps" on public.roadmaps
for all to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy "Roadmap owners access roadmap days" on public.roadmap_days
for all to authenticated using (exists (
  select 1 from public.roadmaps r where r.id = roadmap_id and r.user_id = (select auth.uid())
)) with check (exists (
  select 1 from public.roadmaps r where r.id = roadmap_id and r.user_id = (select auth.uid())
));
create policy "Users manage their daily lessons" on public.daily_lessons
for all to authenticated using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid()) and (
    roadmap_day_id is null or exists (
      select 1 from public.roadmap_days rd join public.roadmaps r on r.id = rd.roadmap_id
      where rd.id = roadmap_day_id and r.user_id = (select auth.uid())
    )
  )
);
create policy "Users manage their lesson progress" on public.lesson_progress
for all to authenticated using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.daily_lessons dl where dl.id = daily_lesson_id and dl.user_id = (select auth.uid())
  )
);
create policy "Users manage their quizzes" on public.quizzes
for all to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy "Quiz owners manage questions" on public.quiz_questions
for all to authenticated using (exists (
  select 1 from public.quizzes q where q.id = quiz_id and q.user_id = (select auth.uid())
)) with check (exists (
  select 1 from public.quizzes q where q.id = quiz_id and q.user_id = (select auth.uid())
));
create policy "Users read their quiz attempts" on public.quiz_attempts
for select to authenticated using (user_id = (select auth.uid()));
create policy "Users manage their AI conversations" on public.ai_conversations
for all to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy "Conversation owners manage messages" on public.ai_messages
for all to authenticated using (exists (
  select 1 from public.ai_conversations c where c.id = conversation_id and c.user_id = (select auth.uid())
)) with check (exists (
  select 1 from public.ai_conversations c where c.id = conversation_id and c.user_id = (select auth.uid())
));
create policy "Users read public posts and posts in their groups" on public.community_posts
for select to authenticated using (
  group_id is null or exists (
    select 1 from public.group_members gm
    where gm.group_id = community_posts.group_id and gm.user_id = (select auth.uid()) and gm.status = 'active'
  )
);
create policy "Users create their own public or group posts" on public.community_posts
for insert to authenticated with check (
  user_id = (select auth.uid()) and (
    group_id is null or exists (
      select 1 from public.group_members gm
      where gm.group_id = community_posts.group_id and gm.user_id = (select auth.uid()) and gm.status = 'active'
    )
  )
);
create policy "Authors update or delete own posts" on public.community_posts
for update to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy "Authors delete own posts" on public.community_posts
for delete to authenticated using (user_id = (select auth.uid()));
create policy "Comments visible with their post" on public.post_comments
for select to authenticated using (exists (
  select 1 from public.community_posts p
  where p.id = post_id and (
    p.group_id is null or exists (
      select 1 from public.group_members gm
      where gm.group_id = p.group_id and gm.user_id = (select auth.uid()) and gm.status = 'active'
    )
  )
));
create policy "Users comment on visible posts" on public.post_comments
for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.community_posts p
    where p.id = post_id and (
      p.group_id is null or exists (
        select 1 from public.group_members gm
        where gm.group_id = p.group_id and gm.user_id = (select auth.uid()) and gm.status = 'active'
      )
    )
  )
);
create policy "Comment authors delete their comments" on public.post_comments
for delete to authenticated using (user_id = (select auth.uid()));
create policy "Likes visible with their post" on public.post_likes
for select to authenticated using (exists (
  select 1 from public.community_posts p where p.id = post_id and (
    p.group_id is null or exists (
      select 1 from public.group_members gm
      where gm.group_id = p.group_id and gm.user_id = (select auth.uid()) and gm.status = 'active'
    )
  )
));
create policy "Users like visible posts" on public.post_likes
for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.community_posts p where p.id = post_id and (
      p.group_id is null or exists (
        select 1 from public.group_members gm
        where gm.group_id = p.group_id and gm.user_id = (select auth.uid()) and gm.status = 'active'
      )
    )
  )
);
create policy "Users remove their likes" on public.post_likes
for delete to authenticated using (user_id = (select auth.uid()));
create policy "Users manage their notifications" on public.notifications
for all to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy "Users manage their saved resources" on public.saved_resources
for all to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy "Participants read skill exchange reviews" on public.skill_exchange_reviews
for select to authenticated using (
  reviewer_id = (select auth.uid()) or reviewed_id = (select auth.uid())
);
create policy "Connected users create reviews" on public.skill_exchange_reviews
for insert to authenticated with check (
  reviewer_id = (select auth.uid()) and exists (
    select 1 from public.student_connections c
    where c.id = connection_id and c.status = 'accepted'
      and (c.requester_id = (select auth.uid()) or c.addressee_id = (select auth.uid()))
      and (c.requester_id = reviewed_id or c.addressee_id = reviewed_id)
  )
);
create policy "Review authors delete their reviews" on public.skill_exchange_reviews
for delete to authenticated using (reviewer_id = (select auth.uid()));

insert into public.skills (name, category) values
  ('Programming', 'Technology'),
  ('Web development', 'Technology'),
  ('Python', 'Technology'),
  ('JavaScript', 'Technology'),
  ('UI/UX design', 'Design'),
  ('Graphic design', 'Design'),
  ('Data science', 'Technology'),
  ('Machine learning', 'Technology'),
  ('Writing', 'Communication'),
  ('Public speaking', 'Communication'),
  ('Mathematics', 'Academic'),
  ('English', 'Language'),
  ('Spanish', 'Language'),
  ('Photography', 'Creative'),
  ('Video editing', 'Creative'),
  ('Entrepreneurship', 'Business')
on conflict (name) do nothing;

alter publication supabase_realtime add table public.group_messages;
