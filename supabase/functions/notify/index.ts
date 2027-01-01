/**
 * SoulSpace Bot 通知 Edge Function 骨架（notify）
 *
 * 【状态】本阶段不部署（仅代码骨架，供后续阶段接入）。
 *
 * 【部署前置条件】
 *   1. 配置 Supabase Secrets（切勿写入代码仓库）：
 *        - TELEGRAM_BOT_TOKEN：@love_match_2026_bot 的 Bot Token
 *        - NOTIFY_WEBHOOK_SECRET：高熵随机字符串，用于校验内部 Webhook 调用方
 *   2. 网关配置：在 supabase/config.toml 中为 notify 设置 verify_jwt = false
 *      （或部署时加 --no-verify-jwt），因调用方为 DB Webhook / 内部服务，
 *      使用请求头 x-webhook-secret 鉴权而非用户 JWT。
 *   3. 配置触发器：在 Supabase Dashboard 建立 Database Webhook（或启用 pg_net 触发器），
 *      监听 voice_listens / signals 的 INSERT 事件，并携带 x-webhook-secret 请求头。
 *   4. 用户前提：目标用户须先向 @love_match_2026_bot 发送过 /start，
 *      否则 Telegram Bot API 会拒绝主动私聊（403 Forbidden）。
 *   5. 限频未实现：正式启用前须补齐防骚扰限频逻辑（同一接收者每小时最多 1 条聚合通知），
 *      避免高频推送导致用户屏蔽 Bot。
 */

const MAX_BODY_BYTES = 16 * 1024;
const MAX_TEXT_LENGTH = 4096;
const TELEGRAM_FETCH_TIMEOUT_MS = 5000;

function jsonResponse(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

/**
 * 常量时间字符串比较：先对两端计算 SHA-256 摘要再逐字节异或，
 * 避免直接比较长度或前缀泄露时序信息。
 */
async function timingSafeEqualString(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ]);

  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

async function readBodyWithinLimit(
  req: Request,
  limitBytes: number,
): Promise<{ ok: true; text: string } | { ok: false }> {
  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const contentLength = Number(contentLengthHeader);
    if (!Number.isFinite(contentLength) || contentLength < 0 || contentLength > limitBytes) {
      return { ok: false };
    }
  }

  if (!req.body) {
    return { ok: false };
  }

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > limitBytes) {
          try { await reader.cancel(); } catch { /* ignore */ }
          return { ok: false };
        }
        chunks.push(value);
      }
    }
  } catch {
    return { ok: false };
  } finally {
    try { reader.releaseLock(); } catch { /* ignore */ }
  }

  if (totalBytes === 0) {
    return { ok: false };
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { ok: true, text: new TextDecoder().decode(merged) };
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "method_not_allowed" }, 405);
  }

  const webhookSecret = Deno.env.get("NOTIFY_WEBHOOK_SECRET");
  const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");

  if (!webhookSecret || !botToken) {
    const missing: string[] = [];
    if (!webhookSecret) missing.push("NOTIFY_WEBHOOK_SECRET");
    if (!botToken) missing.push("TELEGRAM_BOT_TOKEN");
    console.error(`notify configuration error: missing env ${missing.join(", ")}`);
    return jsonResponse({ error: "internal_server_error" }, 500);
  }

  const providedSecret = req.headers.get("x-webhook-secret");
  if (!providedSecret || !(await timingSafeEqualString(providedSecret, webhookSecret))) {
    return jsonResponse({ error: "unauthorized" }, 401);
  }

  const rawBody = await readBodyWithinLimit(req, MAX_BODY_BYTES);
  if (!rawBody.ok) {
    return jsonResponse({ error: "invalid_request" }, 400);
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody.text);
  } catch {
    return jsonResponse({ error: "invalid_request" }, 400);
  }

  if (
    typeof parsedBody !== "object" ||
    parsedBody === null ||
    Array.isArray(parsedBody)
  ) {
    return jsonResponse({ error: "invalid_request" }, 400);
  }

  const { tg_id: tgId, text } = parsedBody as Record<string, unknown>;
  if (
    typeof tgId !== "number" ||
    !Number.isSafeInteger(tgId) ||
    tgId <= 0 ||
    typeof text !== "string" ||
    text.trim().length === 0 ||
    text.length > MAX_TEXT_LENGTH
  ) {
    return jsonResponse({ error: "invalid_request" }, 400);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => {
    try { controller.abort(); } catch { /* ignore */ }
  }, TELEGRAM_FETCH_TIMEOUT_MS);
  try {
    const tgResp = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: tgId,
          text,
        }),
        signal: controller.signal,
      },
    );

    if (!tgResp.ok) {
      // 仅记录状态码，严禁打印包含 token 的 URL 或敏感响应体
      console.error(`notify telegram api failed with status ${tgResp.status}`);
      return jsonResponse({ error: "upstream_error" }, 502);
    }

    return jsonResponse({ ok: true }, 200);
  } catch (err) {
    console.error(
      "notify unexpected error:",
      err instanceof Error ? err.name : "unknown_error",
    );
    return jsonResponse({ error: "internal_server_error" }, 500);
  } finally {
    clearTimeout(timer);
  }
});
