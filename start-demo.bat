@echo off
cd /d "%~dp0"
set "DB_PATH=%~dp0data\demo.db"
set PORT=3001
node server\seed.js
call start.bat
