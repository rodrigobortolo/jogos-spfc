# ⚽ Jogos do São Paulo

Todos os jogos do São Paulo Futebol Clube desde 1930, feito em HTML, CSS e JavaScript puro, sem frameworks.
Projeto de estudo.

## Como usar

- **No computador:** dê dois cliques em `index.html`.
- **Na internet:** publique a pasta pelo GitHub Pages (Settings → Pages → branch `main`, pasta `/ (root)`).

## Estrutura

```
index.html          estrutura e aparência da página (inclui o formulário do jogo)
js/versao.js        número da versão, data e novidades
js/config.js        endereço e chave pública da nuvem (Supabase), sem e-mail
js/planilha.js      lê as planilhas (descobre as colunas pela linha de títulos), junta os jogos e exporta para Excel
js/banco.js         onde os jogos ficam: nuvem (Supabase) ou só no navegador
js/app.js           a tela: temporadas, jogos, artilheiros e técnicos
js/estatisticas.js  aba Estatísticas (campanha, sequências, adversários, estádios, ano a ano)
js/conferencia.js   aba Conferência: cada temporada comparada com a RSSSF, notas da revisão e jogos com observação
js/editar.js        inserir, editar e apagar (com Desfazer), entrar, importar e exportar (Excel e JSON)
js/arrumar.js       Arrumar dados: nomes parecidos, jogos sem placar, gols que não batem, escudos que faltam
js/instalar.js      app para celular: botão "📲 Instalar app" e registro do service worker
sw.js               service worker: guarda os arquivos para o app abrir sem internet
manifest.webmanifest nome, ícones e cores do app
icones/             ícones do app (192, 512, máscara, iPhone e favicon)
dados/jogos.js      os jogos convertidos das planilhas (gerado pelo gerar-dados.js, não edite à mão)
dados/revisao.js    números da RSSSF por temporada e notas da revisão da história (1930–2025)
supabase/jogos.sql  tabela e regras de segurança da nuvem
supabase/escudos.sql tabela dos escudos enviados pelo site (opcional)
escudos/            logos dos times (opcional)
gerar-dados.js      converte as planilhas em dados/jogos.js
```

Os arquivos de `js/` são carregados **em ordem** (veja o fim do `index.html`).

**Ao publicar uma versão nova:** aumente `numero` e `data` em `js/versao.js` (e escreva as novidades) e troque o
`?v=...` dos `<script>` no fim do `index.html` pelo mesmo número. Assim o navegador baixa todos os arquivos novos juntos.

## App no celular

O botão **📲 Instalar app** (canto de cima) instala o site como app.
No Android (Chrome) abre a janela de instalação; no iPhone (Safari) mostra o passo a passo
(Compartilhar → Adicionar à Tela de Início). Depois de instalado o botão some.
O app abre em tela cheia e mostra os últimos jogos carregados mesmo sem internet.
Ao publicar uma versão nova, troque também o nome do cache em `sw.js` (`jogos-spfc-v1.2`).

## Nuvem (Supabase) – para editar pelo celular e pelo computador

Pode usar o **mesmo projeto da estante**: a tabela dos jogos é outra (`jogos_spfc`).

1. **SQL Editor** → cole o conteúdo de `supabase/jogos.sql` → troque `SEU-EMAIL@exemplo.com` pelo seu e-mail
   (aparece 2 vezes) → **Run**. Troque só ali no Supabase: o arquivo do repositório fica sem o e-mail.
2. **Authentication → Sign In / Providers** → desligue **Allow new users to sign up** → **Save**.
   Assim ninguém além de você consegue criar conta e pedir link de login.
3. **Authentication → URL Configuration → Redirect URLs** → **Add URL** →
   `https://rodrigobortolo.github.io/jogos-spfc/`. Não mexa no *Site URL* (é o da estante).
4. Em `js/config.js`, preencha `url` e `chave` (os mesmos do `js/00-config.js` da estante). **Não coloque e-mail
   nesse arquivo**: ele é público.
5. Suba os arquivos para o GitHub, abra o site, clique em **☁️ Entrar** (no fim da página) e abra o link
   que chega no e-mail **no mesmo aparelho**.
6. Aparece a faixa **"A nuvem ainda está vazia"** → **Enviar para a nuvem**. Pronto: a partir daí os jogos vêm
   da nuvem, e o `dados/jogos.js` só é usado se a nuvem estiver fora do ar.

Todo mundo vê os jogos; só a conta com o e-mail do `jogos.sql` consegue inserir, editar e apagar
(quem garante isso são as regras do Supabase, não o site).

Sem a nuvem configurada, o site funciona igual, mas as alterações ficam só no navegador onde foram feitas.

## Inserir, editar e apagar

- **＋ Novo jogo** (ao lado dos filtros) ou **✏️ Editar** dentro de cada jogo aberto.
- Gols: um por linha. `Calleri (2)` = dois gols; `Fulano ©` = gol contra a favor.
  O tempo vai depois do nome: `Calleri 10' 55'` (dois gols), `Luciano 45+2'`, `Rogério Ceni 30' (pên.)`.
- Observações: texto livre que aparece dentro do jogo e entra na busca.
- Pênaltis: abra "Decidido nos pênaltis", preencha o placar e, se souber, os batedores de cada lado na ordem,
  marcando ✓ (converteu) ou ✗ (perdeu). Com o placar em branco, ele é contado pelos batedores.
- Escudo: **📷 Escolher escudo** e escolha entre *todos os jogos contra este time* ou *só neste jogo*.
  A imagem é reduzida para 120 px. Para "todos os jogos" na nuvem, rode antes o `supabase/escudos.sql`.
- Depois de salvar ou apagar aparece **Desfazer** por alguns segundos.

## Estatísticas e Arrumar dados

- **Estatísticas**: campanha (geral, casa e fora), por competição, destaques (goleadas, maior vitória e derrota,
  sem sofrer gol…), sequências (maior e atual), adversários, estádios e, em "Toda a história", o aproveitamento ano a ano.
  Usa só os jogos do São Paulo: não compara com os outros times do campeonato.
- **🧹 Arrumar dados** (no fim da página, para quem pode editar): junta nomes parecidos (times, técnicos, goleiros,
  estádios, cidades e jogadores), lista jogos passados sem placar, gols que não batem com o placar, vários jogos no
  mesmo dia e escudos que faltam na pasta. "Não são iguais" esconde o grupo (fica lembrado neste navegador).

## Excel

- **⬇️ Exportar para Excel**: baixa todos os jogos numa planilha no mesmo formato que o site lê de volta
  (bom como cópia de segurança).
- **⬇️ Exportar JSON**: cópia de segurança completa, com os identificadores de cada jogo.
- **📂 Importar planilhas ou JSON**: lê uma ou várias planilhas (ou um JSON exportado) e envia para a nuvem
  (ou para o navegador). Jogos com o mesmo identificador (mesmo dia e mesma ordem no dia) são substituídos.
  Com **Substituir as temporadas do arquivo** marcado, os jogos dessas temporadas que não vieram no arquivo são
  apagados (evita repetidos quando uma data mudou). As outras temporadas não mudam.
- A planilha tem também as colunas **Observações**, **Pênaltis SP** e **Pênaltis adversário**
  (`Cicinho ✗; Grafite ✓`), e o tempo dos gols vai junto do nome (`Calleri (2) 10', 55'`).

## Conferência (revisão da história)

A aba **Conferência** compara cada temporada com a tabela ano a ano da RSSSF (números em `dados/revisao.js`):
✔ confere, ⚠ difere (e quanto). Clicando no ano aparecem as notas da revisão e os jogos com observação.
As mesmas marcas aparecem nas etiquetas dos anos em **Total** e numa caixa no alto de cada temporada.
A revisão de dezembro de 2026 conferiu a lista do Almanaque do São Paulo (Alexandre da Costa, 2002) com a
Wikipedia e a RSSSF; cada jogo incluído ou corrigido traz uma observação "Revisão: …".

## Atualizar o dados/jogos.js (opcional)

Com a nuvem funcionando não é preciso. Se quiser regerar a partir das planilhas (precisa do Node.js):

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
`sao-paulo.png`, `corinthians.png`, `guarani-sp.png`, `boca-juniors-arg.png`… (aceita `.png`, `.svg` ou `.webp`).
Também vale o nome sem a sigla do estado/país e sem hífens: para "Boston River-URU" o site aceita
`boston-river-uru.png`, `boston-river.png` ou `bostonriver.png`.
Time sem arquivo aparece como um escudo desenhado com a sigla.

Ao digitar o adversário no formulário de jogo, o site mostra o nome exato do arquivo e avisa se ele já está na pasta.

## Começar do zero

O `dados/jogos.js` vem vazio: os jogos são cadastrados pelo site. Se a nuvem já tiver jogos e você quiser
apagar todos, no Supabase: **SQL Editor** → `delete from public.jogos_spfc;` → **Run**.
Sem nuvem, use o botão **Voltar aos dados do site** no fim da página para limpar o que ficou no navegador.
