@echo off
REM ============================================================
REM  Prepa Maths L1 - Demarrage (Windows 10/11 + Docker Desktop)
REM  Double-cliquez simplement sur ce fichier.
REM ============================================================
setlocal enabledelayedexpansion
title Prepa Maths L1
cd /d "%~dp0"

REM --- Verifier que Docker Desktop est demarre ---
docker info >nul 2>nul
if errorlevel 1 goto no_docker

REM --- Creer .env depuis l'exemple au premier lancement ---
if not exist ".env" copy /y ".env.example" ".env" >nul

echo.
echo === Construction et demarrage des conteneurs ===
echo Le premier lancement peut prendre plusieurs minutes.
echo.
docker compose up -d --build
if errorlevel 1 goto compose_error

REM --- Lire APP_PORT depuis .env (defaut 8080), en ignorant les commentaires ---
set "APP_PORT=8080"
for /f "usebackq eol=# tokens=1,2 delims==" %%A in (".env") do (
  if /i "%%A"=="APP_PORT" set "APP_PORT=%%B"
)

echo.
echo === Attente du demarrage : http://localhost:!APP_PORT! ===
set /a tries=0
:waitloop
curl -s -o nul "http://localhost:!APP_PORT!/api/"
if not errorlevel 1 goto ready
set /a tries+=1
if !tries! geq 60 goto timeout
timeout /t 3 >nul
goto waitloop

:ready
echo [OK] Application prete.
start "" "http://localhost:!APP_PORT!"
echo.
echo L'application tourne sur http://localhost:!APP_PORT!
echo Pour l'arreter, double-cliquez sur stop.bat
echo.
pause
exit /b 0

:timeout
echo [!] Demarrage plus long que prevu.
echo     Ouvrez http://localhost:!APP_PORT! dans un instant,
echo     ou verifiez les journaux : docker compose logs -f
start "" "http://localhost:!APP_PORT!"
pause
exit /b 0

:no_docker
echo.
echo [X] Docker Desktop n'est pas demarre ou pas installe.
echo     1. Installez Docker Desktop : https://www.docker.com/products/docker-desktop/
echo     2. Lancez Docker Desktop et attendez le statut Running.
echo     3. Relancez ce fichier.
echo.
pause
exit /b 1

:compose_error
echo.
echo [X] Echec du demarrage. Consultez les messages ci-dessus.
pause
exit /b 1
