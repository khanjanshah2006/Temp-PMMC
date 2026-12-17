-- The work after an event: a folder for each camera and one for the videos, each divided into parts.

create table team.folders (
    id bigint generated always as identity primary key,
    event_id bigint not null references team.events,
    camera_id bigint,  -- empty means the Videos folder
    type text not null generated always as ('Camera') stored,
    label text not null default '',  -- tells two folders of the same camera apart
    deleted_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint must_be_a_camera foreign key (camera_id, type) references team.equipment (id, type),
    constraint videos_have_no_label check (camera_id is not null or label = '')
);

-- "nulls not distinct" also keeps an event to one Videos folder.
create unique index same_folder_twice on team.folders (event_id, camera_id, lower(label))
    nulls not distinct where deleted_at is null;

-- Every folder has at least one part. Splitting a folder adds another.
create table team.parts (
    id bigint generated always as identity primary key,
    folder_id bigint not null references team.folders,
    assignee_id bigint references team.members,  -- who edits or sorts it
    description text not null default '',  -- such as "photos 1 to 400"
    status text not null default 'pending' check (status in ('pending', 'in_progress', 'uploaded')),
    deleted_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint started_work_has_someone check (status = 'pending' or assignee_id is not null)
);

create index on team.parts (folder_id);

create trigger folders_updated_at before update on team.folders
    for each row execute function team.touch_updated_at();
create trigger parts_updated_at before update on team.parts
    for each row execute function team.touch_updated_at();

alter table team.folders enable row level security;
alter table team.parts enable row level security;

-- What the club has now.
insert into team.equipment (type, name) values
    ('Camera', 'Canon R6 Mark II'), ('Camera', 'Canon R10'), ('Camera', 'Canon R50'),
    ('Camera', 'Canon 1200D'), ('Camera', 'Handycam');
