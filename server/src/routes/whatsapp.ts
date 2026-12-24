import type { IncomingMessage, ServerResponse } from 'node:http';
import { getSupabaseAdmin } from '../supabaseAdmin.js';

export function classifyWhatsappText(body: string): {
  intent: 'order' | 'complaint' | 'status' | 'general';
  parsedItems: { productCode: string; qty: number }[];
} {
  const lower = body.toLowerCase();

  const isComplaint =
    lower.includes('melt') ||
    lower.includes('thaw') ||
    lower.includes('damage') ||
    lower.includes('kharab') ||
    lower.includes('short');

  const isStatus =
    lower.includes('status') || lower.includes('track') || lower.includes('kahan');

  const skuPatterns: { productCode: string; keywords: string[] }[] = [
    { productCode: 'CHS', keywords: ['cheese', 'classic'] },
    { productCode: 'PST', keywords: ['pistachio', 'pista'] },
    { productCode: 'NUT', keywords: ['nutella', 'hazelnut'] },
    { productCode: 'CUP', keywords: ['cup', 'mini'] },
    { productCode: 'TRY', keywords: ['tray', 'party'] },
    { productCode: 'KTF', keywords: ['kataifi', 'dough'] },
    { productCode: 'DCF', keywords: ['dubai', 'filling'] },
    { productCode: 'ROL', keywords: ['roll'] },
  ];

  const parsedItems: { productCode: string; qty: number }[] = [];
  for (const sku of skuPatterns) {
    for (const kw of sku.keywords) {
      const re = new RegExp(`(\\d+)\\s*(?:pc|pcs|tray|trays|kg)?\\s*${kw}`, 'i');
      const match = lower.match(re);
      if (match) {
        parsedItems.push({ productCode: sku.productCode, qty: Number(match[1]) });
        break;
      }
    }
  }

  const intent = isComplaint
    ? 'complaint'
    : isStatus
      ? 'status'
      : parsedItems.length > 0
        ? 'order'
        : 'general';

  return { intent, parsedItems };
}

export async function handleWhatsappVerify(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const challenge = url.searchParams.get('hub.challenge') ?? 'ok';
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end(challenge);
}

export async function handleWhatsappWebhook(
  body: Record<string, unknown>,
  res: ServerResponse,
): Promise<void> {
  const fromPhone = String(body.from ?? '');
  const text = String(body.text ?? '');
  const { intent, parsedItems } = classifyWhatsappText(text);

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        mode: 'demo-no-supabase-env',
        intent,
        parsedItems,
      }),
    );
    return;
  }

  const { data: priv } = await supabase
    .from('parties_private')
    .select('party_id')
    .eq('phone_e164', fromPhone)
    .maybeSingle();

  if (!priv?.party_id) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, unmatched: true, intent }));
    return;
  }

  const { data: msg } = await supabase
    .from('whatsapp_messages')
    .insert({
      party_id: priv.party_id,
      direction: 'in',
      body: text,
      intent,
    })
    .select()
    .single();

  if (intent === 'order' && parsedItems.length > 0) {
    await supabase.from('ai_order_drafts').insert({
      message_id: msg?.id ?? null,
      party_id: priv.party_id,
      parsed_items: parsedItems,
      confidence: 0.92,
      status: 'pending',
    });
  }

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ ok: true, intent, parsedItems, messageId: msg?.id }));
}
