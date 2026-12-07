@echo off
REM ============================================================
REM  Prépa Maths L1 — Construction de l'application bureau Windows
REM  À exécuter depuis la RACINE du dépôt :  desktop\build_windows.bat
REM  Pré-requis installés : Python 3.11+, Node.js + Yarn, Inno Setup 6
REM ============================================================
setlocal enabledelayedexpansion
echo.
echo === [1/5] Build du frontend React (origine relative) ===
cd frontend
call yarn install || goto :err
set "REACT_APP_BACKEND_URL="
call yarn build || goto :err
cd ..

echo.
echo === [2/5] Copie du build dans backend\webbuild ===
if exist backend\webbuild rmdir /s /q backend\webbuild
xcopy /e /i /y frontend\build backend\webbuild || goto :err

echo.
echo === [3/5] Environnement Python + dependances ===
python -m venv .venv || goto :err
call .venv\Scripts\activate.bat
python -m pip install --upgrade pip
pip install -r backend\requirements.txt || goto :err
pip install -r desktop\requirements-desktop.txt || goto :err

echo.
echo === [4/5] Verification de MongoDB embarque ===
if not exist desktop\vendor\mongodb\mongod.exe (
  echo.
  echo  !!! ATTENTION : desktop\vendor\mongodb\mongod.exe est introuvable.
  echo  Telechargez "MongoDB Community Server (zip)" sur mongodb.com,
  echo  puis copiez mongod.exe ^(et les .dll du dossier bin^) dans :
  echo      desktop\vendor\mongodb\
  echo  Relancez ensuite ce script.
  goto :err
)

echo.
echo === [4b/5] Packaging PyInstaller ===
pyinstaller --noconfirm desktop\prepa_maths.spec || goto :err

echo.
echo === [5/5] Creation de l'installeur Inno Setup ===
where iscc >nul 2>nul
if errorlevel 1 (
  echo  Inno Setup ^(iscc^) introuvable dans le PATH.
  echo  Ouvrez desktop\installer.iss dans Inno Setup et cliquez sur "Compile".
) else (
  iscc desktop\installer.iss || goto :err
  echo.
  echo  Installeur genere : desktop\installer_output\PrepaMathsL1-Setup.exe
)

echo.
echo === TERMINE ===
goto :eof

:err
echo.
echo *** Une erreur est survenue. Consultez les messages ci-dessus. ***
exit /b 1
