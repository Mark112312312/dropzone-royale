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

## Keep accounts when the server restarts

Railway throws away the server's files with every new version, unless the service has a volume. Accounts, friends, levels, Drop Coins, gifts, Battle Pass progress, opened Dropmas presents **and your owner account** live in those files. To keep them:

1. Open your project on https://railway.com, right-click the empty background, choose the option to create a **Volume**, and pick the service `dropzone-royale1`.
2. As the mount path, type `/data`, confirm, and press **Deploy** if Railway asks. The server restarts once.

You only do this one time. Nothing else needs to change.

## Switch Dropmas on or off

The easy way is **Event Management** on your owner page. Without it: Open `server/event.json` in your folder. `"dropmas"` can be `"auto"` (by date), `"on"` or `"off"`, and the two dates can be changed. Commit and push, and the server uses it. The same can be done without a push on Railway under **Variables**, with `DROPMAS`, `DROPMAS_START` and `DROPMAS_END`.

## The Windows installer

GitHub builds it by itself after every push: open **Actions** on GitHub and wait for a green tick at "Windows build", about ten minutes. The `/download` page on your server then offers it by itself.

## If the address ever changes

Change `server` in `desktop/config.json` to the new address and push it. Apps that people already have look there when the old address stops answering.
