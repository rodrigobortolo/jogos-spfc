# ⚽ Jogos do São Paulo

Todos os jogos do São Paulo Futebol Clube desde 1930, feito em HTML, CSS e JavaScript puro, sem frameworks.
Projeto de estudo.

## Como usar

- **No computador:** dê dois cliques em `index.html`.
- **Na internet:** publique a pasta pelo GitHub Pages (Settings → Pages → branch `main`, pasta `/ (root)`).

## Estrutura

```
index.html          estrutura e aparência da página
js/planilha.js      lê as planilhas (descobre as colunas pela linha de títulos) e junta os jogos
js/app.js           a tela: temporadas, jogos, artilheiros e técnicos
dados/jogos.js      os jogos já convertidos (gerado pelo gerar-dados.js, não edite à mão)
escudos/            logos dos times (opcional)
gerar-dados.js      converte as planilhas em dados/jogos.js
```

## Atualizar os jogos

**Jeito 1 – pelo site:** no fim da página, botão **📂 Carregar planilhas**. Dá para escolher várias de uma vez
(a histórica e a da temporada atual). Fica salvo só no navegador que você usou.

**Jeito 2 – para todo mundo:** gere de novo o `dados/jogos.js` (precisa do Node.js):

```
npm install xlsx
node gerar-dados.js "Futebol - SPFC Todos Os Jogos.xlsx" lista.xlsx
```

### Como a planilha precisa estar

Cada aba precisa de uma linha de títulos com **Data**, **Competição**, **São Paulo**, **Adversário**, **Gols** e **Técnico**.
O resto é descoberto pela posição:

- coluna antes de "São Paulo": mando (`C` casa, `F` fora; vazio = não informado)
- depois de "São Paulo": gols do SPFC, `x`, gols do adversário. Pênaltis: `0(3)` x `(2)0`
- gols: `Calleri`, `Calleri (2)`, `Matheuzinho ©` (gol contra). `?` = autor desconhecido
- gols sofridos: coluna **Gols sofridos** (ou, na aba com **goleiro**, as colunas entre os gols e o goleiro)
- abas sem a palavra "Data" (como o resumo ano a ano) são ignoradas

Quando o mesmo jogo aparece em duas abas (mesmo dia e mesmo placar), fica o registro mais completo.

### Nomes de times

`js/planilha.js` junta sozinho "Corinthians" e "Corinthians-SP", e "Vasco Da Gama" com "Vasco da Gama".
Quando há dúvida (Guarani, Guarani-SP e Guarani-PR) ficam separados. Para corrigir à mão, edite
`APELIDOS` (nome na planilha → nome certo) e `NAO_JUNTAR` no começo do arquivo.

## Escudos

Coloque os logos em `escudos/` com o nome do time em minúsculas, sem acento e com hífen:
`sao-paulo.png`, `corinthians.png`, `guarani-sp.png`, `nacional-uru.png`… (aceita `.png`, `.svg` ou `.webp`).
Time sem arquivo aparece como um círculo com a sigla.
