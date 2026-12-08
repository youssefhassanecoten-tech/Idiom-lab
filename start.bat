@echo off
setlocal
title IdiomLab - local server
cd /d "%~dp0"

where python >nul 2>nul
if not errorlevel 1 (
  python server.py %*
  goto :end
)

where py >nul 2>nul
if not errorlevel 1 (
  py -3 server.py %*
  goto :end
)

echo.
echo Python 3.10+ was not found.
echo Install it from https://www.python.org/ and run start.bat again.
echo.
pause
exit /b 1

:end
if errorlevel 1 (
  echo.
  echo The server exited with an error. Copy the text above.
  pause
)
