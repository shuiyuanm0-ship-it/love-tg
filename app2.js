function switchTab(t){if(isRec)stopMyRecord();stopAll();haptic();document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));document.getElementById('view-'+t).classList.add('active');document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));if(t==='planet'){renderRegion();renderOrbit();if(typeof window.ssRefreshPool==='function')window.ssRefreshPool({silent:true,force:true});}if(t==='signals')renderSignals();if(t==='me')renderMe();}
function setPlanetFilter(f,el){haptic();pFilter=f;document.querySelectorAll('#planetTabs .tab-btn').forEach(b=>b.classList.toggle('active',b.dataset.f===f));renderRegion();renderOrbit();}
const renderHeader=()=>document.getElementById('headerMood').textContent=state.profile.mood;
function renderRegion(){document.getElementById('regionLabel').textContent=state.region;document.getElementById('regionBtn').classList.toggle('locked',pFilter==='city');}
let _lastOrbitSig='';
function hasListenableVoice(s){
  if(!s)return false;
  if(s.voiceStatus&&s.voiceStatus!=='approved')return false;
  return !!(s.voicePath||s.voiceUrl);
}
function renderOrbit(){
  const sl=['os-1','os-2','os-3','os-4'],ol=document.getElementById('onlineText'),box=document.getElementById('orbitSouls'),tgG=state.profile.targetGender||'';
  if(!ol||!box)return;
  if(!state.setupDone){
    const txt='请先完成匹配偏好设置';
    if(ol.textContent!==txt)ol.textContent=txt;
    if(_lastOrbitSig!=='__setup__'){_lastOrbitSig='__setup__';box.innerHTML='';}
    return;
  }
  const base=getBasePool(),cityList=pFilter==='city'?base.filter(s=>matchCity(s.city,state.region)):[];
  const relaxed=pFilter==='city'&&!cityList.length&&base.length>0;
  const ls=relaxed?base:getPool();
  const totalCount=ls.length,voiceCount=ls.filter(hasListenableVoice).length;
  if(!ls.length){
    const txt='暂时还没有其他声音，先录好你的声音名片吧';
    if(ol.textContent!==txt)ol.textContent=txt;
    if(_lastOrbitSig!=='__empty__'){_lastOrbitSig='__empty__';box.innerHTML='<div class="orbit-empty">暂无在线声音 · 去“我的”录好声音名片吧</div>';}
    return;
  }
  const countText=voiceCount===totalCount?`可听 ${voiceCount} 人`:`在线 ${totalCount} 人 · 可听 ${voiceCount} 人`;
  let nextText='';
  if(relaxed)nextText=`同城暂无，已放宽到全部地区 · ${countText}`;
  else if(pFilter==='city')nextText=`已锁定「${state.region}」· 同城 ${countText}`;
  else nextText=`只看${tgG} · ${countText}`;
  if(ol.textContent!==nextText)ol.textContent=nextText;
  const top=ls.slice(0,4);
  const sig=top.map(s=>`${s.id}|${s.name||''}|${s.city||''}|${s.avatar||''}|${s.bg||''}`).join(';;');
  // 轨道数据未变化时不重写 DOM，避免轮询刷新导致闪烁或重置动画
  if(sig!==_lastOrbitSig||!box.childElementCount){
    _lastOrbitSig=sig;
    box.innerHTML=top.map((s,i)=>`<button class="orbit-soul ${sl[i]}" onclick="openSoulById('${esc(s.id)}',false)"><span class="os-av" style="background:${safeBg(s.bg)}">${safeAvatar(s.avatar)}</span><span class="os-label">${esc(s.name)}${s.city?' · '+esc(s.city):''}</span></button>`).join('');
  }
}
function openRegionSheet(){
  haptic();
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">选择锁定地区</div><button class="gps-btn" id="gpsBtn" onclick="locateMyCity()">📍 使用当前 GPS 精准定位</button><div class="field"><label>热门地区</label><div class="chip-wrap">${CITIES_GEO.map(([c],i)=>`<button class="chip ${state.region===c?'on':''}" onclick="applyRegion(CITIES_GEO[${i}][0])">${c}</button>`).join('')}</div></div><div class="field"><label>自定义城市或区域（如：仰光·莱区）</label><div class="chat-input-row" style="margin:0"><input class="input" id="customRegion" value="${esc(state.region)}" maxlength="14" placeholder="输入地区名称..." /><button class="btn-primary" style="width:88px;flex-shrink:0" onclick="applyCustomRegion()">锁定</button></div></div>`);
}
function locateMyCity(){
  haptic();const btn=document.getElementById('gpsBtn');
  if(!navigator.geolocation)return showToast('当前环境不支持 GPS，请手动选择');
  if(btn)btn.textContent='正在获取 GPS 位置...';
  navigator.geolocation.getCurrentPosition(pos=>{
    const la=pos.coords.latitude,lo=pos.coords.longitude;let best=null,minD=999;
    CITIES_GEO.forEach(c=>{const d=Math.hypot(la-c[1],lo-c[2]);if(d<minD){minD=d;best=c;}});
    if(best&&minD<2.6)applyRegion(best[0]);
    else{if(btn)btn.textContent='📍 使用当前 GPS 精准定位';showToast('定位成功，请直接输入你所在地区名');}
  },()=>{if(btn)btn.textContent='📍 使用当前 GPS 精准定位';showToast('未获定位权限，可直接点选或输入地区');},{timeout:6000});
}
function applyCustomRegion(){const v=(document.getElementById('customRegion').value||'').trim();if(!v)return showToast('请输入地区名');applyRegion(v);}
function applyRegion(city){
  haptic('success');state.region=city;state.profile.city=city;pFilter='city';save();
  document.querySelectorAll('#planetTabs .tab-btn').forEach(b=>b.classList.toggle('active',b.dataset.f==='city'));
  renderRegion();renderOrbit();renderMe();closeModal();showToast('已精准锁定：'+city);
}
function renderSignals(){
  document.getElementById('navDot').classList.toggle('show',state.signals.some(s=>s.unread));
  const tgG=state.profile.targetGender,av=SOULS.filter(s=>!state.blocked.includes(s.id)&&(!tgG||s.gender===tgG));
  document.getElementById('activeStrip').innerHTML=av.length?av.map(s=>`<button class="active-soul" onclick="openSoulById('${esc(s.id)}',false)"><div class="active-ring"><div class="active-inner" style="background:${safeBg(s.bg)}">${safeAvatar(s.avatar)}</div><span class="active-mic">▶</span></div><span class="active-name">${esc(s.name)}</span></button>`).join(''):'<div class="empty-hint strip-empty">暂时还没有在线的人，晚点再来看看</div>';
  const bgEl=document.getElementById('blurGroup');
  if(bgEl)bgEl.innerHTML=state.heardBy.length?state.heardBy.slice(0,3).map(u=>`<div class="blur-av" style="background:${safeBg(u.bg)}">${safeAvatar(u.avatar)}</div>`).join(''):'<div class="blur-av" style="background:rgba(148,163,184,.18);color:var(--text-2);margin-left:0">?</div>';
  document.getElementById('signalsFeed').innerHTML=state.signals.length?state.signals.map(s=>{const l=s.messages[s.messages.length-1],p=l?(l.from==='out'?'你：'+l.text:l.text):'';return `<div class="signal-row" onclick="openSignalChat('${esc(s.id)}')"><div class="avatar" style="background:${safeBg(s.bg)}">${safeAvatar(s.avatar)}</div><div class="signal-main"><div class="signal-top"><span class="m-user-name">${esc(s.name)}</span><span class="signal-time">${esc(s.time)}</span></div><div class="signal-preview">${esc(p)}</div></div>${s.unread?'<span class="unread-pip"></span>':''}</div>`;}).join(''):'<div class="empty-hint">暂无信号，去星球听听声音打个招呼吧</div>';
}
function openSignalChat(id){
  const s=state.signals.find(x=>x.id===id);if(!s)return;s.unread=false;save();renderSignals();
  // 防诈骗提醒策略：首次打开聊天显示一次，看过后写入 ss_scam_tip_seen 不再重复显示（如需每次首聊显示可改为按会话 id 记录）
  let showScamTip=false;
  try{if(!localStorage.getItem('ss_scam_tip_seen')){showScamTip=true;localStorage.setItem('ss_scam_tip_seen','1');}}catch(e){}
  const tipHtml=showScamTip?'<div class="scam-tip">提醒：不要转账，不要转去其他平台聊天</div>':'';
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="chat-head-row"><div style="display:flex;align-items:center;gap:11px;min-width:0"><div class="avatar" style="background:${safeBg(s.bg)}">${safeAvatar(s.avatar)}</div><div style="min-width:0"><div style="font-size:16px;font-weight:700">${esc(s.name)}</div><div style="font-size:12px;color:var(--text-3)">${esc(s.planet)} · 同频信号</div></div></div><button class="chat-block-btn" onclick="blockSignalPeer('${esc(s.id)}')">拉黑</button></div>${tipHtml}<div class="chat-box" id="chatBox">${s.messages.map(m=>`<div class="bubble ${m.from==='out'?'out':'in'}">${esc(m.text)}</div>`).join('')}</div><div class="chat-input-row"><input class="input" id="replyInput" placeholder="回复一句..." maxlength="60" /><button class="btn-primary" style="width:82px;flex-shrink:0" onclick="onSendReply('${esc(s.id)}')">发送</button></div><button class="btn-secondary" onclick="closeModal();showToast('接入后端后，互赞可直接跳 Telegram 私聊')">切换至 Telegram 私聊</button>`);
  const b=document.getElementById('chatBox');if(b)b.scrollTop=b.scrollHeight;
}
function blockSignalPeer(id){
  const s=state.signals.find(x=>x.id===id);if(!s)return;
  confirmBlockUser(s.soulId,s.tgId,s.name);
}
function onSendReply(id){
  const i=document.getElementById('replyInput'),t=i?i.value.trim():'';
  if(!t)return;
  if(typeof window.ssGuardMessage==='function'){const g=window.ssGuardMessage(t);if(!g.ok){showToast(g.tip);return;}}
  sendReply(id);
}
function sendReply(id){
  const i=document.getElementById('replyInput'),t=i?i.value.trim():'',s=state.signals.find(x=>x.id===id);
  if(!t||!s)return;
  if(typeof window.ssGuardMessage==='function'){const g=window.ssGuardMessage(t);if(!g.ok){showToast(g.tip);return;}}
  haptic();s.messages.push({from:'out',text:t});s.time='刚刚';save();openSignalChat(id);
}
// 每日录音小题目（7道按日期轮换，缅语待 AB 校对）
const DAILY_PROMPTS=[
  {zh:'用一句话介绍你的城市',en:'Describe your city in one sentence',my:'သင့်မြို့အကြောင်း စာတစ်ကြောင်းဖြင့် မိတ်ဆက်ပါ'},
  {zh:'今天最开心的一件小事',en:'One small happy moment from today',my:'ဒီနေ့ အပျော်ဆုံး အသေးအဖွဲလေးတစ်ခု'},
  {zh:'你家乡最好吃的是什么',en:'What is the best food in your hometown?',my:'သင့်ဇာတိမြို့ရဲ့ အကောင်းဆုံးအစားအစာက ဘာလဲ'},
  {zh:'最近单曲循环的一首歌',en:'A song you have on repeat lately',my:'လတ်တလော ခဏခဏနားထောင်နေတဲ့ သီချင်းတစ်ပုဒ်'},
  {zh:'深夜睡不着时你都在干嘛',en:'What do you do when you cannot sleep?',my:'ညဉ့်နက်အိပ်မပျော်တဲ့အခါ ဘာလုပ်လေ့ရှိလဲ'},
  {zh:'如果明天放假，你最想去哪',en:'If tomorrow were a holiday, where would you go?',my:'မနက်ဖြန် အားလပ်ရက်ဆိုရင် ဘယ်သွားချင်လဲ'},
  {zh:'说一句你现在最想听的话',en:'Say something you want to hear right now',my:'အခုအချိန် အကြားချင်ဆုံး စကားတစ်ခွန်းပြောပါ'}
];
function renderDailyPrompt(){
  const el=document.getElementById('dailyPrompt');if(!el)return;
  const d=new Date(),idx=(d.getFullYear()+(d.getMonth()+1)+d.getDate())%DAILY_PROMPTS.length,item=DAILY_PROMPTS[idx];
  let lang='zh';try{lang=localStorage.getItem('ss_lang')||'my';}catch(e){}
  // 缅语前缀待 AB 校对
  const text=lang==='en'?'Today\'s prompt: '+item.en:lang==='my'?'ဒီနေ့ အသံသွင်းခေါင်းစဉ် - '+item.my:'今日录音小题目：'+item.zh;
  el.textContent=text;
}
window.renderDailyPrompt=renderDailyPrompt;
function renderMe(){
  const p=state.profile;
  document.getElementById('meAvatar').textContent=safeAvatar(p.avatar);document.getElementById('meName').innerHTML=esc(p.name)+gTag(p.gender);
  document.getElementById('meMeta').innerHTML=`<span>${esc(p.city)}</span> · 只匹配${esc(p.targetGender||'未设置')}`;
  document.getElementById('meBio').textContent=p.bio;document.getElementById('meTags').textContent=p.tags.join('  ·  ');
  document.getElementById('statHeard').textContent=state.heardBy.length;
  document.getElementById('statResonance').textContent=state.signals.filter(s=>s.messages.some(m=>m.from==='in')).length;
  document.getElementById('statSignals').textContent=state.signals.length;
  renderDailyPrompt();
  if(!isRec){document.getElementById('myVoiceIcon').innerHTML=PLAY;document.getElementById('myWaveTrack').innerHTML=WH.map(h=>`<span class="w-bar" style="height:${h}px"></span>`).join('');document.getElementById('myVoiceTime').textContent=myDur?fmt(myDur):'未录制';}
}
function openHeardList(){
  haptic();
  const body=state.heardBy.length?state.heardBy.map(u=>`<div class="signal-row" style="cursor:default"><div class="avatar" style="background:${safeBg(u.bg)}">${safeAvatar(u.avatar)}</div><div class="signal-main"><div class="signal-top"><span class="m-user-name">${esc(u.name)}</span><span class="signal-time">${esc(u.time)}</span></div><div class="signal-preview">听过你的声音名片（已去重）</div></div></div>`).join(''):'<div class="empty-hint">还没有人听过你的声音，录好声音名片后会有人来听</div>';
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">被听声音（${state.heardBy.length} 人）</div>${body}`);
}
const APP2_OK=1;
