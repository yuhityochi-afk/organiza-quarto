@echo off
title Organiza Quarto - servidor
echo Iniciando o servidor do Organiza Quarto...
echo Deixe esta janela aberta enquanto usa o programa.
echo.
set "abriu="
:inicio
rem ja ha um servidor nesta porta? (evita duplicar)
powershell -NoProfile -Command "$c=New-Object Net.Sockets.TcpClient; try { $c.Connect('127.0.0.1',8131); 'ok' } catch { 'no' } finally { $c.Close() }" | findstr /c:"ok" >nul
if not errorlevel 1 (
  echo Ja existe um servidor do Organiza Quarto nesta porta.
  echo Abrindo o programa no navegador...
  if not defined abriu (
    start "" "http://localhost:8131/"
    start "" "http://localhost:8131/#celular"
  )
  set "abriu=1"
  pause
  exit /b
)
if not defined abriu (
  rem abre o navegador sozinho,2 segundos depois de o servidor levantar
  rem (catalogo + aba do QR para enviar foto do celular)
  start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:8131/'; Start-Process 'http://localhost:8131/#celular'"
  set "abriu=1"
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1"
echo.
echo Servidor parou - reiniciando em 3 segundos (para de vez: feche esta janela).
timeout /t 3 /nobreak >nul
goto inicio
