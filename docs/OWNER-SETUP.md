# Your private owner account

Only you can set it up, because only you can change the variables of your Railway service. Nobody can register as an owner in the game, and there is no built-in password.

Do the steps in this order. It takes about five minutes.

## 1. Permanent storage

You already did this: your service has a volume at `/data`. Accounts, coins, gifts and your owner account stay there after every restart and update. Nothing to do.

An owner account that was made **before** the volume existed is gone. Then do steps 2 and 3 once more.

## 2. Create a setup code

1. Click the service `dropzone-royale1` and open its **Variables** tab.
2. Press **New Variable**.
3. Name: `OWNER_SETUP_CODE`
4. Value: a long text that you make up now, at least 12 characters. For example four random words and a few numbers. This is not your password. Do not send it to anybody and do not put it into GitHub.
5. Press **Deploy** when Railway shows the change, and wait until the service is running again.

## 3. Make your account

1. In the game, create a normal player account if you do not have one yet (Play screen > **Create account**). That is the account you play with.
2. Open https://dropzone-royale1-production-6fc5c026.up.railway.app/owner
3. Fill in the setup code, an owner user name, a password of at least 12 characters that you use nowhere else, and your player name in the game.
4. Scan the square code with an authenticator app on your phone (Google Authenticator, Microsoft Authenticator, 1Password and others) and type in the six digits it shows.
5. Write down the eight recovery codes. They are shown only once. Each one gets you in once if you lose your phone.

You are now in the dashboard. In the game menu your player sees a button **Owner** that opens the same page. Nobody else sees it.

## 4. Clean up

In Railway, open **Variables** again and delete `OWNER_SETUP_CODE`. It does nothing any more once the account exists.

## Signing in later

Open the same address, `/owner`. You need the user name, the password and the current six digits. You are signed out after 30 minutes without doing anything, after 12 hours in any case, and whenever the server restarts. Five wrong tries close the door for 15 minutes.

Your player account and your owner account are two different things. Somebody who gets into your player account can play with your outfits, but cannot open the dashboard.

## Lost your phone and the recovery codes?

In Railway, under **Variables**, set `OWNER_SETUP_CODE` to a **new** text and add `OWNER_RESET` with the value `yes`. After the restart open `/owner` and set the account up again. Players, coins and items stay as they are. Then delete both variables.

## What is where

| Section | What you can do |
| --- | --- |
| Player Management | Find anybody by name or ID, see the account, take back items, sign out, kick, mute, ban |
| DropCoin Management | Give, take or set coins for one or many players, up to 1,000,000,000 on an account. Amounts from 100,000 on, taking, setting and several players at once ask a second time |
| Gift Management | Send anything in the game for free, also to players who are away and to everybody at once |
| Cosmetic Management | Release finished items, put items into the shop or keep them out, draw a new rotation |
| Battle Pass Management | Premium pass, tiers, XP, level, single rewards, extra rewards for the season |
| Event Management | Dropmas and its presents, extra XP, special modes, free rewards for everybody, announcements |
| Server Management | Waiting time, computer players, Reboot Vans, limits for gifts between players, closing for maintenance |
| Match Management | See and end running matches |
| Moderation | Reports from players, everybody who is banned or muted |
| Anti-Cheat | Everybody the server noticed, with the evidence, what was done, and buttons to watch, clear, keep out of Arena or ban |
| Arena | Hype for eliminations, survival, placement and wins, bus fare, division limits |
| Activity Logs | Everything you did, and every try to sign in |
| My account | Your player, the OWNER badge, password, recovery codes, where you are signed in |
