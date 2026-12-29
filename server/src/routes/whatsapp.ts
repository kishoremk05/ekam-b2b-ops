import type { IncomingMessage, ServerResponse } from 'node:http';
import { parseWhatsappWithAi } from '../lib/opencodeAi.js';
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
    lower.includes('short') ||
    lower.includes('missing') ||
    lower.includes('less') ||
    lower.includes('kam') ||
    lower.includes('broken') ||
    lower.includes('leak') ||
    lower.includes('wrong') ||
    lower.includes('complaint') ||
    lower.includes('issue') ||
    lower.includes('spoiled');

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
  const mode = url.searchParams.get('hub.mode');
  const token = url.searchParams.get('hub.verify_token');
  const challenge = url.searchParams.get('hub.challenge') ?? 'ok';
  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN;

  if (expectedToken && mode === 'subscribe' && token !== expectedToken) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end(challenge);
}

export async function handleWhatsappSend(
  body: Record<string, unknown>,
  res: ServerResponse,
): Promise<void> {
  const to = typeof body.to === 'string' ? body.to.trim() : '';
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!to || !text) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Both "to" and "text" are required' }));
    return;
  }

  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, mode: 'simulated' }));
    return;
  }

  const response = await fetch(
    `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: to.replace(/[^\d]/g, ''),
        type: 'text',
        text: { body: text },
      }),
    },
  );

  const payload = await response.json();
  if (!response.ok) {
    res.writeHead(response.status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: payload }));
    return;
  }

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ ok: true, mode: 'meta-cloud-api', data: payload }));
}

export async function handleWhatsappWebhook(
  body: Record<string, unknown>,
  res: ServerResponse,
): Promise<void> {
  const fromPhone = String(body.from ?? '');
  const text = String(body.text ?? '');
  const supabase = getSupabaseAdmin();

  let skuCatalog: { code: string; name: string }[] = [];
  if (supabase) {
    const { data: prodRows } = await supabase.from('products').select('code, name');
    if (prodRows) {
      skuCatalog = prodRows.map((r) => ({ code: String(r.code), name: String(r.name) }));
    }
  }

  const aiParsed = await parseWhatsappWithAi(text, skuCatalog);
  const fallback = classifyWhatsappText(text);
  const intent = aiParsed?.intent ?? fallback.intent;
  const parsedItems =
    aiParsed && aiParsed.parsedItems.length > 0 ? aiParsed.parsedItems : fallback.parsedItems;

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

  if (intent === 'complaint') {
    await supabase.from('complaints').insert({
      complaint_no: `CMP-${Date.now().toString().slice(-4)}`,
      party_id: priv.party_id,
      complaint_type: 'WhatsApp AI Extracted Issue',
      category: 'Customer Quality / Transit Issue',
      description: aiParsed?.complaintSummary ? `${aiParsed.complaintSummary} — "${text}"` : text,
      severity: aiParsed?.severity ?? 'high',
      status: 'open',
      assigned_to: 'Order Desk',
    });
  } else if (intent === 'order' && parsedItems.length > 0) {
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
