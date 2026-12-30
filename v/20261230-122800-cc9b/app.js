const $ = s => document.querySelector(s), form = $('#perfil');
let perfis = [], atual = null;
const SITE = 'site' in document.documentElement.dataset;  // versão com senha, sem o computador: só consulta e marcações no aparelho
const REMOTO = location.hostname !== '127.0.0.1';  // aberto em outro aparelho: o que abre janelas no computador não serve
$('#fechar').hidden = REMOTO;

async function pedir(rota, corpo) {
  let r;
  try {
    r = await fetch(rota, corpo === undefined ? {} : {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(corpo)});
  } catch { throw Error('O app foi fechado. Abra de novo pelo atalho.'); }
  const d = await r.json();
  if (!r.ok) throw Error(d.erro);
  return d;
}
function avisar(texto, erro) { $('#aviso').textContent = texto; $('#aviso').className = erro ? 'erro' : ''; }

function linha(dados = {idioma: '', nivel: ''}) {
  const l = $('#linha').content.cloneNode(true).firstElementChild;
  l.querySelectorAll('[data-c]').forEach(c => c.value = dados[c.dataset.c]);
  l.querySelector('button').onclick = () => { l.remove(); if (!$('.idioma')) linha(); $('#mais').focus(); };
  $('#idiomas').append(l);
  return l;
}
function mostrar(p) {
  atual = p;
  form.reset(); $('#idiomas').replaceChildren(); avisar('');
  $('#titulo').textContent = p ? 'Seu perfil' : 'Crie o seu perfil';
  if (p) for (const c of ['nome', 'nacionalidade', 'escolaridade', 'areas']) form.elements[c].value = p[c];
  (p ? p.idiomas : [undefined]).forEach(i => linha(i));
  $('#troca').hidden = perfis.length < 2; $('#novo').hidden = $('#excluir').hidden = !p;
  $('#perfis').replaceChildren(...perfis.map(x => new Option(x.nome, x.id, false, x.id === p?.id)));
  if (!p) $('#perfis').selectedIndex = -1;
  if (p) localStorage.setItem('perfil', p.id);
  document.dispatchEvent(new Event('perfil'));
}
async function carregar(id) {
  perfis = await pedir('/api/perfis');
  mostrar(perfis.find(p => p.id === Number(id)) || perfis[0] || null);
}
form.onsubmit = async e => {
  e.preventDefault();
  const v = form.elements, dados = {
    nome: v.nome.value, nacionalidade: v.nacionalidade.value, areas: v.areas.value,
    escolaridade: v.escolaridade.value === '' ? null : Number(v.escolaridade.value),
    idiomas: [...document.querySelectorAll('.idioma')].map(l => Object.fromEntries([...l.querySelectorAll('[data-c]')].map(c => [c.dataset.c, c.value])))};
  $('#salvar').disabled = true;
  try {
    const {id} = await pedir('/api/perfis' + (atual ? '/' + atual.id : ''), dados);
    await carregar(id); avisar('Perfil salvo.');
  } catch (x) { avisar(x.message, true); }
  $('#salvar').disabled = false;
};
$('#mais').onclick = () => linha().querySelector('input').focus();
$('#novo').onclick = () => { mostrar(null); form.elements.nome.focus(); };
$('#excluir').onclick = async () => {
  if (!confirm(`Excluir o perfil de ${atual.nome}? O currículo, a conversa, as cartas e as candidaturas dele também serão apagados, e não dá para desfazer.`)) return;
  try { await pedir(`/api/perfis/${atual.id}/excluir`, {}); localStorage.removeItem('perfil'); await carregar(); avisar('Perfil excluído.'); } catch (x) { avisar(x.message, true); }
};
$('#perfis').onchange = e => mostrar(perfis.find(p => p.id === Number(e.target.value)));

async function situacao() {
  try {
    const s = await pedir('/api/situacao'), n = x => x.toLocaleString('pt-BR', {maximumFractionDigits: 1});
    const dia = new Date(s.renova_em * 1000).toLocaleString('pt-BR', {weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'});
    document.body.dataset.estado = s.estado;
    $('#uso').textContent = `O app usou cerca de ${n(s.pct)}% do seu limite semanal, de no máximo ${s.teto}%.` +
      (s.estado === 'aviso' ? ' Está perto do bloqueio.' : s.estado === 'bloqueado' ? ' O Claude está pausado no app até a renovação.' : '');
    $('#cheio').setAttribute('width', Math.min(260, s.pct * 10));
    $('#regra').textContent = `O app avisa em ${s.aviso}% e para de usar o Claude em ${s.bloqueio}%. Renova ${dia}.` +
      (s.calibrado ? '' : ' A conta ainda é provisória e será ajustada depois da primeira medição.');
    $('#conta').textContent = s.conectado ? 'Conectada.' : 'Ainda não conectada. O Claude será usado para ler editais e adaptar o currículo.';
    $('#conectar').hidden = s.conectado || REMOTO; if (!s.conectado && REMOTO) $('#conta').textContent = 'Ainda não conectada. Faça a conexão no computador.'; $('#verificar').hidden = true;
  } catch (x) { $('#uso').textContent = x.message; }
}
$('#conectar').onclick = async () => {
  try {
    await pedir('/api/conectar', {});
    $('#conta').textContent = 'Uma janela foi aberta. Entre com a sua conta do Claude nela e volte aqui.';
    $('#conectar').hidden = true; $('#verificar').hidden = false;
  } catch (x) { $('#conta').textContent = x.message; }
};
$('#verificar').onclick = situacao;
$('#fechar').onclick = async () => {
  if (celularLigado && !confirm('Fechar o app também desliga o acesso pelo celular até você abrir de novo. Fechar mesmo assim?')) return;
  try { await pedir('/api/fechar', {}); } catch {}
  const p = document.createElement('p'); p.textContent = 'O app foi fechado. Para usar de novo, abra pelo atalho.';
  $('#painel').hidden = $('#bolsas').hidden = true; $('#conta-perfil').hidden = false;
  $('#conta-perfil').replaceChildren(p); $('.acoes').remove(); $('nav').remove();
};
function abrirAba(nome) {
  for (const m of document.querySelectorAll('main')) m.hidden = m.id !== nome;
  $('#painel').hidden = nome !== 'bolsas';
  for (const b of document.querySelectorAll('[data-aba]')) b.toggleAttribute('aria-current', b.dataset.aba === nome);
}
for (const b of document.querySelectorAll('[data-aba]')) b.onclick = () => { abrirAba(b.dataset.aba); scrollTo(0, 0); if (b.dataset.aba === 'conta-perfil') situacao(); if (b.dataset.aba === 'candidaturas' && atual) carregarCandidaturas(); };
// só começa quando todos os arquivos da página estiverem prontos
document.addEventListener('DOMContentLoaded', () => carregar(localStorage.getItem('perfil')).then(() => abrirAba(atual ? 'bolsas' : 'conta-perfil'))
  .catch(x => { abrirAba('conta-perfil'); avisar(x.message, true); }));
situacao();
