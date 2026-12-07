const byId=id=>document.getElementById(id);
const gb=n=>n==null?'unknown':(n/1e9).toFixed(1)+' GB';
const time=x=>x?new Date(x).toLocaleString():'no recorded time';
const pct=n=>n==null?'unknown':n+'%';
const status=(x,age=420000)=>!!x&&x.status==='ok'&&Number.isFinite(Date.parse(x.updated))&&Date.now()-Date.parse(x.updated)<age;
function row(source,name,state,detail,kind='neutral',district='mini'){return{source,name:String(name),state:String(state),detail:String(detail||''),kind,district}}
export function monitorRows(s){
 const e=s?.extended||{},out=[],add=(...a)=>out.push(row(...a)),now=Date.now(),fresh=s&&Number.isFinite(Date.parse(s.updated))&&now-Date.parse(s.updated)<30000;
 const ok=(x,age)=>fresh&&status(x,age);
 const unavailable=(label,x,district)=>add(label,label+' collector',x?'Unavailable / stale':'Awaiting first sample',x?.updated?'Last sample '+time(x.updated):'No current sample','unknown',district);
 for(const [label,x,district] of [['MINI Docker',e.miniInventory,'mini'],['CasaOS Docker',e.piInventory,'network']]){
  if(!ok(x,district==='network'?300000:420000)){unavailable(label,x,district);continue}
  for(const c of x.containers){const active=c.state==='running';let st=active?c.health==='none'?'Running / no health check':c.health==='healthy'?'Healthy':c.health==='unhealthy'?'Unhealthy':'Running / '+c.health:c.state;let kind=active?c.health==='unhealthy'?'bad':c.health==='healthy'?'good':c.health==='starting'?'warning':'neutral':c.state==='restarting'||c.state==='dead'?'warning':'neutral';add(label,c.name,st,('Restarts '+(c.restarts??'unknown')+' · policy '+(c.policy||'none')+(active?'':' · exit '+(c.exitCode??'unknown'))),kind,district)}
 }
 if(ok(e.kuma,300000))for(const m of e.kuma.monitors)add('Uptime Kuma',m.name,m.state,'Last heartbeat '+time(m.at),m.state==='up'?'good':m.state==='down'?'bad':m.state==='stale'||m.state==='unknown'?'unknown':m.state==='pending'?'warning':'neutral','network');else unavailable('Uptime Kuma',e.kuma,'network');
 if(ok(e.workflows))for(const w of e.workflows.items)add('n8n workflows',w.name,w.enabled?'Enabled / '+w.last:'Disabled',w.at?'Latest retained execution '+time(w.at):'No retained execution time',w.enabled?['error','crashed'].includes(w.last)?'warning':w.last==='success'?'good':'neutral':'neutral','agents');else unavailable('n8n workflows',e.workflows,'agents');
 if(ok(e.miniPorts))for(const m of e.miniPorts.items)add('MINI TCP bindings',m.name+' :'+m.port,m.reachable?'TCP reachable':'TCP not reachable','Published TCP listener checked from MINI; not application health',m.reachable?'good':'warning','mini');else unavailable('MINI TCP bindings',e.miniPorts,'mini');
 for(const [label,x,district] of [['MINI physical disks',e.miniPhysical,'storage'],['VENGEANCE physical disks',e.localPhysical,'storage']]){
  if(!ok(x,label.startsWith('VENGEANCE')?660000:420000)){unavailable(label,x,district);continue}
  for(const [i,m] of x.disks.entries())add(label,m.name||'Disk '+(i+1),m.health||'Unknown',gb(m.size)+' · '+(m.operational||'No operational status'),/^healthy$/i.test(m.health)?'good':/unhealthy|warning/i.test(m.health)?'warning':'unknown',district)
 }
 for(const [label,x,district] of [['MINI host',e.miniHost,'mini'],['CasaOS host',e.piHost,'network']]){
  if(!ok(x,district==='network'?300000:420000)){unavailable(label,x,district);continue}
  add(label,'Memory',pct(x.ram),x.freeMB+' MB free / '+x.totalMB+' MB',x.ram>=92?'warning':'good',district);
  if(x.cpu!=null)add(label,'CPU',pct(x.cpu),'Windows total processor time',x.cpu>=90?'warning':'good',district);
  if(x.load1!=null)add(label,'Load average',String(x.load1),x.cores+' logical cores','neutral',district);
  if(x.temperature!=null)add(label,'CPU temperature',x.temperature+' °C','Thermal sensor',x.temperature>=80?'warning':'neutral',district);
  if(x.disk!=null)add(label,'Root filesystem',pct(x.disk),'Root mount usage',x.disk>=85?'warning':'good','storage');
  add(label,'Uptime',x.uptimeHours+' h','Last sample '+time(x.updated),'neutral',district)
 }
 if(ok(e.peers,300000))for(const m of e.peers.items)add('Tailscale',m.name,m.online?'Online':'Offline',m.os||'OS unknown',m.online?'good':'neutral','network');else unavailable('Tailscale',e.peers,'network');
 if(ok(e.cron,180000))for(const m of e.cron.jobs)add('Hermes scheduler',m.name,m.lastStatus||'unknown','Next '+time(m.nextRun),m.lastStatus==='error'?'warning':m.lastStatus==='ok'?'good':'neutral','agents');else unavailable('Hermes scheduler',e.cron,'agents');
 if(ok(e.backups,180000))for(const m of e.backups.apps)add('Backuparr',m.app,m.ok?'Latest run succeeded':'Latest run failed','Finished '+time(m.finished)+' · restore not verified',m.ok?'good':'bad','storage');else unavailable('Backuparr',e.backups,'storage');
 for(const [label,x] of [['MINI logical drives',e.mini],['VENGEANCE logical drives',e.local]])if(ok(x,180000))for(const m of x.disks||[])add(label,m.name,pct(m.used),'Free '+(m.freeGB??'unknown')+' GB',m.used>=85?'warning':'good','storage');else unavailable(label,x,'storage');
 for(const service of fresh?s.services||[]:[])add('Local HTTP',service.name,service.status,service.ms==null?'No response time':service.ms+' ms',service.status==='reachable'?'good':service.status==='unreachable'||/^http 5/.test(service.status)?'bad':'neutral','agents');
 if(ok(e.nativeHttp,240000))for(const x of e.nativeHttp.items)add('VENGEANCE HTTP',x.name,x.status,x.ms==null?'No response':x.ms+' ms / HTTP '+x.code,x.status==='reachable'?'good':x.status==='unreachable'||/^http 5/.test(x.status)?'bad':'neutral',x.district);else unavailable('VENGEANCE HTTP',e.nativeHttp,'host');
 if(ok(e.windowsTasks,660000))for(const x of e.windowsTasks.items){let k=x.state==='Disabled'||x.state==='Running'||!x.last?'neutral':x.lastResult==null?'unknown':x.lastResult===0?'good':[267008,267009,267010,267011,267012,267013,267014].includes(x.lastResult)?'neutral':'warning';add('Windows scheduled tasks',x.name,x.state+(x.state!=='Disabled'&&x.lastResult!=null?' / result '+x.lastResult:''),'Last '+time(x.last)+' / next '+time(x.next)+' (result is not a health verdict)',k,'agents')}else unavailable('Windows scheduled tasks',e.windowsTasks,'agents');
 if(ok(e.arrHealth,660000))for(const x of e.arrHealth.items)add('Arr application health',x.name,x.status!=='ok'?'Unavailable':x.errors+' errors / '+x.warnings+' warnings',x.queue==null?'Queue count unavailable or not applicable':'Queue '+x.queue,x.status!=='ok'?'unknown':x.errors>0?'bad':x.warnings>0?'warning':'good','media');else unavailable('Arr application health',e.arrHealth,'media');
 if(fresh){add('VENGEANCE host','CPU',pct(ok(e.hostPerf,180000)?e.hostPerf.cpu:s.cpu),'Current host sample',s.cpu>=90?'warning':'neutral','host');add('VENGEANCE host','RAM',pct(s.ram),'Current host sample',s.ram>=90?'warning':'neutral','host');if(ok(e.hostPerf,180000))for(const [n,k] of [['GPU 3D','gpu3d'],['GPU compute','gpuCompute'],['GPU video','gpuVideo']])add('VENGEANCE host',n,pct(e.hostPerf[k]),'Windows GPU engine sample',e.hostPerf[k]==null?'unknown':'neutral','host')}
 if(ok(e.media,180000))add('Emby playback','Live sessions',e.media.playing+' playing / '+e.media.paused+' paused',e.media.sessions+' sessions','neutral','media');else unavailable('Emby playback',e.media,'media');
 if(ok(e.torrents,180000))add('qBittorrent transfer','Queue and file status',e.torrents.total+' items',e.torrents.missing+' missing / '+e.torrents.errors+' errors',e.torrents.missing||e.torrents.errors?'warning':'good','media');else unavailable('qBittorrent transfer',e.torrents,'media');
 if(ok(e.hermes,180000))add('Hermes runtime','WebUI activity',e.hermes.activeRuns+' active runs',e.hermes.activeStreams+' active streams','neutral','agents');else unavailable('Hermes runtime',e.hermes,'agents');
 return out;
}
export function createMonitorAtlas({getState,onOpen,onFocus}){
 const panel=byId('atlasPanel'),list=byId('atlasRows'),summary=byId('atlasSummary'),search=byId('atlasSearch'),source=byId('atlasSource'),kind=byId('atlasKind'),close=byId('atlasClose'),trigger=byId('atlas');
 let lastKey='';
 function render(){if(panel.hidden)return;const rows=monitorRows(getState());const src=source.value;const options=['All sources',...new Set(rows.map(x=>x.source))];if([...source.options].map(x=>x.value).join('|')!==options.join('|')){source.replaceChildren(...options.map(x=>new Option(x,x)));source.value=options.includes(src)?src:'All sources'}const filter=search.value.toLowerCase().trim(),selected=source.value,k=kind.value;
 const shown=rows.filter(x=>(selected==='All sources'||selected===x.source)&&(k==='all'||k===x.kind)&&(!filter||[x.source,x.name,x.state,x.detail].some(v=>v.toLowerCase().includes(filter))));
 const counts={good:0,bad:0,warning:0,neutral:0,unknown:0};rows.forEach(x=>counts[x.kind]++);summary.textContent=rows.length+' checks / records · '+counts.bad+' faults · '+counts.warning+' review · '+counts.unknown+' unavailable · '+shown.length+' shown';const key=JSON.stringify(shown);if(key===lastKey)return;lastKey=key;const scroll=list.scrollTop;const frag=document.createDocumentFragment();
 for(const item of shown){const el=document.createElement('button');el.type='button';el.className='atlasRow '+item.kind;const label=document.createElement('span');label.className='atlasName';label.textContent=item.name;const sourceName=document.createElement('small');sourceName.textContent=item.source;const detail=document.createElement('small');detail.textContent=item.detail;const left=document.createElement('span');left.append(label,sourceName,detail);const st=document.createElement('span');st.className='atlasState';st.textContent=item.state;el.append(left,st);el.addEventListener('click',()=>{hide();onFocus(item.district)});frag.append(el)}
 if(!shown.length){const el=document.createElement('p');el.textContent='No matching records.';frag.append(el)}list.replaceChildren(frag);list.scrollTop=scroll;
 }
 function show(){onOpen();panel.hidden=false;trigger.classList.add('active');lastKey='';render();search.focus()}
 function hide(){panel.hidden=true;trigger.classList.remove('active')}
 trigger.addEventListener('click',()=>panel.hidden?show():hide());close.addEventListener('click',hide);for(const el of [search,source,kind])el.addEventListener(el===search?'input':'change',render);window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)hide()});return{render,hide,isOpen:()=>!panel.hidden};
}
