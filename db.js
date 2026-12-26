(function(){
  const SB_URL = 'https://qwccxhjmltkvpbhimhkr.supabase.co';
  const SB_KEY = 'sb_publishable_g4GLP2s1m5QBiIKHl7jvmg_HwhptCUt';
  if (!window.supabase) return;
  const sb = window.supabase.createClient(SB_URL, SB_KEY);

  const tgUser = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe && window.Telegram.WebApp.initDataUnsafe.user;
  let myTgId = tgUser && tgUser.id ? Number(tgUser.id) : Number(localStorage.getItem('ss_local_uid') || 0);
  if (!myTgId) {
    myTgId = 900000000 + Math.floor(Math.random() * 90000000);
    localStorage.setItem('ss_local_uid', String(myTgId));
  }
  const myTgUsername = (tgUser && tgUser.username) || '';
  const BG_LIST = [
    'linear-gradient(135deg,#312e81,#1e3a8a)',
    'linear-gradient(135deg,#831843,#7c2d12)',
    'linear-gradient(135deg,#115e59,#0c4a6e)',
    'linear-gradient(135deg,#581c87,#831843)',
    'linear-gradient(135deg,#1e3a8a,#0f766e)'
  ];
  const pickBg = id => BG_LIST[Math.abs(Number(id) || 0) % BG_LIST.length];
  let cloudVoiceUrl = localStorage.getItem('ss_voice_url') || '';

  async function syncProfile() {
    if (!state.setupDone || !state.profile.gender || !state.profile.targetGender) return;
    const p = state.profile;
    await sb.from('profiles').upsert({
      tg_id: myTgId,
      tg_username: myTgUsername,
      name: p.name || '灵魂旅人',
      avatar: p.avatar || '🦊',
      gender: p.gender,
      target_gender: p.targetGender,
      city: p.city || state.region || '仰光',
      mood: p.mood || '深夜失眠中',
      bio: p.bio || '',
      tags: p.tags || [],
      voice_url: cloudVoiceUrl || null,
      voice_sec: myDur || 0,
      voice_status: cloudVoiceUrl ? 'approved' : 'none',
      last_active_at: new Date().toISOString()
    }, { onConflict: 'tg_id' });
  }

  async function loadCloudData() {
    // 1. 拉取本人云端档案
    const { data: me } = await sb.from('profiles').select('*').eq('tg_id', myTgId).maybeSingle();
    if (me) {
      state.setupDone = true;
      state.region = me.city || state.region;
      Object.assign(state.profile, {
        name: me.name, avatar: me.avatar, gender: me.gender,
        targetGender: me.target_gender, city: me.city, mood: me.mood,
        bio: me.bio || state.profile.bio, tags: (me.tags && me.tags.length) ? me.tags : state.profile.tags
      });
      if (me.voice_url) {
        cloudVoiceUrl = me.voice_url;
        myUrl = me.voice_url;
        myDur = me.voice_sec || 5;
        localStorage.setItem('ss_voice_url', me.voice_url);
      }
      save();
      closeModal(true);
    } else if (state.setupDone) {
      await syncProfile();
    }

    // 2. 拉取其他真人用户并加入匹配池
    const { data: users } = await sb.from('profiles')
      .select('*')
      .eq('account_status', 'active')
      .neq('tg_id', myTgId)
      .order('last_active_at', { ascending: false })
      .limit(30);

    if (users && users.length) {
      users.forEach(u => {
        const sid = 'tg_' + u.tg_id;
        if (SOULS.some(x => x.id === sid)) return;
        SOULS.unshift({
          id: sid, tgId: u.tg_id, name: u.name, gender: u.gender,
          avatar: u.avatar || '🦊', bg: pickBg(u.tg_id),
          planet: u.mood || '同频灵魂', city: u.city || '仰光',
          cats: ['night', 'game'], match: 90 + (u.tg_id % 9),
          sec: u.voice_sec || 6, voiceUrl: u.voice_url || null,
          voiceText: u.bio ? `“${u.bio}”` : '“点上方语音条听听我的声音吧。”',
          quote: u.bio || '随缘找个同频的人聊聊天。',
          tags: (u.tags && u.tags.length) ? u.tags : ['深夜聊天'],
          ice: ['刚听完你的声音，聊聊今天发生了什么？', '嗨，看到你在线，随便聊聊？', '声音很舒服，交个朋友吗？']
        });
      });
    }

    // 3. 拉取谁听过我的声音（已去重）
    await refreshListens();
    // 4. 拉取最新广场动态
    await refreshMoments();
    // 5. 拉取真实信号消息
    await refreshSignals();

    renderHeader(); renderRegion(); renderOrbit(); renderMoments(); renderSignals(); renderMe();
  }

  async function refreshListens() {
    const { data } = await sb.from('voice_listens')
      .select('listener_tg_id, created_at, profiles:listener_tg_id(name, avatar)')
      .eq('target_tg_id', myTgId)
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) {
      state.heardBy = data.map(r => ({
        tgId: r.listener_tg_id,
        name: (r.profiles && r.profiles.name) || '神秘灵魂',
        avatar: (r.profiles && r.profiles.avatar) || '🦊',
        bg: pickBg(r.listener_tg_id),
        time: new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }));
      save(); renderMe();
    }
  }

  async function refreshMoments() {
    const { data } = await sb.from('moments')
      .select('id, author_tg_id, category, content, voice_url, voice_sec, tags, likes_count, created_at, profiles:author_tg_id(name, gender, avatar, city)')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(20);
    if (data && data.length) {
      data.reverse().forEach(m => {
        const mid = 'cm_' + m.id;
        if (state.moments.some(x => x.id === mid)) return;
        const p = m.profiles || {};
        state.moments.unshift({
          id: mid, soulId: m.author_tg_id === myTgId ? null : 'tg_' + m.author_tg_id,
          name: p.name || '灵魂旅人', gender: p.gender || '',
          avatar: p.avatar || '🦊', bg: pickBg(m.author_tg_id),
          planet: p.city || '仰光',
          time: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          category: m.category || 'mood', content: m.content,
          voiceUrl: m.voice_url || null, voiceSec: m.voice_sec || 0,
          tags: (m.tags && m.tags.length) ? m.tags : ['深夜聊天'],
          likes: m.likes_count || 0, liked: false
        });
      });
    }
  }

  async function refreshSignals() {
    const { data } = await sb.from('signals')
      .select('*')
      .or(`sender_tg_id.eq.${myTgId},receiver_tg_id.eq.${myTgId}`)
      .order('created_at', { ascending: true })
      .limit(100);
    if (!data || !data.length) return;
    const map = {};
    data.forEach(s => {
      const peerId = s.sender_tg_id === myTgId ? s.receiver_tg_id : s.sender_tg_id;
      if (!map[peerId]) {
        const peer = SOULS.find(x => x.tgId === peerId);
        map[peerId] = {
          id: 'csig_' + peerId, soulId: 'tg_' + peerId, tgId: peerId,
          name: peer ? peer.name : '灵魂 ' + String(peerId).slice(-4),
          avatar: peer ? peer.avatar : '🦊', bg: pickBg(peerId),
          planet: peer ? peer.city : '同频信号',
          time: new Date(s.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          unread: false, messages: []
        };
      }
      map[peerId].messages.push({ from: s.sender_tg_id === myTgId ? 'out' : 'in', text: s.content });
      map[peerId].time = new Date(s.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      if (s.receiver_tg_id === myTgId && !s.is_read) map[peerId].unread = true;
    });
    Object.values(map).forEach(sig => {
      const idx = state.signals.findIndex(x => x.id === sig.id);
      if (idx >= 0) state.signals[idx] = sig;
      else state.signals.unshift(sig);
    });
    save(); renderSignals();
  }

  function subscribeRealtime() {
    sb.channel('ss-live-' + myTgId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'voice_listens', filter: 'target_tg_id=eq.' + myTgId }, () => {
        refreshListens();
        showToast('有人刚刚听了你的声音名片');
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'signals', filter: 'receiver_tg_id=eq.' + myTgId }, () => {
        refreshSignals();
        showToast('收到一条新的同频信号');
      })
      .subscribe();
  }

  // 接管原前端关键动作，同步写入 Supabase
  const _confirmOnboard = window.confirmOnboard;
  window.confirmOnboard = function() { _confirmOnboard(); syncProfile(); };

  const _saveEdit = window.saveEdit;
  window.saveEdit = function() { _saveEdit(); syncProfile(); };

  const _applyRegion = window.applyRegion;
  window.applyRegion = function(c) { _applyRegion(c); syncProfile(); };

  const _setMood = window.setMood;
  window.setMood = function(i) { _setMood(i); syncProfile(); };

  window.toggleSoulVoice = function() {
    const el = document.getElementById('soulVP'), cap = document.getElementById('soulVC');
    if (!activeSoul || !el) return;
    playVoice('s_' + activeSoul.id, el, activeSoul.sec, cap, activeSoul.voiceUrl || null);
    if (activeSoul.tgId) {
      sb.from('voice_listens').upsert(
        { target_tg_id: activeSoul.tgId, listener_tg_id: myTgId },
        { onConflict: 'target_tg_id,listener_tg_id', ignoreDuplicates: true }
      ).then(() => {});
    }
  };

  const _finishGreet = window.finishGreet;
  window.finishGreet = function(text) {
    const peer = activeSoul;
    _finishGreet(text);
    if (peer && peer.tgId) {
      sb.from('signals').insert({ sender_tg_id: myTgId, receiver_tg_id: peer.tgId, content: text }).then(() => {});
    }
  };

  const _sendReply = window.sendReply;
  window.sendReply = function(id) {
    const inp = document.getElementById('replyInput'), txt = inp ? inp.value.trim() : '';
    const sig = state.signals.find(x => x.id === id);
    _sendReply(id);
    if (txt && sig && sig.tgId) {
      sb.from('signals').insert({ sender_tg_id: myTgId, receiver_tg_id: sig.tgId, content: txt }).then(() => {});
    }
  };

  const _submitPost = window.submitPost;
  window.submitPost = function() {
    const txt = (document.getElementById('postInput') && document.getElementById('postInput').value || '').trim();
    const useVoice = dVoice, tags = dTags.length ? [...dTags] : ['深夜聊天'];
    _submitPost();
    if (txt) {
      sb.from('moments').insert({
        author_tg_id: myTgId,
        category: state.profile.mood.includes('失眠') || state.profile.mood.includes('emo') ? 'mood' : 'life',
        content: txt,
        voice_url: useVoice ? cloudVoiceUrl : null,
        voice_sec: useVoice ? myDur : 0,
        tags
      }).then(() => {});
    }
  };

  const _submitReport = window.submitReport;
  window.submitReport = function(i) {
    const peer = activeSoul;
    const rs = ['广告引流', '色情低俗', '诈骗骚扰', '不感兴趣'];
    _submitReport(i);
    if (peer && peer.tgId) {
      sb.from('reports').upsert(
        { reporter_tg_id: myTgId, target_tg_id: peer.tgId, reason: rs[i] || '其他' },
        { onConflict: 'reporter_tg_id,target_tg_id', ignoreDuplicates: true }
      ).then(() => {});
    }
  };

  // 接管录音，录完自动上传到 Supabase voices 桶
  window.toggleMyRecord = async function() {
    haptic('medium');
    if (isRec) return stopMyRecord();
    stopAll();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return showToast('当前环境暂不支持录音');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks = [];
      rec = new MediaRecorder(stream);
      rec.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        if (!chunks.length) return;
        const blob = new Blob(chunks, { type: 'audio/webm' });
        if (myUrl && myUrl.startsWith('blob:')) URL.revokeObjectURL(myUrl);
        myUrl = URL.createObjectURL(blob);
        myDur = Math.max(1, Math.round((Date.now() - recTs) / 1000));
        document.getElementById('myVoiceTime').textContent = fmt(myDur);
        document.getElementById('recBtn').textContent = '重新录制';
        showToast('正在上传声音到云端...');
        const path = `${myTgId}_${Date.now()}.webm`;
        const { error } = await sb.storage.from('voices').upload(path, blob, { contentType: 'audio/webm', upsert: true });
        if (!error) {
          const { data } = sb.storage.from('voices').getPublicUrl(path);
          cloudVoiceUrl = data.publicUrl;
          localStorage.setItem('ss_voice_url', cloudVoiceUrl);
          await syncProfile();
          showToast('声音名片已同步云端');
        } else {
          showToast('本地已录制，云端上传失败');
        }
      };
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AC(); analyser = audioCtx.createAnalyser(); analyser.fftSize = 64;
        audioCtx.createMediaStreamSource(stream).connect(analyser);
      } catch (e) { analyser = null; }
      recTs = Date.now(); rec.start(); isRec = true;
      const pl = document.getElementById('myVoicePlayer'), btn = document.getElementById('recBtn'), st = document.getElementById('recStatus');
      pl.classList.add('recording'); st.classList.add('show'); btn.textContent = '停止录制'; btn.classList.add('rec-on');
      document.getElementById('myVoiceIcon').innerHTML = STOP_SQ;
      const bars = [...document.querySelectorAll('#myWaveTrack .w-bar')], freq = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
      recTick = setInterval(() => {
        const sec = (Date.now() - recTs) / 1000;
        document.getElementById('myVoiceTime').textContent = fmt(sec);
        if (analyser && freq) analyser.getByteFrequencyData(freq);
        bars.forEach((b, i) => {
          const v = freq ? freq[i % freq.length] / 255 : 0;
          const idle = 6 + Math.abs(Math.sin(sec * 6 + i * .7)) * 9;
          b.style.height = Math.min(27, Math.max(idle, 6 + v * 24)).toFixed(0) + 'px';
        });
        if (sec >= 15) stopMyRecord();
      }, 85);
    } catch (e) { showToast('请允许麦克风权限后再录制'); }
  };

  loadCloudData();
  subscribeRealtime();
})();
