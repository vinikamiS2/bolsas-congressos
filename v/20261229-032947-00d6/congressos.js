let eventos = [];
const FORMATO = {online: 'Online', hibrido: 'Online e presencial', presencial: 'Presencial', nao_informado: 'Formato não informado'};
const SIMNAO = {sim: 'Sim', nao: 'Não', nao_informado: 'A página não informa'};
const base = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const seguro = u => /^https?:/i.test(u);
const linkExterno = (u, texto, classe) => el('a', {className: classe, href: u, target: '_blank', rel: 'noopener noreferrer', textContent: texto});

function dias(e) {
  const i = e.inicio.data, f = e.fim.data;
  return i && f && i !== f ? `${dataBR(i)} a ${dataBR(f)}` : dataBR(i || f);
}
function cartaoEvento(e) {
  const selos = [FORMATO[e.formato.valor], e.gratuito.valor === 'sim' ? 'Gratuito' : '', e.aceita_trabalhos ? 'Recebe trabalhos' : ''].filter(Boolean);
  const edital = e.link_submissao || e.link_evento || e.url, prazo = e.prazo_submissao;
  return el('details', {className: 'bolsa evento', id: 'evento-' + e.id}, el('summary', {}, quadroData(e.inicio.data || e.fim.data, e.fim.data && e.inicio.data && e.fim.data !== e.inicio.data ? 'começa' : 'dia'),
    el('span', {}, el('strong', {textContent: e.titulo}), el('span', {className: 'nota', textContent: [dias(e), e.tema, e.local].filter(Boolean).join('. ')})),
    el('span', {className: 'selos'}, ...selos.map(t => el('span', {className: 'selo', textContent: t})))),
    el('div', {className: 'corpo'}, el('dl', {}, ...prova('Datas', dias(e) + (e.inicio.ano_deduzido || e.fim.ano_deduzido ? ' (a página não mostra o ano; confirme)' : ''), e.inicio.trecho), ...prova('Formato', FORMATO[e.formato.valor], e.formato.trecho),
      ...prova('Gratuito', SIMNAO[e.gratuito.valor], e.gratuito.trecho), ...prova('Inscrição pela internet', SIMNAO[e.inscricao_online.valor], e.inscricao_online.trecho),
      ...prova('Recebe trabalhos científicos', SIMNAO[e.submissao.valor] + (e.submissao.valor === 'sim' && !e.aceita_trabalhos ? ', mas o prazo já passou' : ''), e.submissao.trecho),
      ...(prazo.data ? prova('Prazo para enviar trabalhos', dataBR(prazo.data), prazo.trecho) : []),
      ...prova('Idiomas', e.idiomas.join(', ') || 'A página não informa'), ...prova('Organização', e.organizador || 'A página não informa')),
      el('div', {className: 'acoes'}, e.aceita_trabalhos && seguro(edital) ? linkExterno(edital, e.link_submissao ? 'Abrir edital de trabalhos' : 'Abrir página com as regras de envio', 'botao') : null,
        linkExterno(seguro(e.link_evento) ? e.link_evento : e.url, 'Abrir página do evento', e.aceita_trabalhos ? 'botao leve' : 'botao')),
      avisoVelho(e, 'evento'), el('p', {className: 'nota', textContent: `${e.fonte}. Conferido em ${diaBR(e.conferido_em)}.`})));
}
function desenharEventos() {
  const f = $('#filtros-eventos'), areas = [...f.querySelectorAll('[name=area]:checked')].map(x => x.value), c = f.elements;
  const falo = (atual?.idiomas || []).map(i => base(i.idioma));
  const vistos = eventos.filter(e => (!areas.length || e.areas.some(a => areas.includes(a)))
    && (!c.online.checked || ['online', 'hibrido'].includes(e.formato.valor)) && (!c.gratuito.checked || e.gratuito.valor === 'sim') && (!c.trabalhos.checked || e.aceita_trabalhos)
    && (!c.falo.checked || !falo.length || !e.idiomas.length || e.idiomas.some(i => falo.includes(base(i)))));
  $('#lista-eventos').replaceChildren(...vistos.map(cartaoEvento));
  if (!vistos.length) $('#lista-eventos').append(el('p', {textContent: eventos.length ? 'Nenhum evento com esta combinação. Desmarque um dos filtros.' : 'Nenhum evento ainda. Use “Buscar eventos” para ler as fontes.'}));
  $('#resumo-eventos').textContent = `${vistos.length} de ${eventos.length} eventos, do mais próximo para o mais distante.`;
}
function irParaEvento(id) {
  $('#filtros-eventos').reset(); $('#filtros-eventos').elements.falo.checked = false; desenharEventos();
  const d = $(`#evento-${id}`);
  if (d) { d.open = true; d.scrollIntoView(); d.querySelector('summary').focus(); }
}
async function carregarEventos() {
  const d = await pedir('/api/congressos');
  if (!$('#areas').children.length) $('#areas').append(...d.areas.map(a => el('label', {className: 'opcao'}, el('input', {type: 'checkbox', name: 'area', value: a}), a)));
  eventos = d.eventos; ultimaBusca.evento = d.atualizacao.ultima; desenharEventos(); mostrarAtualizacao('evento', d.atualizacao, eventos, irParaEvento);
  tabelaFontes(d.fontes, $('#t-fontes-eventos'), $('#fontes-eventos'));
}
$('#buscar-eventos').onclick = () => buscar('evento');
$('#filtros-eventos').onchange = desenharEventos;
$('#filtros-eventos').onsubmit = e => e.preventDefault();
document.addEventListener('perfil', desenharEventos);
document.addEventListener('DOMContentLoaded', () => carregarEventos().catch(x => $('#resumo-eventos').textContent = x.message));
