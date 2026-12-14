import { serve } from "https://deno.land/std/http/server.ts";

/**
 * MyGrade AI assistant chat edge function.
 * 
 * A single, self-contained Deno file that uses the Groq API directly.
 * No AI Gateway configuration needed - just set GROQ_API_KEY in Supabase
 * project secrets. Handles both authenticated students and anonymous/guest users.
 * Passes Grade Level, Stream, and Language into the system prompt.
 * Supports quick action pills: "شرح درس", "حل تمرين", "اختبار مراجعة" (AR/FR).
 */

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
} as const;

function json(
  body: unknown,
  status = 200,
  extra: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders,
      ...extra,
    },
  });
}

interface ChatRequest {
  question: string;
  gradeLevel?: string;
  stream?: string;
  language?: "ar" | "fr" | "en";
}

interface ChatReply {
  id: string;
  question: string;
  answer?: string;
  error?: string;
}

/** Build the system prompt based on student context. */
function buildSystemPrompt(gradeLevel?: string, stream?: string, language: "ar" | "fr" | "en" = "ar"): string {
  const langLabel = language === "fr" ? "Français" : language === "en" ? "English" : "العربية";
  const levelInfo = gradeLevel ? ` grade level: ${gradeLevel}` : "";
  const streamInfo = stream ? ` stream: ${stream}` : "";
  
  // Quick action pills in the requested language
  const quickActions = language === "fr"
    ? "- Quick actions: \"Expliquer le cours\", \"Résoudre l'exercice\", \"Test de révision\""
    : language === "en"
      ? "- Quick actions: \"Explain the lesson\", \"Solve the exercise\", \"Review test\""
      : "- إجراءات سريعة: \"شرح درس\", \"حل تمرين\", \"اختبار مراجعة\"";

  return `أنت مساعد تعليمي للتلاميذ في المغرب، من الابتدائي إلى الثانية باكالوريا.
    تتحدث ${langLabel} بأسلوب مبسط وواضح، وتهتم بشرح المفهوم بدلاً من إعطاء الإجابة المباشرة فقط.
    إذا كان السؤال عن حل تمرين، اذكر الخطوات باختصار.
    ${levelInfo}${streamInfo}.
    
    ${quickActions}
    
    Keep responses concise and appropriate for the student's level. Use Arabic if the language is "ar", French if "fr", English if "en".`;
}

/** Call Groq API and return the reply. */
async function callGroqApi(
  question: string,
  systemPrompt: string,
  language: "ar" | "fr" | "en",
): Promise<{ reply: string | null; error?: string }> {
  const groqApiKey = Deno.env.get("GROQ_API_KEY");
  if (!groqApiKey) {
    return { 
      error: "groq_api_key_missing",
      reply: language === "fr"
        ? "Clé API Groq manquante. Configurez GROQ_API_KEY dans les paramètres du projet Supabase."
        : language === "en"
          ? "Missing Groq API key. Configure GROQ_API_KEY in Supabase project settings."
          : "Key Groq API manquante. Configurez GROQ_API_KEY dans les paramètres du projet Supabase.",
    };
  }

  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user", content: question.trim() },
  ];

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${groqApiKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages,
        temperature: 0.4,
        max_tokens: 800,
      }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "unknown error");
      return { 
        error: "groq_api_error",
        reply: language === "fr"
          ? `Erreur de l'API Groq: code ${response.status} - ${text}`
          : language === "en"
            ? `Groq API error: status ${response.status} - ${text}`
            : `خطأ في API Groq: رمز ${response.status} - ${text}`,
      };
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content ?? null;
    return { reply };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { 
      error: "groq_api_exception",
      reply: language === "fr"
        ? `Erreur: ${message}`
        : language === "en"
          ? `Error: ${message}`
          : `خطأ: ${message}`,
    };
  }
}

serve(async (req) => {
  // Handle OPTIONS preflight for CORS
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ error: "method_not_allowed" }, 405);
  }

  try {
    // Parse request body - be lenient, allow missing fields for guest users
    let body: ChatRequest;
    try {
      body = (await req.json()) as ChatRequest;
    } catch {
      return json({ error: "invalid_json" }, 400);
    }

    const { question, gradeLevel, stream, language = "ar" } = body || {};

    // Validate question is present
    if (!question || String(question).trim() === "") {
      return json({ error: "question_required" }, 400);
    }

    // Build system prompt with student context
    const systemPrompt = buildSystemPrompt(gradeLevel, stream, language);

    // Call Groq API
    const { reply, error } = await callGroqApi(question, systemPrompt, language);

    if (error) {
      return json(
        { error, reply: null, message: error },
        500,
      );
    }

    // Generate a unique ID for this reply
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    return json({
      id,
      question: question.trim(),
      answer: reply ?? null,
      error: null,
    });

  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return json(
      { error: "internal_error", message },
      500,
    );
  }
});