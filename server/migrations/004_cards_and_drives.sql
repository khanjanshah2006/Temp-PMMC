-- SD cards and drives, and which events are on them.

create table team.equipment (
    id bigint generated always as identity primary key,
    name text not null check (btrim(name) <> ''),
    type text not null check (type in (
        'Camera', 'Lens', 'Battery', 'Charger', 'SD card', 'Drive', 'Bag', 'Flash',
        'Light', 'Mic', 'Filter', 'Adapter', 'Tripod', 'Gimbal', 'Other'
    )),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    unique (id, type)  -- lets the tables below ask for a card or a drive
);

create trigger equipment_updated_at before update on team.equipment
    for each row execute function team.touch_updated_at();

-- Cards that still hold an event. The row goes away when the card is transferred.
create table team.event_cards (
    event_id bigint not null references team.events,
    sd_card_id bigint not null,
    type text not null generated always as ('SD card') stored,
    primary key (event_id, sd_card_id),
    constraint must_be_an_sd_card foreign key (sd_card_id, type) references team.equipment (id, type)
);

-- Drives with a copy of an event.
create table team.event_drives (
    event_id bigint not null references team.events,
    drive_id bigint not null,
    type text not null generated always as ('Drive') stored,
    primary key (event_id, drive_id),
    constraint must_be_a_drive foreign key (drive_id, type) references team.equipment (id, type)
);

alter table team.equipment enable row level security;
alter table team.event_cards enable row level security;
alter table team.event_drives enable row level security;

-- What the club has now.
insert into team.equipment (type, name) values
    ('SD card', 'L1'), ('SD card', 'L2'), ('SD card', 'Prograde'), ('SD card', 'Sandisk'),
    ('Drive', 'Pibox 1 TB'), ('Drive', 'Seagate 5 TB'), ('Drive', 'Seagate 2 TB');
