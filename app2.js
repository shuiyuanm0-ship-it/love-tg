function switchTab(t){if(isRec)stopMyRecord();stopAll();haptic();document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));document.getElementById('view-'+t).classList.add('active');document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));if(t==='planet'){renderRegion();renderOrbit();if(typeof window.ssRefreshPool==='function')window.ssRefreshPool({silent:true,force:true});}if(t==='signals')renderSignals();if(t==='me')renderMe();}
function setPlanetFilter(f,el){haptic();pFilter=f==='city'?'city':'all';document.querySelectorAll('#planetTabs .tab-btn').forEach(b=>b.classList.toggle('active',b.dataset.f===pFilter));renderRegion();renderOrbit();}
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
  const sig=top.map(s=>`${s.id}|${s.name||''}|${s.city||''}|${s.avatar||''}|${s.avatarUrl||''}|${s.bg||''}`).join(';;');
  // 轨道数据未变化时不重写 DOM，避免轮询刷新导致闪烁或重置动画
  if(sig!==_lastOrbitSig||!box.childElementCount){
    _lastOrbitSig=sig;
    box.innerHTML=top.map((s,i)=>`<button class="orbit-soul ${sl[i]}" onclick="openSoulById('${esc(s.id)}',false)"><span class="os-av" style="background:${safeBg(s.bg)}">${avatarInner(s.avatar,s.avatarUrl)}</span><span class="os-label">${esc(s.name)}${s.city?' · '+esc(s.city):''}</span></button>`).join('');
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
  document.querySelectorAll('#planetTabs .tab-btn').forEach(b=>b.classList.toggle('active',b.dataset.f===pFilter));
  renderRegion();renderOrbit();renderMe();closeModal();showToast('已精准锁定：'+city);
}
function fmtGreetTime(iso){
  if(!iso)return '';
  const d=new Date(iso);
  if(isNaN(d.getTime()))return '';
  return d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
}
function renderSignals(){
  const greets=state.greets||{received:[],sent:[],exchanged:[]};
  const received=Array.isArray(greets.received)?greets.received:[];
  const sent=Array.isArray(greets.sent)?greets.sent:[];
  const exchanged=Array.isArray(greets.exchanged)?greets.exchanged:[];
  document.getElementById('navDot').classList.toggle('show',received.length>0);
  const tgG=state.profile.targetGender,av=SOULS.filter(s=>!state.blocked.includes(s.id)&&(!tgG||s.gender===tgG));
  document.getElementById('activeStrip').innerHTML=av.length?av.map(s=>`<button class="active-soul" onclick="openSoulById('${esc(s.id)}',false)"><div class="active-ring"><div class="active-inner" style="background:${safeBg(s.bg)}">${avatarInner(s.avatar,s.avatarUrl)}</div><span class="active-mic">▶</span></div><span class="active-name">${esc(s.name)}</span></button>`).join(''):'<div class="empty-hint strip-empty">暂时还没有在线的人，晚点再来看看</div>';
  const bgEl=document.getElementById('blurGroup');
  if(bgEl)bgEl.innerHTML=state.heardBy.length?state.heardBy.slice(0,3).map(u=>`<div class="blur-av" style="background:${safeBg(u.bg)}">${avatarInner(u.avatar,u.avatarUrl)}</div>`).join(''):'<div class="blur-av" style="background:rgba(148,163,184,.18);color:var(--text-2);margin-left:0">?</div>';

  const noUserBanner=(!tgUsername)?'<div class="no-username-tip">你尚未设置 Telegram 用户名，请前往 Telegram「设置 → 用户名」设置，方便交换后联系</div>':'';

  const recHtml=received.length?received.map(g=>{
    const p=g.peer||{},pid=Number(p.tg_id)||0;
    return `<div class="greet-row" onclick="openGreetPeerCard(${pid})"><div class="avatar" style="background:${safeBg(p.bg)}">${avatarInner(p.avatar,p.avatar_url)}</div><div class="signal-main"><div class="signal-top"><span class="m-user-name">${esc(p.name||'神秘灵魂')}${gTag(p.gender)}</span><span class="signal-time">${esc(fmtGreetTime(g.created_at))}</span></div><div class="signal-preview">${esc(p.city||'')} · <span>向你发送了一颗爱心</span></div></div><div class="greet-actions"><button class="greet-btn-reject" onclick="event.stopPropagation();onRespondGreet(${Number(g.id)},'reject')">拒绝</button><button class="greet-btn-accept" onclick="event.stopPropagation();onRespondGreet(${Number(g.id)},'accept')">同意</button></div></div>`;
  }).join(''):'<div class="empty-hint greet-empty">暂无收到的爱心</div>';

  const sentHtml=sent.length?sent.map(g=>{
    const p=g.peer||{},pid=Number(p.tg_id)||0,isRej=g.status==='rejected';
    return `<div class="greet-row" onclick="openGreetPeerCard(${pid})"><div class="avatar" style="background:${safeBg(p.bg)}">${avatarInner(p.avatar,p.avatar_url)}</div><div class="signal-main"><div class="signal-top"><span class="m-user-name">${esc(p.name||'神秘灵魂')}${gTag(p.gender)}</span><span class="signal-time">${esc(fmtGreetTime(g.created_at))}</span></div><div class="signal-preview">${esc(p.city||'')}</div></div><span class="greet-status-tag ${isRej?'rejected':''}">${isRej?'暂未同意':'等待回应'}</span></div>`;
  }).join(''):'<div class="empty-hint greet-empty">还没有发出爱心，去星球听听声音吧</div>';

  const exHtml=exchanged.length?exchanged.map(g=>{
    const p=g.peer||{},pid=Number(p.tg_id)||0;
    const uname=(typeof g.tg_username==='string'&&g.tg_username.trim())?g.tg_username.trim().replace(/^@+/,''):((p&&typeof p.tg_username==='string'&&p.tg_username.trim())?p.tg_username.trim().replace(/^@+/,''):'');
    const rowClick=uname?`openTelegramUser('${esc(uname)}')`:`showToast('对方暂未设置 Telegram 用户名')`;
    const handleHtml=uname?`<div class="greet-handle">@${esc(uname)}</div>`:`<div class="greet-no-handle">对方暂未设置 Telegram 用户名</div>`;
    const actionHtml=uname?`<button class="greet-tg-btn" onclick="event.stopPropagation();openTelegramUser('${esc(uname)}')">去 Telegram 聊</button>`:`<button class="greet-tg-btn disabled" disabled>暂无用户名</button>`;
    return `<div class="greet-row" onclick="${rowClick}"><div class="avatar" style="background:${safeBg(p.bg)}">${avatarInner(p.avatar,p.avatar_url)}</div><div class="signal-main"><div class="signal-top"><span class="m-user-name">${esc(p.name||'神秘灵魂')}${gTag(p.gender)}</span><span class="signal-time">${esc(fmtGreetTime(g.responded_at||g.created_at))}</span></div>${handleHtml}</div><div class="greet-ex-actions">${actionHtml}<button class="chat-block-btn" onclick="event.stopPropagation();blockGreetPeer(${pid})">拉黑</button></div></div>`;
  }).join(''):'<div class="empty-hint greet-empty">双方同意爱心后，这里会显示对方的 Telegram 账号</div>';

  document.getElementById('signalsFeed').innerHTML=`${noUserBanner}<div class="greet-section"><div class="greet-sec-head"><span class="greet-sec-title">收到的爱心</span><span class="greet-sec-cnt">${received.length}</span></div>${recHtml}</div><div class="greet-section"><div class="greet-sec-head"><span class="greet-sec-title">我发出的</span><span class="greet-sec-cnt">${sent.length}</span></div>${sentHtml}</div><div class="greet-section"><div class="greet-sec-head"><span class="greet-sec-title">已交换账号</span><span class="greet-sec-cnt">${exchanged.length}</span></div><div class="scam-tip">提醒：不要转账，不要轻信陌生人资金往来</div>${exHtml}</div>`;
}
function blockGreetPeer(tgId){
  const tid=Number(tgId);
  if(!Number.isFinite(tid)||tid<=0)return;
  const greets=state.greets||{};
  const all=[...(greets.exchanged||[]),...(greets.received||[]),...(greets.sent||[])];
  const hit=all.find(g=>g&&g.peer&&Number(g.peer.tg_id)===tid);
  const name=(hit&&hit.peer&&hit.peer.name)||'对方';
  confirmBlockUser('tg_'+tid,tid,name);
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
  const showOwnPhoto=(p.avatarStatus==='pending'||p.avatarStatus==='approved')?p.avatarUrl:'';
  document.getElementById('meAvatar').innerHTML=avatarInner(p.avatar,showOwnPhoto);
  const avStEl=document.getElementById('meAvatarStatus');
  if(avStEl){
    if(p.avatarStatus==='pending'){avStEl.textContent='头像审核中，通过后他人可见';avStEl.className='me-av-status pending';avStEl.style.display='inline-block';}
    else if(p.avatarStatus==='rejected'){avStEl.textContent='头像未通过审核，请重新上传';avStEl.className='me-av-status rejected';avStEl.style.display='inline-block';}
    else{avStEl.style.display='none';}
  }
  document.getElementById('meName').innerHTML=esc(p.name)+gTag(p.gender);
  document.getElementById('meMeta').innerHTML=`<span>${esc(p.city)}</span> · 只匹配${esc(p.targetGender||'未设置')}`;
  const bioEl=document.getElementById('meBio');
  if(bioEl){bioEl.textContent=p.bio||'';bioEl.style.display=p.bio?'':'none';}
  const greets=state.greets||{received:[],sent:[],exchanged:[]};
  document.getElementById('statHeard').textContent=state.heardBy.length;
  document.getElementById('statResonance').textContent=(greets.received||[]).length;
  document.getElementById('statSignals').textContent=(greets.exchanged||[]).length;
  const tipEl=document.getElementById('meUsernameTip');
  if(tipEl)tipEl.style.display=tgUsername?'none':'block';
  renderDailyPrompt();
  if(!isRec){document.getElementById('myVoiceIcon').innerHTML=PLAY;document.getElementById('myWaveTrack').innerHTML=WH.map(h=>`<span class="w-bar" style="height:${h}px"></span>`).join('');document.getElementById('myVoiceTime').textContent=myDur?fmt(myDur):'未录制';}
}
function openHeardList(){
  haptic();
  const body=state.heardBy.length?state.heardBy.map(u=>`<div class="signal-row" style="cursor:default"><div class="avatar" style="background:${safeBg(u.bg)}">${avatarInner(u.avatar,u.avatarUrl)}</div><div class="signal-main"><div class="signal-top"><span class="m-user-name">${esc(u.name)}</span><span class="signal-time">${esc(u.time)}</span></div><div class="signal-preview">听过你的声音名片（已去重）</div></div></div>`).join(''):'<div class="empty-hint">还没有人听过你的声音，录好声音名片后会有人来听</div>';
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">被听声音（${state.heardBy.length} 人）</div>${body}`);
}
const APP2_OK=1;
