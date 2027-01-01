(function(){
  const c=document.getElementById('starfield');if(!c||!c.getContext)return;
  const x=c.getContext('2d');let w=0,h=0,st=[],m=null,nm=Date.now()+5000,raf=0;
  function rz(){const d=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;c.width=w*d;c.height=h*d;x.setTransform(d,0,0,d,0,0);const pal=['248,250,252','153,246,228','196,181,253','186,230,253','254,240,138'];st=Array.from({length:68},()=>({x:Math.random()*w,y:Math.random()*h,r:.5+Math.random()*1.25,a:.18+Math.random()*.42,p:Math.random()*6.28,sp:.008+Math.random()*.016,vy:-(.035+Math.random()*.085),t:pal[Math.floor(Math.random()*pal.length)]}));}
  function stopRaf(){if(raf){cancelAnimationFrame(raf);raf=0;}}
  function dr(){raf=0;if(document.hidden)return;x.clearRect(0,0,w,h);const now=Date.now();for(const s of st){s.p+=s.sp;s.y+=s.vy;if(s.y<-4){s.y=h+4;s.x=Math.random()*w;}const al=Math.max(.08,s.a+Math.sin(s.p)*.22);x.beginPath();x.arc(s.x,s.y,s.r,0,6.283);x.fillStyle=`rgba(${s.t},${al.toFixed(3)})`;x.fill();}if(!m&&now>nm)m={x:w*(.35+Math.random()*.6),y:h*(.04+Math.random()*.28),vx:-3.2,vy:1.55,l:1};if(m){const g=x.createLinearGradient(m.x,m.y,m.x-m.vx*16,m.y-m.vy*16);g.addColorStop(0,`rgba(153,246,228,${(m.l*.6).toFixed(2)})`);g.addColorStop(1,'rgba(153,246,228,0)');x.strokeStyle=g;x.lineWidth=1.4;x.beginPath();x.moveTo(m.x,m.y);x.lineTo(m.x-m.vx*16,m.y-m.vy*16);x.stroke();m.x+=m.vx;m.y+=m.vy;m.l-=.022;if(m.l<=0){m=null;nm=now+8000+Math.random()*8000;}}raf=requestAnimationFrame(dr);}
  function startRaf(){stopRaf();if(!document.hidden)raf=requestAnimationFrame(dr);}
  rz();addEventListener('resize',rz);document.addEventListener('visibilitychange',()=>document.hidden?stopRaf():startRaf());startRaf();
})();
const safeSlice=(s,m)=>{const str=String(s==null?'':s);if(str.length<=m)return str;let end=m;const code=str.charCodeAt(end-1);if(code>=0xD800&&code<=0xDBFF)end--;return str.slice(0,end);};
const stripCtrl=(s,allowNl)=>String(s==null?'':s).replace(allowNl?/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g:/[\u0000-\u001F\u007F]/g,'');
const sanitizeTgUname=u=>{const c=String(u==null?'':u).trim().replace(/^@+/,'');return /^[a-zA-Z0-9_]{1,64}$/.test(c)?c:'';};
const tg=window.Telegram&&window.Telegram.WebApp;let tgName='灵魂旅人',tgUsername='';
if(tg){tg.ready();tg.expand();try{tg.setHeaderColor&&tg.setHeaderColor('#050b2e');tg.setBackgroundColor&&tg.setBackgroundColor('#050b2e');tg.disableVerticalSwipes&&tg.disableVerticalSwipes();const u=tg.initDataUnsafe&&tg.initDataUnsafe.user;if(u&&u.first_name){const rawN=stripCtrl(u.first_name+(u.last_name?' '+u.last_name:'')).trim();if(rawN)tgName=safeSlice(rawN,32)||'灵魂旅人';}if(u&&typeof u.username==='string')tgUsername=sanitizeTgUname(u.username);}catch(e){}}
const haptic=(t='light')=>{try{if(tg&&tg.HapticFeedback)t==='success'?tg.HapticFeedback.notificationOccurred('success'):tg.HapticFeedback.impactOccurred(t);}catch(e){}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=s=>{const n=Math.max(0,Math.round(s));return '0:'+(n<10?'0':'')+n;};
const gTag=g=>g==='女生'?'<span class="g-f">♀</span>':g==='男生'?'<span class="g-m">♂</span>':'';
const PLAY='<svg viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"/></svg>',PAUSE='<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>',STOP_SQ='<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
const WH=[8,15,22,12,25,18,10,23,16,20,11,24,19,13,21,15,9,18,14,10],MH=[6,12,16,9,15,11,17,10,14,8,13,7];
const MOODS=['深夜失眠中','咖啡续命中','戴耳机放空','找人开黑','随便聊聊','有点emo'];
const AVATARS=['🦊','🐱','🦉','🐳','🐰','🐼','🦋','🌙','🪐'];
const DEF_BG='linear-gradient(135deg,#2dd4bf,#6366f1)';
const safeAvatar=a=>AVATARS.includes(a)?a:'🦊';
const safeAvatarUrl=u=>{const s=typeof u==='string'?u.trim():'';return /^(https:\/\/|blob:|data:image\/(jpeg|png|webp);base64,)/i.test(s)?s:'';};
const avatarInner=(a,u)=>{const url=safeAvatarUrl(u);return (url?`<img class="av-img" src="${esc(url)}" alt="" loading="lazy" onerror="this.remove()" />`:'')+safeAvatar(a);};
const safeBg=b=>{const s=typeof b==='string'?b.trim():'';return /^linear-gradient\(\s*[0-9a-zA-Z#%,.\s-]+\)$/.test(s)&&!/url|expression|;/i.test(s)?s:DEF_BG;};
const GENDERS=['男生','女生'];
const CITIES_GEO=[['仰光',16.84,96.17],['曼德勒',21.96,96.09],['内比都',19.76,96.07],['东枝',20.79,97.04],['腊戌',22.94,97.75],['曼谷',13.76,100.50],['新加坡',1.35,103.82],['吉隆坡',3.14,101.69]];
const SOULS=[];
const KEY='soul_space_tg_v7';
const EMPTY_GREETS=()=>({received:[],sent:[],exchanged:[],dailyUsed:0,dailyLimit:10});
let state=(()=>{
  const defProfile={name:tgName,gender:'',targetGender:'',avatar:'🦊',avatarPath:'',avatarStatus:'none',avatarUrl:'',voiceStatus:'none',isVisible:true,city:'仰光',mood:'深夜失眠中',bio:'',tags:[]};
  const b={setupDone:false,ownerTgId:null,region:'仰光',blocked:[],profile:{...defProfile},heardBy:[],greets:EMPTY_GREETS()};
  try{
    const r=localStorage.getItem(KEY);
    if(r){
      const parsed=JSON.parse(r);
      if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed)){
        const p=Object.assign(b,parsed);
        delete p.moments;delete p.signals;
        p.setupDone=!!p.setupDone;
        p.region=(typeof p.region==='string'&&p.region.trim())?safeSlice(stripCtrl(p.region).trim(),32):'仰光';
        p.blocked=Array.isArray(p.blocked)?p.blocked.filter(x=>typeof x==='string'):[];
        p.heardBy=Array.isArray(p.heardBy)?p.heardBy.filter(x=>x&&typeof x==='object'):[];
        const rawProf=(parsed.profile&&typeof parsed.profile==='object'&&!Array.isArray(parsed.profile))?parsed.profile:{};
        p.profile=Object.assign({...defProfile},rawProf);
        p.profile.name=(typeof p.profile.name==='string'&&p.profile.name.trim())?safeSlice(stripCtrl(p.profile.name).trim(),32):tgName;
        p.profile.avatar=safeAvatar(p.profile.avatar);
        p.profile.city=(typeof p.profile.city==='string'&&p.profile.city.trim())?safeSlice(stripCtrl(p.profile.city).trim(),32):'仰光';
        p.profile.mood=(typeof p.profile.mood==='string'&&p.profile.mood.trim())?safeSlice(stripCtrl(p.profile.mood).trim(),32):'深夜失眠中';
        p.profile.bio=typeof p.profile.bio==='string'?safeSlice(stripCtrl(p.profile.bio,true),200):'';
        p.profile.tags=Array.isArray(p.profile.tags)?p.profile.tags.filter(x=>typeof x==='string').slice(0,4):[];
        p.profile.isVisible=p.profile.isVisible!==false;
        if(!p.greets||typeof p.greets!=='object'||Array.isArray(p.greets))p.greets=EMPTY_GREETS();
        else{p.greets.received=Array.isArray(p.greets.received)?p.greets.received:[];p.greets.sent=Array.isArray(p.greets.sent)?p.greets.sent:[];p.greets.exchanged=Array.isArray(p.greets.exchanged)?p.greets.exchanged:[];}
        return p;
      }
    }
    const o=localStorage.getItem('soul_space_tg_v6');
    if(o){const p=JSON.parse(o);if(p&&typeof p==='object'&&p.profile&&typeof p.profile==='object'){b.profile.name=p.profile.name||tgName;b.profile.avatar=safeAvatar(p.profile.avatar);b.profile.city=p.profile.city||'仰光';b.profile.bio=p.profile.bio||'';if(Array.isArray(p.profile.tags))b.profile.tags=p.profile.tags;b.region=b.profile.city;}}
  }catch(e){}
  if(tgName!=='灵魂旅人'&&b.profile.name==='灵魂旅人')b.profile.name=tgName;return b;
})();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}};
function getGreetStateForPeer(tgId){
  const tid=Number(tgId);
  if(!Number.isFinite(tid)||!state.greets)return {status:'none',item:null};
  const ex=(state.greets.exchanged||[]).find(g=>g&&g.peer&&Number(g.peer.tg_id)===tid);
  if(ex)return {status:'exchanged',item:ex};
  const rc=(state.greets.received||[]).find(g=>g&&g.peer&&Number(g.peer.tg_id)===tid&&g.status==='pending');
  if(rc)return {status:'received',item:rc};
  const sn=(state.greets.sent||[]).find(g=>g&&g.peer&&Number(g.peer.tg_id)===tid&&g.status==='pending');
  if(sn)return {status:'sent',item:sn};
  return {status:'none',item:null};
}
function openTelegramUser(username){
  const clean=sanitizeTgUname(username);
  if(!clean)return showToast('greet.peer_no_username');
  const url='https://t.me/'+encodeURIComponent(clean);
  haptic('light');
  try{if(tg&&typeof tg.openTelegramLink==='function'){tg.openTelegramLink(url);return;}}catch(e){}
  window.open(url,'_blank','noopener,noreferrer');
}
const matchCity=(c,r)=>{if(!c||!r)return false;const a=c.trim(),b=r.trim();return a===b||a.includes(b)||b.includes(a);};
function getBasePool(){
  if(!state.setupDone)return [];
  const tgG=state.profile.targetGender;
  return SOULS.filter(s=>{
    if(state.blocked.includes(s.id))return false;
    if(tgG&&s.gender!==tgG)return false;
    return true;
  });
}
function getPool(){
  const base=getBasePool();
  if(!base.length)return [];
  if(pFilter==='city'){
    const cityList=base.filter(s=>matchCity(s.city,state.region));
    return cityList.length?cityList:base;
  }
  return base;
}
let pFilter='all',activeSoul=null,isBlind=false,vTimer=null,vKey=null,rec=null,chunks=[],myUrl=null,myAudio=null,myDur=0,isRec=false,recStarting=false,recCancelled=false,recStream=null,recTs=0,recTick=null,audioCtx=null,analyser=null,matching=false,matchTimer=null,nextMatchTimer=null,modalLocked=false,ageModalOpen=false,obGen='',obTgt='',obMan=false,tT=null;
let _activeModalRerender=null,_lastToastSpec=null;
let _playBlobUrl=null,_playWebAudio=null,_playSeq=0,_playFallbackPending=false;
function pickRecMime(){
  if(!window.MediaRecorder||typeof MediaRecorder.isTypeSupported!=='function')return '';
  for(const m of ['audio/mp4;codecs=mp4a.40.2','audio/webm;codecs=opus','audio/mp4','audio/webm','audio/ogg;codecs=opus'])try{if(MediaRecorder.isTypeSupported(m))return m;}catch(e){}
  return '';
}
function normalizeAudioMime(mime,pathOrUrl){
  const base=String(mime||'').split(';')[0].trim().toLowerCase();
  if(base==='audio/mp4'||base==='audio/m4a'||base==='audio/x-m4a'||base==='audio/aac'||base==='audio/mp4a-latm'||base==='video/mp4')return 'audio/mp4';
  if(base==='audio/webm'||base==='video/webm')return 'audio/webm';
  if(base==='audio/ogg'||base==='application/ogg')return 'audio/ogg';
  if(base==='audio/mpeg'||base==='audio/mp3')return 'audio/mpeg';
  const ref=String(pathOrUrl||'').split('?')[0].toLowerCase();
  if(ref.endsWith('.m4a')||ref.endsWith('.mp4')||ref.endsWith('.aac'))return 'audio/mp4';
  if(ref.endsWith('.webm'))return 'audio/webm';
  if(ref.endsWith('.ogg'))return 'audio/ogg';
  if(ref.endsWith('.mp3'))return 'audio/mpeg';
  return '';
}
function mimeExt(mime){
  const s=normalizeAudioMime(mime)||String(mime||'').toLowerCase();
  return s.includes('mp4')||s.includes('aac')?'m4a':s.includes('webm')?'webm':s.includes('ogg')?'ogg':s.includes('mpeg')?'mp3':'bin';
}
function classifyAudioError(audioEl,err){
  if(err&&err.name==='NotAllowedError')return 'autoplay_blocked';
  if(err&&err.name==='NotSupportedError')return 'src_unsupported';
  if(err&&err.name==='AbortError')return 'aborted';
  const code=audioEl&&audioEl.error&&audioEl.error.code;
  if(code===1)return 'media_aborted';
  if(code===2)return 'media_network';
  if(code===3)return 'media_decode';
  if(code===4)return 'src_unsupported';
  return 'play_err';
}
function stopAll(){
  _playSeq++;
  _playFallbackPending=false;
  clearInterval(vTimer);vTimer=null;vKey=null;
  if(myAudio){myAudio.onerror=null;myAudio.onended=null;try{myAudio.pause();myAudio.currentTime=0;}catch(e){}myAudio=null;}
  if(_playWebAudio){
    try{_playWebAudio.src.onended=null;_playWebAudio.src.stop();}catch(e){}
    try{_playWebAudio.ctx.close();}catch(e){}
    _playWebAudio=null;
  }
  if(_playBlobUrl){try{URL.revokeObjectURL(_playBlobUrl);}catch(e){}_playBlobUrl=null;}
  document.querySelectorAll('.voice-player.playing,.mini-voice.playing').forEach(el=>{
    el.classList.remove('playing');el.querySelectorAll('.lit').forEach(b=>b.classList.remove('lit'));
    const b=el.querySelector('.play-btn,.mini-play');if(b)b.innerHTML=PLAY;
    const tEl=el.querySelector('.voice-time');if(tEl&&el.dataset.sec&&Number(el.dataset.sec)>0)tEl.textContent=fmt(el.dataset.sec);
  });
}
function createAudioEl(src){
  const a=new Audio();
  a.preload='auto';
  a.playsInline=true;
  try{a.setAttribute('playsinline','');}catch(e){}
  a.src=src;
  return a;
}
function playWithAudioEl(src,seq,onEnded){
  return new Promise((resolve,reject)=>{
    const a=createAudioEl(src);
    myAudio=a;
    let settled=false;
    const ok=()=>{if(settled)return;settled=true;resolve(a);};
    const fail=(err)=>{
      if(settled)return;settled=true;
      const code=classifyAudioError(a,err);
      if(myAudio===a){a.onerror=null;a.onended=null;try{a.pause();}catch(e){}myAudio=null;}
      reject(code);
    };
    a.onended=()=>{if(seq===_playSeq&&typeof onEnded==='function')onEnded();};
    a.onerror=()=>fail(null);
    try{a.load();}catch(e){}
    try{
      const p=a.play();
      if(p&&typeof p.then==='function')p.then(ok,fail);
      else ok();
    }catch(err){fail(err);}
  });
}
async function playWithWebAudio(buf,seq,onEnded){
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)throw 'webaudio_unsupported';
  const ctx=new AC();
  try{if(ctx.state==='suspended'&&ctx.resume)await ctx.resume();}catch(e){}
  let decoded;
  try{decoded=await ctx.decodeAudioData(buf.slice(0));}
  catch(e){try{ctx.close();}catch(_){}throw 'decode_err';}
  if(seq!==_playSeq){try{ctx.close();}catch(_){}return;}
  const src=ctx.createBufferSource();
  src.buffer=decoded;
  src.connect(ctx.destination);
  src.onended=()=>{if(seq===_playSeq&&typeof onEnded==='function')onEnded();};
  _playWebAudio={ctx,src,dur:decoded.duration||0,startAt:ctx.currentTime};
  src.start(0);
}
function playVoice(key,el,sec,cap,url,opts){
  const options=opts||{};
  const isAuto=!!options.isAutoplay;
  if(!isAuto)haptic();
  const same=vKey===key;stopAll();if(same)return false;
  if(!url){
    if(!isAuto)showToast('err.with_code',{msg:t('voice.play_failed'),code:options.emptyCode||'no_url'});
    return false;
  }
  const seq=++_playSeq;
  vKey=key;el.dataset.sec=sec;
  const b=el.querySelector('.play-btn,.mini-play'),tEl=el.querySelector('.voice-time'),bars=[...el.querySelectorAll('.w-bar,.mini-waves span')];
  let visualStarted=false;
  const startVisual=()=>{
    if(visualStarted||seq!==_playSeq)return;
    visualStarted=true;
    el.classList.add('playing');
    if(b)b.innerHTML=PAUSE;
    if(cap)cap.classList.add('show');
    if(typeof options.onStarted==='function'){
      try{options.onStarted();}catch(e){}
    }
    const fallbackMs=Math.max(1,sec||1)*1000,st=Date.now();
    vTimer=setInterval(()=>{
      if(seq!==_playSeq)return;
      let curSec=0,totSec=fallbackMs/1000,hasRealAudio=false;
      if(myAudio){
        hasRealAudio=true;
        curSec=myAudio.currentTime||0;
        if(isFinite(myAudio.duration)&&myAudio.duration>0)totSec=myAudio.duration;
      }else if(_playWebAudio){
        hasRealAudio=true;
        curSec=Math.max(0,_playWebAudio.ctx.currentTime-_playWebAudio.startAt);
        if(_playWebAudio.dur>0)totSec=_playWebAudio.dur;
      }else{
        curSec=(Date.now()-st)/1000;
      }
      const p=Math.min(1,totSec>0?curSec/totSec:0),lit=Math.ceil(p*bars.length);
      bars.forEach((x,i)=>x.classList.toggle('lit',i<lit));
      if(tEl)tEl.textContent=fmt(Math.max(0,Math.ceil(totSec-curSec)));
      if(!hasRealAudio&&!_playFallbackPending&&p>=1)stopAll();
    },110);
  };
  if(!isAuto)startVisual();
  const onEnded=()=>{if(seq===_playSeq)stopAll();};
  const reportFail=(code)=>{
    if(seq!==_playSeq)return;
    stopAll();
    if(isAuto)return;
    showToast('err.with_code',{msg:t('voice.play_failed'),code:code||'play_err'});
  };
  const startFallback=async (firstCode)=>{
    if(seq!==_playSeq)return;
    if(firstCode==='autoplay_blocked'||!/^https?:\/\//i.test(url)){
      reportFail(firstCode);
      return;
    }
    _playFallbackPending=true;
    try{
      let fetchUrl=url;
      let res=await fetch(fetchUrl,{mode:'cors',credentials:'omit'});
      if((res.status===400||res.status===401||res.status===403)&&typeof options.resign==='function'){
        const fresh=await options.resign();
        if(seq!==_playSeq)return;
        if(fresh){
          fetchUrl=fresh;
          res=await fetch(fetchUrl,{mode:'cors',credentials:'omit'});
        }
      }
      if(seq!==_playSeq)return;
      if(!res.ok){reportFail('http_'+res.status);return;}
      const buf=await res.arrayBuffer();
      if(seq!==_playSeq)return;
      if(!buf||buf.byteLength===0){reportFail('empty_audio');return;}
      const ct=res.headers&&typeof res.headers.get==='function'?res.headers.get('content-type'):'';
      const blobMime=normalizeAudioMime(ct,options.voicePath||fetchUrl)||'audio/mp4';
      const blobUrl=URL.createObjectURL(new Blob([buf],{type:blobMime}));
      _playBlobUrl=blobUrl;
      try{
        await playWithAudioEl(blobUrl,seq,onEnded);
        if(seq===_playSeq)startVisual();
      }catch(blobCode){
        if(seq!==_playSeq)return;
        if(blobCode==='autoplay_blocked'){reportFail(blobCode);return;}
        try{
          await playWithWebAudio(buf,seq,onEnded);
          if(seq===_playSeq)startVisual();
        }catch(waCode){
          reportFail(blobCode||waCode||firstCode);
        }
      }
    }catch(netErr){
      reportFail(firstCode==='media_network'?'media_network':'fetch_err');
    }finally{
      if(seq===_playSeq)_playFallbackPending=false;
    }
  };
  playWithAudioEl(url,seq,onEnded).then(()=>{if(seq===_playSeq)startVisual();},startFallback);
  return true;
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAll();});
function isAgeConfirmed(){try{return localStorage.getItem('ss_age_ok')==='1';}catch(e){return false;}}
function openAgeModal(){
  ageModalOpen=true;
  openModal(`<div class="handle"></div><div class="sheet-title" style="text-align:center;font-size:19px">${esc(t('age.title'))}</div><div class="age-box"><div class="age-line main">${esc(t('age.desc'))}</div></div><button class="btn-primary" onclick="confirmAge18()">${esc(t('age.confirm'))}</button>`,true,()=>openAgeModal());
}
function confirmAge18(){
  haptic('success');
  try{localStorage.setItem('ss_age_ok','1');}catch(e){}
  ageModalOpen=false;closeModal(true);
  if(!state.setupDone)openOnboardSheet();
  else if(typeof renderOrbit==='function')renderOrbit(true);
}
function openModal(h,lock=false,rerenderFn=null){
  stopAll();
  modalLocked=!!lock;
  _activeModalRerender=typeof rerenderFn==='function'?rerenderFn:null;
  document.getElementById('modalBody').innerHTML=h;
  document.getElementById('modalMask').classList.add('show');
  document.body.classList.add('modal-open');
}
window.ssRerenderActiveModal=function(){
  const mask=document.getElementById('modalMask');
  if(mask&&mask.classList.contains('show')&&typeof _activeModalRerender==='function'){
    _activeModalRerender();
  }
};
function closeModal(force=false){
  if(ageModalOpen&&!isAgeConfirmed())return;
  if(modalLocked&&!force)return;
  modalLocked=false;_activeModalRerender=null;activeSoul=null;isBlind=false;stopAll();
  if(typeof window._ssRevokeEditPreview==='function')window._ssRevokeEditPreview();
  document.getElementById('modalMask').classList.remove('show');
  document.body.classList.remove('modal-open');
  const pv=document.getElementById('view-planet');
  if(window._orbitPendingRender){
    window._orbitPendingRender=false;
    if(pv&&pv.classList.contains('active')&&typeof renderOrbit==='function')renderOrbit();
  }else if(pv&&pv.classList.contains('active')&&typeof window.ssSyncPlanetActiveSoul==='function'){
    window.ssSyncPlanetActiveSoul();
  }
}
let pendingBlock=null;
function renderBlockConfirmModal(){
  if(!pendingBlock)return;
  const dispName=te('name',pendingBlock.name);
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">${esc(t('block.confirm_title',{name:dispName}))}</div><div class="report-note">${esc(t('block.confirm_note'))}</div><div class="sheet-actions"><button class="btn-secondary" onclick="closeModal()">${esc(t('common.cancel'))}</button><button class="btn-primary" onclick="doBlockPending()">${esc(t('block.confirm_btn'))}</button></div>`,false,()=>renderBlockConfirmModal());
}
function confirmBlockUser(soulId,tgId,name){
  haptic();pendingBlock={soulId:soulId||'',tgId:tgId||null,name:name||'对方'};
  renderBlockConfirmModal();
}
function doBlockPending(){
  if(!pendingBlock)return;
  const {soulId,tgId}=pendingBlock;pendingBlock=null;haptic('success');
  closeModal();
  if(tgId&&typeof window.ssBlockUser==='function'){
    window.ssBlockUser(tgId);
    if(soulId&&!state.blocked.includes(soulId)){state.blocked.push(soulId);save();}
  }else{
    if(soulId&&!state.blocked.includes(soulId))state.blocked.push(soulId);
    if(state.greets&&tgId){
      const tid=Number(tgId);
      state.greets.received=(state.greets.received||[]).filter(g=>!(g&&g.peer&&Number(g.peer.tg_id)===tid));
      state.greets.sent=(state.greets.sent||[]).filter(g=>!(g&&g.peer&&Number(g.peer.tg_id)===tid));
      state.greets.exchanged=(state.greets.exchanged||[]).filter(g=>!(g&&g.peer&&Number(g.peer.tg_id)===tid));
    }
    save();renderOrbit();renderSignals();renderMe();
  }
  showToast('block.done_toast');
}
function resolveToastText(spec){
  if(!spec)return '';
  const m=spec.keyOrMsg;
  if(typeof window.ssI18n==='object'&&window.ssI18n.DICT&&window.ssI18n.DICT[m]){
    return t(m,spec.params);
  }
  return String(m==null?'':m);
}
function showToast(m,params){
  const e=document.getElementById('toast');
  _lastToastSpec={keyOrMsg:m,params:params||null};
  e.textContent=resolveToastText(_lastToastSpec);
  e.classList.add('show');
  clearTimeout(tT);
  tT=setTimeout(()=>e.classList.remove('show'),2400);
}
window.ssRerenderToast=function(){
  const e=document.getElementById('toast');
  if(e&&e.classList.contains('show')&&_lastToastSpec){
    e.textContent=resolveToastText(_lastToastSpec);
  }
};
function openOnboardSheet(){obGen=state.profile.gender||'';obTgt=state.profile.targetGender||'';obMan=false;renderOnboard();}
function renderOnboard(){
  openModal(`<div class="handle"></div><div class="sheet-title" style="text-align:center;font-size:19px">${esc(t('onboard.title'))}</div><div class="ob-sub">${esc(t('onboard.sub'))}</div><div class="field"><label>${esc(t('onboard.step1'))}</label><div class="ob-grid"><button class="ob-card ${obGen==='男生'?'on-m':''}" onclick="pickObGen('男生')"><span class="ob-ico" style="color:#60a5fa">♂</span><span class="ob-txt">${esc(te('gender','男生'))}</span></button><button class="ob-card ${obGen==='女生'?'on-f':''}" onclick="pickObGen('女生')"><span class="ob-ico" style="color:#f472b6">♀</span><span class="ob-txt">${esc(te('gender','女生'))}</span></button></div></div><div class="field" style="margin-bottom:20px"><label>${esc(t('onboard.step2'))}</label><div class="ob-grid"><button class="ob-card ${obTgt==='女生'?'on-f':''}" onclick="pickObTgt('女生')"><span class="ob-ico" style="color:#f472b6">♀</span><span class="ob-txt">${esc(te('target_only','女生'))}</span></button><button class="ob-card ${obTgt==='男生'?'on-m':''}" onclick="pickObTgt('男生')"><span class="ob-ico" style="color:#60a5fa">♂</span><span class="ob-txt">${esc(te('target_only','男生'))}</span></button></div></div><button class="btn-primary" onclick="confirmOnboard()">${esc(t('onboard.confirm'))}</button>`,true,()=>renderOnboard());
}
function pickObGen(g){haptic();obGen=g;if(!obMan)obTgt=g==='男生'?'女生':'男生';renderOnboard();}
function pickObTgt(tVal){haptic();obTgt=tVal;obMan=true;renderOnboard();}
function confirmOnboard(){
  if(!obGen||!obTgt)return showToast('onboard.pick_both');
  haptic('success');state.profile.gender=obGen;state.profile.targetGender=obTgt;state.setupDone=true;
  save();closeModal(true);renderRegion();renderOrbit();renderSignals();renderMe();
  showToast('onboard.saved_toast',{gender:te('gender',obGen),target:te('target_only',obTgt)});
}
const APP1_OK=1;
