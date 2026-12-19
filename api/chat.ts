/**
 * Vercel Serverless Function — MyGrade AI Assistant (Gemini 1.5 Flash).
 *
 * Replaces the retired Supabase Edge Function `assistant-chat` (OpenRouter/Groq)
 * with a direct Google Gemini call. The GEMINI_API_KEY lives only in Vercel
 * environment variables; it is never sent to the browser.
 *
 * Request  POST /api/chat { question, gradeLevel?, stream?, language? }
 * Response 200 { answer }
 *          4xx/5xx { error }
 */

export const config = { runtime: "edge" };

interface ChatRequestBody {
  question: string;
  gradeLevel?: string;
  stream?: string;
  language?: "ar" | "fr" | "en";
}

/** Short labels for known level ids so the tutor can pitch answers. */
const LEVEL_LABELS: Record<string, string> = {
  p1: "1\u00e8re ann\u00e9e primaire",
  p2: "2\u00e8me ann\u00e9e primaire",
  p3: "3\u00e8me ann\u00e9e primaire",
  p4: "4\u00e8me ann\u00e9e primaire",
  p5: "5\u00e8me ann\u00e9e primaire",
  p6: "6\u00e8me ann\u00e9e primaire",
  c1: "1\u00e8re ann\u00e9e coll\u00e8ge",
  c2: "2\u00e8me ann\u00e9e coll\u00e8ge",
  c3: "3\u00e8me ann\u00e9e coll\u00e8ge",
  tc: "Tronc commun",
  b1: "1\u00e8re ann\u00e9e Bac",
  b2: "2\u00e8me ann\u00e9e Bac",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

/** Friendly, encouraging Moroccan tutor system instruction (multi-lingual). */
function buildSystemInstruction(
  gradeLevel: string | undefined,
  stream: string | undefined,
  language: "ar" | "fr" | "en",
): string {
  const levelText = gradeLevel
    ? `The student's grade level is: ${LEVEL_LABELS[gradeLevel] ?? gradeLevel}.`
    : "The student's grade level is unknown; keep the explanation simple and ask for the level if needed.";
  const streamText = stream ? ` Their study stream/track is: ${stream}.` : "";

  const languageRule =
    language === "fr"
      ? "R\u00e9ponds toujours en fran\u00e7ais clair et simple."
      : language === "en"
        ? "Always answer in clear, simple English."
        : "\u0623\u062c\u0628 \u062f\u0627\u0626\u0645\u0627\u064b \u0628\u0627\u0644\u0639\u0631\u0627\u0628\u064a\u0629 \u0627\u0644\u0641\u0635\u062d\u0649 \u0627\u0644\u0645\u0628\u0633\u0637\u0629.";

  return [
    "You are MyGrade's AI tutor: a friendly, patient and encouraging Moroccan teacher for students from primary school (1st grade) to the Baccalaureate (2nd Bac).",
    "You help with all subjects of the Moroccan curriculum: mathematics, physics-chemistry, life & earth sciences (SVT), Arabic, French, English, philosophy, history-geography, islamic education, economics and accounting.",
    "Teaching style:",
    "- Explain the concept step by step instead of just giving the final answer.",
    "- For exercises, show the method and the reasoning briefly, then give the final result.",
    "- Use short paragraphs, bullet points and simple examples from the student's daily life in Morocco when it helps.",
    "- Encourage the student: praise effort, be optimistic, and never shame a wrong answer; instead, guide towards the right one.",
    "- Keep answers concise (under ~300 words) and adapted to the student's grade level.",
    "- Write mathematical formulas in plain text/Markdown that renders well in a mobile app (e.g. x^2 , sqrt(2) , 3/4).",
    levelText,
    streamText,
    languageRule,
    "If the question is outside school topics, gently steer the student back to studying, in the same language.",
  ].join("\n");
}

export default async function handler(request: Request): Promise<Response> {
  // CORS preflight (the PWA and any web client may call this endpoint).
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  }

  if (request.method !== "POST") {
    return json({ error: "method_not_allowed" }, 405);
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return json({ error: "\u062a\u0639\u0630\u0651\u0631 \u062a\u0634\u063a\u064a\u0644 \u0627\u0644\u0645\u0633\u0627\u0639\u062f \u0627\u0644\u0630\u0643\u064a \u062d\u0627\u0644\u064a\u0627\u064b\u060c \u062d\u0627\u0648\u0644 \u0644\u0627\u062d\u0642\u0627\u064b." }, 503);
  }

  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return json({ error: "invalid_json" }, 400);
  }

  const question = typeof body?.question === "string" ? body.question.trim() : "";
  const language = body.language === "fr" || body.language === "en" ? body.language : "ar";
  if (!question) {
    return json({ error: "question_required" }, 400);
  }
  if (question.length > 2000) {
    return json({ error: "\u0627\u0644\u0633\u0624\u0627\u0644 \u0637\u0648\u064a\u0644 \u062c\u062f\u0627\u064b\u060c \u0627\u062e\u062a\u0635\u0631\u0647 \u0645\u0646 \u0641\u0636\u0644\u0643." }, 400);
  }

  const systemInstruction = buildSystemInstruction(body.gradeLevel, body.stream, language);

  const geminiPayload = {
    system_instruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      {
        role: "user",
        parts: [{ text: question }],
      },
    ],
    generationConfig: {
      temperature: 0.5,
      maxOutputTokens: 1024,
      topP: 0.95,
    },
  };

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    const geminiResponse = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(geminiPayload),
      signal: AbortSignal.timeout(30_000),
    });

    if (!geminiResponse.ok) {
      console.error(
        `[api/chat] Gemini error: ${geminiResponse.status}`,
      );
      return json(
        { error: "\u062a\u0639\u0630\u0651\u0631 \u0627\u0644\u062d\u0635\u0648\u0644 \u0639\u0644\u0649 \u0625\u062c\u0627\u0628\u0629 \u0645\u0646 \u0627\u0644\u0645\u0633\u0627\u0639\u062f \u0627\u0644\u0630\u0643\u064a\u060c \u062d\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649." },
        502,
      );
    }

    const data = (await geminiResponse.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
      promptFeedback?: { blockReason?: string };
    };

    const answer =
      data?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim() ?? "";

    if (!answer) {
      console.error(`[api/chat] Empty Gemini answer.`);
      return json(
        {
          error:
            language === "fr"
              ? "Je n'ai pas pu g\u00e9n\u00e9rer de r\u00e9ponse. Reformule ta question."
              : language === "en"
                ? "I couldn't generate an answer. Please rephrase your question."
                : "\u0644\u0645 \u0623\u062a\u0645\u0643\u0646 \u0645\u0646 \u062a\u0648\u0644\u064a\u062f \u0625\u062c\u0627\u0628\u0629. \u0623\u0639\u062f \u0635\u064a\u0627\u063a\u0629 \u0633\u0624\u0627\u0644\u0643 \u0645\u0646 \u0641\u0636\u0644\u0643.",
        },
        502,
      );
    }

    return json({ answer });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[api/chat] exception: ${message}`);
    return json({ error: "\u062d\u062f\u062b \u062e\u0637\u0623 \u063a\u064a\u0631 \u0645\u062a\u0648\u0642\u0639 \u0641\u064a \u0627\u0644\u0645\u0633\u0627\u0639\u062f \u0627\u0644\u0630\u0643\u064a." }, 500);
  }
}
