let candidaturas = [], estadosCand = {}, lendoDocs = new Set(), abertas = new Set();
const candidaturaDe = id => candidaturas.find(c => c.id === id);
const bolsaDe = c => bolsas.find(b => b.id === c.id) || c;
const erroCand = t => $('#aviso-cand').textContent = t;

function receberCandidaturas(d) { candidaturas = d.candidaturas; estadosCand = d.estados; desenharCandidaturas(); }
async function carregarCandidaturas() {
  const de = atual?.id;
  candidaturas = []; abertas.clear();
  if (de) try { const d = await pedir('/api/candidaturas/' + de); if (de !== atual?.id) return; receberCandidaturas(d); } catch (x) { erroCand(x.message); }
  else desenharCandidaturas();
  desenhar();
}
async function acompanharBolsa(b) {
  if (!atual) { abrirAba('conta-perfil'); return; }
  const nova = !candidaturaDe(b.id);
  try { if (nova) { receberCandidaturas(await pedir(`/api/acompanhar/${atual.id}/${b.id}`, {})); desenhar(); } } catch (x) { $('#andamento').textContent = x.message; scrollTo(0, 0); return; }
  abertas.add(b.id); abrirAba('candidaturas'); erroCand(''); desenharCandidaturas();
  const d = $(`#cand-${b.id}`); d.scrollIntoView(); d.querySelector('summary').focus();
  if (nova && !SITE) lerDocumentos(b.id);
}
async function lerDocumentos(id) {
  const de = atual.id;
  lendoDocs.add(id); desenharCandidaturas(); erroCand('');
  try { const d = await pedir(`/api/documentos/${de}/${id}`, {}); if (de === atual?.id) receberCandidaturas(d); } catch (x) { erroCand(x.message); }
  lendoDocs.delete(id); desenharCandidaturas();
}
let fila = Promise.resolve();
function salvarCandidatura(c) {  // uma de cada vez, para uma mudança não atropelar a outra
  const corpo = {estado: c.estado, prazo: c.prazo_meu, notas: c.notas, documentos: c.documentos.map(x => ({id: x.id ?? null, nome: x.nome, feito: x.feito}))}, de = atual.id;
  return fila = fila.then(async () => {
    try { const d = await pedir(`/api/candidatura/${de}/${c.id}`, corpo); if (de === atual?.id) { receberCandidaturas(d); desenhar(); erroCand(''); } } catch (x) { erroCand(x.message); }
  });
}
function cartaoCandidatura(c) {
  const prontos = c.documentos.filter(d => d.feito).length, lendo = lendoDocs.has(c.id);
  const salvar = mudar => { mudar(); salvarCandidatura(c); };
  const doc = d => {
    const b = bolsaDe(c);
    return el('li', {}, el('label', {className: 'marca'}, el('input', {type: 'checkbox', id: `doc-${c.id}-${d.id}`, checked: d.feito, onchange: e => salvar(() => d.feito = e.target.checked)}), el('span', {}, d.nome, d.quando ? el('span', {className: 'nota', textContent: ` (${d.quando})`}) : null)),
      d.trecho ? el('div', {className: 'trecho', textContent: `“${d.trecho}”`}) : d.meu ? null : el('div', {className: 'trecho', textContent: 'Não achei o trecho exato deste item. Confira no edital.'}),
      el('div', {className: 'acoes'}, d.tipo === 'curriculo' && !SITE ? el('button', {type: 'button', className: 'leve menor', textContent: c.tem_curriculo ? 'Abrir currículo adaptado' : 'Adaptar meu currículo', onclick: () => abrirAdaptacao(b)}) : null,
        d.tipo === 'carta' && !SITE ? el('button', {type: 'button', className: 'leve menor', textContent: c.tem_carta ? 'Abrir carta' : 'Escrever carta', onclick: () => abrirCarta(b)}) : null,
        d.meu ? el('button', {type: 'button', className: 'leve menor', textContent: 'Remover', ariaLabel: 'Remover ' + d.nome, onclick: () => salvar(() => c.documentos = c.documentos.filter(x => x !== d))}) : null));
  };
  const novo = el('input', {maxLength: 200, required: true, id: `novo-${c.id}`});
  const tem = t => c.documentos.some(d => d.tipo === t);
  const corpo = el('div', {className: 'corpo'},
    el('div', {className: 'par situacao-cand'},
      el('label', {}, 'Situação', el('select', {id: `estado-${c.id}`, onchange: e => salvar(() => c.estado = e.target.value)}, ...Object.entries(estadosCand).map(([v, t]) => new Option(t, v, false, v === c.estado)))),
      el('label', {}, 'Meu prazo', el('input', {type: 'date', id: `prazo-${c.id}`, value: c.prazo_meu || '', onchange: e => salvar(() => c.prazo_meu = e.target.value || null)}), el('span', {className: 'nota', textContent: c.prazo_meu ? 'Este prazo vale no lugar do prazo do edital.' : 'Opcional. Use se o seu prazo for outro ou se o edital não informar.'}))),
    c.enviada_em ? el('p', {className: 'nota', textContent: `Você marcou como enviada em ${dataBR(c.enviada_em)}.`}) : null,
    !c.prazo_meu && c.trecho_prazo ? el('p', {className: 'trecho', textContent: `Prazo no edital: “${c.trecho_prazo}”`}) : null,
    el('h4', {textContent: 'Documentos'}),
    c.documentos.some(d => !d.meu) ? el('p', {className: 'nota', textContent: 'Lista lida do edital pelo app. Ela pode ter falhas, então confira na página oficial antes de enviar.'}) : null,
    c.mudou && !lendo ? el('p', {className: 'alerta', textContent: 'O texto do edital mudou depois desta leitura.'}) : null,
    lendo ? el('p', {role: 'status', textContent: 'Lendo os documentos exigidos no edital. Leva até um minuto.'}) : null,
    c.documentos.length ? el('ul', {className: 'docs'}, ...c.documentos.map(doc)) : lendo ? null : el('p', {textContent: c.lido ? 'Não encontrei uma lista de documentos na página lida. Confira a página oficial e adicione abaixo.' : 'Os documentos deste edital ainda não foram lidos.' + (SITE ? ' Confira na página oficial e adicione abaixo.' : '')}),
    !SITE && !lendo && (!c.lido || c.mudou) ? el('button', {type: 'button', className: 'leve menor', textContent: 'Ler documentos do edital', onclick: () => lerDocumentos(c.id)}) : null,
    el('form', {className: 'novo-doc', onsubmit: e => { e.preventDefault(); const nome = novo.value.trim(); novo.value = ''; if (nome) salvar(() => c.documentos.push({nome, feito: false, meu: true, tipo: 'outro'})); }}, el('label', {}, 'Adicionar documento', novo), el('button', {type: 'submit', className: 'leve', textContent: 'Adicionar'})),
    el('label', {className: 'notas-cand'}, 'Anotações', el('textarea', {rows: 3, maxLength: 3000, value: c.notas, id: `notas-${c.id}`, onchange: e => salvar(() => c.notas = e.target.value)})),
    el('div', {className: 'acoes'}, SITE || tem('curriculo') ? null : el('button', {type: 'button', className: 'leve', textContent: c.tem_curriculo ? 'Abrir currículo adaptado' : 'Adaptar meu currículo', onclick: () => abrirAdaptacao(bolsaDe(c))}),
      SITE || tem('carta') ? null : el('button', {type: 'button', className: 'leve', textContent: c.tem_carta ? 'Abrir carta' : 'Escrever carta', onclick: () => abrirCarta(bolsaDe(c))}),
      /^https?:/i.test(c.url) ? el('a', {className: 'botao leve', href: c.url, target: '_blank', rel: 'noopener noreferrer', textContent: 'Abrir página oficial'}) : null,
      el('button', {type: 'button', className: 'leve', textContent: 'Tirar do painel', onclick: async () => {
        if (!confirm(`Tirar ${c.titulo} do painel? As marcações e anotações dela serão apagadas${SITE ? ' neste celular' : ''}.${SITE ? '' : ' O currículo e a carta continuam salvos.'}`)) return;
        try { receberCandidaturas(await pedir(`/api/remover/${atual.id}/${c.id}`, {})); desenhar(); $('#t-cand').focus(); } catch (x) { erroCand(x.message); }
      }})));
  const urgente = c.estado === 'preparo' && c.dias !== null && c.dias >= 0 && c.dias <= 14;
  return el('details', {className: 'bolsa', id: 'cand-' + c.id, open: abertas.has(c.id), ontoggle: e => abertas[e.target.open ? 'add' : 'delete'](c.id)}, el('summary', {}, quadroData(c.prazo, c.prazo ? 'até' : 'Prazo não informado', c.dias < 0 ? 'vazia' : urgente ? 'perto' : ''),
    el('span', {}, el('strong', {textContent: c.titulo}), el('span', {className: 'nota', textContent: c.pais})),
    el('span', {className: 'prontos'}, c.documentos.length ? `${prontos} de ${c.documentos.length} documentos` : lendo ? 'Lendo documentos' : 'Sem lista ainda', c.documentos.length ? el('progress', {max: c.documentos.length, value: prontos, ariaHidden: 'true'}) : null),
    el('span', {className: 'selo ' + c.estado + (urgente ? ' alerta' : ''), textContent: c.estado !== 'preparo' ? estadosCand[c.estado] : !c.prazo ? 'Em preparo' : c.dias < 0 ? 'Prazo encerrado' : quanto(c.dias)})), corpo);
}
function desenharCandidaturas() {
  const foco = document.activeElement?.id, digitando = [...document.querySelectorAll('#lista-cand [id^=novo-], #lista-cand [id^=notas-]')].filter(n => n === document.activeElement).map(n => [n.id, n.value]), grupos = [['Em preparo', ['preparo']], ['Enviadas, esperando resultado', ['enviada', 'espera']], ['Com resultado', ['aprovada', 'recusada']]];
  $('#resumo-cand').textContent = candidaturas.length ? 'Acompanhe o que falta para cada inscrição. O app não envia nada para a instituição.' : 'Nenhuma candidatura ainda. Na aba Bolsas, abra uma bolsa e use “Acompanhar candidatura”.';
  $('#lista-cand').replaceChildren(...grupos.map(([n, e]) => [n, candidaturas.filter(c => e.includes(c.estado))]).filter(g => g[1].length).flatMap(([n, l]) => [el('h3', {}, n, el('span', {className: 'conta', textContent: l.length})), ...l.map(cartaoCandidatura)]));
  if (!candidaturas.length) $('#lista-cand').append(el('div', {className: 'vazio'}, icone('pasta'), el('p', {textContent: 'As bolsas que você acompanhar aparecem aqui, com prazo e documentos.'}), el('button', {type: 'button', textContent: 'Escolher uma bolsa', onclick: () => abrirAba('bolsas')})));
  digitando.forEach(([id, v]) => { const n = document.getElementById(id); if (n) n.value = v; });
  if (foco && !$('#candidaturas').hidden) document.getElementById(foco)?.focus();
}
document.addEventListener('perfil', carregarCandidaturas);
