const NIVEIS = ['Nenhum diploma', 'Ensino médio completo', 'Graduação em andamento', 'Graduação completa', 'Mestrado em andamento ou completo', 'Doutorado em andamento', 'Doutorado completo'];
const SELOS = {acima: 'Acima da média', ideal: 'Ideal', avaliar: 'Para avaliar', nao_informado: 'Não informado'};
const CUSTOS = {viagem: 'Viagem', alimentacao: 'Alimentação', hospedagem: 'Hospedagem'};
const RESPOSTA = {sim: 'Paga', nao: 'Não paga', nao_informado: 'O edital não informa'};
let bolsas = [];

function el(tag, props = {}, ...filhos) { const e = Object.assign(document.createElement(tag), props); e.append(...filhos.filter(f => f != null)); return e; }
const dataBR = iso => iso.split('-').reverse().join('/');
const diaBR = s => new Date(s * 1000).toLocaleDateString('pt-BR');
const brasileiro = () => /^\s*brasil/i.test(atual?.nacionalidade || '');
const fechada = b => brasileiro() && b.brasileiros.valor === 'nao';

function prova(titulo, resposta, trecho) {
  return [el('dt', {textContent: titulo}), el('dd', {}, resposta, trecho ? el('div', {className: 'trecho', textContent: `“${trecho}”`}) : null)];
}
function cartao(b) {
  const faltam = Object.keys(CUSTOS).filter(c => b[c].valor !== 'sim').map(c => CUSTOS[c].toLowerCase());
  const outros = [['Áreas', b.areas], ['Idiomas exigidos', b.idiomas], ['Taxa de inscrição', b.taxa === null ? '' : b.taxa ? 'Sim' : 'Não']].filter(x => x[1]);
  const corpo = el('div', {className: 'corpo'}, ...blocoNota(b),
    el('h4', {textContent: 'O que a bolsa paga'}),
    b.selo === 'avaliar' ? el('p', {textContent: `Sem confirmação de ${faltam.join(', ').replace(/, ([^,]*)$/, ' e $1')}.`}) : null,
    el('dl', {}, ...Object.keys(CUSTOS).flatMap(c => prova(CUSTOS[c], RESPOSTA[b[c].valor], b[c].trecho)), ...b.extras.flatMap(e => prova(e.nome, 'Benefício extra', e.trecho))),
    el('h4', {textContent: 'Quem pode se inscrever'}),
    el('dl', {}, ...prova('Formação mínima', b.nivel.valor === null ? 'O edital não informa' : NIVEIS[b.nivel.valor] + (b.nivel.deduzido ? ' (pelo curso oferecido, o edital não detalha)' : ''), b.nivel.trecho),
      ...prova('Aceita brasileiros', {sim: 'Sim', nao: 'Não', nao_informado: 'O edital não informa'}[b.brasileiros.valor], b.brasileiros.trecho),
      ...(b.prazo.data ? prova('Prazo', dataBR(b.prazo.data), b.prazo.trecho) : []), ...outros.flatMap(o => prova(...o))),
    b.exigencias.length ? el('h4', {textContent: 'Outras exigências'}) : null,
    b.exigencias.length ? el('ul', {}, ...b.exigencias.map(x => el('li', {textContent: x}))) : null,
    el('div', {className: 'acoes'}, el('button', {type: 'button', textContent: candidaturaDe(b.id) ? 'Ver candidatura' : 'Acompanhar candidatura', onclick: () => acompanharBolsa(b)}),
      SITE ? null : el('button', {type: 'button', className: 'leve', textContent: 'Adaptar meu currículo', onclick: () => abrirAdaptacao(b)}), SITE ? null : el('button', {type: 'button', className: 'leve', textContent: 'Escrever carta', onclick: () => abrirCarta(b)}),
      /^https?:/i.test(b.url) ? el('a', {className: 'botao leve', href: b.url, target: '_blank', rel: 'noopener noreferrer', textContent: 'Abrir página oficial'}) : null),
    avisoVelho(b, 'bolsa'), el('p', {className: 'nota', textContent: `${b.fonte}. Conferida em ${diaBR(b.conferido_em)}.`}));
  return el('details', {className: 'bolsa', id: 'bolsa-' + b.id}, el('summary', {}, quadroPrazo(b),
    el('span', {}, el('strong', {textContent: b.titulo}), el('span', {className: 'nota', textContent: (b.pais || b.continente) + (candidaturaDe(b.id) ? '. Nas suas candidaturas: ' + estadosCand[candidaturaDe(b.id).estado].toLowerCase() : '')}), seloNota(b)),
    iconesPaga(b), el('span', {className: 'selo ' + b.selo, textContent: SELOS[b.selo]})), corpo);
}
function desenhar() {
  desenharPainel();
  const f = $('#filtros').elements, minha = f.minha.checked && atual;
  const passa = b => (!f.situacao.value || (f.situacao.value === 'encerrada') === (b.situacao === 'encerrada'))
    && (!f.continente.value || b.continente === f.continente.value)
    && (!f.selo.value || b.selo === f.selo.value || (f.selo.value === 'ideal' && b.selo === 'acima'))
    && (!minha || (b.nivel.valor !== null && b.nivel.valor <= atual.escolaridade))
    && (!f.combina.checked || combina(b));
  const visiveis = bolsas.filter(passa), grupos = [];
  if (f.ordem.value) grupos.push(['Da mais para a menos compatível', visiveis.filter(b => !fechada(b)).sort((a, b) => pesoNota(a) - pesoNota(b))]);
  else {
    NIVEIS.forEach((n, i) => grupos.push([n, visiveis.filter(b => b.nivel.valor === i && !fechada(b))]));
    grupos.push(['Formação mínima não informada', visiveis.filter(b => b.nivel.valor === null && !fechada(b))]);
  }
  grupos.push(['Fechadas à sua nacionalidade', visiveis.filter(fechada)]);
  $('#lista').replaceChildren(...grupos.filter(g => g[1].length).flatMap(([n, l]) => [el('h3', {}, n, el('span', {className: 'conta', textContent: l.length})), ...l.map(cartao)]));
  if (!visiveis.length) $('#lista').append(el('p', {textContent: bolsas.length ? 'Nenhuma bolsa com estes filtros. Tente ampliar a situação ou o destino.' : 'Nenhuma bolsa ainda. Use “Buscar agora” para ler as fontes.'}));
  $('#resumo').textContent = `${visiveis.length} de ${bolsas.length} bolsas, ${f.ordem.value ? 'da mais para a menos compatível' : 'da menor para a maior exigência de formação'}.`;
}
function tabelaFontes(fontes, titulo, corpo) {
  const falhas = fontes.filter(f => f.erro).length;
  titulo.textContent = `Fontes consultadas (${fontes.length}${falhas ? `, ${falhas} com falha` : ''})`;
  corpo.replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, ...['Fonte', 'Destino', 'Resultado', 'Leitura'].map(t => el('th', {scope: 'col', textContent: t})))),
    el('tbody', {}, ...fontes.map(f => el('tr', {}, el('td', {textContent: f.nome}), el('td', {textContent: f.continente}),
      el('td', {className: f.erro && f.tipo !== 'vigia' ? 'falha' : '', textContent: [f.achados ? `${f.achados} página(s) lida(s).` : '', f.erro || ''].filter(Boolean).join(' ')}), el('td', {textContent: diaBR(f.quando)}))))));
}
async function carregarBolsas() {
  const d = await pedir('/api/bolsas');
  bolsas = d.bolsas; ultimaBusca.bolsa = d.atualizacao.ultima; await carregarNotas(); mostrarAtualizacao('bolsa', d.atualizacao, bolsas, irPara); tabelaFontes(d.fontes, $('#t-fontes'), $('#fontes'));
  tabelaFontes(d.vigia, $('#t-vigia'), $('#vigia'));
  const achadas = d.vigia.filter(f => f.achados).length;
  $('#t-vigia').textContent = `Instituições em observação (${d.vigia.length}${achadas ? `, ${achadas} com programa encontrado` : ''})`;
  return d.busca;
}
const botoesBusca = () => [$('#buscar'), $('#buscar-eventos'), $('#comparar')];
async function acompanhar(e) {
  const aviso = $(e.tipo === 'evento' ? '#andamento-eventos' : '#andamento');
  try {
    while (e.andamento) {
      botoesBusca().forEach(b => b.disabled = true);
      aviso.textContent = `${e.etapa}${e.total ? `: ${e.feitas} de ${e.total}` : ''}. Leva alguns minutos, e você pode continuar usando o app.`;
      await new Promise(r => setTimeout(r, 2000));
      e = await pedir('/api/busca');
      if (!e.andamento) { await Promise.all([e.tipo !== 'bolsa' && e.tipo !== 'compatibilidade' && carregarEventos(), e.tipo !== 'evento' && carregarBolsas()]); aviso.textContent = e.aviso || (e.tipo === 'compatibilidade' ? 'Comparação concluída.' : 'Busca concluída.'); }
    }
  } catch (x) { aviso.textContent = x.message; }
  botoesBusca().forEach(b => b.disabled = false);
}
async function buscar(tipo) {
  try { await pedir('/api/buscar', {tipo}); acompanhar(await pedir('/api/busca')); } catch (x) { $(tipo === 'evento' ? '#andamento-eventos' : '#andamento').textContent = x.message; }
}
$('#buscar').onclick = () => buscar('bolsa');
$('#filtros').onchange = desenhar;
$('#filtros').onsubmit = e => e.preventDefault();
$('#link').onsubmit = async e => {
  e.preventDefault();
  const b = e.target.querySelector('button'), a = $('#aviso-link');
  b.disabled = true; a.textContent = 'Lendo o edital. Leva até um minuto.';
  try { await pedir('/api/edital', {url: e.target.elements.url.value}); await carregarBolsas(); a.textContent = 'Edital adicionado à lista.'; e.target.reset(); }
  catch (x) { a.textContent = x.message; }
  b.disabled = false;
};
document.addEventListener('DOMContentLoaded', () => carregarBolsas().then(acompanhar).catch(x => $('#resumo').textContent = x.message));
