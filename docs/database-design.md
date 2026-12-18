# PMMC Website: Database Design

**Version:** 1.3 (version 1.1 approved 17 December 2026; the bag, count, old data and SD card changes wait for approval)
**Date:** 17 December 2026
**Based on:** SRS v1.5
**Covers:** the team area. The public site is a separate project.

Choices marked **(my call)** were proposed by the developer and approved by the club with version 1.1. Those marked **(new, my call)** were added in version 1.2 or 1.3 and are not approved yet.

## 1. Purpose

The team loses track of who covers what, who edits what, what is finished, and what is still on SD cards. The database must answer those four questions correctly, even when several people update it from their phones during a fest.

**Goals**

- Each fact is stored once. Renaming card L1 changes it everywhere.
- Nothing is forgotten on an SD card.
- "Ready to mail" is worked out from the data, never set by hand.
- Records of past members and old events stay readable.

**Not included:** photos or videos, who shot a folder, equipment history, a log of every change, general club members, public site content.

**It has failed if** the team still needs a separate sheet or chat to know where data is.

**Constraints:** zero budget, one maintainer, first version due about 16 January 2027.

## 2. Approaches considered

| Approach | Trade-off | Result |
| --- | --- | --- |
| Relational (Postgres) | More planning now. The database blocks many mistakes itself | **Chosen by the club** |
| Document (such as Firestore) | Quick start, but names are copied into many events and rules depend on website code | Rejected |
| Google Sheets | Familiar, but slow, easy to break and weak when two people edit together | Rejected |

## 3. Decisions from the club

| Question | Answer |
| --- | --- |
| How are SD cards recorded? | For the whole event, only while a card still holds its data. After the transfer the card no longer matters |
| How are drives recorded? | For the whole event, sometimes two or more |
| What does a folder need? | The camera, or Videos, and who edits or sorts it. No card. It can be added before or after the transfer |
| What if a member covers two events at the same time? | Only warn. Saving is never blocked |
| When is an event part of a fest? | Only when someone chooses the fest. Other events can be on the same days |
| Where is equipment nobody is carrying? | In storage. There is one storage place |
| What if a leaving member still has equipment or unfinished work? | They cannot be removed until it is handed over |
| Can one camera have two folders at an event? | Yes, sometimes, with labels to tell them apart |
| Can an event outside a fest last several days? | Yes |
| Does a fest need its own table? | No. A fest is an event that lasts more days |
| Where can an SD card be? | With a person on its own, inside a drive's case, or inside a bag |
| Does each item have a usual bag? | No. Items move between bags often, so only the current place is kept |
| How are batteries, chargers and small items tracked? | By count in each place, with no labels |
| Does each drive have its own case? | Yes |
| How much is kept about data from before this site? | The event and the drive it is on |

## 4. Structure

Nine tables. The [full diagram](database-diagram.html) still shows version 1.1; it is redrawn once version 1.2 is approved.

```mermaid
erDiagram
    events |o--o{ events : "fest contains"
    events ||--o{ event_coverage : "covered through"
    members ||--o{ event_coverage : covers
    events ||--o{ folders : has
    equipment |o--o{ folders : "camera used"
    folders ||--|{ parts : "divided into"
    members |o--o{ parts : "edits or sorts"
    events ||--o{ event_cards : "still on"
    equipment ||--o{ event_cards : "SD card"
    events ||--o{ event_drives : "copied to"
    equipment ||--o{ event_drives : "drive"
    equipment ||--|{ equipment_places : "is at"
    members |o--o{ equipment_places : "has now"
    equipment |o--o{ equipment_places : "bag or drive case"
```

Every table except the three link tables (`event_coverage`, `event_cards`, `event_drives`) has an `id`, `created_at` and `updated_at`. "Optional" means the value can be empty.

### members

| Column | Type | Notes |
| --- | --- | --- |
| name | text | Required |
| role | choice | Convenor, Dy. Convenor, Core member. Display only, gives no extra rights |
| email | text | Required. Google account, stored in lowercase, never repeated |
| left_at | date and time | Optional. Empty means active. Only active members can log in |

Members are never erased. If someone returns, `left_at` is cleared.

The PMMC account is not a member. Its email is kept in the site's settings, so nobody can remove it by mistake **(my call)**. It cannot be added to this table.

### events

Holds ordinary events and fests. A fest is a longer event with other events inside it.

| Column | Type | Notes |
| --- | --- | --- |
| name | text | Required |
| venue | text | Required, except for an old event |
| is_old | yes or no | Yes for an event from before this site, kept only to show where its data is |
| is_fest | yes or no | Yes for a fest. Without it, a fest with no events yet would look like an ordinary event over several days **(new, my call)** |
| parent_event_id | link to events | Optional. The fest this event is part of. Empty for a fest or a standalone event |
| starts_on | date | Required |
| ends_on | date | Required. Same as the start date for a one-day event, never before it |
| start_time | time | Required for a one-day event, optional for a longer or old one |
| end_time | time | Optional. On a one-day event, earlier than the start time means it ends after midnight |
| mailed_at | date and time | Optional. Set when the event is marked as mailed |
| deleted_at | date and time | Optional |

- An event is part of a fest only when the fest is chosen for it. Sharing the fest's dates does not make it part of the fest.
- An event inside a fest has its own coverage, SD cards, drives, folders and mailed date, like any other event.
- Its dates must fall within the fest's dates. A fest cannot be inside another fest.
- The day number is worked out from the dates. The fest's first day is Day 0 **(my call)**.
- Moving a fest to new dates moves the events inside it by the same number of days **(my call)**. Making it only longer or shorter leaves them where they are.
- A fest can also have its own coverage, SD cards, drives and folders, for photos that belong to no single event **(my call)**.
- An old event needs only a name, a date and a drive. It has no SD cards and no folders. It counts as finished, so it never appears on the Work page or as ready to mail. It stays out of the calendar and has no page of its own: it is found by searching on the Cards and drives page, as in the approved screens **(new, my call)**.

### event_coverage

One row for each member covering an event: `event_id` and `member_id`. The pair cannot be repeated.

### event_cards

Which SD cards still hold an event's data.

| Column | Type | Notes |
| --- | --- | --- |
| event_id | link to events | Required |
| sd_card_id | link to equipment | Required. Must be an SD card |

- The pair cannot be repeated. An event can be on several cards, and a card can hold several events.
- The row is removed when the card is transferred, because the card no longer matters then **(new, my call)**.

### event_drives

One row for each drive with a copy of an event's data: `event_id` and `drive_id`. The pair cannot be repeated, and `drive_id` must be a drive.

### equipment

One table for all equipment, including bags, SD cards and drives, so each is entered once.

Cameras, SD cards, drives and bags each have their own name. Every other type is counted: identical items, such as "LP-E17 battery, Digitek", share one name and are tracked by number. This follows from the type, so it is not stored **(changed, my call)**. Adding more of a counted item under the same name adds to it.

| Column | Type | Notes |
| --- | --- | --- |
| name | text | Required. Never repeated among items that are not deleted, whatever the type, ignoring capitals, so search and moving never mix two items up **(changed, my call)** |
| type | choice | Camera, lens, battery, charger, SD card, drive, bag, flash, light, mic, filter, adapter, tripod, gimbal, other. Fixed once added |
| deleted_at | date and time | Optional |

### equipment_places

Where equipment is now. An item with its own name has exactly one row. A counted item has one row for each place it is in, such as 2 in the R10 bag and 2 in the R50 bag.

| Column | Type | Notes |
| --- | --- | --- |
| equipment_id | link to equipment | Required |
| quantity | number | Required, at least 1. Always 1 for an item with its own name |
| member_id | link to members | Optional. The person who has it directly |
| inside_id | link to equipment | Optional. The bag it is in, or the drive whose case it is in |

- Only one of `member_id` and `inside_id` can be filled. Both empty means **In storage**.
- A bag can hold anything except another bag. A drive's case can hold only SD cards **(new, my call)**.
- Moving a bag moves everything in it, because the items point to the bag and only the bag points to a person. A drive with an SD card in its case works the same way.
- The same item and place cannot be repeated. Moving some of a counted item changes the numbers in both places, never the total.

### folders

| Column | Type | Notes |
| --- | --- | --- |
| event_id | link to events | Required |
| camera_id | link to equipment | Must be a camera. Empty means it is the Videos folder |
| label | text | Optional. Needed on the second folder of the same camera, such as "stage" |
| deleted_at | date and time | Optional |

- An event has at most one Videos folder.
- A folder does not record SD cards or drives. Those belong to the event.
- The same event, camera and label cannot be repeated.

### parts

The work on a folder: who does it and how far it is. Every folder has at least one part, created together with the folder. Splitting a folder adds another, so split and unsplit folders work the same way **(my call)**.

| Column | Type | Notes |
| --- | --- | --- |
| folder_id | link to folders | Required |
| assignee_id | link to members | Optional until work starts. The editor, or the person sorting videos |
| description | text | Optional. Such as "photos 1 to 400". Without it, the parts of a split folder are shown as part 1, part 2 |
| status | choice | See below |
| deleted_at | date and time | Optional |

| Stored status | Shown for photos | Shown for videos |
| --- | --- | --- |
| pending | Not started | Not sorted |
| in_progress | Editing | Sorted |
| uploaded | Uploaded to Google Drive | Uploaded to Google Drive |

- A status past the first needs an assignee, so there is always a record of who did the work.
- Status can move backwards, to fix mistakes.
- A Videos folder has exactly one part, so one person sorts it **(my call)**.

## 5. Worked out, not stored

Deleted items are ignored in all of these.

| Shown on the site | How it is worked out |
| --- | --- |
| SD cards still holding data, and from which events | `event_cards` |
| Event progress | Parts uploaded, out of all parts in the event |
| Ready to mail | The event has at least one folder, and every part of every folder is uploaded |
| Still needs the email | Ready to mail, with no `mailed_at` |
| Day number in a fest | Days between the fest's start and the event's start |
| Upcoming events | `ends_on` is today or later, in the club's local time |
| Nobody covering | Upcoming, with no `event_coverage` rows. A fest with events inside is skipped, because its events are checked one by one |
| A member on two events at once | They cover two events whose times overlap. Shown as a warning, never blocked. An event with no end time counts as 2 hours, and an event over several days as busy all day. Covering a fest itself does not count **(new, my call)** |
| A member's workload | Parts where they are the assignee |
| Who has an item | Follow `inside_id` up to a person or storage, such as L1, in Seagate 5 TB, in R6 bag, with Kabir |
| How many of a counted item exist | The sum of its quantities |
| Where an event's data is | `event_cards` and `event_drives`, and then who has each card or drive |

An event can be marked as mailed only when it is ready. If work is added later, the mailed date stays and the event also shows what is left **(my call)**.

## 6. Deleting and restoring

- Deleting sets `deleted_at`. The item disappears from the site and can be restored for 30 days.
- Deleting an event (including a fest) or a folder also hides everything inside it. Restoring it brings back exactly what was there.
- After 30 days the item and its contents are erased for good. Equipment used by a kept folder stays hidden instead, so old events still show "R10".
- If a name was reused in the meantime, restoring asks for a new one.
- Erasing happens whenever the list of deleted items is opened, so it needs no timer **(new, my call)**.
- Restored items that belong to a past member show a warning to reassign them: the Team page shows what each past member still has **(changed, my call)**.
- An SD card with untransferred data cannot be deleted **(my call)**.
- A bag or drive cannot be deleted while anything is inside it **(new, my call)**.
- Removing some of a counted item, such as a battery that died, is a normal edit and is not kept for 30 days. Removing the last one deletes the item and keeps it In storage with how many there were, so a restored item comes back In storage **(new, my call)**.
- Deleting a drive warns which events are on it. Deleting an event warns about data still on cards **(my call)**.
- The last part of a folder cannot be deleted on its own.
- Removing someone from coverage, or a card or drive from an event, is a normal edit and is not kept for 30 days.

## 7. Other rules

**Transfer:** marking a card as transferred asks for the drive or drives. In one step, the drives are added to the event and the card is removed from it. The site then offers Undo, in case it was a mistake **(new, my call)**.

**Uploaded but still on a card:** an event can be ready to mail while one of its cards is not transferred yet. The event page keeps showing the card **(new, my call)**.

**Reusing a card:** a card can hold data from several events. The site warns when a chosen card still has untransferred data, but allows it **(my call)**.

**Removing a member:** blocked while they hold equipment or a bag, have parts that are not uploaded, or are covering upcoming events. Including upcoming coverage is **(my call)**. Finished work stays under their name. New work, coverage and equipment can only go to active members.

## 8. Who can change what

Checked on the server for every request, not only by hiding buttons. The PMMC account can change everything. A personal account can read all team area data except other members' workload pages, and can change only:

| Table | What a personal account can change |
| --- | --- |
| parts | `status`, only where they are the assignee |
| event_cards | Add cards, and mark them as transferred |
| event_drives | Add or remove drives |
| equipment_places | Move items between people, bags, drive cases and storage, without changing the total number |

## 9. Where rules are enforced

| Enforced by | Rules |
| --- | --- |
| Database constraints | Links, cameras, SD cards and drives of the right equipment type, required values, no repeated names, one Videos folder, end date not before start date, status needs an assignee, one place for an item with its own name, only bags and drives hold other items |
| Database triggers | Fest events within the fest dates, no fest inside a fest |
| Website server | Permissions, one part per Videos folder, at least one part per folder, removing a member, transfer needs a drive, mailed only when ready, moving a fest with its events, warnings |

## 10. Check against the SRS

| Requirement | Covered by |
| --- | --- |
| TM-1, TM-3 | members, plus the PMMC email in settings |
| TM-2, TM-4, TM-5 | Section 8 |
| EV-1, EV-2 | events |
| EV-3 to EV-5 | event_coverage, section 5 |
| DT-1, DT-2 | equipment, equipment_places |
| DT-3 | folders |
| DT-4, DT-6 | event_cards |
| DT-5 | event_drives |
| ED-1 to ED-5 | parts |
| ED-6 to ED-8 | Section 5, `mailed_at` |
| DT-7 | events with `is_old`, event_drives |
| IN-1, IN-3 | equipment |
| IN-2, IN-4 to IN-6 | equipment_places, section 5 |
| NF-4 | Section 6 |
| NF-6 | All nine tables can be exported |

## 11. Left for later

- **Tech stack step:** Postgres hosting, login library and its own tables, how the 30-day cleanup runs.
- **Development:** exact SQL, indexes, and tests for the rules above.
- **Public site:** a separate project with its own hosting. Nothing is added here for it.
