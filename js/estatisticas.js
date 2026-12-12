// Aba Estatísticas: campanha, casa e fora, competições, destaques, sequências, adversários, estádios e ano a ano.
// Usa só os jogos do São Paulo, então não compara com outros times (líder do campeonato etc.).
{
const {esc, dataBR, corComp, campanha, time, escudo} = App.util;
const LIMITE = 15;
let verTodos = {};   // tabela -> mostrar todas as linhas

const pctTxt = (n, total) => total ? Math.round(n / total * 100) + '%' : '—';
const sinal = n => (n > 0 ? '+' : '') + n;

// Linha de tabela de campanha: J V E D GP GC SG %
function linhaCamp(rotulo, lista, extra = ''){
  const c = campanha(lista);
  return `<tr><th scope="row">${rotulo}</th><td>${c.J}</td><td>${c.V}</td><td>${c.E}</td><td>${c.D}</td>
    <td>${c.GP}</td><td>${c.GC}</td><td>${sinal(c.GP - c.GC)}</td><td><b>${c.ap}%</b></td>${extra}</tr>`;
}
const cabCamp = primeira => `<thead><tr><th>${primeira}</th><th title="Jogos">J</th><th title="Vitórias">V</th><th title="Empates">E</th><th title="Derrotas">D</th><th title="Gols pró">GP</th><th title="Gols contra">GC</th><th title="Saldo">SG</th><th title="Aproveitamento">%</th></tr></thead>`;

function tabela(id, titulo, primeira, grupos, rotulo){
  const todos = verTodos[id], mostrados = todos ? grupos : grupos.slice(0, LIMITE);
  return `<section class="st-bloco largo"><h3>${titulo}</h3><div class="scroll"><table class="st-tab">${cabCamp(primeira)}<tbody>
    ${mostrados.map(([k, js]) => linhaCamp(rotulo(k, js), js)).join('')}</tbody></table></div>
    ${grupos.length > LIMITE ? `<button class="bt mais" data-todos="${id}">${todos ? 'Mostrar menos' : `Ver todos (${grupos.length})`}</button>` : ''}</section>`;
}

// Agrupa jogos por uma chave e ordena pelos que têm mais jogos
function agrupar(lista, chave){
  const g = new Map();
  for (const j of lista) { const k = chave(j); if (!k) continue; if (!g.has(k)) g.set(k, []); g.get(k).push(j); }
  return [...g.entries()].sort((a, b) => b[1].length - a[1].length || String(a[0]).localeCompare(b[0]));
}

// Maior sequência e sequência atual em que "cond" vale, em ordem de data
function sequencia(lista, cond){
  let melhor = {n:0}, atual = {n:0};
  for (const j of lista) {
    if (cond(j)) { atual = atual.n ? {...atual, n: atual.n + 1, fim: j} : {n:1, ini:j, fim:j}; if (atual.n > melhor.n) melhor = atual; }
    else atual = {n:0};
  }
  return {melhor, atual};
}
const periodo = s => s.n ? (s.ini === s.fim ? dataBR(s.ini.d) : `${dataBR(s.ini.d)} a ${dataBR(s.fim.d)}`) : '';

// Uma linha no estilo "Mais Vitórias ....... 5 vitórias ....... detalhe"
const item = (rotulo, valor, detalhe = '') => `<div class="st-item"><span class="r">${rotulo}</span><span class="v">${valor}</span><span class="d">${detalhe}</span></div>`;

Visoes.estatisticas = vis => {
  const est = App.util.est;
  const jogados = vis.filter(j => j.res !== 'S');
  if (!jogados.length) return '<p class="vazio-lista">Nenhum jogo com placar neste período.</p>';
  const tudo = est.escopo === 'tudo', c = campanha(jogados);
  const titulo = (tudo ? 'Toda a história' : 'Temporada ' + est.ano) + (est.comp ? ' · ' + esc(est.comp) : '');
  let h = `<h2>Estatísticas<small>${titulo}</small></h2><div class="st-grade">`;

  // Campanha geral, em casa e fora
  const casa = jogados.filter(j => j.m === 'C'), fora = jogados.filter(j => j.m === 'F'), semMando = jogados.filter(j => !j.m);
  h += `<section class="st-bloco largo"><h3>Campanha</h3><div class="scroll"><table class="st-tab">${cabCamp('')}<tbody>
    ${linhaCamp('Geral', jogados)}${casa.length ? linhaCamp('Em casa', casa) : ''}${fora.length ? linhaCamp('Fora', fora) : ''}${semMando.length ? linhaCamp('Mando não informado', semMando) : ''}
    </tbody></table></div></section>`;

  // Por competição (só faz sentido com mais de uma)
  const porComp = agrupar(jogados, j => j.cb);
  if (porComp.length > 1) h += tabela('comp', 'Por competição', 'Competição', porComp,
    k => `<span class="cor" style="background:${corComp(k)}"></span>${esc(k)}`);

  // Destaques
  const golsContra = jogados.reduce((s, j) => s + j.golsSP.filter(g => g.gc).reduce((a, g) => a + g.qtd, 0), 0);
  const goleadas = jogados.filter(j => j.gp - j.gc >= 3), sofridas = jogados.filter(j => j.gc - j.gp >= 3);
  const porDif = (a, b) => (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp;
  const maiorV = jogados.filter(j => j.res === 'V').sort(porDif)[0];
  const maiorD = jogados.filter(j => j.res === 'D').sort((a, b) => porDif(b, a))[0];
  const maisGols = [...jogados].sort((a, b) => (b.gp + b.gc) - (a.gp + a.gc))[0];
  const zero = jogados.filter(j => j.gc === 0), semMarcar = jogados.filter(j => j.gp === 0);
  const pen = jogados.filter(j => j.pp !== null && j.pc !== null), penV = pen.filter(j => j.pp > j.pc).length;
  h += `<section class="st-bloco"><h3>Destaques</h3>
    ${item('Goleadas aplicadas', `${goleadas.length}`, 'vitórias por 3 gols ou mais')}
    ${maiorV ? item('Maior vitória', `${maiorV.gp} × ${maiorV.gc}`, esc(`${maiorV.adv.curto} · ${dataBR(maiorV.d)}`)) : ''}
    ${item('Goleadas sofridas', `${sofridas.length}`, 'derrotas por 3 gols ou mais')}
    ${maiorD ? item('Maior derrota', `${maiorD.gp} × ${maiorD.gc}`, esc(`${maiorD.adv.curto} · ${dataBR(maiorD.d)}`)) : ''}
    ${item('Jogo com mais gols', `${maisGols.gp} × ${maisGols.gc}`, esc(`${maisGols.adv.curto} · ${dataBR(maisGols.d)}`))}
    ${item('Sem sofrer gol', `${zero.length}`, `${pctTxt(zero.length, c.J)} dos jogos`)}
    ${item('Sem marcar gol', `${semMarcar.length}`, `${pctTxt(semMarcar.length, c.J)} dos jogos`)}
    ${item('Média de gols', `${(c.GP / c.J).toFixed(1).replace('.', ',')} × ${(c.GC / c.J).toFixed(1).replace('.', ',')}`, 'marcados × sofridos por jogo')}
    ${item('Gols contra a favor', `${golsContra}`, 'gols contra dos adversários')}
    ${pen.length ? item('Decididos nos pênaltis', `${pen.length}`, `${penV} vencidos, ${pen.length - penV} perdidos`) : ''}
  </section>`;

  // Sequências (maior e atual)
  const seqs = [
    ['Sem perder', j => j.res !== 'D'], ['Vitórias seguidas', j => j.res === 'V'],
    ['Sem vencer', j => j.res !== 'V'], ['Derrotas seguidas', j => j.res === 'D'],
    ['Sem sofrer gol', j => j.gc === 0], ['Marcando gol', j => j.gp > 0], ['Sem marcar', j => j.gp === 0]
  ];
  h += `<section class="st-bloco"><h3>Sequências</h3>` + seqs.map(([nome, cond]) => {
    const {melhor, atual} = sequencia(jogados, cond);
    if (!melhor.n) return item(nome, '0', '');
    const at = atual.n ? ` · atual: <b>${atual.n}</b>` : '';
    return item(nome, `${melhor.n} jogo${melhor.n > 1 ? 's' : ''}`, periodo(melhor) + at);
  }).join('') + `</section>`;

  // Adversários
  const porAdv = agrupar(jogados, j => j.a);
  const comMais = (res) => porAdv.map(([k, js]) => [k, js.filter(j => j.res === res).length]).sort((a, b) => b[1] - a[1])[0];
  const [mv, nv] = comMais('V') || [], [md, nd] = comMais('D') || [];
  h += `<section class="st-bloco"><h3>Adversários</h3>
    ${item('Adversários diferentes', `${porAdv.length}`, '')}
    ${item('Mais enfrentado', esc(time(porAdv[0][0]).curto), `${porAdv[0][1].length} jogos`)}
    ${nv ? item('Mais vitórias contra', esc(time(mv).curto), `${nv} vitória${nv > 1 ? 's' : ''}`) : ''}
    ${nd ? item('Mais derrotas para', esc(time(md).curto), `${nd} derrota${nd > 1 ? 's' : ''}`) : ''}
  </section>`;

  // Técnicos e estádios em destaque
  const porTec = agrupar(jogados, j => j.t), porEst = agrupar(jogados, j => j.e);
  const melhorTec = porTec.filter(([, js]) => js.length >= Math.min(5, jogados.length)).sort((a, b) => campanha(b[1]).ap - campanha(a[1]).ap)[0];
  h += `<section class="st-bloco"><h3>Técnicos e estádios</h3>
    ${porTec.length ? item('Técnicos', `${porTec.length}`, esc(porTec.map(([k]) => k).slice(0, 4).join(', ')) + (porTec.length > 4 ? '…' : '')) : ''}
    ${melhorTec ? item('Melhor aproveitamento', esc(melhorTec[0]), `${campanha(melhorTec[1]).ap}% em ${melhorTec[1].length} jogos`) : ''}
    ${porEst.length ? item('Estádio mais usado', esc(porEst[0][0]), `${porEst[0][1].length} jogos · ${campanha(porEst[0][1]).ap}%`) : ''}
    ${item('Estádios diferentes', `${porEst.length}`, '')}
  </section>`;

  h += tabela('adv', 'Retrospecto por adversário', 'Adversário', porAdv,
    k => { const t = time(k); return `<span class="st-time">${escudo(t)}${esc(t.curto)}${t.uf || t.band ? ` <small>${esc(t.uf || t.band)}</small>` : ''}</span>`; });
  if (porEst.length > 1) h += tabela('est', 'Por estádio', 'Estádio', porEst, k => esc(k));

  // Ano a ano (só na história, com mais de uma temporada)
  const porAno = agrupar(jogados, j => j.ano).sort((a, b) => b[0] - a[0]);
  if (tudo && porAno.length > 1) {
    h += `<section class="st-bloco largo"><h3>Aproveitamento ano a ano</h3><div class="st-anos">` + porAno.map(([ano, js]) => {
      const k = campanha(js), w = x => k.J ? k[x] / k.J * 100 : 0;
      return `<div class="st-ano"><b>${ano}</b><span class="bar" title="${k.V}V ${k.E}E ${k.D}D"><i style="width:${w('V')}%;background:var(--v)"></i><i style="width:${w('E')}%;background:var(--e)"></i><i style="width:${w('D')}%;background:var(--d)"></i></span><span>${k.ap}%</span><small>${k.J} j · ${k.V}V ${k.E}E ${k.D}D</small></div>`;
    }).join('') + `</div></section>`;
  }
  return h + '</div>';
};

// "Ver todos" das tabelas
document.getElementById('lista').addEventListener('click', e => {
  const b = e.target.closest('[data-todos]'); if (!b) return;
  verTodos[b.dataset.todos] = !verTodos[b.dataset.todos];
  App.desenhar();
});
}
