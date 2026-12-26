# Development checklist

Ticked means it was built, run and tested. What was not tested is listed at the end.

## Version 6.0: marks, Arena, cars, sound, anti-cheat, llamas, Box Fights, Reload, Creative hub, voice

Marks, map, compass
- [x] Marks for places, enemies, danger, loot with its rarity, cars and vans; in the world, on both maps, on the compass and in sound; checked and limited by the server; muted per player or altogether
- [x] Markers on the big map with a click or the controller, zoom, moving the map; quick messages; people list
- [x] Compass with degrees and marks of the team

Skydiving and movement of the matches
- [x] Dropship route, dive, steering, glider by itself or by hand, landing without damage, contrails, seen the same by others
- [x] Inventory with swapping, dragging and preferred slots; damage numbers, shield break, storm map and warnings

Sound
- [x] Steps on ten kinds of ground, quieter and closer to real ones, softer when walking and crouching; walls and rooms muffle; distance per kind of sound; presets for headphones, speakers and night; a slider per group
- [x] Signs for sounds (off by default): direction and kind only of what can be heard anyway, nothing about teammates, nothing behind the hearing distance
- [x] New: music is made in small steps, so the first minute of a match no longer stutters

Graphics
- [x] New models with their own light and effects for cars, petrol stations, llamas, pads, rifts, vault doors, crowns, portals, Box Fight arenas and the hub
- [x] Ferns, clover, mushrooms, twigs, pebbles, shells and dry stalks between the grass, on the beaches, in the desert and in the snow. The setting for grass decides how much. None of it can hide anybody

Anti-cheat
- [x] Server decides everything; impossible requests are refused and counted; aim that is hard to believe is only written down
- [x] Evidence, cases, watch live, clear, pause from Arena and ban on the owner's page
- [x] Enemies, chests, loot and rare things out of reach are not sent to the browser
- [x] Every browser test ends with a check that honest play left nothing on the list

Arena and Late Game
- [x] Hype, ten divisions, bus fare, siphon, seasons, rewards, leaderboards, match history, players of about the same division together, numbers changed by the owner
- [x] No Hype from private matches, practice, computer players or the same connection
- [x] Late Game Solo, Duos, Trios with a full kit and a storm that starts small

Cars
- [x] Sedan, sports car, pickup, SUV: engine, gears by sound, grip, slides, slopes, crashes, damage with smoke and fire, passengers, seat switching, horn, lights, fuel, petrol pumps and cans, on the map; keys and controller
- [x] Steered by the server, predicted by the driver's own game

Things on the islands
- [x] Exactly two Loot Llamas in every match, Launch Pads, Rift-to-Go for the whole team, vaults with their own keycards
- [x] Victory Crowns: won, worn, dropped, picked up, counted, with an emote
- [x] Two public islands that change every five minutes by the server's clock, with a countdown; running matches are left alone

Small arenas and Reload
- [x] Box Fights 1v1, 2v2, 3v3, 4v4 and Free For All in four original arenas and five sizes, new in every round
- [x] Dropzone Reload Duos and Squads on an island of its own; Play again on the result screen

Creative
- [x] The Underworks: hub with twelve portals, racks in every rarity, practice halls, parkour, two 1v1 rooms, settings, rights, Reset Builds, saved buildings. **There was no underground map in the project before.** Creative was an open field, which is still there
- [x] Bags are emptied on the way out; nothing gets into a match

Voice
- [x] Off by default. Party, team and people nearby, decided by the server; push-to-talk and open microphone; devices; who speaks; mute, block, parent lock
- [x] Support for a relay with passwords that end after six hours

Found and fixed on the way
- [x] Offline play did not start any match for a while during this update: the background worker loaded two files in the wrong order. A test now compares all lists
- [x] A friend on the ground next to a car: E got into the car. Reviving now comes first
- [x] Holding E goes on reviving after a push

Not tested, or not possible here
- [ ] Anything of 6.0 on Railway. It has to be uploaded first
- [ ] Two people in two houses, above all for voice chat. The sound was measured between browsers on one computer
- [ ] A voice relay. The passwords were checked against the rule coturn uses, but no relay was at hand
- [ ] A real controller, a real microphone and headset, a real graphics card, a real Windows computer

## Version 5.0: knocked, revived, rebooted, the owner's page and gifts

Reviving
- [x] Knocked players crawl with a proper animation, look around, mark enemies, call for help. They cannot shoot, build, edit, open things or switch weapons. A bar shows how long they have left; it stands still while somebody helps
- [x] Reviving takes ten seconds with E, X or Square (every bind can be changed), with a bar on both screens, a kneeling animation and sounds. Letting go, walking off, shooting or being knocked stops it. 30 health, no shield
- [x] Marks: the server checks that an enemy can really be seen before it tells the team

Reboot Cards and Reboot Vans
- [x] Cards where somebody was eliminated: in the world, on the map, with distance and time (270 seconds), collected by walking over them, kept by the team, never visible to enemies
- [x] 96 vans on the seven Battle Royale maps, at every named place but two: own model with glass, tanks, terminal, dish, blue lights, a hologram, a ring that rises and spins, lightning, sparks, a beam, sounds, a sign with the time it still rests, an icon on the map
- [x] Ten seconds to reboot everybody whose card was collected. 100 health, no shield, pickaxe, common pistol, 36 light ammo, 100 wood where building is on, nothing old. They glide down from above the van
- [x] Two vans at once, repeated requests, enemies, leaving, storm and builds over a van: nobody returns twice or without a card
- [x] Computer teammates fetch cards and use vans too
- [x] Second Chance Duos and Squads, and as a rule in private matches: a whole team returns once, with a countdown, until a storm circle that can be set. The usual modes keep the usual rules
- [x] Watching: a living teammate by itself, switching, own card, countdown, nearest van, back to the lobby with the party and the XP of the match

The owner
- [x] One owner, set up once with a code from the server's variables; password as scrypt hash, authenticator code, recovery codes, five tries, sessions that end, a log that only grows. Every action is checked by the server
- [x] Dashboard with players, Drop Coins, gifts, cosmetics, Battle Pass, events, server, matches, moderation, log and the owner's own account
- [x] Coins up to 1,000,000,000 per account, for one or many players, with a second question for large amounts
- [x] Free gifts of everything, to players who are here or away, or to everybody
- [x] Journal and ledger: purchases, gifts and coins happen completely or not at all, and never twice, also after a crash
- [x] Dropmas dates and presents, extra XP, three special modes (Blitz Squads, Long Shot Duos, Shotgun Rush), free rewards, shop rotation by hand, eight cosmetics that wait for their release and two that only the owner can give away, announcements
- [x] Kick, mute, ban (for hours or for good), lift a ban, reports from players, end a match, close the server for maintenance
- [x] Every cosmetic for the owner's own player, and an OWNER badge that can be switched off. No advantage in matches

Gifts between players
- [x] Gift to a friend beside every price in the shop, for bundles and for the Battle Pass: friend, paper, message, price, send. Limits per day, level, age of the account and of the friendship can be set by the owner
- [x] The present on the whole screen: eight papers, shaking, bursting open, light in the colour of the rarity, the item on the character, Equip Now and Claim, also with a controller

Found and fixed on the way
- [x] In public matches somebody could have sent own rules with the Play button (for example unlimited ammo). The server now ignores them
- [x] Leaving a match while the team played on gave no XP. Now it does
- [x] A climb that the server took back in the same moment could stop the picture (since 4.0). Fixed

## Version 4.0: big islands, clean start, climbing, dances, heroes and Dropmas

Fixes
- [x] Weapons from the waiting lobby: waiting now happens on an island of its own. When the dropship leaves, the server empties every bag, ammo, materials and shield, sets health to 100, ends emotes and effects, and deletes all waiting loot. Checked with four separate connections to the real server
- [x] Floating loot: loot falls and settles when the floor, wall or crate under it is broken, edited or rebuilt, and is never placed inside walls or furniture. The clear cylinders are gone; a soft glow in the colour of the rarity takes their place
- [x] Things on walls (signs, lights, balconies, roof tanks) fall with the wall they hang on
- [x] Corner edits with three tiles, both sides: open to the full height of two tiles, with a brace, walked and sprinted through, same shape for bullets and players
- [x] Two people who press Play at almost the same moment always land in the same public match

Weather and surfaces
- [x] Thin rain with splashes, none under roofs, wet ground, clouds, far lightning, snow that lies, slow changes from one weather to the next, a new storm wall
- [x] Roughness maps for walls, roofs, wood, brick, concrete and metal, next to the normal maps

50 players and matchmaking
- [x] 50 places, trios, a waiting island with practice weapons, building, targets, the number of people and a countdown. `LOBBY_SECONDS` and `FILL_BOTS` on the server
- [x] Computer players carry (AI) behind their name everywhere
- [x] Private matches: map, number of players, waiting time, computer players on or off

Maps
- [x] Classic Island, Secret Agents Island (guards, keycards, vaults) and Superhero Island, about twice as wide as before, rotating by the hour next to the four older islands

Climbing
- [x] Walls of all materials, roofs, windows of houses and of edited walls, fences, containers, rocks, balconies, vaults over low things. Decided by the server, predicted by the player's own game, with the hands on the edge, four settings and a key of its own
- [x] With 90 and 150 ms of delay each way: no jumping back, and a second player gets every part of the climb
- [x] Refused: closed windows, solid walls, too small openings, no room above. Ends safely when the wall is broken or edited during the climb

Dropship
- [x] New ship, people seen jumping out, dive speed by looking down, glider that opens by itself, poses for falling, diving, gliding and landing, contrails

Emotes and outfits
- [x] 17 new emotes with 8 new tunes, seen and heard by others, smooth changes between poses, ended by moving, shooting, building, jumping or climbing
- [x] 23 new outfits on seven body shapes, 3 back bling, 3 pickaxes, 2 gliders, 3 wraps, 5 contrails, a banner, 4 bundles, shop shelves for heroes and classics

Dropmas
- [x] Lodge from the main menu, 14 presents, one a day, by the server's clock, each once per account, missed ones stay open until the end
- [x] Dates in `server/event.json` or the server's variables, on, off or automatic
- [x] Winter lobby and maps: snow, decorated trees, lights, wreaths, snowmen, presents, frozen lakes, wrapped chests and supply drops, winter music

Not tested, or not possible here
- [ ] Two people on two computers in the finished version on Railway
- [ ] A real Xbox, PlayStation or Switch controller (simulated ones pass)
- [ ] Frames per second on a real graphics card. The test computer has none

## Version 3.2: graphics, Escape menu and controllers

Graphics
- [x] Sun with two layers of soft shadow, ambient occlusion, sun rays, fog that takes on the colour of the light, grading, glow
- [x] Ground with grass, earth, sand, rock and asphalt that blend into each other, grass and flowers that bend in the wind and under your feet
- [x] Trees with leaves and boughs, rocks, cliffs, water with depth, foam, waves and a mirror, clouds
- [x] Houses with sills, shutters, trim, gutters, roof ridges and railings; cars, vans, buses, palms and furniture with real shapes
- [x] All 28 outfits on a new body: shaped torso and limbs, faces with eyes, hands with fingers, cloth, leather, skin and metal. No new outfits
- [x] All 25 guns rebuilt: receivers, triggers, ports, magazines, stocks, moving pumps, slides and bolts, hands in first person
- [x] Muzzle flames, flying tracers, sparks, dust and bullet marks
- [x] Settings: Low to Epic, 4K, render scale, dynamic resolution, textures, grass, effects, FXAA and MSAA, shadows, ambient occlusion, reflections, rays, glow, motion blur. Each one checked for its effect by `test/graphics.test.py`
- [x] Far figures, guns, grass and trees use fewer triangles; everything a match needs is built while it loads

Escape menu
- [x] Resume, Settings, Return to Lobby, Exit Game. Real matches ask first. Exit closes the app, or leaves the server and shows a title screen in a browser

Controllers
- [x] Detection, reconnecting, switching by last input, Xbox, PlayStation and Switch pictures
- [x] Builder Pro, Combat Pro, own buttons, press and hold, clash warnings, saved
- [x] Speeds, boost, ramp, dampening, dead zones, curves, building and editing multipliers
- [x] Aim assist with line of sight, off for the mouse; vibration
- [x] Building, editing, emote wheel, inventory, map, every menu, and a keyboard on the screen
- [ ] **A real controller.** All of this was tested with a simulated one. Xbox, PlayStation and Switch controllers, by cable and Bluetooth, still have to be tried by hand

## Version 3.1.1: version mismatch
- [x] Official server built in, old saved addresses thrown away, pages reload themselves after an update, the app opens the server's version when they differ

## Version 3.1: multiplayer repair and building overhaul

Multiplayer
- [x] Cause of both errors found: the server was never put online, and the download still carried the text of the claude.ai page
- [x] The website and the app contain nothing from claude.ai any more. That page's own parts live in `claude/`
- [x] The app connects by itself to the server it was built with, retries in the background and goes online on its own when the server answers
- [x] Different messages for: no internet, server not answering, your version is too old, the server is older than the game
- [x] Server and game compare their protocol number before anything else
- [x] The server listens on 0.0.0.0 and the host's PORT, and `/health` answers with version and protocol
- [x] Server online on Railway, connected to the GitHub repository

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

- [ ] The owner's page was tested on this computer with real clicks and more than 30 server checks, not on Railway. It needs the setup code first, see docs/OWNER-SETUP.md
- [ ] A real authenticator app has not scanned the QR code. A QR reader read it correctly, and codes made by the same standard were accepted
- [ ] A banned player can start over with a new account, unless their connection is blocked too
- [ ] Muting stops the voice chat between players of the updated game. There is no text chat to mute
- [ ] The installed Windows game has not been seen running on a real Windows computer. The installer was run here under Wine and put everything in place, but Wine cannot draw the game. The same app code was tested on Linux. The GitHub workflow tests it on real Windows
- [ ] The installer is not signed, so Windows shows a warning the first time
- [ ] Payments were tested with made-up Stripe messages, never against Stripe itself
- [ ] Two people in two houses. All tests ran on one computer
- [ ] Frame rate on a real graphics card has not been measured
- [ ] No reset by email. The recovery code is the only way back in
- [ ] Voice chat has no relay server yet, so it can fail between strict networks, and the people you talk to could find out your internet address. How to add one: docs/PUT-IT-ONLINE.md
- [ ] Passengers in cars cannot shoot
- [ ] Islands of your own cannot be made or published. Creative saves your buildings, in your own browser
- [ ] Anti-cheat makes cheating harder, not impossible
- [ ] Touch controls work but aiming and editing are much harder than with a mouse
- [ ] No replays or attachments
