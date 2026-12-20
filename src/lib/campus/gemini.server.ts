// Server-only helper for Google Gemini via its OpenAI-compatible REST endpoint.
// Requires GEMINI_API_KEY in the runtime environment.

export class GeminiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = 'GeminiError';
    this.status = status;
  }
}

export async function generateGeminiText(options: {
  instructions: string;
  input: string;
  maxOutputTokens?: number;
  model?: string;
}): Promise<string> {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey) {
    throw new GeminiError('GEMINI_API_KEY is not configured', 503);
  }

  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: options.model ?? 'gemini-3.5-flash-lite',
      messages: [
        { role: 'system', content: options.instructions },
        { role: 'user', content: options.input },
      ],
      max_tokens: options.maxOutputTokens ?? 2400,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new GeminiError(`Gemini request failed (${res.status}): ${errText}`, res.status);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  return (json.choices?.[0]?.message?.content ?? '').trim();
}
