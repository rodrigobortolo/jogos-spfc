// Inserir, editar e apagar jogos (com Desfazer), entrar na nuvem, importar e exportar planilhas.
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const XLSX_URL = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';

const aviso = (html) => { $('aviso').innerHTML = html; };
function sheetJS(){
  return window.XLSX ? Promise.resolve() : new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = XLSX_URL; s.onload = ok; s.onerror = () => erro(new Error('não consegui carregar o leitor de planilhas'));
    document.head.appendChild(s);
  });
}

// ---------- Desfazer ----------
let desfazer = null, tempoToast;
function toast(texto, acaoDesfazer){
  desfazer = acaoDesfazer;
  $('toast-txt').textContent = texto;
  $('toast-desfazer').hidden = !acaoDesfazer;
  // Com uma janela aberta (ex.: Arrumar dados), o aviso vai para dentro dela, senão ficaria por baixo
  (document.querySelector('dialog[open]') || document.body).appendChild($('toast'));
  $('toast').hidden = false;
  clearTimeout(tempoToast);
  tempoToast = setTimeout(() => { $('toast').hidden = true; desfazer = null; }, 8000);
}
$('toast-desfazer').addEventListener('click', async () => {
  const f = desfazer; desfazer = null; $('toast').hidden = true;
  if (!f) return;
  try { await f(); App.recarregar(); toast('Desfeito.'); } catch (e) { toast('Não consegui desfazer: ' + e.message); }
});

// ---------- Formulário do jogo ----------
let editando = null;   // jogo original (null = novo)
const linhas = s => s.split(/\n|;/).map(x => x.trim()).filter(Boolean);
const numero = v => v === '' ? null : Math.max(0, Math.round(+v));
const somaGols = l => l.reduce((s, x) => { const q = x.match(/\((\d+)\)/); return s + (q ? +q[1] : 1); }, 0);

// Sugestões dos campos (datalist) com os nomes que já existem nos jogos
function preencherSugestoes(){
  const n = App.nomes();
  const dl = (id, lista) => `<datalist id="${id}">${lista.slice(0, 1500).map(v => `<option value="${esc(v)}">`).join('')}</datalist>`;
  $('listas').innerHTML = dl('dl-times', n.times) + dl('dl-comps', n.comps) + dl('dl-tecnicos', n.tecnicos)
    + dl('dl-goleiros', n.goleiros) + dl('dl-estadios', n.estadios) + dl('dl-locais', n.locais);
}

function abrirForm(jogo){
  editando = jogo || null;
  preencherSugestoes();
  const j = jogo || {d:'', c:'', e:'', l:'', m:'C', gp:null, gc:null, pp:null, pc:null, a:'', g:[], s:[], t:'', k:''};
  // Jogo novo: aproveita técnico, competição e goleiro do último jogo cadastrado
  if (!jogo) { const ult = Banco.lista.at(-1); if (ult) { j.t = ult.t; j.k = ult.k; } }
  $('titulo-jogo').textContent = jogo ? 'Editar jogo' : 'Novo jogo';
  $('f-data').value = j.d; $('f-mando').value = j.m; $('f-adv').value = j.a; $('f-comp').value = j.c;
  $('f-gp').value = j.gp ?? ''; $('f-gc').value = j.gc ?? ''; $('f-pp').value = j.pp ?? ''; $('f-pc').value = j.pc ?? '';
  $('f-pen').open = j.pp !== null;
  $('f-gols').value = j.g.join('\n'); $('f-sofr').value = j.s.join('\n');
  $('f-tec').value = j.t; $('f-gol').value = j.k; $('f-est').value = j.e; $('f-loc').value = j.l;
  $('f-adv-nome').textContent = $('f-adv-nome2').textContent = j.a || 'Adversário';
  verEscudo();
  $('f-apagar').hidden = !jogo; $('f-apagar').dataset.confirmar = '';
  $('f-apagar').textContent = '🗑 Apagar';
  $('f-erro').textContent = '';
  $('dlg-jogo').showModal();
  (jogo ? $('f-gp') : $('f-data')).focus();
}
$('f-adv').addEventListener('input', e => { $('f-adv-nome').textContent = $('f-adv-nome2').textContent = e.target.value || 'Adversário'; verEscudo(); });

// Mostra qual arquivo de escudo o adversário usa e se ele já está na pasta escudos/
let esperaEscudo;
function verEscudo(){
  clearTimeout(esperaEscudo);
  const nome = $('f-adv').value.trim(), dica = $('f-esc');
  if (!nome) { dica.textContent = ''; return; }
  const nomes = App.arquivosEscudo(nome), pasta = App.pastaEscudos;
  dica.textContent = `Escudo: ${pasta}${nomes[0]}.png`;
  esperaEscudo = setTimeout(() => {
    const exts = ['png', 'svg', 'webp'];
    const lista = nomes.flatMap(n => exts.map(x => `${pasta}${n}.${x}`));
    const tentar = i => {
      if (i >= lista.length) {
        if ($('f-adv').value.trim() === nome) dica.textContent = `Escudo: falta na pasta (use ${nomes.map(n => n + '.png').join(' ou ')}; também vale .svg/.webp)`;
        return;
      }
      const img = new Image();
      img.onload = () => { if ($('f-adv').value.trim() === nome) dica.textContent = `✓ Escudo encontrado: ${lista[i]}`; };
      img.onerror = () => tentar(i + 1);
      img.src = lista[i];
    };
    tentar(0);
  }, 300);
}
$('f-cancelar').addEventListener('click', () => $('dlg-jogo').close());

function lerForm(){
  const j = {
    d: $('f-data').value, c: $('f-comp').value.trim(), e: $('f-est').value.trim(), l: $('f-loc').value.trim(),
    m: $('f-mando').value, gp: numero($('f-gp').value), gc: numero($('f-gc').value),
    pp: $('f-pen').open ? numero($('f-pp').value) : null, pc: $('f-pen').open ? numero($('f-pc').value) : null,
    a: $('f-adv').value.trim(), g: linhas($('f-gols').value), s: linhas($('f-sofr').value),
    t: $('f-tec').value.trim(), k: $('f-gol').value.trim()
  };
  if (!j.d) throw new Error('Preencha a data.');
  if (!j.a) throw new Error('Preencha o adversário.');
  if ((j.gp === null) !== (j.gc === null)) throw new Error('Preencha os dois lados do placar (ou deixe os dois vazios).');
  if ((j.pp === null) !== (j.pc === null)) throw new Error('Preencha os dois lados dos pênaltis (ou feche “Decidido nos pênaltis”).');
  const repetido = Banco.lista.find(x => x.d === j.d && x.a.toLowerCase() === j.a.toLowerCase() && x.id !== editando?.id);
  if (repetido) throw new Error(`Já existe um jogo contra ${repetido.a} nesse dia. Edite o que já está cadastrado.`);
  if (j.gp !== null && somaGols(j.g) > j.gp) throw new Error(`Há mais autores de gol (${somaGols(j.g)}) do que gols do São Paulo (${j.gp}).`);
  if (j.gc !== null && somaGols(j.s) > j.gc) throw new Error(`Há mais autores de gol (${somaGols(j.s)}) do que gols do adversário (${j.gc}).`);
  // Identificador: o jogo editado mantém o seu; o novo ganha data + próximo número do dia
  if (editando) j.id = editando.id;
  else {
    const usados = Banco.lista.filter(x => x.id.startsWith(j.d + '-')).map(x => +x.id.split('-')[3] || 0);
    j.id = j.d + '-' + (Math.max(0, ...usados) + 1);
  }
  return j;
}

$('form-jogo').addEventListener('submit', async e => {
  e.preventDefault();
  let j;
  try { j = lerForm(); } catch (err) { $('f-erro').textContent = err.message; return; }
  const antes = editando;
  $('f-salvar').disabled = true; $('f-erro').textContent = '';
  try {
    await Banco.salvar(j);
    $('dlg-jogo').close();
    App.recarregar(); App.irPara(j);
    toast(antes ? 'Jogo atualizado.' : 'Jogo inserido.', antes ? () => Banco.salvar(antes) : () => Banco.apagar(j.id));
  } catch (err) { $('f-erro').textContent = 'Não salvou: ' + err.message; }
  $('f-salvar').disabled = false;
});

// Apagar: o primeiro clique pede confirmação, o segundo apaga
$('f-apagar').addEventListener('click', async e => {
  const b = e.currentTarget;
  if (!b.dataset.confirmar) { b.dataset.confirmar = '1'; b.textContent = 'Clique de novo para apagar'; return; }
  const antes = editando;
  try {
    await Banco.apagar(antes.id);
    $('dlg-jogo').close(); App.recarregar();
    toast('Jogo apagado.', () => Banco.salvar(antes));
  } catch (err) { $('f-erro').textContent = 'Não apagou: ' + err.message; }
});

$('novo').addEventListener('click', () => abrirForm(null));
$('lista').addEventListener('click', e => {
  if (e.target.closest('[data-novo]')) return abrirForm(null);
  const b = e.target.closest('[data-editar]'); if (!b) return;
  const j = Banco.lista.find(x => x.id === b.dataset.editar);
  if (j) abrirForm(structuredClone(j));
});

// ---------- Entrar / sair ----------
$('entrar').addEventListener('click', () => { $('e-erro').textContent = ''; $('dlg-entrar').showModal(); $('e-email').focus(); });
$('e-cancelar').addEventListener('click', () => $('dlg-entrar').close());
$('form-entrar').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('e-email').value.trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) { $('e-erro').textContent = 'Digite um e-mail válido.'; return; }
  try {
    await Banco.entrar(email);
    $('dlg-entrar').close();
    aviso(`📧 Enviamos um link para <b>${esc(email)}</b>. Abra o e-mail neste aparelho e clique no link.`);
  } catch (err) { $('e-erro').textContent = 'Não consegui enviar: ' + err.message; }
});
$('sair').addEventListener('click', () => Banco.sair());

// ---------- Exportar ----------
$('exportar').addEventListener('click', async () => {
  try {
    aviso('Preparando a planilha…');
    await sheetJS();
    const hoje = new Date(), dia = `${hoje.getFullYear()}-${String(hoje.getMonth()+1).padStart(2,'0')}-${String(hoje.getDate()).padStart(2,'0')}`;
    XLSX.writeFile(Planilha.pastaExcel(XLSX, Banco.lista), `jogos-spfc-${dia}.xlsx`);
    aviso(`✔ Planilha com ${Banco.lista.length.toLocaleString('pt-BR')} jogos baixada.`);
  } catch (err) { aviso('Erro ao exportar: ' + esc(err.message)); }
});

// ---------- JSON: cópia de segurança completa ----------
const hojeISO = () => { const h = new Date(); return `${h.getFullYear()}-${String(h.getMonth()+1).padStart(2,'0')}-${String(h.getDate()).padStart(2,'0')}`; };
$('exportar-json').addEventListener('click', () => {
  const dados = {site: 'jogos-spfc', versao: VERSAO.numero, exportadoEm: new Date().toISOString(), total: Banco.lista.length, jogos: Banco.lista};
  const url = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 1)], {type: 'application/json'}));
  const a = Object.assign(document.createElement('a'), {href: url, download: `jogos-spfc-${hojeISO()}.json`});
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  aviso(`✔ JSON com ${Banco.lista.length.toLocaleString('pt-BR')} jogos baixado.`);
});

// Confere e completa os jogos de um JSON (aceita a lista pura ou {jogos: [...]})
function lerJSON(texto){
  const dados = JSON.parse(texto);
  const lista = Array.isArray(dados) ? dados : dados?.jogos;
  if (!Array.isArray(lista)) throw new Error('o JSON não tem uma lista de jogos');
  const txt = v => v == null ? '' : String(v).trim();
  const num = v => v === null || v === undefined || v === '' ? null : Math.max(0, Math.round(+v));
  const arr = v => (Array.isArray(v) ? v : txt(v) ? [v] : []).map(txt).filter(Boolean);
  return lista.filter(j => /^\d{4}-\d{2}-\d{2}$/.test(txt(j?.d)) && txt(j?.a)).map(j => ({
    id: txt(j.id), d: txt(j.d), c: txt(j.c), e: txt(j.e), l: txt(j.l), m: ['C', 'F'].includes(j.m) ? j.m : '',
    gp: num(j.gp), gc: num(j.gc), pp: num(j.pp), pc: num(j.pc), a: txt(j.a), g: arr(j.g), s: arr(j.s), t: txt(j.t), k: txt(j.k)
  }));
}
// Jogos sem identificador ganham data + próximo número livre do dia
function darIds(lista){
  const usados = {};
  for (const j of [...Banco.lista, ...lista]) if (j.id) { const n = +j.id.split('-')[3] || 0; usados[j.d] = Math.max(usados[j.d] || 0, n); }
  for (const j of lista) if (!j.id) { usados[j.d] = (usados[j.d] || 0) + 1; j.id = j.d + '-' + usados[j.d]; }
  return lista.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
}

// ---------- Importar ----------
let importados = null;
$('arq').addEventListener('change', async e => {
  const arquivos = [...e.target.files]; e.target.value = '';
  if (!arquivos.length) return;
  try {
    aviso('Lendo ' + esc(arquivos.map(f => f.name).join(', ')) + '…');
    const jsons = arquivos.filter(f => /\.json$/i.test(f.name)), planilhas = arquivos.filter(f => !/\.json$/i.test(f.name));
    const listas = [];
    if (planilhas.length) {
      await sheetJS();
      for (const f of planilhas) listas.push(...Planilha.lerPasta(XLSX, XLSX.read(await f.arrayBuffer())));
    }
    importados = listas.length ? Planilha.juntar(listas) : [];
    // JSON: mantém os identificadores (restaura exatamente os mesmos jogos)
    for (const f of jsons) importados.push(...lerJSON(await f.text()));
    darIds(importados);
    if (!importados.length) throw new Error('não achei jogos (na planilha falta a linha de títulos com "Data", "São Paulo" e "Adversário"; no JSON, a lista de jogos)');
    const anos = [importados[0].d.slice(0,4), importados.at(-1).d.slice(0,4)];
    const onde = Banco.modo === 'nuvem' ? 'para a nuvem' : 'para este navegador';
    aviso(`${importados.length.toLocaleString('pt-BR')} jogos lidos (${anos[0]}–${anos[1]}). Jogos com o mesmo identificador (mesmo dia e mesma ordem no dia) serão substituídos pelos do arquivo.
      <button class="bt forte" id="confirmar-import">Enviar ${onde}</button><button class="bt" id="cancelar-import">Cancelar</button>`);
  } catch (err) { aviso('Erro: ' + esc(err.message)); }
});
$('aviso').addEventListener('click', async e => {
  if (e.target.id === 'cancelar-import') { importados = null; aviso(''); }
  if (e.target.id === 'confirmar-import' && importados) {
    const lista = importados; importados = null;
    await enviar(lista);
  }
});
$('faixa').addEventListener('click', async e => {
  if (e.target.id === 'enviar-inicial') await enviar((window.JOGOS || []).slice());
});
async function enviar(lista){
  try {
    await Banco.enviarTudo(lista, (feito, total) => aviso(`Enviando… ${feito.toLocaleString('pt-BR')} de ${total.toLocaleString('pt-BR')} jogos`));
    App.recarregar();
    aviso(`✔ ${lista.length.toLocaleString('pt-BR')} jogos enviados.`);
  } catch (err) { aviso('Erro ao enviar: ' + esc(err.message)); }
}

$('original').addEventListener('click', () => { Banco.voltarOriginal(); aviso('Voltou aos dados do site.'); });

// ---------- Rodapé: situação dos dados ----------
const Editar = window.Editar = {
  abrir: jogo => abrirForm(jogo ? structuredClone(jogo) : null),
  toast, aviso,
  atualizarRodape(){
    const n = Banco.lista.length.toLocaleString('pt-BR') + (Banco.lista.length === 1 ? ' jogo' : ' jogos');
    let txt;
    if (Banco.modo === 'nuvem') {
      txt = `☁️ Dados na nuvem · ${n}. `
        + (Banco.usuario ? `Conectado como <b>${esc(Banco.usuario)}</b>.` : 'Entre para inserir e editar jogos.');
      if (Banco.erro) txt += ` <br>⚠️ ${esc(Banco.erro)}`;
    } else {
      txt = `💾 Sem nuvem configurada · ${n}. ` + (Banco.alteradoLocal
        ? 'Há alterações guardadas só <b>neste navegador</b>.'
        : 'As alterações ficam guardadas só neste navegador (configure a nuvem no js/config.js).');
    }
    $('estado-nuvem').innerHTML = txt;
    $('entrar').hidden = Banco.modo !== 'nuvem' || !!Banco.usuario;
    $('sair').hidden = !Banco.usuario;
    $('importar').hidden = !Banco.podeEditar();
    $('original').hidden = Banco.modo !== 'local' || !Banco.alteradoLocal;
    $('arrumar').hidden = !Banco.podeEditar() || !Banco.lista.length;
    $('exportar-json').hidden = $('exportar').hidden = !Banco.lista.length;
    const vazia = Banco.modo === 'nuvem' && Banco.dono && Banco.nuvemVazia && window.JOGOS?.length;
    $('faixa').hidden = !vazia;
    if (vazia) $('faixa').innerHTML = `<span>☁️ A nuvem ainda está vazia. Envie os ${window.JOGOS.length.toLocaleString('pt-BR')} jogos do site para começar a editar por lá.</span><button class="bt forte" id="enviar-inicial">Enviar para a nuvem</button>`;
  }
};
Editar.atualizarRodape();

// Versão do site no rodapé
$('versao').textContent = `Versão ${VERSAO.numero} · ${VERSAO.data}`;
$('novidades').innerHTML = VERSAO.novidades.map(([v, txt]) => `<li><b>${esc(v)}</b> — ${esc(txt)}</li>`).join('');
}
