@echo off
setlocal
cd /d "%~dp0"
set PORT=8123
echo.
echo   Persona 5 Pop-Up Book - local server
echo   URL:  http://localhost:%PORT%/
echo   Close this window to stop the server.
echo.
start "" cmd /c "timeout /t 2 >nul & start http://localhost:%PORT%/"
python -m http.server %PORT% --bind 127.0.0.1
if errorlevel 1 (
  echo python not found, trying node...
  npx --yes http-server -p %PORT% -c-1 .
)
pause
