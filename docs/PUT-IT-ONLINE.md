# Put the game online, step by step

You need a free GitHub account and the Railway account that already has the `dropzone-royale` project.

1. **GitHub:** press **+ > New repository**, name it `dropzone-royale`, choose **Public**, and create it.
2. **The files.** Easiest: connect GitHub to Claude (Settings > Connectors > GitHub), go back to the chat and say "done", and Claude uploads them.
   By hand: press **uploading an existing file** on the new page. GitHub takes 100 files at a time, so drag in the `public` folder from `source` first and press **Commit changes**, then **Add file > Upload files** and drag in everything else. Folders that start with a dot, such as `.github`, are hidden on some computers. Make sure `.github` goes too, because it builds the Windows installer.
3. **Railway:** open `dropzone-royale`, press the `dropzone` box, then **Settings > Source > Connect Repo**, and choose the repository. Wait until it says Active.
4. Open https://dropzone-production-60007325.up.railway.app/health. When it shows `"ok":true`, the server is online.
5. **The Windows installer:** on GitHub open **Actions**. When "Windows build" has a green tick, the installer is under **Releases**.
6. **One link for friends:** in Railway open **Variables** and add `DOWNLOAD_URL` with
   `https://github.com/YOUR-NAME/dropzone-royale/releases/latest/download/DROPZONE-ROYALE-Setup.exe`
   Then send friends https://dropzone-production-60007325.up.railway.app/download

Railway's trial gives a small credit. When it is used up, the server stops until you choose a plan.
