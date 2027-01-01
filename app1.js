(function(){
  const c=document.getElementById('starfield');if(!c||!c.getContext)return;
  const x=c.getContext('2d');let w=0,h=0,st=[],m=null,nm=Date.now()+5000,raf;
  function rz(){const d=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;c.width=w*d;c.height=h*d;x.setTransform(d,0,0,d,0,0);st=Array.from({length:56},()=>({x:Math.random()*w,y:Math.random()*h,r:.45+Math.random()*1.1,a:.14+Math.random()*.36,p:Math.random()*6.28,sp:.006+Math.random()*.014,vy:-(.04+Math.random()*.09),t:Math.random()>.78?'186,230,253':'248,250,252'}));}
  function dr(){x.clearRect(0,0,w,h);const now=Date.now();for(const s of st){s.p+=s.sp;s.y+=s.vy;if(s.y<-4){s.y=h+4;s.x=Math.random()*w;}x.beginPath();x.arc(s.x,s.y,s.r,0,6.283);x.fillStyle=`rgba(${s.t},${Math.max(.06,s.a+Math.sin(s.p)*.18).toFixed(3)})`;x.fill();}if(!m&&now>nm)m={x:w*(.35+Math.random()*.6),y:h*(.04+Math.random()*.28),vx:-3.2,vy:1.55,l:1};if(m){const g=x.createLinearGradient(m.x,m.y,m.x-m.vx*14,m.y-m.vy*14);g.addColorStop(0,`rgba(224,242,254,${(m.l*.45).toFixed(2)})`);g.addColorStop(1,'rgba(224,242,254,0)');x.strokeStyle=g;x.lineWidth=1.1;x.beginPath();x.moveTo(m.x,m.y);x.lineTo(m.x-m.vx*14,m.y-m.vy*14);x.stroke();m.x+=m.vx;m.y+=m.vy;m.l-=.022;if(m.l<=0){m=null;nm=now+9000+Math.random()*8000;}}raf=requestAnimationFrame(dr);}
  rz();addEventListener('resize',rz);document.addEventListener('visibilitychange',()=>document.hidden?cancelAnimationFrame(raf):dr());dr();
})();
const tg=window.Telegram&&window.Telegram.WebApp;let tgName='灵魂旅人',tgUsername='';
if(tg){tg.ready();tg.expand();try{tg.setHeaderColor&&tg.setHeaderColor('#060810');tg.setBackgroundColor&&tg.setBackgroundColor('#060810');tg.disableVerticalSwipes&&tg.disableVerticalSwipes();const u=tg.initDataUnsafe&&tg.initDataUnsafe.user;if(u&&u.first_name)tgName=u.first_name+(u.last_name?' '+u.last_name:'');if(u&&typeof u.username==='string')tgUsername=u.username.trim().replace(/^@+/,'');}catch(e){}}
const haptic=(t='light')=>{try{if(tg&&tg.HapticFeedback)t==='success'?tg.HapticFeedback.notificationOccurred('success'):tg.HapticFeedback.impactOccurred(t);}catch(e){}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=s=>{const n=Math.max(0,Math.round(s));return '0:'+(n<10?'0':'')+n;};
const gTag=g=>g==='女生'?'<span class="g-f">♀</span>':g==='男生'?'<span class="g-m">♂</span>':'';
const PLAY='<svg viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"/></svg>',PAUSE='<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>',STOP_SQ='<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
const WH=[8,15,22,12,25,18,10,23,16,20,11,24,19,13,21,15,9,18,14,10],MH=[6,12,16,9,15,11,17,10,14,8,13,7];
const MOODS=['深夜失眠中','咖啡续命中','戴耳机放空','找人开黑','随便聊聊','有点emo'];
const ALL_TAGS=['深夜聊天','咖啡控','打游戏','做饭美食','听歌放空','看小说','高冷慢热','不搞套路','同城探店'];
const AVATARS=['🦊','🐱','🦉','🐳','🐰','🐼','🦋','🌙','🪐'];
const DEF_BG='linear-gradient(135deg,#134e4a,#1e1b4b)';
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
  const b={setupDone:false,region:'仰光',blocked:[],profile:{name:tgName,gender:'',targetGender:'',avatar:'🦊',avatarPath:'',avatarStatus:'none',avatarUrl:'',city:'仰光',mood:'深夜失眠中',bio:'喜欢喝咖啡、打游戏，随缘找个同频的人聊聊天。',tags:['深夜聊天','咖啡控','打游戏','不搞套路']},heardBy:[],greets:EMPTY_GREETS()};
  try{const r=localStorage.getItem(KEY);if(r){const p=Object.assign(b,JSON.parse(r));delete p.moments;delete p.signals;if(!p.greets||typeof p.greets!=='object')p.greets=EMPTY_GREETS();else{p.greets.received=Array.isArray(p.greets.received)?p.greets.received:[];p.greets.sent=Array.isArray(p.greets.sent)?p.greets.sent:[];p.greets.exchanged=Array.isArray(p.greets.exchanged)?p.greets.exchanged:[];}return p;}const o=localStorage.getItem('soul_space_tg_v6');if(o){const p=JSON.parse(o);if(p.profile){b.profile.name=p.profile.name||tgName;b.profile.avatar=p.profile.avatar||'🦊';b.profile.city=p.profile.city||'仰光';b.profile.bio=p.profile.bio||b.profile.bio;if(p.profile.tags)b.profile.tags=p.profile.tags;b.region=b.profile.city;}}}catch(e){}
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
  const clean=String(username||'').trim().replace(/^@+/,'');
  if(!clean)return showToast('对方暂未设置 Telegram 用户名');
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
  if(pFilter==='all')return base;
  return base.filter(s=>s.cats.includes(pFilter));
}
let pFilter='all',activeSoul=null,isBlind=false,vTimer=null,vKey=null,rec=null,chunks=[],myUrl=null,myAudio=null,myDur=0,isRec=false,recTs=0,recTick=null,audioCtx=null,analyser=null,matching=false,modalLocked=false,ageModalOpen=false,obGen='',obTgt='',obMan=false,tT=null;
function pickRecMime(){
  if(!window.MediaRecorder||typeof MediaRecorder.isTypeSupported!=='function')return '';
  for(const m of ['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'])try{if(MediaRecorder.isTypeSupported(m))return m;}catch(e){}
  return '';
}
function mimeExt(mime){
  const s=String(mime||'').toLowerCase();
  return s.includes('mp4')||s.includes('aac')?'m4a':s.includes('webm')?'webm':s.includes('ogg')?'ogg':'bin';
}
function stopAll(){
  clearInterval(vTimer);vTimer=null;vKey=null;
  if(myAudio){myAudio.onerror=null;myAudio.pause();try{myAudio.currentTime=0;}catch(e){}myAudio=null;}
  document.querySelectorAll('.voice-player.playing,.mini-voice.playing').forEach(el=>{
    el.classList.remove('playing');el.querySelectorAll('.lit').forEach(b=>b.classList.remove('lit'));
    const b=el.querySelector('.play-btn,.mini-play');if(b)b.innerHTML=PLAY;
    const t=el.querySelector('.voice-time');if(t&&el.dataset.sec)t.textContent=fmt(el.dataset.sec);
  });
}
function playVoice(key,el,sec,cap,url){
  haptic();const same=vKey===key;stopAll();if(same)return;
  vKey=key;el.dataset.sec=sec;el.classList.add('playing');
  const b=el.querySelector('.play-btn,.mini-play'),t=el.querySelector('.voice-time'),bars=[...el.querySelectorAll('.w-bar,.mini-waves span')];
  if(b)b.innerHTML=PAUSE;if(cap)cap.classList.add('show');
  if(url){
    const a=new Audio(url);myAudio=a;
    const fail=()=>{if(myAudio!==a)return;stopAll();showToast('这段声音暂时播放不了');};
    a.onerror=fail;const p=a.play();if(p&&p.catch)p.catch(fail);
  }
  const ms=Math.max(1,sec)*1000,st=Date.now();
  vTimer=setInterval(()=>{const e=Date.now()-st,p=Math.min(1,e/ms),lit=Math.ceil(p*bars.length);bars.forEach((x,i)=>x.classList.toggle('lit',i<lit));if(t)t.textContent=fmt(Math.ceil((ms-e)/1000));if(p>=1)stopAll();},110);
}
function isAgeConfirmed(){try{return localStorage.getItem('ss_age_ok')==='1';}catch(e){return false;}}
function openAgeModal(){
  ageModalOpen=true;
  // 缅语提示待 AB 校对
  openModal(`<div class="handle"></div><div class="sheet-title" style="text-align:center;font-size:19px">18+ 年龄确认</div><div class="age-box"><div class="age-line main">本应用仅限 18 岁以上使用</div><div class="age-line">This app is for users aged 18+ only.</div><div class="age-line">ဤအက်ပ်ကို အသက် ၁၈ နှစ်နှင့်အထက်သာ အသုံးပြုနိုင်ပါသည်</div></div><button class="btn-primary" onclick="confirmAge18()">我已满 18 岁</button>`,true);
}
function confirmAge18(){
  haptic('success');
  try{localStorage.setItem('ss_age_ok','1');}catch(e){}
  ageModalOpen=false;closeModal(true);
  if(!state.setupDone)openOnboardSheet();
}
function openModal(h,lock=false){modalLocked=!!lock;document.getElementById('modalBody').innerHTML=h;document.getElementById('modalMask').classList.add('show');document.body.classList.add('modal-open');}
function closeModal(force=false){if(ageModalOpen&&!isAgeConfirmed())return;if(modalLocked&&!force)return;modalLocked=false;stopAll();document.getElementById('modalMask').classList.remove('show');document.body.classList.remove('modal-open');if(window._orbitPendingRender){window._orbitPendingRender=false;const pv=document.getElementById('view-planet');if(pv&&pv.classList.contains('active')&&typeof renderOrbit==='function')renderOrbit();}}
let pendingBlock=null;
function confirmBlockUser(soulId,tgId,name){
  haptic();pendingBlock={soulId:soulId||'',tgId:tgId||null,name:name||'对方'};
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">确认拉黑 ${esc(pendingBlock.name)}？</div><div class="report-note">拉黑后将不再向你推荐对方，互动记录也会移除，对方不会知道。</div><div class="sheet-actions"><button class="btn-secondary" onclick="closeModal()">取消</button><button class="btn-primary" onclick="doBlockPending()">确认拉黑</button></div>`);
}
function doBlockPending(){
  if(!pendingBlock)return;
  const {soulId,tgId}=pendingBlock;pendingBlock=null;haptic('success');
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
  closeModal();showToast('已拉黑，对方不会知道');
}
function showToast(m){const e=document.getElementById('toast');const txt=(typeof window.ssT==='function')?window.ssT(m):m;e.textContent=txt;e.classList.add('show');clearTimeout(tT);tT=setTimeout(()=>e.classList.remove('show'),2400);}
function openOnboardSheet(){obGen=state.profile.gender||'';obTgt=state.profile.targetGender||'';obMan=false;renderOnboard();}
function renderOnboard(){
  openModal(`<div class="handle"></div><div class="sheet-title" style="text-align:center;font-size:19px">进入前先设置匹配偏好</div><div class="ob-sub">选好你的性别与想认识的对象，进入后将严格只为你推荐符合条件的人</div><div class="field"><label>1. 我是</label><div class="ob-grid"><button class="ob-card ${obGen==='男生'?'on-m':''}" onclick="pickObGen('男生')"><span class="ob-ico" style="color:#60a5fa">♂</span><span class="ob-txt">男生</span></button><button class="ob-card ${obGen==='女生'?'on-f':''}" onclick="pickObGen('女生')"><span class="ob-ico" style="color:#f472b6">♀</span><span class="ob-txt">女生</span></button></div></div><div class="field" style="margin-bottom:20px"><label>2. 我想匹配</label><div class="ob-grid"><button class="ob-card ${obTgt==='女生'?'on-f':''}" onclick="pickObTgt('女生')"><span class="ob-ico" style="color:#f472b6">♀</span><span class="ob-txt">只看女生</span></button><button class="ob-card ${obTgt==='男生'?'on-m':''}" onclick="pickObTgt('男生')"><span class="ob-ico" style="color:#60a5fa">♂</span><span class="ob-txt">只看男生</span></button></div></div><button class="btn-primary" onclick="confirmOnboard()">确认并进入 SoulSpace</button>`,true);
}
function pickObGen(g){haptic();obGen=g;if(!obMan)obTgt=g==='男生'?'女生':'男生';renderOnboard();}
function pickObTgt(t){haptic();obTgt=t;obMan=true;renderOnboard();}
function confirmOnboard(){
  if(!obGen||!obTgt)return showToast('请先选择你的性别和想匹配的对象');
  haptic('success');state.profile.gender=obGen;state.profile.targetGender=obTgt;state.setupDone=true;
  save();closeModal(true);renderRegion();renderOrbit();renderSignals();renderMe();
  showToast(`已设置：${obGen} · 只匹配${obTgt}`);
}
const APP1_OK=1;
