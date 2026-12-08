# Same Incident?

A mobile-first live voting game for a university workshop on maritime cyber incident reports. The host runs the session on a projected laptop. Students join on their phones, with no accounts and no names.

The host screen shows a QR code, the join code, and how many people have joined. The host opens voting, closes it, reveals the suggested answer, and moves to the next report. Phones follow that pace. While a vote is open, the projector shows only how many submissions are in. After it closes, the projector shows the four choices and the clue the room used most. The suggested answer stays hidden until the host reveals it.

Report D has one extra step. After that vote closes, the host launches a simulated AI claim — “Possible duplicate. Both incidents happened in Rotterdam.” — and the phones vote Supported or Unsupported. The reveal highlights “unnamed Dutch port operator” and explains that report D never names a city.

There is no timer, no individual leaderboard, and no AI API. The claim is fixed text.

## What you need

- Node.js 20 or newer
- A free [Supabase](https://supabase.com) project
- A public HTTPS host so student phones can open the QR code. Vercel and Netlify both work. `localhost` does not: a phone cannot open your laptop’s loopback address.

## 1. Create the database

1. Create a Supabase project.
2. Open **SQL Editor → New query**.
3. Paste the whole of `supabase/schema.sql` and run it.

That script creates the session, participant, and vote tables, the host-only key table, and the live-update publication. It is safe to run again if you change a function. It does not delete rooms you have already created.

Use the **anon public** key in the app. Do not use the **service_role** key. Vite embeds the key in the website, and the service role key bypasses every permission.

To wipe rehearsal data later:

```sql
drop table if exists public.votes, public.participants, public.session_hosts, public.sessions cascade;
```

Then run `supabase/schema.sql` again.

## 2. Configure the app

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```bash
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

Find both values in Supabase under **Project Settings → API**.

```bash
npm install
npm run dev
```

Open the printed local address to rehearse on one computer. The host screen warns you when the QR code points at localhost.

## 3. Deploy to a public HTTPS address

The QR code is built from the address in the browser. Create the class session on the deployed site, not on localhost.

Vite reads the environment variables **at build time**. Set them in the host’s project settings before the build, and redeploy if you change them.

### Vercel

1. Install nothing globally. From this folder:

   ```bash
   npx vercel
   ```

2. In the Vercel project, open **Settings → Environment Variables** and add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for Production.
3. Redeploy so the build picks them up:

   ```bash
   npx vercel --prod
   ```

`vercel.json` sends every path to the app, so `/s/K7NP` opens on a phone instead of a 404.

### Netlify

1. Create a site from this folder (`npm run build`, publish directory `dist`).
2. Add the same two environment variables.
3. Redeploy. `netlify.toml` already redirects routes to `index.html`.

## 4. Run the workshop

1. On the projector laptop, open the **HTTPS** site (for example `https://same-incident-game.vercel.app`).
2. Choose **Create a session**. Leave that browser open. The host key is stored in this browser only. Another computer cannot press the pace controls for this room.
3. The QR code opens `/s/` plus the room code. The four-character code under it is the fallback if a camera fails.
4. Ask students to scan, tap **Join**, and wait. Joining does not ask for a name. Refreshing the phone keeps the same anonymous id, and each person can submit once per round.
5. When the room is in, press **Start report A**. Read the baseline and report A together.
6. **Open voting.** Phones show the question. This screen shows only “votes in” out of “joined”.
7. **Close voting.** The bar chart shows New incident, Possible duplicate, Update, and Needs review, with counts, percentages, and the most selected clue.
8. **Reveal explanation** when you want the suggested answer and the one-sentence reason.
9. **Next report** moves every phone to the next pair. Repeat for B, C, and D.
10. After D closes, press **Open AI vote** before revealing D. Phones show the simulated claim and choose Supported or Unsupported.
11. Close that vote, then **Reveal explanation**. Report D’s suggested answer appears, the phrase “unnamed Dutch port operator” is highlighted, and the location claim is marked unsupported because the report never names a city.
12. **Class summary** shows each report’s vote distribution, which report was the most divided, and the percentage who marked the location claim unsupported.

Suggested pace for each report: read, open, close, discuss the chart, reveal, next.

## How a phone behaves

- One column, large buttons, short text.
- The baseline and the current report stay on screen together. Each card is labelled **Published** plus the date.
- “What would you do with this report?” offers New incident, Possible duplicate, Update, and Needs review.
- “Which clue made you decide?” offers the three clues for that report, then **Submit**.
- The phone then says **Vote received**.
- When the host presses Next report, the phone moves on by itself.
- Totals and the answer key stay off the phone while voting is open. The explanation appears on the phone only after the host reveals it. The class chart stays on the projector.

## Preview the layout

`/preview` renders the host and phone screens with sample votes so you can check type size on the projector before the class. It is not a live room, and it shows the answer key. Don’t leave it on the projector once students are in the room.

## Troubleshooting

- **QR code opens nothing on a phone.** The session was created on localhost or plain HTTP. Open the deployed HTTPS site and create a new session there.
- **“The database is missing the workshop tables.”** Run `supabase/schema.sql` in the Supabase SQL editor.
- **Counts freeze.** The app also refreshes the session every two seconds. If it never moves, confirm the SQL script finished and that **Database → Publications** includes `supabase_realtime` with the `sessions` table.
- **The host buttons say this browser can’t host the room.** You are not in the browser that created the session, or site data was cleared. Create a new session.
- **A phone says the vote closed.** The host had already closed that round. One submission is kept per person per round; a second tap does not change it.
- **Environment changes did nothing.** Rebuild and redeploy. Vite does not read `.env.local` on the server at runtime.

## Project map

- `src/pages/HostPage.jsx` — projector controls and live counts
- `src/pages/StudentPage.jsx` — phone join and voting
- `src/lib/content.js` — the baseline, reports A–D, clues, and suggested answers
- `supabase/schema.sql` — shared session state
