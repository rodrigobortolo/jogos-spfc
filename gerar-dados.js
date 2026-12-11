// Gera dados/jogos.js a partir das planilhas.
// Uso:  node gerar-dados.js planilha1.xlsx planilha2.xlsx ...
// Precisa do SheetJS:  npm install xlsx
const fs = require('fs');
const XLSX = require('xlsx');
const Planilha = require('./js/planilha.js');

const arquivos = process.argv.slice(2);
if (!arquivos.length) { console.log('Uso: node gerar-dados.js planilha.xlsx [outra.xlsx ...]'); process.exit(1); }
const listas = arquivos.flatMap(a => Planilha.lerPasta(XLSX, XLSX.readFile(a)));
const jogos = Planilha.juntar(listas);
const linhas = jogos.map(j => JSON.stringify(j)).join(',\n');
fs.mkdirSync(__dirname + '/dados', {recursive: true});
fs.writeFileSync(__dirname + '/dados/jogos.js', `// Gerado por gerar-dados.js em ${new Date().toLocaleString('pt-BR')}. Não edite à mão.\nwindow.JOGOS = [\n${linhas}\n];\n`);
const anos = [...new Set(jogos.map(j => j.d.slice(0, 4)))];
console.log(`${jogos.length} jogos, de ${anos[0]} a ${anos.at(-1)} (${anos.length} temporadas) -> dados/jogos.js`);
