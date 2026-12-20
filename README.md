# Resource Directory

A web app where healthcare practices submit their details through a survey, admins review them, and approved practices appear in a public directory that anyone can search.


**Live**

- Dev: https://resource-directory-dev-27a4ab33.up.railway.app
- Test: https://resource-directory-test-a2c1c851.up.railway.app

## Features

**Public site**

- Directory of approved practices in card or list view, with search across names, addresses, categories and every survey answer
- Sorting: daily mix (a fair shuffle that changes once a day), A–Z, Z–A, and nearest (uses the browser's location)
- Open/closed badge based on each practice's hours and time zone
- "Read more" dialog with every answer
- "List your practice" survey built from the database, with browser and server validation, "Other" and "N/A" options, image upload and a spam honeypot

**Admin portal**

- Dashboard: live resources, responses waiting for review, responses in the last 30 days, approval rate, responses per week and resources by category (each chart has a table view)
- Review responses: approve or reject with a note. Approving geocodes the address and publishes the practice.
- Manage resources: filter, edit, hide or delete
- Survey builder: add, edit, reorder and delete questions, map answers to the card, preview, publish versions, duplicate
- Admins: invite by email, change roles, deactivate, and turn new-response emails on or off

## Tech stack

Next.js 16 (App Router) · TypeScript (strict) · PostgreSQL · Prisma · Auth.js · Zod · Nodemailer · PostHog · Recharts · Tailwind CSS · shadcn/ui · Railway

## Project structure

```
prisma/
  schema.prisma       database models
  migrations/         schema history
  seed.ts             first super admin, the survey, sample data
  survey-data.ts      the survey questions
  sample-data.ts      12 fictional practices
src/
  app/                pages, server actions and API routes
    admin/            dashboard, resources, survey builder, responses, admins
    survey/[id]/      public survey
    invite/[token]/   accept an admin invite
    api/              auth, health check, uploaded images
  components/         UI components (shadcn/ui in components/ui)
  lib/                auth, database, survey logic, hours, geocoding, mail, storage
  proxy.ts            protects /admin
```

## Getting started

Requires Node.js 22+ and PostgreSQL.

```bash
npm install
cp .env.example .env      # fill in your values
npx prisma migrate dev
npm run db:seed
npm run dev
```

Open http://localhost:3000 and log in at `/login` with `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.

## Environment variables

| Variable                                                        | Purpose                                                                       |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `DATABASE_URL`                                                  | PostgreSQL connection string                                                  |
| `AUTH_SECRET`                                                   | Session signing secret, different per environment                             |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`                       | The first super admin                                                         |
| `SEED_SAMPLE_DATA`                                              | `false` skips the sample practices                                            |
| `APP_URL`                                                       | Public URL, used in email links                                               |
| `UPLOAD_DIR`                                                    | Where images are saved (`/data/uploads` on Railway)                           |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Email. Without `SMTP_HOST`, emails are printed to the console in development. |
| `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`           | Optional analytics                                                            |

## Scripts

| Script               | What it does                             |
| -------------------- | ---------------------------------------- |
| `npm run dev`        | Start the dev server                     |
| `npm run build`      | Production build                         |
| `npm run start`      | Start the production server              |
| `npm run lint`       | ESLint (kebab-case file names, no `any`) |
| `npm run typecheck`  | TypeScript check                         |
| `npm run format`     | Format with Prettier                     |
| `npm run db:migrate` | Create and apply a migration             |
| `npm run db:seed`    | Seed the database                        |

## Deployment

One Railway project with two environments, **dev** and **test**, each deploying from the branch of the same name. Each has its own Postgres database, its own volume for uploaded images and its own secrets.

Before every deploy, Railway runs `npx prisma migrate deploy && npx prisma db seed`. The seed is safe to rerun: it never changes an existing admin and skips data that already exists. `/api/health` checks the database connection and is used as the health check.

Git flow: feature branches go into `dev` through pull requests, and `dev` is promoted to `test` through a pull request.

## Design decisions

- **Survey versions:** publishing saves a snapshot of the survey. Each response is linked to the version it was answered on, so editing questions never breaks old responses. Publishing an unchanged survey doesn't create a new version.
- **Card mapping:** admins choose which answers fill the card (title, address, hours and so on), so the home page keeps working when the survey changes.
- **Geocoding on approval:** addresses are geocoded with the free US Census geocoder only when a response is approved, so spam never reaches it.
- **Review rules:** only pending responses can be reviewed, and if two admins approve at the same time, only one succeeds.
- **Daily mix:** the order is a hash of each id with the current UTC date, so it changes daily but stays the same across pages.
- **Location privacy:** the visitor's location is rounded to about 100 m in the URL and removed from analytics.
- **Invites:** a random token that is single-use and expires after 7 days. Only its SHA-256 hash is stored.
- **Admin access:** every admin request checks the database, so a deactivated admin is locked out straight away.
- **Images:** checked by their real file signature, up to 2 MB, saved to a local folder or a Railway volume.
- **Notifications:** emailed to opted-in admins after the response is sent back, so a slow mail server never delays the person submitting. Emails contain only the practice name and a link.
- **Analytics:** PostHog loads only when a key is set. Autocapture and session recording are off, and admin, login and invite pages are never sent.

## Known limitations

- **Email on Railway:** Railway's trial plan blocks outgoing SMTP, so emails send in local development but not from the Railway deployments. A paid plan, or a provider with an HTTP API, would fix this without code changes.
- **Not done yet:** GitHub Actions CI, PWA/offline support, and rate limiting on the public survey.
