import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.120.0";

/**
 * MyGrade AI assistant chat edge function.
 *
 * Verifies the caller (Supabase Auth JWT in the Authorization header), then
 * forwards the question to the AI gateway. The gateway is intentionally NOT
 * hard-coded: set `AI_GATEWAY_URL` and `AI_GATEWAY_KEY` (and optionally
 * `AI_MODEL`) in the Supabase project settings to enable real answers.
 * Until then the function honestly reports that the assistant is not
 * configured — it never fabricates answers.
 */

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
} as const;

function json(
  body: unknown,
  status = 200,
  extra: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders, ...extra },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ error: "method_not_allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    if (!supabaseUrl || !supabaseAnonKey) {
      return json({ error: "server_not_configured" }, 500);
    }

    const authorization = req.headers.get("Authorization") ?? "";
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authorization } },
    });
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return json({ error: "unauthenticated" }, 401);
    }

    let question: string | undefined;
    let imageBase64: string | undefined;
    try {
      const body = (await req.json()) as {
        question?: string;
        imageBase64?: string;
      };
      question = body.question;
      imageBase64 = body.imageBase64;
    } catch {
      return json({ error: "invalid_json" }, 400);
    }
    if (!question || !String(question).trim()) {
      return json({ error: "question_required" }, 400);
    }

    const gatewayUrl = Deno.env.get("AI_GATEWAY_URL");
    const gatewayKey = Deno.env.get("AI_GATEWAY_KEY");
    const model = Deno.env.get("AI_MODEL") ?? "gpt-4o-mini";

    if (!gatewayUrl || !gatewayKey) {
      return json({
        configured: false,
        reply: null,
        notice:
          "المساعد الذكي غير مكوَّن على الخادم بعد. يُرجى إعداد AI_GATEWAY_URL و AI_GATEWAY_KEY في إعدادات مشروع Supabase لتفعيله.",
      });
    }

    const messages: Array<{
      role: "system" | "user" | "assistant";
      content:
        | string
        | Array<{ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }>;
    }> = [
      {
        role: "system",
        content:
          "أنت مساعد تعليمي للتلاميذ في المغرب، من الابتدائي إلى الثانية باكالوريا. أجب بالعربية، بأسلوب مبسّط وواضح، وركّز على شرح المفهوم بدلاً من إعطاء الإجابة المباشرة فقط. إذا كان السؤال عن حل تمرين، ذُكر الخطوات باختصار.",
      },
    ];

    const userContent: Array<{ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }> = [
      { type: "text", text: question.trim() },
    ];
    if (imageBase64) {
      userContent.push({
        type: "image_url",
        image_url: { url: imageBase64 },
      });
    }
    messages.push({ role: "user", content: userContent });

    const gatewayResponse = await fetch(`${gatewayUrl.replace(/\/+$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${gatewayKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.4,
        max_tokens: 600,
      }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!gatewayResponse.ok) {
      const text = await gatewayResponse.text().catch(() => "");
      return json(
        {
          configured: true,
          reply: null,
          error: `gateway_error`,
          message: `استجابت بوابة الذكاء الاصطناعي برمز ${gatewayResponse.status}: ${text}`,
        },
        502,
      );
    }

    const result = await gatewayResponse.json();
    const reply =
      result.choices?.[0]?.message?.content ??
      result.choices?.[0]?.text ??
      null;

    return json({
      configured: true,
      reply: reply ?? null,
      usage: result.usage ?? null,
    });
  } catch (err) {
    return json(
      {
        error: "internal_error",
        message: err instanceof Error ? err.message : String(err),
      },
      500,
    );
  }
});
