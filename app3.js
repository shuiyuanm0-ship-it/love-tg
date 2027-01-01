function startMatch(){
  if(matching)return;if(!isAgeConfirmed())return openAgeModal();if(!state.setupDone)return openOnboardSheet();
  const pool=getPool();if(!pool.length)return showToast('暂时还没有其他声音，先去录好你的声音名片吧');
  matching=true;haptic('medium');const box=document.getElementById('orbitBox');box.classList.add('scanning');document.getElementById('coreTitle').textContent='搜寻中';document.getElementById('coreSub').textContent=`正在找${state.profile.targetGender}`;
  setTimeout(()=>{matching=false;box.classList.remove('scanning');document.getElementById('coreTitle').textContent='灵魂匹配';document.getElementById('coreSub').textContent='寻找同频的人';const pk=pool[Math.floor(Math.random()*pool.length)];haptic('success');openSoulCard(pk,false);},850);
}
function openVoiceBlindBox(){
  if(!isAgeConfirmed())return openAgeModal();if(!state.setupDone)return openOnboardSheet();
  const tgG=state.profile.targetGender,pool=SOULS.filter(s=>!state.blocked.includes(s.id)&&(!tgG||s.gender===tgG));
  if(!pool.length)return showToast('暂时还没有其他声音，先去录好你的声音名片吧');
  haptic('medium');openSoulCard(pool[Math.floor(Math.random()*pool.length)],true);
}
function openSoulById(id,bl){const s=SOULS.find(x=>x.id===id);if(s){haptic();openSoulCard(s,bl);}}
function renderCardHeartBtn(s){
  const gs=getGreetStateForPeer(s&&s.tgId);
  if(gs.status==='exchanged')return '<button class="btn-primary btn-heart exchanged" id="cardHeartBtn" onclick="onCardExchangedClick()">❤️ <span>已交换</span></button>';
  if(gs.status==='sent')return '<button class="btn-primary btn-heart sent" id="cardHeartBtn" disabled>🤍 <span>已发送爱心</span></button>';
  if(gs.status==='received')return `<button class="btn-primary btn-heart" id="cardHeartBtn" onclick="onCardAcceptGreet(${Number(gs.item.id)})">❤️ <span>同意爱心</span></button>`;
  return '<button class="btn-primary btn-heart" id="cardHeartBtn" onclick="onSendHeartGreet()">❤️ <span>发送爱心</span></button>';
}
function openSoulCard(s,bl){
  activeSoul=s;isBlind=!!bl;stopAll();
  const tl=(s.tags||[]).map(t=>`<span class="${state.profile.tags.includes(t)?'hit':''}">${esc(t)}</span>`).join(' · '),bars=WH.map((h,i)=>`<span class="w-bar" style="height:${h}px;animation-delay:${(i%5)*.08}s"></span>`).join('');
  openModal(`<div class="handle"></div><div class="sheet-top-left"><button class="sheet-report" onclick="openReportSheet()">举报</button><button class="sheet-block" onclick="confirmBlockActiveSoul()">拉黑</button></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="match-hero"><div class="avatar-badge-wrap"><div class="avatar-xl ${isBlind?'avatar-blur':''}" id="cardAv" style="background:${safeBg(s.bg)};margin-bottom:0">${avatarInner(s.avatar,s.avatarUrl)}</div></div><div class="match-name" id="cardNm">${isBlind?'声音盲盒 · 神秘'+esc(s.gender):esc(s.name)+gTag(s.gender)}</div><div class="match-sub">${esc(s.city)} · ${esc(s.planet)}</div><div class="match-tags">${tl}</div><div class="voice-player" id="soulVP" data-sec="${esc(s.sec)}" onclick="toggleSoulVoice()"><div class="play-btn">${PLAY}</div><div class="wave-track">${bars}</div><span class="voice-time">${fmt(s.sec)}</span></div><div class="voice-caption" id="soulVC">${esc(s.voiceText)}</div><div class="match-quote" id="cardQt">${isBlind?'先点上方语音条听听 Ta 的声音，心动再揭晓':'“'+esc(s.quote)+'”'}</div><div class="sheet-actions" id="cardAc">${isBlind?'<button class="btn-secondary" onclick="openVoiceBlindBox()">换个声音</button><button class="btn-primary" onclick="revealBlind()">揭晓灵魂</button>':'<button class="btn-secondary" onclick="closeModal();setTimeout(startMatch,160)">换一个</button>'+renderCardHeartBtn(s)}</div></div>`);
}
function confirmBlockActiveSoul(){
  if(!activeSoul)return;
  confirmBlockUser(activeSoul.id,activeSoul.tgId,activeSoul.name);
}
function openReportSheet(){
  if(!activeSoul)return;stopAll();haptic();
  const rs=['广告引流 / 留联系方式','色情低俗或违规语音','诈骗或骚扰行为','不感兴趣（不再推荐）'];
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">举报或拉黑 ${esc(activeSoul.name)}</div><div class="report-note">举报后将自动拉黑对方，对方不会知道</div><div class="ice-list">${rs.map((r,i)=>`<button class="ice-item" onclick="submitReport(${i})">${esc(r)}</button>`).join('')}</div><button class="btn-secondary" onclick="confirmBlockActiveSoul()">直接拉黑</button>`);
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
  showToast(i===3?'已屏蔽，不再向你推荐':'已提交举报并自动屏蔽对方');
}
function toggleSoulVoice(){const el=document.getElementById('soulVP'),cap=document.getElementById('soulVC');if(activeSoul&&el)playVoice('s_'+activeSoul.id,el,activeSoul.sec,cap,null);}
function revealBlind(){if(!activeSoul)return;haptic('success');isBlind=false;const av=document.getElementById('cardAv');if(av)av.classList.remove('avatar-blur');document.getElementById('cardNm').innerHTML=esc(activeSoul.name)+gTag(activeSoul.gender);document.getElementById('cardQt').textContent='“'+activeSoul.quote+'”';document.getElementById('cardAc').innerHTML='<button class="btn-secondary" onclick="openVoiceBlindBox()">再抽一个</button>'+renderCardHeartBtn(activeSoul);}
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
    showToast('请在 Telegram 里打开 SoulSpace 才能使用完整功能');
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
    showToast('对方暂未设置 Telegram 用户名');
  }
}
async function onRespondGreet(greetId,decision){
  if(typeof window.ssRespondGreet==='function'){
    await window.ssRespondGreet(greetId,decision);
  }else{
    showToast('请在 Telegram 里打开 SoulSpace 才能使用完整功能');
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
    id:'tg_'+tid,tgId:tid,name:p.name||('灵魂 '+String(tid).slice(-4)),gender:p.gender||'',
    avatar:p.avatar||'🦊',avatarUrl:p.avatar_url||null,bg:p.bg||DEF_BG,planet:p.mood||'同频灵魂',city:p.city||'仰光',
    cats:['night','game'],sec:p.voice_sec||6,voiceUrl:null,voicePath:p.voice_path||null,
    voiceStatus:p.voice_path?'approved':null,
    voiceText:p.bio?`“${p.bio}”`:'“点上方语音条听听我的声音吧。”',
    quote:p.bio||'随缘找个同频的人聊聊天。',
    tags:(Array.isArray(p.tags)&&p.tags.length)?p.tags:['深夜聊天']
  };
  haptic();openSoulCard(soulObj,false);
}
function stopMyRecord(){
  if(!isRec)return;isRec=false;clearInterval(recTick);recTick=null;
  if(rec&&rec.state!=='inactive')try{rec.stop();}catch(e){}
  if(audioCtx)try{audioCtx.close();}catch(e){} audioCtx=null;analyser=null;
  const pl=document.getElementById('myVoicePlayer'),btn=document.getElementById('recBtn'),st=document.getElementById('recStatus');
  if(pl)pl.classList.remove('recording');if(st)st.classList.remove('show');
  if(btn){btn.textContent=myDur?'重新录制':'录制一段';btn.classList.remove('rec-on');}
  document.getElementById('myVoiceIcon').innerHTML=PLAY;document.getElementById('myWaveTrack').innerHTML=WH.map(h=>`<span class="w-bar" style="height:${h}px"></span>`).join('');document.getElementById('myVoiceTime').textContent=myDur?fmt(myDur):'未录制';
}
async function toggleMyRecord(){
  haptic('medium');if(isRec)return stopMyRecord();stopAll();
  if(!window.MediaRecorder)return showToast('当前环境暂不支持录音，请换浏览器或在 Telegram 里打开');
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return showToast('当前环境暂不支持录音');
  try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){if(!audioCtx||audioCtx.state==='closed')audioCtx=new AC();if(audioCtx.resume)audioCtx.resume().catch(()=>{});}}catch(e){audioCtx=null;}
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});chunks=[];const mime=pickRecMime();rec=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);
    rec.ondataavailable=e=>{if(e.data.size>0)chunks.push(e.data);};
    rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(!chunks.length)return;const actualMime=rec.mimeType||mime||'audio/webm';if(myUrl)URL.revokeObjectURL(myUrl);myUrl=URL.createObjectURL(new Blob(chunks,{type:actualMime}));myDur=Math.max(1,Math.round((Date.now()-recTs)/1000));document.getElementById('myVoiceTime').textContent=fmt(myDur);document.getElementById('recBtn').textContent='重新录制';showToast('录制完成，点击语音条试听');};
    try{if(audioCtx){analyser=audioCtx.createAnalyser();analyser.fftSize=64;audioCtx.createMediaStreamSource(stream).connect(analyser);}else analyser=null;}catch(e){analyser=null;}
    recTs=Date.now();rec.start();isRec=true;
    const pl=document.getElementById('myVoicePlayer'),btn=document.getElementById('recBtn'),st=document.getElementById('recStatus');
    pl.classList.add('recording');st.classList.add('show');btn.textContent='停止录制';btn.classList.add('rec-on');document.getElementById('myVoiceIcon').innerHTML=STOP_SQ;
    const bars=[...document.querySelectorAll('#myWaveTrack .w-bar')],freq=analyser?new Uint8Array(analyser.frequencyBinCount):null;
    recTick=setInterval(()=>{const sec=(Date.now()-recTs)/1000;document.getElementById('myVoiceTime').textContent=fmt(sec);if(analyser&&freq)analyser.getByteFrequencyData(freq);bars.forEach((b,i)=>{const v=freq?freq[i%freq.length]/255:0;const idle=6+Math.abs(Math.sin(sec*6+i*.7))*9;b.style.height=Math.min(27,Math.max(idle,6+v*24)).toFixed(0)+'px';});if(sec>=15)stopMyRecord();},85);
  }catch(e){if(audioCtx){try{audioCtx.close();}catch(_){}audioCtx=null;}showToast('请允许麦克风权限后再录制');}
}
function onMyVoiceClick(){if(isRec)return stopMyRecord();if(!myUrl||!myDur)return toggleMyRecord();const el=document.getElementById('myVoicePlayer');if(el)playVoice('my',el,myDur,null,myUrl);}
function openMoodSheet(){haptic();openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">此刻状态</div><div class="chip-wrap" style="margin-bottom:8px">${MOODS.map((m,i)=>`<button class="chip ${m===state.profile.mood?'on':''}" style="padding:9px 15px;font-size:13px" onclick="setMood(${i})">${m}</button>`).join('')}</div>`);}
function setMood(i){haptic();state.profile.mood=MOODS[i];save();renderHeader();renderMe();closeModal();showToast('状态已切换');}
let eAv='',eGen='男生',eTgt='女生',eTags=[],eAvPreview='',eAvClear=false,eAvUploading=false;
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
function getEditAvHintText(){
  if(eAvUploading)return '正在上传头像...';
  if(eAvClear)return '已移除照片，将使用虚拟头像';
  const st=state.profile.avatarStatus;
  if(st==='pending')return '头像审核中，通过后他人可见';
  if(st==='rejected')return '头像未通过审核，请重新上传';
  if(st==='approved'&&state.profile.avatarUrl)return '自定义头像已通过审核';
  return '支持 JPG/PNG/WebP，原图不超过 2MB';
}
function refreshEditAvUI(){
  const pre=document.getElementById('editAvPreview');
  const hint=document.getElementById('editAvHint');
  const clr=document.getElementById('editAvClearBtn');
  const dispUrl=getEditAvDisplayUrl();
  if(pre)pre.innerHTML=avatarInner(eAv,dispUrl);
  if(hint)hint.textContent=(typeof window.ssT==='function')?window.ssT(getEditAvHintText()):getEditAvHintText();
  if(clr)clr.style.display=dispUrl?'inline-flex':'none';
}
async function onAvatarFilePick(input){
  const file=input&&input.files&&input.files[0];
  if(input)input.value='';
  if(!file)return;
  if(!file.type||!file.type.startsWith('image/'))return showToast('请选择图片文件');
  if(file.size>MAX_AVATAR_RAW_BYTES)return showToast('图片不能超过 2MB，请重新选择');
  if(eAvUploading)return;
  haptic('light');
  let blob;
  try{blob=await cropAvatarToJpegBlob(file);}
  catch(e){return showToast('图片处理失败，请换一张重试');}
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
    showToast('头像已预览（请在 Telegram 中打开以上传）');
  }
}
function clearEditAvatarPhoto(){
  haptic();
  if(eAvPreview&&eAvPreview.startsWith('blob:'))URL.revokeObjectURL(eAvPreview);
  eAvPreview='';
  eAvClear=true;
  refreshEditAvUI();
}
function openEditSheet(){
  haptic();eAv=state.profile.avatar;eGen=state.profile.gender||'男生';eTgt=state.profile.targetGender||'女生';eTags=[...state.profile.tags];eAvClear=false;eAvUploading=false;
  if(eAvPreview&&eAvPreview.startsWith('blob:'))URL.revokeObjectURL(eAvPreview);
  eAvPreview='';
  const dispUrl=getEditAvDisplayUrl();
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">编辑档案</div><div class="field"><label>照片头像</label><div class="av-edit-row"><div class="av-edit-preview" id="editAvPreview" style="background:${DEF_BG}">${avatarInner(eAv,dispUrl)}</div><div class="av-edit-info"><div class="av-edit-btns"><button type="button" class="av-edit-btn primary" onclick="document.getElementById('avatarFileInput').click()">上传照片</button><button type="button" class="av-edit-btn" id="editAvClearBtn" style="display:${dispUrl?'inline-flex':'none'}" onclick="clearEditAvatarPhoto()">使用虚拟头像</button></div><div class="av-edit-hint" id="editAvHint">${esc(getEditAvHintText())}</div><input type="file" id="avatarFileInput" accept="image/*" style="display:none" onchange="onAvatarFilePick(this)" /></div></div></div><div class="field"><label>虚拟头像</label><div class="chip-wrap">${AVATARS.map((a,i)=>`<button class="chip ${a===eAv?'on':''}" style="font-size:18px" onclick="pickAv(${i},this)">${a}</button>`).join('')}</div></div><div class="field"><label>我的性别（正式版注册后可设为锁定）</label><div class="chip-wrap">${GENDERS.map((g,i)=>`<button class="chip ${g===eGen?'on':''}" onclick="pickGen(${i},this)">${g}</button>`).join('')}</div></div><div class="field"><label>我想匹配</label><div class="chip-wrap">${GENDERS.map((g,i)=>`<button class="chip ${g===eTgt?'on':''}" onclick="pickTgt(${i},this)">只看${g}</button>`).join('')}</div></div><div class="field"><label>昵称</label><input class="input" id="fName" value="${esc(state.profile.name)}" maxlength="16" /></div><div class="field"><label>所在地区</label><input class="input" id="fCity" value="${esc(state.profile.city)}" maxlength="14" /></div><div class="field"><label>一句话简介</label><textarea class="textarea" id="fBio" maxlength="60">${esc(state.profile.bio)}</textarea></div><div class="field"><label>兴趣标签（最多 4 个）</label><div class="chip-wrap">${ALL_TAGS.map((t,i)=>`<button class="chip ${eTags.includes(t)?'on':''}" onclick="toggleETag(${i},this)">${t}</button>`).join('')}</div></div><button class="btn-primary" onclick="saveEdit()">保存</button>`);
}
function pickAv(i,el){eAv=AVATARS[i];el.parentElement.querySelectorAll('.chip').forEach(c=>c.classList.remove('on'));el.classList.add('on');refreshEditAvUI();}
function pickGen(i,el){eGen=GENDERS[i];el.parentElement.querySelectorAll('.chip').forEach(c=>c.classList.remove('on'));el.classList.add('on');}
function pickTgt(i,el){eTgt=GENDERS[i];el.parentElement.querySelectorAll('.chip').forEach(c=>c.classList.remove('on'));el.classList.add('on');}
function toggleETag(i,el){const t=ALL_TAGS[i];if(eTags.includes(t)){eTags=eTags.filter(x=>x!==t);el.classList.remove('on');}else if(eTags.length<4){eTags.push(t);el.classList.add('on');}}
function saveEdit(){state.profile.avatar=eAv;if(eAvClear){state.profile.avatarPath='';state.profile.avatarStatus='none';state.profile.avatarUrl='';window._ssClearAvatarPending=true;}state.profile.gender=eGen;state.profile.targetGender=eTgt;state.profile.name=document.getElementById('fName').value.trim()||tgName;const c=document.getElementById('fCity').value.trim()||'仰光';state.profile.city=c;state.region=c;state.profile.bio=document.getElementById('fBio').value.trim()||'随缘聊天。';state.profile.tags=eTags.length?eTags:['深夜聊天'];save();renderRegion();renderOrbit();renderSignals();renderMe();closeModal();showToast('档案已更新');}
renderHeader();renderRegion();renderOrbit();renderSignals();renderMe();
if(!isAgeConfirmed())openAgeModal();
else if(!state.setupDone)openOnboardSheet();
