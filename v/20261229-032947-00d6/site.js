// Versão do app para sites comuns: lê os dados publicados e responde no lugar do computador.
(() => {
  const base = document.currentScript.dataset.base, id = x => document.getElementById(x);
  const ADIADOS = document.currentScript.dataset.scripts.split(' '), MINHAS = 'bolsas:candidaturas', MEU = 'bolsas:perfil';
  const ler = c => { try { return JSON.parse(localStorage.getItem(c)); } catch { return null; } };
  const guardar = (c, v) => localStorage.setItem(c, JSON.stringify(v));
  let dados = null;

  // Candidaturas: ficam só neste aparelho.
  const ordem = (a, b) => (a.prazo === null) - (b.prazo === null) || (a.dias < 0) - (b.dias < 0) || (a.prazo || '').localeCompare(b.prazo || '') || a.titulo.localeCompare(b.titulo);
  function candidaturasDaqui() {
    const hoje = Date.parse(new Date().toLocaleDateString('sv-SE'));
    const lista = Object.values(ler(MINHAS) || {}).map(c => {
      const b = dados.bolsas.bolsas.find(x => x.id === c.id), prazo = c.prazo_meu || (b ? b.prazo.data : c.prazo);
      return {...c, prazo, trecho_prazo: b ? b.prazo.trecho : c.trecho_prazo, dias: prazo ? Math.round((Date.parse(prazo) - hoje) / 864e5) : null};
    });
    return {candidaturas: lista.sort(ordem), estados: dados.estados};
  }
  function mudar(k, v) { const m = ler(MINHAS) || {}; if (v) m[k] = v; else delete m[k]; guardar(MINHAS, m); return candidaturasDaqui(); }
  function acompanhar(k) {
    if (candidaturasDaqui().candidaturas.some(c => String(c.id) === k)) return candidaturasDaqui();
    const b = dados.bolsas.bolsas.find(x => String(x.id) === k);
    if (!b) throw Error('Esta bolsa não está mais na lista.');
    return mudar(k, {id: b.id, titulo: b.titulo, pais: b.pais, url: b.url, estado: 'preparo', enviada_em: null, notas: '', documentos: [], prazo_meu: null, prazo: null, trecho_prazo: '', lido: false, mudou: false, tem_curriculo: false, tem_carta: false});
  }
  function salvar(k, n) {
    const c = candidaturasDaqui().candidaturas.find(x => String(x.id) === k);
    if (!c) throw Error('Esta bolsa não está mais nas suas candidaturas.');
    let livre = Math.max(0, ...c.documentos.map(d => d.id)) + 1;
    const documentos = n.documentos.map(d => ({...(c.documentos.find(x => x.id === d.id) || {id: livre++, nome: d.nome, tipo: 'outro', quando: '', trecho: '', meu: true}), feito: d.feito}));
    return mudar(k, {...c, documentos, estado: n.estado, prazo_meu: n.prazo, notas: n.notas.trim(), enviada_em: n.estado === 'preparo' ? null : c.enviada_em || new Date().toLocaleDateString('sv-SE')});
  }
  function responder(rota, corpo) {
    const [, , nome, , k] = rota.split('/');
    if (nome === 'perfis') { if (!corpo) return [{...dados.perfil, ...ler(MEU), id: 1}]; guardar(MEU, {...corpo, nome: 'Meu perfil'}); return {id: 1}; }
    if (nome === 'bolsas') return {...dados.bolsas, vigia: [], busca: {andamento: false}};
    if (nome === 'congressos') return dados.congressos;
    if (nome === 'compatibilidade') return {notas: {}, pendentes: 0, avisos: [], tem_curriculo: false};
    if (nome === 'candidaturas' || nome === 'documentos') return candidaturasDaqui();
    if (nome === 'acompanhar') return acompanhar(k);
    if (nome === 'candidatura') return salvar(k, corpo);
    if (nome === 'remover') return mudar(k, null);
    if (nome === 'agenda') return {ligada: false};
    throw Error('Isto só funciona no computador.');
  }
  const rede = window.fetch.bind(window);
  window.fetch = async (rota, o) => {
    if (rota === '/mapa.svg') return rede(base + 'mapa.svg');
    if (typeof rota !== 'string' || !rota.startsWith('/api/')) return rede(rota, o);
    try { return Response.json(responder(rota, o?.body && JSON.parse(o.body))); } catch (x) { return Response.json({erro: x.message}, {status: 400}); }
  };

  async function entrar() {
    for (const s of ADIADOS) await new Promise((bom, ruim) => { const t = document.createElement('script'); t.src = base + s; t.onload = bom; t.onerror = () => ruim(Error('O app não carregou inteiro. Recarregue a página.')); document.head.append(t); });
    const quando = new Date(dados.gerado * 1000), velho = Date.now() - quando > 8 * 864e5;
    id('site-quando').textContent = `Dados de ${quando.toLocaleString('pt-BR', {day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'})}.` + (velho ? ' Já faz mais de uma semana. Ligue o computador para atualizar.' : '');
    id('site-quando').className = velho ? 'alerta' : 'nota';
    document.dispatchEvent(new Event('DOMContentLoaded'));  // os arquivos do app esperam por este aviso para começar
  }
  let confirmado = false;  // o primeiro toque pergunta, o segundo apaga
  id('site-descartar').onclick = e => {
    if (confirmado) { localStorage.removeItem(MINHAS); localStorage.removeItem(MEU); return location.reload(); }
    const b = e.target, t = b.textContent; confirmado = true; b.textContent = 'Toque de novo para apagar'; setTimeout(() => { confirmado = false; b.textContent = t; }, 5000);
  };
  document.addEventListener('DOMContentLoaded', async e => {
    e.stopImmediatePropagation();
    try {
      const r = await rede(base + 'dados.json');
      if (!r.ok) throw Error('Os dados não chegaram. Confira a internet e recarregue a página.');
      dados = await r.json(); await entrar();
    } catch (x) { id('resumo').textContent = x instanceof TypeError ? 'Os dados não chegaram. Confira a internet e recarregue a página.' : x.message; id('bolsas').hidden = false; }
  }, {once: true});
})();
