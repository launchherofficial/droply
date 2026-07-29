-- Fixes a bug: existing shops got silently hidden when is_published defaulted to false.
update shops set is_published = true where is_published = false;
alter table shops alter column is_published set default true;
notify pgrst, 'reload schema';
