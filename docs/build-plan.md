# PMMC Website: Build Plan

**Version:** 2.0, 17 December 2026
**Built from:** SRS v1.5, [database design](database-design.md), [tech stack](tech-stack.md), and the approved screens in the design artifact.

One feature at a time: the server part, then its page, then testing. The next feature starts only when the client says so.

## Order

| Feature | What works at the end | Status |
| --- | --- | --- |
| 1. Setup | Empty server and page in Docker, server connected to Supabase | Done |
| 2. Login | Google login, only for the PMMC account and the team list | Done |
| 3. Calendar | The first page, showing events | Done |
| 4. Events and fests | Adding, editing and deleting them | Done |
| 5. Event and fest pages | Who is covering, clash warnings | Done |
| 6. SD cards | Cards holding an event, transfer to drives | Done |
| 7. Folders and Work page | Who edits or sorts what, progress, ready to mail | Folder endpoints written, waiting for review. Next: ready to mail and the work list, then the pages |
| 8. Old events and search | Finding which drive holds an event | |
| 9. Equipment | Where each item is, moving bags and drives | |
| 10. Team and settings | Members, handing over, restoring deleted items, backup | |

Going online on Vercel and testing with the core team come after these, by about 16 January 2027.

Before going online:

- Google's login prompt shows the Supabase address instead of the site's. Change it once the site has its own address.
- Publish the Google app, so new members don't have to be added as test users.

## Rules for every feature

- Pages and server run in Docker. The database and Google login are on Supabase.
- Each feature adds only the database tables it needs.
- The browser never reads the tables. Every request goes through the server, which checks who is asking.
- Passwords and keys live only in `.env`, which is never saved to GitHub.
- Times are India Standard Time.
- Pages match the approved screens, on laptops and phones, in light and dark.
