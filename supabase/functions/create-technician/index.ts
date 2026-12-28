import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Manages technician accounts (create / list / update / remove / restore). Owner or admin only.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const ADMINS = ['owner', 'admin', 'super_admin'];
const okPhone = (v: string) => /^01[0125]\d{8}$/.test(v);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'method' });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '');
  const { data: auth } = await db.auth.getUser(token);
  if (!auth?.user) return reply(401, { error: 'auth' });
  const { data: me } = await db.from('profiles').select('role').eq('id', auth.user.id).maybeSingle();
  if (!ADMINS.includes(String(me?.role).toLowerCase())) return reply(403, { error: 'denied' });

  const b = await req.json().catch(() => null);
  const action = String(b?.action ?? 'create');
  const email = String(b?.email ?? '').trim();
  const password = String(b?.password ?? '');
  const full_name = String(b?.full_name ?? '').trim();
  const phone = String(b?.phone ?? '').trim();
  const specialty = String(b?.specialty ?? '').trim() || null;

  if (action === 'list') {
    const { data: rows, error } = await db.from('technicians').select('id,profile_id');
    if (error) return reply(500, { error: 'list' });
    const emails: Record<string, string> = {};
    for (const t of rows) {
      const { data } = await db.auth.admin.getUserById(t.profile_id);
      emails[t.id] = data?.user?.email ?? '';
    }
    return reply(200, { emails });
  }

  if (action === 'create') {
    if (!email || password.length < 8 || !full_name || !okPhone(phone)) return reply(400, { error: 'input' });
    const { data, error } = await db.auth.admin.createUser({
      email, password, email_confirm: true, user_metadata: { full_name, phone },
    });
    if (error) return reply(400, { error: error.code === 'email_exists' ? 'exists' : 'create' });
    const { error: techError } = await db.from('technicians').insert({ profile_id: data.user.id, specialty });
    if (techError) {
      await db.auth.admin.deleteUser(data.user.id); // undo the half-created account
      return reply(500, { error: 'create' });
    }
    return reply(200, { ok: true });
  }

  // The remaining actions act on an existing technician, never on an admin account.
  const { data: tech } = await db.from('technicians').select('id,profile_id').eq('id', String(b?.id ?? '')).maybeSingle();
  if (!tech) return reply(404, { error: 'missing' });
  const { data: target } = await db.from('profiles').select('role').eq('id', tech.profile_id).maybeSingle();
  if (ADMINS.includes(String(target?.role).toLowerCase())) return reply(403, { error: 'denied' });

  if (action === 'update') {
    if (!full_name || !okPhone(phone) || (password && password.length < 8)) return reply(400, { error: 'input' });
    const change: Record<string, unknown> = {};
    if (email) { change.email = email; change.email_confirm = true; }
    if (password) change.password = password;
    if (Object.keys(change).length) {
      const { error } = await db.auth.admin.updateUserById(tech.profile_id, change);
      if (error) return reply(400, { error: error.code === 'email_exists' ? 'exists' : 'update' });
    }
    const a = await db.from('profiles').update({ full_name, phone }).eq('id', tech.profile_id);
    const c = await db.from('technicians').update({ specialty }).eq('id', tech.id);
    return a.error || c.error ? reply(500, { error: 'update' }) : reply(200, { ok: true });
  }

  if (action === 'remove') {
    // Open jobs go back to the waiting list; finished ones keep their history.
    const open = await db.from('service_requests').update({ technician_id: null, status: 'pending' })
      .eq('technician_id', tech.id).not('status', 'in', '(completed,cancelled)');
    const stop = await db.from('technicians').update({ is_available: false }).eq('id', tech.id);
    const ban = await db.auth.admin.updateUserById(tech.profile_id, { ban_duration: '876000h' });
    return open.error || stop.error || ban.error ? reply(500, { error: 'remove' }) : reply(200, { ok: true });
  }

  if (action === 'restore') {
    const ban = await db.auth.admin.updateUserById(tech.profile_id, { ban_duration: 'none' });
    const start = await db.from('technicians').update({ is_available: true }).eq('id', tech.id);
    return ban.error || start.error ? reply(500, { error: 'restore' }) : reply(200, { ok: true });
  }
  return reply(400, { error: 'action' });
});
