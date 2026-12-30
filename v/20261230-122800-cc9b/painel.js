const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DESTINOS = {'América do Norte': 'norte', 'Europa': 'europa', 'Ásia': 'asia', 'Oceania': 'oceania', 'América do Sul': 'sul', 'Vários': 'varios'};
const PAGA = {sim: 'paga', nao: 'não paga', nao_informado: 'o edital não informa'};
const faltamDias = iso => Math.round((Date.parse(iso) - Date.parse(new Date().toLocaleDateString('sv-SE'))) / 864e5);

function icone(nome) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  s.setAttribute('class', 'icone'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-' + nome); s.append(u);
  return s;
}
// quadro com a data: o que vale, dia e mês, ano. Fica amarelo nas duas últimas semanas.
function quadroData(iso, antes, classe = '') {
  if (!iso) return el('span', {className: 'data vazia muda'}, el('b', {textContent: antes}));
  const [a, m, d] = iso.split('-');
  return el('span', {className: 'data ' + classe}, antes + ' ', el('b', {textContent: `${d} ${MESES[m - 1]}`}), ' ' + a);
}
function quadroPrazo(b) {
  if (b.situacao === 'encerrada') return b.prazo.data ? quadroData(b.prazo.data, 'encerrou', 'vazia') : quadroData(null, 'Encerrada');
  if (!b.prazo.data) return quadroData(null, {aberta: 'Aberta', prevista: 'Prevista'}[b.situacao] || 'Prazo não informado');
  const n = faltamDias(b.prazo.data);
  return quadroData(b.prazo.data, b.situacao === 'prevista' ? 'prevista até' : 'até', n >= 0 && n <= 14 ? 'perto' : '');
}
const quanto = n => n === 0 ? 'Termina hoje' : n === 1 ? 'Falta 1 dia' : `Faltam ${n} dias`;
function iconesPaga(b) {
  return el('span', {className: 'paga'}, ...Object.keys(CUSTOS).map(c => {
    const t = `${CUSTOS[c]}: ${PAGA[b[c].valor]}`;
    return el('span', {className: b[c].valor, title: t}, icone(c), el('span', {className: 'oculto', textContent: t + '. '}));
  }));
}
function desenharPainel() {
  const uteis = bolsas.filter(b => b.situacao !== 'encerrada' && !fechada(b)), sel = $('#filtros').elements.continente;
  $('#t-bolsas').textContent = bolsas.length ? `${uteis.length} bolsas para você conferir` : 'Bolsas de intercâmbio';
  $('#t-destinos').textContent = `Abertas, previstas ou sem prazo informado${brasileiro() ? ', sem as que não aceitam brasileiros' : ''}. Clique em um destino para ver só as de lá.`;
  $('#destinos').replaceChildren(...Object.entries(DESTINOS).map(([nome, classe]) => [nome, classe, uteis.filter(b => b.continente === nome).length]).filter(x => x[2]).map(([nome, classe, n]) => {
    const b = el('button', {type: 'button', className: classe, onclick: () => {
      sel.value = sel.value === nome ? '' : nome; desenhar(); $('#destinos .' + classe)?.focus();
    }}, el('strong', {textContent: n}), ' ' + (nome === 'Vários' ? 'Vários países' : nome));
    b.setAttribute('aria-pressed', sel.value === nome);
    return b;
  }));
  document.querySelectorAll('#mapa path').forEach(p => p.classList.toggle('ativo', !!p.dataset.c && (!sel.value || sel.value === p.dataset.c)));
  const cabe = b => b.situacao === 'aberta' && b.prazo.data && (!atual || b.nivel.valor === null || b.nivel.valor <= atual.escolaridade) && !['fora', 'falta'].includes(notaDe(b)?.faixa);
  const proximas = uteis.filter(cabe).sort((a, b) => a.prazo.data.localeCompare(b.prazo.data)).slice(0, 4);
  $('.proximos').hidden = !proximas.length;
  $('#proximos').replaceChildren(...proximas.map(b => el('li', {}, el('button', {type: 'button', onclick: () => irPara(b.id)}, quadroData(b.prazo.data, 'até'),
    el('span', {}, el('strong', {textContent: b.titulo}), el('span', {className: 'nota', textContent: `${quanto(faltamDias(b.prazo.data))}. ${b.pais || b.continente}`}))))));
}
fetch('/mapa.svg').then(r => r.text()).then(t => { $('#mapa').append(document.importNode(new DOMParser().parseFromString(t, 'image/svg+xml').documentElement, true)); desenharPainel(); }).catch(() => {});
