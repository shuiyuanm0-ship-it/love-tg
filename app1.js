(function(){
  const c=document.getElementById('starfield');if(!c||!c.getContext)return;
  const x=c.getContext('2d');let w=0,h=0,st=[],m=null,nm=Date.now()+5000,raf;
  function rz(){const d=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;c.width=w*d;c.height=h*d;x.setTransform(d,0,0,d,0,0);st=Array.from({length:56},()=>({x:Math.random()*w,y:Math.random()*h,r:.45+Math.random()*1.1,a:.14+Math.random()*.36,p:Math.random()*6.28,sp:.006+Math.random()*.014,vy:-(.04+Math.random()*.09),t:Math.random()>.78?'186,230,253':'248,250,252'}));}
  function dr(){x.clearRect(0,0,w,h);const now=Date.now();for(const s of st){s.p+=s.sp;s.y+=s.vy;if(s.y<-4){s.y=h+4;s.x=Math.random()*w;}x.beginPath();x.arc(s.x,s.y,s.r,0,6.283);x.fillStyle=`rgba(${s.t},${Math.max(.06,s.a+Math.sin(s.p)*.18).toFixed(3)})`;x.fill();}if(!m&&now>nm)m={x:w*(.35+Math.random()*.6),y:h*(.04+Math.random()*.28),vx:-3.2,vy:1.55,l:1};if(m){const g=x.createLinearGradient(m.x,m.y,m.x-m.vx*14,m.y-m.vy*14);g.addColorStop(0,`rgba(224,242,254,${(m.l*.45).toFixed(2)})`);g.addColorStop(1,'rgba(224,242,254,0)');x.strokeStyle=g;x.lineWidth=1.1;x.beginPath();x.moveTo(m.x,m.y);x.lineTo(m.x-m.vx*14,m.y-m.vy*14);x.stroke();m.x+=m.vx;m.y+=m.vy;m.l-=.022;if(m.l<=0){m=null;nm=now+9000+Math.random()*8000;}}raf=requestAnimationFrame(dr);}
  rz();addEventListener('resize',rz);document.addEventListener('visibilitychange',()=>document.hidden?cancelAnimationFrame(raf):dr());dr();
})();
const tg=window.Telegram&&window.Telegram.WebApp;let tgName='灵魂旅人';
if(tg){tg.ready();tg.expand();try{tg.setHeaderColor&&tg.setHeaderColor('#060810');tg.setBackgroundColor&&tg.setBackgroundColor('#060810');tg.disableVerticalSwipes&&tg.disableVerticalSwipes();const u=tg.initDataUnsafe&&tg.initDataUnsafe.user;if(u&&u.first_name)tgName=u.first_name+(u.last_name?' '+u.last_name:'');}catch(e){}}
const haptic=(t='light')=>{try{if(tg&&tg.HapticFeedback)t==='success'?tg.HapticFeedback.notificationOccurred('success'):tg.HapticFeedback.impactOccurred(t);}catch(e){}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=s=>{const n=Math.max(0,Math.round(s));return '0:'+(n<10?'0':'')+n;};
const gTag=g=>g==='女生'?'<span class="g-f">♀</span>':g==='男生'?'<span class="g-m">♂</span>':'';
const PLAY='<svg viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"/></svg>',PAUSE='<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>',STOP_SQ='<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
const WH=[8,15,22,12,25,18,10,23,16,20,11,24,19,13,21,15,9,18,14,10],MH=[6,12,16,9,15,11,17,10,14,8,13,7];
const MOODS=['深夜失眠中','咖啡续命中','戴耳机放空','找人开黑','随便聊聊','有点emo'];
const ALL_TAGS=['深夜聊天','咖啡控','打游戏','做饭美食','听歌放空','看小说','高冷慢热','不搞套路','同城探店'];
const AVATARS=['🦊','🐱','🦉','🐳','🐰','🐼','🦋','🌙','🪐'];
const GENDERS=['男生','女生'];
const CITIES_GEO=[['仰光',16.84,96.17],['曼德勒',21.96,96.09],['内比都',19.76,96.07],['东枝',20.79,97.04],['腊戌',22.94,97.75],['曼谷',13.76,100.50],['新加坡',1.35,103.82],['吉隆坡',3.14,101.69]];
const SOULS=[
  {id:'s1',name:'晚风',gender:'女生',avatar:'🦉',bg:'linear-gradient(135deg,#312e81,#1e3a8a)',planet:'深夜电台',city:'仰光',cats:['night'],match:96,sec:7,voiceText:'“刚泡完茶在听歌，如果还没睡，聊聊今天最无聊的事吧。”',quote:'不用刻意找话题，发一句废话也能接得住。',tags:['深夜聊天','听歌放空','咖啡控','高冷慢热'],ice:['刚听完你的声音，今晚怎么还没睡？','你平时听什么歌单？','今天最无聊的事：盯着屏幕发呆十分钟。']},
  {id:'s2',name:'Aki',gender:'女生',avatar:'🐱',bg:'linear-gradient(135deg,#831843,#7c2d12)',planet:'同城搭子',city:'仰光',cats:['game'],match:93,sec:5,voiceText:'“下班只想打两把游戏或者吃顿辣的，拒绝说教。”',quote:'找个一起打游戏不压力队友的普通朋友。',tags:['打游戏','做饭美食','不搞套路','同城探店'],ice:['同款打游戏+爱吃辣，平时玩什么？','声音很舒服，今晚吃了啥好吃的？','不搞套路纯聊天，交个同城搭子吗？']},
  {id:'s3',name:'浅夏',gender:'女生',avatar:'🐰',bg:'linear-gradient(135deg,#581c87,#831843)',planet:'夜猫树洞',city:'曼德勒',cats:['night','game'],match:91,sec:6,voiceText:'“工作太累了，急需一个能吐槽日常的树洞。”',quote:'下班回家吃上一顿自己做的热乎晚饭。',tags:['做饭美食','打游戏','深夜聊天','不搞套路'],ice:['打工人的日常太懂了，今天遇到什么事了？','自己做饭最拿手的是哪道菜？','树洞已就位，欢迎随时来吐槽。']},
  {id:'s4',name:'雾岛',gender:'男生',avatar:'🐳',bg:'linear-gradient(135deg,#115e59,#0c4a6e)',planet:'慢热树洞',city:'仰光',cats:['night'],match:95,sec:9,voiceText:'“现实里话很少，遇到同频的人其实挺话痨的。”',quote:'喝杯冰咖啡，窝在房间看小说听雨声。',tags:['高冷慢热','看小说','咖啡控','深夜聊天'],ice:['声音很好听，最近在看什么小说？','冰咖啡加听雨声，顶级享受。','慢热星人向你发来一条试探信号。']},
  {id:'s5',name:'K',gender:'男生',avatar:'🦊',bg:'linear-gradient(135deg,#1e3a8a,#0f766e)',planet:'开黑搭子',city:'仰光',cats:['game'],match:92,sec:6,voiceText:'“晚上有空一起打两把或者随便聊聊，不搞套路。”',quote:'赢不赢无所谓，气氛轻松最重要。',tags:['打游戏','咖啡控','不搞套路','同城探店'],ice:['刚听完你的声音，平时玩什么游戏？','仰光同城搭子报到，晚上一般几点上线？','不搞套路纯聊天，交个朋友吗？']},
  {id:'s6',name:'陆川',gender:'男生',avatar:'🐼',bg:'linear-gradient(135deg,#334155,#1e293b)',planet:'深夜电台',city:'曼德勒',cats:['night','game'],match:89,sec:7,voiceText:'“睡不着的时候总想找个陌生人讲讲今天发生的小事。”',quote:'安静听你说完，或者陪你发会呆。',tags:['深夜聊天','听歌放空','做饭美食'],ice:['睡不着星人报道，今天发生了什么小事？','你的声音很稳，平时喜欢听什么歌？','曼德勒今晚天气怎么样？']}
];
const INIT_M=[
  {id:'m1',soulId:'s1',name:'晚风',gender:'女生',avatar:'🦉',bg:'linear-gradient(135deg,#312e81,#1e3a8a)',planet:'仰光 · 深夜电台',time:'8分钟前',category:'mood',content:'白天忙完一天明明很困，一到凌晨两点反而精神了。有没有同样还没睡的，随便聊两句？',voiceSec:7,tags:['深夜聊天','听歌放空'],likes:12,liked:false},
  {id:'m2',soulId:'s2',name:'Aki',gender:'女生',avatar:'🐱',bg:'linear-gradient(135deg,#831843,#7c2d12)',planet:'仰光 · 同城搭子',time:'32分钟前',category:'life',content:'仰光这边晚上有什么推荐的好吃的？或者有没有同城喜欢自己做饭的交流下菜单。',voiceSec:0,tags:['做饭美食','同城探店'],likes:19,liked:false},
  {id:'m3',soulId:'s4',name:'雾岛',gender:'男生',avatar:'🐳',bg:'linear-gradient(135deg,#115e59,#0c4a6e)',planet:'仰光 · 慢热树洞',time:'1小时前',category:'mood',content:'其实找人聊天不是为了非要发展成什么关系，只是有时候想把今天的小事讲给陌生人听。',voiceSec:9,tags:['高冷慢热','不搞套路'],likes:34,liked:false}
];
const KEY='soul_space_tg_v7';
let state=(()=>{
  const b={setupDone:false,region:'仰光',blocked:[],profile:{name:tgName,gender:'',targetGender:'',avatar:'🦊',city:'仰光',mood:'深夜失眠中',bio:'喜欢喝咖啡、打游戏，随缘找个同频的人聊聊天。',tags:['深夜聊天','咖啡控','打游戏','不搞套路']},heardBy:[],moments:INIT_M,signals:[]};
  try{const r=localStorage.getItem(KEY);if(r)return Object.assign(b,JSON.parse(r));const o=localStorage.getItem('soul_space_tg_v6');if(o){const p=JSON.parse(o);if(p.profile){b.profile.name=p.profile.name||tgName;b.profile.avatar=p.profile.avatar||'🦊';b.profile.city=p.profile.city||'仰光';b.profile.bio=p.profile.bio||b.profile.bio;if(p.profile.tags)b.profile.tags=p.profile.tags;b.region=b.profile.city;}}}catch(e){}
  if(tgName!=='灵魂旅人'&&b.profile.name==='灵魂旅人')b.profile.name=tgName;return b;
})();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}};
const matchCity=(c,r)=>{if(!c||!r)return false;const a=c.trim(),b=r.trim();return a===b||a.includes(b)||b.includes(a);};
function getPool(){
  if(!state.setupDone)return [];
  const tgG=state.profile.targetGender;
  return SOULS.filter(s=>{
    if(state.blocked.includes(s.id))return false;
    if(tgG&&s.gender!==tgG)return false;
    if(pFilter==='city')return matchCity(s.city,state.region);
    if(pFilter==='all')return true;
    return s.cats.includes(pFilter);
  });
}
let pFilter='all',mFilter='all',activeSoul=null,isBlind=false,vTimer=null,vKey=null,rec=null,chunks=[],myUrl=null,myAudio=null,myDur=0,isRec=false,recTs=0,recTick=null,audioCtx=null,analyser=null,matching=false,modalLocked=false,obGen='',obTgt='',obMan=false,tT=null;
function stopAll(){
  clearInterval(vTimer);vTimer=null;vKey=null;if(myAudio){myAudio.pause();myAudio.currentTime=0;}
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
  if(url){myAudio=new Audio(url);myAudio.play().catch(()=>{});}
  const ms=Math.max(1,sec)*1000,st=Date.now();
  vTimer=setInterval(()=>{const e=Date.now()-st,p=Math.min(1,e/ms),lit=Math.ceil(p*bars.length);bars.forEach((x,i)=>x.classList.toggle('lit',i<lit));if(t)t.textContent=fmt(Math.ceil((ms-e)/1000));if(p>=1)stopAll();},110);
}
function openModal(h,lock=false){modalLocked=!!lock;document.getElementById('modalBody').innerHTML=h;document.getElementById('modalMask').classList.add('show');}
function closeModal(force=false){if(modalLocked&&!force)return;modalLocked=false;stopAll();document.getElementById('modalMask').classList.remove('show');}
function showToast(m){const e=document.getElementById('toast');e.textContent=m;e.classList.add('show');clearTimeout(tT);tT=setTimeout(()=>e.classList.remove('show'),2200);}
function openOnboardSheet(){obGen=state.profile.gender||'';obTgt=state.profile.targetGender||'';obMan=false;renderOnboard();}
function renderOnboard(){
  openModal(`<div class="handle"></div><div class="sheet-title" style="text-align:center;font-size:19px">进入前先设置匹配偏好</div><div class="ob-sub">选好你的性别与想认识的对象，进入后将严格只为你推荐符合条件的人</div><div class="field"><label>1. 我是</label><div class="ob-grid"><button class="ob-card ${obGen==='男生'?'on-m':''}" onclick="pickObGen('男生')"><span class="ob-ico" style="color:#60a5fa">♂</span><span class="ob-txt">男生</span></button><button class="ob-card ${obGen==='女生'?'on-f':''}" onclick="pickObGen('女生')"><span class="ob-ico" style="color:#f472b6">♀</span><span class="ob-txt">女生</span></button></div></div><div class="field" style="margin-bottom:20px"><label>2. 我想匹配</label><div class="ob-grid"><button class="ob-card ${obTgt==='女生'?'on-f':''}" onclick="pickObTgt('女生')"><span class="ob-ico" style="color:#f472b6">♀</span><span class="ob-txt">只看女生</span></button><button class="ob-card ${obTgt==='男生'?'on-m':''}" onclick="pickObTgt('男生')"><span class="ob-ico" style="color:#60a5fa">♂</span><span class="ob-txt">只看男生</span></button></div></div><button class="btn-primary" onclick="confirmOnboard()">确认并进入 SoulSpace</button>`,true);
}
function pickObGen(g){haptic();obGen=g;if(!obMan)obTgt=g==='男生'?'女生':'男生';renderOnboard();}
function pickObTgt(t){haptic();obTgt=t;obMan=true;renderOnboard();}
function confirmOnboard(){
  if(!obGen||!obTgt)return showToast('请先选择你的性别和想匹配的对象');
  haptic('success');state.profile.gender=obGen;state.profile.targetGender=obTgt;state.setupDone=true;
  if(!state.signals.length){const s=SOULS.find(x=>x.gender===obTgt);if(s)state.signals.push({id:'sig0',soulId:s.id,name:s.name,avatar:s.avatar,bg:s.bg,planet:s.city+' · '+s.planet,time:'刚刚',unread:true,messages:[{from:'in',text:'刚听完你的声音，感觉频率挺接近的，还没睡吗？'}]});}
  save();closeModal(true);renderRegion();renderOrbit();renderMoments();renderSignals();renderMe();
  showToast(`已设置：${obGen} · 只匹配${obTgt}`);
}
const APP1_OK=1;
