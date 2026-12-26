# Dropzone Royale

A 3D battle royale with building, for the browser and for Windows. Both use the same server, accounts, friends and room codes.

## Files

| Folder | What it is |
| --- | --- |
| `public` | The game: pictures, 3D, sound, menus, and the rules in `public/shared` |
| `server` | The online server: website, accounts, friends, parties, matches, payments |
| `desktop` | The Windows app. It holds a copy of `public` and connects to the server |
| `test` | Automated tests |
| `claude` | Only for the copy of the game on claude.ai. Nothing in the website or the Windows app uses it |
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
| `TRUST_PROXY` | `1` when the host puts its own proxy in front (Render, Fly.io). Railway is recognised by itself |
| `PORT` | Set by most hosts. 3000 if it is missing |
| `DOWNLOAD_URL` | Address of the Windows installer, for the download page. On Railway the newest one from the GitHub releases is offered by itself |
| `PUBLIC_URL` | The server's own https address. Only payments need it |
| `MAX_PLAYERS` | 200 if it is missing |
| `LOBBY_SECONDS` | How long the waiting island stays open before a public Battle Royale starts: 5 to 300, 30 if it is missing |
| `FILL_BOTS` | `0` leaves empty places empty in public Battle Royale. Then a match only starts once two players or teams are there. Without it computer players fill them, and their names are marked in the match |
| `DROPMAS` | `auto` follows the dates, `on` runs the event now, `off` switches it off |
| `DROPMAS_START`, `DROPMAS_END` | Dates such as `2026-12-19` and `2027-01-11`. They count from midnight in Chicago |
| `REBOOT_COOLDOWN` | How many seconds a used Reboot Van rests in public matches: 5 to 600, 120 if it is missing |
| `SECOND_CHANCE_UNTIL` | The last storm circle in which a whole team can come back in the Second Chance modes: 1 to 8, 4 if it is missing |
| `OWNER_SETUP_CODE` | Lets you set up the owner account once, at `/owner`. At least 12 characters. See `docs/OWNER-SETUP.md` |
| `OWNER_RESET` | `yes` together with a new setup code puts the old owner sign-in aside, for a lost phone |
| `TURN_URLS`, `TURN_SECRET` | A relay for voice chat, for people whose networks cannot connect directly. Optional. See `docs/PUT-IT-ONLINE.md` |
| `STUN_URLS` | Other helpers for finding a direct voice connection. Without it, free public ones from Google and Cloudflare are used |

`render.yaml` does the same for Render. `.env.example` lists every setting.

If you change the address, put the new one in `desktop/config.json` before building the Windows app. Players never have to enter an address. Somebody with a server of their own can set it under **Settings > Gameplay > Advanced** in the app.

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
3. **Invite** puts them in your party. Or use a code: **Private match > Create room**, and they choose **Join with a code**. Friends only need the game and the room code.
4. Everyone presses **I am ready**, and the leader picks the mode, map and rules and starts.

**Play** without a room looks for a public match. Empty places are filled by computer rivals.

If the connection drops, the server keeps your place in the match and the party for 45 seconds.

The app connects to the server in `desktop/config.json` by itself, and keeps trying when it cannot reach it. The server and the game compare their protocol number first (`DZ.NET` in `public/shared/data.js`). Raise it when the messages between them change.

Nobody gets stuck on a version that does not fit: the server stamps every game file with its contents, an open page loads itself again after an update, and the app opens the game from the server when the server has another version. `test/version.test.py` checks all of that.

## Modes

| Group | Modes |
| --- | --- |
| Battle Royale | Solo, Duos, Trios, Squads, Zero Build (alone or in fours), Second Chance (Duos, Squads), Dropzone Reload (Duos, Squads) |
| Arena, for Hype | Arena Solo, Duos, Trios, Squads. Late Game Solo, Duos, Trios |
| Small arenas | 1v1, Build Fights, Box Fights (1v1, 2v2, 3v3, 4v4, Free For All), Zone Wars |
| Training | Practice, Creative |

**Two islands that take turns.** Public Battle Royale and Arena are played on Classic Island and Secret Agents Island. They change every five minutes for everybody at once, by the server's clock. The Play screen shows which one it is now, which comes next and a countdown. A match that has started keeps its island. In private matches the leader picks any map.

**Arena.** Hype is won with eliminations of real players, with staying alive, with placement and with the win, and lost with the bus fare of the higher divisions. There are ten divisions, a season, a leaderboard with the division and Hype of everybody in it, and the last matches with every point explained. Eliminations heal 50 and give materials. Private matches, practice and computer players give no Hype, beating the same person again and again gives less and less, and somebody on the same internet connection gives nothing. Arena needs an account. With fewer than eight teams of real people a match counts for a part only. The owner can change all numbers on the owner's page. Late Game has a Hype of its own.

**Dropzone Reload** is played on Throwback Isle, a smaller island. Whoever is knocked out returns from the sky after 30 seconds as long as a teammate stands; eliminations, knocks and damage by the team make it quicker. From the fourth storm circle on nobody returns.

**Box Fights** have four arenas in a size for every team size. Everybody starts behind a barrier with the same kit, the arena is as new in every round, and the first team with five rounds wins. Private rooms choose the rounds, the materials, the kit, a sudden death and the teams.

**Creative** opens in The Underworks, an underground hub with twelve portals: weapons on racks in every rarity, halls for aiming, tracking, editing, building, parkour and piece control, two 1v1 rooms, and a room for the island's settings. **Reset Builds** clears what players built and nothing else. Buildings can be saved in three places per map in your own browser and put back later. The host of a private room decides who may build and change settings. The open field from before is still there as a second map. Nothing from Creative can be taken into a match.

## Things on the islands

- **Cars.** Four kinds: sedan, sports car, pickup and SUV, with seats, damage, headlights, a horn and a fuel gauge. Get in with **E**. Petrol stations fill them for free: stop at a pump and hold **E** on foot next to the car. Fuel cans lie near the pumps. Passengers cannot shoot out of a car.
- **Loot Llamas.** Exactly two in every Battle Royale match, never in the same place.
- **Launch Pads** are thrown on the ground or a floor and send everybody who steps on them into the air. **Rift-to-Go** opens a tear that lifts you and teammates beside you into the sky. Both are used up.
- **Vaults** have doors that open with their own keycard only. The captain of the vault's guards carries it, and for some vaults a second card lies in a security chest nearby.
- **Victory Crown.** Winning a public Battle Royale or Arena match gives you a crown to wear in the next one. Whoever eliminates you can pick it up. Winning with a crown on counts in your profile and unlocks the emote Crowned.

## Marks and quick messages

The middle mouse button (or **View** held on a controller) marks what you look at: a place, an enemy, a chest, a weapon with its rarity, a car, a van. Twice quickly marks danger. Teammates see it in the world, on the map, on the compass and hear it. A click on the big map puts a marker there. **J** opens quick messages. Marks of teammates, their messages and single players can be muted in Settings and under **People** in the pause menu.

The server checks each mark: only teammates get it, an enemy can only be marked while he can be seen, and only a few marks per second are allowed.

## Voice chat

Off until you switch it on under **Settings > Voice**. Then you talk with your party and your team. You choose who can talk with you (friends only, party, or party and team), push-to-talk (**V**) or an open microphone with a threshold, the devices, the volume of everybody, and whether you want to hear people near you in Battle Royale as well (both sides have to want it). **N** switches the microphone off and on. Single players can be muted or blocked. A parent can lock the voice settings of an account with a code of four to eight digits.

The sound goes directly from browser to browser, encrypted, and not through the game server. Nothing is recorded. The server decides who may be connected with whom. Direct connections have two limits: some networks do not allow them, and the person at the other end could find out your internet address. A relay solves both (see `docs/PUT-IT-ONLINE.md`).

## Fair play

The server works out everything that matters and also watches for what the game itself can never send: moves faster than time passes, reaching for things far away, tools that belong to Creative or the owner, and aim that jumps onto players or follows them through walls again and again. There are two lists. Things the real game can never send are refused, and enough of them remove the player from the server, with an hour without Arena; the third time within a day it is a ban of 24 hours. Aim that is hard to believe is only written down for the owner to look at: **nobody is removed or banned for playing well**, and delay on the line is taken into account. The **Anti-Cheat** section of the owner's page shows the cases with their evidence, and the owner can take everything back. This makes cheating much harder. It cannot make it impossible: a program that only moves the mouse like a good player looks like a good player.

Enemies, loot and chests that a player cannot know about yet are not sent to the browser at all.

## Knocked, revived, rebooted

In Duos, Trios and Squads a player who loses all health while a teammate is still standing is knocked: crawling, looking around, marking enemies (fire button) and calling for help (aim button) still work. A teammate revives them by holding **E**, **X** or **Square** for ten seconds. They return with 30 health.

Who is eliminated leaves a **Reboot Card** for 270 seconds. A teammate walks over it and holds the same button for ten seconds at any **Reboot Van**. Everybody whose card was collected returns above the van with 100 health, a common pistol, 36 light ammo and, where building is on, 100 wood. A van stands at every named place of the seven Battle Royale maps and rests for two minutes after it was used.

When a whole team is out, it is out. The **Second Chance** modes (and private matches with that rule) bring a whole team back once per match, until the fourth storm circle, at a van that is ready and inside the storm. Private matches can change the pause of a van, the last circle, and whether there are vans at all.

## The owner's page and gifts

`/owner` on the server is a private dashboard for one person: players, Drop Coins, gifts, cosmetics, Battle Pass, events, server, matches, moderation and a log. It needs a user name, a password and a code from an authenticator app, and it does not exist until it is set up once with `OWNER_SETUP_CODE`. See `docs/OWNER-SETUP.md`.

Players with an account can send a friend anything from today's shop, a bundle or the Battle Pass: **Gift to a friend** beside the price. The server checks the price, the coins, the daily limit and whether the friend already has it. Gifts wait until the friend signs in and are opened on the whole screen.

Coins, purchases and gifts are numbered, written into a journal first and then into the accounts and into `ledger.jsonl`, so a crash or a request that arrives twice can neither lose nor double anything. What the owner gives is recorded as given by the owner, never as a purchase, and has nothing to do with the code for payments.

## Dropmas

The winter event runs from 19 December 2026 to 10 January 2027. One present unlocks each day for fourteen days, and missed ones can be opened until the end. While it runs, the menu has a **Dropmas** page (the lodge), the lobby and the Battle Royale maps are in winter, and chests and supply drops are wrapped.

To change the dates or switch it off, either edit `server/event.json` and push it, or set `DROPMAS`, `DROPMAS_START` and `DROPMAS_END` on the server. The variables win over the file. The server's own clock decides what is open. A player's clock is never used, and each present can be opened once per account. Moving the dates within the same year does not hand the presents out again.

Presents are saved in the accounts, so they need a disk that survives restarts (see `docs/PUT-IT-ONLINE.md`).

## Payments (off)

The free game, Drop Coins earned by playing, the shop and the Battle Pass work without any payment company. Buying Drop Coins with real money is built but switched off. To try it, create a [Stripe](https://stripe.com) account and set on the server:

- `STRIPE_SECRET_KEY`: your **test** key, starting with `sk_test_`
- `STRIPE_WEBHOOK_SECRET`: from a Stripe webhook that points to `https://YOUR-SERVER/pay/webhook`, with the events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired` and `charge.refunded`
- `PUBLIC_URL`: `https://YOUR-SERVER`

Card details are typed on Stripe's page and never reach this server. Coins are only given after Stripe's signed message arrives, once per payment, and a refund made in Stripe takes them back. A live key is refused unless `PAYMENTS_LIVE=yes`. Before that you need an adult's verified Stripe account, and you should check the rules for selling to minors, refunds and tax where you live. Nothing for sale changes how strong a player is.

## Accounts and data

Each account is one file in `DATA_DIR/players`. Passwords are stored as scrypt hashes and sign-in keys as hashes too. The folder also holds `ledger.jsonl` (every change of coins), `owner.json`, `owner-log.jsonl`, `game-settings.json`, `bans.json` and `reports.json`. Back up the whole of `DATA_DIR` to keep everyone's progress. Nobody can read a password out of it, but the recovery code is the only way to reset one.

## How it fits together

| File | What it does |
| --- | --- |
| `sim.js` | One match: health, damage, ammo, loot, building, storm, rounds, weather, results |
| `edit.js` | Which shape every editing pattern makes, and which patterns are allowed |
| `world.js` | Collision, ray casts, building grid, structure support, movement, crouching, falling and gliding |
| `move.js` | Climbing: finding the edge, checking that there is room, the path over it, vaults and windows |
| `reboot.js` | Reboot Vans and where they stand, Reboot Cards, Second Chance, calls for help |
| `sky.js` | The dropship's route, diving, gliding and landing |
| `ping.js` | Marks, map markers and quick messages |
| `cars.js` | Driving, seats, damage, fuel, petrol stations |
| `extras.js` | Loot Llamas, Launch Pads, Rift-to-Go, vaults and keycards |
| `boxes.js` | Box Fight arenas and rounds |
| `arena.js` `ranks.js` | Hype and Victory Crowns in a match; divisions, seasons and leaderboards on the accounts |
| `reload.js` | Late Game and Dropzone Reload |
| `creative.js` | The Creative hub, its portals and settings |
| `live.js` | What the owner can change while the game runs, gifts, special modes, cosmetics that are not released yet |
| `wait.js` | The waiting island, the clean start on board the dropship, and loot that falls when its floor is gone |
| `map.js` `maps2.js` `maps3.js` | The maps, built from fixed numbers so everyone gets the same one. The three big islands and the five-minute rotation are in `maps3.js` |
| `dropmas.js` | The winter event: dates, presents, decorations |
| `cosmetics.js` `cosmetics2.js` | Every outfit, pickaxe, emote and so on, the Battle Pass, quests, achievements |
| `meta.js` | XP, levels, coins, shop rotation, rewards |
| `hub.js` | Rooms, friends, invitations, ready, matchmaking, coming back after a lost connection |
| `bots.js` `drills.js` | Computer players and the practice stations |
| `server/store.js` `server/pay.js` | Saved accounts and passwords, the journal and the ledger; Stripe |
| `server/owner.js` `server/owner/` `server/qr.js` | The owner's sign-in and actions, the pages of the dashboard, the QR code |
| `server/guard.js` `server/voice.js` | Anti-cheat; who may talk with whom, relay passwords, parent lock |
| `public/js/marks.js` `cars.js` `extras.js` `boxes.js` `ranked.js` `reload.js` `creative.js` | What belongs to the shared file of the same kind on the screen: models, effects, signs, menus |
| `public/js/voice.js` `talkui.js` | Voice connections; settings, signs and rights around them |
| `public/js/reboot.js` `gifts.js` | The van, its hologram, cards, marks and the screens around them; sending and opening gifts |
| `public/js/input.js` `pad.js` | Keyboard, mouse, touch and controller. All of them start the same actions |
| `public/js/light.js` `land.js` `flora.js` `water.js` `houses.js` `things.js` | Sun and shadows, ground and grass, trees, water, buildings, vehicles and furniture |
| `public/js/body.js` `guns.js` | Bodies, faces, hands and the surfaces of cloth, skin and metal; the 25 guns |
| `public/js/post.js` | Ambient occlusion, sun rays, glow, sharpening, FXAA, motion blur |
| `public/js/builds.js` | Boards, bricks and steel plates of player builds, how they assemble, crack and break; the drawing board and pencil |
| `public/js/editor.js` | Edit mode, pre-edits and scroll reset |
| `public/js/lobby.js` | Locker, shop, Battle Pass, quests, friends, profile, sign-in |
| `public/js/wardrobe.js` `heroes.js` `body2.js` `emotes.js` `dances.js` `pictures.js` | Outfits, bodies, dances, thumbnails and loading screens |
| `public/js/ship.js` `weather.js` `loot.js` | Dropship, falling and contrails; rain, snow, wet ground and the storm; the glow of loot |
| `public/js/lodge.js` `winter.js` | The Dropmas lodge, and what the event adds to the maps |
| `public/js/brush.js` | Ferns, clover, mushrooms, twigs, pebbles, shells and dry stalks between the grass |
| `public/js/songs2.js` `sounds2.js` | Music for the dances, the lodge and winter; newer sounds |

**The server decides everything that matters.** Browsers send movement, aim and button presses. The server works out hits, damage, ammo, building, edits, eliminations, wins and XP, and rejects impossible input. You can only edit your own team's builds. Browsers predict their own movement and building so the game feels instant, and correct themselves if the server disagrees.

Without the server, the match server runs in a background thread on your own computer. Computer rivals, practice and creative all work, and progress is kept there. Friends cannot join until the server is reachable.

## Default controls

| | |
| --- | --- |
| WASD, Shift, Alt | Move, sprint, walk |
| Space, Left Ctrl, T | Jump, climb and glider, crouch (press again to stand), slide |
| Mouse, R | Look, fire, aim; reload |
| 1, 2 to 6, scroll | Pickaxe, weapon slots |
| E | Open, pick up, doors, hold to revive and to use a Reboot Van |
| Middle mouse button, J, L | Mark a place, an enemy or a thing; quick messages; call for help while down |
| Q, X, C, Z | Wall, floor, stairs, roof; click places, right click changes material, R rotates |
| F | Edit your own build, and confirm it |
| While editing | Click or drag over tiles, G or F confirms, right click or scroll wheel resets, Y cancels, R turns stairs |
| U, H | Repair, leave build mode |
| I | Inspect your weapon |
| Tab, M, B, P | Inventory, map, emotes, practice and creative tools |
| V, N | Push to talk, microphone on or off (only with voice chat switched on) |
| In a car | W, S, A, D drive, Space handbrake, E out, H horn, Left Ctrl other seat, C look behind |

Everything can be changed under Settings > Keybinds. New players get V for talking and X for floors. Whoever played before keeps the keys they had (floor V, talk N).

**Climbing.** Run or jump at the top edge of a wall, roof, window, fence, container, rock or balcony, and you pull yourself up. Low things are vaulted without losing speed. **Settings > Gameplay** has automatic climbing, hold jump, press jump, or a key of its own (also for controllers), and a switch for vaulting.

**On the way down** look down to dive faster and ahead to travel further. The glider opens by itself 42 metres above the ground, or earlier with the jump key.

**Escape** opens a small menu in the lobby and in a match: Resume, Settings, Return to Lobby (in a match) and Exit Game. In the app, Exit Game closes the program. In a browser it leaves the server and shows a title screen.

## Controllers

Plug one in or connect it by Bluetooth and press any button. Xbox, PlayStation, Switch Pro and most other controllers work when the browser or Windows recognises them. The game follows whatever you used last, and shows the right button pictures.

| Builder Pro (standard) | Xbox | PlayStation |
| --- | --- | --- |
| Move, look | Left stick, right stick | Left stick, right stick |
| Jump, crouch or slide, sprint | A, RS, LS | Cross, R3, L3 |
| Shoot, aim | RT, LT | R2, L2 |
| Previous and next weapon, pickaxe | LB, RB, Y | L1, R1, Triangle |
| Reload or interact (hold to revive or reboot) | X | Square |
| Build mode, edit | B, hold B | Circle, hold Circle |
| While building: wall, floor, stairs, roof | RT, RB, LT, LB | R2, R1, L2, L1 |
| While building: material, turn | D-Pad left, right | D-Pad left, right |
| While editing: select, confirm, reset, turn stairs, cancel | RT, B, LT, RB, Y | R2, Circle, L2, R1, Triangle |
| Inventory, tools (hold), emotes | D-Pad up, up, down | D-Pad up, up, down |
| Map, mark (hold), menu | View, hold View, Menu | Touchpad or Create, hold it, Options |
| Talk (hold), quick messages (hold) | D-Pad left, right | D-Pad left, right |
| Driving: gas, brake, handbrake, get out | RT, LT, A, X | R2, L2, Cross, Square |

**Settings > Controller** has the Builder Pro and Combat Pro layouts, every button (press or hold, with a warning when two actions clash), look and aim speeds, building and editing speed, turning boost with ramp time, dampening, dead zones, linear or exponential curve, aim assist, vibration, and a live picture of the sticks and buttons.

Aim assist slows the stick near an enemy you can see and follows a small part of the movement between you while a stick is in use. It never turns toward an enemy by itself, never fires, ends behind walls, and is off for mouse players. It can be switched off.

In menus: D-Pad or left stick moves, A or Cross selects, B or Circle goes back, the bumpers change the page, the triggers change the tab, and a keyboard appears on the screen for names, codes and passwords.

## Graphics

**Settings > Video** has Low, Medium, High and Epic, and every part of them by itself: resolution up to 4K, render scale, dynamic resolution with a target frame rate, frame limit, VSync, view distance, textures, grass, effects, FXAA or 4x MSAA, shadows, ambient occlusion, reflections, glow, sun rays and motion blur. On the first start the game lowers the quality by itself until it runs smoothly.

## How building works

Pick a piece and a blue blueprint shows where it will go. Red means it cannot go there. Hold the left mouse button to keep building, and press another piece key while you hold it to switch at once.

- **90s:** hold build with stairs, jump near the top, turn a quarter, floor, wall, stairs.
- **Stairs under your feet** lift you to their top, so you can build up while running, jumping or falling.
- **Pre-edits:** with a piece in hand and nothing of your own under the crosshair, press the edit key and pick tiles. The next pieces come out in that shape. Reset it the same way.
- **Materials:** wood is quick and weak, brick is in between, metal is slow and strong. New builds gain strength while they go up.

**Settings > Gameplay > Use fast editing settings** turns on turbo building, confirm on release and scroll wheel reset together. Each one also has its own switch: turbo building, automatic build confirmation (the key alone builds), confirm edit on release, confirm reset on release, instant reset, scroll wheel reset, no pre-edits, and mouse speed for building and editing.

## How editing works

Stand near a build your team made and press F. A grid appears over it.

- **Walls, 3 by 3.** Tiles you pick become openings. Two tiles from the ground up make a doorway with a door. Four tiles, two wide and two high, make a round arch. Three in a top corner cut the wall on a slope. Any pattern that keeps the wall in one supported piece is allowed.
- **Floors, 2 by 2.** Pick corners to remove them.
- **Roofs, 2 by 2.** Pick corners to lift them, which makes slopes, ridges and corner covers.
- **Stairs.** Drag from the bottom step to the top step. A straight drag makes full or half stairs, a bent drag makes a corner flight, and a drag around makes a U shape. The direction follows your drag.

The see-through preview shows the shape before you confirm it. Settings > Gameplay has confirm on release and one-press reset.

## Tests

```
npm test               # rules, climbing, editing, matches, modes, online, accounts, shop, payments, waiting island, loot, Dropmas, reviving and vans, owner and gifts, sound, anti-cheat, Arena, cars, llamas, pads, vaults, Box Fights, Late Game, Reload, Creative, voice
npm run test:load      # 50 connections in one match
npm run test:browser   # two browsers, two accounts and more. Needs Python with playwright installed
python3 test/building.test.py  # 90s, ramp rushes, fast edits and two players building at once, with internet delay
python3 test/desktop.test.py   # two windows of the desktop app
python3 test/controller.test.py  # a simulated controller through every menu and a match
python3 test/graphics.test.py    # every graphics option
python3 test/escape.test.py      # the Escape menu, leaving and Exit Game
python3 test/four.test.py        # climbing with real keys, the lodge, emotes between two players, winter maps
python3 test/lagclimb.test.py 90 # climbing with 90 ms of delay each way while a second player watches
python3 test/reboot.test.py      # three players: knocked, revived, rebooted, Second Chance, with keys and a simulated controller
python3 test/owner.test.py       # the dashboard with real clicks, gifts between two players, events, a ban
python3 test/vault.test.py       # guards, the captain's keycard and a vault, with two players
python3 test/cars.test.py        # driving, passengers, petrol, crashes, seen by a second player
python3 test/extras.test.py      # llamas, pads, rifts, vaults
python3 test/boxes.test.py       # Box Fights with real players on both teams
python3 test/quick.test.py       # Late Game, Reload, Play again
python3 test/creative.test.py    # the hub, portals, racks, settings, saved buildings
python3 test/voice.test.py       # sound that really travels between browsers, mute, block, parent lock
```

The font is Saira, under the SIL Open Font License (`public/vendor/fonts/OFL.txt`). three.js is under the MIT license. Everything else was made for this game.
