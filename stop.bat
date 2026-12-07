@echo off
REM Prepa Maths L1 - Arret des conteneurs (les donnees sont conservees)
title Prepa Maths L1 - Arret
cd /d "%~dp0"
echo === Arret de l'application ===
docker compose down
echo.
echo Application arretee. Vos donnees sont conservees.
echo Pour relancer : double-cliquez sur run_windows.bat
pause
