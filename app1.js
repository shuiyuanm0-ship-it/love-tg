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
const PLAY='<svg viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"/></svg>',PAUSE='<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>',STOP_SQ='<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
const WH=[8,15,22,12,25,18,10,23,16,20,11,24,19,13,21,15,9,18,14,10],MH=[6,12,16,9,15,11,17,10,14,8,13,7];
const MOODS=['深夜失眠中','咖啡续命中','戴耳机放空','找人开黑','随便聊聊','有点emo'];
const ALL_TAGS=['深夜聊天','咖啡控','打游戏','做饭美食','听歌放空','看小说','高冷慢热','不搞套路','同城探店'];
const AVATARS=['🦊','🐱','🦉','🐳','🐰','🐼','🦋','🌙','🪐'];
const SOULS=[
  {id:'s1',name:'晚风',avatar:'🦉',bg:'linear-gradient(135deg,#312e81,#1e3a8a)',planet:'深夜电台',city:'仰光',cats:['yangon','night'],match:96,sec:7,voiceText:'“刚泡完茶在听歌，如果还没睡，聊聊今天最无聊的事吧。”',quote:'不用刻意找话题，发一句废话也能接得住。',tags:['深夜聊天','听歌放空','咖啡控','高冷慢热'],ice:['刚听完你的声音，今晚怎么还没睡？','你平时听什么歌单？','今天最无聊的事：盯着屏幕发呆十分钟。']},
  {id:'s2',name:'Aki',avatar:'🐱',bg:'linear-gradient(135deg,#831843,#7c2d12)',planet:'同城搭子',city:'仰光',cats:['yangon','game'],match:93,sec:5,voiceText:'“下班只想打两把游戏或者吃顿辣的，拒绝说教。”',quote:'找个一起打游戏不压力队友的普通朋友。',tags:['打游戏','做饭美食','不搞套路','同城探店'],ice:['同款打游戏+爱吃辣，平时玩什么？','声音很舒服，今晚吃了啥好吃的？','不搞套路纯聊天，交个同城搭子吗？']},
  {id:'s3',name:'雾岛',avatar:'🐳',bg:'linear-gradient(135deg,#115e59,#0c4a6e)',planet:'慢热树洞',city:'未知星系',cats:['night'],match:91,sec:9,voiceText:'“现实里话很少，遇到同频的人其实挺话痨的。”',quote:'喝杯冰咖啡，窝在房间看小说听雨声。',tags:['高冷慢热','看小说','咖啡控','深夜聊天'],ice:['声音很好听，最近在看什么小说？','冰咖啡加听雨声，顶级享受。','慢热星人向你发来一条试探信号。']},
  {id:'s4',name:'Lin',avatar:'🐰',bg:'linear-gradient(135deg,#581c87,#831843)',planet:'夜猫搭子',city:'仰光',cats:['yangon','game'],match:89,sec:6,voiceText:'“工作太累了，急需一个能吐槽日常的树洞。”',quote:'下班回家吃上一顿自己做的热乎晚饭。',tags:['做饭美食','打游戏','深夜聊天','不搞套路'],ice:['打工人的日常太懂了，今天遇到什么事了？','自己做饭最拿手的是哪道菜？','树洞已就位，欢迎随时来吐槽。']}
];
const INIT_M=[
  {id:'m1',soulId:'s1',name:'晚风',avatar:'🦉',bg:'linear-gradient(135deg,#312e81,#1e3a8a)',planet:'深夜电台',time:'8分钟前',category:'mood',content:'白天忙完一天明明很困，一到凌晨两点反而精神了。有没有同样还没睡的，随便聊两句？',voiceSec:7,tags:['深夜聊天','听歌放空'],likes:12,liked:false},
  {id:'m2',soulId:'s2',name:'Aki',avatar:'🐱',bg:'linear-gradient(135deg,#831843,#7c2d12)',planet:'同城搭子',time:'32分钟前',category:'life',content:'仰光这边晚上有什么推荐的好吃的？或者有没有同城喜欢自己做饭的交流下菜单。',voiceSec:0,tags:['做饭美食','同城探店'],likes:19,liked:false},
  {id:'m3',soulId:'s3',name:'雾岛',avatar:'🐳',bg:'linear-gradient(135deg,#115e59,#0c4a6e)',planet:'慢热树洞',time:'1小时前',category:'mood',content:'其实找人聊天不是为了非要发展成什么关系，只是有时候想把今天的小事讲给陌生人听。',voiceSec:9,tags:['高冷慢热','不搞套路'],likes:34,liked:false}
];
const KEY='soul_space_tg_v5';
let state=(()=>{
  const b={profile:{name:tgName,avatar:'🦊',city:'仰光',mood:'深夜失眠中',bio:'喜欢喝咖啡、打游戏，随缘找个同频的人聊聊天。',tags:['深夜聊天','咖啡控','打游戏','不搞套路']},heardBy:[],moments:INIT_M,signals:[{id:'sig0',soulId:'s1',name:'晚风',avatar:'🦉',bg:'linear-gradient(135deg,#312e81,#1e3a8a)',planet:'深夜电台',time:'刚刚',unread:true,messages:[{from:'in',text:'刚听完你的声音，感觉频率挺接近的，还没睡吗？'}]},{id:'sig1',soulId:'s2',name:'Aki',avatar:'🐱',bg:'linear-gradient(135deg,#831843,#7c2d12)',planet:'同城搭子',time:'18分钟前',unread:false,messages:[{from:'in',text:'看到你也在仰光，平时晚上打什么游戏？'}]}]};
  try{const r=localStorage.getItem(KEY);if(r)return Object.assign(b,JSON.parse(r));const o=localStorage.getItem('soul_space_tg_v4');if(o){const p=JSON.parse(o);if(p.profile)b.profile=Object.assign(b.profile,p.profile);}}catch(e){}
  if(tgName!=='灵魂旅人'&&b.profile.name==='灵魂旅人')b.profile.name=tgName;return b;
})();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}};
let pFilter='all',mFilter='all',activeSoul=null,isBlind=false,vTimer=null,vKey=null,rec=null,chunks=[],myUrl=null,myAudio=null,myDur=0,isRec=false,recTs=0,recTick=null,audioCtx=null,analyser=null,matching=false;
function recordVoiceListen(uid,name,avatar,bg){
  if(!uid||state.heardBy.some(u=>u.id===uid))return false;
  state.heardBy.unshift({id:uid,name:name||'神秘灵魂',avatar:avatar||'🪐',bg:bg||'#1e293b',time:'刚刚'});
  save();return true;
}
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
const APP1_OK=1;
