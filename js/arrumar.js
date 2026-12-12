// Arrumar dados: acha nomes parecidos (e junta com Desfazer), jogos sem placar, gols que não batem
// com o placar, vários jogos no mesmo dia e escudos que faltam na pasta.
{
const $ = id => document.getElementById(id);
const {esc, semAcento, dataBR, gol, time} = App.util;
const IGNORAR = 'spfc-arrumar-ignorar';
const MAX_LISTA = 30;

const ignorados = new Set((() => { try { return JSON.parse(localStorage.getItem(IGNORAR)) || []; } catch { return []; } })());
const salvarIgnorados = () => { try { localStorage.setItem(IGNORAR, JSON.stringify([...ignorados])); } catch {} };
const hoje = () => { const h = new Date(); return `${h.getFullYear()}-${String(h.getMonth()+1).padStart(2,'0')}-${String(h.getDate()).padStart(2,'0')}`; };
const somaGols = l => l.reduce((s, x) => s + gol(x).qtd, 0);

// Onde cada tipo de nome fica no jogo, e como trocar
const TIPOS = {
  time:     {nome: 'Times',     ler: j => [j.a], trocar: (j, de, para) => { if (j.a === de) j.a = para; }},
  tecnico:  {nome: 'Técnicos',  ler: j => [j.t], trocar: (j, de, para) => { if (j.t === de) j.t = para; }},
  goleiro:  {nome: 'Goleiros',  ler: j => [j.k], trocar: (j, de, para) => { if (j.k === de) j.k = para; }},
  estadio:  {nome: 'Estádios',  ler: j => [j.e], trocar: (j, de, para) => { if (j.e === de) j.e = para; }},
  cidade:   {nome: 'Cidades',   ler: j => [j.l], trocar: (j, de, para) => { if (j.l === de) j.l = para; }},
  jogador:  {nome: 'Jogadores', ler: j => [...j.g, ...j.s].map(s => gol(s).nome),
             trocar: (j, de, para) => { const t = s => gol(s).nome === de ? s.replace(de, para) : s; j.g = j.g.map(t); j.s = j.s.map(t); }}
};

// Distância entre dois textos (quantas letras mudam), parando cedo quando passa do limite
function distancia(a, b, limite){
  if (Math.abs(a.length - b.length) > limite) return limite + 1;
  let ant = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const at = [i]; let menor = i;
    for (let k = 1; k <= b.length; k++) {
      at[k] = Math.min(ant[k] + 1, at[k - 1] + 1, ant[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1));
      menor = Math.min(menor, at[k]);
    }
    if (menor > limite) return limite + 1;
    ant = at;
  }
  return ant[b.length];
}
const chave = s => semAcento(s).replace(/[^a-z0-9]/g, '');
const semSufixo = s => s.replace(/-[A-Z]{2,3}$/, '');

// Grupos de nomes parecidos: "Athletico-PR" e "Atlético-PR", "Hérnan Crespo" e "Hernán Crespo"...
function parecidos(tipo){
  const cont = {};
  for (const j of Banco.lista) for (const n of TIPOS[tipo].ler(j)) if (n) cont[n] = (cont[n] || 0) + 1;
  const nomes = Object.keys(cont);
  // Times: compara o nome sem o estado/país ("Atlético" x "Athletico"), mas só se o estado for o mesmo
  // ou um deles não tiver estado. Assim "América-SP" e "América-RJ" continuam separados.
  const suf = nomes.map(n => tipo === 'time' ? (n.match(/-([A-Z]{2,3})$/) || [])[1] || '' : '');
  const ch = nomes.map(n => chave(tipo === 'time' ? semSufixo(n) : n));
  const pai = nomes.map((_, i) => i), raiz = i => pai[i] === i ? i : (pai[i] = raiz(pai[i]));
  for (let i = 0; i < nomes.length; i++) for (let k = i + 1; k < nomes.length; k++) {
    if (suf[i] && suf[k] && suf[i] !== suf[k]) continue;
    const a = ch[i], b = ch[k], m = Math.min(a.length, b.length);
    const limite = m >= 10 ? 2 : m >= 5 ? 1 : 0;
    if (a === b || (limite && distancia(a, b, limite) <= limite)) pai[raiz(i)] = raiz(k);
  }
  const grupos = {};
  nomes.forEach((n, i) => (grupos[raiz(i)] ??= []).push(n));
  return Object.values(grupos).filter(g => g.length > 1)
    .map(g => g.sort((a, b) => cont[b] - cont[a]).map(n => ({nome: n, qtd: cont[n]})))
    .filter(g => !ignorados.has(tipo + ':' + g.map(x => x.nome).sort().join('|')));
}

// Linha de um jogo com botão de editar
const linhaJogo = (j, nota) => `<div class="ar-grupo"><span>${dataBR(j.d)} · ${esc(j.a)} ${j.gp === null ? '<i>sem placar</i>' : `${j.gp} × ${j.gc}`}${nota ? ` <small>· ${nota}</small>` : ''}</span><button class="bt" data-ar-editar="${esc(j.id)}">✏️ Editar</button></div>`;
const secao = (titulo, conta, explica, corpo) => `<section class="ar-sec"><h3>${titulo}<small>${conta}</small></h3>${explica ? `<p>${explica}</p>` : ''}${corpo}</section>`;
const limitar = (lista, f) => lista.slice(0, MAX_LISTA).map(f).join('') + (lista.length > MAX_LISTA ? `<p>…e mais ${lista.length - MAX_LISTA}.</p>` : '');

function desenhar(){
  let h = '';
  // 1. Nomes parecidos
  let gruposHtml = '', total = 0;
  for (const tipo of Object.keys(TIPOS)) for (const g of parecidos(tipo)) {
    total++;
    const id = tipo + ':' + g.map(x => x.nome).sort().join('|');
    gruposHtml += `<div class="ar-grupo" data-grupo="${esc(id)}"><span class="ar-tipo">${TIPOS[tipo].nome}</span>
      ${g.map((x, i) => `<span class="ar-n"><label><input type="checkbox" class="inc" value="${esc(x.nome)}" ${g.length <= 3 || i < 2 ? 'checked' : ''}>${esc(x.nome)} <small>(${x.qtd})</small></label><label class="certo" title="Esta é a grafia certa"><input type="radio" name="${esc(id)}" value="${esc(x.nome)}" ${i ? '' : 'checked'}>certo</label></span>`).join('')}
      <span class="acoes"><button class="bt forte" data-juntar>Juntar</button><button class="bt" data-ignorar>Não são iguais</button></span></div>`;
  }
  h += secao('Nomes parecidos', total ? `${total} grupo${total > 1 ? 's' : ''}` : '',
    'Deixe marcados os nomes que são a mesma coisa, escolha qual é o "certo" e clique em Juntar: os jogos passam a usar esse nome (com Desfazer). Se não forem iguais, clique em "Não são iguais" e o grupo some da lista.',
    gruposHtml || '<p class="ar-ok">✓ Nenhum nome parecido.</p>');

  // 2. Placar
  const passados = Banco.lista.filter(j => j.gp === null && j.d < hoje());
  h += secao('Jogos já disputados sem placar', passados.length || '', '', passados.length ? limitar(passados, j => linhaJogo(j)) : '<p class="ar-ok">✓ Todos os jogos passados têm placar.</p>');

  // 3. Gols x placar
  const comPlacar = Banco.lista.filter(j => j.gp !== null);
  const aMais = comPlacar.filter(j => somaGols(j.g) > j.gp || somaGols(j.s) > j.gc);
  const faltam = comPlacar.filter(j => !aMais.includes(j) && (somaGols(j.g) < j.gp || somaGols(j.s) < j.gc));
  h += secao('Autores de gol a mais que o placar', aMais.length || '', 'Provavelmente o placar ou o lado dos gols está errado.',
    aMais.length ? limitar(aMais, j => linhaJogo(j, `autores ${somaGols(j.g)} × ${somaGols(j.s)}`)) : '<p class="ar-ok">✓ Nenhum.</p>');
  h += secao('Gols sem autor', faltam.length || '', 'O placar tem mais gols do que autores cadastrados. Não é erro, só falta informação.',
    faltam.length ? limitar(faltam, j => linhaJogo(j, `autores ${somaGols(j.g)} × ${somaGols(j.s)}`)) : '<p class="ar-ok">✓ Todos os gols têm autor.</p>');

  // 4. Mesmo dia
  const porDia = {};
  for (const j of Banco.lista) (porDia[j.d] ??= []).push(j);
  const repetidos = Object.values(porDia).filter(l => l.length > 1).flat();
  h += secao('Mais de um jogo no mesmo dia', repetidos.length || '', 'Pode ser normal (dois times no mesmo dia), mas confira se não é jogo repetido.',
    repetidos.length ? limitar(repetidos, j => linhaJogo(j)) : '<p class="ar-ok">✓ Nenhum.</p>');

  // 5. Escudos
  h += secao('Escudos que faltam', '', 'Procura na pasta escudos/ o logo de cada time cadastrado.',
    `<div id="ar-escudos"><button class="bt" id="ar-ver-escudos">Verificar escudos</button></div>`);
  $('ar-conteudo').innerHTML = h;
}

// Testa os nomes de arquivo aceitos para o escudo de um time
function temEscudo(nome){
  const pasta = App.pastaEscudos;
  const lista = App.arquivosEscudo(nome).flatMap(n => ['png', 'svg', 'webp'].map(x => `${pasta}${n}.${x}`));
  return new Promise(ok => {
    const tentar = i => {
      if (i >= lista.length) return ok(false);
      const img = new Image(); img.onload = () => ok(true); img.onerror = () => tentar(i + 1); img.src = lista[i];
    };
    tentar(0);
  });
}
async function verEscudos(){
  const cont = {};
  for (const j of Banco.lista) cont[j.a] = (cont[j.a] || 0) + 1;
  const times = ['São Paulo', ...Object.keys(cont).sort((a, b) => cont[b] - cont[a])];
  const faltam = [];
  for (let i = 0; i < times.length; i += 6) {
    $('ar-escudos').innerHTML = `<p>Verificando… ${i} de ${times.length} times</p>`;
    const res = await Promise.all(times.slice(i, i + 6).map(temEscudo));
    res.forEach((tem, k) => { if (!tem) faltam.push(times[i + k]); });
  }
  $('ar-escudos').innerHTML = faltam.length
    ? `<p>${faltam.length} de ${times.length} times sem escudo. Nome do arquivo (pode ser .png, .svg ou .webp):</p>` +
      faltam.map(n => `<div class="ar-grupo"><span>${esc(n)}${cont[n] ? ` <small>(${cont[n]} jogos)</small>` : ''}</span><code>${esc(App.arquivosEscudo(n).slice(0, 2).join('.png  ou  '))}.png</code></div>`).join('')
    : `<p class="ar-ok">✓ Todos os ${times.length} times têm escudo.</p>`;
}

// Junta um grupo de nomes no escolhido, salvando só os jogos que mudam (com Desfazer)
async function juntar(grupoEl){
  const [tipo] = grupoEl.dataset.grupo.split(':');
  const para = grupoEl.querySelector('input[type=radio]:checked')?.value; if (!para) return;
  const de = [...grupoEl.querySelectorAll('input.inc:checked')].map(i => i.value).filter(v => v !== para);
  if (!de.length) return Editar.toast('Marque pelo menos um nome para juntar no "certo".');
  const antes = [], depois = [];
  for (const j of Banco.lista) {
    const novo = structuredClone(j);
    for (const nome of de) TIPOS[tipo].trocar(novo, nome, para);
    if (JSON.stringify(novo) !== JSON.stringify(j)) { antes.push(structuredClone(j)); depois.push(novo); }
  }
  if (!depois.length) return;
  grupoEl.querySelectorAll('button').forEach(b => b.disabled = true);
  try {
    await Banco.enviarTudo(depois);
    App.recarregar(); desenhar();
    Editar.toast(`${depois.length} jogo${depois.length > 1 ? 's' : ''} agora usa${depois.length > 1 ? 'm' : ''} "${para}".`, async () => { await Banco.enviarTudo(antes); desenhar(); });
  } catch (err) { Editar.toast('Não consegui juntar: ' + err.message); desenhar(); }
}

$('arrumar').addEventListener('click', () => { desenhar(); $('dlg-arrumar').showModal(); });
$('ar-fechar').addEventListener('click', () => $('dlg-arrumar').close());
$('ar-conteudo').addEventListener('click', e => {
  const g = e.target.closest('[data-grupo]');
  if (e.target.closest('[data-juntar]') && g) return juntar(g);
  if (e.target.closest('[data-ignorar]') && g) { ignorados.add(g.dataset.grupo); salvarIgnorados(); return desenhar(); }
  if (e.target.id === 'ar-ver-escudos') return verEscudos();
  const ed = e.target.closest('[data-ar-editar]');
  if (ed) { const j = Banco.lista.find(x => x.id === ed.dataset.arEditar); if (j) { $('dlg-arrumar').close(); Editar.abrir(j); } }
});
}
