-- SAC code filled in on new consulting invoices, per business. 998331 is engineering advisory services.
alter table public.company_settings
  add column if not exists consulting_sac text not null default '998331'
  check (consulting_sac ~ '^[0-9]{4,8}$');
comment on column public.company_settings.consulting_sac is
  'SAC code filled in on new consulting invoices. Default 998331, engineering advisory services.';
