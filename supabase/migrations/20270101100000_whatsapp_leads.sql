-- WhatsApp enquiries into the lead inbox.
-- Messages that reach the WhatsApp Business number through Meta's Cloud API are stored here
-- and linked to a lead. Only the whatsapp-leads function (service key) writes them.

create table public.whatsapp_messages (
  id text primary key,                 -- WhatsApp message id; makes Meta's repeat deliveries harmless
  lead_id uuid references public.leads (id) on delete cascade,
  from_phone text not null,            -- the customer, as WhatsApp sends it (e.g. 919876543210)
  from_name text,                      -- their WhatsApp profile name
  to_number text,                      -- our number that received it
  kind text not null default 'text',   -- text, image, document, audio, location, button, ...
  body text check (body is null or char_length(body) <= 4000),
  ad_headline text,                    -- set when the chat started from a click-to-WhatsApp ad
  direction text not null default 'in' check (direction in ('in', 'out')),
  received_at timestamptz not null default now()
);
create index whatsapp_messages_lead_idx on public.whatsapp_messages (lead_id, received_at);
create index whatsapp_messages_from_idx on public.whatsapp_messages (from_phone, received_at);

alter table public.whatsapp_messages enable row level security;
-- Anyone who can see the lead can see its WhatsApp messages (the leads rules decide who).
create policy "lead viewers read whatsapp messages" on public.whatsapp_messages for select to authenticated
  using (exists (select 1 from public.leads l where l.id = lead_id));
revoke all on public.whatsapp_messages from anon;
revoke insert, update, delete on public.whatsapp_messages from authenticated;

comment on table public.whatsapp_messages is 'WhatsApp messages received on the Business number, linked to leads. Written only by the whatsapp-leads function.';

-- The first-message auto-reply. Empty means no auto-reply.
alter table public.company_settings add column if not exists whatsapp_auto_reply text
  check (whatsapp_auto_reply is null or char_length(whatsapp_auto_reply) <= 1000);
comment on column public.company_settings.whatsapp_auto_reply is 'Sent once to a new WhatsApp enquirer. Empty = off.';
