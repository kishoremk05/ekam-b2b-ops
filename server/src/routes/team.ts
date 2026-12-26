import type http from 'node:http';
import { getSupabaseAdmin } from '../supabaseAdmin.js';

const ALLOWED_STAFF_ROLES = new Set(['owner', 'desk', 'prod', 'dispatch', 'sales', 'ca']);

export async function handleCreateStaffUser(
  req: http.IncomingMessage,
  body: Record<string, unknown>,
  res: http.ServerResponse,
) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Supabase admin client is not configured' }));
    return;
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Missing Authorization token' }));
    return;
  }

  const { data: callerAuth, error: authErr } = await admin.auth.getUser(token);
  if (authErr || !callerAuth.user) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Invalid session token' }));
    return;
  }

  const { data: callerProfile } = await admin
    .from('profiles')
    .select('role, is_active')
    .eq('id', callerAuth.user.id)
    .single();

  if (!callerProfile || !callerProfile.is_active || callerProfile.role !== 'owner') {
    res.writeHead(403, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Only an active Owner can provision staff accounts' }));
    return;
  }

  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const role = typeof body.role === 'string' ? body.role.trim() : 'desk';
  const allowedCities = Array.isArray(body.allowedCities)
    ? body.allowedCities.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
    : null;

  if (!email || !password || password.length < 6 || !name) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Name, valid email, and password (min 6 chars) are required' }));
    return;
  }

  if (!ALLOWED_STAFF_ROLES.has(role)) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Invalid staff role' }));
    return;
  }

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      name,
      role,
      allowed_cities: allowedCities && allowedCities.length > 0 ? allowedCities : null,
    },
  });

  if (error || !data.user) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: error?.message ?? 'Failed to create user' }));
    return;
  }

  res.writeHead(201, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ userId: data.user.id, email: data.user.email }));
}
