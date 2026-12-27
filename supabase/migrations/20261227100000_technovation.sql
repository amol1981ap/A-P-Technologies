-- A P Technovation Private Limited (Panvel) becomes the billing company; brand "A P Technovation".
alter table public.company_settings
  add column if not exists brand_name text,
  add column if not exists cin text,
  add column if not exists udyam_no text;

comment on column public.company_settings.name is 'Legal name printed on invoices, quotes and letters.';
comment on column public.company_settings.brand_name is 'Short brand used in messages, posts and screens.';

alter table public.company_settings add column if not exists directors text;
comment on column public.company_settings.directors is 'Directors of the company, one per line.';
