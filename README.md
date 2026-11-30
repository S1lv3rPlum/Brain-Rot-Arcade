# Brain Rot Arcade

A private, invite-only 3D hangout where kids walk around as goofy characters, play meme-themed mini-games, and earn tickets. Built with React, Three.js (React Three Fiber), and Firebase, and deployed by GitHub Actions.

## What's here

| Area | Files |
| --- | --- |
| Games list (status: coming-soon, in-test, released, hidden) | `src/config/games.js` |
| Characters, prizes, trophies, quick-chat, default slang | `src/config/catalog.js` |
| Kid flow: splash, device pairing, who's playing, picture PIN, character builder | `src/screens/` |
| 3D world: high camera, joystick, minimap, buildings, friends, emotes, quick-chat, hide and report | `src/world/` |
| Games (Flappy Nugget is the first, marked in-test) | `src/games/` |
| Parent page (`/parent`): house rules, data list, join request, add a device | `src/parent/` |
| Admin dashboard (`/admin`): approve parents, beta testers, remove families, slang, quick-chat, open hours, reports | `src/admin/` |
| Security rules | `firestore.rules`, `database.rules.json` |
| Server code: approvals, pairing, score checks, leaderboards | `functions/` |
| Workflows: checks, preview links, deploy | `.github/workflows/` |

**Temporary world layout:** buildings sit in a ring around the plaza until the real map is ready. Only `src/world/layout.js` needs to change.

**Demo mode:** run locally with `VITE_DEMO=1` to use the app without Firebase (saves to the device only).

## Release a game

In `src/config/games.js`, change the game's `status` and merge the pull request:

- `coming-soon`: construction site for everyone
- `in-test`: open for beta testers (set in `/admin`), with a separate test leaderboard
- `released`: open for everyone

## One-time setup (all in a browser)

The Firebase project is `brain-rot-59f0f`, and its web config is already in `src/lib/firebase.js`.

1. **Blaze plan:** switch the project to pay-as-you-go (needed for Cloud Functions), then set a budget alert in Google Cloud Billing.
2. **Turn on:** Authentication (sign-in providers: Email link and Anonymous), Firestore, Realtime Database (location: United States), and Hosting.
3. **Make a service account key:** Project settings → Service accounts → Generate new private key. Keep this file private.
4. **Add two GitHub repository secrets** (Settings → Secrets and variables → Actions):

   | Secret | Value |
   | --- | --- |
   | `FIREBASE_SERVICE_ACCOUNT` | The whole service account JSON file |
   | `ADMIN_EMAIL` | The admin's email address |

5. **Merge to `main`** and the Deploy workflow publishes everything.
6. **Become admin:** open `/admin`, sign in with the admin email, and tap "Make me admin."
7. **Add your own kids:** open `/parent`, send a join request, then approve it in `/admin`.

## Day to day

Edit on GitHub, open a pull request, try the preview link the bot comments, then merge to go live.

## Run it locally (optional)

```
npm install
npm run dev
```
