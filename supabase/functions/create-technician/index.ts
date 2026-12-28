import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'method' });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  // Only the owner/admin may create technician accounts.
  const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '');
  const { data: auth } = await db.auth.getUser(token);
  if (!auth?.user) return reply(401, { error: 'auth' });
  const { data: me } = await db.from('profiles').select('role').eq('id', auth.user.id).maybeSingle();
  if (!['owner', 'admin', 'super_admin'].includes(String(me?.role).toLowerCase())) return reply(403, { error: 'denied' });

  const b = await req.json().catch(() => null);
  const email = String(b?.email ?? '').trim();
  const password = String(b?.password ?? '');
  const full_name = String(b?.full_name ?? '').trim();
  const phone = String(b?.phone ?? '').trim();
  const specialty = String(b?.specialty ?? '').trim() || null;
  if (!email || password.length < 8 || !full_name || !/^01[0125]\d{8}$/.test(phone)) return reply(400, { error: 'input' });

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
});
