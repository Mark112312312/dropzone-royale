# Development checklist

Ticked means it was built, run and tested. What was not tested is listed at the end.

## Version 3.1: multiplayer repair and building overhaul

Multiplayer
- [x] Cause of both errors found: the server was never put online, and the download still carried the text of the claude.ai page
- [x] The website and the app contain nothing from claude.ai any more. That page's own parts live in `claude/`
- [x] The app connects by itself to the server it was built with, retries in the background and goes online on its own when the server answers
- [x] Different messages for: no internet, server not answering, your version is too old, the server is older than the game
- [x] Server and game compare their protocol number before anything else
- [x] The server listens on 0.0.0.0 and the host's PORT, and `/health` answers with version and protocol
- [ ] **Server online on Railway.** Project, service, disk, variables and address exist. The code still has to reach the GitHub repository (see the end)
- [ ] **Two players through Railway.** Not possible before the step above

Building
- [x] Blueprint that glides from place to place, blue when it fits, red when it does not, changes piece in the same frame
- [x] Drawing board and pencil in the hands, with the chosen piece drawn on it, seen by the other player too
- [x] Hold to build, switch piece while holding, build while running, jumping and falling
- [x] 90s in both directions, ramp rush, protected ramp rush, box up, high ground retake, floor under you in mid air: played by a script with real key presses
- [x] Stairs under your own feet lift you on top, also with a slow connection
- [x] Pre-edits, checked by the server

Editing
- [x] Window, door, double window, half wall, corner, diagonal and round arch, with the same shape for bullets and players
- [x] Edit and scroll reset five times in a row at about 80 ms each, triple edit in about 240 ms
- [x] Options: confirm on release, reset on release, instant reset, scroll wheel reset, no pre-edits, automatic build confirmation, one button for all fast settings
- [x] Fast edits no longer jump back when the server's answer to an older edit arrives

Materials
- [x] Wood from separate boards on a frame, brick with pale corner stones, metal from ribbed plates with bolts. Walls, floors, stairs and roofs, in every edited shape
- [x] Builds go up part by part. Damage cracks them, loosens parts and knocks parts out. Breaking throws boards, bricks or plates, with its own sound for each material

Sync
- [x] Two players building, editing, resetting and breaking at once with 120 and 180 ms of internet delay: the same builds in both games and in a game that loads everything again from the server

## Version 3

Friends and accounts
- [x] The invite error: the claude.ai page could never connect people who open a public link. The game now has its own server, with accounts, so it does not depend on that page
- [x] Sign up, sign in, sign out, recovery code, guest play, unique names, saved on the server
- [x] Friend requests by name or code, accept, decline, take back, remove, online status
- [x] Invitations: numbered on the server, pop up at once, work once for one person for one minute, accept or decline
- [x] Parties and room codes: names, levels, ready, leader, make leader, remove, leave, public or private, computer rivals on or off
- [x] A lost connection keeps your place for 45 seconds and brings you back into the same match, also after reloading

Movement
- [x] Crouch on Left Ctrl, press again to stand: slower, lower camera and body, crouch walk, seen by others, smaller target, no standing up under a low roof, hold instead of press in Settings, rebindable
- [x] Weapon inspect (I), victory emote with a turning camera

Locker, shop, progress
- [x] 28 outfits, 21 back bling, 30 pickaxes, 13 gliders, 27 emotes, 25 wraps, 13 accessories, 13 loading screens, 29 banners, 16 titles, six rarities, all original
- [x] Every item previews on a character you can turn, says how to get it, and shows in matches
- [x] Emote wheel with eight places you choose
- [x] Battle Pass: 100 tiers, free and premium rows, XP, daily, weekly and season quests
- [x] Item Shop with Drop Coins: daily, weekly and limited items, bundles, confirmation, no buying twice
- [x] Profile: level, stats, favourite mode, 18 achievements, banner, title, match history; daily login reward
- [x] Payments through Stripe, switched off, test keys only until a live switch is set

Windows app
- [x] Installer and portable .exe built, with the game's files, icon and shortcuts inside
- [x] Two windows of the app play each other through a server; settings and account survive a restart; opens without a server

## Version 2 and 1 (kept)

- [x] 1 Editing: grid over your own build, pick, drag, unpick, live preview, confirm, cancel, reset, sounds and animation
  - [x] Walls 3 by 3: every valid pattern (495) checked for shooting and walking through, and against gaps and invisible walls
  - [x] Floors, roofs: corner, diagonal, custom. Stairs: half, full, turned, corner flight, U shape
  - [x] Same shape for every player; rivals' edits and invalid shapes are refused by the match server
- [x] 2 Building: faster placement, rotation, previews, turbo, structure health, weak points when harvesting, piece switching, sensitivity
- [x] 3 Mode screen and 11 modes: Solo, Duos, Squads, Zero Build, Zero Build Squads, 1v1, Build Fights, Box Fights, Zone Wars, Practice, Creative
- [x] 4 Maps: Kestrel Island, Desert Frontier, Frost Peak, Neon City, Training Island, Duel Dome and eight smaller ones; voting, random, pictures, map name while loading
- [x] 5 Weapons: 25, each with its own numbers, model, sound and reload
- [x] 6 Sights: iron, red dot, holographic, 2x, 4x, sniper; magnified lens drawn by a second camera
- [x] 7 Movement: build-up and slow-down, landing, slide momentum, air control, ledge climbing, camera smoothing
- [x] 8 Animation: planted steps, sprint, jump, land, crouch, slide, climb, switch, reload, aim, pickaxe, emotes
- [x] 9 Graphics: glow, lighting per map, weather (clear, rain, fog, snow, dust), smoke, casings, bullet marks, explosions
- [x] 10 HUD: slots, ammo, materials, minimap, team markers, elimination banners, storm bar, voting, loading screens
- [x] 11 Settings: building, editing, movement and aiming options, all saved
- [x] 12 Multiplayer: two players together through five modes, on the server and through the page
- [x] 13 Tests: rules, editing, matches, modes, online, 30-player load, and browser tests with real keys and mouse

Version 1 (kept): menus, locker, shop, season, challenges, friends, profile, accounts, voice, emotes, loot, storm, dropship, knock and revive, spectating, results.

## Not done or not proven

- [ ] The server is not online yet. The Railway project exists, but it needs this code from the GitHub repository `Mark112312312/dropzone-royale`, and that is still empty because Claude's GitHub app has no permission to write to it
- [ ] There is no download link yet, for the same reason
- [ ] The installed Windows game has not been seen running on a real Windows computer. The installer was run here under Wine and put everything in place, but Wine cannot draw the game. The same app code was tested on Linux. The GitHub workflow tests it on real Windows
- [ ] The installer is not signed, so Windows shows a warning the first time
- [ ] Payments were tested with made-up Stripe messages, never against Stripe itself
- [ ] Two people in two houses. All tests ran on one computer
- [ ] Frame rate on a real graphics card has not been measured
- [ ] No reset by email. The recovery code is the only way back in
- [ ] Voice chat has no relay server, so it can fail between strict networks
- [ ] Touch controls work but aiming and editing are much harder than with a mouse
- [ ] No controller support, replays, attachments, vehicles or ranked play
