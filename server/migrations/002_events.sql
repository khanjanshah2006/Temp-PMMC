-- Events, and who is covering them. A fest is an event with other events inside it.

create table team.events (
    id bigint generated always as identity primary key,
    name text not null check (btrim(name) <> ''),
    venue text not null check (btrim(venue) <> ''),
    is_fest boolean not null default false,
    parent_event_id bigint references team.events,  -- the fest this event is part of
    starts_on date not null,
    ends_on date not null,
    start_time time,
    end_time time,  -- earlier than start_time means after midnight
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint dates_in_order check (ends_on >= starts_on),
    constraint one_day_event_has_a_start_time check (is_fest or ends_on > starts_on or start_time is not null),
    constraint end_time_needs_a_start_time check (end_time is null or start_time is not null),
    constraint no_fest_inside_a_fest check (not is_fest or parent_event_id is null)
);

create trigger events_updated_at before update on team.events
    for each row execute function team.touch_updated_at();

create table team.event_coverage (
    event_id bigint not null references team.events,
    member_id bigint not null references team.members,
    primary key (event_id, member_id)
);

alter table team.events enable row level security;
alter table team.event_coverage enable row level security;
