-- Brings the inquiry lifecycle and deposit tracking (built for the WeWeb version)
-- into this codebase too, so both stay consistent.

alter table inquiries add column if not exists event_date date;
alter table inquiries add column if not exists inspiration_image_url text;
alter table inquiries add column if not exists quoted_price_cents integer;
alter table inquiries add column if not exists baker_notes text;
-- Expand status to support the fuller lifecycle: new, quoted, deposit_requested, confirmed, closed
alter table inquiries alter column status set default 'new';

alter table orders add column if not exists deposit_cents integer not null default 0;
alter table orders add column if not exists balance_due_date date;
-- payment_status already exists as text; going forward the app will use
-- 'unpaid' | 'deposit_paid' | 'paid_in_full' as the three real values.

notify pgrst, 'reload schema';
