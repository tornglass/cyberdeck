const http=require('node:http'),fs=require('node:fs'),path=require('node:path');const root=__dirname,local=process.env.LOCALAPPDATA,port=Number(process.env.IMMERSIVE_PORT||17846),runtime=path.join(local,'Tornglass','Cyberdeck');fs.mkdirSync(runtime,{recursive:true});
const {createAlmaReactions}=require('./alma-reactions.cjs');
const almaReactions=createAlmaReactions();
const routes={'/':['tornglass-immersive.html','text/html; charset=utf-8'],'/immersive.js':['dist/immersive.js','application/javascript; charset=utf-8']};const journalPath=path.join(runtime,'immersive-incidents.json');let j={active:{},events:[]},snapshot=null,extra=null,lastExtra=0,busy=false,announceBusy=false,lastAnnounce=0,announced=new Map();try{const x=JSON.parse(fs.readFileSync(journalPath,'utf8'));if(Array.isArray(x.events)&&x.active)j=x}catch{}
const readJson=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const date=v=>{const n=Date.parse(v);return Number.isFinite(n)?new Date(n).toISOString():null};
function cron(){try{const p=path.join(local,'hermes','profiles','homelab','cron','jobs.json'),v=readJson(p),a=v.jobs;if(!Array.isArray(a))throw Error('schema');const jobs=a.filter(x=>x.enabled===true).map(x=>({id:typeof x.id==='string'?x.id:undefined,name:String(x.name||'Unnamed').slice(0,100),state:String(x.state||'unknown'),lastStatus:String(x.last_status||'unknown'),lastRun:date(x.last_run_at),nextRun:date(x.next_run_at),failureStreak:Number(x.failure_streak)||0}));const hb=fs.readFileSync(path.join(path.dirname(p),'ticker_heartbeat'),'utf8').trim().split(/\s+/)[0];return {status:'ok',enabled:jobs.length,paused:a.length-jobs.length,failed:jobs.filter(x=>x.lastStatus==='error').length,heartbeat: new Date(Number(hb)*1000).toISOString(),jobs:jobs.sort((a,b)=>(a.nextRun||'z').localeCompare(b.nextRun||'z')),updated:new Date().toISOString()}}catch{return {status:'unknown',updated:new Date().toISOString()}}}
function extraSample(){if(Date.now()-lastExtra<60000&&extra)return extra;lastExtra=Date.now();extra={cron:cron()};return extra}
function incident(alerts){const current=Object.fromEntries(alerts.map(a=>[a.key,a.text])),at=new Date().toISOString();let changed=false;for(const [key,text] of Object.entries(current))if(!Object.hasOwn(j.active,key)){j.events.push({key,text,at,event:'raised'});changed=true}for(const [key,text] of Object.entries(j.active))if(!Object.hasOwn(current,key)){j.events.push({key,text,at,event:'no longer reported'});changed=true}j.active=current;j.events=j.events.slice(-200);if(changed){try{const tmp=journalPath+'.tmp';fs.writeFileSync(tmp,JSON.stringify(j));fs.renameSync(tmp,journalPath)}catch(e){console.error('journal persistence failed',e.message)}}return j.events.slice(-40).reverse()}

const {execFile}=require('node:child_process');let backupData=null,backupBusy=false;
async function backups(){if(backupBusy)return;backupBusy=true;try{const localCfg=readJson(path.join(process.env.USERPROFILE,'Apps','TORNGLASS-Cyberdeck','local-monitor.json'));const host=localCfg.miniSsh;if(!/^[a-zA-Z0-9_.-]+$/.test(host||''))throw Error('MINI not configured');const ps="$ProgressPreference='SilentlyContinue'; $ErrorActionPreference='Stop'; $raw=docker exec backuparr cat '/config/backuparr/run_logs.json'; if($LASTEXITCODE -ne 0){exit 1}; $j=($raw -join [Environment]::NewLine) | ConvertFrom-Json; $rows=foreach($p in $j.runs.PSObject.Properties){foreach($r in @($p.Value)){[PSCustomObject]@{app=[string]$r.app;finished=$r.finished;ok=$r.ok}}}; $summary=@($rows | Group-Object app | ForEach-Object {$x=$_.Group | Sort-Object finished -Descending | Select-Object -First 1; [PSCustomObject]@{app=$x.app;finished=$x.finished;ok=$x.ok;count=$_.Count}}); $mraw=docker exec backuparr cat '/config/backuparr/manifest.json'; if($LASTEXITCODE -ne 0){exit 1}; $m=($mraw -join [Environment]::NewLine)|ConvertFrom-Json; [PSCustomObject]@{apps=$summary;manifestEntries=@($m.backups.PSObject.Properties).Count} | ConvertTo-Json -Depth 5 -Compress";const args=['-o','BatchMode=yes','-o','ConnectTimeout=5','-o','StrictHostKeyChecking=yes',host,'powershell.exe','-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(ps,'utf16le').toString('base64')];const raw=await new Promise((resolve,reject)=>execFile('ssh.exe',args,{timeout:20000,windowsHide:true,maxBuffer:1024*1024},(e,o)=>e?reject(e):resolve(o)));const b=JSON.parse(raw);if(!Array.isArray(b.apps))throw Error('schema');const apps=b.apps.filter(v=>v&&typeof v.app==='string').map(v=>({app:v.app.slice(0,70),finished:date(v.finished),ok:typeof v.ok==='boolean'?v.ok:null,count:Number(v.count)||0}));backupData={status:'ok',apps,manifestEntries:Number(b.manifestEntries)||0,failed:apps.filter(v=>v.ok===false).length,updated:new Date().toISOString(),restoreVerified:null}}catch{backupData={...backupData,status:'unknown'}}finally{backupBusy=false}}
backups();setInterval(backups,120000);


let mediaData=null,mediaBusy=false;
async function media(){if(mediaBusy)return;mediaBusy=true;try{
const env=fs.readFileSync(path.join(local,'hermes','profiles','homelab','secrets','emby_dashboard.env'),'utf8');const match=env.match(/^\s*(?:export\s+)?EMBY_API_KEY\s*=\s*(.+)$/m);if(!match)throw Error('not configured');const key=match[1].trim().replace(/^(['"])(.*)\1$/,'$2');if(!key)throw Error('not configured');
const cfg=readJson(path.join(process.env.USERPROFILE,'Apps','TORNGLASS-Cyberdeck','local-monitor.json'));const target=new URL(cfg.embyUrl);if(!['http:','https:'].includes(target.protocol)||target.username||target.password||target.search)throw Error('invalid Emby URL');const r=await fetch(target,{headers:{'X-Emby-Token':key},redirect:'error',signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error('session query');const a=await r.json();if(!Array.isArray(a))throw Error('schema');const play=a.filter(x=>x.NowPlayingItem&&x.PlayState);mediaData={status:'ok',sessions:a.length,playing:play.filter(x=>x.PlayState.IsPaused===false).length,paused:play.filter(x=>x.PlayState.IsPaused===true).length,updated:new Date().toISOString()};
}catch{mediaData={status:'unknown',updated:new Date().toISOString()}}finally{mediaBusy=false}}
media();setInterval(media,30000);


let hostPerf=null,perfBusy=false;
async function samplePerf(){if(perfBusy)return;perfBusy=true;try{
const cmd="$ErrorActionPreference='Stop'; $cpu=Get-CimInstance Win32_PerfFormattedData_PerfOS_Processor -Filter \"Name='_Total'\"; $gpu=@(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -ErrorAction SilentlyContinue); $groups=@($gpu | Group-Object {($_.Name -replace '^pid_\\d+_','')} | ForEach-Object {[PSCustomObject]@{type=($_.Name -split 'engtype_')[-1];used=[math]::Min(100,($_.Group|Measure-Object UtilizationPercentage -Sum).Sum)}}); $summary=@($groups|Group-Object type|ForEach-Object{[PSCustomObject]@{type=$_.Name;used=($_.Group|Measure-Object used -Maximum).Maximum}}); [PSCustomObject]@{cpu=$cpu.PercentProcessorTime;engines=$summary} | ConvertTo-Json -Compress -Depth 4";
const raw=await new Promise((resolve,reject)=>execFile('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(cmd,'utf16le').toString('base64')],{timeout:15000,windowsHide:true,maxBuffer:262144},(e,o)=>e?reject(e):resolve(o)));const x=JSON.parse(raw),cpu=Number(x.cpu);if(x.cpu==null||!Number.isFinite(cpu))throw Error('CPU unavailable');const engines=Array.isArray(x.engines)?x.engines.filter(e=>typeof e.type==='string'&&Number.isFinite(Number(e.used))).map(e=>({type:e.type,used:Math.max(0,Math.min(100,Number(e.used)))})):[];const peak=t=>{const a=engines.filter(e=>t.test(e.type));return a.length?Math.max(...a.map(e=>e.used)):null};hostPerf={status:'ok',cpu:Math.max(0,Math.min(100,cpu)),gpu3d:peak(/^3D$/i),gpuCompute:peak(/compute/i),gpuVideo:peak(/video codec|video encode/i),engines,updated:new Date().toISOString()}
}catch{hostPerf={status:'unknown',updated:new Date().toISOString()}}finally{perfBusy=false}}
samplePerf();setInterval(samplePerf,30000);

let torrentData=null,torrentBusy=false;
async function torrents(){if(torrentBusy)return;torrentBusy=true;try{const cfg=readJson(path.join(process.env.USERPROFILE,'Apps','TORNGLASS-Cyberdeck','local-monitor.json'));const host=cfg.miniSsh;if(!/^[a-zA-Z0-9_.-]+$/.test(host||''))throw Error('host');const cmd="$ProgressPreference='SilentlyContinue'; $ErrorActionPreference='Stop'; $tRaw=docker exec qbittorrent curl -fsS --max-time 5 http://127.0.0.1:8080/api/v2/transfer/info; if($LASTEXITCODE -ne 0){exit 1}; $t=($tRaw -join [Environment]::NewLine)|ConvertFrom-Json; $raw=docker exec qbittorrent curl -fsS --max-time 8 http://127.0.0.1:8080/api/v2/torrents/info; if($LASTEXITCODE -ne 0){exit 1}; $parsed=($raw -join [Environment]::NewLine)|ConvertFrom-Json; $items=@(); foreach($v in $parsed){$items+=@($v)}; $groups=@($items|Where-Object {$null -ne $_.state}|Group-Object state|ForEach-Object{[PSCustomObject]@{state=$_.Name;count=$_.Count}}); if(@($items|Where-Object {$null -ne $_.state}).Count -ne $items.Count){exit 2}; [PSCustomObject]@{downBps=$t.dl_info_speed;upBps=$t.up_info_speed;connection=$t.connection_status;total=$items.Count;groups=$groups}|ConvertTo-Json -Depth 5 -Compress";const raw=await new Promise((resolve,reject)=>execFile('ssh.exe',['-o','BatchMode=yes','-o','ConnectTimeout=5','-o','StrictHostKeyChecking=yes',host,'powershell.exe','-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(cmd,'utf16le').toString('base64')],{timeout:25000,windowsHide:true,maxBuffer:262144},(e,o)=>e?reject(e):resolve(o)));const x=JSON.parse(raw);if(!Array.isArray(x.groups)||!Number.isFinite(Number(x.total))||x.downBps==null||x.upBps==null)throw Error('schema');const groups=Object.fromEntries(x.groups.map(g=>[String(g.state),Number(g.count)||0]));const count=re=>Object.entries(groups).filter(([k])=>re.test(k)).reduce((a,[,v])=>a+v,0);torrentData={status:'ok',total:Number(x.total),downBps:Number(x.downBps),upBps:Number(x.upBps),connection:String(x.connection),downloading:count(/^(downloading|forcedDL|metaDL|forcedMetaDL)$/),uploading:count(/^(uploading|forcedUP)$/),queued:count(/^queued/),missing:count(/^missingFiles$/),errors:count(/^error$/),states:groups,updated:new Date().toISOString()}}catch{torrentData={status:'unknown',updated:new Date().toISOString()}}finally{torrentBusy=false}}
torrents();setInterval(torrents,60000);

const broadMonitors=require('./tornglass-monitors.cjs').start({configPath:path.join(process.env.USERPROFILE,'Apps','TORNGLASS-Cyberdeck','local-monitor.json')});let miniHigh=0,lastMiniHostSample=null;
let consecutive=0;const history=[];let historyLast=0;
async function sample(){if(busy)return;busy=true;try{const r=await fetch('http://127.0.0.1:17843/api/state',{signal:AbortSignal.timeout(4000)});if(!r.ok)throw Error('backend');const s=await r.json();if(!s.updated||Date.now()-Date.parse(s.updated)>30000)throw Error('stale');s.extended={...s.extended,...extraSample(),backups:backupData,media:mediaData,hostPerf,torrents:torrentData,...broadMonitors.snapshot()};const alerts=[...(s.alerts||[])].map(a=>a.key==="cpu"?{...a,text:"VENGEANCE CPU above 90% (legacy monitor sample)"}:a);const c=s.extended.cron;if(c?.status==='ok'){if(c.failed>0)alerts.push({key:'cron-failed',text:'Hermes homelab profile: '+c.failed+' enabled jobs last reported an error'});if(Date.now()-Date.parse(c.heartbeat)>180000)alerts.push({key:'cron-heartbeat',text:'Hermes homelab scheduler heartbeat is stale'})}else alerts.push({key:'cron-unknown',text:'Hermes homelab scheduler telemetry unavailable'});if(backupData?.status==='ok'&&backupData.failed)alerts.push({key:'backup-failed',text:'Backuparr: '+backupData.failed+' latest application backup runs failed'});if(backupData?.status==='unknown')alerts.push({key:'backup-unknown',text:'Backuparr run records unavailable'});if(torrentData?.status==='ok'&&(torrentData.missing||torrentData.errors))alerts.push({key:'torrent-fault',text:'qBittorrent: '+torrentData.missing+' missing-file items / '+torrentData.errors+' errors'});const ex=s.extended;const current=(x,age=420000)=>x?.status==='ok'&&Date.now()-Date.parse(x.updated)<age;if(current(ex.piHost,300000)){for(let i=alerts.length-1;i>=0;i--)if(alerts[i].key==='pi')alerts.splice(i,1)}if(current(ex.arrHealth,660000)&&ex.arrHealth.errors)alerts.push({key:'arr-health',text:'Arr applications: '+ex.arrHealth.errors+' reported health errors'});const mh=ex.miniHost;if(current(mh)&&mh.updated!==lastMiniHostSample){lastMiniHostSample=mh.updated;miniHigh=mh.ram>=92?miniHigh+1:0}if(current(mh)&&miniHigh>=2)alerts.push({key:'mini-ram',text:'MINI RAM sustained at '+mh.ram+'%'});for(const [key,inv] of [['mini-docker',ex.miniInventory],['pi-docker',ex.piInventory]])if(current(inv)&&inv.unhealthy)alerts.push({key,text:key.toUpperCase()+': '+inv.unhealthy+' unhealthy containers'});if(current(ex.kuma,300000)&&ex.kuma.down)alerts.push({key:'kuma-down',text:'Uptime Kuma: '+ex.kuma.down+' current down monitors'});if(current(ex.kuma,300000)&&ex.kuma.stale)alerts.push({key:'kuma-stale',text:'Uptime Kuma: '+ex.kuma.stale+' stale monitor heartbeats'});if(current(ex.workflows)&&ex.workflows.latestError)alerts.push({key:'workflow-errors',text:'n8n: '+ex.workflows.latestError+' enabled workflows with latest retained execution error'});for(const [key,x] of [['mini-disk-health',ex.miniPhysical],['host-disk-health',ex.localPhysical]])if(current(x,660000)&&x.warnings)alerts.push({key,text:key.toUpperCase()+': '+x.warnings+' physical disk health warnings'});s.alerts=alerts;s.almaReactions=almaReactions.update(s.extended);if(Date.now()-historyLast>=30000){historyLast=Date.now();const perf=s.extended.hostPerf;const q=s.extended.torrents;history.push({at:new Date().toISOString(),cpu:perf?.status==='ok'?perf.cpu:null,ram:Number.isFinite(s.ram)?s.ram:null,gpu:perf?.status==='ok'?perf.gpu3d:null,down:q?.status==='ok'?q.downBps:null,up:q?.status==='ok'?q.upBps:null});if(history.length>120)history.shift()}s.history=history.slice();consecutive++;s.incidents=consecutive>=3?incident(alerts):j.events.slice(-40).reverse();snapshot=s}catch{consecutive=0}finally{busy=false}}
sample();setInterval(sample,5000);
function briefing(s){const e=s.extended||{},active=s.alerts||[],cpu=e.hostPerf?.status==='ok'?e.hostPerf.cpu:null,run=e.cron?.status==='ok'?e.cron.enabled:null,b=e.backups?.status==='ok'?e.backups.apps?.filter(v=>v.ok).length:null;return ('Cyberdeck status. '+(active.length?active.length+' active alerts. ':'No current alerts. ')+(cpu!=null?'CPU '+cpu+' percent. ':'')+(run!=null?run+' enabled Hermes jobs. ':'')+(b!=null?b+' successful latest backups. ':'')+(active[0]?active[0].text+'.':'')).slice(0,220)}
async function announce(req,res){
  if(req.headers.origin!=='http://127.0.0.1:'+port||req.headers['sec-fetch-site']==='cross-site'){
    res.writeHead(403);
    return res.end();
  }
  let raw='';
  for await(const chunk of req){
    raw+=chunk;
    if(raw.length>1024){res.writeHead(413);return res.end()}
  }
  let key;
  try{key=JSON.parse(raw).key}catch{res.writeHead(400);return res.end()}
  const now=Date.now();
  const manual=key==='briefing';
  const event=manual?null:almaReactions.forVoice(key,now);
  for(const [id,issuedAt] of announced) if(now-issuedAt>120_000) announced.delete(id);
  if(!snapshot||now-Date.parse(snapshot.updated)>30_000||(!manual&&(!event||announced.has(key)))){
    res.writeHead(409);
    return res.end();
  }
  if(announceBusy||now-lastAnnounce<(manual?3000:12_000)){
    res.writeHead(429);
    return res.end();
  }
  const text=manual?briefing(snapshot):event.text;
  announceBusy=true;
  lastAnnounce=now;
  const abort=new AbortController();
  res.once('close',()=>abort.abort());
  try{
    const base='http://127.0.0.1:53000';
    const r=await fetch(base+'/api/tts_say',{method:'POST',redirect:'error',
      headers:{'Content-Type':'application/json',Origin:base},
      body:JSON.stringify({text:text.slice(0,220),voice:'caring2'}),
      signal:AbortSignal.any([abort.signal,AbortSignal.timeout(100_000)])});
    if(!r.ok) throw Error('voice');
    const v=await r.json();
    if(!v.ok||typeof v.audio!=='string'||v.audio.length>16_000_000) throw Error('audio');
    const wav=Buffer.from(v.audio,'base64');
    if(wav.toString('ascii',0,4)!=='RIFF'||wav.toString('ascii',8,12)!=='WAVE') throw Error('audio format');
    if(res.destroyed) return;
    if(!manual&&!almaReactions.forVoice(key)){res.writeHead(409);return res.end()}
    if(!manual) announced.set(key,Date.now());
    res.writeHead(200,{'Content-Type':'audio/wav','Content-Length':wav.length});
    res.end(wav);
  }catch(e){
    if(!res.destroyed){res.writeHead(502);res.end('Alma voice unavailable')}
  }finally{
    announceBusy=false;
  }
}
http.createServer(async(req,res)=>{res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');try{if(req.url==='/api/announce'&&req.method==='POST')return await announce(req,res);if(req.method!=='GET'){res.writeHead(405);return res.end()}if(['/alma-hologram.png','/amika-hologram.png','/amika-idle-atlas.png','/amika-talk-atlas.png'].includes(req.url)){const f=path.join(runtime,req.url.slice(1));if(!fs.existsSync(f)){res.writeHead(404);return res.end()}res.setHeader('Content-Type','image/png');return res.end(fs.readFileSync(f))}if(req.url==='/api/state'){if(!snapshot){res.writeHead(503);return res.end('Waiting for local monitor')}res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(snapshot))}const f=routes[req.url];if(!f){res.writeHead(404);return res.end()}res.setHeader('Content-Type',f[1]);res.end(fs.readFileSync(path.join(root,f[0])))}catch(e){if(!res.headersSent)res.writeHead(502);res.end('Local data unavailable')}}).listen(port,'127.0.0.1',()=>console.log('Immersive operations on '+port));
