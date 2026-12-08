// Edge Function: el admin crea un usuario del personal (correo + clave temporal) y su fila en `personal`.
// Necesita la service role key, por eso no puede correr en el navegador.
import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const auth = req.headers.get('Authorization') ?? '';
  const url = Deno.env.get('SUPABASE_URL')!;
  const quien = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const { data: yo } = await quien.from('personal').select('rol').eq('user_id', (await quien.auth.getUser()).data.user?.id ?? '').single();
  if (yo?.rol !== 'admin') return new Response('Solo el admin puede crear personal', { status: 403 });

  const { nombre, rol, correo, clave } = await req.json();
  if (!nombre || !['mesonero', 'caja', 'admin'].includes(rol) || !correo || !clave) return new Response('Datos incompletos', { status: 400 });
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data, error } = await admin.auth.admin.createUser({ email: correo, password: clave, email_confirm: true });
  if (error) return new Response(error.message, { status: 400 });
  const { error: e2 } = await admin.from('personal').insert({ user_id: data.user.id, nombre, rol });
  if (e2) return new Response(e2.message, { status: 400 });
  return Response.json({ user_id: data.user.id });
});
