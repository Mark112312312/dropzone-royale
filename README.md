# Dropzone Royale

A 3D battle royale with building, for the browser and for Windows. Both use the same server, accounts, friends and room codes.

## Files

| Folder | What it is |
| --- | --- |
| `public` | The game: pictures, 3D, sound, menus, and the rules in `public/shared` |
| `server` | The online server: website, accounts, friends, parties, matches, payments |
| `desktop` | The Windows app. It holds a copy of `public` and connects to the server |
| `test` | Automated tests |
| `.github/workflows` | Builds and tests the Windows installer on GitHub |

## 1. Put the server online

The server has to run on a computer that is always on, and yours at home is not a good choice. Everything here is ready for [Railway](https://railway.com):

1. Put this folder in a GitHub repository.
2. In Railway, open the `dropzone-royale` project, choose the `dropzone` service, then Settings > Source > Connect Repo, and pick the repository. It builds from the `Dockerfile`.
3. Open the service's address followed by `/health`. It answers `{"ok":true, ...}` when the server is running.

Starting over somewhere else needs: a host that runs Docker or Node.js 18+ and allows WebSockets, a disk that survives restarts, and these variables.

| Variable | Meaning |
| --- | --- |
| `DATA_DIR` | Folder on the permanent disk where accounts are kept, for example `/data` |
| `TRUST_PROXY` | `1` when the host puts its own proxy in front (Railway, Render, Fly.io) |
| `PORT` | Set by most hosts. 3000 if it is missing |
| `DOWNLOAD_URL` | Address of the Windows installer, for the download page |
| `PUBLIC_URL` | The server's own https address. Only payments need it |
| `MAX_PLAYERS` | 200 if it is missing |

`render.yaml` does the same for Render. `.env.example` lists every setting.

If you change the address, put the new one in `desktop/config.json` before building the Windows app. Players can also enter another address in the app, on the Play screen or under Profile.

**Try it on your own computer first:** `npm install`, then `npm start`, then open http://localhost:3000. Friends on the same Wi-Fi can open `http://YOUR-ADDRESS:3000`.

## 2. Make the Windows download

**On GitHub (nothing to install).** Push to the `main` branch. The "Windows build" workflow builds the installer on a real Windows computer, installs it, plays a short test match, and puts two files on the repository's Releases page:

- `DROPZONE-ROYALE-Setup.exe` installs the game with a desktop icon.
- `DROPZONE-ROYALE-Portable.exe` runs without installing.

The link that always points to the newest installer is
`https://github.com/YOUR-NAME/YOUR-REPOSITORY/releases/latest/download/DROPZONE-ROYALE-Setup.exe`.
Set it as `DOWNLOAD_URL` on the server. Then `https://YOUR-SERVER/download` is one page to send to friends. The repository has to be public for others to download from it.

**On your own computer.** In `desktop`: `npm install`, then `npm run windows`. The files appear in `release`. You can also put the installer in a folder called `downloads` next to `server`, and the server offers it itself.

The installer is not signed, because a certificate costs money. Windows warns about that the first time: More info > Run anyway.

## 3. Play with friends

1. Everyone opens the game and creates an account (Play screen or Profile). Write down the recovery code. It is the only way back in after a forgotten password.
2. **Friends > Add a friend**, with their name or friend code. When they accept, you see when they are online.
3. **Invite** puts them in your party. Or use a code: **Private match > Create room**, and they choose **Join with a code**.
4. Everyone presses **I am ready**, and the leader picks the mode, map and rules and starts.

**Play** without a room looks for a public match. Empty places are filled by computer rivals.

If the connection drops, the server keeps your place in the match and the party for 45 seconds.

## Payments (off)

The free game, Drop Coins earned by playing, the shop and the Battle Pass work without any payment company. Buying Drop Coins with real money is built but switched off. To try it, create a [Stripe](https://stripe.com) account and set on the server:

- `STRIPE_SECRET_KEY`: your **test** key, starting with `sk_test_`
- `STRIPE_WEBHOOK_SECRET`: from a Stripe webhook that points to `https://YOUR-SERVER/pay/webhook`, with the events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired` and `charge.refunded`
- `PUBLIC_URL`: `https://YOUR-SERVER`

Card details are typed on Stripe's page and never reach this server. Coins are only given after Stripe's signed message arrives, once per payment, and a refund made in Stripe takes them back. A live key is refused unless `PAYMENTS_LIVE=yes`. Before that you need an adult's verified Stripe account, and you should check the rules for selling to minors, refunds and tax where you live. Nothing for sale changes how strong a player is.

## Accounts and data

Each account is one file in `DATA_DIR/players`. Passwords are stored as scrypt hashes and sign-in keys as hashes too. Back up that folder to keep everyone's progress. Nobody can read a password out of it, but the recovery code is the only way to reset one.

## How it fits together

| File | What it does |
| --- | --- |
| `sim.js` | One match: health, damage, ammo, loot, building, storm, rounds, weather, results |
| `edit.js` | Which shape every editing pattern makes, and which patterns are allowed |
| `world.js` | Collision, ray casts, building grid, structure support, movement, crouching |
| `map.js` `maps2.js` | The 14 maps, built from fixed numbers so everyone gets the same one |
| `cosmetics.js` | Every outfit, pickaxe, emote and so on, the Battle Pass, quests, achievements |
| `meta.js` | XP, levels, coins, shop rotation, rewards |
| `hub.js` | Rooms, friends, invitations, ready, matchmaking, coming back after a lost connection |
| `bots.js` `drills.js` | Computer players and the practice stations |
| `server/store.js` `server/pay.js` | Saved accounts and passwords; Stripe |
| `public/js/lobby.js` | Locker, shop, Battle Pass, quests, friends, profile, sign-in |
| `public/js/wardrobe.js` `emotes.js` `pictures.js` | Cosmetic models, dances, thumbnails and loading screens |

**The server decides everything that matters.** Browsers send movement, aim and button presses. The server works out hits, damage, ammo, building, edits, eliminations, wins and XP, and rejects impossible input. You can only edit your own team's builds. Browsers predict their own movement and building so the game feels instant, and correct themselves if the server disagrees.

When the page is opened without the server (for example as a Claude page), the match server runs in a background thread of the browser. Computer rivals, practice and creative all work, and a friend can join through the page. In that case the host's browser is the referee and progress is kept in browser storage, so it is not cheat-proof.

## Default controls

| | |
| --- | --- |
| WASD, Shift, Alt | Move, sprint, walk |
| Space, Left Ctrl, T | Jump and glider, crouch (press again to stand), slide |
| Mouse, R | Look, fire, aim; reload |
| 1, 2 to 6, scroll | Pickaxe, weapon slots |
| E | Open, pick up, doors, hold to revive |
| Q, V, C, Z | Wall, floor, stairs, roof; click places, right click changes material, R rotates |
| F | Edit your own build, and confirm it |
| While editing | Click or drag over tiles, G or F confirms, right click resets, Y cancels, R turns stairs |
| U, H | Repair, leave build mode |
| I | Inspect your weapon |
| Tab, M, B, P | Inventory, map, emotes, practice and creative tools |

Everything can be changed under Settings > Keybinds.

## How editing works

Stand near a build your team made and press F. A grid appears over it.

- **Walls, 3 by 3.** Tiles you pick become openings. Two tiles from the ground up make a doorway with a door. Any pattern that keeps the wall in one supported piece is allowed.
- **Floors, 2 by 2.** Pick corners to remove them.
- **Roofs, 2 by 2.** Pick corners to lift them, which makes slopes, ridges and corner covers.
- **Stairs.** Drag from the bottom step to the top step. A straight drag makes full or half stairs, a bent drag makes a corner flight, and a drag around makes a U shape. The direction follows your drag.

The see-through preview shows the shape before you confirm it. Settings > Gameplay has confirm on release and one-press reset.

## Tests

```
npm test               # rules, editing, matches, modes, online, accounts, friends, shop, payments
npm run test:load      # 30 connections in one match
npm run test:browser   # two browsers, two accounts and more. Needs Python with playwright installed
python3 test/desktop.test.py   # two windows of the desktop app
```

The font is Saira, under the SIL Open Font License (`public/vendor/fonts/OFL.txt`). three.js is under the MIT license. Everything else was made for this game.
