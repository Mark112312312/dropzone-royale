; When a newer version is installed while the game is open, close the game quietly first.
!macro customCheckAppRunning
  nsExec::Exec `"$SYSDIR\cmd.exe" /c taskkill /im "${APP_EXECUTABLE_FILENAME}" /fi "USERNAME eq %USERNAME%"`
  Pop $0
  ${if} $0 == 0
    Sleep 1500
  ${endIf}
!macroend
