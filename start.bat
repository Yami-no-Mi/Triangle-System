@echo off
cd /d "%~dp0"
where node >nul 2>nul || goto nonode
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=13)?0:1)" || goto nonode
if not exist server\index.js goto nofiles
echo Keep this window open. Close it to stop the app.
node -e "const p=process.env.PORT||3000;require('./server')().on('error',e=>{console.error(e.message);process.exit(1)}).listen(p,()=>{console.log('http://localhost:'+p);require('child_process').exec('start http://localhost:'+p)})"
pause
exit /b
:nonode
echo Node.js 22.13 or newer is required. Install the LTS version from https://nodejs.org then run this file again.
pause
exit /b 1
:nofiles
echo Extract the whole zip first, then run start.bat from the extracted folder.
pause
exit /b 1
