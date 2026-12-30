let compat = null;
const FAIXAS = {alta: 'Combina com você', media: 'Combina em parte', falta: 'Não atende a tudo', pouco: 'Edital informa pouco', fora: 'Fora do seu perfil'};
const contas = n => [`atende ${n.atende}`, n.nao_atende ? `não atende ${n.nao_atende}` : '', n.confirmar ? `${n.confirmar} a confirmar` : ''].filter(Boolean).join(', ');
const notaDe = b => compat?.notas[b.id];
const combina = b => ['alta', 'media'].includes(notaDe(b)?.faixa);
const pesoNota = b => { const n = notaDe(b), f = ['alta', 'media', 'pouco', null, 'falta', 'fora'].indexOf(n?.faixa ?? null); return f * 10 + (n?.nao_atende || 0) - (n ? n.atende / (n.atende + n.confirmar + n.nao_atende) : 0); };

function seloNota(b) {
  const n = notaDe(b);
  if (!n?.faixa || b.situacao === 'encerrada') return null;
  return el('span', {className: 'nota combina ' + n.faixa, textContent: FAIXAS[n.faixa] + (n.faixa === 'fora' ? '' : `: ${contas(n)}`)});
}
function blocoNota(b) {
  const n = notaDe(b);
  if (!n || b.situacao === 'encerrada') return [];
  const grupo = (titulo, valor) => {
    const l = n.itens.filter(i => i.valor === valor);
    return l.length ? [el('h5', {textContent: `${titulo} (${l.length})`}), el('ul', {}, ...l.map(i => el('li', {}, i.texto, i.motivo ? el('div', {className: 'trecho', textContent: i.motivo}) : null,
      i.provas.some(p => p !== 'Perfil') ? el('div', {className: 'trecho', textContent: 'No seu currículo: ' + i.provas.filter(p => p !== 'Perfil').join('; ')}) : null)))] : [];
  };
  return [el('h4', {textContent: 'Seu perfil e este edital'}),
    n.antiga ? el('p', {className: 'alerta', textContent: 'O seu currículo ou o edital mudou depois desta comparação.'}) : null,
    n.faixa === null ? el('p', {className: 'nota', textContent: 'As outras exigências ainda não foram comparadas com o seu currículo.'}) : null,
    ...grupo('Você não atende', 'nao_atende'), ...grupo('Seu perfil não mostra, confira', 'falta_informar'), ...grupo('Você atende', 'atende'), ...grupo('A fazer na inscrição', 'na_inscricao'), ...grupo('Não se aplica a você', 'nao_se_aplica')].filter(Boolean);
}
function painelNota() {
  const p = $('#painel-nota');
  p.hidden = !compat || !bolsas.length;
  if (p.hidden) return;
  const n = compat.pendentes;
  $('#texto-nota').textContent = !compat.tem_curriculo ? 'Preencha a aba Currículo para o app comparar o seu perfil com cada edital.'
    : n ? `${n} ${n === 1 ? 'bolsa ainda não foi comparada' : 'bolsas ainda não foram comparadas'} com o seu currículo atual. O Claude lê o seu currículo, sem o seu nome, para fazer isso.` : 'Todas as bolsas abertas ou previstas foram comparadas com o seu currículo.';
  $('#comparar').hidden = !n;
}
function painelAvisos() {
  const l = compat?.avisos || [];
  $('#avisos').hidden = !l.length;
  $('#lista-avisos').replaceChildren(...l.map(a => el('li', {}, el('button', {type: 'button', className: 'ligacao', textContent: a.titulo, onclick: () => irPara(a.edital_id)}),
    a.tipo === 'prazo' ? ` Prazo termina em ${dataBR(a.prazo)}.` : a.situacao === 'prevista' ? ' Nova inscrição prevista.' : a.situacao !== 'aberta' ? ' Bolsa nova na lista. Confira no edital se a inscrição está aberta.' : ' Inscrição aberta' + (a.prazo ? ` até ${dataBR(a.prazo)}.` : '.'))));
}
function irPara(id) {
  $('#filtros').reset(); if (bolsas.find(b => b.id === id)?.situacao === 'encerrada') $('#filtros').elements.situacao.value = ''; desenhar();
  const d = $(`#bolsa-${id}`);
  if (d) { d.open = true; d.scrollIntoView(); d.querySelector('summary').focus(); }
}
async function carregarNotas() {
  const de = atual?.id;
  compat = null;
  if (de) try { const d = await pedir('/api/compatibilidade/' + de); if (de !== atual?.id) return; compat = d; } catch (x) { $('#andamento').textContent = x.message; }
  painelNota(); painelAvisos(); desenhar();
}
$('#comparar').onclick = async () => {
  try { await pedir('/api/compatibilidade/' + atual.id, {}); acompanhar(await pedir('/api/busca')); } catch (x) { $('#andamento').textContent = x.message; }
};
$('#vistos').onclick = async () => {
  try { await pedir('/api/vistos/' + atual.id, {}); await carregarNotas(); $('#t-bolsas').focus(); } catch (x) { $('#andamento').textContent = x.message; }
};
function mostrarAgenda(a) {
  $('#texto-agenda').textContent = a.ligada ? `Ligada. Toda quarta às 12h, mesmo com o app fechado, o Windows procura novidades em bolsas, editais e congressos, confere de novo o que já está na lista e avisa o que mudou. Próxima: ${new Date(a.proxima * 1000).toLocaleString('pt-BR', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'})}. Se o computador estiver desligado, roda quando você ligar.`
    : 'Desligada. Bolsas, editais e congressos só são atualizados quando você usa os botões de busca.';
  const b = $('#mudar-agenda');
  b.textContent = a.ligada ? 'Desligar busca automática' : 'Ligar busca automática'; b.hidden = REMOTO;
  b.onclick = async () => {
    b.disabled = true;
    try { mostrarAgenda(await pedir('/api/agenda', {ligar: !a.ligada})); } catch (x) { $('#texto-agenda').textContent = x.message; }
    b.disabled = false;
  };
}
pedir('/api/agenda').then(mostrarAgenda).catch(x => $('#texto-agenda').textContent = x.message);
document.addEventListener('perfil', carregarNotas);
