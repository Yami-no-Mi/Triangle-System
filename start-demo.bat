@echo off
cd /d "%~dp0"
set "DB_PATH=%~dp0data\demo.db"
set PORT=3001
if not exist "data\demo.db" (
  echo Creating the RedTriangle demo database for the first run...
  node server\seed.js
  if errorlevel 1 exit /b 1
)
call start.bat
