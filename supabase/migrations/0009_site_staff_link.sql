-- Optional link to a client's separate admin/shop-manager page, shown to the
-- client inside their Qp Digital website controls (e.g. MobiXpert's staff
-- admin). Run after 0008_client_websites.sql.
alter table public.client_sites add column if not exists staff_url text;
