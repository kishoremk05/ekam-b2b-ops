import fs from 'node:fs';
import path from 'node:path';

let envLoaded = false;

function ensureEnvLoaded() {
  if (envLoaded) return;
  envLoaded = true;
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

export async function callOpenCodeChat(
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 350,
): Promise<string | null> {
  ensureEnvLoaded();
  const apiKey = process.env.OPENCODE_API_KEY;
  if (!apiKey) return null;

  const model = process.env.OPENCODE_MODEL || 'deepseek-v4.1-flash-free';
  const baseUrl = process.env.OPENCODE_BASE_URL || 'https://opencode.ai/zen/v1';

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}

export interface AiWhatsappParse {
  intent: 'order' | 'complaint' | 'status' | 'general';
  parsedItems: { productCode: string; qty: number }[];
  complaintSummary?: string;
  severity?: 'low' | 'medium' | 'high';
}

export async function parseWhatsappWithAi(
  text: string,
  skuList: { code: string; name: string }[],
): Promise<AiWhatsappParse | null> {
  const catalogDesc =
    skuList.length > 0
      ? skuList.map((s) => `${s.code}: ${s.name}`).join(', ')
      : 'CHS: Classic Cheese Kunafa, PST: Pistachio Kunafa, NUT: Nutella Kunafa, CUP: Mini Kunafa Cup, TRY: Party Tray 10"';

  const systemPrompt = `You are the AI order & complaint parser for Kunafa Bros ERP (Indian B2B frozen kunafa manufacturer).
Return ONLY valid JSON (no markdown fences) with this schema:
{"intent":"order"|"complaint"|"status"|"general","parsedItems":[{"productCode":"CODE","qty":number}],"complaintSummary":"short string if complaint","severity":"low"|"medium"|"high"}
SKU catalog: ${catalogDesc}.
Rules:
- If message mentions melted, thawed, damaged, kharab, short qty, missing box, broken, leak, wrong item, or quality issue -> intent="complaint".
- If message asks order status / tracking / kahan hai -> intent="status".
- If message orders items (English or Hinglish) -> intent="order" and extract matching productCode + qty.
- Otherwise -> intent="general".`;

  const raw = await callOpenCodeChat(systemPrompt, text, 250);
  if (!raw) return null;

  try {
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned) as Partial<AiWhatsappParse>;
    const validIntents = new Set(['order', 'complaint', 'status', 'general']);
    if (!parsed.intent || !validIntents.has(parsed.intent)) return null;
    return {
      intent: parsed.intent,
      parsedItems: Array.isArray(parsed.parsedItems)
        ? parsed.parsedItems.filter(
            (i) => typeof i?.productCode === 'string' && Number(i?.qty) > 0,
          )
        : [],
      complaintSummary:
        typeof parsed.complaintSummary === 'string' ? parsed.complaintSummary : undefined,
      severity:
        parsed.severity === 'low' || parsed.severity === 'medium' || parsed.severity === 'high'
          ? parsed.severity
          : 'high',
    };
  } catch {
    return null;
  }
}

export async function answerAskEkamWithAi(
  question: string,
  erpSnapshot: Record<string, unknown>,
): Promise<string | null> {
  const systemPrompt = `You are "Ask Ekam", the AI business assistant for Kunafa Bros ERP.
Answer the user's question in 1-3 crisp, accurate sentences (in English or Hinglish matching the user's language) using ONLY the live ERP JSON snapshot provided. Format currency in INR (₹). Never invent numbers not in the snapshot.`;

  const userPrompt = `Live ERP Snapshot:\n${JSON.stringify(erpSnapshot)}\n\nQuestion: ${question}`;
  return callOpenCodeChat(systemPrompt, userPrompt, 300);
}
