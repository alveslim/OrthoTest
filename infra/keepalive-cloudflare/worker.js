// Worker "orthotest-keepalive" (Cloudflare, cron "7 */6 * * *"): segundo agendador, independente do GitHub,
// que chama public.ping() (grava no banco) 3x a cada 6 horas para o Supabase gratuito não pausar.
// Usa só valores PÚBLICOS (URL e chave publishable, as mesmas do app).
const URL = "https://ddlkfevmmpuofyrghfni.supabase.co/rest/v1/rpc/ping";
const KEY = "sb_publishable_mxVJHnSSTX9iK2WvdnEG0Q_6FAOfxqE";
async function ping() {
  const r = await fetch(URL, { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" }, body: "{}" });
  return r.status;
}
async function rodar() {
  const out = [];
  for (let i = 0; i < 3; i++) { try { out.push(await ping()); } catch (e) { out.push("erro"); } }
  console.log("ping supabase:", out.join(","));
  return out;
}
export default {
  async scheduled(event, env, ctx) { ctx.waitUntil(rodar()); },
  async fetch() { const o = await rodar(); return new Response(JSON.stringify(o), { headers: { "content-type": "application/json" } }); }
};
