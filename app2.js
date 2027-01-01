function switchTab(tab){if(isRec||recStarting)stopMyRecord(true);if(typeof cancelMatchTimers==='function')cancelMatchTimers();stopAll();haptic();document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));const targetView=document.getElementById('view-'+tab);if(targetView)targetView.classList.add('active');document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));if(tab==='planet'){renderRegion();renderOrbit();if(typeof window.ssRefreshPool==='function')window.ssRefreshPool({silent:true,force:true});}if(tab==='signals')renderSignals();if(tab==='me')renderMe();}
function setPlanetFilter(f,el){haptic();pFilter=f==='city'?'city':'all';document.querySelectorAll('#planetTabs .tab-btn').forEach(b=>b.classList.toggle('active',b.dataset.f===pFilter));renderRegion();renderOrbit();}
function renderHeader(){const el=document.getElementById('headerMood');if(el)el.textContent=te('mood',state.profile.mood);}
window.renderHeader=renderHeader;
function renderRegion(){document.getElementById('regionLabel').textContent=te('city',state.region);document.getElementById('regionBtn').classList.toggle('locked',pFilter==='city');}
function inviteFriendToYinThan(){
  haptic();
  const shareText=t('orbit.invite_share_text');
  const shareUrl='https://t.me/share/url?url='+encodeURIComponent('https://t.me/YinThanBot')+'&text='+encodeURIComponent(shareText);
  try{
    const w=window.Telegram&&window.Telegram.WebApp;
    if(w&&typeof w.openTelegramLink==='function'){w.openTelegramLink(shareUrl);return;}
  }catch(e){}
  window.open(shareUrl,'_blank','noopener');
}
window.inviteFriendToYinThan=inviteFriendToYinThan;
let _lastOrbitSig='';
function renderOrbit(force){
  if(force)_lastOrbitSig='';
  const sl=['os-1','os-2','os-3','os-4'],box=document.getElementById('orbitSouls'),orbitBox=document.getElementById('orbitBox');
  if(!box)return;
  if(!state.setupDone){
    if(orbitBox)orbitBox.classList.remove('is-empty');
    if(_lastOrbitSig!=='__setup__'){_lastOrbitSig='__setup__';box.innerHTML='';}
    return;
  }
  const base=getBasePool(),cityList=pFilter==='city'?base.filter(s=>matchCity(s.city,state.region)):[];
  const relaxed=pFilter==='city'&&!cityList.length&&base.length>0;
  const ls=relaxed?base:getPool();
  const lang=ssGetLang();
  if(!ls.length){
    if(orbitBox)orbitBox.classList.add('is-empty');
    const emptySig='__empty__'+lang;
    if(_lastOrbitSig!==emptySig){
      _lastOrbitSig=emptySig;
      box.innerHTML=`<div class="orbit-empty orbit-empty-card"><div class="oe-title">${esc(t('orbit.empty_title'))}</div><div class="oe-desc">${esc(t('orbit.empty_desc'))}</div><div class="oe-actions"><button type="button" class="oe-btn oe-btn-primary" onclick="switchTab('me')">${esc(t('orbit.empty_record_btn'))}</button><button type="button" class="oe-btn oe-btn-secondary" onclick="inviteFriendToYinThan()">${esc(t('orbit.empty_invite_btn'))}</button></div><div class="oe-later">${esc(t('orbit.empty_later'))}</div></div>`;
    }
    return;
  }
  if(orbitBox)orbitBox.classList.remove('is-empty');
  const top=ls.slice(0,4);
  const sig=lang+'::'+top.map(s=>`${s.id}|${s.name||''}|${s.city||''}|${s.avatar||''}|${s.avatarUrl||''}|${s.bg||''}`).join(';;');
  // 轨道数据与语言未变化时不重写 DOM，避免轮询刷新导致闪烁或重置动画
  if(sig!==_lastOrbitSig||!box.childElementCount){
    _lastOrbitSig=sig;
    box.innerHTML=top.map((s,i)=>`<button class="orbit-soul ${sl[i]}" data-sid="${esc(s.id)}" onclick="openSoulById(this.dataset.sid,false)"><span class="os-av" style="background:${safeBg(s.bg)}">${avatarInner(s.avatar,s.avatarUrl)}</span><span class="os-label"><span data-i18n-user="1">${esc(te('name',s.name))}</span>${s.city?' · '+esc(te('city',s.city)):''}</span></button>`).join('');
  }
}
function openRegionSheet(draftCustom){
  if(draftCustom===undefined)haptic();
  const initialVal=typeof draftCustom==='string'?draftCustom:te('city',state.region);
  const renderedTranslatedRegion=te('city',state.region);
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">${esc(t('region.title'))}</div><button class="gps-btn" id="gpsBtn" onclick="locateMyCity()">${esc(t('region.gps_btn'))}</button><div class="field"><label>${esc(t('region.hot_label'))}</label><div class="chip-wrap">${CITIES_GEO.map(([c],i)=>`<button class="chip ${state.region===c?'on':''}" onclick="applyRegion(CITIES_GEO[${i}][0])">${esc(te('city',c))}</button>`).join('')}</div></div><div class="field"><label>${esc(t('region.custom_label'))}</label><div class="chat-input-row" style="margin:0"><input class="input" id="customRegion" value="${esc(initialVal)}" maxlength="14" placeholder="${esc(t('region.custom_placeholder'))}" /><button class="btn-primary" style="width:auto;min-width:88px;padding:0 16px;flex-shrink:0" onclick="applyCustomRegion()">${esc(t('region.lock_btn'))}</button></div></div>`,false,()=>{
    const inp=document.getElementById('customRegion');
    const cur=inp?inp.value:'';
    const nextDraft=(cur&&cur!==renderedTranslatedRegion)?cur:te('city',state.region);
    openRegionSheet(nextDraft);
  });
}
function locateMyCity(){
  haptic();const btn=document.getElementById('gpsBtn');
  if(!navigator.geolocation)return showToast('region.gps_unsupported');
  if(btn)btn.textContent=t('region.gps_locating');
  navigator.geolocation.getCurrentPosition(pos=>{
    const la=pos.coords.latitude,lo=pos.coords.longitude;let best=null,minD=999;
    CITIES_GEO.forEach(c=>{const d=Math.hypot(la-c[1],lo-c[2]);if(d<minD){minD=d;best=c;}});
    if(best&&minD<2.6)applyRegion(best[0]);
    else{if(btn)btn.textContent=t('region.gps_btn');showToast('region.gps_manual_hint');}
  },()=>{if(btn)btn.textContent=t('region.gps_btn');showToast('region.gps_denied');},{timeout:6000});
}
function applyCustomRegion(){
  const raw=(document.getElementById('customRegion').value||'').trim();
  if(!raw)return showToast('region.input_required');
  const canonical=typeof window.ssNormalizeCity==='function'?window.ssNormalizeCity(raw):raw;
  applyRegion(canonical);
}
function applyRegion(city){
  haptic('success');state.region=city;state.profile.city=city;pFilter='city';save();
  document.querySelectorAll('#planetTabs .tab-btn').forEach(b=>b.classList.toggle('active',b.dataset.f===pFilter));
  renderRegion();renderOrbit();renderMe();closeModal();showToast('region.locked_toast',{city:te('city',city)});
}
function fmtGreetTime(iso){
  if(!iso)return '';
  const d=new Date(iso);
  if(isNaN(d.getTime()))return '';
  return d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
}
let sigTab='received';
function setSignalTab(tab){
  haptic();
  sigTab=(tab==='sent'||tab==='exchanged')?tab:'received';
  renderSignals();
}
function openSignalsTab(tab){
  sigTab=(tab==='sent'||tab==='exchanged')?tab:'received';
  switchTab('signals');
}
function formatGreetQuotaText(){
  const g=state.greets||{};
  const limit=Number.isFinite(Number(g.dailyLimit))&&Number(g.dailyLimit)>0?Number(g.dailyLimit):10;
  const used=Number.isFinite(Number(g.dailyUsed))&&Number(g.dailyUsed)>=0?Number(g.dailyUsed):0;
  const left=Math.max(0,limit-used);
  return t('greet.quota_remaining',{left,limit});
}
window.formatGreetQuotaText=formatGreetQuotaText;
function renderSignals(){
  const greets=state.greets||{received:[],sent:[],exchanged:[]};
  const received=Array.isArray(greets.received)?greets.received:[];
  const sent=Array.isArray(greets.sent)?greets.sent:[];
  const exchanged=Array.isArray(greets.exchanged)?greets.exchanged:[];
  const navDot=document.getElementById('navDot');
  if(navDot)navDot.classList.toggle('show',received.length>0);
  document.querySelectorAll('#sigTabs .sig-tab').forEach(b=>b.classList.toggle('active',b.dataset.st===sigTab));
  const badge=document.getElementById('sigRecBadge');
  if(badge){
    badge.textContent=received.length>99?'99+':(received.length>0?String(received.length):'');
    badge.classList.toggle('show',received.length>0);
  }

  const quotaBanner=`<div class="greet-quota-tip" id="sigQuotaTip">❤️ ${esc(formatGreetQuotaText())}</div>`;
  const noUserBanner=(!tgUsername)?`<div class="no-username-tip">${esc(t('common.no_username_tip'))}</div>`:'';
  let bodyHtml='';

  if(sigTab==='received'){
    const busySet=window._ssRespondInFlight;
    bodyHtml=received.length?received.map(g=>{
      const p=g.peer||{},pid=Number(p.tg_id)||0,gid=Number(g.id)||0;
      const busy=!!(busySet&&busySet.has(gid));
      const dis=busy?' disabled':'';
      const cityTxt=p.city?esc(te('city',p.city))+' · ':'';
      return `<div class="greet-row" onclick="openGreetPeerCard(${pid})"><div class="greet-top"><div class="avatar" style="background:${safeBg(p.bg)}">${avatarInner(p.avatar,p.avatar_url)}</div><div class="signal-main"><div class="signal-top"><span class="m-user-name"><span data-i18n-user="1">${esc(te('name',p.name||'神秘灵魂'))}</span>${gTag(p.gender)}</span><span class="signal-time">${esc(fmtGreetTime(g.created_at))}</span></div><div class="signal-preview">${cityTxt}<span>${esc(t('signals.sent_you_heart'))}</span></div></div></div><div class="greet-foot"><div class="greet-actions"><button class="greet-btn-reject"${dis} onclick="event.stopPropagation();onRespondGreet(${gid},'reject',this)">${esc(t('greet.reject'))}</button><button class="greet-btn-accept"${dis} onclick="event.stopPropagation();onRespondGreet(${gid},'accept',this)">${esc(t('greet.accept'))}</button></div></div></div>`;
    }).join(''):`<div class="empty-hint greet-empty">${esc(t('signals.received_empty'))}</div>`;
  }else if(sigTab==='sent'){
    bodyHtml=sent.length?sent.map(g=>{
      const p=g.peer||{},pid=Number(p.tg_id)||0,isRej=g.status==='rejected';
      return `<div class="greet-row" onclick="openGreetPeerCard(${pid})"><div class="greet-top"><div class="avatar" style="background:${safeBg(p.bg)}">${avatarInner(p.avatar,p.avatar_url)}</div><div class="signal-main"><div class="signal-top"><span class="m-user-name"><span data-i18n-user="1">${esc(te('name',p.name||'神秘灵魂'))}</span>${gTag(p.gender)}</span><span class="signal-time">${esc(fmtGreetTime(g.created_at))}</span></div><div class="signal-preview-row"><div class="signal-preview">${esc(te('city',p.city||''))}</div><span class="greet-status-tag ${isRej?'rejected':''}">${esc(isRej?t('greet.declined'):t('greet.pending'))}</span></div></div></div></div>`;
    }).join(''):`<div class="empty-hint greet-empty">${esc(t('signals.sent_empty'))}</div>`;
  }else{
    const exListHtml=exchanged.length?exchanged.map(g=>{
      const p=g.peer||{},pid=Number(p.tg_id)||0;
      const rawU=(typeof g.tg_username==='string'&&g.tg_username.trim())?g.tg_username:((p&&typeof p.tg_username==='string'&&p.tg_username.trim())?p.tg_username:'');
      const uname=sanitizeTgUname(rawU);
      const rowAttrs=uname?` data-uname="${esc(uname)}" onclick="openTelegramUser(this.dataset.uname)"`:` onclick="showToast('greet.peer_no_username')"`;
      const handleHtml=uname?`<div class="greet-handle" data-i18n-user="1">@${esc(uname)}</div>`:`<div class="greet-no-handle">${esc(t('greet.peer_no_username'))}</div>`;
      const actionHtml=uname?`<button class="greet-tg-btn" data-uname="${esc(uname)}" onclick="event.stopPropagation();openTelegramUser(this.dataset.uname)">${esc(t('greet.chat_tg'))}</button>`:`<button class="greet-tg-btn disabled" disabled>${esc(t('greet.no_username'))}</button>`;
      return `<div class="greet-row"${rowAttrs}><div class="greet-top"><div class="avatar" style="background:${safeBg(p.bg)}">${avatarInner(p.avatar,p.avatar_url)}</div><div class="signal-main"><div class="signal-top"><span class="m-user-name"><span data-i18n-user="1">${esc(te('name',p.name||'神秘灵魂'))}</span>${gTag(p.gender)}</span><span class="signal-time">${esc(fmtGreetTime(g.responded_at||g.created_at))}</span></div>${handleHtml}</div></div><div class="greet-foot"><div class="greet-ex-actions">${actionHtml}<button class="chat-block-btn" onclick="event.stopPropagation();blockGreetPeer(${pid})">${esc(t('block.btn'))}</button></div></div></div>`;
    }).join(''):`<div class="empty-hint greet-empty">${esc(t('signals.exchanged_empty'))}</div>`;
    bodyHtml=`<div class="scam-tip">${esc(t('signals.scam_tip'))}</div>${exListHtml}`;
  }

  document.getElementById('signalsFeed').innerHTML=`${quotaBanner}${noUserBanner}${bodyHtml}`;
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
const DAILY_PROMPT_COUNT=7;
function renderDailyPrompt(){
  const el=document.getElementById('dailyPrompt');if(!el)return;
  const d=new Date(),idx=(d.getFullYear()+(d.getMonth()+1)+d.getDate())%DAILY_PROMPT_COUNT;
  el.textContent=t('daily.prefix',{prompt:t('daily.q'+idx)});
}
window.renderDailyPrompt=renderDailyPrompt;
function renderMe(){
  const p=state.profile;
  const showOwnPhoto=(p.avatarStatus==='pending'||p.avatarStatus==='approved')?p.avatarUrl:'';
  document.getElementById('meAvatar').innerHTML=avatarInner(p.avatar,showOwnPhoto);
  const avStEl=document.getElementById('meAvatarStatus');
  if(avStEl){
    if(p.avatarStatus==='pending'){avStEl.textContent=t('avatar.status_pending');avStEl.className='me-av-status pending';avStEl.style.display='inline-block';}
    else if(p.avatarStatus==='rejected'){avStEl.textContent=t('avatar.status_rejected');avStEl.className='me-av-status rejected';avStEl.style.display='inline-block';}
    else{avStEl.style.display='none';}
  }
  document.getElementById('meName').innerHTML=esc(te('name',p.name))+gTag(p.gender);
  document.getElementById('meMeta').innerHTML=`<span>${esc(te('city',p.city))}</span> · ${esc(te('target_only',p.targetGender||''))}`;
  const bioEl=document.getElementById('meBio');
  if(bioEl){bioEl.textContent=p.bio||'';bioEl.style.display=p.bio?'':'none';}
  const greets=state.greets||{received:[],sent:[],exchanged:[]};
  document.getElementById('statHeard').textContent=state.heardBy.length;
  document.getElementById('statResonance').textContent=(greets.received||[]).length;
  document.getElementById('statSignals').textContent=(greets.exchanged||[]).length;
  const bgEl=document.getElementById('blurGroup');
  if(bgEl)bgEl.innerHTML=state.heardBy.length?state.heardBy.slice(0,3).map(u=>`<div class="blur-av" style="background:${safeBg(u.bg)}">${avatarInner(u.avatar,u.avatarUrl)}</div>`).join(''):'<div class="blur-av" style="background:rgba(148,163,184,.18);color:var(--text-2);margin-left:0">?</div>';
  const tipEl=document.getElementById('meUsernameTip');
  if(tipEl)tipEl.style.display=tgUsername?'none':'block';
  renderDailyPrompt();
  const recBtn=document.getElementById('recBtn');
  if(!isRec){
    document.getElementById('myVoiceIcon').innerHTML=PLAY;
    document.getElementById('myWaveTrack').innerHTML=WH.map(h=>`<span class="w-bar" style="height:${h}px"></span>`).join('');
    document.getElementById('myVoiceTime').textContent=myDur?fmt(myDur):t('me.not_recorded');
    if(recBtn)recBtn.textContent=myDur?t('me.rec_rerecord'):t('me.rec_start');
  }else if(recBtn){
    recBtn.textContent=t('me.rec_stop');
  }
  const vStEl=document.getElementById('meVoiceStatus');
  if(vStEl){
    if(p.voiceStatus==='pending'){vStEl.textContent=t('voice.status_pending');vStEl.className='me-voice-status pending';vStEl.style.display='inline-block';}
    else if(p.voiceStatus==='rejected'){vStEl.textContent=t('voice.status_rejected');vStEl.className='me-voice-status rejected';vStEl.style.display='inline-block';}
    else{vStEl.style.display='none';}
  }
  const visToggle=document.getElementById('meVisToggle');
  const visRow=document.getElementById('meVisRow');
  const isVis=p.isVisible!==false;
  if(visToggle)visToggle.checked=isVis;
  if(visRow)visRow.classList.toggle('paused',!isVis);
}
function onToggleVisibility(inputEl){
  const nextVisible=!!(inputEl&&inputEl.checked);
  haptic('light');
  if(typeof window.ssSetVisibility==='function'){
    window.ssSetVisibility(nextVisible,inputEl);
  }else{
    state.profile.isVisible=nextVisible;
    save();renderMe();
    showToast(nextVisible?'me.matching_resumed_toast':'me.matching_paused_toast');
  }
}
function openHeardList(){
  haptic();
  const body=state.heardBy.length?state.heardBy.map(u=>`<div class="signal-row" style="cursor:default"><div class="avatar" style="background:${safeBg(u.bg)}">${avatarInner(u.avatar,u.avatarUrl)}</div><div class="signal-main"><div class="signal-top"><span class="m-user-name" data-i18n-user="1">${esc(te('name',u.name))}</span><span class="signal-time">${esc(u.time)}</span></div><div class="signal-preview">${esc(t('heard.row_desc'))}</div></div></div>`).join(''):`<div class="empty-hint">${esc(t('heard.empty'))}</div>`;
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">${esc(t('heard.title',{count:state.heardBy.length}))}</div>${body}`,false,()=>openHeardList());
}
const APP2_OK=1;
