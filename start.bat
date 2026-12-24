@echo off
rem Opens the app in Google Chrome, or in the default browser without Chrome.
setlocal
set "PAGE=%~dp0index.html"
if not exist "%PAGE%" (
  echo index.html was not found. If this is a zip file, extract it first.
  pause
  exit /b 1
)
set "KEY=SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe"
reg query "HKLM\%KEY%" >nul 2>nul && goto chrome
reg query "HKCU\%KEY%" >nul 2>nul && goto chrome
start "" "%PAGE%"
exit /b 0

:chrome
start "" chrome.exe "%PAGE%"
exit /b 0
