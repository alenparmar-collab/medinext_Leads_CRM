# MediNext Pipeline v10, Team Edition: setup guide

v10 adds real login, roles, and a shared team database on top of v9. That means two
new pieces of infrastructure beyond Netlify: a **Firebase project** (Auth + Firestore)
and a couple of new Netlify environment variables. Budget about 30-40 minutes the
first time. After this one-time setup, adding recruiters is just a form inside the app.

## What you're building

- **Firebase Authentication** — email/password logins, no self-signup.
- **Firestore** — the shared lead database every teammate's browser reads/writes live.
- **firestore.rules** — recruiters can only see/edit their own leads, managers see/edit
  everyone's. This is enforced by Firebase itself, not just hidden in the UI.
- **Two Netlify Functions** — `claude.js` (the existing Gemini AI proxy, unchanged) and
  a new `admin-create-user.js` (lets a manager create recruiter logins from inside the
  app, without ever putting an admin credential in the browser).

## Step 1. Create the Firebase project (5 min)

1. Go to [console.firebase.google.com](https://console.firebase.google.com), sign in,
   click **Add project**.
2. Name it something like `medinext-pipeline`. Google Analytics is optional, you can
   turn it off.
3. Wait for project creation to finish.

## Step 2. Turn on Email/Password sign-in (2 min)

1. In the left sidebar: **Build → Authentication → Get started**.
2. Under **Sign-in method**, click **Email/Password**, enable it, save.
3. Do **not** enable any other sign-in method and do not build a sign-up page, accounts
   are only ever created by a manager (Step 7 and the in-app Team tab).

## Step 3. Create Firestore (5 min)

1. **Build → Firestore Database → Create database**.
2. Choose **Production mode** (not test mode).
3. Pick a location close to your team, confirm.
4. Once it's created, go to the **Rules** tab, delete the default contents, and paste
   in the contents of this repo's `firestore.rules` file. Click **Publish**.

## Step 4. Get your web app config (3 min)

1. **Project settings** (gear icon, top left) → scroll to **Your apps** → click the
   `</>` (web) icon → register an app (nickname anything, e.g. "pipeline-web"). Firebase
   Hosting checkbox: leave unchecked, you're deploying via Netlify.
2. You'll see a `firebaseConfig` object with `apiKey`, `authDomain`, `projectId`, etc.
3. Open `src/firebaseConfig.js` in this repo and replace the placeholder values with
   these real ones. These values are safe to commit, they identify the project but
   don't grant access on their own, your `firestore.rules` and Firebase Auth are what
   actually gate access.

## Step 5. Generate a service account key (3 min)

This is what lets the manager-only "Team" tab create real logins server-side.

1. **Project settings → Service accounts → Generate new private key**. Confirm, a
   `.json` file downloads.
2. Open that file. You'll paste its *entire contents as one line* into a Netlify
   environment variable in Step 7. Keep this file private, do not commit it to git.

## Step 6. Get a Gemini API key (5 min, same as v9)

1. Go to [aistudio.google.com](https://aistudio.google.com), sign in.
2. Create a free API key.
3. This powers research, close plans, replies, and call prep, same as v9, still free
   tier with automatic model fallback.

## Step 7. Deploy to Netlify and set environment variables (10 min)

**If this repo is already connected to Netlify via GitHub** (recommended now that the
code lives in git): push this branch, then in Netlify go to **Site configuration →
Build & deploy**, connect the repo if not already connected, and set the publish
directory to `.` (already set in `netlify.toml`, so usually nothing to change).

**Or drag-and-drop** like v9: on [app.netlify.com](https://app.netlify.com), drag the
whole repo folder onto the deploy area.

Either way, before (or right after) the first deploy:

1. **Site configuration → Environment variables → Add a variable**, add:
   - `GEMINI_API_KEY` = your key from Step 6
   - `FIREBASE_SERVICE_ACCOUNT_JSON` = the *entire contents* of the service account
     JSON file from Step 5, pasted as-is (it's valid as one blob even with newlines
     inside string values, Netlify handles multi-line env var values fine)
2. **Deploys → Trigger deploy → Deploy site** so the functions pick up both variables.
3. Confirm `package.json`'s `firebase-admin` dependency installs during the build (check
   the deploy log). If Netlify skips installing it, add an explicit build command
   `npm install` in **Build & deploy → Build settings**.

## Step 8. Bootstrap the first manager account (5 min)

The in-app Team tab needs an *existing* manager to authorize creating anyone else, so
the very first account is the one manual step:

1. Firebase console → **Authentication → Users → Add user**. Enter your email and a
   password you'll actually use to log in.
2. Copy the **User UID** shown for that new user.
3. **Firestore Database → Data → Start collection** (if `users` doesn't exist yet) named
   `users`. Add a document with **Document ID = that UID**, and fields:
   - `name` (string) — your name
   - `email` (string) — the email you used
   - `role` (string) — `manager`
   - `active` (boolean) — `true`
4. That's it, every account after this one is created from the app's Team tab.

## Step 9. Test it end to end

1. Open your Netlify site URL, sign in with the manager account from Step 8.
2. **Team tab** → add a recruiter (name, email, temp password, role = Recruiter).
   Relay those credentials to them however you'd share a password.
3. In a private/incognito window, sign in as that recruiter, confirm they only see
   Home / Due today / Pipeline / Add lead (no Team or Dashboard tabs, those are
   manager-only).
4. **Add lead tab**: paste a LinkedIn profile's text, hit **Research this profile**. If
   a research card appears, the Gemini key is wired correctly.
5. Add the lead, open it, try the channel switch (LinkedIn/WhatsApp/Email) on the reply
   drafter, and the **Call prep** button.
6. Back in the manager account, open **Dashboard** and confirm the recruiter's touch/
   request counts show up, then reassign that lead to yourself from the lead card and
   confirm it disappears from the recruiter's Due today / Pipeline.

## Notes

- **Nothing auto-sends, still.** Every note, reply, and email draft is copy-to-clipboard
  only. You send everything yourself on LinkedIn/WhatsApp/email; the tool never posts
  anything on your behalf.
- **Costs**: Gemini free tier as in v9 (roughly $0, occasional quota waits at heavy
  usage). Firebase Auth + Firestore have generous free tiers, a small team's daily
  usage here won't come close to them. Netlify Functions are also free-tier at this
  volume.
- **If login fails**: double check `src/firebaseConfig.js` has the real project values,
  not the placeholders, and that Email/Password sign-in is enabled (Step 2).
- **If Team tab account creation fails**: check the Netlify function logs
  (`admin-create-user`) — almost always a missing/malformed `FIREBASE_SERVICE_ACCOUNT_JSON`,
  or the signed-in account's `users/{uid}` doc doesn't have `role: "manager"`.
- **If research/replies fail**: same as v9, check `GEMINI_API_KEY` is set and redeployed,
  and check console.aistudio.google.com for quota.
- Firestore data is shared and live: the same lead, same activity log, updates on your
  phone, laptop, and every teammate's device the moment it changes, no more per-browser
  localStorage silo.
