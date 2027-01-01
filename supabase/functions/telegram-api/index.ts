import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { verifyInitData } from "../_shared/telegram.ts";
import {
  createGatewayHandler,
  evaluateCors,
  MAX_BODY_BYTES,
} from "../_shared/gateway-core.js";

let cachedHandler: ReturnType<typeof createGatewayHandler> | null = null;
let cachedEnvKey = "";

function getHandler(): ReturnType<typeof createGatewayHandler> | null {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN") || "";

  if (!supabaseUrl || !serviceRoleKey || !botToken) {
    const missing: string[] = [];
    if (!supabaseUrl) missing.push("SUPABASE_URL");
    if (!serviceRoleKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    if (!botToken) missing.push("TELEGRAM_BOT_TOKEN");
    console.error(
      `telegram-api configuration error: missing env ${missing.join(", ")}`,
    );
    return null;
  }

  const envKey = `${supabaseUrl}|${serviceRoleKey.length}|${botToken.length}`;
  if (cachedHandler && cachedEnvKey === envKey) {
    return cachedHandler;
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  cachedHandler = createGatewayHandler({
    db: supabase,
    storage: supabase.storage,
    verifyInitData,
    botToken,
    fetchImpl: fetch,
  });
  cachedEnvKey = envKey;
  return cachedHandler;
}

async function readBodyWithinLimit(
  req: Request,
  limitBytes: number,
): Promise<{ ok: true; text: string } | { ok: false; tooLarge?: boolean }> {
  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const contentLength = Number(contentLengthHeader);
    if (!Number.isFinite(contentLength) || contentLength < 0) {
      return { ok: false };
    }
    if (contentLength > limitBytes) {
      return { ok: false, tooLarge: true };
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
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > limitBytes) {
          try { await reader.cancel(); } catch { /* ignore */ }
          return { ok: false, tooLarge: true };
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
  const origin = req.headers.get("origin");
  const cors = evaluateCors(origin);

  if (!cors.allowed) {
    return new Response(
      JSON.stringify({ ok: false, error: "forbidden_origin" }),
      {
        status: 403,
        headers: {
          ...cors.headers,
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
      },
    );
  }

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: cors.headers });
  }

  try {
    const handler = getHandler();
    if (!handler) {
      return new Response(
        JSON.stringify({ ok: false, error: "internal_server_error" }),
        {
          status: 500,
          headers: {
            ...cors.headers,
            "Content-Type": "application/json",
            "Cache-Control": "no-store",
          },
        },
      );
    }

    let rawBody: string | null = null;
    if (req.method === "POST") {
      const readRes = await readBodyWithinLimit(req, MAX_BODY_BYTES);
      if (!readRes.ok && readRes.tooLarge) {
        return new Response(
          JSON.stringify({ ok: false, error: "payload_too_large" }),
          {
            status: 413,
            headers: {
              ...cors.headers,
              "Content-Type": "application/json",
              "Cache-Control": "no-store",
            },
          },
        );
      }
      rawBody = readRes.ok ? readRes.text : null;
    }

    const result = await handler.handleRequest({
      method: req.method,
      origin,
      rawBody,
    });

    if (result.body === null) {
      return new Response(null, { status: result.status, headers: result.headers });
    }

    return new Response(JSON.stringify(result.body), {
      status: result.status,
      headers: result.headers,
    });
  } catch (err) {
    console.error(
      "telegram-api unhandled error:",
      err instanceof Error ? err.message : "unknown_error",
    );
    return new Response(
      JSON.stringify({ ok: false, error: "internal_server_error" }),
      {
        status: 500,
        headers: {
          ...cors.headers,
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
      },
    );
  }
});
