interface ChatRequestBody {
  question: string;
  gradeLevel?: string;
  stream?: string;
  language?: "ar" | "fr" | "en";
}

function sendJson(res: any, status: number, body: unknown) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8").json(body);
}

function systemInstruction(body: ChatRequestBody): string {
  const language =
    body.language === "fr"
      ? "Réponds toujours en français clair."
      : body.language === "en"
        ? "Always answer in clear English."
        : "أجب دائما بالعربية الفصحى المبسطة.";
  return [
    "You are MyGrade, a friendly Moroccan curriculum tutor.",
    "Explain concepts step by step, adapt to the student's level and branch, and show a concise correction method.",
    body.gradeLevel ? `Student level: ${body.gradeLevel}.` : "Student level is unknown.",
    body.stream ? `Student branch: ${body.stream}.` : "",
    language,
  ].join("\n");
}

export default async function handler(req: any, res: any) {
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    return res.status(204).end();
  }
  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed. Use POST." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return sendJson(res, 503, { error: "GEMINI_API_KEY is missing from the Vercel environment variables." });
  }

  const body = (req.body ?? {}) as ChatRequestBody;
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question) return sendJson(res, 400, { error: "question is required" });
  if (question.length > 2000) return sendJson(res, 400, { error: "question exceeds the 2000-character limit" });

  const payload = {
    system_instruction: { parts: [{ text: systemInstruction(body) }] },
    contents: [{ role: "user", parts: [{ text: question }] }],
    generationConfig: { temperature: 0.5, maxOutputTokens: 1024, topP: 0.95 },
  };
  const models = ["gemini-3-flash-preview", "gemini-2.5-flash", "gemini-3.1-flash-lite"];
  let lastError = "No Gemini model returned a response.";

  for (const model of models) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(30_000),
        },
      );
      const raw = await response.text();
      let data: any = null;
      try { data = raw ? JSON.parse(raw) : null; } catch { data = null; }

      if (!response.ok) {
        const reason =
          data?.error?.message ??
          data?.error?.status ??
          raw ??
          `HTTP ${response.status}`;
        lastError = `Gemini ${model} failed (${response.status}): ${reason}`;
        continue;
      }

      const text = data?.candidates?.[0]?.content?.parts
        ?.map((part: { text?: string }) => part.text ?? "")
        .join("")
        .trim();
      if (!text) {
        const blockReason = data?.promptFeedback?.blockReason;
        lastError = `Gemini ${model} returned no text${blockReason ? ` (promptFeedback: ${blockReason})` : "."}`;
        continue;
      }
      return sendJson(res, 200, { reply: text });
    } catch (error) {
      lastError = `Gemini ${model} request failed: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  return sendJson(res, 502, { error: lastError });
}
