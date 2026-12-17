-- When the event's photos and videos were mailed. Set by hand, after the email is sent from Gmail.

alter table team.events add column mailed_at timestamptz;
