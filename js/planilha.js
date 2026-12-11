// Lê as planilhas de jogos do São Paulo e transforma cada linha num jogo.
// Funciona no navegador (botão "Carregar planilha") e no Node (gerar-dados.js).
//
// Aceita os formatos que existem nas suas planilhas: cada aba tem uma linha de títulos
// com "Data", "Competição", "São Paulo", "Adversário", "Gols" e "Técnico"; o resto é
// descoberto pela posição dessas colunas. Abas sem a palavra "Data" (como o resumo
// ano a ano) são ignoradas.

(function (raiz) {

// Nomes diferentes para o mesmo time. Escreva aqui: 'como está na planilha': 'nome que deve aparecer'.
const APELIDOS = {
  'Atlético Mineiro': 'Atlético-MG',
  'Flamengo-RJ': 'Flamengo',
  'Fluminense-RJ': 'Fluminense',
  'Botafogo': 'Botafogo-RJ',
  'Internacional': 'Internacional-RS',
  'Sport': 'Sport Recife-PE'
};

// Times que têm o mesmo nome de outro, mas são clubes diferentes: nunca juntar
const NAO_JUNTAR = ['Palestra Itália-PR', 'Sport-MG'];

const txt = v => (v == null ? '' : String(v)).replace(/ /g, ' ').trim();
const semAcento = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function dataISO(v) {
  let d = null;
  if (v instanceof Date) d = v;
  else if (typeof v === 'number' && v > 1000) { const u = new Date(Math.round((v - 25569) * 864e5)); d = new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()); }
  else {
    const s = txt(v), m = s.match(/^(\d{4})-(\d{2})-(\d{2})/), b = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    if (b) d = new Date(b[3].length === 2 ? 2000 + +b[3] : +b[3], b[2] - 1, +b[1]);
  }
  if (!d || isNaN(d)) return null;
  // SheetJS às vezes devolve a data com alguns segundos de diferença do fuso: arredonda para o dia mais próximo
  const r = new Date(d.getTime() + 12 * 36e5);
  return `${r.getFullYear()}-${String(r.getMonth() + 1).padStart(2, '0')}-${String(r.getDate()).padStart(2, '0')}`;
}

// "2" -> {g:2}; "0(3)" ou "(3)0" -> {g:0, pen:3}; "?" ou vazio -> {g:null}
function placar(v) {
  if (typeof v === 'number') return {g: v, pen: null};
  const s = txt(v), n = s.match(/^\(?(\d+)?\)?\s*(\d+)\s*\(?(\d+)?\)?$/);
  if (!n) return {g: null, pen: null};
  const g = s.match(/(?:^|\))\s*(\d+)\s*(?:\(|$)/);
  const p = s.match(/\((\d+)\)/);
  return {g: g ? +g[1] : null, pen: p ? +p[1] : null};
}

// Lê uma aba (lista de linhas, cada linha uma lista de células)
function lerAba(linhas) {
  const ih = linhas.findIndex(r => r && r.some(c => txt(c).toLowerCase() === 'data'));
  if (ih < 0) return [];
  const cab = linhas[ih].map(c => semAcento(txt(c)));
  const col = nome => cab.indexOf(nome);
  const cData = col('data'), cComp = col('competicao'), cSP = col('sao paulo'), cAdv = col('adversario');
  const cGols = col('gols'), cTec = col('tecnico'), cGoleiro = col('goleiro'), cSofr = col('gols sofridos');
  if (cData < 0 || cSP < 0 || cAdv < 0) return [];
  const cEst = col('estadio'), cCid = col('cidade'), cUF = col('uf'), cPais = col('pais');

  // Onde terminam os gols do São Paulo e começam os sofridos
  const fimTitulos = cab.map((c, i) => c && i > cGols ? i : null).filter(i => i !== null);
  let golsFim = fimTitulos.length ? Math.min(...fimTitulos) : cGols + 7;
  let sofrIni = cSofr, sofrFim = -1;
  if (cSofr >= 0) sofrFim = (cab.findIndex((c, i) => c && i > cSofr) + 1 || cab.length + 1) - 1;
  if (cSofr < 0 && cGoleiro > cGols) { golsFim = cGols + 6; sofrIni = cGols + 6; sofrFim = cGoleiro; }
  if (sofrFim < 0 && sofrIni >= 0) sofrFim = sofrIni + 6;

  const jogos = [];
  for (const r of linhas.slice(ih + 1)) {
    if (!r) continue;
    const d = dataISO(r[cData]); if (!d) continue;
    // O título "São Paulo" às vezes fica uma coluna antes do nome (células mescladas): procura o nome na linha
    const sp = semAcento(txt(r[cSP])) === 'sao paulo' ? cSP : semAcento(txt(r[cSP + 1])) === 'sao paulo' ? cSP + 1 : cSP;
    const pp = placar(r[sp + 1]), pc = placar(r[sp + 3]);
    // Local: com títulos (Estádio, Cidade, UF, País) ou sem título entre a competição e o mando
    let estadio = '', cidade = '';
    if (cEst >= 0 || cCid >= 0) {
      estadio = txt(r[cEst]);
      cidade = [txt(r[cCid]), txt(r[cUF])].filter(Boolean).join('-');
      const pais = txt(r[cPais]);
      if (pais && semAcento(pais) !== 'brasil') cidade = cidade ? `${cidade}, ${pais}` : pais;
    } else {
      for (let i = cComp + 1; i < sp - 1; i++) {
        const v = txt(r[i]); if (!v || v === '-') continue;
        if (/-[A-Z]{2}$/.test(v) && !cidade) cidade = v; else if (!estadio) estadio = v; else if (!cidade) cidade = v;
      }
    }
    const mando = txt(r[sp - 1]).toUpperCase();
    const gols = (a, b) => a < 0 ? [] : r.slice(a, b).map(txt).filter(s => s && !/^\?+$/.test(s));
    jogos.push({
      d, c: txt(r[cComp]), e: estadio, l: cidade,
      m: mando === 'C' || mando === 'F' ? mando : '',
      gp: pp.g, gc: pc.g, pp: pp.pen, pc: pc.pen,
      a: txt(r[cAdv]),
      g: gols(cGols, golsFim), s: gols(sofrIni, sofrFim),
      t: txt(r[cTec]), k: cGoleiro >= 0 ? txt(r[cGoleiro]) : ''
    });
  }
  return jogos;
}

// Quanto um jogo tem de informação (para escolher entre dois registros do mesmo dia)
const peso = j => [j.e, j.l, j.m, j.t, j.k].filter(Boolean).length + j.g.length + j.s.length * 2 + (j.gp !== null ? 3 : 0);

// Junta os jogos de todas as abas/arquivos: um jogo por dia, ficando o mais completo
function juntar(listas) {
  const porDia = new Map();
  listas.forEach((lista, origem) => {
    for (const j of lista) {
      // Mesmo dia e mesmo placar em abas diferentes = mesmo jogo (o adversário pode estar escrito de outro jeito).
      // Dentro da mesma aba, dois jogos no mesmo dia continuam separados (ex.: o "Expressinho" de 1994).
      let k = j.gp === null ? j.d + '|' + semAcento(j.a).slice(0, 4) : `${j.d}|${j.gp}|${j.gc}`;
      const ant = porDia.get(k);
      if (ant && ant.origem === origem) { k += '|' + semAcento(j.a); }
      const ant2 = porDia.get(k);
      if (!ant2 || peso(j) >= peso(ant2.j)) porDia.set(k, {j, origem});
    }
  });
  const jogos = [...porDia.values()].map(x => x.j).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  unificarTimes(jogos);
  // Identificador de cada jogo: data + ordem no dia (1936-01-25-1). É ele que a nuvem usa para saber qual jogo foi editado.
  const noDia = {};
  for (const j of jogos) { noDia[j.d] = (noDia[j.d] || 0) + 1; j.id = j.d + '-' + noDia[j.d]; }
  return jogos;
}

// "Corinthians" e "Corinthians-SP" viram um só time. Só junta quando não há dúvida:
// se existem "Guarani", "Guarani-SP" e "Guarani-PR", eles continuam separados.
// Nomes iguais com acento ou maiúsculas diferentes ("Vasco Da Gama", "Vasco da Gama") viram o mais usado.
function unificarTimes(jogos) {
  const ap = {};
  for (const [k, v] of Object.entries(APELIDOS)) ap[semAcento(k)] = v;
  for (const j of jogos) j.a = ap[semAcento(j.a)] || j.a;
  // 1) mesma grafia sem acento/maiúsculas -> a mais usada
  const cont = {}, melhor = {};
  for (const j of jogos) { cont[j.a] = (cont[j.a] || 0) + 1; }
  for (const n of Object.keys(cont)) { const k = semAcento(n); if (!melhor[k] || cont[n] > cont[melhor[k]]) melhor[k] = n; }
  for (const j of jogos) j.a = melhor[semAcento(j.a)];
  // 2) "Nome" + um único "Nome-UF" -> "Nome"
  const grupos = {};
  for (const n of Object.values(melhor)) {
    const m = n.match(/^(.*?)-([A-Z]{2})$/);
    (grupos[semAcento(m ? m[1] : n)] ??= []).push(n);
  }
  const troca = {};
  for (const nomes of Object.values(grupos)) {
    const comUF = nomes.filter(n => /-[A-Z]{2}$/.test(n) && !NAO_JUNTAR.includes(n));
    const sem = nomes.filter(n => !/-[A-Z]{2}$/.test(n));
    if (sem.length === 1 && comUF.length === 1) troca[comUF[0]] = sem[0];
  }
  for (const j of jogos) j.a = troca[j.a] || j.a;
}

// Uma planilha inteira (SheetJS) -> lista de jogos
function lerPasta(XLSX, wb) {
  return wb.SheetNames.map(n => lerAba(XLSX.utils.sheet_to_json(wb.Sheets[n], {header: 1, defval: null, raw: true})));
}

// Jogos -> linhas de planilha (o mesmo formato que lerAba lê de volta)
const MAX_GOLS = 8;
function paraLinhas(jogos) {
  const vazio = n => Array(n).fill('');
  const cab = ['Data', 'Competição', 'Estádio', 'Cidade', '', 'São Paulo', 'Placar', '', '', 'Adversário',
    'Gols', ...vazio(MAX_GOLS - 1), 'Técnico', 'Gols sofridos', ...vazio(MAX_GOLS - 1), 'Goleiro'];
  const gols = l => [...l.slice(0, MAX_GOLS - 1), l.slice(MAX_GOLS - 1).join(', '), ...vazio(MAX_GOLS)].slice(0, MAX_GOLS);
  const linhas = jogos.map(j => {
    const [a, m, d] = j.d.split('-');
    // Data como número de série do Excel (dias desde 30/12/1899), sem confusão de fuso horário
    return [(Date.UTC(+a, m - 1, +d) - Date.UTC(1899, 11, 30)) / 864e5, j.c, j.e, j.l, j.m, 'São Paulo',
      j.gp === null ? '' : j.pp !== null ? `${j.gp}(${j.pp})` : j.gp, 'x',
      j.gc === null ? '' : j.pc !== null ? `(${j.pc})${j.gc}` : j.gc,
      j.a, ...gols(j.g), j.t, ...gols(j.s), j.k];
  });
  return [cab, ...linhas];
}

// Monta o arquivo .xlsx (SheetJS) com as datas formatadas
function pastaExcel(XLSX, jogos) {
  const ws = XLSX.utils.aoa_to_sheet(paraLinhas(jogos));
  for (let r = 1; r <= jogos.length; r++) { const c = ws['A' + (r + 1)]; if (c) c.z = 'dd/mm/yyyy'; }
  ws['!cols'] = [{wch: 11}, {wch: 34}, {wch: 22}, {wch: 20}, {wch: 3}, {wch: 10}, {wch: 6}, {wch: 2}, {wch: 6}, {wch: 24}];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Todos os jogos');
  return wb;
}

const api = {lerAba, lerPasta, juntar, paraLinhas, pastaExcel, APELIDOS, NAO_JUNTAR};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.Planilha = api;
})(this);
