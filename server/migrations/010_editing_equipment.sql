-- Two items of different types can share a name, like a bag and a camera both called "R6".
drop index team.name_used_twice;
create unique index name_used_twice on team.equipment (type, lower(name)) where deleted_at is null;

-- Changing an item's type changes the copies of it that the place rules use.
alter table team.equipment_places
    drop constraint is_equipment,
    add constraint is_equipment foreign key (equipment_id, type) references team.equipment (id, type) on update cascade,
    drop constraint holder_does_not_exist,
    add constraint holder_does_not_exist foreign key (inside_id, inside_type) references team.equipment (id, type) on update cascade;
