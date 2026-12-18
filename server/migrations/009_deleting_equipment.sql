-- Deleted equipment is hidden, and can be restored for 30 days. Its name is free to use again meanwhile.

alter table team.equipment add column deleted_at timestamptz;

drop index team.name_used_twice;
create unique index name_used_twice on team.equipment (lower(name)) where deleted_at is null;
