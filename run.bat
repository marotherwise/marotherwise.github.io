@echo off
setlocal
cd /d "%~dp0"

title marotherwise
set "PORT=8123"
set "URL=http://127.0.0.1:%PORT%/"

rem Use "python", or fall back to the "py" launcher.
set "PY="
where python >nul 2>nul && set "PY=python"
if not defined PY (
  where py >nul 2>nul && set "PY=py"
)
if not defined PY (
  echo Python 3 was not found on PATH.
  echo Install it or edit this file to serve with another tool.
  pause
  exit /b 1
)

echo Serving %URL%
echo Close this window to stop the server.

rem Open the browser once the server answers.
start "" /b powershell -NoProfile -Command "$ok=$false; for($i=0;$i -lt 75;$i++){try{$r=Invoke-WebRequest '%URL%' -UseBasicParsing -TimeoutSec 1 -ErrorAction Stop; if($r.StatusCode -eq 200){$ok=$true;break}}catch{Start-Sleep -Milliseconds 200}}; if($ok){Start-Process '%URL%'}"

rem Run the server in this console so closing the window terminates it.
%PY% -m http.server %PORT% --bind 127.0.0.1

echo Server stopped.
pause
