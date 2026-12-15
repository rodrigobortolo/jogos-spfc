// Tela do site: temporadas, lista de jogos, artilheiros e técnicos.
// Os jogos vêm do js/banco.js (nuvem ou dados/jogos.js). Editar, importar e exportar ficam no js/editar.js.
{
const CHAVE = 'spfc-jogos-v5';
const PASTA_ESCUDOS = 'escudos/';
const EXTENSOES = ['png', 'svg', 'webp'];

// Cores (círculo no lugar do escudo) de alguns times; os outros ficam cinza
const CORES = {
  'São Paulo':['#d7141a','#111'],'Corinthians':['#111','#888'],'Palmeiras':['#006437','#0b8a4e'],'Santos':['#111','#9a9a9a'],
  'Portuguesa':['#d7141a','#0a7a3b'],'Flamengo':['#c8102e','#111'],'Fluminense':['#7a1f3d','#0b6b3a'],'Vasco da Gama':['#111','#9a9a9a'],
  'Botafogo-RJ':['#111','#9a9a9a'],'Grêmio':['#0d80bf','#111'],'Internacional-RS':['#c8102e','#e05a5a'],'Cruzeiro':['#1a3c9e','#4b6fd6'],
  'Atlético-MG':['#111','#9a9a9a'],'Atlético-PR':['#c8102e','#111'],'Guarani-SP':['#0b7a3b','#fff'],'Ponte Preta':['#111','#9a9a9a'],
  'Bahia':['#1a5fb4','#d7141a'],'Coritiba':['#00544e','#9a9a9a'],'Mirassol':['#f2c200','#0a7a3b'],'Juventus':['#7a1f3d','#fff'],
  'Red Bull Bragantino':['#d7141a','#13294b'],'Palestra Itália':['#006437','#d7141a'],'Boca Juniors':['#123c8c','#f2c200']
};
const BANDEIRA = {URU:'🇺🇾',CHI:'🇨🇱',COL:'🇨🇴',BOL:'🇧🇴',ARG:'🇦🇷',PAR:'🇵🇾',PER:'🇵🇪',EQU:'🇪🇨',VEN:'🇻🇪',MEX:'🇲🇽',
  POR:'🇵🇹',ESP:'🇪🇸',ITA:'🇮🇹',FRA:'🇫🇷',ALE:'🇩🇪',ING:'🇬🇧',HOL:'🇳🇱',JAP:'🇯🇵',EUA:'🇺🇸',USA:'🇺🇸',CHN:'🇨🇳',ARA:'🇸🇦',
  EGI:'🇪🇬',MAR:'🇲🇦',SUI:'🇨🇭',BEL:'🇧🇪',AUT:'🇦🇹',HUN:'🇭🇺',TCH:'🇨🇿',IUG:'🇷🇸',URS:'🇷🇺',RUS:'🇷🇺',GRE:'🇬🇷',TUR:'🇹🇷',
  COS:'🇨🇷',GUA:'🇬🇹',HON:'🇭🇳',ANG:'🇦🇴',NIG:'🇳🇬',CAM:'🇨🇲',AUS:'🇦🇺',COR:'🇰🇷',ISR:'🇮🇱',ESC:'🏴',IRL:'🇮🇪',SUE:'🇸🇪',DIN:'🇩🇰'};
// Cor de cada competição (chip e barras)
const COMPS = [['paulista','#1d4fb8'],['brasileir','#0a7d3b'],['libertadores','#8a6d00'],['copa do brasil','#6a3db8'],
  ['sul','#c25e00'],['rio-sao paulo','#0d80bf'],['mundial','#b8860b'],['intercontinental','#b8860b'],['amistoso','#8b8580']];
const DIAS = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const VISOES = ['jogos','estatisticas','artilheiros','tecnicos','conferencia'];
// Outras abas (como Estatísticas) se registram aqui, em arquivos próprios: Visoes.nome = lista => html
const Visoes = window.Visoes = {};
const LIMITE_BUSCA = 150;

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const semAcento = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const dataBR = iso => iso.slice(8,10) + '/' + iso.slice(5,7) + '/' + iso.slice(0,4);
const pct = c => c.J ? Math.round((c.V*3 + c.E) / (c.J*3) * 100) : 0;
const corComp = c => (COMPS.find(([k]) => semAcento(c).includes(k)) || [,'#6b6662'])[1];

// "Brasileiro - 1ª Fase - Grupo B" -> "Brasileiro"; "Copa Do Brasil" -> "Copa do Brasil"
const nomesComp = {};
function compBase(c){
  let s = c.split(/\s+[-–]\s+/)[0].replace(/\(\d{4}\)/,'').replace(/\s+\d+\s*[ºª°]?\s*(turno|fase).*$/i,'').trim();
  const k = semAcento(s);
  return nomesComp[k] ??= s.replace(/ Do /g,' do ').replace(/ Da /g,' da ').replace(/ De /g,' de ');
}

// Time: nome para mostrar, estado ou bandeira, sigla e cores
const cacheTimes = {};
function time(nome){
  if (cacheTimes[nome]) return cacheTimes[nome];
  let curto = nome, uf = '', band = '';
  const m = nome.match(/^(.*?)-([A-Z]{2,3})$/);
  if (m) { curto = m[1]; if (BANDEIRA[m[2]] || m[2].length === 3) band = BANDEIRA[m[2]] || m[2]; else uf = m[2]; }
  const palavras = semAcento(curto).replace(/[^a-z0-9 ]/g,'').split(' ').filter(p => p.length > 2 || /\d/.test(p));
  const sigla = (palavras.length > 1 ? palavras.slice(0,3).map(p => p[0]).join('') : (palavras[0] || curto).slice(0,3)).toUpperCase();
  const cor = CORES[nome] || CORES[curto] || ['#7a7570','#4a4642'];
  const arquivo = s => semAcento(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  // Nomes de arquivo aceitos para o escudo, na ordem: "boston-river-uru", "boston-river", "bostonriver"
  const cands = [...new Set([arquivo(nome), arquivo(curto), arquivo(curto).replace(/-/g,'')])];
  return cacheTimes[nome] = {nome, curto, uf, band, sigla, c1:cor[0], c2:cor[1], arq:cands[0], cands};
}
const SP = time('São Paulo');

// "Calleri (2)" -> {nome:"Calleri", qtd:2} ; "Matheuzinho ©" -> gol contra
// Gol contra pode ser escrito "Fulano ©", "Fulano (GC)" ou "Fulano (c)"
function gol(s){
  const gc = /©|\((gc|c)\)/i.test(s), q = s.match(/\((\d+)\)/);
  return {nome:s.replace(/©|\((gc|c)\)|\(\d+\)/gi,'').trim(), qtd:q ? +q[1] : 1, gc};
}

// Prepara os jogos para a tela
let jogos = [], anos = [], porAno = {};
function preparar(lista){
  jogos = lista.map(j => {
    const res = j.gp === null || j.gc === null ? 'S' : j.gp > j.gc ? 'V' : j.gp < j.gc ? 'D' : 'E';
    const o = {...j, dom:'j-' + j.id, ano:+j.d.slice(0,4), mes:+j.d.slice(5,7) - 1, res, cb:compBase(j.c), adv:time(j.a),
      golsSP:j.g.map((s,i) => ({...gol(s), min:(j.gt || [])[i] || ''})), golsAdv:j.s.map((s,i) => ({...gol(s), min:(j.st || [])[i] || ''}))};
    o.busca = semAcento([j.a, j.e, j.l, j.c, j.t, j.k, j.o, ...j.g, ...j.s, ...(j.bp || []).map(b => b.n), ...(j.ba || []).map(b => b.n)].join(' '));
    return o;
  });
  porAno = {};
  for (const j of jogos) (porAno[j.ano] ??= []).push(j);
  anos = Object.keys(porAno).map(Number).sort((a,b) => a - b);
}

function campanha(lista){
  const c = {J:0,V:0,E:0,D:0,GP:0,GC:0};
  for (const j of lista) { if (j.res === 'S') continue; c.J++; c[j.res]++; c.GP += j.gp; c.GC += j.gc; }
  c.ap = pct(c);
  return c;
}

// ---------- Estado da tela ----------
let abertos = false;
let est = {ano:null, visao:'jogos', escopo:'ano', busca:'', comp:'', mando:'', res:'', recentes:false, mostrar:LIMITE_BUSCA};
try { Object.assign(est, JSON.parse(localStorage.getItem(CHAVE + '-tela')) || {}); } catch {}
est.busca = ''; est.mostrar = LIMITE_BUSCA;
const salvarTela = () => { try { localStorage.setItem(CHAVE + '-tela', JSON.stringify({ano:est.ano, escopo:est.escopo, recentes:est.recentes})); } catch {} };

// Jogos que entram na tela atual
function base(){
  if (est.visao === 'jogos') return est.busca || est.escopo === 'tudo' ? jogos : (porAno[est.ano] || []);
  return est.escopo === 'tudo' ? jogos : (porAno[est.ano] || []);
}
function passa(j){
  if (est.comp && j.cb !== est.comp) return false;
  if (est.visao !== 'jogos') return true;
  if (est.mando && j.m !== est.mando) return false;
  if (est.res && j.res !== est.res) return false;
  if (est.busca) return semAcento(est.busca).split(/\s+/).every(p => j.busca.includes(p));
  return true;
}

// ---------- Temporadas ----------
function desenharTemporadas(){
  const dec = Math.floor(est.ano / 10) * 10;
  const decadas = [...new Set(anos.map(a => Math.floor(a / 10) * 10))];
  $('decadas').innerHTML = decadas.map(d => `<button data-dec="${d}" aria-pressed="${d === dec}">${String(d).slice(2)}'s</button>`).join('');
  // Com uma década só, a fileira de décadas não ajuda: fica só a dos anos
  $('decadas').hidden = decadas.length < 2;
  let h = '';
  for (let a = dec; a < dec + 10; a++) {
    const tem = porAno[a];
    if (!tem && (a < anos[0] || a > anos.at(-1))) continue;
    h += `<button data-ano="${a}" aria-pressed="${a === est.ano && est.escopo !== 'tudo' && !est.busca}" ${tem ? '' : 'disabled title="Nenhum jogo cadastrado"'}>${a}</button>`;
  }
  // "Total": todas as temporadas juntas (o mesmo que "Toda a história" nas outras abas)
  h += `<button data-ano="total" class="total" aria-pressed="${est.escopo === 'tudo' && !est.busca}" title="Todas as temporadas somadas">Total</button>`;
  $('anos').innerHTML = h;
  // Mostra a década escolhida na fileira de décadas (só rolagem lateral: a página não pode pular)
  const fila = $('decadas'), sel = fila.querySelector('[aria-pressed=true]');
  if (sel && !fila.hidden) fila.scrollLeft = sel.offsetLeft - fila.offsetLeft - (fila.clientWidth - sel.offsetWidth) / 2;
}
$('decadas').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = +b.dataset.dec;
  est.ano = anos.filter(a => a >= d && a < d + 10).at(-1); est.escopo = 'ano';
  limparBusca(); desenhar();
});
$('anos').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.ano === 'total') est.escopo = 'tudo';
  else { est.ano = +b.dataset.ano; est.escopo = 'ano'; }
  limparBusca(); desenhar();
});
function limparBusca(){ est.busca = ''; $('busca').value = ''; est.mostrar = LIMITE_BUSCA; salvarTela(); }

// ---------- Aba Jogos ----------
// Sem logo na pasta: escudo desenhado com as cores do time e a sigla
const circulo = t => `<span class="esc" style="background:linear-gradient(135deg,${t.c1} 50%,${t.c2} 50%)" aria-hidden="true">${esc(t.sigla)}</span>`;
const semImagem = new Set();
const achado = {};   // time -> arquivo de escudo que funcionou (para não procurar de novo)
const tentativas = t => t.cands.flatMap(c => EXTENSOES.map(x => PASTA_ESCUDOS + c + '.' + x));
// Ordem do escudo: o que foi posto só neste jogo → o enviado para o time (Banco.escudos) → arquivo da pasta escudos/ → sigla
const escudo = (t, proprio) => {
  const img = proprio || Banco.escudos?.[t.nome];
  if (img) return `<img class="esc" alt="" src="${esc(img)}">`;
  return semImagem.has(t.arq) ? circulo(t)
    : `<img class="esc" alt="" loading="lazy" src="${achado[t.arq] || tentativas(t)[0]}" data-i="0" data-time="${esc(t.nome)}">`;
};
// Escudo não encontrado: tenta o próximo nome/extensão; sem nenhum, troca pelo escudo desenhado com a sigla
document.addEventListener('error', e => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement) || !img.classList.contains('esc')) return;
  const t = time(img.dataset.time), lista = tentativas(t), i = +img.dataset.i + 1;
  if (i < lista.length) { img.dataset.i = i; img.src = lista[i]; return; }
  semImagem.add(t.arq);
  const tmp = document.createElement('span'); tmp.innerHTML = circulo(t);
  img.replaceWith(tmp.firstChild);
}, true);
document.addEventListener('load', e => {
  const img = e.target;
  if (img instanceof HTMLImageElement && img.classList.contains('esc') && img.dataset.time) achado[time(img.dataset.time).arq] = img.getAttribute('src');
}, true);

const nomeTime = (t, casa) => `<span class="nome${casa ? ' casa' : ''}">${esc(t.curto)}${t.uf || t.band ? `<small>${esc(t.uf || t.band)}</small>` : ''}</span>`;
const NOME_RES = {V:'Vitória',E:'Empate',D:'Derrota',S:'Sem placar'};

// Autores dos gols de um lado. Mandante: "Calleri ⚽"; visitante: "⚽ Calleri" (espelhado)
function listaGols(gols, total, lado){
  const soma = gols.reduce((s,g) => s + g.qtd, 0);
  if (!gols.length) return `<ul class="${lado}">${total ? `<li class="nada">${total} gol${total > 1 ? 's' : ''} sem autor</li>` : ''}</ul>`;
  const bola = q => `<span class="bola" aria-label="${q} gol${q > 1 ? 's' : ''}">${q > 3 ? '⚽×' + q : '⚽'.repeat(q)}</span>`;
  const itens = gols.map(g => {
    const nome = esc(g.nome) + (g.gc ? ' <span class="gc">(GC)</span>' : '') + (g.min ? ` <span class="min">${esc(g.min)}</span>` : '');
    return `<li>${lado === 'casa' ? nome + bola(g.qtd) : bola(g.qtd) + nome}</li>`;
  }).join('');
  return `<ul class="${lado}">${itens}${total > soma ? `<li class="falta">+${total - soma} sem autor</li>` : ''}</ul>`;
}

// Disputa de pênaltis: bolinhas ✓/✗, série a série com o placar andando, e aproveitamento
function disputa(j, A, B, ba, bb, pa, pb){
  if (!ba.length && !bb.length) return '';
  const nome = t => esc(t === SP ? 'São Paulo' : t.curto);
  const bolas = l => l.map(b => `<i class="${b.ok ? 'ok' : 'erro'}" title="${esc(b.n)}: ${b.ok ? 'convertido' : 'perdido'}">${b.ok ? '✓' : '✗'}</i>`).join('');
  let a = 0, b = 0;
  const linhas = Array.from({length: Math.max(ba.length, bb.length)}, (_, i) => {
    const x = ba[i], y = bb[i];
    if (x?.ok) a++; if (y?.ok) b++;
    const cel = k => k ? `<span class="${k.ok ? 'ok' : 'erro'}">${esc(k.n)} <small>${k.ok ? 'convertido' : 'perdido'}</small></span>` : '<span></span>';
    return `<div class="serie"><b>${i + 1}ª</b>${cel(x)}<span class="pl">${a} × ${b}</span>${cel(y)}</div>`;
  }).join('');
  const ap = l => l.length ? Math.round(100 * l.filter(k => k.ok).length / l.length) + '%' : '–';
  const venceu = pa > pb ? A : pb > pa ? B : null;
  return `<div class="pens">
    <div class="pens-top"><span>${nome(A)} <span class="bolas">${bolas(ba)}</span></span><b>Pênaltis ${pa ?? a} × ${pb ?? b}</b><span><span class="bolas">${bolas(bb)}</span> ${nome(B)}</span></div>
    ${linhas}
    <div class="serie ap"><b></b><span>Aproveitamento ${ap(ba)}</span><span class="pl"></span><span>Aproveitamento ${ap(bb)}</span></div>
    ${venceu ? `<p class="classif">${nome(venceu)} venceu nos pênaltis</p>` : ''}
  </div>`;
}

function cartao(j){
  const fora = j.m === 'F';
  const [A, B] = fora ? [j.adv, SP] : [SP, j.adv];
  const [ga, gb] = fora ? [j.gc, j.gp] : [j.gp, j.gc];
  const [la, lb] = fora ? [j.golsAdv, j.golsSP] : [j.golsSP, j.golsAdv];
  const [pa, pb] = fora ? [j.pc, j.pp] : [j.pp, j.pc];
  const [ba, bb] = fora ? [j.ba || [], j.bp || []] : [j.bp || [], j.ba || []];
  const [ea, eb] = fora ? [j.esc, null] : [null, j.esc];
  const dt = new Date(j.ano, j.mes, +j.d.slice(8,10));
  const pen = pa !== null && pb !== null ? `<small>pênaltis ${pa} × ${pb}</small>` : '';
  const placar = j.res === 'S' ? '<div class="placar vazio">sem placar</div>' : `<div class="placar">${ga}<i>×</i>${gb}${pen}</div>`;
  const local = [j.e, j.l].filter(Boolean).join(' · ');
  return `<details class="jogo ${j.res}" id="${esc(j.dom)}" data-id="${esc(j.id)}">
  <summary>
    <div class="meta"><span>${j.e ? `<b>${esc(j.e)}</b> · ` : ''}${DIAS[dt.getDay()]}, ${dataBR(j.d)}</span>
      <span class="dir"><span class="comp" title="${esc(j.c)}"><span class="cor" style="background:${corComp(j.c)}"></span><span class="txt">${esc(j.c)}</span></span><span class="rb ${j.res}" title="${NOME_RES[j.res]}" aria-label="${NOME_RES[j.res]}">${j.res === 'S' ? '?' : j.res}</span><span class="seta" aria-hidden="true">▾</span></span></div>
    <div class="linha">
      <div class="time casa">${nomeTime(A, true)}${escudo(A, ea)}</div>
      ${placar}
      <div class="time">${escudo(B, eb)}${nomeTime(B, false)}</div>
    </div>
  </summary>
  <div class="gols">${listaGols(la, ga, 'casa')}${listaGols(lb, gb, 'fora')}</div>
  ${disputa(j, A, B, ba, bb, pa, pb)}
  ${j.o ? `<p class="obs">${esc(j.o).replace(/\n/g, '<br>')}</p>` : ''}
  <div class="extra">${[
    j.t && `<span>Técnico: <b>${esc(j.t)}</b></span>`,
    j.k && `<span>Goleiro: <b>${esc(j.k)}</b></span>`,
    j.m && `<span>${j.m === 'C' ? 'Em casa' : 'Fora'}</span>`,
    local && `<span>${esc(local)}</span>`,
    Banco.podeEditar() && `<button class="bt-ed" data-editar="${esc(j.id)}">✏️ Editar</button>`
  ].filter(Boolean).join('')}</div>
</details>`;
}

// Revisão da temporada (dados/revisao.js): compara os jogos cadastrados com a RSSSF
function conferir(ano){
  const r = window.REVISAO?.[ano]; if (!r) return null;
  const c = campanha(porAno[ano] || []);
  const site = [c.J, c.V, c.E, c.D, c.GP, c.GC];
  return {site, rsssf: r.rsssf, ok: !!r.rsssf && site.every((n, i) => n === r.rsssf[i]), notas: r.notas || []};
}
const camposCamp = ['jogos', 'vitórias', 'empates', 'derrotas', 'gols pró', 'gols contra'];
function difTexto(x){
  if (!x.rsssf) return 'sem número da RSSSF para comparar';
  const d = x.site.map((n, i) => n - x.rsssf[i]).map((n, i) => n ? `${n > 0 ? '+' : ''}${n} ${camposCamp[i]}` : '').filter(Boolean);
  return d.length ? d.join(', ') : 'igual';
}
function caixaRevisao(ano){
  const x = conferir(ano); if (!x) return '';
  const nObs = (porAno[ano] || []).filter(j => j.o).length;
  return `<details class="revisao"><summary><span class="${x.ok ? 'ok' : 'dif'}">${x.ok ? '✔' : '⚠'}</span> Revisão ${ano}: ${x.ok ? 'confere com a RSSSF' : 'difere da RSSSF (' + esc(difTexto(x)) + ')'}${nObs ? ` · ${nObs} jogo${nObs > 1 ? 's' : ''} com observação` : ''}</summary>
    <ul>${x.rsssf ? `<li>Site: ${x.site.slice(0,4).join('-')} · ${x.site[4]}–${x.site[5]} &nbsp;|&nbsp; RSSSF: ${x.rsssf.slice(0,4).join('-')} · ${x.rsssf[4]}–${x.rsssf[5]} <small>(J-V-E-D · gols)</small></li>` : ''}${x.notas.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
    <a href="#conferencia">Ver a conferência de todas as temporadas</a></details>`;
}

const mesesFechados = new Set(), mesesAbertos = new Set();   // escolhas de recolher/abrir feitas na tela
function htmlJogos(vis){
  const caixa = !est.busca && est.escopo !== 'tudo' ? caixaRevisao(est.ano) : '';
  if (!vis.length) return caixa + '<p class="vazio-lista">Nenhum jogo com esses filtros.</p>';
  return caixa + htmlMeses(vis);
}
function htmlMeses(vis){
  let ord = est.recentes ? [...vis].reverse() : vis;
  const corte = (est.busca || est.escopo === 'tudo') && ord.length > est.mostrar;
  if (corte) ord = ord.slice(0, est.mostrar);
  const grupos = [];
  for (const j of ord) {
    const k = est.busca ? String(j.ano) : MESES[j.mes] + ' ' + j.ano;
    if (!grupos.length || grupos.at(-1).k !== k) grupos.push({k, js:[]});
    grupos.at(-1).js.push(j);
  }
  return grupos.map(g => {
    const m = campanha(g.js);
    // Cada mês pode ser recolhido clicando no título. Em "Total" os meses começam recolhidos.
    const fechado = mesesAbertos.has(g.k) ? false : mesesFechados.has(g.k) || (est.escopo === 'tudo' && !est.busca);
    return `<section class="mes${fechado ? ' fechado' : ''}" data-k="${esc(g.k)}"><h2><button type="button" class="mes-bt" aria-expanded="${!fechado}">`
      + `<span><span class="seta-mes" aria-hidden="true">▾</span>${g.k}</span><small>${g.js.length} jogo${g.js.length > 1 ? 's' : ''} · ${m.V}V ${m.E}E ${m.D}D · ${m.GP}–${m.GC}</small></button></h2>`
      + `<div class="mes-jogos">${g.js.map(cartao).join('')}</div></section>`;
  }).join('') + (corte ? `<button class="bt mais" id="mais">Mostrar mais (${vis.length - est.mostrar} restantes)</button>` : '');
}

// ---------- Aba Artilheiros ----------
const LIMITE_RANK = 100;
let rankTodos = false;
function htmlArtilheiros(vis){
  const tab = {}; let contra = 0, total = 0, semAutor = 0;
  for (const j of vis) {
    if (j.res === 'S') continue;
    total += j.gp;
    let soma = 0;
    for (const g of j.golsSP) {
      soma += g.qtd;
      if (g.gc) { contra += g.qtd; continue; }
      const a = tab[g.nome] ??= {nome:g.nome, tot:0, jogos:0, comp:{}, de:j.ano, ate:j.ano};
      a.tot += g.qtd; a.jogos++; a.comp[j.cb] = (a.comp[j.cb] || 0) + g.qtd; a.ate = j.ano;
    }
    if (soma < j.gp) semAutor += j.gp - soma;
  }
  const lista = Object.values(tab).sort((a,b) => b.tot - a.tot || a.nome.localeCompare(b.nome));
  if (!lista.length) return '<p class="vazio-lista">Nenhum gol registrado.</p>';
  const max = lista[0].tot, tudo = est.escopo === 'tudo';
  const usados = new Set();
  let pos = 0, ant = null;
  const mostrados = rankTodos ? lista : lista.slice(0, LIMITE_RANK);
  const linhas = mostrados.map((a, i) => {
    if (a.tot !== ant) { pos = i + 1; ant = a.tot; }
    const partes = Object.entries(a.comp).sort((x,y) => y[1] - x[1]);
    partes.forEach(([c]) => usados.add(c));
    const barra = partes.map(([c,n]) => `<i style="width:${n/max*100}%;background:${corComp(c)}" title="${esc(c)}: ${n}"></i>`).join('');
    const det = partes.slice(0,4).map(([c,n]) => `${esc(c)} ${n}`).join(' · ') + (partes.length > 4 ? ' · …' : '');
    return `<div class="l"><span class="pos">${pos}º</span><span class="n">${esc(a.nome)}</span><span class="tot">${a.tot}</span>
      <span class="bar" style="grid-row:2">${barra}</span>
      <span class="det">${det} · ${a.jogos} jogo${a.jogos > 1 ? 's' : ''} com gol${tudo ? ` · ${a.de === a.ate ? a.de : a.de + '–' + a.ate}` : ''}</span></div>`;
  }).join('');
  const notas = [`${total} gols`];
  if (contra) notas.push(`${contra} contra a favor`);
  if (semAutor) notas.push(`${semAutor} sem autor informado`);
  const legenda = [...usados].slice(0, 12).map(c => `<span style="--c:${corComp(c)}">${esc(c)}</span>`).join('');
  return `<h2>Artilharia ${tudo ? 'de todos os tempos' : est.ano}<small>${notas.join(' · ')}</small></h2>
    <div class="legenda">${legenda}</div><div class="rank">${linhas}</div>
    ${lista.length > LIMITE_RANK && !rankTodos ? `<button class="bt mais" id="rank-todos">Ver todos os ${lista.length} artilheiros</button>` : ''}`;
}

// ---------- Aba Técnicos ----------
function htmlTecnicos(vis){
  const grupos = {};
  for (const j of vis) if (j.t) (grupos[j.t] ??= []).push(j);
  const nomes = Object.keys(grupos);
  if (!nomes.length) return '<p class="vazio-lista">Nenhum técnico registrado.</p>';
  const tudo = est.escopo === 'tudo';
  // Na temporada: ordem em que comandaram. Na história: quem mais comandou primeiro.
  nomes.sort(tudo ? (a,b) => grupos[b].length - grupos[a].length : (a,b) => grupos[a][0].d < grupos[b][0].d ? -1 : 1);
  return `<h2>Técnicos ${tudo ? 'de todos os tempos' : est.ano}<small>${tudo ? 'ordenados por número de jogos' : 'na ordem em que comandaram o time'}</small></h2><div class="tecs">` + nomes.map(t => {
    const js = grupos[t], c = campanha(js);
    const w = k => c.J ? c[k] / c.J * 100 : 0;
    const per = tudo ? ([...new Set([js[0].ano, js.at(-1).ano])].join(' a ')) : `${dataBR(js[0].d).slice(0,5)} a ${dataBR(js.at(-1).d).slice(0,5)}`;
    const saldo = c.GP - c.GC;
    return `<article class="tec">
      <h3>${esc(t)}</h3><div class="per">${per}</div>
      <div class="ap">${c.ap}% <small>de aproveitamento</small></div>
      <div class="bar" title="${c.V}V ${c.E}E ${c.D}D"><i style="width:${w('V')}%;background:var(--v)"></i><i style="width:${w('E')}%;background:var(--e)"></i><i style="width:${w('D')}%;background:var(--d)"></i></div>
      <dl><div><dt>Jogos</dt><dd>${c.J}</dd></div><div><dt>Vitórias</dt><dd>${c.V}</dd></div><div><dt>Empates</dt><dd>${c.E}</dd></div><div><dt>Derrotas</dt><dd>${c.D}</dd></div></dl>
      <div class="gols-t">Gols ${c.GP} pró, ${c.GC} contra (saldo ${saldo >= 0 ? '+' : ''}${saldo})</div>
    </article>`;
  }).join('') + '</div>';
}

// ---------- Desenho geral ----------
function atualizarCompeticoes(lista){
  const cont = {};
  for (const j of lista) cont[j.cb] = (cont[j.cb] || 0) + 1;
  const comps = Object.keys(cont).sort((a,b) => cont[b] - cont[a]);
  if (est.comp && !comps.includes(est.comp)) est.comp = '';
  $('comp').innerHTML = '<option value="">Todas as competições</option>' + comps.map(c => `<option value="${esc(c)}">${esc(c)} (${cont[c]})</option>`).join('');
  $('comp').value = est.comp;
}

// No "Total": no lugar dos quadradinhos, uma etiqueta por temporada (clique para abrir o ano)
// Começa com as temporadas mais recentes; o botão abre todas (a parte de cima da página cresce)
const ANOS_FECHADO = 12;
let anosAbertos = false;
function resumoAnos(vis){
  if (est.busca) return '';
  const por = {};
  for (const j of vis) (por[j.ano] ??= []).push(j);
  const lista = Object.keys(por).sort((a,b) => b - a);
  const mostra = anosAbertos ? lista : lista.slice(0, ANOS_FECHADO);
  const chips = mostra.map(a => {
    const c = campanha(por[a]), r = conferir(a);
    const marca = r ? `<span class="rev ${r.ok ? 'ok' : 'dif'}" title="${r.ok ? 'Confere com a RSSSF' : 'Difere da RSSSF: ' + esc(difTexto(r))}">${r.ok ? '✔' : '⚠'}</span>` : '';
    return `<button type="button" class="ano-res" data-ano="${a}" title="Abrir a temporada ${a}"><b>${a}</b> <span class="ved">${c.V}V ${c.E}E ${c.D}D · </span>${c.ap}%${marca}</button>`;
  }).join('');
  const bt = lista.length > ANOS_FECHADO
    ? `<button type="button" class="ano-res mais-anos" aria-expanded="${anosAbertos}">${anosAbertos ? 'Mostrar menos ▴' : `Todas as ${lista.length} temporadas ▾`}</button>` : '';
  return chips + bt;
}

function desenhar(){
  document.querySelector('.temporadas').hidden = !jogos.length;
  if (!jogos.length) { desenharVazio(); return; }
  if (!porAno[est.ano]) est.ano = anos.at(-1);
  const b = base();
  atualizarCompeticoes(b);
  const vis = b.filter(passa);
  const c = campanha(vis);
  const tudo = !!est.busca || est.escopo === 'tudo';
  $('sub').textContent = tudo
    ? (est.busca ? `Busca por “${est.busca}” em ${anos[0]}–${anos.at(-1)} · ${vis.length} jogos` : `Toda a história · ${anos[0]}–${anos.at(-1)} · ${vis.length} jogos`)
    : `Temporada ${est.ano} · ${vis.length} jogo${vis.length === 1 ? '' : 's'}${est.comp ? ' · ' + est.comp : ''}`;
  $('resumo').innerHTML = [[c.J,'jogos'],[c.V,'vitórias'],[c.E,'empates'],[c.D,'derrotas'],[`${c.GP.toLocaleString('pt-BR')}–${c.GC.toLocaleString('pt-BR')}`,'gols'],[c.ap + '%','aproveitamento']]
    .map(([n,l]) => `<div><span class="num">${typeof n === 'number' ? n.toLocaleString('pt-BR') : n}</span><small>${l}</small></div>`).join('');
  const cor = {V:'var(--v)',E:'#8b8580',D:'var(--red)',S:'#444'};
  $('forma').classList.toggle('todos-anos', tudo);
  $('forma').innerHTML = tudo ? resumoAnos(vis) : vis.map(j => `<a href="#jogos" data-id="${esc(j.dom)}" style="background:${cor[j.res]}" title="${dataBR(j.d)} · ${esc(j.adv.curto)} ${j.res === 'S' ? '(sem placar)' : j.gp + '–' + j.gc}"></a>`).join('');

  for (const a of document.querySelectorAll('.abas a')) {
    if (a.getAttribute('href') === '#' + est.visao) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
  }
  for (const el of document.querySelectorAll('.so-jogos')) el.hidden = est.visao !== 'jogos';
  $('novo').hidden = est.visao !== 'jogos' || !Banco.podeEditar();
  $('comp').hidden = false;
  window.Editar?.atualizarRodape();
  for (const el of document.querySelectorAll('.so-stats')) el.hidden = est.visao === 'jogos';
  for (const x of $('escopo').children) x.setAttribute('aria-pressed', x.dataset.v === est.escopo);
  $('ordem').textContent = est.recentes ? '↓ Recentes' : '↑ Antigos';
  $('ordem').title = est.recentes ? 'Mais recentes primeiro (clique para inverter)' : 'Mais antigos primeiro (clique para inverter)';
  // A lista foi redesenhada fechada: o botão volta a "Abrir todos"
  abertos = false; $('abrir').textContent = '⊕ Abrir';
  desenharTemporadas();

  $('lista').innerHTML = est.visao === 'artilheiros' ? htmlArtilheiros(vis) : est.visao === 'tecnicos' ? htmlTecnicos(vis)
    : Visoes[est.visao] ? Visoes[est.visao](vis) : htmlJogos(vis);
}

// Base vazia: convite para cadastrar o primeiro jogo
function desenharVazio(){
  $('sub').textContent = 'Nenhum jogo cadastrado ainda';
  $('resumo').innerHTML = ''; $('forma').innerHTML = '';
  for (const el of document.querySelectorAll('.so-jogos, .so-stats')) el.hidden = true;
  $('comp').hidden = true;
  $('novo').hidden = !Banco.podeEditar();
  $('lista').innerHTML = `<div class="vazio-lista"><p>Comece cadastrando o primeiro jogo.</p>${Banco.podeEditar()
    ? '<button class="bt novo" data-novo>＋ Adicionar o primeiro jogo</button>'
    : '<p>Entre com a sua conta (no fim da página) para adicionar jogos.</p>'}</div>`;
  window.Editar?.atualizarRodape();
}

function rota(){
  const h = location.hash.slice(1);
  est.visao = VISOES.includes(h) ? h : 'jogos';
  rankTodos = false;
  desenhar();
  const topo = $('lista').getBoundingClientRect().top + scrollY - 140;
  if (scrollY > topo) scrollTo(0, Math.max(0, topo));
}
window.addEventListener('hashchange', rota);

// ---------- Eventos ----------
let espera;
$('busca').addEventListener('input', e => {
  clearTimeout(espera);
  espera = setTimeout(() => { est.busca = e.target.value.trim(); est.mostrar = LIMITE_BUSCA; desenhar(); }, 200);
});
$('comp').addEventListener('change', e => { est.comp = e.target.value; desenhar(); });
for (const id of ['mando','res','escopo']) {
  $(id).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    est[id] = b.dataset.v;
    for (const x of e.currentTarget.children) x.setAttribute('aria-pressed', x === b);
    rankTodos = false; salvarTela(); desenhar();
  });
}
$('ordem').addEventListener('click', () => { est.recentes = !est.recentes; salvarTela(); desenhar(); });
$('abrir').addEventListener('click', e => {
  abertos = !abertos;
  document.querySelectorAll('details.jogo').forEach(d => d.open = abertos);
  if (abertos) document.querySelectorAll('.mes.fechado').forEach(m => { m.classList.remove('fechado'); m.querySelector('.mes-bt').setAttribute('aria-expanded', true); mesesAbertos.add(m.dataset.k); mesesFechados.delete(m.dataset.k); });
  e.target.textContent = abertos ? '⊖ Fechar' : '⊕ Abrir';
});
$('lista').addEventListener('click', e => {
  const mb = e.target.closest('.mes-bt');
  if (mb) {
    const sec = mb.closest('.mes'), k = sec.dataset.k, fechar = !sec.classList.contains('fechado');
    sec.classList.toggle('fechado', fechar); mb.setAttribute('aria-expanded', !fechar);
    (fechar ? mesesFechados : mesesAbertos).add(k); (fechar ? mesesAbertos : mesesFechados).delete(k);
    return;
  }
  if (e.target.id === 'mais') { est.mostrar += LIMITE_BUSCA; desenhar(); }
  if (e.target.id === 'rank-todos') { rankTodos = true; desenhar(); }
});
// Clicar num quadradinho da sequência vai para a aba Jogos e abre o jogo
$('forma').addEventListener('click', e => {
  if (e.target.closest('.mais-anos')) { anosAbertos = !anosAbertos; desenhar(); return; }
  const ano = e.target.closest('.ano-res');
  if (ano) { est.ano = +ano.dataset.ano; est.escopo = 'ano'; limparBusca(); desenhar(); return; }
  const a = e.target.closest('a'); if (!a) return;
  e.preventDefault();
  if (est.visao !== 'jogos') { history.replaceState(null, '', '#jogos'); est.visao = 'jogos'; desenhar(); }
  const d = $(a.dataset.id);
  if (d) { d.closest('.mes')?.classList.remove('fechado'); d.open = true; d.scrollIntoView({behavior:'smooth', block:'start'}); }
});

// ---------- Ligação com o resto do site ----------
window.App = {
  desenhar,
  // Recarrega a lista vinda do banco e redesenha, mantendo a temporada escolhida
  recarregar() { preparar(Banco.lista); desenhar(); },
  // Nome do arquivo do escudo de um time (sem extensão), ex.: "Guarani-SP" -> "guarani-sp"
  arquivoEscudo: nome => time(nome).arq,
  arquivosEscudo: nome => time(nome).cands,
  pastaEscudos: PASTA_ESCUDOS,
  irPara(jogo) {
    est.ano = +jogo.d.slice(0,4); limparBusca();
    if (est.visao !== 'jogos') { history.replaceState(null, '', '#jogos'); est.visao = 'jogos'; }
    desenhar();
    const d = $('j-' + jogo.id);
    if (d) { d.closest('.mes')?.classList.remove('fechado'); d.open = true; d.scrollIntoView({behavior:'smooth', block:'center'}); }
  },
  // Ferramentas para as outras abas e para o Arrumar dados
  util: {esc, semAcento, dataBR, corComp, compBase, campanha, time, escudo, gol, MESES, conferir, difTexto, cartao,
    get est() { return est; }, get jogos() { return jogos; }, get anos() { return anos; }},
  nomes() {
    const conta = campo => { const c = {}; for (const j of jogos) for (const v of [].concat(campo(j))) if (v) c[v] = (c[v] || 0) + 1; return Object.keys(c).sort((a,b) => c[b] - c[a]); };
    return {times: conta(j => j.a), comps: conta(j => j.c), tecnicos: conta(j => j.t), estadios: conta(j => j.e), locais: conta(j => j.l),
      jogadores: conta(j => j.g.map(s => gol(s).nome)), goleiros: conta(j => j.k)};
  }
};

// ---------- Início ----------
est.visao = VISOES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'jogos';
// Começa depois que todos os arquivos js/ carregaram (as outras abas precisam estar registradas)
document.addEventListener('DOMContentLoaded', () => Banco.iniciar(() => App.recarregar()));
}
