-- Where each piece of equipment is now: with a person, in a bag, in a drive's case, or in storage.

-- A name is never used twice, whatever the type, so search and moving never mix two items up.
create unique index name_used_twice on team.equipment (lower(name));

-- An item with its own name (camera, SD card, drive, bag) has one row here.
-- Identical items, like batteries, have one row for each place, with how many are there.
create table team.equipment_places (
    id bigint generated always as identity primary key,
    equipment_id bigint not null,
    type text not null,  -- the item's type, copied so the rules below can use it
    quantity int not null check (quantity > 0),
    member_id bigint references team.members,  -- the person who has it
    inside_id bigint,  -- the bag it is in, or the drive whose case it is in
    inside_type text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint is_equipment foreign key (equipment_id, type) references team.equipment (id, type),
    constraint holder_does_not_exist foreign key (inside_id, inside_type) references team.equipment (id, type),
    constraint holder_has_a_type check ((inside_id is null) = (inside_type is null)),
    -- Both empty means In storage.
    constraint with_a_person_or_inside check (member_id is null or inside_id is null),
    constraint only_bags_and_drives_hold check (inside_type in ('Bag', 'Drive')),
    constraint no_bag_in_a_bag check (not (type = 'Bag' and inside_type = 'Bag')),
    constraint drive_case_holds_sd_cards check (inside_type <> 'Drive' or type = 'SD card'),
    constraint named_item_is_one check (type not in ('Camera', 'SD card', 'Drive', 'Bag') or quantity = 1)
);

-- Moving to a place that already has some adds to that row.
create unique index same_place_twice on team.equipment_places (equipment_id, member_id, inside_id) nulls not distinct;
create unique index one_place_for_a_named_item on team.equipment_places (equipment_id)
    where type in ('Camera', 'SD card', 'Drive', 'Bag');

create trigger equipment_places_updated_at before update on team.equipment_places
    for each row execute function team.touch_updated_at();

alter table team.equipment_places enable row level security;

-- The rest of what the club has now. Cameras, SD cards and drives were added before.
insert into team.equipment (type, name) values
    ('Bag', 'R6 bag'), ('Bag', 'R10 bag'), ('Bag', 'R50 bag'), ('Bag', '1200D bag'), ('Bag', 'Handycam bag'),
    ('Lens', 'Tamron 70-200mm f2.8'), ('Lens', '16-28mm f2.8'), ('Lens', '18-35mm f1.8'), ('Lens', '18-45mm kit lens'),
    ('Lens', '50mm f1.8'), ('Lens', '18-55mm'), ('Lens', '55-250mm'),
    ('Adapter', 'RF-EF convertor'), ('Adapter', 'Step up ring'), ('Adapter', 'Flash adapter'),
    ('Battery', 'LP-E6 battery'), ('Battery', 'LP-E17 battery, original'), ('Battery', 'LP-E17 battery, Digitek'),
    ('Battery', 'LP-E10 battery, Digitek'), ('Battery', 'Osaka flash battery set'), ('Battery', 'Handycam battery'),
    ('Battery', 'Stick light battery'),
    ('Charger', 'LP-E6 charger'), ('Charger', 'LP-E17 charger, original'), ('Charger', 'LP-E17 charger, Digitek'),
    ('Charger', 'LP-E10 charger'), ('Charger', 'Osaka charger'),
    ('Flash', 'Godox TT685II'), ('Flash', 'Godox TT520'), ('Flash', 'Magmod'),
    ('Filter', 'Blue streak filter'), ('Filter', 'Star filter'), ('Filter', 'UV filter 49mm'), ('Filter', 'UV filter 72mm'),
    ('Light', 'Digitek stick light'),
    ('Mic', 'Boya mic'), ('Mic', 'Dual head lapel mic'), ('Mic', 'Extreme Acoustic mic'), ('Mic', 'Maono AU400 mic'),
    ('Tripod', 'Tripod'), ('Gimbal', 'Phone gimbal');

-- Each bag as the club listed it. Everything else is in storage, until the team moves it.
insert into team.equipment_places (equipment_id, type, quantity, inside_id, inside_type)
select item.id, item.type, places.quantity, bag.id, bag.type
from (values
    ('Canon R6 Mark II', 1, 'R6 bag'), ('RF-EF convertor', 1, 'R6 bag'), ('LP-E6 battery', 2, 'R6 bag'),
    ('LP-E6 charger', 1, 'R6 bag'), ('Blue streak filter', 1, 'R6 bag'), ('Star filter', 1, 'R6 bag'),
    ('UV filter 49mm', 1, 'R6 bag'), ('UV filter 72mm', 1, 'R6 bag'), ('Step up ring', 2, 'R6 bag'),
    ('Tamron 70-200mm f2.8', 1, 'R6 bag'), ('16-28mm f2.8', 1, 'R6 bag'), ('Godox TT685II', 1, 'R6 bag'),
    ('Osaka flash battery set', 2, 'R6 bag'), ('Osaka charger', 1, 'R6 bag'),
    ('L1', 1, 'R6 bag'), ('L2', 1, 'R6 bag'), ('Prograde', 1, 'R6 bag'),

    ('Canon R10', 1, 'R10 bag'), ('RF-EF convertor', 1, 'R10 bag'), ('LP-E17 battery, original', 1, 'R10 bag'),
    ('LP-E17 battery, Digitek', 2, 'R10 bag'), ('LP-E17 charger, original', 1, 'R10 bag'),
    ('LP-E17 charger, Digitek', 1, 'R10 bag'), ('18-35mm f1.8', 1, 'R10 bag'), ('18-45mm kit lens', 1, 'R10 bag'),
    ('50mm f1.8', 1, 'R10 bag'), ('Sandisk', 1, 'R10 bag'),

    ('Canon R50', 1, 'R50 bag'), ('RF-EF convertor', 1, 'R50 bag'), ('LP-E17 battery, original', 1, 'R50 bag'),
    ('LP-E17 battery, Digitek', 2, 'R50 bag'), ('LP-E17 charger, original', 1, 'R50 bag'),
    ('LP-E17 charger, Digitek', 1, 'R50 bag'), ('18-45mm kit lens', 1, 'R50 bag'), ('Flash adapter', 1, 'R50 bag'),

    ('Canon 1200D', 1, '1200D bag'), ('LP-E10 battery, Digitek', 2, '1200D bag'), ('LP-E10 charger', 1, '1200D bag'),
    ('18-55mm', 1, '1200D bag'), ('55-250mm', 1, '1200D bag'),

    ('Handycam', 1, 'Handycam bag'), ('Handycam battery', 2, 'Handycam bag'),

    ('R6 bag', 1, null), ('R10 bag', 1, null), ('R50 bag', 1, null), ('1200D bag', 1, null), ('Handycam bag', 1, null),
    ('Pibox 1 TB', 1, null), ('Seagate 5 TB', 1, null), ('Seagate 2 TB', 1, null),
    ('LP-E10 battery, Digitek', 2, null), ('Osaka flash battery set', 2, null), ('Osaka charger', 1, null),
    ('Stick light battery', 1, null), ('Godox TT520', 2, null), ('Magmod', 1, null), ('Digitek stick light', 1, null),
    ('Boya mic', 1, null), ('Dual head lapel mic', 1, null), ('Extreme Acoustic mic', 1, null),
    ('Maono AU400 mic', 1, null), ('Tripod', 2, null), ('Phone gimbal', 1, null)
) as places (name, quantity, bag)
join team.equipment item on item.name = places.name
left join team.equipment bag on bag.name = places.bag;
