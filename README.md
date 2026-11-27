This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Authentication setup

1. Create a Supabase project. Run [`supabase/schema.sql`](./supabase/schema.sql) in the SQL Editor to create the private `assignments` table and row-level security policies.
2. Copy [`.env.example`](./.env.example) to `.env.local` and fill in the project URL and anon key. Add the same variables in Vercel (Production and Preview).
3. In Supabase Auth settings: enable Email and Google providers, set the Site URL to your deployed URL, and add your deployed URL plus `http://localhost:3000/**` to Redirect URLs.
4. For Google, add `https://<project-ref>.supabase.co/auth/v1/callback` as an authorized redirect URI in Google Cloud, and paste the client ID/secret into Supabase.
5. Configure an SMTP provider for password-reset emails in production.

Assignments are stored per user in Supabase; the legacy `localStorage` array is imported once when a user first signs in, and new accounts start empty.

## Assignment file import setup

The New Assignment modal can read a teacher's assignment sheet (`.pdf`, `.docx`, `.txt`, max 3 MB) and pre-fill the form. Files are processed in memory and never stored.

1. Re-run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor. It is safe to re-run and adds the `upload_usage` table plus the `consume_upload_quota` function.
2. Create a free Gemini API key at [Google AI Studio](https://aistudio.google.com/apikey) and add `GEMINI_API_KEY` to `.env.local` and to Vercel (Production and Preview). `GEMINI_MODEL` is optional and defaults to `gemini-3.5-flash-lite`.
3. Redeploy after adding the Vercel variables.

The API route calls Gemini server-side. Limits are 3 imports per user per day, 20 per day globally, and 2 per minute globally. Long documents are truncated to 12,000 characters. Scanned PDFs with no selectable text are rejected with a message asking the user to fill the form manually.

**Note on free-tier data use:** Google states that content submitted on the Gemini API free tier may be used to improve its products. Do not use this feature with documents you are not comfortable sending to Google under those terms.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
