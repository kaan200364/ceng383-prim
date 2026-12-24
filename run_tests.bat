@echo off
rem Runs all tests and saves the report in tests\results.txt.
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install it from https://nodejs.org and try again.
  pause
  exit /b 1
)
node tests\run-tests.js
set "RESULT=%errorlevel%"
echo.
pause
exit /b %RESULT%
