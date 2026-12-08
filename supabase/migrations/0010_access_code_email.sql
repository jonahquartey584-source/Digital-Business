-- Tie an access code to the email address it was issued for. When set, the
-- client must enter that email together with the code at /access, and the
-- account created for the site uses that email. Run after 0009_site_staff_link.sql.
alter table public.site_access_codes add column if not exists email text;
