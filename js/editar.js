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
    + dl('dl-goleiros', n.goleiros) + dl('dl-estadios', n.estadios) + dl('dl-locais', n.locais) + dl('dl-jogadores', n.jogadores);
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
  // Gols com o tempo depois do nome, um por linha: "Calleri (2) 10', 55'"
  $('f-gols').value = j.g.map((x, i) => Planilha.juntarMinutos(x, (j.gt || [])[i])).join('\n');
  $('f-sofr').value = j.s.map((x, i) => Planilha.juntarMinutos(x, (j.st || [])[i])).join('\n');
  $('f-obs').value = j.o || '';
  for (const [id, l] of [['f-bp', j.bp], ['f-ba', j.ba]]) { $(id).innerHTML = ''; for (const b of l || []) novaCobranca(id, b); }
  escNovo = null; $('f-esc-arq').value = '';
  $('f-tec').value = j.t; $('f-gol').value = j.k; $('f-est').value = j.e; $('f-loc').value = j.l;
  nomeAdv(j.a);
  verEscudo();
  $('f-apagar').hidden = !jogo; $('f-apagar').dataset.confirmar = '';
  $('f-apagar').textContent = '🗑 Apagar';
  $('f-erro').textContent = '';
  $('dlg-jogo').showModal();
  (jogo ? $('f-gp') : $('f-data')).focus();
}
function nomeAdv(a){
  $('f-adv-nome').textContent = $('f-adv-nome2').textContent = a || 'Adversário';
  $('f-adv-nome3').textContent = a || 'adversário';
}
$('f-adv').addEventListener('input', e => { nomeAdv(e.target.value); verEscudo(); });

// ---------- Batedores de pênaltis ----------
function novaCobranca(lista, b = {n: '', ok: true}){
  const div = document.createElement('div');
  div.className = 'bat';
  div.innerHTML = `<small></small><input class="bat-n" list="dl-jogadores" autocomplete="off" placeholder="Nome" value="${esc(b.n)}">`
    + `<button type="button" class="${b.ok ? 'ok' : 'erro'}" title="Converteu? Clique para trocar">${b.ok ? '✓' : '✗'}</button>`
    + `<button type="button" class="x" title="Tirar este batedor">×</button>`;
  $(lista).appendChild(div);
  numerar(lista);
  return div;
}
const numerar = lista => [...$(lista).children].forEach((d, i) => d.querySelector('small').textContent = (i + 1) + 'ª');
document.querySelector('.batedores').addEventListener('click', e => {
  const add = e.target.closest('[data-bat]');
  if (add) { novaCobranca(add.dataset.bat).querySelector('input').focus(); return; }
  const linha = e.target.closest('.bat'); if (!linha) return;
  const lista = linha.parentElement.id;
  if (e.target.classList.contains('x')) { linha.remove(); numerar(lista); }
  else if (e.target.matches('.ok, .erro')) {
    const ok = e.target.classList.contains('erro');
    e.target.className = ok ? 'ok' : 'erro'; e.target.textContent = ok ? '✓' : '✗';
  }
});
const lerCobrancas = id => [...$(id).children].map(d => ({n: d.querySelector('.bat-n').value.trim(), ok: !!d.querySelector('.ok')})).filter(b => b.n);

// ---------- Escudo do adversário ----------
// escNovo: imagem escolhida agora (ou '' para tirar a enviada); null = não mexeu
let escNovo = null;
const alvoEscudo = () => document.querySelector('input[name="esc-alvo"]:checked').value;
function mostrarEscudo(){
  const nome = $('f-adv').value.trim();
  const {time, escudo} = App.util;
  const proprio = escNovo !== null ? escNovo : editando?.esc;
  $('f-esc-ver').innerHTML = nome ? escudo(time(nome), proprio || null) : '';
  const enviado = !!(proprio || Banco.escudos[nome]);
  $('f-esc-tirar').hidden = !(escNovo === null ? enviado : escNovo);
  $('f-esc-alvo').hidden = !escNovo;
}
// Reduz a imagem para no máximo 120 px (fica leve para guardar junto com os jogos)
function reduzir(arquivo){
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(arquivo), img = new Image();
    img.onload = () => {
      const lado = 120, f = Math.min(1, lado / Math.max(img.naturalWidth || lado, img.naturalHeight || lado));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round((img.naturalWidth || lado) * f)); c.height = Math.max(1, Math.round((img.naturalHeight || lado) * f));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); ok(c.toDataURL('image/png'));
    };
    img.onerror = () => { URL.revokeObjectURL(url); erro(new Error('não consegui abrir essa imagem')); };
    img.src = url;
  });
}
$('f-esc-arq').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { escNovo = await reduzir(f); $('f-erro').textContent = ''; verEscudo(); }
  catch (err) { $('f-erro').textContent = err.message; }
});
$('f-esc-tirar').addEventListener('click', () => {
  if (escNovo) escNovo = null;          // desiste da imagem recém-escolhida
  else escNovo = '';                    // tira a que foi enviada antes
  $('f-esc-arq').value = ''; verEscudo();
});
$('f-esc-alvo').addEventListener('change', verEscudo);

// Mostra qual arquivo de escudo o adversário usa e se ele já está na pasta escudos/
let esperaEscudo;
function verEscudo(){
  clearTimeout(esperaEscudo);
  const nome = $('f-adv').value.trim(), dica = $('f-esc');
  mostrarEscudo();
  if (!nome) { dica.textContent = ''; return; }
  if (escNovo) { dica.textContent = alvoEscudo() === 'jogo' ? 'Novo escudo: vale só para este jogo' : `Novo escudo: vale para todos os jogos contra ${nome}`; return; }
  if (escNovo === '') { dica.textContent = 'O escudo enviado será tirado ao salvar (volta o da pasta escudos/ ou a sigla)'; return; }
  if (editando?.esc && editando.a === nome) { dica.textContent = 'Escudo enviado só para este jogo'; return; }
  if (Banco.escudos[nome]) { dica.textContent = `Escudo enviado pelo site (vale para todos os jogos contra ${nome})`; return; }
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
    a: $('f-adv').value.trim(), g: [], s: [],
    t: $('f-tec').value.trim(), k: $('f-gol').value.trim()
  };
  // Separa o tempo dos gols do nome ("Calleri 10' 55'" -> "Calleri (2)" e "10', 55'")
  const gols = linhas($('f-gols').value).map(Planilha.separarMinutos), sofr = linhas($('f-sofr').value).map(Planilha.separarMinutos);
  j.g = gols.map(x => x[0]); j.s = sofr.map(x => x[0]);
  if (gols.some(x => x[1])) j.gt = gols.map(x => x[1]);
  if (sofr.some(x => x[1])) j.st = sofr.map(x => x[1]);
  const obs = $('f-obs').value.trim(); if (obs) j.o = obs;
  if ($('f-pen').open) {
    const bp = lerCobrancas('f-bp'), ba = lerCobrancas('f-ba');
    if (bp.length) j.bp = bp;
    if (ba.length) j.ba = ba;
    // Placar dos pênaltis em branco: conta pelos batedores
    if (j.pp === null && j.pc === null && (bp.length || ba.length)) { j.pp = bp.filter(b => b.ok).length; j.pc = ba.filter(b => b.ok).length; }
    const conv = l => l.filter(b => b.ok).length;
    if (bp.length && j.pp !== null && conv(bp) > j.pp) throw new Error(`Os batedores do São Paulo têm ${conv(bp)} cobranças convertidas, mas o placar dos pênaltis diz ${j.pp}.`);
    if (ba.length && j.pc !== null && conv(ba) > j.pc) throw new Error(`Os batedores do adversário têm ${conv(ba)} cobranças convertidas, mas o placar dos pênaltis diz ${j.pc}.`);
  }
  // Escudo só deste jogo: continua com ele, a não ser que tenha sido trocado ou tirado
  if (editando?.esc && editando.a === j.a && escNovo === null) j.esc = editando.esc;
  if (escNovo && alvoEscudo() === 'jogo') j.esc = escNovo;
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
    // Escudo para todos os jogos contra o time: vai para a tabela de escudos (e sai do jogo)
    if (escNovo && alvoEscudo() === 'time') await Banco.salvarEscudo(j.a, escNovo);
    if (escNovo === '' && !editando?.esc && Banco.escudos[j.a]) await Banco.salvarEscudo(j.a, '');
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
// Campos que só existem quando preenchidos: tempo dos gols, observações, batedores e escudo do jogo
function opcionais(j){
  const o = {}, txt = v => v == null ? '' : String(v).trim();
  const tempos = (v, n) => Array.isArray(v) && v.some(x => txt(x)) ? Array.from({length: n}, (_, i) => txt(v[i])) : null;
  const bat = v => Array.isArray(v) ? v.filter(b => txt(b?.n)).map(b => ({n: txt(b.n), ok: b.ok !== false})) : [];
  const gt = tempos(j.gt, (j.g || []).length), st = tempos(j.st, (j.s || []).length);
  if (gt) o.gt = gt; if (st) o.st = st;
  if (txt(j.o)) o.o = txt(j.o);
  if (bat(j.bp).length) o.bp = bat(j.bp);
  if (bat(j.ba).length) o.ba = bat(j.ba);
  if (/^data:image\//.test(txt(j.esc))) o.esc = txt(j.esc);
  return o;
}
function lerJSON(texto){
  const dados = JSON.parse(texto);
  const lista = Array.isArray(dados) ? dados : dados?.jogos;
  if (!Array.isArray(lista)) throw new Error('o JSON não tem uma lista de jogos');
  const txt = v => v == null ? '' : String(v).trim();
  const num = v => v === null || v === undefined || v === '' ? null : Math.max(0, Math.round(+v));
  const arr = v => (Array.isArray(v) ? v : txt(v) ? [v] : []).map(txt).filter(Boolean);
  return lista.filter(j => /^\d{4}-\d{2}-\d{2}$/.test(txt(j?.d)) && txt(j?.a)).map(j => ({
    id: txt(j.id), d: txt(j.d), c: txt(j.c), e: txt(j.e), l: txt(j.l), m: ['C', 'F'].includes(j.m) ? j.m : '',
    gp: num(j.gp), gc: num(j.gc), pp: num(j.pp), pc: num(j.pc), a: txt(j.a), g: arr(j.g), s: arr(j.s), t: txt(j.t), k: txt(j.k),
    ...opcionais(j)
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
    const sobra = Banco.sobrando(importados).length;
    const qtdAnos = new Set(importados.map(j => j.d.slice(0, 4))).size;
    aviso(`${importados.length.toLocaleString('pt-BR')} jogos lidos (${anos[0]}–${anos[1]}, ${qtdAnos} temporada${qtdAnos > 1 ? 's' : ''}). Jogos com o mesmo identificador (mesmo dia e mesma ordem no dia) serão substituídos pelos do arquivo.
      ${sobra ? `<label class="subst"><input type="checkbox" id="substituir" checked> Substituir as temporadas do arquivo: apagar os <b>${sobra.toLocaleString('pt-BR')}</b> jogos dessas temporadas que já estão no site e não vieram no arquivo (evita jogos repetidos quando uma data mudou). Temporadas fora do arquivo não mudam.</label>` : ''}
      <button class="bt forte" id="confirmar-import">Enviar ${onde}</button><button class="bt" id="cancelar-import">Cancelar</button>`);
  } catch (err) { aviso('Erro: ' + esc(err.message)); }
});
$('aviso').addEventListener('click', async e => {
  if (e.target.id === 'cancelar-import') { importados = null; aviso(''); }
  if (e.target.id === 'confirmar-import' && importados) {
    const lista = importados, substituir = !!$('substituir')?.checked; importados = null;
    await enviar(lista, substituir);
  }
});
$('faixa').addEventListener('click', async e => {
  if (e.target.id === 'enviar-inicial') await enviar((window.JOGOS || []).slice());
});
async function enviar(lista, substituir = false){
  try {
    const sobra = substituir ? Banco.sobrando(lista).length : 0;
    await Banco.enviarTudo(lista, (feito, total) => aviso(`Enviando… ${feito.toLocaleString('pt-BR')} de ${total.toLocaleString('pt-BR')}`), substituir);
    App.recarregar();
    aviso(`✔ ${lista.length.toLocaleString('pt-BR')} jogos enviados.` + (sobra ? ` ${sobra.toLocaleString('pt-BR')} jogos antigos dessas temporadas apagados.` : ''));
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
