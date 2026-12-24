# Put the game online, step by step

The Railway project `dropzone-royale`, its service, its disk and its web address already exist. Only the code is missing there. It gets there through GitHub.

## 1. The code goes to GitHub (one of these two)

**A. Let Claude do it.** Open https://github.com/apps/claude/installations/select_target, choose your own account, choose **Only select repositories**, tick `dropzone-royale`, press **Install** (or **Save**). Then write "done" in the chat.

**B. Do it yourself.**
1. Unzip `UPLOAD-TO-GITHUB.zip` and open the folder.
2. Open https://github.com/Mark112312312/dropzone-royale/upload/main in Chrome or Edge.
   If the repository is still completely empty, open https://github.com/Mark112312312/dropzone-royale and press **uploading an existing file**.
3. Select everything in the folder (Ctrl+A), also the folder `.github`, and drag it onto the page. It is less than 100 files, which is GitHub's limit for one go.
4. Wait until all files are listed, then press **Commit changes**.

## 2. Railway starts the server

1. Open https://railway.com, then the project `dropzone-royale`, then the box `dropzone`.
2. **Settings > Source > Connect Repo**, choose `dropzone-royale`, branch `main`. If the list is empty, press **Configure GitHub App** there and allow this repository.
3. Wait until the deployment says **Active**. Nothing else needs changing: the start command, port, disk and health check are set.
4. Open https://dropzone-production-60007325.up.railway.app/health. When it shows `"ok":true`, the server is online, and the game you already downloaded goes online by itself.

If it fails, open **Deployments > View logs**. The last line should be `Version 3.1.0, protocol 4. Listening on 0.0.0.0:3000`.

## 3. One link for friends

1. On GitHub open **Actions**. When "Windows build" has a green tick, the installer is under **Releases**. This takes about ten minutes.
2. In Railway, on the `dropzone` box, open **Variables** and add `DOWNLOAD_URL` with the value
   `https://github.com/Mark112312312/dropzone-royale/releases/latest/download/DROPZONE-ROYALE-Setup.exe`
3. Send friends https://dropzone-production-60007325.up.railway.app/download

Railway's trial gives a small credit. When it is used up, the server stops until you choose a plan.
