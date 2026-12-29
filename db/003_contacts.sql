-- Po 001_storage.sql. Wydzielony dokument dla zgłoszeń z formularza kontaktowego.
begin;
alter table pm_store drop constraint if exists pm_store_scope_check;
alter table pm_store add constraint pm_store_scope_check check(scope in ('catalog','drafts','contacts'));
commit;
