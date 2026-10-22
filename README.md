# Mazbien Blueprint

A web app for Mazbien IntelliHub. A manager answers a few questions about their team's pains, gets a recommended AI training package with the reasons why, sees a starting price, and either reserves the package or asks to talk to an expert. No account is needed. An account is optional and lets a client follow their requests.

Built with Next.js (App Router), Tailwind CSS and Supabase (database and sign-in). Deployed on Vercel at https://mazbien-training-project.vercel.app.

> This project uses a newer Next.js than most documentation describes. Read `AGENTS.md` and the guides in `node_modules/next/dist/docs/` before changing framework code.

## Run it locally

1. `npm install`
2. Create `.env.local` with the two values from Supabase (Project Settings > API):
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
   ```
3. `npm run dev`, then open http://localhost:3000.

`npm run build` makes the production build and `npm run lint` checks the code.

## Pages

| Page | What it is |
|---|---|
| `/` , `/packages` | Home and the three packages |
| `/assess/team` > `/assess/pains` > `/assess/goals` | The intake |
| `/recommendation` > `/summary` > `/confirmation` | Recommendation, recap and reserve, thank you |
| `/expert` | Message to a Mazbien expert (no package or price) |
| `/signup`, `/login` | Optional accounts (email and password) |
| `/my-requests` | A signed-in client's own requests |
| `/admin/quotes`, `/admin/quotes/[id]` | Admin only: all requests, Top pains, status, add-ons, notes |

## Database (Supabase)

- `supabase/migrations/001_schema.sql` creates every table, the security rules (Row Level Security on every table) and the reference data (3 packages, 10 pains, 5 add-ons, 2 delivery options). Run it once on a new project in the SQL Editor.
- `supabase/seed.sql` wipes all requests (and their pains, add-ons and notes) and loads 60 fake ones. Paste it into the SQL Editor and run it; run it again any time to reset. It never touches the packages, pains, add-ons, delivery options or admins. Everything in it is invented. Four requests use `client@blueprint-demo.com`, so that demo account's My requests page has data.
- Prices and pains live in the tables, so they can be changed without code.
- Clients send requests through the `submit_request()` function, which checks every answer and works out the price itself.

### Making someone an admin

Create the account first (sign up on the site), then run this in the SQL Editor with their email:

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'someone@example.com';
```

## Sign-in setup (Supabase and Vercel)

- Supabase > Authentication > URL Configuration: set **Site URL** to the live URL and add `https://mazbien-training-project.vercel.app/**` and `http://localhost:3000/**` under **Redirect URLs**.
- Keep **Confirm email** on (Authentication > Sign In / Providers > Email). Requests made before an account existed are matched by confirmed email.
- Vercel > Settings > Environment Variables: the two `NEXT_PUBLIC_SUPABASE_*` values above, for Production (and Preview if you use previews).
