@echo off
title Foot 5v5, essai sur cet ordinateur
cd /d "%~dp0"
set "N=%ProgramFiles%\nodejs\node.exe"
if not exist "%N%" set "N=node"
"%N%" servir.mjs
pause
