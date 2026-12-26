# Your server and how to update it

Your game is online at **https://dropzone-royale1-production-6fc5c026.up.railway.app**

Send friends that link to play in the browser, or the same link with `/download` at the end for the Windows version.
Nobody has to type in an address. The website and the Windows app both connect to that server by themselves.

## Put a new version online

1. Unzip `UPLOAD-TO-GITHUB.zip` and open the folder in it.
2. Copy everything in it into your `dropzone-royale` folder on your computer, and let Windows replace the old files.
3. In GitHub Desktop, write a short summary, press **Commit to main**, then **Push origin**.
4. Railway sees the change and starts the new version by itself. This takes about a minute.
5. Open https://dropzone-royale1-production-6fc5c026.up.railway.app/health. It shows the new version number after `"v"`.

People who have the page or the app open get the new version by themselves. Do it when nobody is in a match, because a restart ends running matches.

## Your private owner page

It is at `/owner` on your server. How to set it up, once and safely: see **OWNER-SETUP.md**.

## Accounts when the server restarts

Your service has a volume at `/data`, so accounts, friends, levels, Drop Coins, Hype, crowns, gifts and your owner account stay when a new version starts. Nothing to do. Do not delete the volume on Railway: everything is on it.

## Voice chat: a relay (optional)

Voice chat works without any setting. The sound goes directly from player to player. That has two limits:

- Some networks (schools, some phones and routers) do not allow direct connections. Those players see "no connection" next to the name under Settings > Voice and hear nothing.
- A direct connection lets the other computer see your internet address.

A **relay** (TURN server) solves both. It is a second small server and usually costs money, because all the sound passes through it. The game's place on Railway cannot do this job: Railway's public addresses carry web and TCP traffic, and a relay needs UDP. Ways to get one:

1. Rent a small Linux server and install **coturn**. In its settings file (`/etc/turnserver.conf`) you need:
   ```
   listening-port=3478
   fingerprint
   use-auth-secret
   static-auth-secret=A-LONG-RANDOM-TEXT
   realm=YOUR-RELAY-ADDRESS
   ```
   Open port 3478 (TCP and UDP) and the UDP ports 49152 to 65535 in its firewall.
2. Or use a TURN provider that supports a **shared secret** (often called "static auth secret" or "TURN REST API").

Then add two variables to `dropzone-royale1` on Railway:

- `TURN_URLS` = `turn:YOUR-RELAY-ADDRESS:3478`
- `TURN_SECRET` = the same long random text

The secret stays on the server. Players only get passwords that end after six hours. With a relay in place, strangers in a team always talk through it, so they never see each other's address. Friends and parties still connect directly when they can.

## Switch Dropmas on or off

The easy way is **Event Management** on your owner page. Without it: Open `server/event.json` in your folder. `"dropmas"` can be `"auto"` (by date), `"on"` or `"off"`, and the two dates can be changed. Commit and push, and the server uses it. The same can be done without a push on Railway under **Variables**, with `DROPMAS`, `DROPMAS_START` and `DROPMAS_END`.

## The Windows installer

GitHub builds it by itself after every push: open **Actions** on GitHub and wait for a green tick at "Windows build", about ten minutes. The `/download` page on your server then offers it by itself.

## If the address ever changes

Change `server` in `desktop/config.json` to the new address and push it. Apps that people already have look there when the old address stops answering.
