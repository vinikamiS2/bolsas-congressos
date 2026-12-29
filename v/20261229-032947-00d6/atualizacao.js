const NOME_CAMPO = {prazo: 'Prazo', situacao: 'Situação', nivel: 'Formação mínima', brasileiros: 'Aceita brasileiros', viagem: 'Viagem', alimentacao: 'Alimentação', hospedagem: 'Hospedagem',
  inicio: 'Início', fim: 'Fim', prazo_submissao: 'Prazo para enviar trabalhos', formato: 'Formato', gratuito: 'Gratuito', submissao: 'Recebe trabalhos'};
const NOME_VALOR = {sim: 'sim', nao: 'não', nao_informado: 'não informado', aberta: 'aberta', prevista: 'prevista', encerrada: 'encerrada', online: 'online', hibrido: 'online e presencial', presencial: 'presencial'};
const MOSTRAR = 25;
const ultimaBusca = {};

function dizerValor(campo, v) {
  if (v === null) return 'não informado';
  if (campo === 'nivel') return NIVEIS[v].toLowerCase();
  return /^\d{4}-/.test(v) ? dataBR(v) : NOME_VALOR[v] || v;
}
// a página não abriu na última busca, então os dados podem estar velhos
const semConferir = (x, tipo) => ultimaBusca[tipo] && x.conferido_em < ultimaBusca[tipo].quando - 86400;
const avisoVelho = (x, tipo) => semConferir(x, tipo) ? el('p', {className: 'alerta', textContent: `Na última busca, a página não abriu. Os dados são de ${diaBR(x.conferido_em)}. Confirme na página oficial.`}) : null;

function mostrarAtualizacao(tipo, dados, lista, ir) {
  const caixa = $('#atualizacao-' + tipo), u = dados.ultima, fem = tipo === 'bolsa';
  ultimaBusca[tipo] = u;
  caixa.hidden = !u && !dados.itens.length;
  if (caixa.hidden) return;
  const novas = dados.itens.filter(i => i.nova).length, mudaram = dados.itens.length - novas, partes = [];
  if (novas) partes.push(`${novas} ${fem ? (novas === 1 ? 'nova' : 'novas') : (novas === 1 ? 'novo' : 'novos')}`);
  if (mudaram) partes.push(`${mudaram} com mudança`);
  const minha = i => fem && !!candidaturaDe(i.id), ordem = [...dados.itens].sort((a, b) => minha(b) - minha(a) || a.nova - b.nova);
  const quando = u ? new Date(u.quando * 1000).toLocaleString('pt-BR', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'}) : '';
  caixa.replaceChildren(el('summary', {textContent: `Últimos 7 dias: ${partes.join(' e ') || 'nada mudou'}`}),
    el('div', {}, u ? el('p', {className: 'nota', textContent: `Lista atualizada em ${quando}${u.automatica ? ', pela busca automática' : ''}.${u.sem_resposta ? ` ${u.sem_resposta} ${u.sem_resposta === 1 ? 'página não abriu e continua' : 'páginas não abriram e continuam'} com os dados anteriores.` : ''}`}) : null,
      u?.aviso ? el('p', {className: 'alerta', textContent: u.aviso}) : null,
      el('ul', {className: 'mudancas'}, ...ordem.slice(0, MOSTRAR).map(i => el('li', {}, el('button', {type: 'button', className: 'ligacao', textContent: lista.find(x => x.id === i.id)?.titulo || 'Item da lista', onclick: () => ir(i.id)}),
        el('div', {className: 'nota', textContent: (minha(i) ? 'Está nas suas candidaturas. ' : '') + (i.nova ? (fem ? 'Nova na lista.' : 'Novo na lista.') : i.mudou.map(m => `${NOME_CAMPO[m.campo]}: era ${dizerValor(m.campo, m.antes)}, agora ${dizerValor(m.campo, m.depois)}.`).join(' '))})))),
      ordem.length > MOSTRAR ? el('p', {className: 'nota', textContent: `E mais ${ordem.length - MOSTRAR} na lista abaixo.`}) : null));
}
