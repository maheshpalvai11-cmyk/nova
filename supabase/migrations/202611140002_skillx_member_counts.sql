create or replace function public.public_group_member_counts(p_group_ids uuid[])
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
    and (
      g.visibility = 'public'
      or g.owner_id = auth.uid()
      or public.is_active_group_member(g.id, auth.uid())
    )
  group by g.id;
$$;

revoke all on function public.public_group_member_counts(uuid[]) from public, anon;
grant execute on function public.public_group_member_counts(uuid[]) to authenticated;

notify pgrst, 'reload schema';
