import fs from 'fs';
import path from 'path';

const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const envContents = fs.readFileSync(envPath, 'utf8');
  envContents.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const [key, ...rest] = trimmed.split('=');
    const value = rest.join('=').trim();
    if (key && value && process.env[key] === undefined) {
      process.env[key] = value;
    }
  });
}

const GEMINI_API_BASE = 'https://gemini.googleapis.com';

export async function summarizeDiff(diffText: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API key is required to summarize diffs. Set GEMINI_API_KEY in .env or the environment.');
  }

  const model = process.env.GEMINI_MODEL || 'gemini-1.5-mini';
  const payload = {
    messages: [
      { author: 'system', content: { text: 'You are an AI assistant that reviews GitHub diffs and provides concise, actionable code review reasoning.' } },
      { author: 'user', content: { text: `Review the following git diff and describe the most likely issue or improvement in one sentence:\n\n${diffText}` } },
    ],
    temperature: 0.4,
    maxOutputTokens: 120,
  };

  try {
    const response = await fetch(`${GEMINI_API_BASE}/v1/models/${model}:generateMessage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Gemini request failed: ${response.status} ${response.statusText} - ${errorBody}`);
    }

    const json = await response.json();
    return json.candidates?.[0]?.content?.[0]?.text?.trim()
      ?? json.output?.[0]?.content?.[0]?.text?.trim()
      ?? 'Review completed with no specific issue identified.';
  } catch (error: unknown) {
    const fallback = diffText.slice(0, 600).replace(/\n+/g, ' ');
    return `Reviewing diff failed with LLM: ${(error as Error).message}. Fallback summary: ${fallback}`;
  }
}
