export interface TelegramUser {
  id: number;
  username?: string;
  first_name?: string;
}

export type VerifyInitDataResult =
  | {
      ok: true;
      user: TelegramUser;
      authDate: number;
    }
  | {
      ok: false;
      reason: string;
    };

const MAX_FUTURE_SKEW_SEC = 300;
const HEX_64_REGEX = /^[0-9a-f]{64}$/i;
const DIGITS_REGEX = /^\d+$/;

const textEncoder = new TextEncoder();

async function hmacSha256(
  keyBytes: Uint8Array,
  message: string,
): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    cryptoKey,
    textEncoder.encode(message),
  );
  return new Uint8Array(signature);
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyInitData(
  initData: string,
  botToken: string,
  maxAgeSec = 86400,
): Promise<VerifyInitDataResult> {
  if (typeof initData !== "string" || initData.length === 0) {
    return { ok: false, reason: "empty_init_data" };
  }
  botToken = typeof botToken === "string" ? botToken.trim() : botToken;
  if (typeof botToken !== "string" || botToken.length === 0) {
    return { ok: false, reason: "empty_bot_token" };
  }
  if (
    typeof maxAgeSec !== "number" ||
    !Number.isFinite(maxAgeSec) ||
    maxAgeSec < 0
  ) {
    return { ok: false, reason: "invalid_max_age" };
  }

  const params = new URLSearchParams(initData);
  const hashes = params.getAll("hash");
  if (hashes.length !== 1) {
    return { ok: false, reason: "missing_or_duplicate_hash" };
  }

  const hash = hashes[0];
  if (!HEX_64_REGEX.test(hash)) {
    return { ok: false, reason: "invalid_hash_format" };
  }

  const entries: Array<[string, string]> = [];
  for (const [key, value] of params.entries()) {
    if (key !== "hash") {
      entries.push([key, value]);
    }
  }

  if (entries.length === 0) {
    return { ok: false, reason: "empty_payload" };
  }

  entries.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const secretKey = await hmacSha256(
    textEncoder.encode("WebAppData"),
    botToken,
  );
  // Bot API 8.0+ initData 带 signature 字段；不同客户端/文档对 hash 是否
  // 包含 signature 说法不一。两种 data-check-string 都试：任一 HMAC 匹配
  // 即证明持有 bot token 才能伪造，安全性不变。
  const variants = [
    entries,
    entries.filter(([k]) => k !== "signature"),
  ];
  let signatureOk = false;
  for (const variant of variants) {
    const dcs = variant.map(([k, v]) => `${k}=${v}`).join("\n");
    const computedHex = bytesToHex(await hmacSha256(secretKey, dcs));
    if (constantTimeEqual(computedHex, hash.toLowerCase())) {
      signatureOk = true;
      break;
    }
  }
  if (!signatureOk) {
    return { ok: false, reason: "invalid_signature" };
  }

  const authDateValues = params.getAll("auth_date");
  if (authDateValues.length !== 1 || !DIGITS_REGEX.test(authDateValues[0])) {
    return { ok: false, reason: "invalid_auth_date" };
  }

  const authDate = Number(authDateValues[0]);
  if (!Number.isSafeInteger(authDate) || authDate <= 0) {
    return { ok: false, reason: "invalid_auth_date" };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (nowSec - authDate > maxAgeSec) {
    return { ok: false, reason: "expired_auth_date" };
  }
  if (authDate - nowSec > MAX_FUTURE_SKEW_SEC) {
    return { ok: false, reason: "future_auth_date" };
  }

  const userValues = params.getAll("user");
  if (userValues.length !== 1 || userValues[0].length === 0) {
    return { ok: false, reason: "missing_user" };
  }

  let parsedUser: unknown;
  try {
    parsedUser = JSON.parse(userValues[0]);
  } catch {
    return { ok: false, reason: "invalid_user_json" };
  }

  if (
    typeof parsedUser !== "object" ||
    parsedUser === null ||
    Array.isArray(parsedUser)
  ) {
    return { ok: false, reason: "invalid_user_object" };
  }

  const rawUser = parsedUser as Record<string, unknown>;
  if (
    typeof rawUser.id !== "number" ||
    !Number.isSafeInteger(rawUser.id) ||
    rawUser.id <= 0
  ) {
    return { ok: false, reason: "invalid_user_id" };
  }

  const user: TelegramUser = { id: rawUser.id };
  if (typeof rawUser.username === "string") {
    user.username = rawUser.username;
  }
  if (typeof rawUser.first_name === "string") {
    user.first_name = rawUser.first_name;
  }

  return { ok: true, user, authDate };
}
