-- Deleting events, and keeping the events of a fest within its dates.

alter table team.events add column deleted_at timestamptz;  -- a fest and its events, deleted together, share this time

create function team.check_fest_dates() returns trigger language plpgsql as $$
begin
    if new.deleted_at is not null then
        return null;
    end if;

    if new.parent_event_id is not null then
        -- "for share" makes someone else's change to the fest wait until this event is saved.
        perform from team.events fest
            where id = new.parent_event_id and is_fest and deleted_at is null
                and starts_on <= new.starts_on and ends_on >= new.ends_on
            for share;
        if not found then
            raise check_violation using constraint = 'event_within_its_fest', message = 'event outside its fest';
        end if;
    end if;

    if exists (
        select from team.events
        where parent_event_id = new.id and deleted_at is null
            and (not new.is_fest or starts_on < new.starts_on or ends_on > new.ends_on)
    ) then
        raise check_violation using constraint = 'fest_includes_its_events', message = 'fest leaves out its events';
    end if;
    return null;
end $$;

-- Checked when everything is saved, so a fest and its events can move together.
create constraint trigger fest_dates after insert or update on team.events
    deferrable initially deferred for each row execute function team.check_fest_dates();
