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

**Demo mode:** with no Firebase settings, the app runs on its own and saves to the device only. Preview links work before Firebase is set up.

## Release a game

In `src/config/games.js`, change the game's `status` and merge the pull request:

- `coming-soon`: construction site for everyone
- `in-test`: open for beta testers (set in `/admin`), with a separate test leaderboard
- `released`: open for everyone

## One-time setup (all in a browser)

1. **Create the Firebase project** at console.firebase.google.com and switch it to the Blaze (pay-as-you-go) plan. Set a budget alert in Google Cloud Billing.
2. **Turn on:** Authentication (providers: Email link, and Anonymous), Firestore, Realtime Database, and Hosting.
3. **Add a web app** in Project settings and copy its config values.
4. **Make a service account key:** Project settings → Service accounts → Generate new private key.
5. **Add GitHub repository secrets** (Settings → Secrets and variables → Actions):

   | Secret | Value |
   | --- | --- |
   | `FIREBASE_SERVICE_ACCOUNT` | The whole service account JSON file |
   | `FIREBASE_PROJECT_ID` | Your project ID |
   | `VITE_FIREBASE_API_KEY` | `apiKey` from the web app config |
   | `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
   | `VITE_FIREBASE_DATABASE_URL` | `databaseURL` |
   | `VITE_FIREBASE_APP_ID` | `appId` |
   | `ADMIN_EMAIL` | The admin's email address |

6. **Authorized domains:** in Authentication → Settings, add your hosting domain if it isn't listed.
7. **Merge to `main`** and the Deploy workflow publishes everything.
8. **Become admin:** open `/admin`, sign in with the admin email, and tap "Make me admin."
9. **Add your own kids:** open `/parent`, send a join request, then approve it in `/admin`.

## Day to day

Edit on GitHub, open a pull request, try the preview link the bot comments, then merge to go live.

## Run it locally (optional)

```
npm install
npm run dev
```
