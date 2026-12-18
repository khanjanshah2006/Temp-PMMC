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

-- Cameras, SD cards and drives were added before. They start In storage, until the team moves them.
-- Everything else is added on the site.
insert into team.equipment_places (equipment_id, type, quantity)
select id, type, 1 from team.equipment;
