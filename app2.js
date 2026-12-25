function switchTab(t){if(isRec)stopMyRecord();stopAll();haptic();document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));document.getElementById('view-'+t).classList.add('active');document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));document.getElementById('fabBtn').classList.toggle('show',t==='square');if(t==='planet')renderOrbit();if(t==='square')renderMoments();if(t==='signals')renderSignals();if(t==='me')renderMe();}
function setPlanetFilter(f,el){haptic();pFilter=f;el.parentElement.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));el.classList.add('active');renderOrbit();}
function setMomentFilter(f,el){stopAll();haptic();mFilter=f;el.parentElement.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));el.classList.add('active');renderMoments();}
const renderHeader=()=>document.getElementById('headerMood').textContent=state.profile.mood;
function renderOrbit(){
  const fl=SOULS.filter(s=>pFilter==='all'||s.cats.includes(pFilter)),ls=fl.length>=2?fl:SOULS,sl=['os-1','os-2','os-3','os-4'];
  document.getElementById('orbitSouls').innerHTML=ls.slice(0,4).map((s,i)=>`<button class="orbit-soul ${sl[i]}" onclick="openSoulById('${s.id}',false)"><span class="os-av" style="background:${s.bg}">${s.avatar}</span><span class="os-label">${esc(s.name)} · ${s.match}%</span></button>`).join('');
}
function renderMoments(){
  const ls=state.moments.filter(m=>mFilter==='all'?true:mFilter==='voice'?m.voiceSec>0:m.category===mFilter);
  document.getElementById('momentsFeed').innerHTML=ls.map(m=>`<article class="moment-item"><div class="m-head" onclick="${m.soulId?`openSoulById('${m.soulId}',false)`:`switchTab('me')`}"><div class="avatar" style="background:${m.bg}">${m.avatar}</div><div><div class="m-user-name">${esc(m.name)}</div><div class="m-sub">${esc(m.planet)} · ${esc(m.time)}</div></div></div><div class="m-body">${esc(m.content)}</div>${m.voiceSec>0?`<div class="m-voice-wrap"><div class="mini-voice" id="mv-${m.id}" data-sec="${m.voiceSec}" onclick="toggleMomentVoice('${m.id}')"><div class="mini-play">${PLAY}</div><div class="mini-waves">${MH.map(h=>`<span style="height:${h}px"></span>`).join('')}</div><span class="voice-time" style="font-size:12px">${fmt(m.voiceSec)}</span></div></div>`:''}<div class="m-foot"><div class="plain-tags">${m.tags.map(t=>`<span class="${state.profile.tags.includes(t)?'hit':''}">#${esc(t)}</span>`).join('')}</div><div class="m-icons"><button class="icon-btn ${m.liked?'liked':''}" onclick="toggleLike('${m.id}')"><svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg><span>${m.likes}</span></button><button class="icon-btn" onclick="openGreetFromMoment('${m.id}')"><svg viewBox="0 0 24 24"><path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5z"/></svg></button></div></div></article>`).join('');
}
function toggleMomentVoice(id){const m=state.moments.find(x=>x.id===id),el=document.getElementById('mv-'+id);if(m&&el)playVoice('m_'+id,el,m.voiceSec,null,null);}
function toggleLike(id){haptic();const m=state.moments.find(x=>x.id===id);if(!m)return;m.liked=!m.liked;m.likes+=m.liked?1:-1;save();renderMoments();}
function openGreetFromMoment(id){const m=state.moments.find(x=>x.id===id);if(!m)return;activeSoul=(m.soulId&&SOULS.find(s=>s.id===m.soulId))||{id:'c',name:m.name,avatar:m.avatar,bg:m.bg,planet:m.planet,ice:['刚在广场看到你的动态，很有同感','嗨，你也还没睡吗？随便聊聊？','这个话题我也想说两句']};openGreetSheet();}
function renderSignals(){
  document.getElementById('navDot').classList.toggle('show',state.signals.some(s=>s.unread));
  document.getElementById('activeStrip').innerHTML=SOULS.map(s=>`<button class="active-soul" onclick="openSoulById('${s.id}',false)"><div class="active-ring"><div class="active-inner" style="background:${s.bg}">${s.avatar}</div><span class="active-mic">▶</span></div><span class="active-name">${esc(s.name)}</span></button>`).join('');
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
  document.getElementById('meAvatar').textContent=p.avatar;document.getElementById('meName').textContent=p.name;
  document.getElementById('meMeta').innerHTML=`<span>${esc(p.city)}</span> · ${esc(p.mood)}`;
  document.getElementById('meBio').textContent=p.bio;document.getElementById('meTags').textContent=p.tags.join('  ·  ');
  document.getElementById('statHeard').textContent=state.heardBy.length;
  document.getElementById('statResonance').textContent=state.signals.filter(s=>s.messages.some(m=>m.from==='in')).length;
  document.getElementById('statPosts').textContent=state.moments.filter(m=>!m.soulId).length;
  if(!isRec){
    document.getElementById('myVoiceIcon').innerHTML=PLAY;
    document.getElementById('myWaveTrack').innerHTML=WH.map(h=>`<span class="w-bar" style="height:${h}px"></span>`).join('');
    document.getElementById('myVoiceTime').textContent=myDur?fmt(myDur):'未录制';
  }
}
function openHeardList(){
  haptic();
  const body=state.heardBy.length
    ? state.heardBy.map(u=>`<div class="signal-row" style="cursor:default"><div class="avatar" style="background:${u.bg}">${u.avatar}</div><div class="signal-main"><div class="signal-top"><span class="m-user-name">${esc(u.name)}</span><span class="signal-time">${esc(u.time)}</span></div><div class="signal-preview">听过你的声音名片（已去重计数）</div></div></div>`).join('')
    : '<div style="text-align:center;padding:24px 0;font-size:13px;color:var(--text-3);line-height:1.7">暂无听众记录<br>接入 Supabase 后，有真人听你声音会实时 +1，同一人重复听不重复计算</div>';
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">被听声音（${state.heardBy.length} 人）</div>${body}`);
}
function startMatch(){
  if(matching)return;matching=true;haptic('medium');const box=document.getElementById('orbitBox');box.classList.add('scanning');document.getElementById('coreTitle').textContent='搜寻中';document.getElementById('coreSub').textContent='正在校准频率';
  setTimeout(()=>{matching=false;box.classList.remove('scanning');document.getElementById('coreTitle').textContent='灵魂匹配';document.getElementById('coreSub').textContent='寻找同频的人';const fl=SOULS.filter(s=>pFilter==='all'||s.cats.includes(pFilter)),pk=fl[Math.floor(Math.random()*fl.length)]||SOULS[0];haptic('success');openSoulCard(pk,false);},900);
}
function openVoiceBlindBox(){haptic('medium');openSoulCard(SOULS[Math.floor(Math.random()*SOULS.length)],true);}
function openSoulById(id,bl){const s=SOULS.find(x=>x.id===id);if(s){haptic();openSoulCard(s,bl);}}
function openSoulCard(s,bl){
  activeSoul=s;isBlind=!!bl;stopAll();
  const tl=s.tags.map(t=>`<span class="${state.profile.tags.includes(t)?'hit':''}">${esc(t)}</span>`).join(' · '),bars=WH.map((h,i)=>`<span class="w-bar" style="height:${h}px;animation-delay:${(i%5)*.08}s"></span>`).join('');
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="match-hero"><div class="avatar-badge-wrap"><div class="avatar-xl ${isBlind?'avatar-blur':''}" id="cardAv" style="background:${s.bg};margin-bottom:0">${s.avatar}</div><span class="match-pct">${s.match}% 契合</span></div><div class="match-name" id="cardNm">${isBlind?'声音盲盒 · 神秘灵魂':esc(s.name)}</div><div class="match-sub">${esc(s.planet)} · ${esc(s.city)}</div><div class="match-tags">${tl}</div><div class="voice-player" id="soulVP" data-sec="${s.sec}" onclick="toggleSoulVoice()"><div class="play-btn">${PLAY}</div><div class="wave-track">${bars}</div><span class="voice-time">${fmt(s.sec)}</span></div><div class="voice-caption" id="soulVC">${esc(s.voiceText)}</div><div class="match-quote" id="cardQt">${isBlind?'先点上方语音条听听 Ta 的声音，觉得对味再揭晓':'“'+esc(s.quote)+'”'}</div><div class="sheet-actions" id="cardAc">${isBlind?'<button class="btn-secondary" onclick="openVoiceBlindBox()">换个声音</button><button class="btn-primary" onclick="revealBlind()">揭晓灵魂</button>':'<button class="btn-secondary" onclick="closeModal();setTimeout(startMatch,160)">换一个</button><button class="btn-primary" onclick="openGreetSheet()">打招呼</button>'}</div></div>`);
}
function toggleSoulVoice(){const el=document.getElementById('soulVP'),cap=document.getElementById('soulVC');if(activeSoul&&el)playVoice('s_'+activeSoul.id,el,activeSoul.sec,cap,null);}
function revealBlind(){if(!activeSoul)return;haptic('success');isBlind=false;const av=document.getElementById('cardAv');if(av)av.classList.remove('avatar-blur');document.getElementById('cardNm').textContent=activeSoul.name;document.getElementById('cardQt').textContent='“'+activeSoul.quote+'”';document.getElementById('cardAc').innerHTML='<button class="btn-secondary" onclick="openVoiceBlindBox()">再抽一个</button><button class="btn-primary" onclick="openGreetSheet()">打招呼</button>';}
function openGreetSheet(){if(!activeSoul)return;stopAll();haptic();openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">向 ${esc(activeSoul.name)} 发一条信号</div><input class="input" id="greetInput" placeholder="写点想说的话，或点下方破冰句..." maxlength="60" /><div class="ice-list">${activeSoul.ice.map((t,i)=>`<button class="ice-item" onclick="sendPreset(${i})">${esc(t)}</button>`).join('')}</div><button class="btn-primary" onclick="sendCustom()">发送信号</button>`);}
function sendPreset(i){if(activeSoul)finishGreet(activeSoul.ice[i]);}
function sendCustom(){finishGreet((document.getElementById('greetInput').value||'').trim()||'嗨，刚听完你的声音，随便聊聊？');}
function finishGreet(text){haptic('success');const ex=state.signals.find(s=>s.name===activeSoul.name);if(ex){ex.messages.push({from:'out',text});ex.time='刚刚';ex.unread=true;}else state.signals.unshift({id:'sig_'+Date.now(),soulId:activeSoul.id,name:activeSoul.name,avatar:activeSoul.avatar,bg:activeSoul.bg,planet:activeSoul.planet,time:'刚刚',unread:true,messages:[{from:'out',text}]});save();document.getElementById('navDot').classList.add('show');closeModal();showToast('已向 '+activeSoul.name+' 发射信号');}
function stopMyRecord(){
  if(!isRec)return;isRec=false;clearInterval(recTick);recTick=null;
  if(rec&&rec.state!=='inactive')try{rec.stop();}catch(e){}
  if(audioCtx)try{audioCtx.close();}catch(e){} audioCtx=null;analyser=null;
  const pl=document.getElementById('myVoicePlayer'),btn=document.getElementById('recBtn'),st=document.getElementById('recStatus');
  if(pl)pl.classList.remove('recording');if(st)st.classList.remove('show');
  if(btn){btn.textContent=myDur?'重新录制':'录制一段';btn.classList.remove('rec-on');}
  document.getElementById('myVoiceIcon').innerHTML=PLAY;
  document.getElementById('myWaveTrack').innerHTML=WH.map(h=>`<span class="w-bar" style="height:${h}px"></span>`).join('');
  document.getElementById('myVoiceTime').textContent=myDur?fmt(myDur):'未录制';
}
async function toggleMyRecord(){
  haptic('medium');if(isRec)return stopMyRecord();
  stopAll();
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return showToast('当前环境暂不支持录音');
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});
    chunks=[];rec=new MediaRecorder(stream);
    rec.ondataavailable=e=>{if(e.data.size>0)chunks.push(e.data);};
    rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(!chunks.length)return;if(myUrl)URL.revokeObjectURL(myUrl);myUrl=URL.createObjectURL(new Blob(chunks,{type:'audio/webm'}));myDur=Math.max(1,Math.round((Date.now()-recTs)/1000));document.getElementById('myVoiceTime').textContent=fmt(myDur);document.getElementById('recBtn').textContent='重新录制';showToast('录制完成，点击语音条试听');};
    try{const AC=window.AudioContext||window.webkitAudioContext;audioCtx=new AC();analyser=audioCtx.createAnalyser();analyser.fftSize=64;audioCtx.createMediaStreamSource(stream).connect(analyser);}catch(e){analyser=null;}
    recTs=Date.now();rec.start();isRec=true;
    const pl=document.getElementById('myVoicePlayer'),btn=document.getElementById('recBtn'),st=document.getElementById('recStatus');
    pl.classList.add('recording');st.classList.add('show');btn.textContent='停止录制';btn.classList.add('rec-on');
    document.getElementById('myVoiceIcon').innerHTML=STOP_SQ;
    const bars=[...document.querySelectorAll('#myWaveTrack .w-bar')],freq=analyser?new Uint8Array(analyser.frequencyBinCount):null;
    recTick=setInterval(()=>{
      const sec=(Date.now()-recTs)/1000;
      document.getElementById('myVoiceTime').textContent=fmt(sec);
      if(analyser&&freq)analyser.getByteFrequencyData(freq);
      bars.forEach((b,i)=>{const v=freq?freq[i%freq.length]/255:0;const idle=6+Math.abs(Math.sin(sec*6+i*.7))*9;b.style.height=Math.min(27,Math.max(idle,6+v*24)).toFixed(0)+'px';});
      if(sec>=30)stopMyRecord();
    },85);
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
function submitPost(){const txt=document.getElementById('postInput').value.trim();if(!txt)return showToast('先写点什么再发布吧');haptic('success');state.moments.unshift({id:'m_'+Date.now(),soulId:null,name:state.profile.name,avatar:state.profile.avatar,bg:'linear-gradient(135deg,#134e4a,#1e1b4b)',planet:state.profile.city,time:'刚刚',category:state.profile.mood.includes('失眠')||state.profile.mood.includes('emo')?'mood':'life',content:txt,voiceSec:dVoice?myDur:0,tags:dTags.length?[...dTags]:['深夜聊天'],likes:1,liked:true});save();closeModal();renderMoments();showToast('已发布到广场');}
function openMoodSheet(){haptic();openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">此刻状态</div><div class="chip-wrap" style="margin-bottom:8px">${MOODS.map((m,i)=>`<button class="chip ${m===state.profile.mood?'on':''}" style="padding:9px 15px;font-size:13px" onclick="setMood(${i})">${m}</button>`).join('')}</div>`);}
function setMood(i){haptic();state.profile.mood=MOODS[i];save();renderHeader();renderMe();closeModal();showToast('状态已切换');}
let eAv='',eTags=[];
function openEditSheet(){
  haptic();eAv=state.profile.avatar;eTags=[...state.profile.tags];
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">编辑档案</div><div class="field"><label>虚拟头像</label><div class="chip-wrap">${AVATARS.map((a,i)=>`<button class="chip ${a===eAv?'on':''}" style="font-size:18px" onclick="pickAv(${i},this)">${a}</button>`).join('')}</div></div><div class="field"><label>昵称</label><input class="input" id="fName" value="${esc(state.profile.name)}" maxlength="16" /></div><div class="field"><label>城市</label><input class="input" id="fCity" value="${esc(state.profile.city)}" maxlength="14" /></div><div class="field"><label>一句话简介</label><textarea class="textarea" id="fBio" maxlength="60">${esc(state.profile.bio)}</textarea></div><div class="field"><label>兴趣标签（最多 4 个）</label><div class="chip-wrap">${ALL_TAGS.map((t,i)=>`<button class="chip ${eTags.includes(t)?'on':''}" onclick="toggleETag(${i},this)">${t}</button>`).join('')}</div></div><button class="btn-primary" onclick="saveEdit()">保存</button>`);
}
function pickAv(i,el){eAv=AVATARS[i];el.parentElement.querySelectorAll('.chip').forEach(c=>c.classList.remove('on'));el.classList.add('on');}
function toggleETag(i,el){const t=ALL_TAGS[i];if(eTags.includes(t)){eTags=eTags.filter(x=>x!==t);el.classList.remove('on');}else if(eTags.length<4){eTags.push(t);el.classList.add('on');}}
function saveEdit(){state.profile.avatar=eAv;state.profile.name=document.getElementById('fName').value.trim()||tgName;state.profile.city=document.getElementById('fCity').value.trim()||'未知星系';state.profile.bio=document.getElementById('fBio').value.trim()||'随缘聊天。';state.profile.tags=eTags.length?eTags:['深夜聊天'];save();renderMe();closeModal();showToast('档案已更新');}
function openModal(h){document.getElementById('modalBody').innerHTML=h;document.getElementById('modalMask').classList.add('show');}
function closeModal(){stopAll();document.getElementById('modalMask').classList.remove('show');}
let tT=null;function showToast(m){const e=document.getElementById('toast');e.textContent=m;e.classList.add('show');clearTimeout(tT);tT=setTimeout(()=>e.classList.remove('show'),2200);}
renderHeader();renderOrbit();renderMoments();renderSignals();renderMe();
