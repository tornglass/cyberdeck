$ErrorActionPreference='Stop'
$root=Join-Path $env:USERPROFILE 'TORNGLASS-Cyberdeck'
$legacy=Join-Path $env:USERPROFILE 'Apps\TORNGLASS-Cyberdeck'
$runtime=Join-Path $env:LOCALAPPDATA 'Tornglass\Cyberdeck'
New-Item -ItemType Directory -Force $runtime | Out-Null
$log=Join-Path $runtime 'watchdog.log'
$mutex=New-Object System.Threading.Mutex($false,'Local\TornglassCyberdeckWatchdog')
$locked=$false
function Write-Log([string]$message){
 if((Test-Path $log) -and (Get-Item $log).Length -gt 262144){Move-Item $log ($log+'.previous') -Force}
 Add-Content -LiteralPath $log -Value ((Get-Date).ToString('o')+' '+$message)
}
try{
 try{$locked=$mutex.WaitOne(0)}catch [System.Threading.AbandonedMutexException]{$locked=$true}
 if(!$locked){exit 0}
 $node=(Get-Command node.exe -ErrorAction SilentlyContinue).Source
 if(!$node){$node=Join-Path $env:LOCALAPPDATA 'hermes\node\node.exe'}
 if(!(Test-Path $node)){throw 'Node executable unavailable'}
 $services=@(
 @{name='legacy';port=17843;dir=$legacy;file='monitor.cjs';pattern='monitor\.cjs$|monitor\.cjs"'},
 @{name='operations';port=17846;dir=$root;file='tornglass-operations.cjs';pattern='tornglass-operations\.cjs'},
 @{name='preview';port=17845;dir=$legacy;file='serve-preview.cjs';pattern='serve-preview\.cjs'},
 @{name='web';port=17849;dir=$root;file='tornglass-web.cjs';pattern='tornglass-web\.cjs'}
 )
 foreach($s in $services){
  $listener=Get-NetTCPConnection -LocalPort $s.port -State Listen -ErrorAction SilentlyContinue|Select-Object -First 1
  if($listener){
   $proc=Get-CimInstance Win32_Process -Filter ('ProcessId='+$listener.OwningProcess) -ErrorAction SilentlyContinue
   if(!$proc -or $proc.Name -ne 'node.exe' -or $proc.CommandLine -notmatch $s.pattern){Write-Log ($s.name+' port occupied by unexpected process; left unchanged');continue}
   continue
  }
  $file=Join-Path $s.dir $s.file
  if(!(Test-Path $file)){Write-Log ($s.name+' missing file; skipped');continue}
  if($s.name -eq 'operations'){$env:IMMERSIVE_PORT='17846'}
  Start-Process -FilePath $node -ArgumentList ('"'+$file+'"') -WorkingDirectory $s.dir -WindowStyle Hidden -RedirectStandardOutput (Join-Path $runtime ($s.name+'.stdout.log')) -RedirectStandardError (Join-Path $runtime ($s.name+'.stderr.log'))
  Write-Log ($s.name+' listener missing; started')
  for($i=0;$i -lt 8;$i++){Start-Sleep -Seconds 1;if(Get-NetTCPConnection -LocalPort $s.port -State Listen -ErrorAction SilentlyContinue){break}}
 }
 $status=[ordered]@{at=(Get-Date).ToUniversalTime().ToString('o');listeners=[ordered]@{};telemetry='unknown'}
 foreach($s in $services){$status.listeners[$s.name]=[bool](Get-NetTCPConnection -LocalPort $s.port -State Listen -ErrorAction SilentlyContinue)}
 try{$state=Invoke-RestMethod http://127.0.0.1:17846/api/state -TimeoutSec 5;if($state.updated -and ([datetimeoffset]::UtcNow-[datetimeoffset]::Parse([string]$state.updated)).TotalSeconds -lt 45){$status.telemetry='current'}else{$status.telemetry='stale'}}catch{}
 $status|ConvertTo-Json -Depth 4|Set-Content -LiteralPath (Join-Path $runtime 'watchdog-status.json') -Encoding UTF8
 Write-Log ('check: '+($status.listeners.Keys|ForEach-Object {$_+'='+$status.listeners[$_]}) -join ' ')
}catch{Write-Log ('watchdog error: '+$_.Exception.GetType().Name);exit 1}
finally{if($locked){$mutex.ReleaseMutex()};$mutex.Dispose()}
