alter table shops add column if not exists closed_message text default 'This drop is currently closed for orders. Check back soon!';
notify pgrst, 'reload schema';

-- Draft/publish workflow for the storefront
alter table shops add column if not exists is_published boolean not null default false;
notify pgrst, 'reload schema';
