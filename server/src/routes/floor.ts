import type http from 'node:http';
import { getSupabaseAdmin } from '../supabaseAdmin.js';

export async function handleVerifyFloorPin(
  body: Record<string, unknown>,
  res: http.ServerResponse,
) {
  const pin = typeof body.pin === 'string' ? body.pin.trim() : '';
  if (!pin || pin.length < 4) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'PIN must be at least 4 digits' }));
    return;
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Supabase admin client is not configured' }));
    return;
  }

  const { data, error } = await admin.rpc('verify_floor_pin', { p_pin: pin });
  if (error) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: error.message }));
    return;
  }

  if (!data) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Invalid staff PIN' }));
    return;
  }

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ staff: data }));
}
