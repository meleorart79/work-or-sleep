; ============================================================
;  Prépa Maths L1 — Script d'installation Inno Setup
;  Compiler avec Inno Setup 6 :  iscc desktop\installer.iss
;  Pré-requis : avoir généré  dist\PrepaMathsL1\  via PyInstaller.
; ============================================================
#define MyAppName "Prépa Maths L1"
#define MyAppVersion "1.0.0"
#define MyAppPublisher "Prépa Maths"
#define MyAppExeName "PrepaMathsL1.exe"

[Setup]
AppId={{7C3A1E9B-4D22-4C77-9F1E-PREPAMATHSL1}}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
; Installation par utilisateur : aucun droit administrateur requis
PrivilegesRequired=lowest
DefaultDirName={localappdata}\Programs\PrepaMathsL1
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
DisableDirPage=auto
OutputDir=installer_output
OutputBaseFilename=PrepaMathsL1-Setup
SetupIconFile=assets\icon.ico
UninstallDisplayIcon={app}\assets\icon.ico
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64
ArchitecturesInstallIn64BitMode=x64

[Languages]
Name: "french"; MessagesFile: "compiler:Languages\French.isl"

[Tasks]
Name: "desktopicon"; Description: "Créer un raccourci sur le Bureau"; GroupDescription: "Raccourcis supplémentaires :"; Flags: checkedonce

[Files]
; Tout le dossier généré par PyInstaller (application + MongoDB embarqué + front)
Source: "..\dist\PrepaMathsL1\*"; DestDir: "{app}"; Flags: recursesubdirs createallsubdirs ignoreversion

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\assets\icon.ico"
Name: "{group}\Désinstaller {#MyAppName}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\assets\icon.ico"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "Lancer {#MyAppName} maintenant"; Flags: nowait postinstall skipifsilent
