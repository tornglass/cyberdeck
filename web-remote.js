'use strict';
(function(){
 const fallback=()=>{if(location.pathname!=='/status')location.replace('/status')};
 const test=document.createElement('canvas');
 let gl=null;try{gl=test.getContext('webgl2')}catch{}
 if(!gl){fallback();return}
 try{gl.getExtension('WEBGL_lose_context')?.loseContext()}catch{}
 const compact=matchMedia('(max-width: 850px), (pointer: coarse)').matches;
 if(compact)window.addEventListener('DOMContentLoaded',()=>{const fx=document.getElementById('fx');if(fx?.textContent==='AUTO FX')fx.click()},{once:true});
 const canvas=document.getElementById('view');
 if(canvas)canvas.addEventListener('webglcontextlost',fallback,{once:true});
 window.addEventListener('error',e=>{if(e.target?.tagName==='SCRIPT'&&e.target.src?.endsWith('/immersive.js'))fallback()},true);
 window.addEventListener('DOMContentLoaded',()=>{setTimeout(()=>{if(!window.__tornglass)fallback()},12000)},{once:true});
})();