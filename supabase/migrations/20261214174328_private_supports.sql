-- Cada quien solo ve sus propios apoyos; el total público está en posts.support_count
alter policy read_visible on public.post_supports to authenticated using (user_id = (select auth.uid()));