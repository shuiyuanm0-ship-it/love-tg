function startMatch(){
  if(matching)return;if(!isAgeConfirmed())return openAgeModal();if(!state.setupDone)return openOnboardSheet();
  const pool=getPool();if(!pool.length)return showToast('match.empty_pool');
  matching=true;haptic('medium');const box=document.getElementById('orbitBox');box.classList.add('scanning');
  document.getElementById('coreTitle').textContent=t('match.scanning_title');
  document.getElementById('coreSub').textContent=t('match.scanning_sub',{gender:te('gender',state.profile.targetGender)});
  setTimeout(()=>{matching=false;box.classList.remove('scanning');document.getElementById('coreTitle').textContent=t('planet.core_title');document.getElementById('coreSub').textContent=t('planet.core_sub');const pk=pool[Math.floor(Math.random()*pool.length)];haptic('success');openSoulCard(pk,false);},850);
}
function openVoiceBlindBox(){
  if(!isAgeConfirmed())return openAgeModal();if(!state.setupDone)return openOnboardSheet();
  const tgG=state.profile.targetGender,pool=SOULS.filter(s=>!state.blocked.includes(s.id)&&(!tgG||s.gender===tgG));
  if(!pool.length)return showToast('match.empty_pool');
  haptic('medium');openSoulCard(pool[Math.floor(Math.random()*pool.length)],true);
}
function openSoulById(id,bl){const s=SOULS.find(x=>x.id===id);if(s){haptic();openSoulCard(s,bl);}}
function renderCardHeartBtn(s){
  const gs=getGreetStateForPeer(s&&s.tgId);
  if(gs.status==='exchanged')return `<button class="btn-primary btn-heart exchanged" id="cardHeartBtn" onclick="onCardExchangedClick()">❤️ <span>${esc(t('greet.exchanged'))}</span></button>`;
  if(gs.status==='sent')return `<button class="btn-primary btn-heart sent" id="cardHeartBtn" disabled>🤍 <span>${esc(t('greet.sent'))}</span></button>`;
  if(gs.status==='received')return `<button class="btn-primary btn-heart" id="cardHeartBtn" onclick="onCardAcceptGreet(${Number(gs.item.id)})">❤️ <span>${esc(t('greet.accept_heart'))}</span></button>`;
  return `<button class="btn-primary btn-heart" id="cardHeartBtn" onclick="onSendHeartGreet()">❤️ <span>${esc(t('greet.send_heart'))}</span></button>`;
}
function formatCardBio(s){
  const rawBio=s&&typeof s.bio==='string'?s.bio.trim():'';
  if(rawBio)return {text:t('card.quote_wrap',{text:rawBio}),isUser:true};
  return {text:t('card.default_quote'),isUser:false};
}
function openSoulCard(s,bl){
  activeSoul=s;isBlind=!!bl;stopAll();
  const bars=WH.map((h,i)=>`<span class="w-bar" style="height:${h}px;animation-delay:${(i%5)*.08}s"></span>`).join('');
  const nameHtml=isBlind
    ?esc(t('card.blind_name',{gender:te('gender',s.gender)}))
    :`<span data-i18n-user="1">${esc(te('name',s.name))}</span>${gTag(s.gender)}`;
  const bioInfo=isBlind?{text:t('card.blind_hint'),isUser:false}:formatCardBio(s);
  const actionsHtml=isBlind
    ?`<button class="btn-secondary" onclick="openVoiceBlindBox()">${esc(t('card.change_voice'))}</button><button class="btn-primary" onclick="revealBlind()">${esc(t('card.reveal_soul'))}</button>`
    :`<button class="btn-secondary" onclick="closeModal();setTimeout(startMatch,160)">${esc(t('card.next_one'))}</button>${renderCardHeartBtn(s)}`;
  const hasVoice=!!(s&&(s.voicePath||s.voiceUrl));
  const voiceSecDisp=hasVoice?fmt(s.sec):esc(t('card.no_voice'));
  openModal(`<div class="handle"></div><div class="sheet-top-left"><button class="sheet-report" onclick="openReportSheet()">${esc(t('report.btn'))}</button><button class="sheet-block" onclick="confirmBlockActiveSoul()">${esc(t('block.btn'))}</button></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="match-hero"><div class="avatar-badge-wrap"><div class="avatar-xl ${isBlind?'avatar-blur':''}" id="cardAv" style="background:${safeBg(s.bg)};margin-bottom:0">${avatarInner(s.avatar,s.avatarUrl)}</div></div><div class="match-name" id="cardNm">${nameHtml}</div><div class="match-sub">${esc(te('city',s.city))} · ${esc(te('mood',s.planet))}</div><div class="voice-player" id="soulVP" data-sec="${hasVoice?esc(s.sec):0}" onclick="toggleSoulVoice()"><div class="play-btn">${PLAY}</div><div class="wave-track">${bars}</div><span class="voice-time">${voiceSecDisp}</span></div><div class="match-quote" id="cardQt"${bioInfo.isUser?' data-i18n-user="1"':''}>${esc(bioInfo.text)}</div><div class="sheet-actions" id="cardAc">${actionsHtml}</div></div>`,false,()=>{if(activeSoul)openSoulCard(activeSoul,isBlind);});
}
function confirmBlockActiveSoul(){
  if(!activeSoul)return;
  confirmBlockUser(activeSoul.id,activeSoul.tgId,activeSoul.name);
}
function openReportSheet(){
  if(!activeSoul)return;stopAll();haptic();
  const keys=['report.r0','report.r1','report.r2','report.r3'];
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">${esc(t('report.title',{name:te('name',activeSoul.name)}))}</div><div class="report-note">${esc(t('report.note'))}</div><div class="ice-list">${keys.map((k,i)=>`<button class="ice-item" onclick="submitReport(${i})">${esc(t(k))}</button>`).join('')}</div><button class="btn-secondary" onclick="confirmBlockActiveSoul()">${esc(t('block.direct_btn'))}</button>`,false,()=>{if(activeSoul)openReportSheet();});
}
function submitReport(i){
  if(!activeSoul)return;haptic('success');
  if(!state.blocked.includes(activeSoul.id))state.blocked.push(activeSoul.id);
  if(state.greets&&activeSoul.tgId){
    const tid=Number(activeSoul.tgId);
    state.greets.received=(state.greets.received||[]).filter(g=>!(g&&g.peer&&Number(g.peer.tg_id)===tid));
    state.greets.sent=(state.greets.sent||[]).filter(g=>!(g&&g.peer&&Number(g.peer.tg_id)===tid));
    state.greets.exchanged=(state.greets.exchanged||[]).filter(g=>!(g&&g.peer&&Number(g.peer.tg_id)===tid));
  }
  save();renderOrbit();renderSignals();closeModal();
  showToast(i===3?'report.muted_toast':'report.done_toast');
}
function toggleSoulVoice(){const el=document.getElementById('soulVP');if(activeSoul&&el)playVoice('s_'+activeSoul.id,el,activeSoul.sec,null,null);}
function revealBlind(){
  if(!activeSoul)return;haptic('success');isBlind=false;
  const av=document.getElementById('cardAv');if(av)av.classList.remove('avatar-blur');
  document.getElementById('cardNm').innerHTML=`<span data-i18n-user="1">${esc(te('name',activeSoul.name))}</span>${gTag(activeSoul.gender)}`;
  const bioInfo=formatCardBio(activeSoul);
  const qt=document.getElementById('cardQt');
  if(qt){
    qt.textContent=bioInfo.text;
    if(bioInfo.isUser)qt.setAttribute('data-i18n-user','1');
    else qt.removeAttribute('data-i18n-user');
  }
  document.getElementById('cardAc').innerHTML=`<button class="btn-secondary" onclick="openVoiceBlindBox()">${esc(t('card.draw_again'))}</button>${renderCardHeartBtn(activeSoul)}`;
}
async function onSendHeartGreet(){
  if(!activeSoul)return;
  const btn=document.getElementById('cardHeartBtn');
  if(btn)btn.disabled=true;
  if(typeof window.ssSendGreet==='function'){
    const ok=await window.ssSendGreet(activeSoul);
    if(ok&&activeSoul){
      const ac=document.getElementById('cardAc');
      if(ac){
        const curBtn=document.getElementById('cardHeartBtn');
        if(curBtn)curBtn.outerHTML=renderCardHeartBtn(activeSoul);
      }
    }else if(btn){
      btn.disabled=false;
    }
  }else{
    showToast('tg.open_in_tg');
    if(btn)btn.disabled=false;
  }
}
async function onCardAcceptGreet(greetId){
  await onRespondGreet(greetId,'accept');
  if(activeSoul){
    const curBtn=document.getElementById('cardHeartBtn');
    if(curBtn)curBtn.outerHTML=renderCardHeartBtn(activeSoul);
  }
}
function onCardExchangedClick(){
  if(!activeSoul)return;
  const gs=getGreetStateForPeer(activeSoul.tgId);
  const uname=gs.item&&(gs.item.tg_username||(gs.item.peer&&gs.item.peer.tg_username));
  if(uname){
    openTelegramUser(uname);
  }else{
    closeModal();
    switchTab('signals');
    showToast('greet.peer_no_username');
  }
}
async function onRespondGreet(greetId,decision){
  if(typeof window.ssRespondGreet==='function'){
    await window.ssRespondGreet(greetId,decision);
  }else{
    showToast('tg.open_in_tg');
  }
}
function openGreetPeerCard(tgId){
  const tid=Number(tgId);
  if(!Number.isFinite(tid)||tid<=0)return;
  const existing=SOULS.find(x=>Number(x.tgId)===tid);
  if(existing){haptic();openSoulCard(existing,false);return;}
  const greets=state.greets||{};
  const all=[...(greets.received||[]),...(greets.sent||[]),...(greets.exchanged||[])];
  const hit=all.find(g=>g&&g.peer&&Number(g.peer.tg_id)===tid);
  if(!hit||!hit.peer)return;
  const p=hit.peer;
  const soulObj={
    id:'tg_'+tid,tgId:tid,name:p.name||t('common.soul_num',{num:String(tid).slice(-4)}),gender:p.gender||'',
    avatar:p.avatar||'🦊',avatarUrl:p.avatar_url||null,bg:p.bg||DEF_BG,planet:p.mood||'同频灵魂',city:p.city||'仰光',
    sec:p.voice_sec||6,voiceUrl:null,voicePath:p.voice_path||null,
    voiceStatus:p.voice_path?'approved':null,
    bio:p.bio||''
  };
  if(soulObj.voicePath&&typeof window.ssSignVoice==='function'){
    window.ssSignVoice(soulObj.voicePath).then(u=>{if(u)soulObj.voiceUrl=u;}).catch(()=>{});
  }
  haptic();openSoulCard(soulObj,false);
}
function stopMyRecord(){
  if(!isRec)return;isRec=false;clearInterval(recTick);recTick=null;
  if(rec&&rec.state!=='inactive')try{rec.stop();}catch(e){}
  if(audioCtx)try{audioCtx.close();}catch(e){} audioCtx=null;analyser=null;
  const pl=document.getElementById('myVoicePlayer'),btn=document.getElementById('recBtn'),st=document.getElementById('recStatus');
  if(pl)pl.classList.remove('recording');if(st)st.classList.remove('show');
  if(btn){btn.textContent=myDur?t('me.rec_rerecord'):t('me.rec_start');btn.classList.remove('rec-on');}
  document.getElementById('myVoiceIcon').innerHTML=PLAY;document.getElementById('myWaveTrack').innerHTML=WH.map(h=>`<span class="w-bar" style="height:${h}px"></span>`).join('');document.getElementById('myVoiceTime').textContent=myDur?fmt(myDur):t('me.not_recorded');
}
async function toggleMyRecord(){
  haptic('medium');if(isRec)return stopMyRecord();stopAll();
  if(!window.MediaRecorder)return showToast('voice.rec_unsupported_env');
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return showToast('voice.rec_unsupported');
  try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){if(!audioCtx||audioCtx.state==='closed')audioCtx=new AC();if(audioCtx.resume)audioCtx.resume().catch(()=>{});}}catch(e){audioCtx=null;}
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});chunks=[];const mime=pickRecMime();rec=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);
    rec.ondataavailable=e=>{if(e.data.size>0)chunks.push(e.data);};
    rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(!chunks.length)return;const actualMime=rec.mimeType||mime||'audio/webm';if(myUrl)URL.revokeObjectURL(myUrl);myUrl=URL.createObjectURL(new Blob(chunks,{type:actualMime}));myDur=Math.max(1,Math.round((Date.now()-recTs)/1000));document.getElementById('myVoiceTime').textContent=fmt(myDur);document.getElementById('recBtn').textContent=t('me.rec_rerecord');showToast('voice.rec_done');};
    try{if(audioCtx){analyser=audioCtx.createAnalyser();analyser.fftSize=64;audioCtx.createMediaStreamSource(stream).connect(analyser);}else analyser=null;}catch(e){analyser=null;}
    recTs=Date.now();rec.start();isRec=true;
    const pl=document.getElementById('myVoicePlayer'),btn=document.getElementById('recBtn'),st=document.getElementById('recStatus');
    pl.classList.add('recording');st.classList.add('show');btn.textContent=t('me.rec_stop');btn.classList.add('rec-on');document.getElementById('myVoiceIcon').innerHTML=STOP_SQ;
    const bars=[...document.querySelectorAll('#myWaveTrack .w-bar')],freq=analyser?new Uint8Array(analyser.frequencyBinCount):null;
    recTick=setInterval(()=>{const sec=(Date.now()-recTs)/1000;document.getElementById('myVoiceTime').textContent=fmt(sec);if(analyser&&freq)analyser.getByteFrequencyData(freq);bars.forEach((b,i)=>{const v=freq?freq[i%freq.length]/255:0;const idle=6+Math.abs(Math.sin(sec*6+i*.7))*9;b.style.height=Math.min(27,Math.max(idle,6+v*24)).toFixed(0)+'px';});if(sec>=15)stopMyRecord();},85);
  }catch(e){if(audioCtx){try{audioCtx.close();}catch(_){}audioCtx=null;}showToast('voice.mic_denied');}
}
function onMyVoiceClick(){if(isRec)return stopMyRecord();if(!myUrl||!myDur)return toggleMyRecord();const el=document.getElementById('myVoicePlayer');if(el)playVoice('my',el,myDur,null,myUrl);}
function openMoodSheet(){
  haptic();
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">${esc(t('mood.title'))}</div><div class="chip-wrap" style="margin-bottom:8px">${MOODS.map((m,i)=>`<button class="chip ${m===state.profile.mood?'on':''}" style="padding:9px 15px;font-size:13px" onclick="setMood(${i})">${esc(te('mood',m))}</button>`).join('')}</div>`,false,()=>openMoodSheet());
}
function setMood(i){haptic();state.profile.mood=MOODS[i];save();renderHeader();renderMe();closeModal();showToast('mood.changed_toast');}
let eAv='',eGen='男生',eTgt='女生',eAvPreview='',eAvClear=false,eAvUploading=false;
const MAX_AVATAR_RAW_BYTES=2*1024*1024;
function cropAvatarToJpegBlob(file){
  return new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(file);
    const img=new Image();
    img.onload=()=>{
      URL.revokeObjectURL(url);
      try{
        const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
        if(!w||!h)return reject(new Error('bad_dimensions'));
        const side=Math.min(w,h),sx=Math.floor((w-side)/2),sy=Math.floor((h-side)/2);
        const canvas=document.createElement('canvas');
        canvas.width=512;canvas.height=512;
        const ctx=canvas.getContext('2d');
        ctx.drawImage(img,sx,sy,side,side,0,0,512,512);
        canvas.toBlob(b=>b?resolve(b):reject(new Error('to_blob_failed')),'image/jpeg',0.85);
      }catch(err){reject(err);}
    };
    img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('load_failed'));};
    img.src=url;
  });
}
function getEditAvDisplayUrl(){
  if(eAvClear)return '';
  if(eAvPreview)return eAvPreview;
  const p=state.profile;
  return (p.avatarStatus==='pending'||p.avatarStatus==='approved')?p.avatarUrl:'';
}
function getEditAvHintKey(){
  if(eAvUploading)return 'avatar.uploading';
  if(eAvClear)return 'avatar.removed_hint';
  const st=state.profile.avatarStatus;
  if(st==='pending')return 'avatar.status_pending';
  if(st==='rejected')return 'avatar.status_rejected';
  if(st==='approved'&&state.profile.avatarUrl)return 'avatar.status_approved';
  return 'avatar.format_hint';
}
function refreshEditAvUI(){
  const pre=document.getElementById('editAvPreview');
  const hint=document.getElementById('editAvHint');
  const clr=document.getElementById('editAvClearBtn');
  const dispUrl=getEditAvDisplayUrl();
  if(pre)pre.innerHTML=avatarInner(eAv,dispUrl);
  if(hint)hint.textContent=t(getEditAvHintKey());
  if(clr)clr.style.display=dispUrl?'inline-flex':'none';
}
async function onAvatarFilePick(input){
  const file=input&&input.files&&input.files[0];
  if(input)input.value='';
  if(!file)return;
  if(!file.type||!file.type.startsWith('image/'))return showToast('avatar.err_not_image');
  if(file.size>MAX_AVATAR_RAW_BYTES)return showToast('avatar.err_too_large');
  if(eAvUploading)return;
  haptic('light');
  let blob;
  try{blob=await cropAvatarToJpegBlob(file);}
  catch(e){return showToast('avatar.err_process');}
  if(eAvPreview&&eAvPreview.startsWith('blob:'))URL.revokeObjectURL(eAvPreview);
  eAvPreview=URL.createObjectURL(blob);
  eAvClear=false;
  eAvUploading=true;
  refreshEditAvUI();
  if(typeof window.ssUploadAvatar==='function'){
    const res=await window.ssUploadAvatar(blob,eAvPreview);
    eAvUploading=false;
    if(!res||!res.ok){
      if(eAvPreview&&eAvPreview.startsWith('blob:'))URL.revokeObjectURL(eAvPreview);
      eAvPreview='';
    }
    refreshEditAvUI();
  }else{
    eAvUploading=false;
    state.profile.avatarUrl=eAvPreview;
    state.profile.avatarStatus='pending';
    refreshEditAvUI();renderMe();
    showToast('avatar.preview_only');
  }
}
function clearEditAvatarPhoto(){
  haptic();
  if(eAvPreview&&eAvPreview.startsWith('blob:'))URL.revokeObjectURL(eAvPreview);
  eAvPreview='';
  eAvClear=true;
  refreshEditAvUI();
}
function renderEditModal(draft){
  const dispUrl=getEditAvDisplayUrl();
  const translatedCity=te('city',state.profile.city);
  const nameVal=draft&&draft.name!==undefined?draft.name:te('name',state.profile.name);
  const cityVal=draft&&draft.city!==undefined?draft.city:translatedCity;
  const bioVal=draft&&draft.bio!==undefined?draft.bio:(state.profile.bio||'');
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">${esc(t('me.edit_profile'))}</div><div class="field"><label>${esc(t('avatar.photo_label'))}</label><div class="av-edit-row"><div class="av-edit-preview" id="editAvPreview" style="background:${DEF_BG}">${avatarInner(eAv,dispUrl)}</div><div class="av-edit-info"><div class="av-edit-btns"><button type="button" class="av-edit-btn primary" onclick="document.getElementById('avatarFileInput').click()">${esc(t('avatar.upload_btn'))}</button><button type="button" class="av-edit-btn" id="editAvClearBtn" style="display:${dispUrl?'inline-flex':'none'}" onclick="clearEditAvatarPhoto()">${esc(t('avatar.use_emoji_btn'))}</button></div><div class="av-edit-hint" id="editAvHint">${esc(t(getEditAvHintKey()))}</div><input type="file" id="avatarFileInput" accept="image/*" style="display:none" onchange="onAvatarFilePick(this)" /></div></div></div><div class="field"><label>${esc(t('avatar.emoji_label'))}</label><div class="chip-wrap">${AVATARS.map((a,i)=>`<button class="chip ${a===eAv?'on':''}" style="font-size:18px" onclick="pickAv(${i},this)">${a}</button>`).join('')}</div></div><div class="field"><label>${esc(t('edit.gender_label'))}</label><div class="chip-wrap">${GENDERS.map((g,i)=>`<button class="chip ${g===eGen?'on':''}" onclick="pickGen(${i},this)">${esc(te('gender',g))}</button>`).join('')}</div></div><div class="field"><label>${esc(t('edit.target_label'))}</label><div class="chip-wrap">${GENDERS.map((g,i)=>`<button class="chip ${g===eTgt?'on':''}" onclick="pickTgt(${i},this)">${esc(te('target_only',g))}</button>`).join('')}</div></div><div class="field"><label>${esc(t('edit.name_label'))}</label><input class="input" id="fName" value="${esc(nameVal)}" maxlength="16" /></div><div class="field"><label>${esc(t('edit.city_label'))}</label><input class="input" id="fCity" value="${esc(cityVal)}" maxlength="14" /></div><div class="field"><label>${esc(t('edit.bio_label'))}</label><textarea class="textarea" id="fBio" maxlength="60" placeholder="${esc(t('edit.bio_placeholder'))}">${esc(bioVal)}</textarea></div><button class="btn-primary" onclick="saveEdit()">${esc(t('common.save'))}</button>`,false,()=>{
    const fName=document.getElementById('fName');
    const fCity=document.getElementById('fCity');
    const fBio=document.getElementById('fBio');
    const curCity=fCity?fCity.value:'';
    const nextCity=(curCity&&curCity!==translatedCity)?curCity:te('city',state.profile.city);
    renderEditModal({
      name:fName?fName.value:nameVal,
      city:nextCity,
      bio:fBio?fBio.value:bioVal
    });
  });
}
function openEditSheet(){
  haptic();eAv=state.profile.avatar;eGen=state.profile.gender||'男生';eTgt=state.profile.targetGender||'女生';eAvClear=false;eAvUploading=false;
  if(eAvPreview&&eAvPreview.startsWith('blob:'))URL.revokeObjectURL(eAvPreview);
  eAvPreview='';
  renderEditModal();
}
function pickAv(i,el){eAv=AVATARS[i];el.parentElement.querySelectorAll('.chip').forEach(c=>c.classList.remove('on'));el.classList.add('on');refreshEditAvUI();}
function pickGen(i,el){eGen=GENDERS[i];el.parentElement.querySelectorAll('.chip').forEach(c=>c.classList.remove('on'));el.classList.add('on');}
function pickTgt(i,el){eTgt=GENDERS[i];el.parentElement.querySelectorAll('.chip').forEach(c=>c.classList.remove('on'));el.classList.add('on');}
function saveEdit(){
  state.profile.avatar=eAv;
  if(eAvClear){state.profile.avatarPath='';state.profile.avatarStatus='none';state.profile.avatarUrl='';window._ssClearAvatarPending=true;}
  state.profile.gender=eGen;state.profile.targetGender=eTgt;
  const rawName=document.getElementById('fName').value.trim();
  state.profile.name=(!rawName||rawName===t('common.default_name'))?tgName:rawName;
  const rawCity=document.getElementById('fCity').value.trim();
  const c=(typeof window.ssNormalizeCity==='function'?window.ssNormalizeCity(rawCity):rawCity)||'仰光';
  state.profile.city=c;state.region=c;state.profile.bio=document.getElementById('fBio').value.trim();
  save();renderRegion();renderOrbit();renderSignals();renderMe();closeModal();showToast('edit.saved_toast');
}
renderHeader();renderRegion();renderOrbit();renderSignals();renderMe();
if(!isAgeConfirmed())openAgeModal();
else if(!state.setupDone)openOnboardSheet();
