import http from 'node:http';
import { runRadarAndEscalationsJob } from './jobs/radarEscalations.js';
import { handleAskEkamAi } from './routes/ai.js';
import { handleVerifyFloorPin } from './routes/floor.js';
import { handleInvoicePdf } from './routes/invoices.js';
import { handleCreateStaffUser } from './routes/team.js';
import {
  handleWhatsappSend,
  handleWhatsappVerify,
  handleWhatsappWebhook,
} from './routes/whatsapp.js';

const PORT = Number(process.env.PORT || 4000);
const RADAR_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes

async function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);

  try {
    if (req.method === 'GET' && url.pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, runtime: 'node', port: PORT }));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/whatsapp/webhook') {
      await handleWhatsappVerify(req, res);
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/whatsapp/webhook') {
      const body = await readJsonBody(req);
      await handleWhatsappWebhook(body, res);
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/whatsapp/send') {
      const body = await readJsonBody(req);
      await handleWhatsappSend(body, res);
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/ai/ask') {
      const body = await readJsonBody(req);
      await handleAskEkamAi(body, res);
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/floor/verify-pin') {
      const body = await readJsonBody(req);
      await handleVerifyFloorPin(body, res);
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/team/create-user') {
      const body = await readJsonBody(req);
      await handleCreateStaffUser(req, body, res);
      return;
    }

    const invoiceMatch = url.pathname.match(/^\/api\/invoices\/([^/]+)\/pdf$/);
    if (req.method === 'POST' && invoiceMatch) {
      await handleInvoicePdf(invoiceMatch[1], res);
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/cron/radar-escalations') {
      const result = await runRadarAndEscalationsJob();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: String(err) }));
  }
});

server.listen(PORT, () => {
  console.log(`[Ekam Node Server] listening on http://localhost:${PORT}`);
});

// Built-in Node scheduler replacing Supabase pg_cron + Edge Function
setInterval(() => {
  runRadarAndEscalationsJob().catch((err) => {
    console.error('[Radar Cron Error]', err);
  });
}, RADAR_INTERVAL_MS);
