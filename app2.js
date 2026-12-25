function switchTab(t){if(isRec)stopMyRecord();stopAll();haptic();document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));document.getElementById('view-'+t).classList.add('active');document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));document.getElementById('fabBtn').classList.toggle('show',t==='square');if(t==='planet'){renderRegion();renderOrbit();}if(t==='square')renderMoments();if(t==='signals')renderSignals();if(t==='me')renderMe();}
function setPlanetFilter(f,el){haptic();pFilter=f;document.querySelectorAll('#planetTabs .tab-btn').forEach(b=>b.classList.toggle('active',b.dataset.f===f));renderRegion();renderOrbit();}
function setMomentFilter(f,el){stopAll();haptic();mFilter=f;el.parentElement.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));el.classList.add('active');renderMoments();}
const renderHeader=()=>document.getElementById('headerMood').textContent=state.profile.mood;
function renderRegion(){document.getElementById('regionLabel').textContent=state.region;document.getElementById('regionBtn').classList.toggle('locked',pFilter==='city');}
function renderOrbit(){
  const ls=getPool(),sl=['os-1','os-2','os-3','os-4'],ol=document.getElementById('onlineText'),tgG=state.profile.targetGender||'';
  if(!state.setupDone){ol.textContent='请先完成匹配偏好设置';document.getElementById('orbitSouls').innerHTML='';return;}
  if(pFilter==='city')ol.textContent=ls.length?`已锁定「${state.region}」· 只看${tgG}（${ls.length}人在线）`:`「${state.region}」暂无${tgG}在线 · 点右上角切地区`;
  else ol.textContent=ls.length?`只看${tgG} · 点击轨道头像听声`:`当前分类暂无更多${tgG}在线`;
  document.getElementById('orbitSouls').innerHTML=ls.slice(0,4).map((s,i)=>`<button class="orbit-soul ${sl[i]}" onclick="openSoulById('${s.id}',false)"><span class="os-av" style="background:${s.bg}">${s.avatar}</span><span class="os-label">${esc(s.name)} · ${s.match}%</span></button>`).join('');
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
function renderMoments(){
  const ls=state.moments.filter(m=>!(m.soulId&&state.blocked.includes(m.soulId))&&(mFilter==='all'?true:mFilter==='voice'?m.voiceSec>0:m.category===mFilter));
  document.getElementById('momentsFeed').innerHTML=ls.map(m=>`<article class="moment-item"><div class="m-head" onclick="${m.soulId?`openSoulById('${m.soulId}',false)`:`switchTab('me')`}"><div class="avatar" style="background:${m.bg}">${m.avatar}</div><div><div class="m-user-name">${esc(m.name)}${gTag(m.gender)}</div><div class="m-sub">${esc(m.planet)} · ${esc(m.time)}</div></div></div><div class="m-body">${esc(m.content)}</div>${m.voiceSec>0?`<div class="m-voice-wrap"><div class="mini-voice" id="mv-${m.id}" data-sec="${m.voiceSec}" onclick="toggleMomentVoice('${m.id}')"><div class="mini-play">${PLAY}</div><div class="mini-waves">${MH.map(h=>`<span style="height:${h}px"></span>`).join('')}</div><span class="voice-time" style="font-size:12px">${fmt(m.voiceSec)}</span></div></div>`:''}<div class="m-foot"><div class="plain-tags">${m.tags.map(t=>`<span class="${state.profile.tags.includes(t)?'hit':''}">#${esc(t)}</span>`).join('')}</div><div class="m-icons"><button class="icon-btn ${m.liked?'liked':''}" onclick="toggleLike('${m.id}')"><svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg><span>${m.likes}</span></button><button class="icon-btn" onclick="openGreetFromMoment('${m.id}')"><svg viewBox="0 0 24 24"><path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5z"/></svg></button></div></div></article>`).join('');
}
function toggleMomentVoice(id){const m=state.moments.find(x=>x.id===id),el=document.getElementById('mv-'+id);if(m&&el)playVoice('m_'+id,el,m.voiceSec,null,null);}
function toggleLike(id){haptic();const m=state.moments.find(x=>x.id===id);if(!m)return;m.liked=!m.liked;m.likes+=m.liked?1:-1;save();renderMoments();}
function openGreetFromMoment(id){const m=state.moments.find(x=>x.id===id);if(!m)return;activeSoul=(m.soulId&&SOULS.find(s=>s.id===m.soulId))||{id:'c',name:m.name,avatar:m.avatar,bg:m.bg,planet:m.planet,ice:['刚在广场看到你的动态，很有同感','嗨，你也还没睡吗？随便聊聊？','这个话题我也想说两句']};openGreetSheet();}
function renderSignals(){
  document.getElementById('navDot').classList.toggle('show',state.signals.some(s=>s.unread));
  const tgG=state.profile.targetGender,av=SOULS.filter(s=>!state.blocked.includes(s.id)&&(!tgG||s.gender===tgG));
  document.getElementById('activeStrip').innerHTML=av.map(s=>`<button class="active-soul" onclick="openSoulById('${s.id}',false)"><div class="active-ring"><div class="active-inner" style="background:${s.bg}">${s.avatar}</div><span class="active-mic">▶</span></div><span class="active-name">${esc(s.name)}</span></button>`).join('');
  document.getElementById('signalsFeed').innerHTML=state.signals.map(s=>{const l=s.messages[s.messages.length-1],p=l?(l.from==='out'?'你：'+l.text:l.text):'';return `<div class="signal-row" onclick="openSignalChat('${s.id}')"><div class="avatar" style="background:${s.bg}">${s.avatar}</div><div class="signal-main"><div class="signal-top"><span class="m-user-name">${esc(s.name)}</span><span class="signal-time">${esc(s.time)}</span></div><div class="signal-preview">${esc(p)}</div></div>${s.unread?'<span class="unread-pip"></span>':''}</div>`;}).join('');
}
function openSignalChat(id){
  const s=state.signals.find(x=>x.id===id);if(!s)return;s.unread=false;save();renderSignals();
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div style="display:flex;align-items:center;gap:11px;margin-bottom:10px"><div class="avatar" style="background:${s.bg}">${s.avatar}</div><div><div style="font-size:16px;font-weight:700">${esc(s.name)}</div><div style="font-size:12px;color:var(--text-3)">${esc(s.planet)} · 同频信号</div></div></div><div class="chat-box" id="chatBox">${s.messages.map(m=>`<div class="bubble ${m.from}">${esc(m.text)}</div>`).join('')}</div><div class="chat-input-row"><input class="input" id="replyInput" placeholder="回复一句..." maxlength="60" /><button class="btn-primary" style="width:82px;flex-shrink:0" onclick="sendReply('${s.id}')">发送</button></div><button class="btn-secondary" onclick="closeModal();showToast('接入后端后，互赞可直接跳 Telegram 私聊')">切换至 Telegram 私聊</button>`);
  const b=document.getElementById('chatBox');if(b)b.scrollTop=b.scrollHeight;
}
function sendReply(id){const i=document.getElementById('replyInput'),t=i?i.value.trim():'',s=state.signals.find(x=>x.id===id);if(!t||!s)return;haptic();s.messages.push({from:'out',text:t});s.time='刚刚';save();openSignalChat(id);}
function renderMe(){
  const p=state.profile;
  document.getElementById('meAvatar').textContent=p.avatar;document.getElementById('meName').innerHTML=esc(p.name)+gTag(p.gender);
  document.getElementById('meMeta').innerHTML=`<span>${esc(p.city)}</span> · 只匹配${esc(p.targetGender||'未设置')}`;
  document.getElementById('meBio').textContent=p.bio;document.getElementById('meTags').textContent=p.tags.join('  ·  ');
  document.getElementById('statHeard').textContent=state.heardBy.length;
  document.getElementById('statResonance').textContent=state.signals.filter(s=>s.messages.some(m=>m.from==='in')).length;
  document.getElementById('statPosts').textContent=state.moments.filter(m=>!m.soulId).length;
  if(!isRec){document.getElementById('myVoiceIcon').innerHTML=PLAY;document.getElementById('myWaveTrack').innerHTML=WH.map(h=>`<span class="w-bar" style="height:${h}px"></span>`).join('');document.getElementById('myVoiceTime').textContent=myDur?fmt(myDur):'未录制';}
}
function openHeardList(){
  haptic();
  const body=state.heardBy.length?state.heardBy.map(u=>`<div class="signal-row" style="cursor:default"><div class="avatar" style="background:${u.bg}">${u.avatar}</div><div class="signal-main"><div class="signal-top"><span class="m-user-name">${esc(u.name)}</span><span class="signal-time">${esc(u.time)}</span></div><div class="signal-preview">听过你的声音名片（已去重）</div></div></div>`).join(''):'<div style="text-align:center;padding:24px 0;font-size:13px;color:var(--text-3);line-height:1.7">暂无听众记录<br>接入 Supabase 后，真人听你声音会实时 +1，同一人重复听不重复计数</div>';
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">被听声音（${state.heardBy.length} 人）</div>${body}`);
}
const APP2_OK=1;
