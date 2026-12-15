// Aba Conferência: o "pente fino" da história. Compara cada temporada com a tabela ano a ano da RSSSF
// (números em dados/revisao.js) e mostra o que mudou na revisão e os jogos com observação.
{
const {esc, conferir, difTexto, cartao} = App.util;
let soDiferentes = false;

const linhaNum = l => l ? `${l[0]}</td><td>${l[1]}</td><td>${l[2]}</td><td>${l[3]}</td><td>${l[4]}–${l[5]}` : '–</td><td></td><td></td><td></td><td>';

function todas(){
  const anos = App.util.anos.filter(a => window.REVISAO?.[a]);
  if (!anos.length) return '<p class="vazio-lista">Sem dados de revisão (falta o arquivo dados/revisao.js).</p>';
  const lista = anos.map(a => [a, conferir(a)]);
  const dif = lista.filter(([, x]) => !x.ok).length;
  const linhas = lista.filter(([, x]) => !soDiferentes || !x.ok).reverse().map(([a, x]) => {
    const obs = App.util.jogos.filter(j => j.ano === a && j.o).length;
    return `<tr class="${x.ok ? 'ok' : 'dif'}"><th scope="row"><button class="link" data-conf-ano="${a}">${a}</button></th>
      <td>${linhaNum(x.site)}</td><td class="sep">${linhaNum(x.rsssf)}</td>
      <td class="st">${x.ok ? '✔' : '⚠ ' + esc(difTexto(x))}</td><td>${obs || ''}</td></tr>`;
  }).join('');
  return `<h2>Conferência da história<small>${anos.length} temporadas · ${anos.length - dif} conferem com a RSSSF · ${dif} diferem</small></h2>
    <p class="conf-txt">Lista do Almanaque do São Paulo (Alexandre da Costa, 2002) e internet, revista temporada a temporada com a Wikipedia e a RSSSF.
      Clique no ano para ver as notas e os jogos com observação. A marca muda sozinha quando um jogo é corrigido.</p>
    <label class="conf-filtro"><input type="checkbox" id="conf-dif" ${soDiferentes ? 'checked' : ''}> Mostrar só as temporadas que diferem</label>
    <div class="scroll"><table class="st-tab conf-tab"><thead>
      <tr><th rowspan="2">Ano</th><th colspan="5">Site</th><th colspan="5" class="sep">RSSSF</th><th rowspan="2">Diferença</th><th rowspan="2" title="Jogos com observação">Obs.</th></tr>
      <tr><th>J</th><th>V</th><th>E</th><th>D</th><th>Gols</th><th class="sep">J</th><th>V</th><th>E</th><th>D</th><th>Gols</th></tr></thead>
      <tbody>${linhas}</tbody></table></div>`;
}

function temporada(ano){
  const x = conferir(ano);
  const js = App.util.jogos.filter(j => j.ano === ano && j.o);
  const cab = `<h2>Conferência ${ano}<small><button class="link" data-conf-todas>← todas as temporadas</button></small></h2>`;
  if (!x) return cab + '<p class="vazio-lista">Esta temporada não passou pela revisão.</p>';
  return cab + `<div class="revisao conf-ano"><p><span class="${x.ok ? 'ok' : 'dif'}">${x.ok ? '✔ Confere com a RSSSF' : '⚠ Difere da RSSSF: ' + esc(difTexto(x))}</span></p>
    ${x.rsssf ? `<table class="st-tab"><thead><tr><th></th><th>J</th><th>V</th><th>E</th><th>D</th><th>Gols</th></tr></thead><tbody>
      <tr><th scope="row">Site</th><td>${linhaNum(x.site)}</td></tr><tr><th scope="row">RSSSF</th><td>${linhaNum(x.rsssf)}</td></tr></tbody></table>` : ''}
    ${x.notas.length ? `<ul>${x.notas.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</div>
    <h3 class="conf-sub">${js.length ? `${js.length} jogo${js.length > 1 ? 's' : ''} com observação` : 'Nenhum jogo com observação nesta temporada'}</h3>
    ${js.map(cartao).join('')}`;
}

Visoes.conferencia = () => App.util.est.escopo === 'tudo' ? todas() : temporada(App.util.est.ano);

document.getElementById('lista').addEventListener('click', e => {
  const a = e.target.closest('[data-conf-ano]');
  if (a) { const est = App.util.est; est.ano = +a.dataset.confAno; est.escopo = 'ano'; App.desenhar(); scrollTo({top: 0}); return; }
  if (e.target.closest('[data-conf-todas]')) { App.util.est.escopo = 'tudo'; App.desenhar(); }
});
document.getElementById('lista').addEventListener('change', e => {
  if (e.target.id === 'conf-dif') { soDiferentes = e.target.checked; App.desenhar(); }
});
}
