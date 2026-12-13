/* Cronograma ENAMED — cronograma de ESTUDO DE TEMAS (offline/PWA).
   Dados em dados.js: temas, subtemas e prioridades gerados pela auditoria ENARE · ENAMED · Revalida. */
'use strict';
const LS = 'cronograma-enamed-v1';
const AREA_NOME = META.areas;
const AREAS = ['CM', 'CIR', 'GO', 'PED', 'PREV'];
const TIERS = ['Ouro', 'Prata', 'Bronze', 'Complementar'];
const TIER_DESC = {Ouro: 'temas principais', Prata: 'temas secundários', Bronze: 'temas terciários', Complementar: 'apareceram pouco'};
const CUSTO = {Ouro: 120, Prata: 90, Bronze: 60, Complementar: 40};   // minutos sugeridos por tema
const REV_INTERVALOS = [7, 30, 90];                                     // revisões espaçadas (dias após estudar)
const CUSTO_REV = 20, CUSTO_RF = 30;
const DIAS_SEM = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const T = TEMAS;
// ENAMED semestral a partir de 2027 (Lei 15.527/2026). Datas PREVISTAS até o INEP publicar cada edital;
// o usuário pode corrigir a data de cada edição em Ajustes e marcá-la como oficial.
const EDICOES = [
  {id: '2027.1', rot: 'ENAMED 2027.1', janela: '1º semestre · abril de 2027', data: '2027-04-11'},
  {id: '2027.2', rot: 'ENAMED 2027.2', janela: '2º semestre · set./out. de 2027', data: '2027-10-10'},
  {id: '2028.1', rot: 'ENAMED 2028.1', janela: '1º semestre · abril de 2028', data: '2028-04-09'},
  {id: '2028.2', rot: 'ENAMED 2028.2', janela: '2º semestre · set./out. de 2028', data: '2028-10-08'},
];
// Provas completas para responder FORA do app (no seu banco de questões), em ordem cronológica de aplicação.
const PROVAS_COMPLETAS = [
  {id: 'ENARE_2021-2022', rot: 'ENARE 2021/2022', obs: 'Ebserh/AOCP · 100 questões'},
  {id: 'REVALIDA_2022-1', rot: 'Revalida 2022/1', obs: 'INEP · 100 questões'},
  {id: 'REVALIDA_2022-2', rot: 'Revalida 2022/2', obs: 'INEP · 100 questões'},
  {id: 'ENARE_2022-2023', rot: 'ENARE 2022/2023', obs: 'Ebserh/AOCP · 100 questões'},
  {id: 'REVALIDA_2023-1', rot: 'Revalida 2023/1', obs: 'INEP · 100 questões'},
  {id: 'REVALIDA_2023-2', rot: 'Revalida 2023/2', obs: 'INEP · 100 questões'},
  {id: 'ENARE_2023-2024', rot: 'ENARE 2023/2024', obs: 'Ebserh/AOCP · 100 questões'},
  {id: 'REVALIDA_2024-1', rot: 'Revalida 2024/1', obs: 'INEP · 100 questões'},
  {id: 'REVALIDA_2024-2', rot: 'Revalida 2024/2', obs: 'INEP · 100 questões'},
  {id: 'ENARE_2024-2025', rot: 'ENARE 2024/2025', obs: 'Ebserh/FGV · 100 questões'},
  {id: 'REVALIDA_2025-1', rot: 'Revalida 2025/1', obs: 'INEP · 100 questões'},
  {id: 'REVALIDA_2025-2', rot: 'Revalida 2025/2', obs: 'INEP · 100 questões (as 50 primeiras são iguais às do ENAMED 2025)'},
  {id: 'ENAMED_2025', rot: 'ENAMED 2025', obs: 'INEP · 100 questões · mesmo formato da sua prova'},
  {id: 'REVALIDA_2026-1', rot: 'Revalida 2026/1', obs: 'INEP · 100 questões'},
  {id: 'ENAMED_2026', rot: 'ENAMED 2026', obs: 'INEP · 100 questões · prova mais recente'},
  {id: 'ENAMED_2026_REAPLICACAO', rot: 'ENAMED 2026 (reaplicação)', obs: 'INEP · 100 questões'},
];
const PC = id => PROVAS_COMPLETAS.find(p => p.id === id);
const CUSTO_PC = 300;
const ED = id => EDICOES.find(e => e.id === id) || EDICOES[0];
const edData = id => (S.edDatas && S.edDatas[id] && S.edDatas[id].data) || ED(id).data;
const edOficial = id => !!(S.edDatas && S.edDatas[id] && S.edDatas[id].oficial);

// ---------------- datas ----------------
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const add = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const hoje = () => iso(new Date());
const fmtLong = s => parse(s).toLocaleDateString('pt-BR', {weekday: 'long', day: '2-digit', month: 'long'});
const fmtShort = s => parse(s).toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit'});
const fmtFull = s => parse(s).toLocaleDateString('pt-BR');
const hm = m => m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? pad(m % 60) : ''}` : `${m} min`;

// ---------------- estado ----------------
const padrao = () => ({cfg: null, plano: null, estudo: {}, sub: {}, rev: {}, rf: {}, dom: {}, dia: null, notas: {}, tempo: {}, tempoTema: {}, foco: null, focoMin: 25, visual: 'auto', edDatas: {}, ciclos: [], pc: {}});
let S;
try { S = Object.assign(padrao(), JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { S = padrao(); }
const gravarLocal = () => { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { toast('Não foi possível salvar: armazenamento cheio'); } };
// toda alteração: grava no aparelho na hora e, com a conta conectada, manda para a nuvem
const salvar = () => { S.salvoEm = Math.max(Date.now(), (S.salvoEm || 0) + 1); gravarLocal(); try { agendaSync(); } catch (e) { } };
// pede ao navegador para não apagar os dados do app (Safari/Chrome) e salva sempre que o app vai para segundo plano
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
addEventListener('pagehide', () => gravarLocal()); document.addEventListener('visibilitychange', () => { if (document.hidden) gravarLocal(); });

// ---------------- conta e sincronização entre aparelhos ----------------
// O progresso continua salvo no aparelho a cada toque. Com a conta conectada, ele também vai para a nuvem
// e os outros aparelhos (celular, tablet, APK, site) puxam as mudanças ao abrir e enquanto estão abertos.
const NUVEM = {url: 'https://vcdfemnfpaowoiuyjrgl.supabase.co', chave: 'sb_publishable_15jeLJhkInqsK0Doj3lyGw_2XY0WLR8'};
const LSC = 'cronograma-enamed-conta';
const SO_LOCAL = ['dia'];   // o dia que você está olhando é de cada aparelho
const MAPAS = ['estudo', 'sub', 'rev', 'rf', 'dom', 'notas', 'tempo', 'tempoTema', 'pc', 'edDatas'];
let conta = null; try { conta = JSON.parse(localStorage.getItem(LSC) || 'null'); } catch (e) { conta = null; }
const SY = {rodando: false, denovo: false, t: null, msg: '', ok: null};
const gravaConta = () => { if (conta) localStorage.setItem(LSC, JSON.stringify(conta)); else localStorage.removeItem(LSC); };
const nomeAparelho = () => { const u = navigator.userAgent; return /iPad|Tablet/i.test(u) || (/Android/i.test(u) && !/Mobile/i.test(u)) ? 'tablet' : /Android|iPhone|Mobile/i.test(u) ? 'celular' : 'computador'; };
function traduz(m) {
  m = String(m || '');
  if (/invalid login|invalid_credentials/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/not confirmed/i.test(m)) return 'Confirme o seu e-mail (veja a caixa de entrada e o spam) e depois toque em Entrar.';
  if (/already registered|already exists/i.test(m)) return 'Esse e-mail já tem conta. Use “Entrar”.';
  if (/at least 6|password should|weak/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (/signups not allowed|disabled/i.test(m)) return 'Criação de contas desativada. Use uma conta que já existe.';
  if (/fetch|network|load failed/i.test(m)) return 'Sem internet agora.';
  if (/sending|smtp|unexpected_failure/i.test(m)) return 'O e-mail NÃO foi enviado: o serviço de e-mail da conta está com problema.';
  if (/rate limit/i.test(m)) return 'Muitas tentativas. Espere um pouco e tente de novo.';
  return m;
}
async function authReq(caminho, corpo) {
  const r = await fetch(NUVEM.url + '/auth/v1/' + caminho, {method: 'POST', headers: {apikey: NUVEM.chave, 'Content-Type': 'application/json'}, body: JSON.stringify(corpo)});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error_description || j.msg || j.message || j.error || j.error_code || ('erro ' + r.status)); e.status = r.status; throw e; }
  return j;
}
function guardaSessao(j, extra) {
  conta = Object.assign({}, conta || {}, extra || {}, {email: (j.user && j.user.email) || (conta && conta.email), at: j.access_token, rt: j.refresh_token, exp: Date.now() + ((j.expires_in || 3600) - 120) * 1000});
  gravaConta();
}
async function token() {
  if (!conta) throw new Error('sem conta');
  if (Date.now() < conta.exp) return conta.at;
  try { guardaSessao(await authReq('token?grant_type=refresh_token', {refresh_token: conta.rt})); return conta.at; }
  catch (e) { if (e.status === 400 || e.status === 401) { conta.expirou = true; gravaConta(); portao(); } throw e; }
}
async function rest(metodo, caminho, corpo) {
  const r = await fetch(NUVEM.url + '/rest/v1/' + caminho, {method: metodo, headers: {apikey: NUVEM.chave, Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json', Accept: 'application/json'}, body: corpo ? JSON.stringify(corpo) : undefined});
  if (r.status === 401) { conta.exp = 0; gravaConta(); }
  if (!r.ok) throw new Error('nuvem ' + r.status);
  return r.json();
}
const temProgresso = x => !!(x && (x.plano || Object.keys(x.estudo || {}).length || Object.keys(x.pc || {}).length));
const paraNuvem = () => { const o = Object.assign({}, S); SO_LOCAL.forEach(k => delete o[k]); return o; };
// quando os dois lados mudaram: junta tudo que foi marcado nos dois; o cronograma (plano) fica o gerado por último
function juntar(sv, lo) {
  const r = Object.assign(padrao(), sv);
  MAPAS.forEach(k => { r[k] = Object.assign({}, sv[k] || {}, lo[k] || {}); });
  if (((lo.plano && lo.plano.geradoEm) || 0) > ((sv.plano && sv.plano.geradoEm) || 0)) { r.plano = lo.plano; r.cfg = lo.cfg; }
  r.ciclos = ((lo.ciclos || []).length >= (sv.ciclos || []).length) ? lo.ciclos : sv.ciclos;
  r.visual = lo.visual; r.focoMin = lo.focoMin; r.foco = lo.foco || sv.foco;
  return r;
}
function aplica(novo) {
  const dia = S.dia, abaAntes = aba;
  S = Object.assign(padrao(), novo); S.dia = dia; gravarLocal(); corrigePlano();
  if (!document.getElementById('sheet').classList.contains('open')) { if (!S.plano && abaAntes !== 'cfg') ir('cfg'); else rerender(); atualizaPill(); }
}
const agendaSync = () => { if (!conta || conta.expirou) return; clearTimeout(SY.t); SY.t = setTimeout(sincronizar, 1500); };
async function sincronizar() {
  if (!conta || conta.expirou) return;
  if (SY.rodando) { SY.denovo = true; return; }
  SY.rodando = true; mostraSync('Sincronizando…');
  try {
    for (let tent = 0; tent < 4; tent++) {
      const sujo = (S.salvoEm || 0) > (conta.local || 0);
      const meta = await rest('GET', 'enamed_progresso?select=em');
      const emNuvem = meta.length ? +meta[0].em : null;
      if (emNuvem !== null && emNuvem !== conta.base) {               // outro aparelho mudou algo
        const [linha] = await rest('GET', 'enamed_progresso?select=estado,em');
        const sv = linha.estado;
        if (sujo && conta.base !== undefined) { S = Object.assign(juntar(sv, S), {dia: S.dia, salvoEm: Math.max(Date.now(), (S.salvoEm || 0) + 1)}); gravarLocal(); aplica(S); }
        else if (sujo && temProgresso(S) && temProgresso(sv)) { S = Object.assign(juntar(sv, S), {dia: S.dia, salvoEm: Math.max(Date.now(), linha.em + 1)}); gravarLocal(); aplica(S); }
        else if (sujo && temProgresso(S) && !temProgresso(sv)) { /* a conta está vazia: este aparelho manda o dele */ }
        else { aplica(Object.assign({}, sv, {salvoEm: linha.em})); conta.base = linha.em; conta.local = linha.em; gravaConta(); toastSync(); continue; }
        conta.base = linha.em; gravaConta();
      }
      const precisa = (S.salvoEm || 0) > (conta.local || 0) || (emNuvem === null && temProgresso(S));
      if (!precisa) { if (emNuvem !== null) { conta.base = emNuvem; gravaConta(); } break; }
      const em = Math.max(S.salvoEm || 0, (conta.base || 0) + 1);
      S.salvoEm = em; gravarLocal();
      const ficou = await rest('POST', 'rpc/enamed_salvar', {p_estado: paraNuvem(), p_em: em, p_base: emNuvem, p_aparelho: nomeAparelho()});
      if (+ficou === em) { conta.base = em; conta.local = em; gravaConta(); break; }
      // alguém gravou no meio do caminho: volta, baixa e junta
    }
    SY.ok = Date.now(); mostraSync();
  } catch (e) {
    mostraSync(conta && conta.expirou ? 'Sessão expirada: entre de novo' : traduz(e.message) + ' As mudanças ficam no aparelho e sobem quando a conexão voltar.');
  } finally {
    SY.rodando = false;
    if (SY.denovo) { SY.denovo = false; agendaSync(); }
  }
}
let toastSyncT = 0;
function toastSync() { if (Date.now() - toastSyncT > 8000) { toastSyncT = Date.now(); toast('☁️ Atualizado com o outro aparelho'); } }
function mostraSync(msg) {
  SY.msg = msg || '';
  const el = document.getElementById('syncst'); if (el) el.textContent = textoSync();
  const h = document.getElementById('hsub'); if (h && conta) h.dataset.nuvem = '1';
}
const textoSync = () => !conta ? '' : conta.expirou ? 'Sessão expirada: entre de novo.' : SY.msg || (SY.ok ? `Sincronizado às ${new Date(SY.ok).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})}` : 'Conectado');
function cartaoConta() {
  if (conta && !conta.expirou) return `<div class="card"><h2>☁️ Conta: progresso igual em todos os aparelhos</h2>
    <p class="small">Conectado como <b>${esc(conta.email || '')}</b>. Tudo o que você marca aqui aparece no celular, no tablet, no app instalado e no site, em qualquer aparelho em que entrar com esta conta.</p>
    <p class="small muted" id="syncst">${esc(textoSync())}</p>
    <div class="row"><button class="btn" onclick="sincronizar()">Sincronizar agora</button><button class="btn" onclick="abrirTrocaSenha()">Trocar senha</button><button class="btn" onclick="sair()">Sair da conta</button></div></div>`;
  return '';
}
// tela de entrada: o app só abre depois de entrar na conta
function portao() {
  const g = document.getElementById('gate'), fora = !conta || conta.expirou;
  document.documentElement.classList.toggle('bloq', fora);
  if (!fora) { g.innerHTML = ''; return; }
  if (document.getElementById('cconta')) return;   // já está na tela (não apaga o que foi digitado)
  g.innerHTML = `<div class="gbox" id="cconta"><div class="logo glogo">🩺</div><h1>Cronograma ENAMED</h1>
    <div class="gsub">ENARE · ENAMED · Revalida<br>Entre para ver o seu cronograma. Ele é o mesmo no celular, no tablet e no computador.</div>
    ${conta && conta.expirou ? '<p class="small" style="color:var(--warn);text-align:center">Sua sessão expirou. Entre de novo; nada do seu progresso se perde.</p>' : ''}
    <div class="card"><label class="small muted" style="display:block">E-mail</label><input type="email" id="lem" autocomplete="username" inputmode="email" value="${esc((conta && conta.email) || '')}">
    <label class="small muted" style="display:block">Senha</label><input type="password" id="lse" autocomplete="current-password" minlength="6" onkeydown="if(event.key==='Enter')entrar(false,document.querySelector('#lbts .btn'))">
    <div id="lbts"><button class="btn pri" onclick="entrar(false,this)">Entrar</button>
    <div class="gl"><button class="btn" onclick="entrar(true,this)">Criar conta</button><button class="btn" onclick="esqueci(this)">Esqueci a senha</button></div></div>
    <p class="tiny muted" id="lmsg" style="margin-top:10px;text-align:center"></p></div></div>`;
}
function destaca(bt, ocupado) {
  if (!bt) return;
  document.querySelectorAll('#lbts .btn').forEach(b => b.classList.toggle('pri', b === bt));
  bt.disabled = !!ocupado;
  if (ocupado) { bt.dataset.txt = bt.dataset.txt || bt.textContent; bt.textContent = '⏳ ' + bt.dataset.txt; } else if (bt.dataset.txt) bt.textContent = bt.dataset.txt;
}
async function entrar(criar, bt) {
  const email = document.getElementById('lem').value.trim().toLowerCase(), senha = document.getElementById('lse').value, m = document.getElementById('lmsg');
  if (!/^\S+@\S+\.\S+$/.test(email)) { m.textContent = 'Digite um e-mail válido.'; return; }
  if (senha.length < 6) { m.textContent = 'A senha precisa ter pelo menos 6 caracteres.'; return; }
  m.textContent = criar ? 'Criando a conta…' : 'Entrando…'; destaca(bt, true);
  try {
    const j = criar ? await authReq('signup', {email, password: senha}) : await authReq('token?grant_type=password', {email, password: senha});
    if (!j.access_token) {
      // o servidor não diz se o e-mail já existia: nesse caso ele devolve um usuário sem "identidades"
      m.textContent = j.identities && !j.identities.length ? 'Esse e-mail já tem conta. Use “Entrar” com a sua senha, ou “Esqueci a senha”.' : 'Conta criada. Abra o e-mail de confirmação que enviamos e depois toque em “Entrar”.';
      destaca(bt, false); return; }
    const mesma = conta && conta.email === email;
    guardaSessao(j, {expirou: false});
    if (!mesma) { conta.base = undefined; conta.local = temProgresso(S) ? 0 : (S.salvoEm || 0); gravaConta(); }
    portao(); toast('Conectado ☁️'); await sincronizar(); ir(S.plano ? 'hoje' : 'cfg');
  } catch (e) { m.textContent = traduz(e.message); destaca(bt, false); }
}
// "Esqueci a senha": o Supabase manda um link por e-mail; ao tocar nele, o app abre e pede a senha nova
async function esqueci(bt) {
  const email = document.getElementById('lem').value.trim().toLowerCase(), m = document.getElementById('lmsg');
  if (!/^\S+@\S+\.\S+$/.test(email)) { m.textContent = 'Digite o seu e-mail no campo acima e toque de novo em “Esqueci a senha”.'; return; }
  m.textContent = 'Enviando…'; destaca(bt, true);
  try {
    const volta = location.protocol === 'https:' ? location.origin + location.pathname : 'https://residencia270med.github.io/residencia270-pwa/enamed/';
    await authReq('recover?redirect_to=' + encodeURIComponent(volta), {email});
    m.textContent = 'Pronto: o servidor enviou um link para criar uma senha nova. Veja a caixa de entrada e o spam, e abra o link neste aparelho.';
  } catch (e) { m.textContent = traduz(e.message); }
  destaca(bt, false);
}
function voltaDoEmail() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get('error_description')) { history.replaceState(null, '', location.pathname); setTimeout(() => toast('Link inválido ou vencido. Peça outro em Ajustes → Esqueci a senha.'), 300); return; }
  if (!h.get('access_token')) return;
  const j = {access_token: h.get('access_token'), refresh_token: h.get('refresh_token'), expires_in: +h.get('expires_in') || 3600};
  history.replaceState(null, '', location.pathname);
  const tipo = h.get('type');
  setTimeout(async () => {
    let email = ''; try { const r = await fetch(NUVEM.url + '/auth/v1/user', {headers: {apikey: NUVEM.chave, Authorization: 'Bearer ' + j.access_token}}); email = (await r.json()).email || ''; } catch (e) { }
    const mesma = conta && conta.email === email;
    guardaSessao(Object.assign(j, {user: {email}}), {expirou: false});
    if (!mesma) { conta.base = undefined; conta.local = temProgresso(S) ? 0 : (S.salvoEm || 0); gravaConta(); }
    if (tipo === 'recovery') abrirTrocaSenha();
    else toast('Conectado ☁️');
    portao(); sincronizar(); ir(S.plano ? 'hoje' : 'cfg');
  }, 300);
}
function abrirTrocaSenha() {
  abrirSheet(`<h2 style="margin:2px 0 10px">🔑 Senha nova</h2><p class="small">${esc((conta && conta.email) || '')}</p>
    <input type="password" id="nsenha" autocomplete="new-password" placeholder="Senha nova (mínimo 6 caracteres)">
    <p class="tiny muted" id="nsmsg" style="margin-top:8px">Vale também para o app antigo do cronograma, porque a conta é a mesma.</p><div class="row" style="margin-top:10px"><button class="btn pri" onclick="novaSenha()">Salvar senha</button><button class="btn" onclick="fecharSheet()">Cancelar</button></div>`);
}
async function novaSenha() {
  const v = document.getElementById('nsenha').value, m = document.getElementById('nsmsg');
  if (v.length < 6) { m.textContent = 'A senha precisa ter pelo menos 6 caracteres.'; return; }
  m.textContent = 'Salvando…';
  try {
    const r = await fetch(NUVEM.url + '/auth/v1/user', {method: 'PUT', headers: {apikey: NUVEM.chave, Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json'}, body: JSON.stringify({password: v})});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.msg || j.error_description || j.message || ('erro ' + r.status));
    fecharSheet(); toast('Senha nova salva ✅'); if (aba === 'cfg') renderCfg();
  } catch (e) { m.textContent = /same|different/i.test(e.message) ? 'Escolha uma senha diferente da anterior.' : traduz(e.message); }
}
function sair() {
  if (!confirm('Sair da conta neste aparelho? O progresso continua salvo aqui e na conta.')) return;
  const tok = conta && conta.at; conta = null; gravaConta();
  if (tok) fetch(NUVEM.url + '/auth/v1/logout', {method: 'POST', headers: {apikey: NUVEM.chave, Authorization: 'Bearer ' + tok}}).catch(() => {});
  portao(); renderCfg(); toast('Você saiu da conta');
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
function toast(m) { const t = document.getElementById('toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toast.h); toast.h = setTimeout(() => t.style.display = 'none', 2200); }

// ---------------- gerador do cronograma ----------------
// Fila de estudo em "unidades": cada unidade é um tema principal e, quando houver, os complementares da mesma especialidade.
function filaTemas(cfg) {
  const peso = META.peso_area_inep_recente, fila = [];
  for (const tier of ['Ouro', 'Prata', 'Bronze']) {
    // dentro da faixa, alterna as áreas conforme o peso de cada uma na prova; em cada área, do maior escore ao menor
    const porArea = {};
    AREAS.forEach(a => porArea[a] = T.filter(t => t.p === tier && t.a === a && t.n > 0 && !S.estudo[t.id]).sort((x, y) => y.s - x.s));
    const cred = Object.fromEntries(AREAS.map(a => [a, 0]));
    let resta = AREAS.reduce((n, a) => n + porArea[a].length, 0);
    while (resta > 0) {
      AREAS.forEach(a => cred[a] += porArea[a].length ? (peso[a] || .2) : 0);
      const a = AREAS.filter(a => porArea[a].length).sort((x, y) => cred[y] - cred[x])[0];
      cred[a] -= 1; fila.push([porArea[a].shift().id]); resta--;
    }
  }
  if (!cfg.complementar) return fila;
  // complementares não formam um bloco no fim: entram junto de um tema Prata/Bronze da mesma especialidade
  // (ou, se não houver, da mesma área), sempre no anfitrião com menos complementos
  const anfitrioes = fila.filter(u => T[u[0]].p !== 'Ouro');
  const comps = T.filter(t => t.p === 'Complementar' && t.n > 0 && !S.estudo[t.id]).sort((x, y) => y.s - x.s);
  const soltos = [];
  for (const c of comps) {
    let cand = anfitrioes.filter(u => T[u[0]].e === c.e && u.length < 4);           // no máximo 3 complementos por tema
    if (!cand.length) cand = anfitrioes.filter(u => T[u[0]].a === c.a && u.length < 4);
    if (!cand.length) cand = anfitrioes.filter(u => T[u[0]].a === c.a);
    if (!cand.length) { soltos.push([c.id]); continue; }
    cand.reduce((m, u) => u.length < m.length ? u : m).push(c.id);
  }
  return fila.concat(soltos);
}
const custoU = u => u.reduce((s, id) => s + CUSTO[T[id].p], 0);

function gerarPlano(cfg, desde) {
  const ini = desde || cfg.inicio, fim = add(cfg.prova, -1);
  const N = diff(ini, fim) + 1;
  if (N < 7) return {erro: 'O período até a prova precisa ter pelo menos 7 dias.'};
  const dias = [];
  for (let i = 0; i < N; i++) { const d = add(ini, i); dias.push({d, cap: cfg.min[parse(d).getDay()] || 0, itens: [], tipo: 'estudo'}); }
  const F = Math.max(7, Math.min(42, Math.round(N * 0.15), Math.floor(N / 3)));
  const conteudo = dias.slice(0, N - F), final = dias.slice(N - F);
  final.forEach(x => x.tipo = 'final');
  dias.forEach(x => { if (!x.cap) x.tipo = 'folga'; });

  // dias de PROVA COMPLETA (respondida fora do app): espaçados ao longo do período, no dia de mais horas de cada janela,
  // em ordem cronológica; a última fica ~1 semana antes da prova. Se não couberem todas, ficam as mais recentes.
  const pendPC = PROVAS_COMPLETAS.filter(p => !(S.pc[p.id] && S.pc[p.id].data));
  const janela = dias.filter(x => x.d >= add(ini, 3) && x.d <= add(fim, -5));
  const nPC = Math.min(pendPC.length, Math.floor(janela.length / 6));
  const listaPC = pendPC.slice(pendPC.length - nPC);
  const pcDia = cfg.pcDia == null ? 0 : +cfg.pcDia;   // dia da semana escolhido (-1 = o dia com mais horas)
  for (let i = 0; i < nPC; i++) {
    const a = Math.floor(i * janela.length / nPC), b = Math.floor((i + 1) * janela.length / nPC);
    const cand = janela.slice(a, b).filter(x => x.tipo !== 'prova'); if (!cand.length) continue;
    const pref = pcDia >= 0 ? cand.filter(x => parse(x.d).getDay() === pcDia) : [];
    const pool = pref.length ? pref : cand.filter(x => x.cap).length ? cand.filter(x => x.cap) : cand;
    const dia = pref.length ? pref[0] : pool.reduce((m, x) => (x.cap > m.cap || (x.cap === m.cap && parse(x.d).getDay() === 6)) ? x : m);
    dia.tipo = 'prova'; dia.itens = [{k: 'pc', id: listaPC[i].id}];
  }

  // distribui os temas em ritmo uniforme por toda a fase de conteúdo (sem "estourar" o dia)
  const fila = filaTemas(cfg);
  const util = conteudo.filter(x => x.tipo === 'estudo');
  const orc = x => x.cap <= 90 ? x.cap : Math.round(x.cap * 0.75);    // o restante do dia fica para as revisões
  const capTot = util.reduce((s, x) => s + orc(x), 0);
  // TODOS os temas Ouro/Prata/Bronze entram sempre (se o tempo for curto, os dias ficam um pouco mais cheios);
  // os complementares só entram no tempo que sobrar, dos mais importantes para os menos importantes
  let need = 0; const cabem = [], sobra = [];
  for (const u of fila) {
    const prin = u[0];
    if (T[prin].p === 'Complementar') { sobra.push(prin); continue; }
    cabem.push([prin]); need += CUSTO[T[prin].p];
  }
  const needPrin = need;
  const anexos = fila.flatMap(u => T[u[0]].p === 'Complementar' ? [] : u.slice(1).map(id => [id, u[0]])).sort((a, b) => T[b[0]].s - T[a[0]].s);
  for (const [id, host] of anexos) {
    const u = cabem.find(v => v[0] === host);
    if (u && need + CUSTO.Complementar <= capTot) { u.push(id); need += CUSTO.Complementar; } else sobra.push(id);
  }
  fila.filter(u => T[u[0]].p === 'Complementar').forEach(u => { if (need + CUSTO.Complementar <= capTot) { cabem.push([u[0]]); need += CUSTO.Complementar; } else sobra.push(u[0]); });
  const fator = capTot ? need / capTot : 0;           // < 1 quando há folga: o ritmo é reduzido proporcionalmente
  let alvo = cabem.length ? custoU(cabem[0]) / 2 : 0, usado = 0;
  // nenhum dia passa das horas que você tem nele (o complemento de um tema pode ir para o dia seguinte)
  const carga = x => x.itens.reduce((s, i) => s + (i.anexo ? CUSTO.Complementar : CUSTO[T[i.id].p]), 0);
  const poe = (x, u) => u.forEach((id, j) => x.itens.push(j ? {k: 't', id, anexo: u[0]} : {k: 't', id}));
  for (const x of util) {
    alvo += orc(x) * fator;
    while (cabem.length && usado + custoU(cabem[0]) / 2 <= alvo + 0.01) {
      const u = cabem[0];
      if (carga(x) + CUSTO[T[u[0]].p] > x.cap && x.itens.length) break;          // o dia já está cheio
      cabem.shift(); usado += custoU(u);
      const cab = [u[0]]; let c = carga(x) + CUSTO[T[u[0]].p];
      for (const a of u.slice(1)) { if (c + CUSTO.Complementar <= x.cap) { cab.push(a); c += CUSTO.Complementar; } else cabem.unshift([a]); }
      poe(x, cab);
    }
  }
  // o que ainda restou vai para os dias com mais tempo livre (sem passar das horas do dia, se der)
  for (const u of cabem) for (const id of u) {
    const custo = T[id].p === 'Complementar' ? CUSTO.Complementar : CUSTO[T[id].p];
    const x = util.reduce((m, y) => (y.cap - carga(y) > m.cap - carga(m)) ? y : m, util[0]);
    if (T[id].p === 'Complementar' && x.cap - carga(x) < custo) { sobra.push(id); continue; }
    x.itens.push(T[id].p === 'Complementar' && u[0] !== id ? {k: 't', id, anexo: u[0]} : {k: 't', id});
  }
  util.forEach(x => { if (!x.itens.length) x.tipo = 'livre'; });
  // reta final: revisão rápida de Ouro, depois Prata, depois Bronze
  const rf = ['Ouro', 'Prata', 'Bronze'].flatMap(p => T.filter(t => t.p === p && t.n).sort((a, b) => a.rk - b.rk).map(t => t.id));
  for (const x of final) {
    if (x.tipo !== 'final') continue;
    let orc = Math.round(x.cap * 0.8);
    while (rf.length && orc >= CUSTO_RF) { x.itens.push({k: 'rf', id: rf.shift()}); orc -= CUSTO_RF; }
    if (!x.itens.length) x.tipo = 'livre';
  }
  return {criado: hoje(), ini, fim, prova: cfg.prova, dias, naoCouberam: sobra.filter(id => T[id].p !== 'Complementar'), complementaresFora: sobra.filter(id => T[id].p === 'Complementar').length, F,
    aperto: capTot ? Math.round(Math.max(0, needPrin / capTot - 1) * 100) : 0};
}

// cronogramas feitos antes da regra "todos os temas Ouro/Prata/Bronze entram": reorganiza de hoje em diante, mantendo o que já foi feito
function corrigePlano() {
  if (!S.plano || !S.cfg || !(S.plano.naoCouberam || []).length || hoje() >= S.cfg.prova) return;
  const desde = hoje() > S.plano.ini ? hoje() : S.plano.ini;
  if (aplicarPlano(desde)) setTimeout(() => toast('Cronograma reorganizado: agora todos os temas Ouro, Prata e Bronze estão dentro ✅'), 600);
}
function aplicarPlano(desde) {
  const novo = gerarPlano(S.cfg, desde);
  if (novo.erro) { toast(novo.erro); return false; }
  if (desde && S.plano) { novo.dias = S.plano.dias.filter(x => x.d < desde).concat(novo.dias); novo.ini = S.plano.ini; }
  S.plano = novo; S.plano.geradoEm = Date.now(); S.dia = null; salvar(); return true;
}

// ---------------- progresso ----------------
const diaPlano = d => S.plano && S.plano.dias.find(x => x.d === d);
const itemFeito = it => it.k === 't' ? !!S.estudo[it.id] : it.k === 'pc' ? !!(S.pc[it.id] && S.pc[it.id].data) : !!S.rf[it.id];
function revisoesDoDia(d) {
  const out = [], hj = hoje(), prova = S.cfg.prova;
  for (const [id, s] of Object.entries(S.estudo)) {
    const iv = REV_INTERVALOS.slice(); if (S.dom[id] === 1) iv.unshift(3);
    for (const k of iv) {
      const due = add(s, k); if (due >= prova) continue;
      const feito = S.rev[id + '|' + k];
      if (d === hj ? (due <= d && (!feito || feito === d)) : (feito ? feito === d : due === d)) out.push({id: +id, int: k, due});
    }
  }
  return out.sort((a, b) => a.due < b.due ? -1 : 1);
}
function pendentesAte(d) {
  let n = 0; if (!S.plano) return 0;
  for (const x of S.plano.dias) { if (x.d >= d) break; x.itens.forEach(it => { if (!itemFeito(it)) n++; }); }
  return n;
}
function fase(x) {
  if (!x) return ['Fora do cronograma', ''];
  if (x.tipo === 'folga') return ['Descanso', ''];
  if (x.tipo === 'prova') return ['Dia de prova completa', 'Prova'];
  if (x.tipo === 'final') return ['Reta final · revisão', 'Final'];
  if (x.tipo === 'livre') return ['Dia livre · revisões', 'Revisao'];
  const t = x.itens.find(i => i.k === 't' && !i.anexo); return t ? ['Fase ' + T[t.id].p, T[t.id].p] : ['Estudo', ''];
}

// ---------------- componentes ----------------
const areaDot = a => `<span class="areaDot" style="background:var(--${a})"></span>`;
function listaSubtemas(t, check) {
  if (!t.sub || !t.sub.length) return '';
  return `<div class="subs"><div class="subh">Subtemas para estudar</div><ul>` + t.sub.map((s, i) => {
    const k = t.id + '|' + i, ok = S.sub[k];
    return `<li class="${ok ? 'ok' : ''}">${check ? `<input type="checkbox" id="s${k}" ${ok ? 'checked' : ''} onchange="marcarSub('${k}')">` : '<span class="dot">•</span>'}
      <label ${check ? `for="s${k}"` : ''}><b>${esc(s[0])}</b>${s[1] > 1 ? ` <span class="rep">${s[1]}×</span>` : ''}${s[2].length ? `<span class="foco">Pontos-chave: ${esc(s[2].join(' · '))}</span>` : ''}</label></li>`;
  }).join('') + '</ul></div>';
}
function incidencia(t) {
  const f = [];
  if (t.n) f.push(`Incidência 2021–2026: ${t.n}×`);
  if (t.pi) f.push(`${t.pi}/11 provas INEP`);
  if (t.tr === 'aumento') f.push('📈 em alta'); else if (t.tr === 'redução') f.push('📉 em queda');
  return f.map(x => `<span class="fact">${esc(x)}</span>`).join('');
}
function cardTema(t, d, anexo) {
  const feito = S.estudo[t.id], nota = S.notas[t.id], min = S.tempoTema[t.id] || 0;
  const noPlano = S.plano && S.plano.dias.some(x => x.itens.some(i => i.k === 't' && i.id === t.id));
  return `<div class="item ${feito ? 'done' : ''} ${anexo != null ? 'anexo' : ''}" style="--ac:var(--${t.a})">${anexo != null ? `<div class="tiny muted" style="margin-bottom:4px">➕ Complemento de <b>${esc(T[anexo].t)}</b></div>` : ''}
    <div class="top"><div><div class="sub">${areaDot(t.a)}${esc(AREA_NOME[t.a])} · ${esc(t.e)}</div><div class="ttl">${esc(t.t)}</div></div><span class="pill ${t.p}">${t.p.toUpperCase()}</span></div>
    <div class="facts"><span class="fact">⏱️ ${hm(CUSTO[t.p])}</span>${min ? `<span class="fact">🎯 ${hm(min)} de foco</span>` : ''}${incidencia(t)}</div>
    ${anexo != null ? `<details class="q"><summary>▸ Subtemas (${t.sub.length})</summary>${listaSubtemas(t, true)}</details>` : listaSubtemas(t, true)}
    <div class="acts"><button class="act" onclick="abrirFoco(${t.id})">▶ Foco</button><button class="act ${nota ? 'on' : ''}" onclick="abrirNotas(${t.id})">📝 ${nota ? 'Anotações' : 'Anotar'}</button>${!feito && noPlano && anexo == null ? `<button class="act" onclick="adiar(${t.id})">⏭ Adiar</button>` : ''}</div>
    <div class="chk"><input type="checkbox" id="e${t.id}" ${feito ? 'checked' : ''} onchange="marcarEstudo(${t.id},'${d}')"><label for="e${t.id}">${feito ? 'Estudado em ' + fmtShort(feito) : 'Marcar tema como estudado'}</label>
    </div>${feito ? `<div class="domb"><div class="small"><b>Como ficou este tema?</b> <span class="muted">${S.dom[t.id] ? '' : 'Toque numa carinha.'}</span></div>
      <div class="dom">${[[1, '😟', 'Difícil'], [2, '🙂', 'Razoável'], [3, '😎', 'Dominei']].map(([v, e, l]) => `<button class="${S.dom[t.id] === v ? 'on' : ''}" onclick="dominio(${t.id},${v})"><span>${e}</span>${l}</button>`).join('')}</div>
      <div class="tiny muted">${S.dom[t.id] === 1 ? '😟 Ganha uma revisão extra 3 dias depois e entra em “Temas para reforçar” (aba Progresso).' : 'Se marcar 😟 Difícil, o tema ganha uma revisão extra 3 dias depois.'}</div></div>` : ''}</div>`;
}
function cardRev(r) {
  const t = T[r.id], k = r.id + '|' + r.int, feito = S.rev[k], atraso = diff(r.due, hoje());
  return `<div class="item ${feito ? 'done' : ''}" style="--ac:var(--acc)">
    <div class="top"><div><div class="sub">${areaDot(t.a)}${esc(AREA_NOME[t.a])} · revisão de ${r.int} dias · ${hm(CUSTO_REV)}${atraso > 0 && !feito ? ` · <span style="color:var(--warn)">atrasada ${atraso}d</span>` : ''}</div><div class="ttl">${esc(t.t)}</div></div><span class="pill Revisao">REVISÃO</span></div>
    <details class="q"><summary>▸ Subtemas do tema</summary>${listaSubtemas(t, false)}</details>
    <div class="acts">${S.notas[t.id] ? `<button class="act on" onclick="abrirNotas(${t.id})">📝 Ver anotações</button>` : `<button class="act" onclick="abrirNotas(${t.id})">📝 Anotar</button>`}<button class="act" onclick="abrirFoco(${t.id})">▶ Foco</button></div>
    <div class="chk"><input type="checkbox" id="r${k}" ${feito ? 'checked' : ''} onchange="marcarRev('${k}')"><label for="r${k}">${feito ? 'Revisado' : 'Marcar revisão como feita'}</label></div></div>`;
}
function cardRF(it) {
  const t = T[it.id], feito = S.rf[it.id];
  return `<div class="item ${feito ? 'done' : ''}" style="--ac:#d6456f">
    <div class="top"><div><div class="sub">${areaDot(t.a)}${esc(AREA_NOME[t.a])} · revisão final · ${hm(CUSTO_RF)}</div><div class="ttl">${esc(t.t)}</div></div><span class="pill ${t.p}">${t.p.toUpperCase()}</span></div>
    <details class="q"><summary>▸ Subtemas do tema</summary>${listaSubtemas(t, false)}</details>
    ${S.notas[t.id] ? `<div class="acts"><button class="act on" onclick="abrirNotas(${t.id})">📝 Ver anotações</button></div>` : ''}
    <div class="chk"><input type="checkbox" id="f${t.id}" ${feito ? 'checked' : ''} onchange="marcarRF(${t.id})"><label for="f${t.id}">${feito ? 'Revisado' : 'Marcar como revisado'}</label></div></div>`;
}
function cardPC(id, d) {
  const p = PC(id), r = S.pc[id] || {}, feito = !!r.data;
  return `<div class="card" style="border-color:color-mix(in srgb,var(--violet) 45%,transparent)"><h2>📝 Prova completa do dia</h2>
    <div class="item ${feito ? 'done' : ''}" style="--ac:var(--violet)">
      <div class="top"><div><div class="sub">${esc(p.obs)}</div><div class="ttl" style="font-size:18px">${esc(p.rot)}</div></div><span class="pill Prova">PROVA</span></div>
      <div class="small" style="margin-top:8px">Responda a prova <b>inteira</b> no seu banco de questões, como no dia da prova: cronometrada (~5h), sem consulta. Depois corrija e anote aqui quantas acertou.</div>
      <div class="row" style="margin-top:10px"><label class="small muted" for="pa${id}">Acertos</label><input type="number" inputmode="numeric" min="0" max="100" id="pa${id}" value="${r.ac ?? ''}" placeholder="—" style="width:90px;min-height:38px" onchange="notaPC('${id}',this.value)"><span class="small muted">de 100</span></div>
      <div class="chk"><input type="checkbox" id="pc${id}" ${feito ? 'checked' : ''} onchange="marcarPC('${id}','${d}')"><label for="pc${id}">${feito ? 'Prova feita em ' + fmtShort(r.data) : 'Marcar prova como feita'}</label></div></div></div>`;
}
function marcarPC(id, d) { const r = S.pc[id] = S.pc[id] || {}; if (r.data) delete r.data; else r.data = d && d <= hoje() ? d : hoje(); salvar(); rerender(); if (r.data) toast('Prova registrada ✅'); }
function notaPC(id, v) { const r = S.pc[id] = S.pc[id] || {}; const n = parseInt(v, 10); if (isNaN(n)) delete r.ac; else r.ac = Math.max(0, Math.min(100, n)); if (r.ac != null && !r.data) r.data = hoje(); salvar(); if (document.activeElement) document.activeElement.blur(); setTimeout(rerender, 0); }
const kpi = (v, l) => `<div class="kpi"><b>${v}</b><span>${l}</span></div>`;

// ---------------- sequência de dias, atividade e foco ----------------
function diasAtivos() {
  const s = new Set();
  [S.estudo, S.rev, S.rf, S.sub].forEach(o => Object.values(o).forEach(d => s.add(d)));
  Object.entries(S.tempo).forEach(([d, m]) => m > 0 && s.add(d));
  return s;
}
function sequencia() {
  const a = diasAtivos(); let d = hoje(), n = 0;
  if (!a.has(d)) d = add(d, -1);
  while (a.has(d)) { n++; d = add(d, -1); }
  return n;
}
function statusDia(d) {
  const x = diaPlano(d); if (!x) return 'none';
  if (x.tipo === 'folga') return 'folga';
  const n = x.itens.length, ok = x.itens.filter(itemFeito).length;
  if (!n) return 'livre';
  if (ok === n) return 'ok';
  return d < hoje() ? 'late' : 'plan';
}
const COR_ST = {ok: 'var(--acc)', late: '#ff6b81', plan: 'var(--violet)', folga: 'transparent', livre: 'var(--line2)', none: 'transparent'};
function ring(p, cor) {
  const r = 36, c = 2 * Math.PI * r;
  return `<svg width="84" height="84" viewBox="0 0 84 84"><circle cx="42" cy="42" r="${r}" fill="none" stroke="var(--line)" stroke-width="8"/><circle cx="42" cy="42" r="${r}" fill="none" stroke="${cor || 'var(--acc)'}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" style="transition:stroke-dashoffset .5s"/></svg>`;
}

// ---------------- tela Hoje ----------------
function renderHoje() {
  const el = document.getElementById('hoje');
  if (!S.plano) { el.innerHTML = `<div class="card hero"><h2>Bem-vindo 👋</h2><p>Informe a data da prova e as suas horas de estudo. O app monta o cronograma de temas Ouro, Prata e Bronze até o dia da prova.</p><button class="btn pri" onclick="ir('cfg')">Montar meu cronograma</button></div>`; return; }
  const d = S.dia || hoje(), x = diaPlano(d), [fn, fc] = fase(x);
  const revs = revisoesDoDia(d), itens = x ? x.itens : [];
  const tot = itens.length + revs.length, ok = itens.filter(itemFeito).length + revs.filter(r => S.rev[r.id + '|' + r.int]).length;
  const minutos = itens.reduce((m, it) => m + (it.k === 't' ? CUSTO[T[it.id].p] : it.k === 'pc' ? CUSTO_PC : CUSTO_RF), 0) + revs.length * CUSTO_REV;
  const pend = pendentesAte(d), seq = sequencia(), focoHj = S.tempo[d] || 0;
  const novos = itens.filter(i => i.k === 't'), rfs = itens.filter(i => i.k === 'rf');
  // semana (segunda a domingo) do dia selecionado
  const dow = (parse(d).getDay() + 6) % 7, seg = add(d, -dow);
  const semana = Array.from({length: 7}, (_, i) => add(seg, i));
  let corpo = '';
  itens.filter(i => i.k === 'pc').forEach(i => corpo += cardPC(i.id, d));
  if (novos.length) corpo += `<div class="card"><h2>📚 Conteúdo do dia</h2>${novos.map(i => cardTema(T[i.id], d, i.anexo)).join('')}</div>`;
  if (revs.length) corpo += `<div class="card"><h2>🔁 Revisões espaçadas <span class="pill">${revs.length}</span></h2>${revs.map(cardRev).join('')}</div>`;
  if (rfs.length) corpo += `<div class="card"><h2>🎯 Revisão final</h2>${rfs.map(cardRF).join('')}</div>`;
  if (x && x.tipo === 'livre') corpo += `<div class="card"><h2>🌤️ Dia livre</h2><p class="small">Nenhum tema novo hoje. Bom momento para pôr em dia as revisões e reforçar os temas marcados com 😟${pend ? ', ou adiantar o que ficou pendente' : ''}.</p></div>`;
  if (x && x.tipo === 'folga') corpo += `<div class="card"><h2>🌿 Descanso</h2><p class="small">Dia sem estudo programado. Descansar também faz parte do plano.</p></div>`;
  if (!x) corpo += `<div class="card"><p>Esta data está fora do cronograma (${fmtFull(S.plano.ini)} a ${fmtFull(S.plano.fim)}).</p></div>`;
  el.innerHTML = `<div class="grid2"><div>
    <div class="card hero">
      <div class="herotop"><div style="min-width:0"><span class="pill ${fc}">${esc(fn)}</span>
        <div class="dt" style="margin-top:7px">${esc(fmtLong(d))}</div>
        <div class="small muted" style="margin-top:3px">${d === hoje() ? 'Hoje · ' : ''}${x && x.tipo === 'prova' ? 'Prova completa no seu banco de questões · ~5h, sem temas novos' : `~${hm(minutos)} de ${x && x.cap ? hm(x.cap) : '—'} disponíveis`}</div></div>
        <div class="ring">${ring(tot ? ok / tot : 0)}<div class="v"><div>${ok}/${tot}<small>tarefas</small></div></div></div></div>
      <div class="stats"><div class="stat"><b>🔥 ${seq}</b><span>${seq === 1 ? 'dia seguido' : 'dias seguidos'}</span></div><div class="stat"><b>🎯 ${hm(focoHj)}</b><span>de foco ${d === hoje() ? 'hoje' : 'no dia'}</span></div><div class="stat"><b>⏳ ${Math.max(0, diff(hoje(), S.cfg.prova))}</b><span>dias para a prova</span></div></div>
      <div class="week"><button class="arr" onclick="mudaDia(-7)" aria-label="Semana anterior">‹</button><div class="wdays">${semana.map(w => `<button class="wd ${w === d ? 'sel' : ''} ${w === hoje() ? 'hj' : ''}" onclick="S.dia='${w}';gravarLocal();renderHoje()">${DIAS_SEM[parse(w).getDay()].slice(0, 3)}<b>${parse(w).getDate()}</b><i style="background:${COR_ST[statusDia(w)]}"></i></button>`).join('')}</div><button class="arr" onclick="mudaDia(7)" aria-label="Próxima semana">›</button></div>
    </div>
    ${hoje() > S.cfg.prova ? (() => { const nx = proximaEd(); return `<div class="card note">🎓 <b>A prova de ${fmtFull(S.cfg.prova)} já passou.</b> ${nx ? `Próxima: <b>${nx.rot}</b> (${fmtFull(edData(nx.id))}${edOficial(nx.id) ? '' : ', prevista'}).` : ''}
      <div class="row" style="margin-top:9px"><button class="btn sm pri" onclick="novoCiclo(false)">Continuar de onde parei</button><button class="btn sm" onclick="novoCiclo(true)">Recomeçar ciclo (revisar tudo)</button></div>
      <div class="tiny muted" style="margin-top:6px">“Continuar”: só o que falta + revisão final. “Recomeçar”: todos os temas de novo, do Ouro ao Bronze. Seu histórico fica guardado.</div></div>`; })() : ''}
    ${S.cfg.prova === '2027-09-12' ? `<div class="card note warn">📅 A data da prova está em <b>12/09/2027</b>. A próxima prova é o ENAMED de <b>abril/2027</b>: abra <b>Ajustes</b>, mude a data e toque em <b>Gerar de novo do início</b>.<div class="row" style="margin-top:8px"><button class="btn sm pri" onclick="ir('cfg')">Ajustar agora</button></div></div>` : ''}
    ${corpo}</div><div class="side">
    <div class="card"><h2>📌 Acompanhamento</h2>
      ${pend ? `<div class="note warn">🔴 <b>${pend} ${pend === 1 ? 'tarefa pendente' : 'tarefas pendentes'}</b> de dias anteriores.<div class="row" style="margin-top:8px"><button class="btn sm pri" onclick="replanejarAgora()">Replanejar a partir de hoje</button></div></div>` : '<div class="note">✅ Tudo em dia até aqui.</div>'}
      <div class="kpis" style="margin-top:10px">${kpi(Object.keys(S.estudo).length, 'temas estudados')}${kpi(Object.keys(S.rev).length, 'revisões feitas')}</div>
      ${(() => { const x = S.plano.dias.find(x => x.d >= hoje() && x.tipo === 'prova' && !itemFeito(x.itens[0])); return x ? `<div class="note" style="margin-top:10px;cursor:pointer" onclick="S.dia='${x.d}';gravarLocal();renderHoje();scrollTo(0,0)">📝 Próxima prova completa: <b>${esc(PC(x.itens[0].id).rot)}</b> · ${DIAS_SEM[parse(x.d).getDay()]} ${fmtShort(x.d)}</div>` : ''; })()}</div>
    <div class="card"><h2>🧭 Ir para</h2><div class="row"><button class="btn sm" onclick="mudaDia(-1)">← Dia anterior</button><button class="btn sm" onclick="S.dia=null;gravarLocal();renderHoje()">Hoje</button><button class="btn sm" onclick="mudaDia(1)">Próximo →</button></div>
      <input type="date" style="margin-top:10px" value="${d}" min="${S.plano.ini}" max="${S.plano.fim}" onchange="S.dia=this.value||null;gravarLocal();renderHoje()">
      <div class="tiny muted" style="margin-top:8px">Dica: deslize para os lados para trocar de dia.</div></div>
    <div class="card"><div class="row" style="justify-content:space-between"><span class="small"><b style="color:var(--ouro)">Ouro</b> principais · <b style="color:var(--prata)">Prata</b> secundários · <b style="color:var(--bronze)">Bronze</b> terciários</span></div></div>
  </div></div>`;
}

function renderPlano() {
  const el = document.getElementById('plano');
  if (!S.plano) { el.innerHTML = '<div class="card">Gere o cronograma em Ajustes.</div>'; return; }
  const f = renderPlano.f = renderPlano.f || {q: '', a: '', p: '', s: ''};
  const hj = hoje(), q = f.q.toLowerCase();
  const dias = S.plano.dias.filter(x => {
    const ts = x.itens.filter(i => i.k !== 'pc').map(i => T[i.id]);
    if (q && !ts.some(t => (t.t + ' ' + t.e + ' ' + t.sub.map(s => s[0]).join(' ')).toLowerCase().includes(q))) return false;
    if (f.a && !ts.some(t => t.a === f.a)) return false;
    if (f.p === 'Prova completa' ? x.tipo !== 'prova' : f.p && !x.itens.some(i => i.k === 't' && T[i.id].p === f.p)) return false;
    const done = x.itens.length && x.itens.every(itemFeito);
    if (f.s === 'ok' && !done) return false;
    if (f.s === 'pend' && (done || !x.itens.length)) return false;
    return true;
  });
  let mes = '', html = '';
  for (const x of dias) {
    const m = parse(x.d).toLocaleDateString('pt-BR', {month: 'long', year: 'numeric'});
    if (m !== mes) { if (mes) html += '</div>'; html += `<div class="month" id="m${x.d.slice(0, 7)}">${m}</div><div class="days">`; mes = m; }
    const ok = x.itens.filter(itemFeito).length, n = x.itens.length, [, fc] = fase(x);
    const cor = {Ouro: 'var(--ouro)', Prata: 'var(--prata)', Bronze: 'var(--bronze)', Complementar: 'var(--comp)', Final: '#d6456f', Revisao: 'var(--acc)', Prova: 'var(--violet)'}[fc] || 'var(--line)';
    const resumo = x.tipo === 'folga' ? 'descanso' : x.tipo === 'prova' ? '📝 ' + PC(x.itens[0].id).rot : n ? x.itens.map(i => T[i.id].t).join(' · ') : 'dia livre';
    html += `<button class="dbtn ${x.d === hj ? 'today' : ''} ${n && ok === n ? 'ok' : ''} ${x.d < hj && ok < n ? 'late' : ''}" style="--ac:${cor}" onclick="S.dia='${x.d}';gravarLocal();ir('hoje')">
      <b>${DIAS_SEM[parse(x.d).getDay()]} ${fmtShort(x.d)}</b><div class="k">${esc(resumo)}</div>${n ? `<div class="mb"><div style="width:${ok / n * 100}%"></div></div>` : ''}</button>`;
  }
  if (mes) html += '</div>';
  const nt = S.plano.dias.reduce((s, x) => s + x.itens.filter(i => i.k === 't').length, 0);
  el.innerHTML = `<div class="card"><h2>🗓️ Roteiro completo até a prova</h2>
    <p class="small muted">${fmtFull(S.plano.ini)} → ${fmtFull(S.plano.fim)} · ${S.plano.dias.length} dias · ${nt} temas · ${S.plano.dias.filter(x => x.tipo === 'prova').length} provas completas · reta final de revisão: ${S.plano.F} dias</p>
    <div class="filters"><input class="full" type="search" placeholder="Buscar tema ou subtema…" value="${esc(f.q)}" oninput="renderPlano.f.q=this.value;refiltra('plano')">
      <select onchange="renderPlano.f.a=this.value;renderPlano()"><option value="">Áreas</option>${AREAS.map(a => `<option value="${a}" ${f.a === a ? 'selected' : ''}>${AREA_NOME[a]}</option>`).join('')}</select>
      <select onchange="renderPlano.f.p=this.value;renderPlano()"><option value="">Prioridades</option>${TIERS.concat('Prova completa').map(p => `<option ${f.p === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
      <select onchange="renderPlano.f.s=this.value;renderPlano()"><option value="">Todos</option><option value="pend" ${f.s === 'pend' ? 'selected' : ''}>Pendentes</option><option value="ok" ${f.s === 'ok' ? 'selected' : ''}>Concluídos</option></select></div>
    <div class="chips">${[...new Set(S.plano.dias.map(x => x.d.slice(0, 7)))].map(k => `<button class="chip ${k === hj.slice(0, 7) ? 'on' : ''}" onclick="document.getElementById('m${k}')?.scrollIntoView({behavior:'smooth'})">${parse(k + '-01').toLocaleDateString('pt-BR', {month: 'short', year: '2-digit'})}</button>`).join('')}</div>
    <div class="row" style="margin-bottom:6px"><button class="btn sm" onclick="document.querySelector('#plano .dbtn.today')?.scrollIntoView({behavior:'smooth',block:'center'})">📍 Ir para hoje</button><span class="tiny muted"><b style="color:var(--acc)">●</b> concluído · <b style="color:#ff6b81">●</b> atrasado · toque no dia para abrir</span></div>
    ${html || '<p class="muted">Nada encontrado.</p>'}</div>`;
}
let _tm;
function refiltra(sec) { clearTimeout(_tm); _tm = setTimeout(() => { const y = scrollY; R[sec](); const i = document.querySelector(`#${sec} input[type=search]`); i.focus(); i.setSelectionRange(i.value.length, i.value.length); scrollTo(0, y); }, 300); }

function quandoTema(id) {
  if (S.estudo[id]) return `✅ estudado ${fmtShort(S.estudo[id])}`;
  if (!S.plano) return '';
  const x = S.plano.dias.find(x => x.itens.some(i => i.k === 't' && i.id === id));
  return x ? `📅 ${fmtShort(x.d)}` : (S.plano.naoCouberam.includes(id) ? '⚠️ não coube' : 'fora do cronograma');
}
function renderTemas() {
  const el = document.getElementById('temas');
  const f = renderTemas.f = renderTemas.f || {q: '', a: '', p: '', s: ''};
  const q = f.q.toLowerCase();
  const lista = T.filter(t => t.n > 0 && (!f.a || t.a === f.a) && (!f.p || t.p === f.p)
    && (!q || (t.t + ' ' + t.e + ' ' + t.sub.map(s => s[0] + ' ' + s[2].join(' ')).join(' ')).toLowerCase().includes(q))
    && (!f.s || (f.s === 'ok' ? S.estudo[t.id] : !S.estudo[t.id])));
  let html = '';
  for (const a of AREAS) {
    const la = lista.filter(t => t.a === a); if (!la.length) continue;
    const esp = [...new Set(la.map(t => t.e))].sort((x, y) => la.filter(t => t.e === y).reduce((s, t) => s + t.n, 0) - la.filter(t => t.e === x).reduce((s, t) => s + t.n, 0));
    const est = la.filter(t => S.estudo[t.id]).length;
    html += `<details class="grp" ${f.a || q ? 'open' : ''}><summary><span>${areaDot(a)}${AREA_NOME[a]}</span><span style="text-align:right"><span class="small muted">${est}/${la.length} ▾</span><div class="bar"><div style="width:${est / la.length * 100}%;background:var(--${a})"></div></div></span></summary>`;
    for (const e of esp) {
      html += `<div class="esp">${esc(e)}</div>`;
      for (const t of la.filter(t => t.e === e).sort((x, y) => x.rk - y.rk)) {
        html += `<details class="item" style="--ac:var(--${a});padding:10px 12px"><summary style="list-style:none;cursor:pointer"><div class="top"><div><div class="ttl" style="font-size:14px">${esc(t.t)}</div><div class="sub">${t.sub.length} subtemas · ${quandoTema(t.id)}${S.notas[t.id] ? ' · 📝' : ''}</div></div><span class="pill ${t.p}">${t.p.toUpperCase()}</span></div></summary>
          <div class="facts"><span class="fact">⏱️ ${hm(CUSTO[t.p])}</span>${incidencia(t)}</div>${listaSubtemas(t, true)}
          <div class="acts"><button class="act" onclick="abrirFoco(${t.id})">▶ Foco</button><button class="act ${S.notas[t.id] ? 'on' : ''}" onclick="abrirNotas(${t.id})">📝 ${S.notas[t.id] ? 'Anotações' : 'Anotar'}</button></div>
          <div class="chk"><input type="checkbox" id="te${t.id}" ${S.estudo[t.id] ? 'checked' : ''} onchange="marcarEstudo(${t.id},hoje())"><label for="te${t.id}">${S.estudo[t.id] ? 'Estudado' : 'Marcar tema como estudado'}</label></div></details>`;
      }
    }
    html += '</details>';
  }
  el.innerHTML = `<div class="card"><h2>🗺️ Mapa de temas + prioridades</h2>
    <p class="small muted">Todos os temas de ENARE, ENAMED e Revalida (2021–2026), por área e especialidade, com os subtemas de cada um.</p>
    <div class="row" style="margin-bottom:10px">${TIERS.map(p => `<span class="pill ${p}">${p} ${T.filter(t => t.p === p && t.n).length}</span>`).join(' ')}</div>
    <div class="small" style="margin-bottom:10px"><b style="color:var(--ouro)">Ouro</b> = temas principais · <b style="color:var(--prata)">Prata</b> = secundários · <b style="color:var(--bronze)">Bronze</b> = terciários · <b style="color:#aab4c5">Complementar</b> = apareceram pouco</div>
    <div class="filters"><input class="full" type="search" placeholder="Buscar tema ou subtema…" value="${esc(f.q)}" oninput="renderTemas.f.q=this.value;refiltra('temas')">
      <select onchange="renderTemas.f.a=this.value;renderTemas()"><option value="">Áreas</option>${AREAS.map(a => `<option value="${a}" ${f.a === a ? 'selected' : ''}>${AREA_NOME[a]}</option>`).join('')}</select>
      <select onchange="renderTemas.f.p=this.value;renderTemas()"><option value="">Prioridades</option>${TIERS.map(p => `<option ${f.p === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
      <select onchange="renderTemas.f.s=this.value;renderTemas()"><option value="">Todos</option><option value="pend" ${f.s === 'pend' ? 'selected' : ''}>Não estudados</option><option value="ok" ${f.s === 'ok' ? 'selected' : ''}>Estudados</option></select></div>
    <div class="small muted">${lista.length} temas</div>${html}</div>`;
}

function renderPerf() {
  const el = document.getElementById('perf');
  const rel = T.filter(t => t.n > 0);
  const hb = (lab, ok, tot, cor) => `<div class="hb"><span>${lab}</span><div class="t"><div style="width:${tot ? ok / tot * 100 : 0}%;background:${cor}"></div></div><b>${ok}/${tot}</b></div>`;
  const porTier = TIERS.map(p => { const l = rel.filter(t => t.p === p); return [p, l.filter(t => S.estudo[t.id]).length, l.length]; });
  const porArea = AREAS.map(a => { const l = rel.filter(t => t.a === a); return [a, l.filter(t => S.estudo[t.id]).length, l.length]; });
  const base = rel.filter(t => t.p !== 'Complementar'), est = base.filter(t => S.estudo[t.id]).length;
  const dom1 = Object.entries(S.dom).filter(([, v]) => v === 1).map(([id]) => T[id]);
  const atraso = S.cfg ? revisoesDoDia(hoje()).filter(r => r.due < hoje()).length : 0;
  const plan = S.plano ? S.plano.dias.filter(x => x.d < hoje()).reduce((s, x) => s + x.itens.filter(i => i.k === 't').length, 0) : 0;
  const nEst = Object.keys(S.estudo).length;
  const focoTot = Object.values(S.tempo).reduce((a, b) => a + b, 0);
  // últimos 14 dias: minutos de foco e tarefas concluídas
  const dias14 = Array.from({length: 14}, (_, i) => add(hoje(), i - 13));
  const tarefas = d => [S.estudo, S.rev, S.rf].reduce((n, o) => n + Object.values(o).filter(v => v === d).length, 0);
  const maxM = Math.max(30, ...dias14.map(d => S.tempo[d] || 0)), maxT = Math.max(2, ...dias14.map(tarefas));
  const chart = (fn, max, fmt) => `<div class="chart">${dias14.map(d => `<div class="c ${d === hoje() ? 'hj' : ''}"><em>${fn(d) ? fmt(fn(d)) : ''}</em><div style="height:${fn(d) / max * 100}%"></div><span>${parse(d).getDate()}</span></div>`).join('')}</div>`;
  const topFoco = Object.entries(S.tempoTema).sort((a, b) => b[1] - a[1]).slice(0, 8);
  el.innerHTML = `<div class="card hero"><div class="herotop"><div><h2 style="margin:0 0 4px">📊 Seu progresso</h2><div class="small muted">Ouro + Prata + Bronze estudados</div>
      <div class="stats"><div class="stat"><b>🔥 ${sequencia()}</b><span>dias seguidos</span></div><div class="stat"><b>🎯 ${hm(focoTot)}</b><span>de foco</span></div><div class="stat"><b>🔁 ${Object.keys(S.rev).length}</b><span>revisões</span></div></div></div>
      <div class="ring">${ring(base.length ? est / base.length : 0)}<div class="v"><div>${Math.round(est / base.length * 100)}%<small>${est}/${base.length}</small></div></div></div></div>
    ${S.plano ? `<div class="note ${nEst < plan ? 'warn' : ''}" style="margin-top:12px">${nEst >= plan ? '✅ No ritmo:' : '⚠️ Abaixo do ritmo:'} ${plan} temas planejados até ontem, ${nEst} estudados.${atraso ? ` ${atraso} revisões atrasadas.` : ''}</div>` : ''}</div>
    <div class="grid2"><div>
    <div class="card"><h2>⏱️ Minutos de foco · últimos 14 dias</h2>${focoTot ? chart(d => S.tempo[d] || 0, maxM, v => v) : '<p class="small muted">Use o botão ▶ Foco nos temas para registrar seu tempo de estudo.</p>'}</div>
    <div class="card"><h2>✅ Tarefas concluídas · últimos 14 dias</h2>${chart(tarefas, maxT, v => v)}</div>
    <div class="card"><h2>Por prioridade</h2>${porTier.map(([p, o, t]) => hb(`<span class="pill ${p}">${p}</span>`, o, t, p === 'Complementar' ? 'var(--comp)' : `var(--${p.toLowerCase()})`)).join('')}</div>
    <div class="card"><h2>Por grande área</h2>${porArea.map(([a, o, t]) => hb(`${areaDot(a)}${AREA_NOME[a]}`, o, t, `var(--${a})`)).join('')}</div>
    </div><div class="side">
    <div class="card"><h2>📝 Provas completas</h2><p class="small muted">Respondidas no seu banco de questões, em ordem cronológica.</p>
      ${PROVAS_COMPLETAS.map(p => { const r = S.pc[p.id] || {}, x = S.plano && S.plano.dias.find(x => x.itens.some(i => i.k === 'pc' && i.id === p.id));
        return `<div class="tema"><span class="small">${r.data ? '✅' : x ? '📅' : '·'} ${esc(p.rot)}</span><span class="small ${r.data ? '' : 'muted'}">${r.data ? (r.ac != null ? `<b>${r.ac}/100</b>` : 'feita') + ' · ' + fmtShort(r.data) : x ? fmtShort(x.d) : 'fora do roteiro'}</span></div>`; }).join('')}</div>
    ${topFoco.length ? `<div class="card"><h2>🎯 Onde você mais focou</h2>${topFoco.map(([id, m]) => `<div class="tema"><span class="small">${areaDot(T[id].a)}${esc(T[id].t)}</span><b class="small">${hm(m)}</b></div>`).join('')}</div>` : ''}
    <div class="card"><h2>😟 Temas para reforçar</h2><p class="small muted">Depois de marcar um tema como estudado (tela Hoje), aparece “Como ficou este tema?”. Os que você marcar com 😟 Difícil aparecem aqui e ganham uma revisão extra 3 dias depois.</p>
      ${dom1.map(t => `<div class="tema"><span class="small">${areaDot(t.a)}${esc(t.t)}</span><span class="pill ${t.p}">${t.p}</span></div>`).join('') || '<p class="small muted">Nenhum ainda.</p>'}</div>
    ${Object.keys(S.notas).length ? `<div class="card"><h2>📝 Suas anotações</h2>${Object.keys(S.notas).map(id => `<div class="tema"><span class="small">${areaDot(T[id].a)}${esc(T[id].t)}</span><button class="btn sm" onclick="abrirNotas(${id})">Abrir</button></div>`).join('')}</div>` : ''}
    ${S.plano && S.plano.naoCouberam.length ? `<div class="card"><h2>⚠️ Não couberam</h2><p class="small">${S.plano.naoCouberam.length} temas não couberam nas horas disponíveis: ${S.plano.naoCouberam.slice(0, 30).map(id => esc(T[id].t)).join(', ')}${S.plano.naoCouberam.length > 30 ? '…' : ''}</p></div>` : ''}
    </div></div>`;
}

// ---------------- ajustes ----------------
const cfgPadrao = () => ({inicio: hoje(), ed: '2027.1', prova: edData('2027.1'), oficial: edOficial('2027.1'), min: [120, 240, 240, 240, 240, 240, 300], complementar: true, pcDia: 0});
function renderCfg(rasc) {
  const el = document.getElementById('cfg'), c = rasc || S.cfg || cfgPadrao();
  const prev = gerarPlano(c);
  const nt = prev.dias ? prev.dias.reduce((s, x) => s + x.itens.filter(i => i.k === 't').length, 0) : 0;
  const media = prev.dias ? (nt / Math.max(1, prev.dias.filter(x => x.tipo === 'estudo').length)).toFixed(1).replace('.', ',') : 0;
  el.innerHTML = cartaoConta() + `<div class="card"><h2>⚙️ ${S.cfg ? 'Ajustes do cronograma' : 'Montar meu cronograma'}</h2>
    <div class="grid2"><div>
      <label class="small muted">Início dos estudos</label><input type="date" id="ci" value="${c.inicio}">
      <label class="small muted" style="display:block;margin-top:12px">Qual prova você vai fazer?</label>
      <input type="hidden" id="ced" value="${c.ed || '2027.1'}">
      <div style="display:grid;gap:6px;margin-top:4px">${EDICOES.filter(e => edData(e.id) > hoje() || e.id === c.ed).map(e => { const sel = (c.ed || '2027.1') === e.id, dt = sel ? c.prova : edData(e.id), of = sel ? c.oficial : edOficial(e.id);
        return `<button type="button" class="dbtn" style="--ac:${sel ? 'var(--acc)' : 'var(--line2)'};${sel ? 'outline:2px solid var(--acc)' : ''}" onclick="escolheEd('${e.id}')"><b>${sel ? '◉' : '○'} ${e.rot}</b><div class="k">${e.janela} · ${fmtFull(dt)} ${of ? '✅ data oficial' : '(prevista)'}</div></button>`; }).join('')}</div>
      <label class="small muted" style="display:block;margin-top:10px">Data desta prova</label><input type="date" id="cp" value="${c.prova}">
      <label class="small" style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" id="cof" ${c.oficial ? 'checked' : ''}> Data oficial (edital do INEP publicado)</label>
      <div class="tiny muted" style="margin-top:4px">Desde 2027 o ENAMED tem duas provas por ano. Enquanto o INEP não publica o edital, a data é uma previsão. Quando sair a data oficial, corrija aqui e toque em “Replanejar a partir de hoje”.</div>
      <label class="small muted" style="display:block;margin-top:12px">Horas de estudo por dia da semana (0 = descanso)</label>
      <div class="wk">${DIAS_SEM.map((d, i) => `<div><label>${d}</label><input type="number" inputmode="decimal" min="0" max="14" step="0.5" id="h${i}" value="${(c.min[i] || 0) / 60}"></div>`).join('')}</div>
      <label class="small muted" style="display:block;margin-top:12px">Dia das provas completas (ENARE, Revalida e ENAMED anteriores, cerca de 5h)</label>
      <select id="cpd">${[[-1, 'Automático (o dia com mais horas)'], ...['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'].map((d, i) => [i, d])].map(([v, l]) => `<option value="${v}" ${(c.pcDia == null ? 0 : +c.pcDia) === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <div class="tiny muted" style="margin-top:4px">Nesse dia não entram temas novos, só a prova. Escolher um dia com menos horas de estudo deixa mais tempo para os temas.</div>
      <label class="small" style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" id="cc" ${c.complementar ? 'checked' : ''}> Incluir os ${T.filter(t => t.p === 'Complementar' && t.n).length} temas complementares como complementos dos temas Prata/Bronze da mesma especialidade</label>
      <div class="row" style="margin-top:14px"><button class="btn pri" onclick="salvarCfg(false)">${S.cfg ? 'Gerar de novo do início' : 'Gerar cronograma'}</button>
      ${S.plano ? '<button class="btn" onclick="salvarCfg(true)">Replanejar a partir de hoje</button>' : ''}</div>
      <div class="tiny muted" style="margin-top:6px">“Replanejar” mantém o histórico e o que você já estudou e redistribui o que falta de hoje até a prova.</div>
    </div><div>
      <div class="note"><b>Prévia</b><br>${prev.erro ? esc(prev.erro) : `${prev.dias.length} dias · ${nt} temas (≈${media} por dia de estudo) · reta final de ${prev.F} dias${prev.naoCouberam.length ? `<br><span style="color:var(--warn)">⚠️ ${prev.naoCouberam.length} temas não cabem: aumente as horas ou mude a data.</span>` : '<br>✅ Todos os temas Ouro, Prata e Bronze estão no cronograma.'}${prev.aperto ? `<br><span style="color:var(--warn)">⚠️ Para caber todos os temas, os dias de estudo ficam cerca de ${prev.aperto}% mais cheios (sobra menos tempo para as revisões). Se puder, aumente um pouco as horas.</span>` : ''}${prev.complementaresFora ? `<br><span class="tiny">${prev.complementaresFora} complementares ficaram de fora por falta de tempo.</span>` : ''}`}</div>
      <div class="note" style="margin-top:10px"><b>Como o cronograma é montado</b><br>
        1) <b style="color:var(--ouro)">Ouro</b> → <b style="color:var(--prata)">Prata</b> → <b style="color:var(--bronze)">Bronze</b>: primeiro os temas principais, alternando as áreas conforme o peso de cada uma na prova.<br>
        2) Cada tema vem com os subtemas e pontos-chave que você precisa dominar.<br>
        3) Tempo por tema: Ouro 2h, Prata 1h30, Bronze 1h, usando até 75% das horas do dia. O restante fica para as revisões.<br>
        4) Cada tema estudado gera revisões automáticas com 7, 30 e 90 dias, e com 3 dias se você marcar 😟.<br>
        5) Os complementares (caíram 1–2 vezes) não ficam acumulados no fim: cada um entra no mesmo dia de um tema Prata ou Bronze da mesma especialidade, como complemento curto (40 min).<br>6) Na reta final, revisão rápida de todos os temas Ouro, depois Prata e Bronze.<br>
        <span class="tiny muted">As prioridades vêm da análise de ${META.n_questoes} questões do ENARE 2021/22–2024/25, do Revalida 2022/1–2026/1 e do ENAMED 2025–2026. Pesaram mais os temas que se repetem nas provas do INEP, que é a banca do ENAMED.</span></div>
    </div></div></div>
    <div class="card"><h2>🎨 Aparência e foco</h2><label class="small muted">Tema</label>
      <div class="seg" style="margin:4px 0 12px">${[['auto', 'Automático'], ['escuro', 'Escuro'], ['claro', 'Claro']].map(([k, l]) => `<button class="${(S.visual || 'auto') === k ? 'on' : ''}" onclick="S.visual='${k}';salvar();aplicaTema();renderCfg()">${l}</button>`).join('')}</div>
      <label class="small muted">Duração padrão do foco</label>
      <div class="seg" style="margin-top:4px">${[25, 50, 90].map(m => `<button class="${(S.focoMin || 25) === m ? 'on' : ''}" onclick="S.focoMin=${m};salvar();renderCfg()">${m} min</button>`).join('')}</div></div>
    <div class="card"><h2>💾 Backup</h2><p class="small muted">Tudo é salvo automaticamente neste aparelho a cada toque: temas, subtemas, anotações, foco e provas. Só some se você tocar em “Apagar tudo” ou limpar os dados do app/navegador. Para levar para outro aparelho, ou por segurança, exporte de vez em quando.</p>
      <div class="row"><button class="btn" onclick="exportar()">Exportar progresso</button><button class="btn" onclick="importar()">Importar progresso</button><button class="btn dng" onclick="zerar()">Apagar tudo</button></div></div>
    <div class="card"><h2>📱 Instalar no iPhone</h2><p class="small">No Safari, toque em <b>Compartilhar</b> (□↑) e depois em <b>Adicionar à Tela de Início</b>. O app abre em tela cheia e funciona sem internet.</p></div>`;
  ['ci', 'cp', 'cof', 'cc', 'cpd', ...DIAS_SEM.map((_, i) => 'h' + i)].forEach(id => document.getElementById(id).addEventListener('change', () => renderCfg(lerCfg())));
}
const lerCfg = () => ({inicio: document.getElementById('ci').value, prova: document.getElementById('cp').value, ed: document.getElementById('ced').value, oficial: document.getElementById('cof').checked,
  min: DIAS_SEM.map((_, i) => Math.round((+document.getElementById('h' + i).value || 0) * 60)), complementar: document.getElementById('cc').checked, pcDia: +document.getElementById('cpd').value});
function escolheEd(id) { const c = lerCfg(); c.ed = id; c.prova = edData(id); c.oficial = edOficial(id); renderCfg(c); }
// prova passou: organiza para a próxima edição
function proximaEd() { const i = EDICOES.findIndex(e => e.id === (S.cfg && S.cfg.ed)); return EDICOES.find((e, j) => j > i && edData(e.id) > hoje()); }
function novoCiclo(recomecar) {
  const nx = proximaEd(); if (!nx) return toast('Cadastre a data da próxima prova em Ajustes.');
  const msg = recomecar ? `Recomeçar o ciclo para o ${nx.rot}? Seu progresso atual fica guardado no histórico e todos os temas voltam ao roteiro (ótimo para revisar tudo).` : `Organizar para o ${nx.rot}? O que você já estudou continua marcado; o roteiro passa a ter só o que falta + revisão final.`;
  if (!confirm(msg)) return;
  S.ciclos = (S.ciclos || []).concat({ed: S.cfg.ed || '', prova: S.cfg.prova, fim: hoje(), estudo: S.estudo, sub: S.sub, rev: S.rev, rf: S.rf, dom: S.dom, pc: S.pc});
  if (recomecar) { S.estudo = {}; S.sub = {}; S.rev = {}; S.dom = {}; S.pc = {}; }
  S.rf = {};
  S.cfg = Object.assign({}, S.cfg, {ed: nx.id, prova: edData(nx.id), oficial: edOficial(nx.id), inicio: hoje()});
  S.plano = null;
  if (aplicarPlano(null)) { toast(`Cronograma pronto para o ${nx.rot} ✅`); ir('hoje'); }
}
function salvarCfg(replanejar) {
  const c = lerCfg();
  if (!c.inicio || !c.prova || c.prova <= c.inicio) return toast('Confira as datas.');
  if (!c.min.some(Boolean)) return toast('Defina horas em pelo menos um dia.');
  S.edDatas = S.edDatas || {}; S.edDatas[c.ed] = {data: c.prova, oficial: c.oficial};
  if (!replanejar && S.plano && !confirm('Gerar de novo do início? O que você já estudou continua marcado; só a distribuição dos dias muda.')) return;
  S.cfg = c;
  if (aplicarPlano(replanejar ? (hoje() > c.inicio ? hoje() : c.inicio) : null)) { toast('Cronograma pronto ✅'); ir('hoje'); }
}
function exportar() {
  const nome = `cronograma-enamed-${hoje()}.json`;
  if (window.AndroidApp && AndroidApp.salvar) { AndroidApp.salvar(nome, JSON.stringify(S)); return; }   // APK: grava em Downloads
  const b = new Blob([JSON.stringify(S)], {type: 'application/json'}), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = nome; a.click();
}
function importar() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json,.json';
  i.onchange = () => { const r = new FileReader(); r.onload = () => { try { S = Object.assign(padrao(), JSON.parse(r.result)); salvar(); toast('Progresso importado'); ir('hoje'); } catch (e) { toast('Arquivo inválido'); } }; r.readAsText(i.files[0]); };
  i.click();
}
function zerar() { if (confirm(conta ? 'Apagar cronograma e progresso? Você está conectado: isso apaga também na conta, em todos os aparelhos.' : 'Apagar cronograma e progresso deste aparelho?') && confirm('Tem certeza? Não dá para desfazer.')) { S = padrao(); salvar(); ir('cfg'); } }

// ---------------- adiar ----------------
function adiar(id) {
  const de = S.plano.dias.find(x => x.itens.some(i => i.k === 't' && i.id === id));
  if (!de) return;
  const mov = de.itens.filter(i => i.k === 't' && (i.id === id || i.anexo === id));
  const base = de.d < hoje() ? hoje() : de.d;
  const alvo = S.plano.dias.find(x => x.d > base && x.cap > 0 && (x.tipo === 'estudo' || x.tipo === 'livre'));
  if (!alvo) return toast('Não há outro dia de estudo antes da reta final.');
  de.itens = de.itens.filter(i => !mov.includes(i)); if (!de.itens.length && de.tipo === 'estudo') de.tipo = 'livre';
  alvo.itens.push(...mov); alvo.tipo = 'estudo';
  salvar(); rerender(); toast(`Movido para ${DIAS_SEM[parse(alvo.d).getDay()]} ${fmtShort(alvo.d)}`);
}
function replanejarAgora() { if (confirm('Redistribuir tudo o que falta de hoje até a prova?')) { if (aplicarPlano(hoje() > S.cfg.inicio ? hoje() : S.cfg.inicio)) { toast('Cronograma replanejado ✅'); rerender(); } } }

// ---------------- folha inferior ----------------
function abrirSheet(html) { const s = document.getElementById('sheet'); s.innerHTML = '<div class="grab"></div>' + html; document.getElementById('veil').style.display = 'block'; requestAnimationFrame(() => s.classList.add('open')); }
function fecharSheet() { document.getElementById('sheet').classList.remove('open'); document.getElementById('veil').style.display = 'none'; clearInterval(tick.h); atualizaPill(); }

// ---------------- anotações ----------------
function abrirNotas(id) {
  const t = T[id];
  abrirSheet(`<div class="sub">${areaDot(t.a)}${esc(AREA_NOME[t.a])} · ${esc(t.e)}</div><h2 style="margin:2px 0 10px">📝 ${esc(t.t)}</h2>
    <textarea id="nota" rows="12" placeholder="Resumo, macetes, condutas, o que você errou… (fica salvo só neste aparelho)" style="min-height:240px;line-height:1.5">${esc(S.notas[id] || '')}</textarea>
    <div class="row" style="margin-top:10px;justify-content:space-between"><span class="tiny muted" id="nst">Salvo automaticamente</span><button class="btn pri" onclick="fecharSheet();rerender()">Concluir</button></div>`);
  const ta = document.getElementById('nota');
  ta.addEventListener('input', () => { const v = ta.value.trim(); if (v) S.notas[id] = ta.value; else delete S.notas[id]; salvar(); document.getElementById('nst').textContent = 'Salvo ✓'; });
}

// ---------------- modo foco (cronômetro) ----------------
function restante() { const f = S.foco; if (!f) return 0; return f.pausa != null ? f.pausa : Math.max(0, Math.round((f.fim - Date.now()) / 1000)); }
function abrirFoco(id) {
  if (id != null && (!S.foco || S.foco.id !== id)) {
    if (S.foco && !confirm('Já existe um foco em andamento. Encerrar e começar este?')) return abrirFoco();
    if (S.foco) encerrarFoco(false);
    const dur = (S.focoMin || 25) * 60; S.foco = {id, dur, fim: Date.now() + dur * 1000, pausa: null, ini: Date.now()}; salvar();
  }
  if (!S.foco) return;
  const t = T[S.foco.id];
  abrirSheet(`<div class="sub" style="text-align:center">${areaDot(t.a)}${esc(AREA_NOME[t.a])} · ${esc(t.e)}</div><h2 style="justify-content:center;margin:4px 0">${esc(t.t)}</h2>
    <div class="timer" id="tm">--:--</div><div class="bar" style="margin:0 10px"><div id="tb" style="width:0"></div></div>
    <div class="row" style="justify-content:center;margin-top:16px"><button class="btn" id="tp" onclick="pausarFoco()">⏸ Pausar</button><button class="btn pri" onclick="encerrarFoco(true)">✓ Encerrar e salvar</button></div>
    <div class="seg" style="margin-top:14px">${[25, 50, 90].map(m => `<button class="${(S.focoMin || 25) === m ? 'on' : ''}" onclick="S.focoMin=${m};salvar();reiniciarFoco()">${m} min</button>`).join('')}</div>
    <div class="tiny muted" style="text-align:center;margin-top:10px">O tempo continua contando com o app fechado. Ao encerrar, os minutos entram no seu progresso.</div>
    ${listaSubtemas(t, true)}`);
  tick(); clearInterval(tick.h); tick.h = setInterval(tick, 1000);
}
function tick() {
  const f = S.foco; if (!f) return;
  const r = restante(), el = document.getElementById('tm');
  if (el) { el.textContent = `${pad(Math.floor(r / 60))}:${pad(r % 60)}`; document.getElementById('tb').style.width = (100 * (1 - r / f.dur)) + '%'; document.getElementById('tp').textContent = f.pausa != null ? '▶ Retomar' : '⏸ Pausar'; }
  if (r <= 0 && f.pausa == null) { bip(); encerrarFoco(true, true); }
  atualizaPill();
}
function pausarFoco() { const f = S.foco; if (f.pausa != null) { f.fim = Date.now() + f.pausa * 1000; f.pausa = null; } else f.pausa = restante(); salvar(); tick(); }
function reiniciarFoco() { const id = S.foco.id; encerrarFoco(true, false, true); abrirFoco(id); }
function encerrarFoco(salvarTempo, completo, silencioso) {
  const f = S.foco; if (!f) return;
  const min = Math.round((f.dur - restante()) / 60);
  if (salvarTempo && min > 0) { const d = hoje(); S.tempo[d] = (S.tempo[d] || 0) + min; S.tempoTema[f.id] = (S.tempoTema[f.id] || 0) + min; }
  S.foco = null; salvar(); clearInterval(tick.h);
  if (!silencioso) { fecharSheet(); rerender(); if (min > 0) toast(completo ? `Foco concluído! +${min} min 🎉` : `+${min} min de foco salvos`); }
}
function atualizaPill() {
  const p = document.getElementById('fpill'), f = S.foco, aberto = document.getElementById('sheet').classList.contains('open');
  if (!f || aberto) { p.style.display = 'none'; return; }
  const r = restante(); p.style.display = 'block'; p.textContent = `${f.pausa != null ? '⏸' : '⏱'} ${pad(Math.floor(r / 60))}:${pad(r % 60)} · ${T[f.id].t}`;
}
function bip() { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.setValueAtTime(.25, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + 1.2); o.start(); o.stop(a.currentTime + 1.2); } catch (e) {} if (navigator.vibrate) navigator.vibrate([200, 100, 200]); }

// ---------------- tema visual ----------------
function aplicaTema() {
  const m = S.visual || 'auto', claro = m === 'claro' || (m === 'auto' && matchMedia('(prefers-color-scheme: light)').matches);
  document.documentElement.dataset.theme = claro ? 'claro' : 'escuro';
  document.querySelector('meta[name=theme-color]').content = claro ? '#f3f6fb' : '#0a0f1c';
}

// ---------------- ações ----------------
function marcarEstudo(id, d) {
  if (S.estudo[id]) { delete S.estudo[id]; delete S.dom[id]; } else S.estudo[id] = d && d <= hoje() ? d : hoje();
  salvar(); rerender(); toast(S.estudo[id] ? 'Tema estudado ✅ Agora diga como ficou: 😟 🙂 😎' : 'Desmarcado');
}
function marcarSub(k) {
  if (S.sub[k]) delete S.sub[k]; else S.sub[k] = hoje();
  const id = +k.split('|')[0], t = T[id];
  if (!S.estudo[id] && t.sub.every((_, i) => S.sub[id + '|' + i])) { S.estudo[id] = S.dia && S.dia <= hoje() ? S.dia : hoje(); toast('Todos os subtemas feitos: tema concluído ✅'); }
  salvar(); rerender();
}
function dominio(id, v) { if (S.dom[id] === v) delete S.dom[id]; else S.dom[id] = v; salvar(); rerender(); if (S.dom[id] === 1) toast('😟 Revisão extra marcada para daqui a 3 dias'); }
function marcarRev(k) { if (S.rev[k]) delete S.rev[k]; else S.rev[k] = hoje(); salvar(); rerender(); }
function marcarRF(id) { if (S.rf[id]) delete S.rf[id]; else S.rf[id] = hoje(); salvar(); rerender(); }
function mudaDia(n) { const d = add(S.dia || hoje(), n); if (S.plano && (d < S.plano.ini || d > S.plano.fim)) return; S.dia = d; gravarLocal(); renderHoje(); scrollTo(0, 0); }

let aba = 'hoje';
// botão "voltar" do Android: fecha a folha aberta, depois volta para Hoje; se já está em Hoje, o app fecha
function voltarApp() {
  if (document.getElementById('sheet').classList.contains('open')) { fecharSheet(); rerender(); return true; }
  if (aba !== 'hoje') { ir('hoje'); return true; }
  return false;
}
const R = {hoje: renderHoje, plano: renderPlano, temas: renderTemas, perf: renderPerf, cfg: () => renderCfg()};
function rerender() { const y = scrollY; R[aba](); atualizaTopo(); scrollTo(0, y); }
function ir(t) {
  aba = t; document.querySelectorAll('main>section').forEach(s => s.classList.toggle('hidden', s.id !== t));
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  R[t](); atualizaTopo(); scrollTo(0, 0);
}
function atualizaTopo() {
  if (!S.cfg) return;
  const n = diff(hoje(), S.cfg.prova);
  document.getElementById('hcount').textContent = n >= 0 ? n : '—';
  document.getElementById('hcountl').textContent = n >= 0 ? `dias até ${fmtShort(S.cfg.prova)}${S.cfg.oficial ? '' : ' (prev.)'}` : 'prova realizada';
  const tot = T.filter(t => t.n && t.p !== 'Complementar').length;
  const pc = Math.round(T.filter(t => t.n && t.p !== 'Complementar' && S.estudo[t.id]).length / tot * 100);
  document.getElementById('hsub').textContent = `${pc}% concluído · 🔥 ${sequencia()} ${sequencia() === 1 ? 'dia' : 'dias'}`;
  document.getElementById('hprog').style.width = pc + '%';
}
document.getElementById('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) ir(b.dataset.t); });
aplicaTema(); matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', aplicaTema);
corrigePlano();
ir(S.plano ? 'hoje' : 'cfg');
setInterval(() => { if (S.foco && !document.getElementById('sheet').classList.contains('open')) { atualizaPill(); if (restante() <= 0 && S.foco.pausa == null) { bip(); encerrarFoco(true, true); } } }, 1000);
atualizaPill();
// deslizar para trocar de dia na tela Hoje
(() => { let x0 = null, y0 = null; const h = document.getElementById('hoje');
  h.addEventListener('touchstart', e => { if (e.target.closest('input,textarea,.wdays')) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, {passive: true});
  h.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) mudaDia(dx < 0 ? 1 : -1); }, {passive: true}); })();
document.addEventListener('visibilitychange', () => { if (!document.hidden) { rerender(); atualizaPill(); } });
// atualização automática: procura versão nova ao abrir e ao voltar para o app; quando chega, recarrega sozinho
if ('serviceWorker' in navigator) {
  const tinhaControle = !!navigator.serviceWorker.controller; let recarregou = false;
  navigator.serviceWorker.register('sw.js', {updateViaCache: 'none'}).then(reg => {
    reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!tinhaControle || recarregou) return; recarregou = true;
    const vai = () => { gravarLocal(); location.reload(); };
    if (document.getElementById('sheet').classList.contains('open')) document.addEventListener('visibilitychange', () => { if (document.hidden) vai(); }, {once: true}); else vai();
  });
}

portao(); voltaDoEmail();
// quando sincroniza: ao abrir, ao voltar para o app, quando a internet volta e a cada 30 s com o app aberto
sincronizar();
document.addEventListener('visibilitychange', () => { if (!document.hidden) sincronizar(); else if (conta && (S.salvoEm || 0) > (conta.local || 0)) sincronizar(); });
addEventListener('online', () => sincronizar());
setInterval(() => { if (!document.hidden) sincronizar(); }, 30000);

