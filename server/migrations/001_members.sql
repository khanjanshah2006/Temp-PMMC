-- The team list. The PMMC account is not in it: its email is in the server's settings.
-- The schema "team" is not open to browsers; only our server reads it.

create function team.touch_updated_at() returns trigger language plpgsql as $$
begin
    new.updated_at = now();
    return new;
end $$;

create table team.members (
    id bigint generated always as identity primary key,
    name text not null check (btrim(name) <> ''),
    role text not null default 'Core member' check (role in ('Convenor', 'Dy. Convenor', 'Core member')),
    email text not null unique check (email = lower(btrim(email)) and email like '%_@_%'),
    left_at timestamptz,  -- empty means active
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create trigger members_updated_at before update on team.members
    for each row execute function team.touch_updated_at();

-- No policies, so anything that is not our server sees nothing.
alter table team.members enable row level security;
