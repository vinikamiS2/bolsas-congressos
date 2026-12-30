// Gerado por publica.py. Cada versão fica em um lugar só dela: ou entra inteira, ou não entra.
const VERSAO = '20261230-122800-cc9b', ARQUIVOS = ["app.webmanifest", "icone-180.png", "icone-192.png", "icone-512.png", "v/20261230-122800-cc9b/app.js", "v/20261230-122800-cc9b/atualizacao.js", "v/20261230-122800-cc9b/bolsas.js", "v/20261230-122800-cc9b/candidaturas.js", "v/20261230-122800-cc9b/compatibilidade.js", "v/20261230-122800-cc9b/congressos.js", "v/20261230-122800-cc9b/dados.json", "v/20261230-122800-cc9b/estilo.css", "v/20261230-122800-cc9b/instalar.js", "v/20261230-122800-cc9b/mapa.svg", "v/20261230-122800-cc9b/painel.js", "v/20261230-122800-cc9b/site.css", "v/20261230-122800-cc9b/site.js"], PREFIXO = 'bolsas-' + new URL(registration.scope).pathname + '-', NOME = PREFIXO + VERSAO;
addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NOME);
  try {
    const pagina = await fetch('./', {cache: 'reload'});
    if (!pagina.ok || !(await pagina.clone().text()).includes(VERSAO)) throw Error('a página ainda é a antiga');
    await c.put('./', pagina);
    await c.addAll(ARQUIVOS.map(a => new Request(a, {cache: 'reload'})));
  } catch (x) { await caches.delete(NOME); throw x; }
})()));
addEventListener('activate', e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith(PREFIXO) && n !== NOME) await caches.delete(n);
  await clients.claim();
})()));
addEventListener('message', e => { if (e.data === 'trocar') skipWaiting(); });
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(registration.scope)) return;
  e.respondWith((async () => (await (await caches.open(NOME)).match(e.request.mode === 'navigate' ? './' : e.request, {ignoreSearch: true})) || fetch(e.request))());
});
