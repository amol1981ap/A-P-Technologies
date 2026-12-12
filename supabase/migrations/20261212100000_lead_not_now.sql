-- Side stage for leads parked until a date (next_follow_up holds "try again on").
-- Kept in its own migration: a new enum value cannot be used in the transaction that adds it.
alter type public.lead_status add value if not exists 'not_now' after 'quoted';
