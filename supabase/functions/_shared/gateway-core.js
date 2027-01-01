// YinThan Edge Function 网关核心逻辑（纯 JS，依赖注入 db/storage/verifyInitData/now，便于 Node mock 单测）
import { guardMessage } from "./guard-core.js";

export const ALLOWED_ORIGIN = "https://shuiyuanm0-ship-it.github.io";
export const ALLOWED_ORIGINS = [
  "https://yinthan.pages.dev",
  ALLOWED_ORIGIN,
  "https://rawcdn.githack.com",
];
const ALLOWED_ORIGIN_SET = new Set(ALLOWED_ORIGINS);
export const MAX_INIT_DATA_BYTES = 16 * 1024;
export const MAX_BODY_BYTES = 32 * 1024;
export const VOICE_SIGN_TTL_SEC = 3600;
export const AVATAR_SIGN_TTL_SEC = 3600;
export const MOD_SIGN_TTL_SEC = 600;
export const MOD_PENDING_LIMIT = 20;
export const DAILY_GREET_LIMIT = 10;
export const DAILY_GREET_LIMIT_NEW = 10;
export const DAILY_GREET_LIMIT_REGULAR = 20;
export const GREET_REGULAR_AGE_MS = 7 * 24 * 60 * 60 * 1000;
// 每日爱心限次按仰光时间 Asia/Yangon (UTC+06:30，无夏令时) 自然日 00:00 起算
export const GREET_TZ_NAME = "Asia/Yangon";
export const GREET_TZ_OFFSET_MS = 390 * 60 * 1000;
// 主入口：Cloudflare Pages 单文件版（/start 无重定向；start.html 会 308 到 /start）。
// GitHub Pages 保留备份（缅甸偶发 ERR_CONNECTION_CLOSED）；rawcdn.githack 有中间页禁用。
export const MINI_APP_URL = "https://yinthan.pages.dev/start";
export const EXPECTED_BOT_USERNAME = "YinThanBot";
export const NOTIFY_TIMEOUT_MS = 3000;

export const BOT_SETUP_COPY = {
  my: {
    description:
      "YinThan — နားထောင်ကြည့်၊ ရင်ခုန်ရင် အသည်းပို့လိုက် ❤️ အသံနဲ့ စတွေ့တဲ့နေရာ။ 18+",
    short_description: "အသံနဲ့ စတွေ့မယ် ❤️ 18+",
  },
  zh: {
    description:
      "YinThan 心声 — 先听声音，心动再发爱心 ❤️ 同意后交换账号。18+",
    short_description: "先听声音，心动发爱心 ❤️ 18+",
  },
  en: {
    description:
      "YinThan — hear the voice first, send a heart if it clicks ❤️ Exchange accounts only after both agree. 18+",
    short_description: "Hear first, heart if it clicks ❤️ 18+",
  },
};

// 机器人通知三语文案（与前端默认语言保持一致，无档案或无值默认回退 my；缅语待 AB 校对）
export const GREET_NOTIFY_COPY = {
  greet_received: {
    zh: "有人喜欢你的声音 ❤️ 打开 YinThan 看看",
    en: "Someone likes your voice ❤️ Open YinThan to see",
    // 缅语待 AB 校对
    my: "တစ်ယောက်ယောက်က မင်းအသံကို သဘောကျနေတယ် ❤️ YinThan ဖွင့်ကြည့်လိုက်နော်",
  },
  greet_accepted: {
    zh: "对方同意了，已交换账号 ❤️ 打开 YinThan 看看",
    en: "They accepted! Accounts exchanged ❤️ Open YinThan to see",
    // 缅语待 AB 校对
    my: "တစ်ဖက်က လက်ခံလိုက်ပြီ၊ အကောင့်လဲပြီးပြီနော် ❤️ YinThan ဖွင့်ကြည့်လိုက်",
  },
  open_app_btn: {
    zh: "打开 YinThan",
    en: "Open YinThan",
    // 缅语待 AB 校对
    my: "YinThan ဖွင့်မယ်",
  },
};

const ALLOWED_LANGUAGES = new Set(["zh", "en", "my"]);
const DEFAULT_LANGUAGE = "my";

function resolveNotifyLang(profile) {
  const raw =
    profile && typeof profile.language === "string"
      ? profile.language.trim().toLowerCase()
      : "";
  if (ALLOWED_LANGUAGES.has(raw)) return raw;
  return DEFAULT_LANGUAGE;
}

export function buildGreetNotifyPayload(type, chatId, profile) {
  const lang = resolveNotifyLang(profile);
  const templates = GREET_NOTIFY_COPY[type] || GREET_NOTIFY_COPY.greet_received;
  const text = templates[lang] || templates[DEFAULT_LANGUAGE];
  const btnText =
    GREET_NOTIFY_COPY.open_app_btn[lang] ||
    GREET_NOTIFY_COPY.open_app_btn[DEFAULT_LANGUAGE];
  return {
    chat_id: chatId,
    text,
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: btnText,
            web_app: { url: MINI_APP_URL },
          },
        ],
      ],
    },
  };
}

/**
 * 创建 Telegram Bot sendMessage 通知器（带 AbortController 超时与静默容错）。
 * 403（未 /start 或拉黑）与其他错误均静默忽略，绝不抛出异常、绝不打印 token。
 */
export function createTelegramNotifier({
  botToken,
  fetchImpl,
  timeoutMs = NOTIFY_TIMEOUT_MS,
} = {}) {
  const token = typeof botToken === "string" ? botToken.trim() : "";
  const effectiveTimeout =
    typeof timeoutMs === "number" && Number.isFinite(timeoutMs) && timeoutMs > 0
      ? timeoutMs
      : NOTIFY_TIMEOUT_MS;

  return async function notifyTelegram(payload) {
    if (!token || typeof fetchImpl !== "function" || !payload || !isPositiveSafeInt(payload.chat_id)) {
      return { ok: false, skipped: true };
    }

    const controller = new AbortController();
    let timer = null;
    const timeoutPromise = new Promise((resolve) => {
      timer = setTimeout(() => {
        try {
          controller.abort();
        } catch {
          // ignore abort errors
        }
        resolve({ ok: false, timedOut: true });
      }, effectiveTimeout);
    });

    const requestPromise = (async () => {
      try {
        const resp = await fetchImpl(
          `https://api.telegram.org/bot${token}/sendMessage`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            signal: controller.signal,
          },
        );
        if (!resp || !resp.ok) {
          return { ok: false, status: resp ? resp.status : 0 };
        }
        return { ok: true, status: resp.status };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.name : "unknown_error",
        };
      }
    })();

    try {
      return await Promise.race([requestPromise, timeoutPromise]);
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
  };
}

const ALLOWED_GENDERS = new Set(["男生", "女生"]);
const ALLOWED_AVATARS = new Set(["🦊", "🐱", "🦉", "🐳", "🐰", "🐼", "🦋", "🌙", "🪐"]);
const REPORT_REASONS = new Set([
  "广告引流",
  "色情低俗",
  "诈骗骚扰",
  "不感兴趣",
  "其他",
]);
export const NON_VIOLATION_REPORT_REASONS = new Set(["不感兴趣"]);

export function isViolationReportReason(reason) {
  return REPORT_REASONS.has(reason) && !NON_VIOLATION_REPORT_REASONS.has(reason);
}

const AUDIO_MIME_TO_EXT = {
  "audio/mp4": "m4a",
  "audio/m4a": "m4a",
  "audio/x-m4a": "m4a",
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mpeg": "mp3",
};
const ALLOWED_AUDIO_EXTS = new Set(["m4a", "webm", "ogg", "mp3"]);

const IMAGE_MIME_TO_EXT = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const ALLOWED_IMAGE_EXTS = new Set(["jpg", "jpeg", "png", "webp"]);

const VOICE_PATH_RE = /^(\d+)\/[a-zA-Z0-9._-]+$/;
const AVATAR_PATH_RE = /^(\d+)\/avatar\.(jpg|jpeg|png|webp)$/;

export const ME_SELECT_COLS =
  "tg_id,name,avatar,avatar_path,avatar_status,gender,target_gender,city,mood,bio,tags,language,is_visible,voice_path,voice_sec,voice_status,account_status,created_at,updated_at,last_active_at";
const POOL_SELECT_COLS =
  "tg_id,name,avatar,avatar_path,avatar_status,gender,city,mood,bio,tags,voice_path,voice_sec,voice_status,last_active_at";

// 每 tg_id 每 action 的默认限频配置（窗口 60 秒）
// 注意：Edge Function 运行在无状态 isolate 中，冷启动或实例回收时内存计数会清零，
// 仅作单实例防刷基线保护。
export const DEFAULT_RATE_LIMITS = {
  get_me: { max: 60, windowMs: 60_000 },
  save_profile: { max: 20, windowMs: 60_000 },
  set_language: { max: 30, windowMs: 60_000 },
  set_visibility: { max: 30, windowMs: 60_000 },
  get_pool: { max: 60, windowMs: 60_000 },
  send_signal: { max: 20, windowMs: 60_000 },
  get_signals: { max: 60, windowMs: 60_000 },
  mark_read: { max: 60, windowMs: 60_000 },
  record_listen: { max: 60, windowMs: 60_000 },
  get_listens: { max: 60, windowMs: 60_000 },
  report: { max: 10, windowMs: 60_000 },
  block: { max: 30, windowMs: 60_000 },
  unblock: { max: 30, windowMs: 60_000 },
  get_blocks: { max: 60, windowMs: 60_000 },
  create_voice_upload: { max: 10, windowMs: 60_000 },
  create_avatar_upload: { max: 10, windowMs: 60_000 },
  sign_voices: { max: 60, windowMs: 60_000 },
  send_greet: { max: 20, windowMs: 60_000 },
  list_greets: { max: 60, windowMs: 60_000 },
  respond_greet: { max: 30, windowMs: 60_000 },
};

const textEncoder = new TextEncoder();

function byteLength(str) {
  return textEncoder.encode(str).byteLength;
}

/**
 * 常量时间字符串比较（纯 JS，兼容 Deno 与 Node）。
 * 用于比对内部审核密钥 MOD_SECRET，避免时序侧信道泄露。
 */
export function modConstantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const ba = textEncoder.encode(a);
  const bb = textEncoder.encode(b);
  const maxLen = Math.max(ba.length, bb.length);
  let diff = ba.length ^ bb.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (ba[i] || 0) ^ (bb[i] || 0);
  }
  return diff === 0;
}

function safeSlice(str, max) {
  if (typeof str !== "string") return "";
  if (str.length <= max) return str;
  let end = max;
  const code = str.charCodeAt(end - 1);
  if (code >= 0xd800 && code <= 0xdbff) {
    end -= 1;
  }
  return str.slice(0, end);
}

function hasDisallowedControlChars(str, allowNewline = false) {
  if (typeof str !== "string") return false;
  return allowNewline
    ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(str)
    : /[\u0000-\u001F\u007F]/.test(str);
}

const TG_USERNAME_RE = /^[a-zA-Z0-9_]{1,64}$/;

function sanitizeTgUsername(raw) {
  if (typeof raw !== "string") return null;
  const clean = raw.trim().replace(/^@+/, "");
  if (!clean || !TG_USERNAME_RE.test(clean)) return null;
  return clean;
}

function isPlainObject(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isPositiveSafeInt(v) {
  return typeof v === "number" && Number.isSafeInteger(v) && v > 0;
}

function parseTargetTgId(payload) {
  const raw =
    payload.target_tg_id !== undefined
      ? payload.target_tg_id
      : payload.blocked_tg_id;
  return isPositiveSafeInt(raw) ? raw : null;
}

function parseVoicePath(path) {
  if (typeof path !== "string" || path.length === 0 || path.length > 128) {
    return null;
  }
  if (path.includes("..") || path.includes("\\")) {
    return null;
  }
  const m = VOICE_PATH_RE.exec(path);
  if (!m) return null;
  const ownerId = Number(m[1]);
  if (!Number.isSafeInteger(ownerId) || ownerId <= 0) return null;
  return { path, ownerId };
}

function parseAvatarPath(path) {
  if (typeof path !== "string" || path.length === 0 || path.length > 128) {
    return null;
  }
  if (path.includes("..") || path.includes("\\")) {
    return null;
  }
  const m = AVATAR_PATH_RE.exec(path);
  if (!m) return null;
  const ownerId = Number(m[1]);
  if (!Number.isSafeInteger(ownerId) || ownerId <= 0) return null;
  return { path, ownerId };
}

async function signBucketPaths(storage, bucketName, paths, ttlSec) {
  const urls = {};
  if (
    !storage ||
    typeof storage.from !== "function" ||
    !Array.isArray(paths) ||
    paths.length === 0
  ) {
    return urls;
  }
  const unique = [];
  const seen = new Set();
  for (const p of paths) {
    if (typeof p === "string" && p.length > 0 && !seen.has(p)) {
      seen.add(p);
      unique.push(p);
    }
  }
  if (unique.length === 0) return urls;
  try {
    const bucket = storage.from(bucketName);
    if (!bucket) return urls;
    if (typeof bucket.createSignedUrls === "function") {
      const { data, error } = await bucket.createSignedUrls(unique, ttlSec);
      if (!error && Array.isArray(data)) {
        for (const item of data) {
          if (item && item.path && item.signedUrl && !item.error) {
            urls[item.path] = item.signedUrl;
          }
        }
      }
    } else if (typeof bucket.createSignedUrl === "function") {
      for (const p of unique) {
        const { data, error } = await bucket.createSignedUrl(p, ttlSec);
        if (!error && data && data.signedUrl) {
          urls[p] = data.signedUrl;
        }
      }
    }
  } catch {
    // Storage hiccup must not crash reads
  }
  return urls;
}

async function signAvatarPaths(storage, paths) {
  return signBucketPaths(storage, "avatars", paths, AVATAR_SIGN_TTL_SEC);
}

function okResult(data, status = 200) {
  return { status, body: { ok: true, data } };
}

function errResult(error, status = 400, extra = null) {
  return { status, body: extra ? { ok: false, error, ...extra } : { ok: false, error } };
}

function getGreetDayStartMs(nowMs) {
  const shifted = new Date(nowMs + GREET_TZ_OFFSET_MS);
  const utcDayStartMs = Date.UTC(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate(),
  );
  return utcDayStartMs - GREET_TZ_OFFSET_MS;
}

function getGreetDayStartIso(nowMs) {
  return new Date(getGreetDayStartMs(nowMs)).toISOString();
}

export function computeDailyGreetLimit(createdAt, nowMs) {
  if (typeof createdAt !== "string" || !createdAt.trim()) {
    return DAILY_GREET_LIMIT_NEW;
  }
  const createdMs = Date.parse(createdAt);
  if (!Number.isFinite(createdMs)) {
    return DAILY_GREET_LIMIT_NEW;
  }
  return nowMs - createdMs >= GREET_REGULAR_AGE_MS
    ? DAILY_GREET_LIMIT_REGULAR
    : DAILY_GREET_LIMIT_NEW;
}

function formatPublicPeer(p, fallbackId, includeUsername = false, avatarUrlMap = null) {
  const approved = Boolean(p && p.voice_status === "approved" && p.voice_path);
  const avatarApproved = Boolean(p && p.avatar_status === "approved" && p.avatar_path);
  const base = {
    tg_id: p ? p.tg_id : fallbackId,
    name: (p && p.name) || "神秘灵魂",
    avatar: (p && p.avatar) || "🦊",
    avatar_url: avatarApproved && avatarUrlMap ? avatarUrlMap[p.avatar_path] || null : null,
    gender: (p && p.gender) || "",
    city: (p && p.city) || "",
    mood: (p && p.mood) || "",
    bio: (p && p.bio) || "",
    tags: p && Array.isArray(p.tags) ? p.tags : [],
    voice_path: approved ? p.voice_path : null,
    voice_sec: approved ? p.voice_sec || 0 : 0,
  };
  if (includeUsername) {
    base.tg_username = sanitizeTgUsername(p && p.tg_username);
  }
  return base;
}

/**
 * 计算 CORS 响应头。仅允许 ALLOWED_ORIGINS 白名单或无 Origin 请求，并回显命中 origin。
 * @param {string | null | undefined} origin
 * @returns {{ allowed: boolean, headers: Record<string, string> }}
 */
export function evaluateCors(origin) {
  const baseHeaders = {
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
  if (!origin) {
    return { allowed: true, headers: baseHeaders };
  }
  if (ALLOWED_ORIGIN_SET.has(origin)) {
    return {
      allowed: true,
      headers: {
        ...baseHeaders,
        "Access-Control-Allow-Origin": origin,
      },
    };
  }
  return { allowed: false, headers: { Vary: "Origin" } };
}

async function getBidirectionalBlockSet(db, tgId) {
  const { data, error } = await db
    .from("soul_blocks")
    .select("blocker_tg_id,blocked_tg_id")
    .or(`blocker_tg_id.eq.${tgId},blocked_tg_id.eq.${tgId}`);
  if (error) {
    throw new Error("db_blocks_query_failed");
  }
  const blocked = new Set();
  if (Array.isArray(data)) {
    for (const row of data) {
      const b1 = Number(row.blocker_tg_id);
      const b2 = Number(row.blocked_tg_id);
      if (b1 === tgId && isPositiveSafeInt(b2)) blocked.add(b2);
      if (b2 === tgId && isPositiveSafeInt(b1)) blocked.add(b1);
    }
  }
  return blocked;
}

/**
 * 创建网关处理器。
 * @param {{
 *   db: { from: (table: string) => any },
 *   storage: { from: (bucket: string) => any },
 *   verifyInitData: (initData: string, botToken: string) => Promise<{ ok: boolean, user?: { id: number, username?: string, first_name?: string } }>,
 *   botToken: string,
 *   modSecret?: string,
 *   now?: () => number,
 *   rateLimits?: Record<string, { max: number, windowMs: number }>,
 *   notifyTelegram?: (payload: { chat_id: number, text: string, reply_markup?: any }) => Promise<any>,
 *   fetchImpl?: typeof fetch,
 *   notifyTimeoutMs?: number,
 * }} deps
 */
export function createGatewayHandler(deps) {
  const {
    db,
    storage,
    verifyInitData,
    botToken,
    modSecret = "",
    now = () => Date.now(),
    rateLimits = DEFAULT_RATE_LIMITS,
    notifyTelegram,
    fetchImpl,
    notifyTimeoutMs = NOTIFY_TIMEOUT_MS,
  } = deps;

  const configuredModSecret =
    typeof modSecret === "string" ? modSecret.trim() : "";

  const sendBotNotify =
    typeof notifyTelegram === "function"
      ? async (payload) => {
          try {
            return await notifyTelegram(payload);
          } catch {
            return { ok: false, error: "notify_failed" };
          }
        }
      : typeof fetchImpl === "function"
        ? createTelegramNotifier({
            botToken,
            fetchImpl,
            timeoutMs: notifyTimeoutMs,
          })
        : null;

  // 内存限频表：key = `${tgId}:${action}` -> { count, resetAt }
  // 注意：Edge Function isolate 重启或扩缩容时该 Map 会清零。
  const rateStore = new Map();
  // 单实例并发互斥锁：防止同一用户并发 send_greet 绕过每日限次或并发 respond_greet 重复发通知
  const sendGreetLocks = new Map();
  const respondGreetLocks = new Map();

  async function withLock(lockMap, key, fn) {
    const prev = lockMap.get(key) || Promise.resolve();
    let release;
    const next = new Promise((r) => {
      release = r;
    });
    const tail = prev.then(() => next);
    lockMap.set(key, tail);
    await prev;
    try {
      return await fn();
    } finally {
      release();
      if (lockMap.get(key) === tail) {
        lockMap.delete(key);
      }
    }
  }

  async function isCallerBanned(tgId) {
    const { data, error } = await db
      .from("soul_profiles")
      .select("account_status")
      .eq("tg_id", tgId)
      .maybeSingle();
    if (error) throw new Error("db_caller_status_failed");
    return Boolean(data && data.account_status === "banned");
  }

  function checkRateLimit(tgId, action) {
    const cfg = rateLimits[action];
    if (!cfg) return true;
    const nowMs = now();
    if (rateStore.size > 5000) {
      for (const [k, v] of rateStore.entries()) {
        if (v.resetAt <= nowMs) rateStore.delete(k);
      }
    }
    const key = `${tgId}:${action}`;
    const entry = rateStore.get(key);
    if (!entry || entry.resetAt <= nowMs) {
      rateStore.set(key, { count: 1, resetAt: nowMs + cfg.windowMs });
      return true;
    }
    if (entry.count >= cfg.max) {
      return false;
    }
    entry.count += 1;
    return true;
  }

  async function handleAction(user, action, payload) {
    const tgId = user.id;
    const nowMs = now();
    const nowIso = new Date(nowMs).toISOString();

    switch (action) {
      case "get_me": {
        const { data, error } = await db
          .from("soul_profiles")
          .select(ME_SELECT_COLS)
          .eq("tg_id", tgId)
          .maybeSingle();
        if (error) throw new Error("db_get_me_failed");
        if (!data) return okResult(null);
        let avatarUrl = null;
        if (
          data.avatar_path &&
          (data.avatar_status === "pending" || data.avatar_status === "approved")
        ) {
          const signed = await signAvatarPaths(storage, [data.avatar_path]);
          avatarUrl = signed[data.avatar_path] || null;
        }
        return okResult({
          ...data,
          is_visible: data.is_visible !== false,
          avatar_url: avatarUrl,
        });
      }

      case "save_profile": {
        const gender = payload.gender;
        const targetGender = payload.target_gender;
        if (!ALLOWED_GENDERS.has(gender)) {
          return errResult("invalid_gender", 400);
        }
        if (!ALLOWED_GENDERS.has(targetGender)) {
          return errResult("invalid_target_gender", 400);
        }

        const fallbackName =
          typeof user.first_name === "string"
            ? safeSlice(user.first_name.trim(), 32) || "灵魂旅人"
            : "灵魂旅人";
        const rawName =
          payload.name !== undefined ? payload.name : fallbackName;
        if (typeof rawName !== "string" || hasDisallowedControlChars(rawName)) {
          return errResult("invalid_name", 400);
        }
        const name = rawName.trim();
        if (name.length < 1 || name.length > 32) {
          return errResult("invalid_name", 400);
        }
        const nameGuard = guardMessage(name);
        if (!nameGuard.ok) {
          return errResult("content_blocked", 400, {
            reason: nameGuard.reason,
            field: "name",
          });
        }

        const avatar = payload.avatar !== undefined ? payload.avatar : "🦊";
        if (typeof avatar !== "string" || !ALLOWED_AVATARS.has(avatar)) {
          return errResult("invalid_avatar", 400);
        }

        const rawCity = payload.city !== undefined ? payload.city : "仰光";
        if (typeof rawCity !== "string" || hasDisallowedControlChars(rawCity)) {
          return errResult("invalid_city", 400);
        }
        const city = rawCity.trim();
        if (city.length < 1 || city.length > 32) {
          return errResult("invalid_city", 400);
        }

        const rawMood =
          payload.mood !== undefined ? payload.mood : "深夜失眠中";
        if (typeof rawMood !== "string" || hasDisallowedControlChars(rawMood)) {
          return errResult("invalid_mood", 400);
        }
        const mood = rawMood.trim();
        if (mood.length < 1 || mood.length > 32) {
          return errResult("invalid_mood", 400);
        }

        const rawBio = payload.bio !== undefined ? payload.bio : "";
        if (typeof rawBio !== "string" || hasDisallowedControlChars(rawBio, true)) {
          return errResult("invalid_bio", 400);
        }
        const bio = rawBio.trim();
        if (bio.length > 200) {
          return errResult("invalid_bio", 400);
        }
        const bioGuard = guardMessage(bio);
        if (!bioGuard.ok) {
          return errResult("content_blocked", 400, {
            reason: bioGuard.reason,
            field: "bio",
          });
        }

        let tags = [];
        if (payload.tags !== undefined) {
          if (!Array.isArray(payload.tags) || payload.tags.length > 4) {
            return errResult("invalid_tags", 400);
          }
          const seen = new Set();
          for (const t of payload.tags) {
            if (typeof t !== "string" || hasDisallowedControlChars(t)) {
              return errResult("invalid_tags", 400);
            }
            const trimmed = t.trim();
            if (trimmed.length < 1 || trimmed.length > 20) {
              return errResult("invalid_tags", 400);
            }
            if (!seen.has(trimmed)) {
              seen.add(trimmed);
              tags.push(trimmed);
            }
          }
        }

        let voicePath = null;
        if (
          payload.voice_path !== undefined &&
          payload.voice_path !== null &&
          payload.voice_path !== ""
        ) {
          const parsed = parseVoicePath(payload.voice_path);
          if (!parsed || parsed.ownerId !== tgId) {
            return errResult("invalid_voice_path", 400);
          }
          voicePath = parsed.path;
        }

        const rawVoiceSec =
          payload.voice_sec !== undefined ? payload.voice_sec : 0;
        if (
          typeof rawVoiceSec !== "number" ||
          !Number.isInteger(rawVoiceSec) ||
          rawVoiceSec < 0 ||
          rawVoiceSec > 60
        ) {
          return errResult("invalid_voice_sec", 400);
        }
        const voiceSec = voicePath ? rawVoiceSec : 0;

        let requestedLanguage = null;
        if (payload.language !== undefined) {
          if (typeof payload.language !== "string") {
            return errResult("invalid_language", 400);
          }
          const normLang = payload.language.trim().toLowerCase();
          if (!ALLOWED_LANGUAGES.has(normLang)) {
            return errResult("invalid_language", 400);
          }
          requestedLanguage = normLang;
        }

        // 读取旧档案，禁止客户端篡改 voice_status / avatar_status / account_status
        const { data: existing, error: exErr } = await db
          .from("soul_profiles")
          .select("tg_id,voice_path,voice_status,avatar_path,avatar_status,account_status,language")
          .eq("tg_id", tgId)
          .maybeSingle();
        if (exErr) throw new Error("db_save_profile_read_failed");

        if (existing && existing.account_status === "banned") {
          return errResult("account_banned", 403);
        }

        let voiceStatus;
        if (existing) {
          if (voicePath !== existing.voice_path) {
            voiceStatus = voicePath ? "pending" : "none";
          } else {
            voiceStatus = existing.voice_status;
          }
        } else {
          voiceStatus = voicePath ? "pending" : "none";
        }

        let avatarPath = existing ? existing.avatar_path || null : null;
        let avatarStatus = existing ? existing.avatar_status || "none" : "none";
        if (payload.avatar_path !== undefined) {
          if (payload.avatar_path === null || payload.avatar_path === "") {
            avatarPath = null;
            avatarStatus = "none";
          } else {
            const parsedAv = parseAvatarPath(payload.avatar_path);
            if (!parsedAv || parsedAv.ownerId !== tgId) {
              return errResult("invalid_avatar_path", 400);
            }
            avatarPath = parsedAv.path;
            if (
              !existing ||
              avatarPath !== existing.avatar_path ||
              payload.avatar_updated === true ||
              existing.avatar_status === "none" ||
              existing.avatar_status === "rejected"
            ) {
              avatarStatus = "pending";
            } else {
              avatarStatus = existing.avatar_status;
            }
          }
        }

        const accountStatus = existing ? existing.account_status : "active";
        const existingLang =
          existing && typeof existing.language === "string"
            ? existing.language.trim().toLowerCase()
            : "";
        const language =
          requestedLanguage ||
          (ALLOWED_LANGUAGES.has(existingLang) ? existingLang : DEFAULT_LANGUAGE);

        // tg_username 严格取验签后的 Telegram user，不信任客户端 payload
        const tgUsername = sanitizeTgUsername(user.username);

        const rowToSave = {
          tg_id: tgId,
          tg_username: tgUsername,
          name,
          avatar,
          avatar_path: avatarPath,
          avatar_status: avatarStatus,
          gender,
          target_gender: targetGender,
          city,
          mood,
          bio,
          tags,
          language,
          voice_path: voicePath,
          voice_sec: voiceSec,
          voice_status: voiceStatus,
          account_status: accountStatus,
          updated_at: nowIso,
          last_active_at: nowIso,
        };

        const { data: saved, error: saveErr } = await db
          .from("soul_profiles")
          .upsert(rowToSave, { onConflict: "tg_id" })
          .select(ME_SELECT_COLS)
          .maybeSingle();
        if (saveErr) throw new Error("db_save_profile_write_failed");

        if (!saved) return okResult(null);
        let savedAvatarUrl = null;
        if (
          saved.avatar_path &&
          (saved.avatar_status === "pending" || saved.avatar_status === "approved")
        ) {
          const signed = await signAvatarPaths(storage, [saved.avatar_path]);
          savedAvatarUrl = signed[saved.avatar_path] || null;
        }
        return okResult({
          ...saved,
          is_visible: saved.is_visible !== false,
          avatar_url: savedAvatarUrl,
        });
      }

      case "set_language": {
        if (typeof payload.language !== "string") {
          return errResult("invalid_language", 400);
        }
        const language = payload.language.trim().toLowerCase();
        if (!ALLOWED_LANGUAGES.has(language)) {
          return errResult("invalid_language", 400);
        }
        if (await isCallerBanned(tgId)) {
          return errResult("account_banned", 403);
        }
        const { data: updated, error: updErr } = await db
          .from("soul_profiles")
          .update({ language, updated_at: nowIso })
          .eq("tg_id", tgId)
          .select("tg_id,language")
          .maybeSingle();
        if (updErr) throw new Error("db_set_language_failed");
        if (!updated) {
          return okResult({ updated: false, language });
        }
        return okResult({ updated: true, language: updated.language });
      }

      case "set_visibility": {
        if (typeof payload.is_visible !== "boolean") {
          return errResult("invalid_visibility", 400);
        }
        const isVisible = payload.is_visible;
        if (await isCallerBanned(tgId)) {
          return errResult("account_banned", 403);
        }
        const { data: updated, error: updErr } = await db
          .from("soul_profiles")
          .update({ is_visible: isVisible, updated_at: nowIso })
          .eq("tg_id", tgId)
          .select("tg_id,is_visible")
          .maybeSingle();
        if (updErr) throw new Error("db_set_visibility_failed");
        if (!updated) {
          return errResult("profile_required", 403);
        }
        return okResult({ is_visible: updated.is_visible !== false });
      }

      case "get_pool": {
        let limit = 30;
        if (payload.limit !== undefined) {
          if (
            typeof payload.limit !== "number" ||
            !Number.isInteger(payload.limit) ||
            payload.limit < 1
          ) {
            return errResult("invalid_limit", 400);
          }
          limit = Math.min(30, payload.limit);
        }

        let genderFilter = null;
        if (payload.gender !== undefined && payload.gender !== null && payload.gender !== "") {
          if (!ALLOWED_GENDERS.has(payload.gender)) {
            return errResult("invalid_gender", 400);
          }
          genderFilter = payload.gender;
        }

        if (await isCallerBanned(tgId)) {
          return errResult("account_banned", 403);
        }
        const blocked = await getBidirectionalBlockSet(db, tgId);
        const fetchLimit = Math.min(100, limit + blocked.size);

        let query = db
          .from("soul_profiles")
          .select(POOL_SELECT_COLS)
          .eq("account_status", "active")
          .eq("is_visible", true)
          .neq("tg_id", tgId);
        if (genderFilter) {
          query = query.eq("gender", genderFilter);
        }
        const { data, error } = await query
          .order("last_active_at", { ascending: false })
          .limit(fetchLimit);
        if (error) throw new Error("db_get_pool_failed");

        const visibleRows = [];
        const approvedAvatarPaths = [];
        if (Array.isArray(data)) {
          for (const u of data) {
            if (blocked.has(Number(u.tg_id))) continue;
            visibleRows.push(u);
            if (u.avatar_status === "approved" && u.avatar_path) {
              approvedAvatarPaths.push(u.avatar_path);
            }
            if (visibleRows.length >= limit) break;
          }
        }
        const avatarUrls = await signAvatarPaths(storage, approvedAvatarPaths);
        const items = visibleRows.map((u) => {
          const approved = u.voice_status === "approved" && Boolean(u.voice_path);
          const avatarApproved =
            u.avatar_status === "approved" && Boolean(u.avatar_path);
          return {
            tg_id: u.tg_id,
            name: u.name,
            avatar: u.avatar,
            avatar_url: avatarApproved ? avatarUrls[u.avatar_path] || null : null,
            gender: u.gender,
            city: u.city,
            mood: u.mood,
            bio: u.bio,
            tags: Array.isArray(u.tags) ? u.tags : [],
            voice_path: approved ? u.voice_path : null,
            voice_sec: approved ? u.voice_sec || 0 : 0,
            voice_status: approved ? "approved" : "none",
            last_active_at: u.last_active_at,
          };
        });
        return okResult(items);
      }

      case "send_signal": {
        const targetTgId = parseTargetTgId(payload);
        if (!targetTgId || targetTgId === tgId) {
          return errResult("invalid_target", 400);
        }
        if (typeof payload.content !== "string" || hasDisallowedControlChars(payload.content, true)) {
          return errResult("invalid_content", 400);
        }
        const content = payload.content.trim();
        if (content.length < 1 || content.length > 500) {
          return errResult("invalid_content", 400);
        }

        const guard = guardMessage(content);
        if (!guard.ok) {
          return errResult("content_blocked", 400, { reason: guard.reason });
        }

        const { data: profiles, error: profErr } = await db
          .from("soul_profiles")
          .select("tg_id,account_status")
          .in("tg_id", [tgId, targetTgId]);
        if (profErr) throw new Error("db_send_signal_profiles_failed");

        const sender = Array.isArray(profiles)
          ? profiles.find((p) => Number(p.tg_id) === tgId)
          : null;
        const target = Array.isArray(profiles)
          ? profiles.find((p) => Number(p.tg_id) === targetTgId)
          : null;

        if (!sender) {
          return errResult("profile_required", 403);
        }
        if (sender.account_status === "banned") {
          return errResult("account_banned", 403);
        }
        if (!target || target.account_status !== "active") {
          return errResult("target_unavailable", 404);
        }

        const blocked = await getBidirectionalBlockSet(db, tgId);
        if (blocked.has(targetTgId)) {
          return errResult("blocked", 403);
        }

        const { data: inserted, error: insErr } = await db
          .from("soul_signals")
          .insert({
            sender_tg_id: tgId,
            receiver_tg_id: targetTgId,
            content,
          })
          .select("id,sender_tg_id,receiver_tg_id,content,is_read,created_at")
          .maybeSingle();
        if (insErr) throw new Error("db_send_signal_insert_failed");

        return okResult(inserted);
      }

      case "get_signals": {
        let limit = 100;
        if (payload.limit !== undefined) {
          if (
            typeof payload.limit !== "number" ||
            !Number.isInteger(payload.limit) ||
            payload.limit < 1
          ) {
            return errResult("invalid_limit", 400);
          }
          limit = Math.min(100, payload.limit);
        }

        const blocked = await getBidirectionalBlockSet(db, tgId);
        const { data: rows, error } = await db
          .from("soul_signals")
          .select("id,sender_tg_id,receiver_tg_id,content,is_read,created_at")
          .or(`sender_tg_id.eq.${tgId},receiver_tg_id.eq.${tgId}`)
          .order("created_at", { ascending: false })
          .limit(limit);
        if (error) throw new Error("db_get_signals_failed");

        const filtered = [];
        const peerIdSet = new Set();
        if (Array.isArray(rows)) {
          for (const s of rows) {
            const peerId =
              Number(s.sender_tg_id) === tgId
                ? Number(s.receiver_tg_id)
                : Number(s.sender_tg_id);
            if (blocked.has(peerId)) continue;
            peerIdSet.add(peerId);
            filtered.push({ ...s, _peerId: peerId });
          }
        }
        // 转为时间正序返回
        filtered.reverse();

        const peerMap = new Map();
        const peerIds = [...peerIdSet];
        if (peerIds.length > 0) {
          const { data: peers, error: peerErr } = await db
            .from("soul_profiles")
            .select("tg_id,name,avatar,city")
            .in("tg_id", peerIds);
          if (peerErr) throw new Error("db_get_signals_peers_failed");
          if (Array.isArray(peers)) {
            for (const p of peers) {
              peerMap.set(Number(p.tg_id), {
                tg_id: p.tg_id,
                name: p.name,
                avatar: p.avatar,
                city: p.city,
              });
            }
          }
        }

        const result = filtered.map((s) => {
          const peer = peerMap.get(s._peerId) || {
            tg_id: s._peerId,
            name: "神秘灵魂",
            avatar: "🦊",
            city: "",
          };
          return {
            id: s.id,
            sender_tg_id: s.sender_tg_id,
            receiver_tg_id: s.receiver_tg_id,
            content: s.content,
            is_read: s.is_read,
            created_at: s.created_at,
            peer,
          };
        });
        return okResult(result);
      }

      case "mark_read": {
        const senderTgId = payload.sender_tg_id;
        if (!isPositiveSafeInt(senderTgId) || senderTgId === tgId) {
          return errResult("invalid_sender", 400);
        }
        const { error } = await db
          .from("soul_signals")
          .update({ is_read: true })
          .eq("receiver_tg_id", tgId)
          .eq("sender_tg_id", senderTgId)
          .eq("is_read", false);
        if (error) throw new Error("db_mark_read_failed");
        return okResult({ marked: true });
      }

      case "record_listen": {
        const targetTgId = parseTargetTgId(payload);
        if (!targetTgId || targetTgId === tgId) {
          return errResult("invalid_target", 400);
        }
        const { data: profiles, error: profErr } = await db
          .from("soul_profiles")
          .select("tg_id,account_status")
          .in("tg_id", [tgId, targetTgId]);
        if (profErr) throw new Error("db_record_listen_profiles_failed");

        const me = Array.isArray(profiles)
          ? profiles.find((p) => Number(p.tg_id) === tgId)
          : null;
        const target = Array.isArray(profiles)
          ? profiles.find((p) => Number(p.tg_id) === targetTgId)
          : null;
        if (!me) return errResult("profile_required", 403);
        if (me.account_status === "banned") {
          return errResult("account_banned", 403);
        }
        if (!target || target.account_status !== "active") {
          return errResult("target_unavailable", 404);
        }

        const blocked = await getBidirectionalBlockSet(db, tgId);
        if (blocked.has(targetTgId)) {
          return errResult("blocked", 403);
        }

        const { error } = await db.from("soul_voice_listens").upsert(
          { target_tg_id: targetTgId, listener_tg_id: tgId },
          { onConflict: "target_tg_id,listener_tg_id", ignoreDuplicates: true },
        );
        if (error) throw new Error("db_record_listen_failed");
        return okResult({ recorded: true });
      }

      case "get_listens": {
        let limit = 50;
        if (payload.limit !== undefined) {
          if (
            typeof payload.limit !== "number" ||
            !Number.isInteger(payload.limit) ||
            payload.limit < 1
          ) {
            return errResult("invalid_limit", 400);
          }
          limit = Math.min(50, payload.limit);
        }

        if (await isCallerBanned(tgId)) {
          return errResult("account_banned", 403);
        }
        const blocked = await getBidirectionalBlockSet(db, tgId);
        const { data: rows, error } = await db
          .from("soul_voice_listens")
          .select("listener_tg_id,created_at")
          .eq("target_tg_id", tgId)
          .order("created_at", { ascending: false })
          .limit(limit);
        if (error) throw new Error("db_get_listens_failed");

        const visible = Array.isArray(rows)
          ? rows.filter((r) => !blocked.has(Number(r.listener_tg_id)))
          : [];

        const listenerIds = [
          ...new Set(visible.map((r) => Number(r.listener_tg_id))),
        ];
        const profileMap = new Map();
        const approvedAvatarPaths = [];
        if (listenerIds.length > 0) {
          const { data: profiles, error: pErr } = await db
            .from("soul_profiles")
            .select("tg_id,name,avatar,avatar_path,avatar_status,city")
            .in("tg_id", listenerIds);
          if (pErr) throw new Error("db_get_listens_profiles_failed");
          if (Array.isArray(profiles)) {
            for (const p of profiles) {
              profileMap.set(Number(p.tg_id), p);
              if (p.avatar_status === "approved" && p.avatar_path) {
                approvedAvatarPaths.push(p.avatar_path);
              }
            }
          }
        }
        const avatarUrls = await signAvatarPaths(storage, approvedAvatarPaths);

        const result = visible.map((r) => {
          const p = profileMap.get(Number(r.listener_tg_id));
          const avOk = Boolean(p && p.avatar_status === "approved" && p.avatar_path);
          return {
            listener_tg_id: r.listener_tg_id,
            created_at: r.created_at,
            name: (p && p.name) || "神秘灵魂",
            avatar: (p && p.avatar) || "🦊",
            avatar_url: avOk ? avatarUrls[p.avatar_path] || null : null,
            city: (p && p.city) || "",
          };
        });
        return okResult(result);
      }

      case "report": {
        const targetTgId = parseTargetTgId(payload);
        if (!targetTgId || targetTgId === tgId) {
          return errResult("invalid_target", 400);
        }
        const reason = payload.reason;
        if (typeof reason !== "string" || !REPORT_REASONS.has(reason)) {
          return errResult("invalid_reason", 400);
        }

        const { data: profiles, error: profErr } = await db
          .from("soul_profiles")
          .select("tg_id,account_status")
          .in("tg_id", [tgId, targetTgId]);
        if (profErr) throw new Error("db_report_profiles_failed");

        const me = Array.isArray(profiles)
          ? profiles.find((p) => Number(p.tg_id) === tgId)
          : null;
        const hasTarget = Array.isArray(profiles) &&
          profiles.some((p) => Number(p.tg_id) === targetTgId);
        if (!me) return errResult("profile_required", 403);
        if (me.account_status === "banned") {
          return errResult("account_banned", 403);
        }
        if (!hasTarget) return errResult("target_unavailable", 404);

        const { error } = await db.from("soul_reports").upsert(
          { reporter_tg_id: tgId, target_tg_id: targetTgId, reason },
          { onConflict: "reporter_tg_id,target_tg_id", ignoreDuplicates: true },
        );
        if (error) throw new Error("db_report_failed");
        return okResult({
          reported: true,
          counts_toward_restrict: isViolationReportReason(reason),
        });
      }

      case "block": {
        const targetTgId = parseTargetTgId(payload);
        if (!targetTgId || targetTgId === tgId) {
          return errResult("invalid_target", 400);
        }

        const { data: profiles, error: profErr } = await db
          .from("soul_profiles")
          .select("tg_id,account_status")
          .in("tg_id", [tgId, targetTgId]);
        if (profErr) throw new Error("db_block_profiles_failed");

        const me = Array.isArray(profiles)
          ? profiles.find((p) => Number(p.tg_id) === tgId)
          : null;
        const hasTarget = Array.isArray(profiles) &&
          profiles.some((p) => Number(p.tg_id) === targetTgId);
        if (!me) return errResult("profile_required", 403);
        if (me.account_status === "banned") {
          return errResult("account_banned", 403);
        }
        if (!hasTarget) return errResult("target_unavailable", 404);

        const { error } = await db.from("soul_blocks").upsert(
          { blocker_tg_id: tgId, blocked_tg_id: targetTgId },
          { onConflict: "blocker_tg_id,blocked_tg_id", ignoreDuplicates: true },
        );
        if (error) throw new Error("db_block_failed");
        return okResult({ blocked_tg_id: targetTgId });
      }

      case "unblock": {
        const targetTgId = parseTargetTgId(payload);
        if (!targetTgId || targetTgId === tgId) {
          return errResult("invalid_target", 400);
        }
        if (await isCallerBanned(tgId)) {
          return errResult("account_banned", 403);
        }
        const { error } = await db
          .from("soul_blocks")
          .delete()
          .eq("blocker_tg_id", tgId)
          .eq("blocked_tg_id", targetTgId);
        if (error) throw new Error("db_unblock_failed");
        return okResult({ unblocked_tg_id: targetTgId });
      }

      case "get_blocks": {
        const { data, error } = await db
          .from("soul_blocks")
          .select("blocked_tg_id")
          .eq("blocker_tg_id", tgId);
        if (error) throw new Error("db_get_blocks_failed");
        const ids = Array.isArray(data)
          ? data.map((r) => Number(r.blocked_tg_id)).filter(isPositiveSafeInt)
          : [];
        return okResult(ids);
      }

      case "create_voice_upload": {
        const rawMime =
          typeof payload.mime === "string"
            ? payload.mime.split(";")[0].trim().toLowerCase()
            : "";
        const rawExt =
          typeof payload.ext === "string"
            ? payload.ext.trim().toLowerCase().replace(/^\./, "")
            : "";

        if (!rawMime && !rawExt) {
          return errResult("invalid_audio_type", 400);
        }
        if (rawMime && !AUDIO_MIME_TO_EXT[rawMime]) {
          return errResult("invalid_audio_type", 400);
        }
        if (rawExt && !ALLOWED_AUDIO_EXTS.has(rawExt)) {
          return errResult("invalid_audio_type", 400);
        }
        if (rawMime && rawExt && AUDIO_MIME_TO_EXT[rawMime] !== rawExt) {
          return errResult("invalid_audio_type", 400);
        }

        const ext = rawExt || AUDIO_MIME_TO_EXT[rawMime];

        const { data: me, error: meErr } = await db
          .from("soul_profiles")
          .select("account_status")
          .eq("tg_id", tgId)
          .maybeSingle();
        if (meErr) throw new Error("db_upload_profile_failed");
        if (me && me.account_status === "banned") {
          return errResult("account_banned", 403);
        }

        const randSuffix = Math.random().toString(36).slice(2, 8);
        const path = `${tgId}/${nowMs}_${randSuffix}.${ext}`;
        const { data, error } = await storage
          .from("voices")
          .createSignedUploadUrl(path);
        if (error || !data || !data.signedUrl) {
          throw new Error("storage_upload_url_failed");
        }
        return okResult({
          path,
          signedUrl: data.signedUrl,
          token: data.token || null,
        });
      }

      case "create_avatar_upload": {
        const rawMime =
          typeof payload.mime === "string"
            ? payload.mime.split(";")[0].trim().toLowerCase()
            : "";
        const rawExt =
          typeof payload.ext === "string"
            ? payload.ext.trim().toLowerCase().replace(/^\./, "")
            : "";

        if (!rawMime || !IMAGE_MIME_TO_EXT[rawMime]) {
          return errResult("invalid_image_type", 400);
        }
        const normalizedExt = rawExt === "jpeg" ? "jpg" : rawExt;
        if (rawExt && !ALLOWED_IMAGE_EXTS.has(rawExt)) {
          return errResult("invalid_image_type", 400);
        }
        if (normalizedExt && IMAGE_MIME_TO_EXT[rawMime] !== normalizedExt) {
          return errResult("invalid_image_type", 400);
        }

        const ext = IMAGE_MIME_TO_EXT[rawMime];

        const { data: me, error: meErr } = await db
          .from("soul_profiles")
          .select("account_status")
          .eq("tg_id", tgId)
          .maybeSingle();
        if (meErr) throw new Error("db_avatar_upload_profile_failed");
        if (me && me.account_status === "banned") {
          return errResult("account_banned", 403);
        }

        const path = `${tgId}/avatar.${ext}`;
        const { data, error } = await storage
          .from("avatars")
          .createSignedUploadUrl(path, { upsert: true });
        if (error || !data || !data.signedUrl) {
          throw new Error("storage_avatar_upload_url_failed");
        }
        return okResult({
          path,
          signedUrl: data.signedUrl,
          token: data.token || null,
        });
      }

      case "sign_voices": {
        if (
          !Array.isArray(payload.paths) ||
          payload.paths.length === 0 ||
          payload.paths.length > 31
        ) {
          return errResult("invalid_paths", 400);
        }
        if (await isCallerBanned(tgId)) {
          return errResult("account_banned", 403);
        }

        const ownPaths = [];
        const otherPathsByOwner = new Map();
        const seen = new Set();

        for (const rawPath of payload.paths) {
          if (typeof rawPath !== "string") {
            return errResult("invalid_paths", 400);
          }
          const parsed = parseVoicePath(rawPath);
          if (!parsed) continue;
          if (seen.has(parsed.path)) continue;
          seen.add(parsed.path);

          if (parsed.ownerId === tgId) {
            ownPaths.push(parsed.path);
          } else {
            if (!otherPathsByOwner.has(parsed.ownerId)) {
              otherPathsByOwner.set(parsed.ownerId, new Set());
            }
            otherPathsByOwner.get(parsed.ownerId).add(parsed.path);
          }
        }

        const allowedPaths = [...ownPaths];

        if (otherPathsByOwner.size > 0) {
          const blocked = await getBidirectionalBlockSet(db, tgId);
          const candidateOwners = [...otherPathsByOwner.keys()].filter(
            (id) => !blocked.has(id),
          );

          if (candidateOwners.length > 0) {
            const { data: profiles, error: pErr } = await db
              .from("soul_profiles")
              .select("tg_id,voice_path,voice_status,account_status")
              .in("tg_id", candidateOwners);
            if (pErr) throw new Error("db_sign_voices_profiles_failed");

            if (Array.isArray(profiles)) {
              for (const p of profiles) {
                if (
                  p.account_status === "active" &&
                  p.voice_status === "approved" &&
                  typeof p.voice_path === "string"
                ) {
                  const requested = otherPathsByOwner.get(Number(p.tg_id));
                  if (requested && requested.has(p.voice_path)) {
                    allowedPaths.push(p.voice_path);
                  }
                }
              }
            }
          }
        }

        if (allowedPaths.length === 0) {
          return okResult({ urls: {} });
        }

        const urls = {};
        const bucket = storage.from("voices");
        if (typeof bucket.createSignedUrls === "function") {
          const { data, error } = await bucket.createSignedUrls(
            allowedPaths,
            VOICE_SIGN_TTL_SEC,
          );
          if (error) throw new Error("storage_sign_urls_failed");
          if (Array.isArray(data)) {
            for (const item of data) {
              if (item && item.path && item.signedUrl && !item.error) {
                urls[item.path] = item.signedUrl;
              }
            }
          }
        } else {
          for (const p of allowedPaths) {
            const { data, error } = await bucket.createSignedUrl(
              p,
              VOICE_SIGN_TTL_SEC,
            );
            if (!error && data && data.signedUrl) {
              urls[p] = data.signedUrl;
            }
          }
        }

        return okResult({ urls });
      }

      case "send_greet": {
        const targetTgId = parseTargetTgId(payload);
        if (!targetTgId || targetTgId === tgId) {
          return errResult("invalid_target", 400);
        }

        return await withLock(sendGreetLocks, tgId, async () => {
          const { data: profiles, error: profErr } = await db
            .from("soul_profiles")
            .select("tg_id,account_status,language,is_visible,created_at")
            .in("tg_id", [tgId, targetTgId]);
          if (profErr) throw new Error("db_send_greet_profiles_failed");

          const sender = Array.isArray(profiles)
            ? profiles.find((p) => Number(p.tg_id) === tgId)
            : null;
          const target = Array.isArray(profiles)
            ? profiles.find((p) => Number(p.tg_id) === targetTgId)
            : null;

          if (!sender) {
            return errResult("profile_required", 403);
          }
          if (sender.account_status === "banned") {
            return errResult("account_banned", 403);
          }
          if (sender.is_visible === false) {
            return errResult("matching_paused", 409);
          }
          if (!target || target.account_status !== "active") {
            return errResult("target_unavailable", 404);
          }
          if (target.is_visible === false) {
            return errResult("target_paused", 409);
          }

          const blocked = await getBidirectionalBlockSet(db, tgId);
          if (blocked.has(targetTgId)) {
            return errResult("blocked", 403);
          }

          // 同发送者对同接收者 pending/accepted 去重；若反向已 accepted 也视为已交换
          const { data: existingGreets, error: exGreetErr } = await db
            .from("soul_greets")
            .select("id,sender_tg_id,receiver_tg_id,status")
            .in("sender_tg_id", [tgId, targetTgId])
            .in("receiver_tg_id", [tgId, targetTgId])
            .in("status", ["pending", "accepted"]);
          if (exGreetErr) throw new Error("db_send_greet_dedupe_failed");

          if (Array.isArray(existingGreets)) {
            const dup = existingGreets.find(
              (g) =>
                (Number(g.sender_tg_id) === tgId &&
                  Number(g.receiver_tg_id) === targetTgId) ||
                g.status === "accepted",
            );
            if (dup) {
              return errResult("already_greeted", 409);
            }
          }

          // 每日爱心限次分层（新用户 <7 天 10 次，老用户 >=7 天 20 次；按仰光时间自然日 00:00 起算）
          const dailyLimit = computeDailyGreetLimit(sender.created_at, nowMs);
          const dayStartIso = getGreetDayStartIso(nowMs);
          const { data: todayRows, error: cntErr } = await db
            .from("soul_greets")
            .select("id")
            .eq("sender_tg_id", tgId)
            .gte("created_at", dayStartIso);
          if (cntErr) throw new Error("db_send_greet_count_failed");

          const todayCount = Array.isArray(todayRows) ? todayRows.length : 0;
          if (todayCount >= dailyLimit) {
            return errResult("daily_greet_limit", 429, {
              daily_limit: dailyLimit,
              daily_used: todayCount,
            });
          }

          const { data: inserted, error: insErr } = await db
            .from("soul_greets")
            .insert({
              sender_tg_id: tgId,
              receiver_tg_id: targetTgId,
              status: "pending",
              created_at: nowIso,
            })
            .select("id,sender_tg_id,receiver_tg_id,status,created_at")
            .maybeSingle();
          if (insErr) {
            if (insErr.code === "23505") {
              return errResult("already_greeted", 409);
            }
            throw new Error("db_send_greet_insert_failed");
          }

          // 新建 pending greet 成功后静默通知接收方（403/超时/网络异常均不影响主流程）
          if (sendBotNotify) {
            await sendBotNotify(
              buildGreetNotifyPayload("greet_received", targetTgId, target),
            );
          }

          return okResult({
            ...(inserted || {
              sender_tg_id: tgId,
              receiver_tg_id: targetTgId,
              status: "pending",
              created_at: nowIso,
            }),
            daily_used: todayCount + 1,
            daily_limit: dailyLimit,
          });
        });
      }

      case "list_greets": {
        const { data: callerProf, error: callerErr } = await db
          .from("soul_profiles")
          .select("account_status,created_at")
          .eq("tg_id", tgId)
          .maybeSingle();
        if (callerErr) throw new Error("db_caller_status_failed");
        if (callerProf && callerProf.account_status === "banned") {
          return errResult("account_banned", 403);
        }
        const dailyLimit = computeDailyGreetLimit(
          callerProf && callerProf.created_at,
          nowMs,
        );
        const blocked = await getBidirectionalBlockSet(db, tgId);
        const { data: rows, error } = await db
          .from("soul_greets")
          .select("id,sender_tg_id,receiver_tg_id,status,created_at,responded_at")
          .or(`sender_tg_id.eq.${tgId},receiver_tg_id.eq.${tgId}`)
          .order("created_at", { ascending: false })
          .limit(200);
        if (error) throw new Error("db_list_greets_failed");

        const dayStartMs = getGreetDayStartMs(nowMs);
        let dailyUsed = 0;

        const rawReceivedRows = [];
        const rawSentRows = [];
        const exchangedRows = [];
        const exchangedPeerSet = new Set();
        const nonExchangedPeerSet = new Set();

        if (Array.isArray(rows)) {
          for (const g of rows) {
            const senderId = Number(g.sender_tg_id);
            const receiverId = Number(g.receiver_tg_id);
            const isOut = senderId === tgId;
            if (isOut && typeof g.created_at === "string") {
              const createdMs = Date.parse(g.created_at);
              if (Number.isFinite(createdMs) && createdMs >= dayStartMs) {
                dailyUsed += 1;
              }
            }
            const peerId = isOut ? receiverId : senderId;
            if (!isPositiveSafeInt(peerId) || blocked.has(peerId)) continue;

            if (g.status === "accepted") {
              if (!exchangedPeerSet.has(peerId)) {
                exchangedPeerSet.add(peerId);
                exchangedRows.push({ ...g, _peerId: peerId, _isOut: isOut });
              }
            } else if (!isOut && g.status === "pending") {
              nonExchangedPeerSet.add(peerId);
              rawReceivedRows.push({ ...g, _peerId: peerId });
            } else if (isOut) {
              nonExchangedPeerSet.add(peerId);
              rawSentRows.push({ ...g, _peerId: peerId });
            }
          }
        }

        // 已交换的对端不再重复出现在 received/sent；sent 按对端去重保留最新一条
        const receivedRows = rawReceivedRows.filter((g) => !exchangedPeerSet.has(g._peerId));
        const seenSentPeers = new Set();
        const sentRows = [];
        for (const g of rawSentRows) {
          if (exchangedPeerSet.has(g._peerId) || seenSentPeers.has(g._peerId)) continue;
          seenSentPeers.add(g._peerId);
          sentRows.push(g);
        }

        const publicPeerMap = new Map();
        const nonExchangedIds = [...nonExchangedPeerSet].filter(
          (id) => !exchangedPeerSet.has(id),
        );
        if (nonExchangedIds.length > 0) {
          // 未同意的用户绝不查询 tg_username
          const { data: peers, error: pErr } = await db
            .from("soul_profiles")
            .select(`${POOL_SELECT_COLS},account_status`)
            .in("tg_id", nonExchangedIds);
          if (pErr) throw new Error("db_list_greets_peers_failed");
          if (Array.isArray(peers)) {
            for (const p of peers) {
              publicPeerMap.set(Number(p.tg_id), p);
            }
          }
        }

        const exchangedPeerMap = new Map();
        const exchangedIds = [...exchangedPeerSet];
        if (exchangedIds.length > 0) {
          // 仅双方已同意（exchanged）才查询并返回 tg_username
          const { data: exPeers, error: exErr } = await db
            .from("soul_profiles")
            .select(`${POOL_SELECT_COLS},tg_username,account_status`)
            .in("tg_id", exchangedIds);
          if (exErr) throw new Error("db_list_greets_exchanged_peers_failed");
          if (Array.isArray(exPeers)) {
            for (const p of exPeers) {
              exchangedPeerMap.set(Number(p.tg_id), p);
            }
          }
        }

        const getPeerRow = (id) =>
          publicPeerMap.get(id) || exchangedPeerMap.get(id) || null;
        const isPeerNotBanned = (id) => {
          const p = getPeerRow(id);
          return !(p && p.account_status === "banned");
        };

        const greetAvatarPaths = [];
        for (const p of publicPeerMap.values()) {
          if (p && p.account_status !== "banned" && p.avatar_status === "approved" && p.avatar_path) {
            greetAvatarPaths.push(p.avatar_path);
          }
        }
        for (const p of exchangedPeerMap.values()) {
          if (p && p.account_status !== "banned" && p.avatar_status === "approved" && p.avatar_path) {
            greetAvatarPaths.push(p.avatar_path);
          }
        }
        const avatarUrls = await signAvatarPaths(storage, greetAvatarPaths);

        const received = receivedRows
          .filter((g) => isPeerNotBanned(g._peerId))
          .map((g) => ({
            id: g.id,
            status: "pending",
            created_at: g.created_at,
            peer: formatPublicPeer(getPeerRow(g._peerId), g._peerId, false, avatarUrls),
          }));

        const sent = sentRows
          .filter((g) => isPeerNotBanned(g._peerId))
          .map((g) => ({
            id: g.id,
            status: g.status,
            created_at: g.created_at,
            responded_at: g.responded_at || null,
            peer: formatPublicPeer(getPeerRow(g._peerId), g._peerId, false, avatarUrls),
          }));

        const exchanged = exchangedRows
          .filter((g) => isPeerNotBanned(g._peerId))
          .map((g) => {
            const peer = formatPublicPeer(
              exchangedPeerMap.get(g._peerId) || null,
              g._peerId,
              true,
              avatarUrls,
            );
            return {
              id: g.id,
              status: "accepted",
              created_at: g.created_at,
              responded_at: g.responded_at || null,
              direction: g._isOut ? "out" : "in",
              tg_username: peer.tg_username,
              peer,
            };
          });

        return okResult({
          received,
          sent,
          exchanged,
          daily_used: dailyUsed,
          daily_limit: dailyLimit,
          timezone: GREET_TZ_NAME,
        });
      }

      case "respond_greet": {
        const greetId = payload.greet_id;
        const decision = payload.decision;
        if (!isPositiveSafeInt(greetId)) {
          return errResult("invalid_greet_id", 400);
        }
        if (decision !== "accept" && decision !== "reject") {
          return errResult("invalid_decision", 400);
        }

        return await withLock(respondGreetLocks, greetId, async () => {
          const { data: greet, error: gErr } = await db
            .from("soul_greets")
            .select("id,sender_tg_id,receiver_tg_id,status,created_at")
            .eq("id", greetId)
            .maybeSingle();
          if (gErr) throw new Error("db_respond_greet_read_failed");
          if (!greet) {
            return errResult("greet_not_found", 404);
          }
          if (Number(greet.receiver_tg_id) !== tgId) {
            return errResult("forbidden", 403);
          }
          if (greet.status !== "pending") {
            return errResult("greet_already_responded", 409);
          }

          const senderId = Number(greet.sender_tg_id);
          const blocked = await getBidirectionalBlockSet(db, tgId);
          if (blocked.has(senderId)) {
            return errResult("blocked", 403);
          }

          const { data: meRow, error: meErr } = await db
            .from("soul_profiles")
            .select("tg_id,account_status")
            .eq("tg_id", tgId)
            .maybeSingle();
          if (meErr) throw new Error("db_respond_greet_me_failed");
          if (!meRow) {
            return errResult("profile_required", 403);
          }
          if (meRow.account_status === "banned") {
            return errResult("account_banned", 403);
          }

          let senderProf = null;
          if (decision === "accept") {
            // 同意前先确认发送方未被封禁，避免向封禁账号交换用户名
            const { data: sp, error: spErr } = await db
              .from("soul_profiles")
              .select(`${POOL_SELECT_COLS},tg_username,language,account_status`)
              .eq("tg_id", senderId)
              .maybeSingle();
            if (spErr) throw new Error("db_respond_greet_peer_failed");
            if (!sp || sp.account_status === "banned") {
              return errResult("target_unavailable", 404);
            }
            senderProf = sp;
          }

          const nextStatus = decision === "accept" ? "accepted" : "rejected";
          const { data: updatedRows, error: updErr } = await db
            .from("soul_greets")
            .update({ status: nextStatus, responded_at: nowIso })
            .eq("id", greetId)
            .eq("receiver_tg_id", tgId)
            .eq("status", "pending")
            .select("id");
          if (updErr) throw new Error("db_respond_greet_update_failed");
          if (!Array.isArray(updatedRows) || updatedRows.length === 0) {
            return errResult("greet_already_responded", 409);
          }

          if (nextStatus === "rejected") {
            return okResult({
              id: greet.id,
              status: "rejected",
              responded_at: nowIso,
            });
          }

          // 同意成功后静默通知发送方（403/超时/网络异常均不影响主流程）
          if (sendBotNotify) {
            await sendBotNotify(
              buildGreetNotifyPayload("greet_accepted", senderId, senderProf),
            );
          }

          const respAvatarUrls =
            senderProf && senderProf.avatar_status === "approved" && senderProf.avatar_path
              ? await signAvatarPaths(storage, [senderProf.avatar_path])
              : {};
          const peer = formatPublicPeer(senderProf, senderId, true, respAvatarUrls);
          return okResult({
            id: greet.id,
            status: "accepted",
            responded_at: nowIso,
            tg_username: peer.tg_username,
            peer,
          });
        });
      }

      default:
        return errResult("unknown_action", 400);
    }
  }

  /**
   * 内部审核接口处理（仅限 x-mod-secret 鉴权，普通用户 initData 路径不可访问）。
   */
  async function handleModAction(action, payload) {
    const nowIso = new Date(now()).toISOString();

    switch (action) {
      case "mod_pending": {
        let limit = MOD_PENDING_LIMIT;
        if (payload.limit !== undefined) {
          if (
            typeof payload.limit !== "number" ||
            !Number.isInteger(payload.limit) ||
            payload.limit < 1
          ) {
            return errResult("invalid_limit", 400);
          }
          limit = Math.min(payload.limit, MOD_PENDING_LIMIT);
        }

        const { data: rows, error } = await db
          .from("soul_profiles")
          .select(
            "tg_id,voice_path,voice_status,avatar_path,avatar_status,created_at,updated_at",
          )
          .or("voice_status.eq.pending,avatar_status.eq.pending")
          .order("updated_at", { ascending: true })
          .limit(MOD_PENDING_LIMIT);
        if (error) throw new Error("db_mod_pending_failed");

        const pendingItems = [];
        if (Array.isArray(rows)) {
          for (const row of rows) {
            const uid = Number(row.tg_id);
            if (!isPositiveSafeInt(uid)) continue;
            const ts = row.created_at || row.updated_at || null;
            if (
              row.voice_status === "pending" &&
              typeof row.voice_path === "string" &&
              row.voice_path.length > 0
            ) {
              pendingItems.push({
                tg_id: uid,
                kind: "voice",
                path: row.voice_path,
                created_at: ts,
              });
            }
            if (
              row.avatar_status === "pending" &&
              typeof row.avatar_path === "string" &&
              row.avatar_path.length > 0
            ) {
              pendingItems.push({
                tg_id: uid,
                kind: "avatar",
                path: row.avatar_path,
                created_at: ts,
              });
            }
          }
        }

        const capped = pendingItems.slice(0, limit);
        const voicePaths = capped
          .filter((x) => x.kind === "voice")
          .map((x) => x.path);
        const avatarPaths = capped
          .filter((x) => x.kind === "avatar")
          .map((x) => x.path);

        const [voiceUrls, avatarUrls] = await Promise.all([
          signBucketPaths(storage, "voices", voicePaths, MOD_SIGN_TTL_SEC),
          signBucketPaths(storage, "avatars", avatarPaths, MOD_SIGN_TTL_SEC),
        ]);

        const items = capped.map((item) => ({
          tg_id: item.tg_id,
          kind: item.kind,
          path: item.path,
          signed_url:
            item.kind === "voice"
              ? voiceUrls[item.path] || null
              : avatarUrls[item.path] || null,
          created_at: item.created_at,
        }));

        return okResult(items);
      }

      case "mod_apply": {
        const tgId = payload.tg_id;
        if (!isPositiveSafeInt(tgId)) {
          return errResult("invalid_tg_id", 400);
        }

        const kind = payload.kind;
        if (kind !== "voice" && kind !== "avatar") {
          return errResult("invalid_kind", 400);
        }

        const parsedPath =
          kind === "voice"
            ? parseVoicePath(payload.path)
            : parseAvatarPath(payload.path);
        if (!parsedPath || parsedPath.ownerId !== tgId) {
          return errResult("invalid_path", 400);
        }

        const verdict = payload.verdict;
        if (verdict !== "approved" && verdict !== "rejected") {
          return errResult("invalid_verdict", 400);
        }

        let cleanReason = null;
        if (payload.reason !== undefined && payload.reason !== null) {
          if (
            typeof payload.reason !== "string" ||
            hasDisallowedControlChars(payload.reason, true)
          ) {
            return errResult("invalid_reason", 400);
          }
          const trimmed = safeSlice(payload.reason.trim(), 500);
          cleanReason = trimmed.length > 0 ? trimmed : null;
        }

        const statusCol = kind === "voice" ? "voice_status" : "avatar_status";
        const pathCol = kind === "voice" ? "voice_path" : "avatar_path";
        const reasonCol =
          kind === "voice" ? "voice_mod_reason" : "avatar_mod_reason";

        const updatePatch = {
          [statusCol]: verdict,
          [reasonCol]: cleanReason,
          updated_at: nowIso,
        };

        const { data: updatedRows, error: updErr } = await db
          .from("soul_profiles")
          .update(updatePatch)
          .eq("tg_id", tgId)
          .eq(statusCol, "pending")
          .eq(pathCol, parsedPath.path)
          .select(`tg_id,${statusCol},${pathCol},${reasonCol}`);
        if (updErr) throw new Error("db_mod_apply_failed");

        const applied = Array.isArray(updatedRows) && updatedRows.length > 0;
        return okResult({
          applied,
          tg_id: tgId,
          kind,
          path: parsedPath.path,
          verdict,
          reason: cleanReason,
        });
      }

      case "mod_bot_setup": {
        const token = typeof botToken === "string" ? botToken.trim() : "";
        if (!token || typeof fetchImpl !== "function") {
          return errResult("bot_not_configured", 500);
        }

        const callTgApi = async (method, bodyObj) => {
          try {
            const resp = await fetchImpl(
              `https://api.telegram.org/bot${token}/${method}`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(bodyObj || {}),
              },
            );
            const status =
              resp && typeof resp.status === "number" ? resp.status : 0;
            let data = null;
            try {
              if (resp && typeof resp.json === "function") {
                data = await resp.json();
              }
            } catch {
              data = null;
            }
            const apiOk = Boolean(resp && resp.ok && data && data.ok === true);
            return { ok: apiOk, status, data };
          } catch {
            return { ok: false, status: 0, data: null };
          }
        };

        const steps = [];

        const meRes = await callTgApi("getMe", {});
        steps.push({ step: "getMe", ok: meRes.ok, status: meRes.status });
        if (!meRes.ok) {
          return errResult("bot_setup_failed", 502, { steps });
        }

        const actualUsername =
          meRes.data &&
          meRes.data.result &&
          typeof meRes.data.result.username === "string"
            ? meRes.data.result.username
            : "";
        if (actualUsername !== EXPECTED_BOT_USERNAME) {
          return errResult("bot_mismatch", 409, {
            expected: EXPECTED_BOT_USERNAME,
            actual: actualUsername || null,
            steps,
          });
        }

        const setupCalls = [
          {
            step: "setChatMenuButton",
            method: "setChatMenuButton",
            body: {
              menu_button: {
                type: "web_app",
                text: "YinThan",
                web_app: { url: MINI_APP_URL },
              },
            },
          },
          {
            step: "setMyDescription:default",
            method: "setMyDescription",
            body: { description: BOT_SETUP_COPY.my.description },
          },
          {
            step: "setMyShortDescription:default",
            method: "setMyShortDescription",
            body: { short_description: BOT_SETUP_COPY.my.short_description },
          },
          {
            step: "setMyDescription:my",
            method: "setMyDescription",
            body: {
              description: BOT_SETUP_COPY.my.description,
              language_code: "my",
            },
          },
          {
            step: "setMyShortDescription:my",
            method: "setMyShortDescription",
            body: {
              short_description: BOT_SETUP_COPY.my.short_description,
              language_code: "my",
            },
          },
          {
            step: "setMyDescription:zh",
            method: "setMyDescription",
            body: {
              description: BOT_SETUP_COPY.zh.description,
              language_code: "zh",
            },
          },
          {
            step: "setMyShortDescription:zh",
            method: "setMyShortDescription",
            body: {
              short_description: BOT_SETUP_COPY.zh.short_description,
              language_code: "zh",
            },
          },
          {
            step: "setMyDescription:en",
            method: "setMyDescription",
            body: {
              description: BOT_SETUP_COPY.en.description,
              language_code: "en",
            },
          },
          {
            step: "setMyShortDescription:en",
            method: "setMyShortDescription",
            body: {
              short_description: BOT_SETUP_COPY.en.short_description,
              language_code: "en",
            },
          },
        ];

        for (const item of setupCalls) {
          const res = await callTgApi(item.method, item.body);
          steps.push({ step: item.step, ok: res.ok, status: res.status });
        }

        const allOk = steps.every((s) => s.ok);
        if (!allOk) {
          return errResult("bot_setup_failed", 502, {
            username: actualUsername,
            steps,
          });
        }

        const getMenuRes = await callTgApi("getChatMenuButton", {});
        steps.push({
          step: "getChatMenuButton",
          ok: getMenuRes.ok,
          status: getMenuRes.status,
        });
        const menuResult =
          getMenuRes.data && isPlainObject(getMenuRes.data.result)
            ? getMenuRes.data.result
            : null;
        const menu = {
          type:
            menuResult && typeof menuResult.type === "string"
              ? menuResult.type
              : null,
          text:
            menuResult && typeof menuResult.text === "string"
              ? menuResult.text
              : null,
          url:
            menuResult &&
            menuResult.web_app &&
            typeof menuResult.web_app.url === "string"
              ? menuResult.web_app.url
              : null,
        };

        if (!getMenuRes.ok || menu.url !== MINI_APP_URL) {
          return errResult("bot_setup_failed", 502, {
            username: actualUsername,
            mini_app_url: MINI_APP_URL,
            steps,
            menu,
          });
        }

        return okResult({
          username: actualUsername,
          mini_app_url: MINI_APP_URL,
          menu,
          steps,
        });
      }

      case "mod_stats": {
        const nowMs = now();
        const dayStartIso = getGreetDayStartIso(nowMs);
        const runCount = async (promise, errTag) => {
          const { count, error } = await promise;
          if (error || typeof count !== "number" || !Number.isFinite(count)) {
            throw new Error(errTag);
          }
          return count;
        };

        const [
          total_users,
          today_new_users,
          voice_recorded,
          voice_approved,
          today_greets,
          exchanged_total,
          exchanged_today,
          pending_voice,
          pending_avatar,
        ] = await Promise.all([
          runCount(
            db.from("soul_profiles").select("tg_id", { count: "exact", head: true }),
            "db_mod_stats_total_users_failed",
          ),
          runCount(
            db
              .from("soul_profiles")
              .select("tg_id", { count: "exact", head: true })
              .gte("created_at", dayStartIso),
            "db_mod_stats_today_new_users_failed",
          ),
          runCount(
            db
              .from("soul_profiles")
              .select("tg_id", { count: "exact", head: true })
              .not("voice_path", "is", null)
              .neq("voice_path", ""),
            "db_mod_stats_voice_recorded_failed",
          ),
          runCount(
            db
              .from("soul_profiles")
              .select("tg_id", { count: "exact", head: true })
              .eq("voice_status", "approved"),
            "db_mod_stats_voice_approved_failed",
          ),
          runCount(
            db
              .from("soul_greets")
              .select("id", { count: "exact", head: true })
              .gte("created_at", dayStartIso),
            "db_mod_stats_today_greets_failed",
          ),
          runCount(
            db
              .from("soul_greets")
              .select("id", { count: "exact", head: true })
              .eq("status", "accepted"),
            "db_mod_stats_exchanged_total_failed",
          ),
          runCount(
            db
              .from("soul_greets")
              .select("id", { count: "exact", head: true })
              .eq("status", "accepted")
              .gte("responded_at", dayStartIso),
            "db_mod_stats_exchanged_today_failed",
          ),
          runCount(
            db
              .from("soul_profiles")
              .select("tg_id", { count: "exact", head: true })
              .eq("voice_status", "pending"),
            "db_mod_stats_pending_voice_failed",
          ),
          runCount(
            db
              .from("soul_profiles")
              .select("tg_id", { count: "exact", head: true })
              .eq("avatar_status", "pending"),
            "db_mod_stats_pending_avatar_failed",
          ),
        ]);

        return okResult({
          total_users,
          today_new_users,
          voice_recorded,
          voice_approved,
          today_greets,
          exchanged_total,
          exchanged_today,
          pending_voice,
          pending_avatar,
          generated_at: nowIso,
        });
      }

      default:
        return errResult("unknown_action", 400);
    }
  }

  function extractModSecretHeader(reqCtx) {
    if (typeof reqCtx.modSecretHeader === "string") {
      return reqCtx.modSecretHeader;
    }
    if (reqCtx.headers && typeof reqCtx.headers === "object") {
      for (const [k, v] of Object.entries(reqCtx.headers)) {
        if (k.toLowerCase() === "x-mod-secret" && typeof v === "string") {
          return v;
        }
      }
    }
    return null;
  }

  /**
   * 处理已解析的 HTTP 请求上下文（纯函数式入口，便于单测和 Deno.serve 接线）。
   * @param {{ method: string, origin?: string | null, rawBody?: string | null, modSecretHeader?: string | null, headers?: Record<string, string> }} reqCtx
   * @returns {Promise<{ status: number, headers: Record<string, string>, body: any }>}
   */
  async function handleRequest(reqCtx) {
    const cors = evaluateCors(reqCtx.origin);
    if (!cors.allowed) {
      return {
        status: 403,
        headers: {
          ...cors.headers,
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
        body: { ok: false, error: "forbidden_origin" },
      };
    }

    if (reqCtx.method === "OPTIONS") {
      return {
        status: 204,
        headers: cors.headers,
        body: null,
      };
    }

    const jsonHeaders = {
      ...cors.headers,
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    };

    if (reqCtx.method !== "POST") {
      return {
        status: 405,
        headers: jsonHeaders,
        body: { ok: false, error: "method_not_allowed" },
      };
    }

    if (typeof reqCtx.rawBody !== "string" || reqCtx.rawBody.length === 0) {
      return {
        status: 400,
        headers: jsonHeaders,
        body: { ok: false, error: "invalid_request" },
      };
    }

    if (byteLength(reqCtx.rawBody) > MAX_BODY_BYTES) {
      return {
        status: 413,
        headers: jsonHeaders,
        body: { ok: false, error: "payload_too_large" },
      };
    }

    let parsed;
    try {
      parsed = JSON.parse(reqCtx.rawBody);
    } catch {
      return {
        status: 400,
        headers: jsonHeaders,
        body: { ok: false, error: "invalid_json" },
      };
    }

    if (!isPlainObject(parsed)) {
      return {
        status: 400,
        headers: jsonHeaders,
        body: { ok: false, error: "invalid_request" },
      };
    }

    const { initData, action, payload } = parsed;

    // 内部审核接口（mod_*）严格走 x-mod-secret 常量时间鉴权，普通用户 initData 不可调用
    if (typeof action === "string" && action.startsWith("mod_")) {
      const providedSecret = extractModSecretHeader(reqCtx);
      if (
        !configuredModSecret ||
        typeof providedSecret !== "string" ||
        !modConstantTimeEqual(providedSecret, configuredModSecret)
      ) {
        return {
          status: 401,
          headers: jsonHeaders,
          body: { ok: false, error: "unauthorized" },
        };
      }

      if (payload !== undefined && payload !== null && !isPlainObject(payload)) {
        return {
          status: 400,
          headers: jsonHeaders,
          body: { ok: false, error: "invalid_payload" },
        };
      }

      try {
        const result = await handleModAction(action, payload || {});
        return {
          status: result.status,
          headers: jsonHeaders,
          body: result.body,
        };
      } catch (err) {
        console.error(
          "telegram-api mod action error:",
          action,
          err instanceof Error ? err.message : "unknown_error",
        );
        return {
          status: 500,
          headers: jsonHeaders,
          body: { ok: false, error: "internal_server_error" },
        };
      }
    }

    if (
      typeof initData !== "string" ||
      initData.trim().length === 0 ||
      byteLength(initData) > MAX_INIT_DATA_BYTES
    ) {
      return {
        status: 401,
        headers: jsonHeaders,
        body: { ok: false, error: "unauthorized" },
      };
    }

    let verification;
    try {
      verification = await verifyInitData(initData, botToken);
    } catch {
      return {
        status: 401,
        headers: jsonHeaders,
        body: { ok: false, error: "unauthorized" },
      };
    }

    if (!verification || !verification.ok || !verification.user) {
      const reason = (verification && verification.reason) || "unknown";
      console.error(`telegram-api auth failed: ${reason}`);
      return {
        status: 401,
        headers: jsonHeaders,
        body: { ok: false, error: "unauthorized", reason },
      };
    }

    if (typeof action !== "string" || !Object.hasOwn(DEFAULT_RATE_LIMITS, action)) {
      return {
        status: 400,
        headers: jsonHeaders,
        body: { ok: false, error: "unknown_action" },
      };
    }

    if (payload !== undefined && payload !== null && !isPlainObject(payload)) {
      return {
        status: 400,
        headers: jsonHeaders,
        body: { ok: false, error: "invalid_payload" },
      };
    }

    if (!checkRateLimit(verification.user.id, action)) {
      return {
        status: 429,
        headers: jsonHeaders,
        body: { ok: false, error: "rate_limited" },
      };
    }

    try {
      const result = await handleAction(
        verification.user,
        action,
        payload || {},
      );
      return {
        status: result.status,
        headers: jsonHeaders,
        body: result.body,
      };
    } catch (err) {
      // 不向客户端泄露内部错误详情
      console.error(
        "telegram-api action error:",
        action,
        err instanceof Error ? err.message : "unknown_error",
      );
      return {
        status: 500,
        headers: jsonHeaders,
        body: { ok: false, error: "internal_server_error" },
      };
    }
  }

  return { handleRequest };
}
