function startMatch(){
  if(matching)return;if(!state.setupDone)return openOnboardSheet();
  const pool=getPool();if(!pool.length)return showToast(`当前暂无符合条件的${state.profile.targetGender}在线`);
  matching=true;haptic('medium');const box=document.getElementById('orbitBox');box.classList.add('scanning');document.getElementById('coreTitle').textContent='搜寻中';document.getElementById('coreSub').textContent=`正在找${state.profile.targetGender}`;
  setTimeout(()=>{matching=false;box.classList.remove('scanning');document.getElementById('coreTitle').textContent='灵魂匹配';document.getElementById('coreSub').textContent='寻找同频的人';const pk=pool[Math.floor(Math.random()*pool.length)];haptic('success');openSoulCard(pk,false);},850);
}
function openVoiceBlindBox(){
  if(!state.setupDone)return openOnboardSheet();
  const tgG=state.profile.targetGender,pool=SOULS.filter(s=>!state.blocked.includes(s.id)&&(!tgG||s.gender===tgG));
  if(!pool.length)return showToast(`暂时没有更多${tgG}声音了`);
  haptic('medium');openSoulCard(pool[Math.floor(Math.random()*pool.length)],true);
}
function openSoulById(id,bl){const s=SOULS.find(x=>x.id===id);if(s){haptic();openSoulCard(s,bl);}}
function openSoulCard(s,bl){
  activeSoul=s;isBlind=!!bl;stopAll();
  const tl=s.tags.map(t=>`<span class="${state.profile.tags.includes(t)?'hit':''}">${esc(t)}</span>`).join(' · '),bars=WH.map((h,i)=>`<span class="w-bar" style="height:${h}px;animation-delay:${(i%5)*.08}s"></span>`).join('');
  openModal(`<div class="handle"></div><button class="sheet-report" onclick="openReportSheet()">举报</button><button class="sheet-close" onclick="closeModal()">✕</button><div class="match-hero"><div class="avatar-badge-wrap"><div class="avatar-xl ${isBlind?'avatar-blur':''}" id="cardAv" style="background:${s.bg};margin-bottom:0">${s.avatar}</div><span class="match-pct">${s.match}% 契合</span></div><div class="match-name" id="cardNm">${isBlind?'声音盲盒 · 神秘'+esc(s.gender):esc(s.name)+gTag(s.gender)}</div><div class="match-sub">${esc(s.city)} · ${esc(s.planet)}</div><div class="match-tags">${tl}</div><div class="voice-player" id="soulVP" data-sec="${s.sec}" onclick="toggleSoulVoice()"><div class="play-btn">${PLAY}</div><div class="wave-track">${bars}</div><span class="voice-time">${fmt(s.sec)}</span></div><div class="voice-caption" id="soulVC">${esc(s.voiceText)}</div><div class="match-quote" id="cardQt">${isBlind?'先点上方语音条听听 Ta 的声音，心动再揭晓':'“'+esc(s.quote)+'”'}</div><div class="sheet-actions" id="cardAc">${isBlind?'<button class="btn-secondary" onclick="openVoiceBlindBox()">换个声音</button><button class="btn-primary" onclick="revealBlind()">揭晓灵魂</button>':'<button class="btn-secondary" onclick="closeModal();setTimeout(startMatch,160)">换一个</button><button class="btn-primary" onclick="openGreetSheet()">打招呼</button>'}</div></div>`);
}
function openReportSheet(){
  if(!activeSoul)return;stopAll();haptic();
  const rs=['广告引流 / 留联系方式','色情低俗或违规语音','诈骗或骚扰行为','不感兴趣（不再推荐）'];
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">举报或屏蔽 ${esc(activeSoul.name)}</div><div class="ice-list">${rs.map((r,i)=>`<button class="ice-item" onclick="submitReport(${i})">${r}</button>`).join('')}</div>`);
}
function submitReport(i){
  if(!activeSoul)return;haptic('success');
  if(!state.blocked.includes(activeSoul.id))state.blocked.push(activeSoul.id);
  state.signals=state.signals.filter(x=>x.soulId!==activeSoul.id);
  save();renderOrbit();renderMoments();renderSignals();closeModal();
  showToast(i===3?'已屏蔽，不再向你推荐':'已提交举报并自动屏蔽对方');
}
function toggleSoulVoice(){const el=document.getElementById('soulVP'),cap=document.getElementById('soulVC');if(activeSoul&&el)playVoice('s_'+activeSoul.id,el,activeSoul.sec,cap,null);}
function revealBlind(){if(!activeSoul)return;haptic('success');isBlind=false;const av=document.getElementById('cardAv');if(av)av.classList.remove('avatar-blur');document.getElementById('cardNm').innerHTML=esc(activeSoul.name)+gTag(activeSoul.gender);document.getElementById('cardQt').textContent='“'+activeSoul.quote+'”';document.getElementById('cardAc').innerHTML='<button class="btn-secondary" onclick="openVoiceBlindBox()">再抽一个</button><button class="btn-primary" onclick="openGreetSheet()">打招呼</button>';}
function openGreetSheet(){if(!activeSoul)return;stopAll();haptic();openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">向 ${esc(activeSoul.name)} 发一条信号</div><input class="input" id="greetInput" placeholder="写点想说的话，或点下方破冰句..." maxlength="60" /><div class="ice-list">${activeSoul.ice.map((t,i)=>`<button class="ice-item" onclick="sendPreset(${i})">${esc(t)}</button>`).join('')}</div><button class="btn-primary" onclick="sendCustom()">发送信号</button>`);}
function sendPreset(i){if(activeSoul)finishGreet(activeSoul.ice[i]);}
function sendCustom(){finishGreet((document.getElementById('greetInput').value||'').trim()||'嗨，刚听完你的声音，随便聊聊？');}
function finishGreet(text){haptic('success');const ex=state.signals.find(s=>s.name===activeSoul.name);if(ex){ex.messages.push({from:'out',text});ex.time='刚刚';ex.unread=true;}else state.signals.unshift({id:'sig_'+Date.now(),soulId:activeSoul.id,name:activeSoul.name,avatar:activeSoul.avatar,bg:activeSoul.bg,planet:activeSoul.city+' · '+activeSoul.planet,time:'刚刚',unread:true,messages:[{from:'out',text}]});save();document.getElementById('navDot').classList.add('show');closeModal();showToast('已向 '+activeSoul.name+' 发射信号');}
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
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return showToast('当前环境暂不支持录音');
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});chunks=[];rec=new MediaRecorder(stream);
    rec.ondataavailable=e=>{if(e.data.size>0)chunks.push(e.data);};
    rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(!chunks.length)return;if(myUrl)URL.revokeObjectURL(myUrl);myUrl=URL.createObjectURL(new Blob(chunks,{type:'audio/webm'}));myDur=Math.max(1,Math.round((Date.now()-recTs)/1000));document.getElementById('myVoiceTime').textContent=fmt(myDur);document.getElementById('recBtn').textContent='重新录制';showToast('录制完成，点击语音条试听');};
    try{const AC=window.AudioContext||window.webkitAudioContext;audioCtx=new AC();analyser=audioCtx.createAnalyser();analyser.fftSize=64;audioCtx.createMediaStreamSource(stream).connect(analyser);}catch(e){analyser=null;}
    recTs=Date.now();rec.start();isRec=true;
    const pl=document.getElementById('myVoicePlayer'),btn=document.getElementById('recBtn'),st=document.getElementById('recStatus');
    pl.classList.add('recording');st.classList.add('show');btn.textContent='停止录制';btn.classList.add('rec-on');document.getElementById('myVoiceIcon').innerHTML=STOP_SQ;
    const bars=[...document.querySelectorAll('#myWaveTrack .w-bar')],freq=analyser?new Uint8Array(analyser.frequencyBinCount):null;
    recTick=setInterval(()=>{const sec=(Date.now()-recTs)/1000;document.getElementById('myVoiceTime').textContent=fmt(sec);if(analyser&&freq)analyser.getByteFrequencyData(freq);bars.forEach((b,i)=>{const v=freq?freq[i%freq.length]/255:0;const idle=6+Math.abs(Math.sin(sec*6+i*.7))*9;b.style.height=Math.min(27,Math.max(idle,6+v*24)).toFixed(0)+'px';});if(sec>=30)stopMyRecord();},85);
  }catch(e){showToast('请允许麦克风权限后再录制');}
}
function onMyVoiceClick(){if(isRec)return stopMyRecord();if(!myUrl||!myDur)return toggleMyRecord();const el=document.getElementById('myVoicePlayer');if(el)playVoice('my',el,myDur,null,myUrl);}
let dTags=[],dVoice=false;
function toggleDVoice(el){if(!myDur)return showToast('先去“我的”录一段声音名片吧');dVoice=!dVoice;el.classList.toggle('on',dVoice);}
function openPostSheet(topic){
  haptic();dTags=topic?[topic]:[state.profile.tags[0]||'深夜聊天'];dVoice=false;
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">发一条瞬间</div><div class="field"><textarea class="textarea" id="postInput" placeholder="${topic?'聊聊 #'+topic+' ...':'此刻在想什么，或者想找个什么搭子？'}"></textarea></div><div class="field"><button class="chip" onclick="toggleDVoice(this)">附带我的声音名片${myDur?' ('+fmt(myDur)+')':''}</button></div><div class="field"><label>选择话题（最多 2 个）</label><div class="chip-wrap">${ALL_TAGS.slice(0,7).map((t,i)=>`<button class="chip ${dTags.includes(t)?'on':''}" onclick="togglePTag(${i},this)">#${t}</button>`).join('')}</div></div><button class="btn-primary" onclick="submitPost()">发布到广场</button>`);
}
function togglePTag(i,el){const t=ALL_TAGS[i];if(dTags.includes(t)){dTags=dTags.filter(x=>x!==t);el.classList.remove('on');}else if(dTags.length<2){dTags.push(t);el.classList.add('on');}}
function submitPost(){const txt=document.getElementById('postInput').value.trim();if(!txt)return showToast('先写点什么再发布吧');haptic('success');state.moments.unshift({id:'m_'+Date.now(),soulId:null,name:state.profile.name,gender:state.profile.gender,avatar:state.profile.avatar,bg:'linear-gradient(135deg,#134e4a,#1e1b4b)',planet:state.profile.city,time:'刚刚',category:state.profile.mood.includes('失眠')||state.profile.mood.includes('emo')?'mood':'life',content:txt,voiceSec:dVoice?myDur:0,tags:dTags.length?[...dTags]:['深夜聊天'],likes:1,liked:true});save();closeModal();renderMoments();showToast('已发布到广场');}
function openMoodSheet(){haptic();openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">此刻状态</div><div class="chip-wrap" style="margin-bottom:8px">${MOODS.map((m,i)=>`<button class="chip ${m===state.profile.mood?'on':''}" style="padding:9px 15px;font-size:13px" onclick="setMood(${i})">${m}</button>`).join('')}</div>`);}
function setMood(i){haptic();state.profile.mood=MOODS[i];save();renderHeader();renderMe();closeModal();showToast('状态已切换');}
let eAv='',eGen='男生',eTgt='女生',eTags=[];
function openEditSheet(){
  haptic();eAv=state.profile.avatar;eGen=state.profile.gender||'男生';eTgt=state.profile.targetGender||'女生';eTags=[...state.profile.tags];
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">编辑档案</div><div class="field"><label>虚拟头像</label><div class="chip-wrap">${AVATARS.map((a,i)=>`<button class="chip ${a===eAv?'on':''}" style="font-size:18px" onclick="pickAv(${i},this)">${a}</button>`).join('')}</div></div><div class="field"><label>我的性别（正式版注册后可设为锁定）</label><div class="chip-wrap">${GENDERS.map((g,i)=>`<button class="chip ${g===eGen?'on':''}" onclick="pickGen(${i},this)">${g}</button>`).join('')}</div></div><div class="field"><label>我想匹配</label><div class="chip-wrap">${GENDERS.map((g,i)=>`<button class="chip ${g===eTgt?'on':''}" onclick="pickTgt(${i},this)">只看${g}</button>`).join('')}</div></div><div class="field"><label>昵称</label><input class="input" id="fName" value="${esc(state.profile.name)}" maxlength="16" /></div><div class="field"><label>所在地区</label><input class="input" id="fCity" value="${esc(state.profile.city)}" maxlength="14" /></div><div class="field"><label>一句话简介</label><textarea class="textarea" id="fBio" maxlength="60">${esc(state.profile.bio)}</textarea></div><div class="field"><label>兴趣标签（最多 4 个）</label><div class="chip-wrap">${ALL_TAGS.map((t,i)=>`<button class="chip ${eTags.includes(t)?'on':''}" onclick="toggleETag(${i},this)">${t}</button>`).join('')}</div></div><button class="btn-primary" onclick="saveEdit()">保存</button>`);
}
function pickAv(i,el){eAv=AVATARS[i];el.parentElement.querySelectorAll('.chip').forEach(c=>c.classList.remove('on'));el.classList.add('on');}
function pickGen(i,el){eGen=GENDERS[i];el.parentElement.querySelectorAll('.chip').forEach(c=>c.classList.remove('on'));el.classList.add('on');}
function pickTgt(i,el){eTgt=GENDERS[i];el.parentElement.querySelectorAll('.chip').forEach(c=>c.classList.remove('on'));el.classList.add('on');}
function toggleETag(i,el){const t=ALL_TAGS[i];if(eTags.includes(t)){eTags=eTags.filter(x=>x!==t);el.classList.remove('on');}else if(eTags.length<4){eTags.push(t);el.classList.add('on');}}
function saveEdit(){state.profile.avatar=eAv;state.profile.gender=eGen;state.profile.targetGender=eTgt;state.profile.name=document.getElementById('fName').value.trim()||tgName;const c=document.getElementById('fCity').value.trim()||'仰光';state.profile.city=c;state.region=c;state.profile.bio=document.getElementById('fBio').value.trim()||'随缘聊天。';state.profile.tags=eTags.length?eTags:['深夜聊天'];save();renderRegion();renderOrbit();renderSignals();renderMe();closeModal();showToast('档案已更新');}
renderHeader();renderRegion();renderOrbit();renderMoments();renderSignals();renderMe();
if(!state.setupDone)openOnboardSheet();
