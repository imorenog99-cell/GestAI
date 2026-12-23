@echo off
cd /d "%~dp0"
where node.exe >nul 2>nul
if not errorlevel 1 (
 node.exe server.cjs --open
 exit /b
)
set /p RUNTIME=<"%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\selected-framework"
if exist "%RUNTIME%\dependencies\node\bin\node.exe" (
 "%RUNTIME%\dependencies\node\bin\node.exe" server.cjs --open
) else (
 echo Instala Node.js LTS desde https://nodejs.org/
)
pause
