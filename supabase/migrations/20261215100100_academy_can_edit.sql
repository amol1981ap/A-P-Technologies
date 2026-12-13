-- Academy · Phase B: lets the app and the academy function ask "may I change this video?"
create or replace function public.academy_can_edit(p_lesson uuid) returns boolean
language sql stable security invoker set search_path = '' as $$ select private.academy_can_edit_lesson(p_lesson) $$;
revoke execute on function public.academy_can_edit(uuid) from public, anon;
grant execute on function public.academy_can_edit(uuid) to authenticated;
