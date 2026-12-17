# Server

The FastAPI server of the PMMC team site. Every address starts with `/api`. The list of endpoints is at http://localhost:8000/api/docs while the server is running.

## Where things are

Each folder has one file per feature. To change how SD cards work, look for the SD cards file in each folder.

| Folder | What goes in it |
| --- | --- |
| `app/routes` | The endpoints. They read the request, call a service and return the answer. No SQL here |
| `app/models` | The shape of the data going in and out (Pydantic) |
| `app/services` | The club's rules and the SQL |
| `app/core` | Shared by every feature: settings, database connection, login check |
| `app/commands` | Commands run by hand, such as building the tables |
| `migrations` | Numbered SQL files that build the database. Never change one that has been applied, add a new one |
| `tests` | One file per feature |

`app/main.py` only starts the server and connects the routes.

## Adding a feature

1. Add its tables in a new file in `migrations`.
2. Add a file for it in `models`, `services` and `routes`.
3. Connect the routes in `app/main.py`.
4. Any endpoint with team data takes `person: CurrentPerson`. Without it, the endpoint is open to everyone. One that only the PMMC account may use takes `person: PmmcAccount` instead.
5. Add its tests.

## Adding someone to the team list

Until the Team page exists, run this in the Supabase SQL editor:

```sql
insert into team.members (name, email) values ('Name', 'name@gmail.com');
```

## Commands

Run these in the main project folder.

```powershell
# Build the tables, or add the new ones
docker compose exec server python -m app.commands.migrate

# Run the tests on a temporary database, never on Supabase
docker compose -f compose.test.yaml run --rm --build tests
docker compose -f compose.test.yaml down
```
