(function(){
  const SB_URL = 'https://qwccxhjmltkvpbhimhkr.supabase.co';
  const SB_KEY = 'sb_publishable_g4GLP2s1m5QBiIKHl7jvmg_HwhptCUt';
  const GATEWAY_URL = SB_URL + '/functions/v1/telegram-api';
  const REQUEST_TIMEOUT_MS = 10000;
  const POOL_LOAD_TIMEOUT_MS = 8000;
  const UPLOAD_TIMEOUT_MS = 20000;
  const VOICE_SIGN_TTL_SEC = 3600;
  const GREET_POLL_MS = 5000;
  const LISTEN_POLL_MS = 15000;
  const POOL_POLL_MS = 15000;
  const POOL_MIN_INTERVAL_MS = 3000;
  const POLL_FAIL_ALERT_THRESHOLD = 3;
  const PUBLIC_VOICE_PREFIX = '/storage/v1/object/public/voices/';
  const VOICE_PATH_RE = /^(\d+)\/[a-zA-Z0-9._-]+$/;
  const BLOCKED_STORAGE_KEY = 'ss_blocked';
  const INVITER_STORAGE_KEY = 'ss_pending_inviter';
  const ALLOWED_LANGS = ['my', 'zh', 'en'];

  function getCurrentLang() {
    if (typeof window.ssGetLang === 'function') return window.ssGetLang();
    try {
      const raw = String(localStorage.getItem('ss_lang') || '').trim().toLowerCase();
      if (ALLOWED_LANGS.includes(raw)) return raw;
    } catch (e) {}
    return 'my';
  }

  const AUDIO_MIME_TO_EXT = {
    'audio/mp4': 'm4a',
    'audio/m4a': 'm4a',
    'audio/webm': 'webm',
    'audio/ogg': 'ogg',
    'audio/mpeg': 'mp3'
  };

  function getTgWebApp() {
    return (window.Telegram && window.Telegram.WebApp) || null;
  }
  function getInitData() {
    const w = getTgWebApp();
    return (w && typeof w.initData === 'string') ? w.initData.trim() : '';
  }
  const tgWebApp = getTgWebApp();
  const tgUnsafe = (tgWebApp && tgWebApp.initDataUnsafe) || null;
  const tgUser = (tgUnsafe && tgUnsafe.user) || null;

  function parseTgIdFromInitData(raw) {
    if (!raw) return null;
    try {
      const params = new URLSearchParams(raw);
      const userStr = params.get('user');
      if (!userStr) return null;
      const u = JSON.parse(userStr);
      const id = u && u.id != null ? Number(u.id) : NaN;
      return (Number.isSafeInteger(id) && id > 0) ? id : null;
    } catch (e) {
      return null;
    }
  }

  // 仅作显示与本地比对，后端严格以验签后的 initData.user.id 为准
  let myTgId = (tgUser && tgUser.id != null && Number.isFinite(Number(tgUser.id)))
    ? Number(tgUser.id)
    : parseTgIdFromInitData(getInitData());

  let isAuthed = false;
  let bootstrapInFlight = false;
  let poolWatchdogTimer = null;
  let greetPollTimer = null;
  let listenPollTimer = null;
  let poolPollTimer = null;
  let greetPollInFlight = false;
  let listenPollInFlight = false;
  let poolPollInFlight = false;
  let lastPoolFetchAt = 0;
  let greetFailStreak = 0;
  let greetFailNotified = false;
  let listenFailStreak = 0;
  let listenFailNotified = false;
  let knownReceivedIds = null;
  let knownExchangedIds = null;
  const selfAcceptedGreetIds = new Set();
  const sendGreetInFlight = new Set();
  const respondGreetInFlight = new Set();
  window._ssRespondInFlight = respondGreetInFlight;
  let voicePlayReqSeq = 0;
  let lastListenCount = null;
  let poolLoadedOnce = false;

  function getPoolState() {
    if (!window.ssPoolState || typeof window.ssPoolState !== 'object') {
      window.ssPoolState = { status: 'loading', errorCode: '' };
    }
    return window.ssPoolState;
  }

  function clearPoolWatchdog() {
    if (poolWatchdogTimer) {
      clearTimeout(poolWatchdogTimer);
      poolWatchdogTimer = null;
    }
  }

  function setPoolState(status, errorCode) {
    const ps = getPoolState();
    ps.status = status;
    ps.errorCode = errorCode ? String(errorCode) : '';
    if (status !== 'loading') clearPoolWatchdog();
    scheduleOrbitRender();
  }

  function startPoolWatchdog(reasonCode) {
    clearPoolWatchdog();
    if (poolLoadedOnce || SOULS.length > 0) return;
    poolWatchdogTimer = setTimeout(() => {
      poolWatchdogTimer = null;
      if (poolLoadedOnce || SOULS.length > 0) return;
      const ps = getPoolState();
      if (ps.status === 'loading') {
        setPoolState('error', reasonCode || 'pool_timeout');
      }
    }, POOL_LOAD_TIMEOUT_MS);
  }

  async function fetchWithTimeout(url, init, timeoutMs) {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs || UPLOAD_TIMEOUT_MS) : null;
    try {
      return await fetch(url, { ...(init || {}), signal: ctrl ? ctrl.signal : undefined });
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  const BG_LIST = [
    'linear-gradient(135deg,#2dd4bf,#6366f1)',
    'linear-gradient(135deg,#a78bfa,#ec4899)',
    'linear-gradient(135deg,#38bdf8,#6366f1)',
    'linear-gradient(135deg,#c084fc,#4f46e5)',
    'linear-gradient(135deg,#5eead4,#3b82f6)'
  ];
  const pickBg = id => BG_LIST[Math.abs(Number(id) || 0) % BG_LIST.length];

  let _lastBannerSpec = null;

  function showTgBanner(key, params) {
    _lastBannerSpec = { key, params: params || null };
    const text = t(key, params);
    const app = document.querySelector('.app'), views = document.querySelector('.views');
    if (app && views) {
      let tip = app.querySelector('.tg-banner');
      if (!tip) {
        tip = document.createElement('div');
        tip.className = 'tg-banner';
        app.insertBefore(tip, views);
      }
      tip.textContent = text;
    }
    showToast(key, params);
  }

  window.ssRerenderBanner = function () {
    if (!_lastBannerSpec) return;
    const tip = document.querySelector('.app .tg-banner');
    if (tip) tip.textContent = t(_lastBannerSpec.key, _lastBannerSpec.params);
  };

  const GUARD_REASON_KEYS = {
    link: 'err.guard_link',
    contact: 'err.guard_contact',
    phone: 'err.guard_phone',
    banned: 'err.guard_banned'
  };

  const ACTION_ERROR_KEYS = {
    get_me: 'err.action_get_me',
    save_profile: 'err.action_save_profile',
    set_language: 'err.action_set_language',
    set_visibility: 'err.action_set_visibility',
    get_pool: 'err.action_get_pool',
    send_greet: 'err.action_send_greet',
    list_greets: 'err.action_list_greets',
    respond_greet: 'err.action_respond_greet',
    record_listen: 'err.action_record_listen',
    get_listens: 'err.action_get_listens',
    report: 'err.action_report',
    block: 'err.action_block',
    unblock: 'err.action_unblock',
    get_blocks: 'err.action_get_blocks',
    create_voice_upload: 'err.action_create_voice_upload',
    create_avatar_upload: 'err.action_create_avatar_upload',
    sign_voices: 'err.action_sign_voices'
  };

  const CODE_ERROR_KEYS = {
    unauthorized: 'err.code_unauthorized',
    rate_limited: 'err.code_rate_limited',
    account_banned: 'err.code_account_banned',
    profile_required: 'err.code_profile_required',
    blocked: 'err.code_blocked',
    target_unavailable: 'err.code_target_unavailable',
    invalid_audio_type: 'err.code_invalid_audio_type',
    invalid_voice_path: 'err.code_invalid_voice_path',
    invalid_image_type: 'err.code_invalid_image_type',
    invalid_avatar_path: 'err.code_invalid_avatar_path',
    invalid_content: 'err.code_invalid_content',
    invalid_name: 'err.code_invalid_name',
    invalid_city: 'err.code_invalid_city',
    invalid_bio: 'err.code_invalid_bio',
    invalid_tags: 'err.code_invalid_tags',
    invalid_language: 'err.code_invalid_language',
    invalid_visibility: 'err.code_invalid_visibility',
    matching_paused: 'err.code_matching_paused',
    target_paused: 'err.code_target_paused',
    invalid_reason: 'err.code_invalid_reason',
    daily_greet_limit: 'err.code_daily_greet_limit',
    already_greeted: 'err.code_already_greeted',
    greet_not_found: 'err.code_greet_not_found',
    greet_already_responded: 'err.code_greet_already_responded',
    forbidden: 'err.code_forbidden'
  };

  function formatGatewayError(action, errorCode, reason, field, extra) {
    if (errorCode === 'content_blocked') {
      if (action === 'save_profile') {
        if (field === 'name') return t('edit.guard_name');
        if (field === 'bio') return t('edit.guard_bio');
      }
      return t((reason && GUARD_REASON_KEYS[reason]) || 'err.content_blocked');
    }
    if (errorCode === 'daily_greet_limit') {
      const extraLim = extra && Number(extra.daily_limit);
      const stateLim = state.greets && Number(state.greets.dailyLimit);
      const limit = (Number.isFinite(extraLim) && extraLim > 0)
        ? extraLim
        : ((Number.isFinite(stateLim) && stateLim > 0) ? stateLim : 10);
      return t('err.code_daily_greet_limit', { limit });
    }
    if (errorCode && CODE_ERROR_KEYS[errorCode]) {
      return t(CODE_ERROR_KEYS[errorCode]);
    }
    return t(ACTION_ERROR_KEYS[action] || 'err.request_failed');
  }

  // 诊断码：所有登录失败分支都带可截图定位的原因码
  function diagCode(res) {
    if (!res) return 'unknown_error';
    if (res.reason) return String(res.reason);
    const code = res.error || 'unknown_error';
    return res.status ? code + '_http_' + res.status : code;
  }

  function authFailBanner(res) {
    showTgBanner('err.auth_failed_banner', { code: diagCode(res) });
  }

  function handleAuthExpired(res) {
    if (!isAuthed) return;
    isAuthed = false;
    stopPolling();
    authFailBanner(res);
  }

  /**
   * 统一调用 telegram-api 网关
   * @param {string} action
   * @param {object} [payload]
   * @param {{ silent?: boolean, allowUnauthed?: boolean, timeoutMs?: number }} [opts]
   * @returns {Promise<{ ok: boolean, data?: any, error?: string, reason?: string, status?: number }>}
   */
  async function callGateway(action, payload, opts) {
    const options = opts || {};
    const curInitData = getInitData();
    if (!curInitData) {
      return { ok: false, error: 'missing_init_data', status: 0 };
    }
    if (!options.allowUnauthed && !isAuthed) {
      return { ok: false, error: 'not_authed', status: 0 };
    }

    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timeoutMs = options.timeoutMs || REQUEST_TIMEOUT_MS;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;

    try {
      const res = await fetch(GATEWAY_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SB_KEY
        },
        body: JSON.stringify({
          initData: curInitData,
          action,
          payload: payload || {}
        }),
        signal: ctrl ? ctrl.signal : undefined
      });

      let body = null;
      let jsonFailed = false;
      try {
        body = await res.json();
      } catch (e) {
        body = null;
        jsonFailed = true;
      }

      if (res.status === 401 || (body && body.error === 'unauthorized')) {
        const fail = {
          ok: false,
          error: 'unauthorized',
          reason: (body && body.reason) || (jsonFailed ? 'bad_response_http_401' : 'unauthorized_http_401'),
          status: 401
        };
        if (!options.allowUnauthed) {
          handleAuthExpired(fail);
        }
        return fail;
      }

      if (!res.ok || !body || body.ok !== true) {
        const errCode = (body && typeof body.error === 'string')
          ? body.error
          : (jsonFailed ? 'bad_response' : 'request_failed');
        const reason = body && typeof body.reason === 'string' ? body.reason : undefined;
        const field = body && typeof body.field === 'string' ? body.field : undefined;
        const dailyLimit = body && Number.isFinite(Number(body.daily_limit)) ? Number(body.daily_limit) : undefined;
        const dailyUsed = body && Number.isFinite(Number(body.daily_used)) ? Number(body.daily_used) : undefined;
        const fail = { ok: false, error: errCode, reason, field, daily_limit: dailyLimit, daily_used: dailyUsed, status: res.status };
        if (!options.silent) {
          showToast('err.with_code', { msg: formatGatewayError(action, errCode, reason, field, fail), code: diagCode(fail) });
        }
        return fail;
      }

      return { ok: true, data: body.data, status: res.status };
    } catch (e) {
      const errCode = (e && e.name === 'AbortError') ? 'timeout' : 'network_error';
      if (!options.silent) {
        showToast('err.with_code', { msg: formatGatewayError(action, errCode), code: errCode });
      }
      return { ok: false, error: errCode, status: 0 };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  // 语音路径规范化：完整公开 URL 剥出相对路径，相对路径原样返回，空/非法返回 null
  function resolveVoicePath(v) {
    if (!v || typeof v !== 'string') return null;
    const s = v.trim();
    if (!s) return null;
    const idx = s.indexOf(PUBLIC_VOICE_PREFIX);
    if (idx >= 0) {
      const rel = s.slice(idx + PUBLIC_VOICE_PREFIX.length).split('?')[0].replace(/^\/+/, '');
      return rel || null;
    }
    if (/^https?:\/\//i.test(s) || /^blob:/i.test(s)) return null;
    return s.replace(/^\/+/, '') || null;
  }

  function isOwnValidVoicePath(path) {
    if (!path || !VOICE_PATH_RE.test(path)) return false;
    if (!myTgId) return true;
    return path.startsWith(String(myTgId) + '/');
  }

  // 本地 ss_voice_url 统一存相对路径，旧完整 URL 自动迁移
  let cloudVoiceUrl = '';
  (function migrateLocalVoiceUrl() {
    try {
      const raw = localStorage.getItem('ss_voice_url');
      if (!raw) return;
      const rel = resolveVoicePath(raw);
      if (rel) {
        cloudVoiceUrl = rel;
        if (rel !== raw) localStorage.setItem('ss_voice_url', rel);
      } else {
        localStorage.removeItem('ss_voice_url');
      }
    } catch (e) {}
  })();

  // 语音 signed URL 内存缓存：path -> { url, exp }
  const voiceSignCache = new Map();

  async function signVoicesBatch(paths, opts) {
    const result = new Map();
    if (!isAuthed || !Array.isArray(paths) || !paths.length) return result;
    const now = Date.now();
    const toSign = [];
    const seen = new Set();

    const force = !!(opts && opts.force);
    paths.forEach(p => {
      const rel = resolveVoicePath(p);
      if (!rel || !VOICE_PATH_RE.test(rel) || seen.has(rel)) return;
      seen.add(rel);
      const cached = !force && voiceSignCache.get(rel);
      if (cached && cached.exp > now + 60000) {
        result.set(rel, cached.url);
      } else {
        toSign.push(rel);
      }
    });

    if (!toSign.length) return result;

    // 网关限制单次最多 31 条路径，超长分批请求
    for (let i = 0; i < toSign.length; i += 31) {
      const chunk = toSign.slice(i, i + 31);
      const res = await callGateway('sign_voices', { paths: chunk }, { silent: !(opts && opts.notifyError) });
      if (res.ok && res.data && res.data.urls && typeof res.data.urls === 'object') {
        const exp = Date.now() + VOICE_SIGN_TTL_SEC * 1000;
        Object.keys(res.data.urls).forEach(p => {
          const url = res.data.urls[p];
          if (typeof url === 'string' && url) {
            const rel = resolveVoicePath(p) || p;
            voiceSignCache.set(rel, { url, exp });
            result.set(rel, url);
          }
        });
      }
    }
    return result;
  }

  async function signVoice(path, opts) {
    const rel = resolveVoicePath(path);
    if (!rel) return null;
    const map = await signVoicesBatch([rel], opts);
    return map.get(rel) || null;
  }
  function getValidCachedVoiceUrl(path) {
    const rel = resolveVoicePath(path);
    if (!rel) return null;
    const cached = voiceSignCache.get(rel);
    if (cached && cached.exp > Date.now() + 60000) return cached.url;
    return null;
  }
  window.ssSignVoice = signVoice;
  window.ssGetMyVoicePath = () => resolveVoicePath(cloudVoiceUrl);
  window.ssResignMyVoice = async () => {
    const rel = resolveVoicePath(cloudVoiceUrl);
    if (!rel || !isAuthed) return null;
    const fresh = await signVoice(rel, { force: true, notifyError: false });
    if (fresh) myUrl = fresh;
    return fresh;
  };
  window.ssEnsureMyVoiceUrl = async () => {
    if (myUrl && myUrl.startsWith('blob:')) return myUrl;
    const rel = resolveVoicePath(cloudVoiceUrl);
    if (!rel || !isAuthed) return myUrl;
    const cached = getValidCachedVoiceUrl(rel);
    if (cached) {
      myUrl = cached;
      return cached;
    }
    const fresh = await signVoice(rel, { notifyError: false });
    if (fresh) myUrl = fresh;
    return myUrl;
  };

  // 拉黑名单（内存 Set + localStorage 持久化）
  const blockedIds = new Set();
  window.ssBlockedIds = blockedIds;

  function loadLocalBlocks() {
    try {
      const raw = localStorage.getItem(BLOCKED_STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          arr.forEach(v => {
            const n = Number(v);
            if (Number.isFinite(n) && n > 0) blockedIds.add(n);
          });
        }
      }
    } catch (e) {}
    if (state && Array.isArray(state.blocked)) {
      state.blocked.forEach(sid => {
        const m = typeof sid === 'string' && sid.match(/^tg_(\d+)$/);
        if (m) blockedIds.add(Number(m[1]));
      });
    }
  }

  function saveLocalBlocks() {
    try {
      localStorage.setItem(BLOCKED_STORAGE_KEY, JSON.stringify([...blockedIds]));
    } catch (e) {}
  }

  function purgeBlockedFromMemory() {
    if (!blockedIds.size) return;
    for (let i = SOULS.length - 1; i >= 0; i--) {
      const tid = Number(SOULS[i] && SOULS[i].tgId);
      if (Number.isFinite(tid) && blockedIds.has(tid)) {
        SOULS.splice(i, 1);
      }
    }
    if (state.greets) {
      const keepPeer = g => !(g && g.peer && Number.isFinite(Number(g.peer.tg_id)) && blockedIds.has(Number(g.peer.tg_id)));
      if (Array.isArray(state.greets.received)) state.greets.received = state.greets.received.filter(keepPeer);
      if (Array.isArray(state.greets.sent)) state.greets.sent = state.greets.sent.filter(keepPeer);
      if (Array.isArray(state.greets.exchanged)) state.greets.exchanged = state.greets.exchanged.filter(keepPeer);
    }
    if (Array.isArray(state.heardBy)) {
      state.heardBy = state.heardBy.filter(h => {
        const tid = Number(h && h.tgId);
        return !(Number.isFinite(tid) && blockedIds.has(tid));
      });
    }
  }

  loadLocalBlocks();
  purgeBlockedFromMemory();

  // 邀请参数暂存（骨架不生效：不发奖、不写云端，等邀请 Edge Function 上线再归因）
  function stashPendingInviter() {
    try {
      const startParam = tgUnsafe && typeof tgUnsafe.start_param === 'string' ? tgUnsafe.start_param.trim() : '';
      const m = startParam.match(/^inv_(\d+)$/);
      if (m) {
        const inviterId = Number(m[1]);
        if (Number.isFinite(inviterId) && inviterId > 0 && inviterId !== myTgId) {
          localStorage.setItem(INVITER_STORAGE_KEY, String(inviterId));
        }
      }
      const stored = localStorage.getItem(INVITER_STORAGE_KEY);
      if (stored && myTgId && Number(stored) === myTgId) {
        localStorage.removeItem(INVITER_STORAGE_KEY);
      }
    } catch (e) {}
  }
  stashPendingInviter();

  async function syncBlocksFromCloud() {
    if (!isAuthed) return;
    // 本地名单登录后逐个同步 block 到云端，再拉取合并
    if (blockedIds.size > 0) {
      const localList = [...blockedIds].filter(id => Number.isSafeInteger(id) && id > 0 && id !== myTgId);
      for (const id of localList) {
        await callGateway('block', { target_tg_id: id }, { silent: true });
      }
    }
    const res = await callGateway('get_blocks', {});
    if (!res.ok) return;
    if (Array.isArray(res.data)) {
      res.data.forEach(raw => {
        const tid = Number(raw);
        if (Number.isFinite(tid) && tid > 0) {
          blockedIds.add(tid);
          const sid = 'tg_' + tid;
          if (!state.blocked.includes(sid)) state.blocked.push(sid);
        }
      });
      saveLocalBlocks();
      purgeBlockedFromMemory();
      save();
    }
  }

  window.ssBlockUser = async function(tgId) {
    const id = Number(tgId);
    if (!Number.isFinite(id) || id <= 0) return;
    blockedIds.add(id);
    const sid = 'tg_' + id;
    if (!state.blocked.includes(sid)) state.blocked.push(sid);
    saveLocalBlocks();
    purgeBlockedFromMemory();
    save();
    renderOrbit(); renderSignals(); renderMe();

    if (!isAuthed) return;
    await callGateway('block', { target_tg_id: id });
  };

  window.ssUnblockUser = async function(tgId) {
    const id = Number(tgId);
    if (!Number.isFinite(id) || id <= 0) return;
    blockedIds.delete(id);
    const sid = 'tg_' + id;
    state.blocked = state.blocked.filter(x => x !== sid);
    saveLocalBlocks();
    save();
    renderOrbit(); renderSignals(); renderMe();

    if (!isAuthed) return;
    await callGateway('unblock', { target_tg_id: id });
  };

  async function syncProfile(opts) {
    if (!isAuthed || !state.setupDone || !state.profile.gender || !state.profile.targetGender) return null;
    const options = opts || {};
    const p = state.profile;
    const rawVoicePath = resolveVoicePath(cloudVoiceUrl);
    const voicePath = isOwnValidVoicePath(rawVoicePath) ? rawVoicePath : null;
    const voiceSec = voicePath ? Math.min(60, Math.max(0, Math.round(myDur || 0))) : 0;
    const tags = Array.isArray(p.tags) ? p.tags.slice(0, 4) : [];

    const _cut = typeof safeSlice === 'function' ? safeSlice : (s, m) => String(s || '').slice(0, m);
    const _clean = typeof stripCtrl === 'function' ? stripCtrl : (s) => String(s || '');
    const cleanName = _cut(_clean(p.name || '灵魂旅人').trim(), 32) || '灵魂旅人';
    const cleanCity = _cut(_clean(p.city || state.region || '仰光').trim(), 32) || '仰光';
    const cleanMood = _cut(_clean(p.mood || '深夜失眠中').trim(), 32) || '深夜失眠中';
    const cleanBio = _cut(_clean(p.bio || '', true).trim(), 200);
    const payload = {
      name: cleanName,
      avatar: p.avatar || '🦊',
      gender: p.gender,
      target_gender: p.targetGender,
      city: cleanCity,
      mood: cleanMood,
      bio: cleanBio,
      tags,
      language: getCurrentLang(),
      voice_path: voicePath,
      voice_sec: voiceSec
    };
    if (options.clearAvatar) {
      payload.avatar_path = null;
    } else if (options.avatarPath) {
      payload.avatar_path = options.avatarPath;
      payload.avatar_updated = true;
    }

    const res = await callGateway('save_profile', payload);
    if (res.ok && res.data && res.data.tg_id != null) {
      const tid = Number(res.data.tg_id);
      if (Number.isFinite(tid) && tid > 0) myTgId = tid;
      state.profile.avatarPath = res.data.avatar_path || '';
      state.profile.avatarStatus = res.data.avatar_status || 'none';
      state.profile.voiceStatus = res.data.voice_status || 'none';
      if (res.data.is_visible !== undefined) {
        state.profile.isVisible = res.data.is_visible !== false;
      }
      if (res.data.avatar_url) {
        state.profile.avatarUrl = res.data.avatar_url;
      } else if (!res.data.avatar_path || res.data.avatar_status === 'none' || res.data.avatar_status === 'rejected') {
        state.profile.avatarUrl = '';
      }
      save();
      renderMe();
      return res.data;
    }
    return null;
  }

  let langSyncTimer = null;
  window.ssSyncLanguage = function(lang) {
    if (!isAuthed) return;
    const norm = typeof lang === 'string' ? lang.trim().toLowerCase() : getCurrentLang();
    const safeLang = ALLOWED_LANGS.includes(norm) ? norm : 'my';
    if (langSyncTimer) clearTimeout(langSyncTimer);
    langSyncTimer = setTimeout(() => {
      langSyncTimer = null;
      if (!isAuthed) return;
      callGateway('set_language', { language: safeLang }, { silent: true }).catch(() => {});
    }, 250);
  };

  let setVisibilityInFlight = false;
  window.ssSetVisibility = async function(nextVisible, inputEl) {
    const targetVal = !!nextVisible;
    const prevVal = state.profile.isVisible !== false;
    if (setVisibilityInFlight) {
      if (inputEl) inputEl.checked = prevVal;
      return false;
    }
    if (!isAuthed) {
      state.profile.isVisible = prevVal;
      if (inputEl) inputEl.checked = prevVal;
      renderMe();
      showToast('tg.open_in_tg');
      return false;
    }
    setVisibilityInFlight = true;
    state.profile.isVisible = targetVal;
    save();
    renderMe();
    const toggleEl = inputEl || document.getElementById('meVisToggle');
    if (toggleEl) toggleEl.disabled = true;
    try {
      const res = await callGateway('set_visibility', { is_visible: targetVal }, { silent: true });
      if (!res.ok) {
        state.profile.isVisible = prevVal;
        save();
        renderMe();
        showToast('err.with_code', { msg: formatGatewayError('set_visibility', res.error, res.reason), code: diagCode(res) });
        return false;
      }
      const serverVal = (res.data && typeof res.data.is_visible === 'boolean') ? res.data.is_visible : targetVal;
      state.profile.isVisible = serverVal;
      save();
      renderMe();
      haptic('success');
      showToast(serverVal ? 'me.matching_resumed_toast' : 'me.matching_paused_toast');
      return true;
    } finally {
      setVisibilityInFlight = false;
      const el = document.getElementById('meVisToggle');
      if (el) el.disabled = false;
    }
  };

  window.ssUploadAvatar = async function(blob, localPreviewUrl) {
    if (!isAuthed) {
      showToast('tg.open_in_tg');
      return { ok: false };
    }
    showToast('avatar.uploading');
    const upRes = await callGateway('create_avatar_upload', { mime: 'image/jpeg', ext: 'jpg' });
    if (!upRes.ok || !upRes.data || !upRes.data.signedUrl || !upRes.data.path) {
      return { ok: false };
    }
    try {
      const putRes = await fetchWithTimeout(upRes.data.signedUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'image/jpeg' },
        body: blob
      }, UPLOAD_TIMEOUT_MS);
      if (!putRes.ok) {
        showToast('avatar.upload_failed');
        return { ok: false };
      }
    } catch (e) {
      showToast('avatar.upload_failed');
      return { ok: false };
    }
    state.profile.avatarPath = upRes.data.path;
    state.profile.avatarStatus = 'pending';
    if (localPreviewUrl) state.profile.avatarUrl = localPreviewUrl;
    const saved = await syncProfile({ avatarPath: upRes.data.path });
    if (!saved) return { ok: false };
    haptic('success');
    showToast('avatar.uploaded_toast');
    return { ok: true, data: saved };
  };

  function applyMeProfile(me) {
    if (!me || typeof me !== 'object' || Array.isArray(me)) return null;
    if (me.tg_id != null && Number.isFinite(Number(me.tg_id))) {
      myTgId = Number(me.tg_id);
      state.ownerTgId = myTgId;
    }
    state.setupDone = true;
    state.region = me.city || state.region;
    Object.assign(state.profile, {
      name: me.name || state.profile.name,
      avatar: me.avatar || state.profile.avatar,
      avatarPath: me.avatar_path || '',
      avatarStatus: me.avatar_status || 'none',
      avatarUrl: me.avatar_url || '',
      voiceStatus: me.voice_status || 'none',
      isVisible: me.is_visible !== false,
      gender: me.gender || state.profile.gender,
      targetGender: me.target_gender || state.profile.targetGender,
      city: me.city || state.profile.city,
      mood: me.mood || state.profile.mood,
      bio: me.bio !== undefined && me.bio !== null ? me.bio : state.profile.bio,
      tags: Array.isArray(me.tags) ? me.tags : (Array.isArray(state.profile.tags) ? state.profile.tags : [])
    });
    const myVoicePath = resolveVoicePath(me.voice_path);
    if (myVoicePath) {
      cloudVoiceUrl = myVoicePath;
      myDur = me.voice_sec || 5;
      try { localStorage.setItem('ss_voice_url', myVoicePath); } catch (e) {}
    }
    save();
    closeModal(true);
    return myVoicePath;
  }

  function scheduleOrbitRender() {
    const planetView = document.getElementById('view-planet');
    const planetVisible = !!(planetView && planetView.classList.contains('active'));
    const modalOpen = document.body.classList.contains('modal-open');
    // 弹窗打开时只更新内存数据不重渲染轨道 DOM，避免打断正在播放的声音和已打开的卡片弹窗，等 closeModal 后再补渲
    if (modalOpen) {
      window._orbitPendingRender = true;
    } else if (planetVisible) {
      renderOrbit();
    }
  }

  async function refreshPool(opts) {
    const options = opts || {};
    if (!isAuthed) return false;
    if (poolPollInFlight) return false;
    const now = Date.now();
    if (!options.force && lastPoolFetchAt > 0 && (now - lastPoolFetchAt) < POOL_MIN_INTERVAL_MS) {
      return false;
    }
    poolPollInFlight = true;
    try {
      const poolRes = await callGateway('get_pool', { limit: 30 }, {
        silent: !!options.silent,
        timeoutMs: POOL_LOAD_TIMEOUT_MS
      });
      lastPoolFetchAt = Date.now();
      if (!poolRes.ok) {
        if (!poolLoadedOnce && !SOULS.length) {
          setPoolState('error', diagCode(poolRes));
        }
        return false;
      }

      const users = Array.isArray(poolRes.data) ? poolRes.data : [];
      const visibleUsers = users.filter(u => u && !blockedIds.has(Number(u.tg_id)));

      const pathsToSign = [];
      if (options.myVoicePath) pathsToSign.push(options.myVoicePath);
      visibleUsers.forEach(u => {
        const p = resolveVoicePath(u.voice_path);
        if (p) pathsToSign.push(p);
      });

      const existingById = new Map();
      SOULS.forEach(x => { if (x && x.id) existingById.set(x.id, x); });

      const nextSouls = [];
      const byTgId = new Map();
      visibleUsers.forEach(u => {
        const tid = Number(u.tg_id);
        if (!Number.isFinite(tid)) return;
        const sid = 'tg_' + tid;
        const vPath = resolveVoicePath(u.voice_path);
        const existing = existingById.get(sid);
        const cachedVoice = vPath ? getValidCachedVoiceUrl(vPath) : null;
        const signedVoice = vPath
          ? (cachedVoice || (existing && existing.voicePath === vPath ? existing.voiceUrl : null))
          : null;
        const soulObj = {
          id: sid, tgId: tid, name: u.name || t('common.soul_num', { num: String(tid).slice(-4) }), gender: u.gender,
          avatar: u.avatar || '🦊', avatarUrl: u.avatar_url || null, bg: pickBg(tid),
          planet: u.mood || '同频灵魂', city: u.city || '仰光',
          sec: u.voice_sec || 6, voiceUrl: signedVoice, voicePath: vPath,
          voiceStatus: u.voice_status || null,
          bio: u.bio || ''
        };
        let target;
        if (existing) {
          Object.assign(existing, soulObj);
          target = existing;
        } else {
          target = soulObj;
        }
        nextSouls.push(target);
        byTgId.set(tid, target);
      });

      // 以云端匹配池为准全量对齐 SOULS，移除已下线/被拉黑条目并更新改名等字段
      SOULS.splice(0, SOULS.length, ...nextSouls);
      poolLoadedOnce = true;
      clearPoolWatchdog();
      const ps = getPoolState();
      ps.status = 'ready';
      ps.errorCode = '';

      // 异步后台批量签名语音，不阻塞首屏卡片渲染
      if (pathsToSign.length) {
        signVoicesBatch(pathsToSign).then(signedMap => {
          if (options.myVoicePath && signedMap.has(options.myVoicePath)) {
            myUrl = signedMap.get(options.myVoicePath);
          }
          SOULS.forEach(s => {
            if (s && s.voicePath && signedMap.has(s.voicePath)) {
              s.voiceUrl = signedMap.get(s.voicePath);
            }
          });
        }).catch(() => {});
      }

      let stateChanged = false;
      if (state.greets) {
        ['received', 'sent', 'exchanged'].forEach(key => {
          const list = state.greets[key];
          if (!Array.isArray(list)) return;
          list.forEach(g => {
            if (!g || !g.peer) return;
            const soul = byTgId.get(Number(g.peer.tg_id));
            if (!soul) return;
            if (soul.name && g.peer.name !== soul.name) { g.peer.name = soul.name; stateChanged = true; }
            if (soul.avatar && g.peer.avatar !== soul.avatar) { g.peer.avatar = soul.avatar; stateChanged = true; }
            if (soul.avatarUrl !== undefined && g.peer.avatar_url !== soul.avatarUrl) { g.peer.avatar_url = soul.avatarUrl; stateChanged = true; }
            if (soul.city && g.peer.city !== soul.city) { g.peer.city = soul.city; stateChanged = true; }
            const nextVp = soul.voicePath || null;
            const nextVs = nextVp ? (soul.sec || 0) : 0;
            if ((g.peer.voice_path || null) !== nextVp) { g.peer.voice_path = nextVp; stateChanged = true; }
            if ((g.peer.voice_sec || 0) !== nextVs) { g.peer.voice_sec = nextVs; stateChanged = true; }
          });
        });
      }
      if (activeSoul && activeSoul.tgId) {
        const cur = byTgId.get(Number(activeSoul.tgId));
        if (cur) {
          activeSoul.name = cur.name;
          activeSoul.avatar = cur.avatar;
          activeSoul.avatarUrl = cur.avatarUrl;
          activeSoul.city = cur.city;
          activeSoul.planet = cur.planet;
          activeSoul.bio = cur.bio;
          activeSoul.voicePath = cur.voicePath;
          activeSoul.voiceUrl = cur.voiceUrl;
          activeSoul.sec = cur.sec;
          activeSoul.voiceStatus = cur.voiceStatus;
          if (typeof window.ssSyncOpenCard === 'function') window.ssSyncOpenCard(activeSoul);
        }
      }
      if (Array.isArray(state.heardBy)) {
        state.heardBy.forEach(h => {
          if (!h) return;
          const soul = byTgId.get(Number(h.tgId));
          if (!soul) return;
          if (soul.name && h.name !== soul.name) { h.name = soul.name; stateChanged = true; }
          if (soul.avatar && h.avatar !== soul.avatar) { h.avatar = soul.avatar; stateChanged = true; }
          if (soul.avatarUrl !== undefined && h.avatarUrl !== soul.avatarUrl) { h.avatarUrl = soul.avatarUrl; stateChanged = true; }
        });
      }
      if (stateChanged) save();

      if (!options.skipRender) {
        scheduleOrbitRender();
        const signalsView = document.getElementById('view-signals');
        if (stateChanged || (signalsView && signalsView.classList.contains('active'))) {
          renderSignals();
        }
      }
      return true;
    } finally {
      poolPollInFlight = false;
    }
  }

  window.ssRefreshPool = refreshPool;

  window.ssRetryPoolLoad = async function() {
    if (poolPollInFlight || bootstrapInFlight) return false;
    poolLoadedOnce = false;
    setPoolState('loading', '');
    startPoolWatchdog(isAuthed ? 'pool_timeout' : 'auth_timeout');
    if (!isAuthed) {
      return runBootstrap();
    }
    const ok = await refreshPool({ force: true, silent: false });
    if (ok) {
      refreshListens(true);
      refreshGreets(true);
      startPolling();
    }
    return ok;
  };

  async function loadPoolAndVoices(myVoicePath) {
    return refreshPool({ myVoicePath, force: true, silent: false, skipRender: false });
  }

  async function refreshListens(isPoll) {
    if (!isAuthed) return;
    if (isPoll && listenPollInFlight) return;
    if (isPoll) listenPollInFlight = true;
    try {
      const res = await callGateway('get_listens', { limit: 50 }, { silent: !!isPoll });
      if (!res.ok) {
        if (isPoll) {
          listenFailStreak += 1;
          if (listenFailStreak >= POLL_FAIL_ALERT_THRESHOLD && !listenFailNotified) {
            listenFailNotified = true;
            showToast('err.listen_poll_paused');
          }
        }
        return;
      }
      listenFailStreak = 0;
      listenFailNotified = false;

      const rows = Array.isArray(res.data) ? res.data : [];
      const list = rows
        .filter(r => r && !blockedIds.has(Number(r.listener_tg_id)))
        .map(r => {
          const dt = r.created_at ? new Date(r.created_at) : null;
          const timeStr = (dt && !isNaN(dt.getTime())) ? dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
          return {
            tgId: r.listener_tg_id,
            name: r.name || '神秘灵魂',
            avatar: r.avatar || '🦊',
            avatarUrl: r.avatar_url || null,
            bg: pickBg(r.listener_tg_id),
            time: timeStr
          };
        });

      if (isPoll && lastListenCount !== null && list.length > lastListenCount) {
        showToast('voice.someone_heard');
      }
      lastListenCount = list.length;

      state.heardBy = list;
      save(); renderSignals(); renderMe();
    } finally {
      if (isPoll) listenPollInFlight = false;
    }
  }

  function enrichGreetPeer(g) {
    if (!g || !g.peer) return g;
    const pid = Number(g.peer.tg_id);
    const poolSoul = SOULS.find(s => s && Number(s.tgId) === pid);
    const peer = {
      ...g.peer,
      bg: pickBg(pid)
    };
    if (poolSoul) {
      if (poolSoul.name) peer.name = poolSoul.name;
      if (poolSoul.avatar) peer.avatar = poolSoul.avatar;
      if (poolSoul.avatarUrl !== undefined) peer.avatar_url = poolSoul.avatarUrl;
      if (poolSoul.city) peer.city = poolSoul.city;
      if (poolSoul.planet) peer.mood = poolSoul.planet;
      if (poolSoul.bio !== undefined) peer.bio = poolSoul.bio;
      const vp = poolSoul.voicePath || null;
      peer.voice_path = vp;
      peer.voice_sec = vp ? (poolSoul.sec || 0) : 0;
    }
    return {
      ...g,
      peer
    };
  }

  async function refreshGreets(isPoll) {
    if (!isAuthed) return;
    if (isPoll && greetPollInFlight) return;
    if (isPoll) greetPollInFlight = true;
    try {
      const res = await callGateway('list_greets', {}, { silent: !!isPoll });
      if (!res.ok) {
        if (isPoll) {
          greetFailStreak += 1;
          if (greetFailStreak >= POLL_FAIL_ALERT_THRESHOLD && !greetFailNotified) {
            greetFailNotified = true;
            showToast('err.greet_poll_paused');
          }
        }
        return;
      }
      greetFailStreak = 0;
      greetFailNotified = false;

      const d = res.data || {};
      const notBlocked = g => !(g && g.peer && blockedIds.has(Number(g.peer.tg_id)));
      const received = (Array.isArray(d.received) ? d.received : []).filter(notBlocked).map(enrichGreetPeer);
      const sent = (Array.isArray(d.sent) ? d.sent : []).filter(notBlocked).map(enrichGreetPeer);
      const exchanged = (Array.isArray(d.exchanged) ? d.exchanged : []).filter(notBlocked).map(enrichGreetPeer);

      const nextReceivedIds = new Set(received.map(g => Number(g.id)));
      const nextExchangedIds = new Set(exchanged.map(g => Number(g.id)));

      if (isPoll && knownReceivedIds !== null && knownExchangedIds !== null) {
        let hasNewReceived = false;
        for (const id of nextReceivedIds) {
          if (!knownReceivedIds.has(id)) { hasNewReceived = true; break; }
        }
        let hasNewExchanged = false;
        for (const id of nextExchangedIds) {
          if (!knownExchangedIds.has(id) && !selfAcceptedGreetIds.has(id)) {
            hasNewExchanged = true; break;
          }
        }
        if (hasNewExchanged) {
          showToast('greet.new_exchanged_toast');
        } else if (hasNewReceived) {
          showToast('greet.new_received_toast');
        }
      }

      knownReceivedIds = nextReceivedIds;
      knownExchangedIds = nextExchangedIds;

      state.greets = {
        received,
        sent,
        exchanged,
        dailyUsed: Number(d.daily_used) || 0,
        dailyLimit: Number(d.daily_limit) || 10
      };
      if (activeSoul && activeSoul.tgId) {
        const tid = Number(activeSoul.tgId);
        const inPool = SOULS.some(s => s && Number(s.tgId) === tid);
        if (!inPool) {
          const allG = [...received, ...sent, ...exchanged];
          const hit = allG.find(g => g && g.peer && Number(g.peer.tg_id) === tid);
          if (hit && hit.peer) {
            if (hit.peer.name) activeSoul.name = hit.peer.name;
            if (hit.peer.avatar) activeSoul.avatar = hit.peer.avatar;
            if (hit.peer.avatar_url !== undefined) activeSoul.avatarUrl = hit.peer.avatar_url;
            if (hit.peer.city) activeSoul.city = hit.peer.city;
            if (hit.peer.mood) activeSoul.planet = hit.peer.mood;
            if (hit.peer.bio !== undefined) activeSoul.bio = hit.peer.bio;
            if (typeof window.ssSyncOpenCard === 'function') window.ssSyncOpenCard(activeSoul);
          }
        }
      }
      save(); renderSignals(); renderMe();
      if (typeof window.ssUpdateCardQuota === 'function') window.ssUpdateCardQuota();
      if (typeof window.ssSyncSwipeCard === 'function') window.ssSyncSwipeCard();
    } finally {
      if (isPoll) greetPollInFlight = false;
    }
  }

  window.ssSendGreet = async function(soul) {
    if (!isAuthed || !soul || !soul.tgId) {
      showToast('tg.open_in_tg');
      return false;
    }
    if (state.profile && state.profile.isVisible === false) {
      showToast('greet.paused_self_tip');
      return false;
    }
    const tid = Number(soul.tgId);
    if (!Number.isFinite(tid) || tid <= 0) return false;
    if (sendGreetInFlight.has(tid)) return false;
    sendGreetInFlight.add(tid);
    try {
      const res = await callGateway('send_greet', { target_tg_id: tid }, { silent: true });
      if (!res.ok) {
        if (res.error === 'daily_greet_limit' && state.greets) {
          if (Number.isFinite(res.daily_limit) && res.daily_limit > 0) {
            state.greets.dailyLimit = res.daily_limit;
          }
          if (Number.isFinite(res.daily_used) && res.daily_used >= 0) {
            state.greets.dailyUsed = res.daily_used;
          } else if (state.greets.dailyLimit > 0) {
            state.greets.dailyUsed = Math.max(Number(state.greets.dailyUsed) || 0, state.greets.dailyLimit);
          }
          save(); renderSignals();
          if (typeof window.ssUpdateCardQuota === 'function') window.ssUpdateCardQuota();
        }
        if (
          res.error === 'daily_greet_limit' ||
          res.error === 'already_greeted' ||
          res.error === 'matching_paused' ||
          res.error === 'target_paused'
        ) {
          showToast(formatGatewayError('send_greet', res.error, res.reason, res.field, res));
        } else {
          showToast('err.with_code', { msg: formatGatewayError('send_greet', res.error, res.reason, res.field, res), code: diagCode(res) });
        }
        return false;
      }
      if (res.data && state.greets) {
        if (Number.isFinite(Number(res.data.daily_used))) {
          state.greets.dailyUsed = Number(res.data.daily_used);
        }
        if (Number.isFinite(Number(res.data.daily_limit)) && Number(res.data.daily_limit) > 0) {
          state.greets.dailyLimit = Number(res.data.daily_limit);
        }
        save(); renderSignals();
        if (typeof window.ssUpdateCardQuota === 'function') window.ssUpdateCardQuota();
      }
      haptic('success');
      showToast('greet.sent_toast');
      await refreshGreets(false);
      return true;
    } finally {
      sendGreetInFlight.delete(tid);
    }
  };

  window.ssRespondGreet = async function(greetId, decision) {
    if (!isAuthed) {
      showToast('tg.open_in_tg');
      return false;
    }
    const gid = Number(greetId);
    if (!Number.isFinite(gid) || gid <= 0) return false;
    if (respondGreetInFlight.has(gid)) return false;
    respondGreetInFlight.add(gid);
    try {
      const res = await callGateway('respond_greet', { greet_id: gid, decision });
      if (!res.ok) return false;
      haptic('success');
      if (decision === 'accept') {
        selfAcceptedGreetIds.add(gid);
        const uname = res.data && typeof res.data.tg_username === 'string' ? res.data.tg_username.trim() : '';
        if (uname) {
          showToast('greet.accepted_toast');
        } else {
          showToast('greet.accepted_no_username_toast');
        }
      } else {
        showToast('greet.declined_toast');
      }
      await refreshGreets(false);
      return true;
    } finally {
      respondGreetInFlight.delete(gid);
    }
  };

  function stopPolling() {
    if (greetPollTimer) {
      clearInterval(greetPollTimer);
      greetPollTimer = null;
    }
    if (listenPollTimer) {
      clearInterval(listenPollTimer);
      listenPollTimer = null;
    }
    if (poolPollTimer) {
      clearInterval(poolPollTimer);
      poolPollTimer = null;
    }
  }

  function startPolling() {
    stopPolling();
    if (!isAuthed || document.hidden) return;
    greetPollTimer = setInterval(() => {
      if (!document.hidden && isAuthed) refreshGreets(true);
    }, GREET_POLL_MS);
    listenPollTimer = setInterval(() => {
      if (!document.hidden && isAuthed) refreshListens(true);
    }, LISTEN_POLL_MS);
    poolPollTimer = setInterval(() => {
      if (!document.hidden && isAuthed) refreshPool({ isPoll: true, silent: true });
    }, POOL_POLL_MS);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopPolling();
      if (isRec || recStarting) stopMyRecord(true);
    } else if (isAuthed) {
      refreshGreets(true);
      refreshListens(true);
      refreshPool({ isPoll: true, silent: true, force: true });
      startPolling();
    }
  });

  async function loadCloudData(meData) {
    if (!isAuthed) return;

    let myVoicePath = null;
    if (meData) {
      myVoicePath = applyMeProfile(meData);
    } else if (state.setupDone) {
      const saved = await syncProfile();
      if (saved) myVoicePath = resolveVoicePath(saved.voice_path);
    }

    // 立即同步首屏骨架屏与头部，避免关掉引导弹窗后白屏
    renderHeader(); renderRegion(); renderOrbit(); renderMe();

    if (!state.setupDone) {
      clearPoolWatchdog();
      return;
    }

    if (!poolLoadedOnce && !SOULS.length) {
      startPoolWatchdog('pool_timeout');
    }

    // 并行拉取匹配池、拉黑、收听、爱心，不再串行阻塞首屏卡片
    await Promise.allSettled([
      loadPoolAndVoices(myVoicePath),
      syncBlocksFromCloud().then(() => {
        if (poolLoadedOnce) scheduleOrbitRender();
      }),
      refreshListens(false),
      refreshGreets(false)
    ]);

    renderHeader(); renderRegion(); renderOrbit(); renderSignals(); renderMe();
    startPolling();
  }

  // 接管原前端关键动作，仅在已鉴权时同步写入网关
  const _confirmOnboard = window.confirmOnboard;
  window.confirmOnboard = function() {
    if (!poolLoadedOnce && !SOULS.length) {
      const ps = getPoolState();
      ps.status = 'loading';
      ps.errorCode = '';
      startPoolWatchdog('pool_timeout');
    }
    _confirmOnboard();
    if (!isAuthed) return;
    syncProfile().then(saved => {
      if (saved && blockedIds.size > 0) syncBlocksFromCloud();
      if (saved) refreshPool({ myVoicePath: resolveVoicePath(saved.voice_path), force: true, silent: true });
      else if (!poolLoadedOnce && !SOULS.length) setPoolState('error', 'save_profile_failed');
    });
  };

  const _saveEdit = window.saveEdit;
  window.saveEdit = function() {
    if (_saveEdit() === false) return false;
    const clearAvatar = !!window._ssClearAvatarPending;
    window._ssClearAvatarPending = false;
    syncProfile(clearAvatar ? { clearAvatar: true } : undefined);
  };

  const _applyRegion = window.applyRegion;
  window.applyRegion = function(c) { _applyRegion(c); syncProfile(); };

  const _setMood = window.setMood;
  window.setMood = function(i) { _setMood(i); syncProfile(); };

  window.ssPlaySoulVoice = async function(targetSoul, el, opts) {
    const options = opts || {};
    const isAuto = !!options.isAutoplay;
    const mode = options.mode === 'swipe' ? 'swipe' : 'modal';
    if (!targetSoul || !el) return;
    const key = 's_' + targetSoul.id;
    if (!isAuto && vKey === key) {
      voicePlayReqSeq++;
      stopAll();
      return;
    }
    if (!targetSoul.voicePath && !targetSoul.voiceUrl) {
      if (!isAuto) showToast('voice.no_voice');
      return;
    }
    const reqSeq = ++voicePlayReqSeq;
    let url = null;
    if (targetSoul.voicePath && isAuthed) {
      url = getValidCachedVoiceUrl(targetSoul.voicePath);
      if (!url) {
        url = await signVoice(targetSoul.voicePath, { notifyError: false });
      }
      if (url) targetSoul.voiceUrl = url;
    } else {
      url = targetSoul.voiceUrl || null;
    }
    if (reqSeq !== voicePlayReqSeq) return;
    if (mode === 'modal') {
      if (!activeSoul || activeSoul.id !== targetSoul.id || !document.body.classList.contains('modal-open')) return;
    } else {
      const pv = document.getElementById('view-planet');
      const cur = typeof window.ssGetCurrentSwipeSoul === 'function' ? window.ssGetCurrentSwipeSoul() : null;
      if (!pv || !pv.classList.contains('active') || document.body.classList.contains('modal-open') || !cur || cur.id !== targetSoul.id) return;
      if (isAuto && typeof window.isSwipeMuted === 'function' && window.isSwipeMuted()) return;
    }
    const curEl = document.getElementById(mode === 'modal' ? 'soulVP' : 'swipeVP');
    if (!curEl || !curEl.isConnected) return;
    if (!url) {
      if (!isAuto) showToast('err.with_code', { msg: t('voice.play_failed'), code: 'sign_failed' });
      return;
    }
    let listenRecorded = false;
    const recordListenOnce = () => {
      if (listenRecorded || !isAuthed || !targetSoul.tgId) return;
      listenRecorded = true;
      callGateway('record_listen', { target_tg_id: Number(targetSoul.tgId) }, { silent: isAuto });
    };
    playVoice(key, curEl, targetSoul.sec, null, url, {
      isAutoplay: isAuto,
      voicePath: targetSoul.voicePath,
      onStarted: recordListenOnce,
      resign: async () => {
        if (!targetSoul.voicePath || !isAuthed) return null;
        const fresh = await signVoice(targetSoul.voicePath, { force: true, notifyError: false });
        if (fresh) targetSoul.voiceUrl = fresh;
        return fresh;
      }
    });
  };

  window.toggleSoulVoice = async function() {
    const el = document.getElementById('soulVP');
    if (!activeSoul || !el) return;
    return window.ssPlaySoulVoice(activeSoul, el, { isAutoplay: false, mode: 'modal' });
  };

  const _submitReport = window.submitReport;
  window.submitReport = function(i) {
    const peer = activeSoul;
    const rs = ['广告引流', '色情低俗', '诈骗骚扰', '不感兴趣'];
    _submitReport(i);
    if (peer && peer.tgId) {
      window.ssBlockUser(peer.tgId);
    }
    if (!isAuthed || !peer || !peer.tgId) return;
    callGateway('report', { target_tg_id: Number(peer.tgId), reason: rs[i] || '其他' });
  };

  // 接管录音，录完走网关 create_voice_upload 拿 signedUrl -> PUT 上传 -> save_profile 同步
  window.toggleMyRecord = async function() {
    haptic('medium');
    if (isRec) return stopMyRecord(false);
    if (recStarting) return;
    stopAll();
    if (!window.MediaRecorder) return showToast('voice.rec_unsupported_env');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return showToast('voice.rec_unsupported');
    recStarting = true;
    recCancelled = false;
    let stream = null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        if (!audioCtx || audioCtx.state === 'closed') audioCtx = new AC();
        if (audioCtx.resume) audioCtx.resume().catch(() => {});
      }
    } catch (e) { audioCtx = null; }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const meView = document.getElementById('view-me');
      if (recCancelled || document.hidden || (meView && !meView.classList.contains('active'))) {
        stream.getTracks().forEach(tr => tr.stop());
        if (audioCtx) { try { audioCtx.close(); } catch (_) {} audioCtx = null; }
        recStarting = false;
        return;
      }
      recStream = stream;
      const localChunks = [];
      chunks = localChunks;
      const mime = pickRecMime();
      rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      rec.ondataavailable = e => { if (e.data && e.data.size > 0) localChunks.push(e.data); };
      rec.onerror = () => {
        stopMyRecord(true);
        showToast('voice.play_failed');
      };
      rec.onstop = async () => {
        const wasCancelled = recCancelled;
        recCancelled = false;
        stream.getTracks().forEach(tr => tr.stop());
        if (recStream === stream) recStream = null;
        if (wasCancelled || !localChunks.length) return;
        const actualMime = rec.mimeType || mime || 'audio/webm';
        const normMime = (typeof normalizeAudioMime === 'function' ? normalizeAudioMime(actualMime) : '') || actualMime.split(';')[0].trim().toLowerCase() || 'audio/webm';
        const uploadMime = AUDIO_MIME_TO_EXT[normMime] ? normMime : 'audio/webm';
        const uploadExt = AUDIO_MIME_TO_EXT[uploadMime];
        const blob = new Blob(localChunks, { type: uploadMime });
        if (myUrl && myUrl.startsWith('blob:')) URL.revokeObjectURL(myUrl);
        myUrl = URL.createObjectURL(blob);
        myDur = Math.max(1, Math.round((Date.now() - recTs) / 1000));
        const vtEl = document.getElementById('myVoiceTime');
        const rbEl = document.getElementById('recBtn');
        if (vtEl) vtEl.textContent = fmt(myDur);
        if (rbEl) rbEl.textContent = t('me.rec_rerecord');
        if (!isAuthed) {
          showToast('voice.rec_done');
          return;
        }
        showToast('voice.uploading');
        const upRes = await callGateway('create_voice_upload', { mime: uploadMime, ext: uploadExt });
        if (!upRes.ok || !upRes.data || !upRes.data.signedUrl || !upRes.data.path) {
          return;
        }
        try {
          const putRes = await fetchWithTimeout(upRes.data.signedUrl, {
            method: 'PUT',
            headers: { 'Content-Type': uploadMime },
            body: blob
          }, UPLOAD_TIMEOUT_MS);
          if (!putRes.ok) {
            showToast('voice.upload_failed_local');
            return;
          }
          cloudVoiceUrl = upRes.data.path;
          try { localStorage.setItem('ss_voice_url', upRes.data.path); } catch (e) {}
          const saved = await syncProfile();
          if (saved) {
            showToast('voice.synced');
          }
        } catch (e) {
          showToast('voice.upload_failed_local');
        }
      };
      try {
        if (audioCtx) {
          analyser = audioCtx.createAnalyser(); analyser.fftSize = 64;
          audioCtx.createMediaStreamSource(stream).connect(analyser);
        } else analyser = null;
      } catch (e) { analyser = null; }
      recTs = Date.now(); rec.start(); isRec = true; recStarting = false;
      const pl = document.getElementById('myVoicePlayer'), btn = document.getElementById('recBtn'), st = document.getElementById('recStatus');
      pl.classList.add('recording'); st.classList.add('show'); btn.textContent = t('me.rec_stop'); btn.classList.add('rec-on');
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
        if (sec >= 15) stopMyRecord(false);
      }, 85);
    } catch (e) {
      recStarting = false;
      if (stream) { try { stream.getTracks().forEach(tr => tr.stop()); } catch (_) {} }
      if (recStream === stream) recStream = null;
      if (audioCtx) { try { audioCtx.close(); } catch (_) {} audioCtx = null; }
      showToast('voice.mic_denied');
    }
  };

  // 启动验活流程：无 initData -> 错误可重试；有 initData -> get_me 验活（返回 null 也算鉴权成功）
  async function runBootstrap() {
    if (bootstrapInFlight) return false;
    bootstrapInFlight = true;
    try {
      const curInitData = getInitData();
      if (!curInitData) {
        showTgBanner('tg.open_in_tg_banner', { code: 'missing_init_data' });
        if (!poolLoadedOnce && !SOULS.length) {
          setPoolState('error', 'missing_init_data');
        }
        return false;
      }
      if (!poolLoadedOnce && !SOULS.length) {
        const ps = getPoolState();
        ps.status = 'loading';
        ps.errorCode = '';
        startPoolWatchdog('auth_timeout');
        scheduleOrbitRender();
      }
      const res = await callGateway('get_me', {}, {
        allowUnauthed: true,
        silent: true,
        timeoutMs: POOL_LOAD_TIMEOUT_MS
      });
      if (!res.ok) {
        authFailBanner(res);
        if (!poolLoadedOnce && !SOULS.length) {
          setPoolState('error', diagCode(res));
        }
        return false;
      }
      isAuthed = true;
      if (res.data && typeof res.data === 'object' && res.data.tg_id != null && Number.isFinite(Number(res.data.tg_id))) {
        myTgId = Number(res.data.tg_id);
      }
      if (myTgId && state.ownerTgId && Number(state.ownerTgId) !== myTgId) {
        // 切换 Telegram 账号时清理上一个账号的本地缓存，防止拉黑/互动串号
        blockedIds.clear();
        state.blocked = [];
        state.heardBy = [];
        state.greets = EMPTY_GREETS();
        state.setupDone = false;
        saveLocalBlocks();
        save();
      }
      if (myTgId) {
        state.ownerTgId = myTgId;
        save();
      }
      stashPendingInviter();
      await loadCloudData(res.data || null);
      return true;
    } finally {
      bootstrapInFlight = false;
    }
  }
  runBootstrap();
})();
