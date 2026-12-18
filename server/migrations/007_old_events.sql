-- Events from before this site. They are kept only to show which drives hold their data.

alter table team.events
    add column is_old boolean not null default false,
    alter column venue drop not null,
    add constraint event_has_a_venue check (is_old or venue is not null),
    drop constraint one_day_event_has_a_start_time,
    add constraint one_day_event_has_a_start_time check (is_old or is_fest or ends_on > starts_on or start_time is not null);
