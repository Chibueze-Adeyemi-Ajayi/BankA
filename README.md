# BankA

A dummy mobile bank for trying **Jilo Intelligence KYC** end to end. The bank itself is fake and lives in memory (restart the server and it is empty); what is real is every call to Jilo.

## What it does

1. **Create an account** with a name, date of birth and BVN or NIN.
2. **Tier 1 verification**: BankA calls `POST /api/v1/kyc/onboarding/initiate`, shows Jilo's hosted face-check page inside the phone, then reads the outcome with `GET /api/v1/kyc/customers/search`.
3. **Upgrade to Tier 2, then Tier 3**: `POST /api/v1/kyc/tier-upgrades/sessions` returns the hosted page for the documents; BankA then follows `GET /api/v1/kyc/tier-upgrades/sessions/{id}` until an officer approves it in your Jilo dashboard.
4. **Limits follow the tier**: sending and the balance cap are enforced by BankA (Tier 1 ₦50,000 a day, Tier 2 ₦200,000, Tier 3 ₦1,000,000; these are demo limits).

The **Jilo console** beside the phone (wide screens) lists every call BankA makes to Jilo and the answer.

## Run it

```bash
cp .env.local.example .env.local     # then fill it in
npm install
npm run dev                           # http://localhost:3100
npm test
```

You need, from your Jilo dashboard: a **secret test key** (`jilo_sk_test_…`) and the `workflow_id` of an **individual workflow** whose steps cover the tiers. The secret key is only ever used on BankA's server.

## Install it on a phone (Android and iOS)

BankA is an installable web app (a PWA): add it to the home screen and it opens full screen, with its own icon, like an app.

- **Android (Chrome):** open BankA, tap **Install** on the card on the welcome screen (or the menu ⋮, then **Install app**). It appears in your app drawer.
- **iPhone / iPad:** open BankA in **Safari**, tap **Share**, then **Add to Home Screen**, then **Add**. iOS gives no install button, so the app shows these steps on the welcome screen and under Profile.
- **Not inside another app's browser** (Instagram, Facebook, LinkedIn, a WebView): those cannot add to the home screen. Open the link in Safari or Chrome.

**It must be served over HTTPS** (`localhost` is fine on the same computer, a plain `http://192.168…` address on your phone is not), and the camera for the face check needs HTTPS too. To try it on a real phone, put BankA on a host that gives you HTTPS (for example Vercel), or use a tunnel (`cloudflared tunnel --url http://localhost:3100` or ngrok) while it runs on your computer. Install from a production build (`npm run build && npm start`): the service worker is only registered there.

Then add that exact HTTPS address to the origins Jilo allows for embedding, or the verification page will not show inside the app (use "Open in a new tab" meanwhile).

What the installed app does and does not do: it opens full screen with safe-area handling for the notch and home bar, shows a calm "You are offline" page if there is no connection, and **never** serves balances, KYC status or any `/api` call from a cache. It has no push notifications and no offline banking.

Icons are drawn by `scripts/make-icons.mjs` (`node scripts/make-icons.mjs`).

## Deploy on Render

Render gives you HTTPS automatically, which the install-to-home-screen and the face-check camera both need.

1. **Push the code to GitHub** (this folder is already a repo with `origin` at `github.com/Chibueze-Adeyemi-Ajayi/BankA`, branch `dev`): `git push`. `.env.local` is ignored, so your key does not go up.
2. **In Render:** New → **Blueprint** → choose the repo and the `dev` branch (it reads `render.yaml`). Or New → **Web Service** with: runtime **Node**, build command `npm ci && npm run build`, start command `npm start`, health check path `/api/me`, **one instance**.
3. **Set the environment variables** (Environment tab): `JILO_API_KEY` (your secret test key), `JILO_WORKFLOW_ID`, and optionally `JILO_TIER2_WORKFLOW_ID` / `JILO_TIER3_WORKFLOW_ID`. `JILO_BASE_URL` is already the sandbox. Set `NODE_VERSION=22` if you do not use the blueprint.
4. **Allow the new address in Jilo:** add `https://<your-service>.onrender.com` to the origins Jilo allows for embedding in your environment, or the verification page shows blank inside the app (the "Open in a new tab" link still works).
5. Open the URL on your phone and add it to the home screen (see above).

Things that matter on Render:
- **BankA forgets everything** when the service restarts, redeploys, or (free plan) falls asleep after about 15 idle minutes and wakes with a cold start of up to a minute. Accounts and sessions are in memory by design. Sign up again after a restart. Keep it at **one instance**: two would each have their own memory.
- **The Jilo console and Reset button are off in production** (they have no sign-in, so anyone with the URL could read the verification calls or wipe the demo). Set `BANKA_DEV_CONSOLE=true` on the service while you are testing, and back to `false` when you share the link.
- The secret key stays on Render's server. It is never sent to the browser.

## Things to know

- **Jilo only frames its pages on allowed origins.** If the verification page is blank inside the phone, ask Jilo to allow `http://localhost:3100` for embedding, or use "Open in a new tab" under the page: the phone keeps checking Jilo and updates itself.
- **Approvals happen in the Jilo dashboard.** After a customer sends their documents, the upgrade shows "under review" until an officer approves it (or the workflow approves it automatically). BankA polls; no webhook is needed on localhost.
- **Sandbox sample**: the sign-up screen has a button that fills the sample applicant from Jilo's docs (BVN `22222222222`).
- Tier 1 needs the customer to be verified before anything can be sent; adding money is capped by the tier's balance limit, which is the quickest way to feel the upgrade.
