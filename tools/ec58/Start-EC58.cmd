@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Install Node.js and reopen this file.
  pause
  exit /b 1
)
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $target=Join-Path $PWD 'ReceiptWriter.exe'; if (!(Test-Path $target) -or (Get-Item ReceiptWriter.cs).LastWriteTime -gt (Get-Item $target).LastWriteTime) { $build=Join-Path $PWD ('build-'+[guid]::NewGuid()+'.exe'); Add-Type -TypeDefinition (Get-Content -Raw ReceiptWriter.cs) -OutputAssembly $build -OutputType ConsoleApplication; Copy-Item -LiteralPath $build -Destination $target -Force; Remove-Item -LiteralPath $build }"
if errorlevel 1 (
  pause
  exit /b 1
)
node.exe bridge.cjs
if errorlevel 1 pause
