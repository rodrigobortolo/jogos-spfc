// Onde os jogos ficam guardados.
//
// Modo "nuvem" (js/config.js preenchido): os jogos vêm do Supabase. Todo mundo vê;
// só o dono, logado, altera. Uma cópia fica no navegador para o site abrir rápido.
// Modo "local" (config vazio): os jogos vêm de dados/jogos.js e as alterações ficam
// só neste navegador.
{
const LOCAL = 'spfc-jogos-local';
const CACHE = 'spfc-nuvem-cache';
const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js';
const TABELA = 'jogos_spfc';
const TAB_ESC = 'escudos_spfc';          // escudos enviados pelo site (supabase/escudos.sql)
const ESC_LOCAL = 'spfc-escudos';
const POR_VEZ = 500;

const ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
// Por data e, no mesmo dia, pelo número do jogo (o "-10" vem depois do "-2")
const nDia = id => +String(id).split('-')[3] || 0;
const ordenar = l => l.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : nDia(a.id) - nDia(b.id));
const semId = ({id, ...resto}) => resto;
const linha = j => ({id: j.id, data: j.d, j: semId(j), atualizado_em: new Date().toISOString()});

let db = null, aoMudar = () => {};
// As gravações na nuvem vão uma de cada vez, na ordem em que foram feitas
let fila = Promise.resolve();
const naFila = tarefa => (fila = fila.then(tarefa, tarefa));

function carregarLib() {
  return window.supabase ? Promise.resolve() : new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = LIB; s.onload = ok; s.onerror = () => erro(new Error('não consegui carregar o Supabase'));
    document.head.appendChild(s);
  });
}

// Mensagens do Supabase em português
function traduzir(e){
  const m = String(e?.message || e);
  if (/row-level security|permission denied|42501/i.test(m)) return new Error('esta conta não tem permissão para alterar os jogos');
  return e instanceof Error ? e : new Error(m);
}

const Banco = window.Banco = {
  modo: 'local',
  lista: [],
  usuario: null,        // e-mail de quem está logado
  nuvemVazia: false,
  alteradoLocal: false, // modo local: há alterações guardadas neste navegador
  erro: '',
  escudos: {},          // escudos enviados pelo site: nome do time -> imagem (data:image/png...)

  // Quem está logado vê os botões de editar. Quem pode gravar de verdade é decidido pelo Supabase
  // (regra do supabase/jogos.sql), e o cadastro de contas novas fica desligado lá.
  get dono() { return !!this.usuario; },
  podeEditar() { return this.modo === 'local' || this.dono; },

  async iniciar(callback) {
    aoMudar = callback;
    const cfg = window.NUVEM || {};
    if (!cfg.url || !cfg.chave) {
      this.escudos = ler(ESC_LOCAL) || {};
      const salvos = ler(LOCAL);
      this.alteradoLocal = !!salvos?.length;
      this.lista = salvos?.length ? salvos : (window.JOGOS || []).slice();
      return aoMudar();
    }
    this.modo = 'nuvem';
    // Abre logo com a última cópia (ou com dados/jogos.js) e depois atualiza pela nuvem
    this.lista = ler(CACHE) || (window.JOGOS || []).slice();
    this.escudos = ler(ESC_LOCAL) || {};
    aoMudar();
    try {
      await carregarLib();
      db = supabase.createClient(cfg.url, cfg.chave);
      const {data} = await db.auth.getSession();
      this.usuario = data.session?.user?.email || null;
      db.auth.onAuthStateChange((_ev, sessao) => {
        const antes = this.usuario;
        this.usuario = sessao?.user?.email || null;
        if (antes !== this.usuario) aoMudar();
      });
      await this.atualizar();
    } catch (e) { this.erro = 'Sem conexão com a nuvem: ' + e.message; aoMudar(); }
  },

  // Baixa todos os jogos da nuvem (de 1000 em 1000, que é o máximo por pedido)
  async atualizar() {
    if (this.modo !== 'nuvem') return;
    await fila.catch(() => {});
    const todos = [];
    for (let de = 0; ; de += 1000) {
      const {data, error} = await db.from(TABELA).select('id,j').order('data').order('id').range(de, de + 999);
      if (error) throw error;
      todos.push(...data);
      if (data.length < 1000) break;
    }
    this.nuvemVazia = !todos.length;
    if (todos.length) {
      this.lista = ordenar(todos.map(r => ({...r.j, id: r.id})));
      gravar(CACHE, this.lista);
    } else this.lista = (window.JOGOS || []).slice();
    this.erro = '';
    await this.lerEscudos();
    aoMudar();
  },

  // Escudos da nuvem. Se a tabela ainda não foi criada (supabase/escudos.sql), segue com a cópia guardada.
  async lerEscudos() {
    const {data, error} = await db.from(TAB_ESC).select('nome,img');
    if (error) { this.semTabelaEscudos = true; return; }
    this.semTabelaEscudos = false;
    this.escudos = Object.fromEntries(data.map(r => [r.nome, r.img]));
    gravar(ESC_LOCAL, this.escudos);
  },

  // Guarda (ou apaga, com img vazio) o escudo de um time para todos os jogos contra ele
  async salvarEscudo(nome, img) {
    if (!this.podeEditar()) throw new Error('entre na sua conta para editar');
    if (this.modo === 'nuvem') {
      if (this.semTabelaEscudos) throw new Error('crie a tabela de escudos no Supabase (arquivo supabase/escudos.sql)');
      await naFila(async () => {
        const r = img ? await db.from(TAB_ESC).upsert({nome, img, atualizado_em: new Date().toISOString()})
                      : await db.from(TAB_ESC).delete().eq('nome', nome);
        if (r.error) throw traduzir(r.error);
      });
    }
    if (img) this.escudos[nome] = img; else delete this.escudos[nome];
    if (!gravar(ESC_LOCAL, this.escudos) && this.modo === 'local') throw new Error('o navegador não tem mais espaço para guardar escudos');
  },

  // Insere ou atualiza um jogo
  async salvar(j) {
    return this._salvar(j).catch(e => { throw traduzir(e); });
  },
  async _salvar(j) {
    if (!this.podeEditar()) throw new Error('entre na sua conta para editar');
    if (this.modo === 'nuvem') {
      await naFila(async () => { const {error} = await db.from(TABELA).upsert(linha(j)); if (error) throw error; });
    }
    const i = this.lista.findIndex(x => x.id === j.id);
    if (i >= 0) this.lista[i] = j; else this.lista.push(j);
    ordenar(this.lista);
    this.guardar();
  },

  async apagar(id) {
    return this._apagar(id).catch(e => { throw traduzir(e); });
  },
  async _apagar(id) {
    if (!this.podeEditar()) throw new Error('entre na sua conta para editar');
    if (this.modo === 'nuvem') {
      await naFila(async () => { const {error} = await db.from(TABELA).delete().eq('id', id); if (error) throw error; });
    }
    this.lista = this.lista.filter(x => x.id !== id);
    this.guardar();
  },

  // Jogos que já estão guardados nas temporadas do arquivo e que não vieram nele
  sobrando(lista) {
    const anos = new Set(lista.map(j => j.d.slice(0, 4))), ids = new Set(lista.map(j => j.id));
    return this.lista.filter(j => anos.has(j.d.slice(0, 4)) && !ids.has(j.id));
  },

  // Envia muitos jogos de uma vez (primeira carga ou planilha importada).
  // substituir = true: depois de enviar, apaga os jogos das mesmas temporadas que não estão no arquivo
  // (assim um jogo que mudou de data não fica repetido). Sem isso, nada é apagado.
  async enviarTudo(lista, progresso = () => {}, substituir = false) {
    const velhos = substituir ? this.sobrando(lista).map(j => j.id) : [];
    if (this.modo === 'nuvem') {
      if (!this.dono) throw new Error('entre na sua conta para enviar');
      const total = lista.length + velhos.length;
      for (let i = 0; i < lista.length; i += POR_VEZ) {
        progresso(i, total);
        await naFila(async () => { const {error} = await db.from(TABELA).upsert(lista.slice(i, i + POR_VEZ).map(linha)); if (error) throw traduzir(error); });
      }
      for (let i = 0; i < velhos.length; i += 200) {
        progresso(lista.length + i, total);
        await naFila(async () => { const {error} = await db.from(TABELA).delete().in('id', velhos.slice(i, i + 200)); if (error) throw traduzir(error); });
      }
      progresso(total, total);
      return this.atualizar();
    }
    const fora = new Set(velhos);
    const porId = new Map(this.lista.filter(j => !fora.has(j.id)).map(j => [j.id, j]));
    for (const j of lista) porId.set(j.id, j);
    this.lista = ordenar([...porId.values()]);
    this.guardar(); aoMudar();
  },

  guardar() {
    if (this.modo === 'nuvem') gravar(CACHE, this.lista);
    else { this.alteradoLocal = gravar(LOCAL, this.lista); }
  },

  // Modo local: esquece as alterações deste navegador e volta para dados/jogos.js
  voltarOriginal() {
    try { localStorage.removeItem(LOCAL); } catch {}
    this.alteradoLocal = false;
    this.lista = (window.JOGOS || []).slice();
    aoMudar();
  },

  // Login por link no e-mail (sem senha)
  async entrar(email) {
    const {error} = await db.auth.signInWithOtp({email, options: {emailRedirectTo: location.origin + location.pathname}});
    if (error) throw error;
  },
  async sair() { await db.auth.signOut(); this.usuario = null; aoMudar(); }
};
}
