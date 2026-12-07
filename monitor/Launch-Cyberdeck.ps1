$ErrorActionPreference='Stop'
$p=Split-Path -Parent $MyInvocation.MyCommand.Path
try { $null=Invoke-RestMethod http://127.0.0.1:17843/api/state -TimeoutSec 2 } catch { $node=(Get-Command node.exe).Source; Start-Process -FilePath $node -ArgumentList ('"'+(Join-Path $p 'monitor.cjs')+'"') -WorkingDirectory $p -WindowStyle Hidden -RedirectStandardOutput (Join-Path $p 'monitor.log') -RedirectStandardError (Join-Path $p 'monitor-error.log'); Start-Sleep -Seconds 2 }
function Find-Cyberdeck { Get-Process msedge -ErrorAction SilentlyContinue | Where-Object {$_.MainWindowTitle -eq 'TORNGLASS Cyberdeck' -and $_.MainWindowHandle -ne 0} | Select-Object -First 1 }
$window=Find-Cyberdeck
if(!$window){$edge='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'; Start-Process -FilePath $edge -ArgumentList @('--app=http://127.0.0.1:17843',('--user-data-dir="'+(Join-Path $p 'edge-profile')+'"'),'--no-first-run'); for($i=0;$i -lt 20 -and !$window;$i++){Start-Sleep -Milliseconds 300;$window=Find-Cyberdeck}}
Add-Type -AssemblyName System.Windows.Forms
$targets=@([Windows.Forms.Screen]::AllScreens | Where-Object {!$_.Primary})
$status='waiting_for_extended_display'
if($targets.Count -gt 1){$status='multiple_displays_manual_selection'}
elseif($targets.Count -eq 1 -and $window){
 Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class CyberdeckWindow {
 [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h,int cmd);
 [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h,IntPtr after,int x,int y,int w,int height,uint flags);
}
"@
 [void][CyberdeckWindow]::SetProcessDPIAware()
 $target=$targets[0].WorkingArea
 [void][CyberdeckWindow]::ShowWindow($window.MainWindowHandle,9)
 $moved=[CyberdeckWindow]::SetWindowPos($window.MainWindowHandle,[IntPtr]::Zero,$target.X,$target.Y,$target.Width,$target.Height,0x0014)
 if($moved){[void][CyberdeckWindow]::ShowWindow($window.MainWindowHandle,3);$status='placed_on_extended_display'}else{$status='placement_failed'}
}elseif($targets.Count -eq 1){$status='window_not_found'}
@{status=$status;checked=(Get-Date).ToString('o');secondaryDisplayCount=$targets.Count} | ConvertTo-Json | Set-Content (Join-Path $p 'placement.json') -Encoding UTF8
