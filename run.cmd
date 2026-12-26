@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0infra\windows\run.ps1" %*
exit /b %errorlevel%
