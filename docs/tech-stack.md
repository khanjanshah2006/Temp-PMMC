# PMMC Website: Tech Stack

**Version:** 1.0 (approved 17 December 2026)
**Date:** 17 December 2026
**Based on:** SRS v1.2, Database Design v1.1

Choices marked **(my call)** were proposed by the developer and approved by the club with this version.

## 1. The stack

| Part | Tool | Job |
| --- | --- | --- |
| Pages | Next.js (React, TypeScript) | Everything people see, on phone and laptop |
| Styling | Tailwind CSS **(my call)** | Look and layout |
| Server | FastAPI (Python) | All reads and changes, permission checks and rules |
| Database | Supabase Postgres, in Mumbai | The eight tables |
| Login | Supabase Auth with Google | Proves which Google account someone is using |
| Hosting | Vercel, free plan (recommended, set up later) | Runs the pages and the server at one address |
| Code | Repository on the PMMC GitHub account, with the developer as a collaborator | Code and its history |

```mermaid
flowchart LR
    U["Phone or laptop"] -->|pages| N["Next.js on Vercel"]
    U -->|"/api requests"| F["FastAPI on Vercel"]
    U -->|"Google login"| A["Supabase Auth"]
    F -->|"checks login"| A
    F -->|"reads and writes"| D[("Supabase Postgres, Mumbai")]
```

## 2. Approaches considered

| Approach | Trade-off | Result |
| --- | --- | --- |
| Next.js + Supabase | One codebase, fastest to build | Recommended by the developer, not chosen |
| Next.js + Neon | Database never pauses for a break, but login needs more setup | Rejected |
| Next.js + FastAPI + Supabase | Uses Python, but has two codebases to build and connect | **Chosen by the club** |

## 3. Decisions from the club

| Question | Answer |
| --- | --- |
| Who writes the code? | Claude writes and explains it |
| Web address | Free address, such as pmmc.vercel.app if available |
| Code | On the PMMC GitHub account from the start. The developer is a collaborator |
| When to set up hosting | Later, once a good amount is built and the team is ready to use it |
| Location | India. Database in Mumbai, times in India Standard Time |

## 4. How the parts work together

- **Development first on one computer (my call):** the pages and the server run in Docker on the developer's computer. The database is a Supabase cloud project from the start (chosen by the client), so only Vercel waits until hosting is set up.
- **One address (my call):** once hosted, the pages and FastAPI are deployed together in one Vercel project, using Vercel Services. Addresses starting with `/api` go to FastAPI, everything else to Next.js.
- **One place for rules (my call):** the browser never reads or writes the tables directly. Every request goes through FastAPI, which checks permissions. Supabase's direct table access is closed, so the public key in the browser gives no data.
- **Login:** Supabase confirms the Google account. FastAPI then checks, on every request, that it is the PMMC account or an active member. Anyone else with a Google account sees a "not on the team list" page and no data.
- **Database changes (my call):** kept as numbered SQL files in the code, so the database can be rebuilt from scratch.
- **Daily cleanup (my call):** a job runs once a day to erase items deleted more than 30 days ago. This daily use should also stop Supabase from pausing the database.

## 5. Free plan limits

Checked on 17 December 2026.

| Service | Limit | What it means for PMMC |
| --- | --- | --- |
| [Supabase](https://supabase.com/pricing) | 500 MB database | Enough, because the site stores text only, never photos |
| [Supabase](https://supabase.com/pricing) | 2 active projects | Plenty for one website |
| [Supabase](https://supabase.com/docs/guides/platform/free-project-pausing) | Pauses after about a week of low activity, with a warning email first. Can be resumed for up to 1 year | The daily job should prevent it |
| [Supabase](https://supabase.com/pricing) | No automatic backups | See the risks below |
| [Vercel](https://vercel.com/docs/plans/hobby) | 1 million function calls and 100 GB of transfer a month | Far more than 8 accounts need |
| [Vercel](https://vercel.com/legal/terms) | Personal or non-commercial use only | Fits a student club |
| [Vercel](https://vercel.com/docs/cron-jobs/usage-and-pricing) | Scheduled jobs at least daily | Enough for the cleanup |

### Hosting options for FastAPI

| Option | Free plan | Verdict |
| --- | --- | --- |
| Vercel | Hosts the pages and FastAPI together at one address | **Recommended** |
| Azure Container Apps | [Monthly free allowance](https://azure.microsoft.com/en-us/pricing/details/container-apps/), and a [student plan](https://azure.microsoft.com/en-us/free/students) with no card | Backup. Tied to one student, and a second service to run |
| Azure App Service | [60 CPU minutes a day](https://azure.microsoft.com/en-us/pricing/details/app-service/linux/), and not meant for live websites | Rejected |
| Google Cloud Run | [Monthly free allowance](https://cloud.google.com/run/pricing), including Mumbai, but needs a billing account | Rejected, could lead to charges |
| Render | Sleeps after 15 minutes and takes [about a minute](https://render.com/docs/free) to wake | Rejected, breaks NF-5 |

FastAPI is built as a standard app with nothing specific to Vercel, so it can move to another host **(my call)**.

## 6. Risks

| Risk | Plan |
| --- | --- |
| [Vercel Services](https://vercel.com/docs/services) is in beta | Put a small test version online when hosting is set up. If it fails, deploy the two parts as separate Vercel projects |
| Problems that appear only once online are found late | Set up hosting as soon as login, events and data tracking work, at least a week before the team starts using the site **(my call)** |
| Vercel's free plan [blocks commits from collaborators](https://vercel.com/docs/deployments/troubleshoot-project-collaboration) on a private repository | Settle when hosting is set up: make the code public, or link the developer's GitHub to the club's Vercel account |
| Two codebases with a month to go | Finish one feature at a time, from database to screen |
| No automatic backups | Build the export (NF-6) early. The PMMC account downloads a copy weekly |
| First page after a quiet period may be slow | Measure it on the test version against the 3-second goal |

## 7. Accounts

- **GitHub:** the PMMC account owns the code. One person should be in charge of its login, because GitHub [does not allow a login shared by several people](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service). Everyone else joins as a collaborator with their own account.
- **Supabase and Google login settings:** created during development. **Vercel:** created when hosting is set up. All under the PMMC Google account, so nothing has to be moved later **(my call)**.
- Passwords and keys are never stored in the code.

## 8. Left for development

Exact versions, Python database library, folder layout and test tools.
