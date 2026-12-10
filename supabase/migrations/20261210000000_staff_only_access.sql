-- Only signed-in staff can see or change referrals.
--
-- Before this, anyone with the project's publishable key could read every
-- row of FORM_RESPONSES without signing in, and the delete rule applied to
-- everyone too. That key ships inside the website, so it is public by
-- design: these rules are what keep patient details private.
--
-- Also turn off public sign-ups in the dashboard (Authentication >
-- Sign In / Providers > "Allow new users to sign up"), so "authenticated"
-- means staff accounts an admin added, not anyone who signs up.
--
-- Run once in the Supabase SQL editor, or with `supabase db push`.

begin;

alter table public."FORM_RESPONSES" enable row level security;

-- Signed-out visitors get no access at all.
revoke all on public."FORM_RESPONSES" from anon;

drop policy if exists "Enable read access for all users" on public."FORM_RESPONSES";
drop policy if exists "Enable delete for authenticated users" on public."FORM_RESPONSES";

create policy "Staff can read referrals"
  on public."FORM_RESPONSES" for select to authenticated using (true);

create policy "Staff can delete referrals"
  on public."FORM_RESPONSES" for delete to authenticated using (true);

-- Unchanged: "Enable insert for authenticated users only" and
-- "Enable update for authenticated users" already apply to signed-in users.

commit;
