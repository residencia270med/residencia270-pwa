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
const padrao = () => ({cfg: null, plano: null, estudo: {}, sub: {}, rev: {}, rf: {}, dom: {}, dia: null});
let S;
try { S = Object.assign(padrao(), JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { S = padrao(); }
const salvar = () => localStorage.setItem(LS, JSON.stringify(S));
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

  // distribui os temas em ritmo uniforme por toda a fase de conteúdo (sem "estourar" o dia)
  const fila = filaTemas(cfg);
  const util = conteudo.filter(x => x.tipo === 'estudo');
  const orc = x => x.cap <= 90 ? x.cap : Math.round(x.cap * 0.75);    // o restante do dia fica para as revisões
  const capTot = util.reduce((s, x) => s + orc(x), 0);
  // o que cabe: unidades inteiras; se não couber, tenta só o tema principal
  let need = 0; const cabem = [], sobra = [];
  for (const u of fila) {
    if (need + custoU(u) <= capTot) { cabem.push(u); need += custoU(u); }
    else if (T[u[0]].p !== 'Complementar' && need + custoU([u[0]]) <= capTot) { cabem.push([u[0]]); need += custoU([u[0]]); sobra.push(...u.slice(1)); }
    else sobra.push(...u);
  }
  const fator = capTot ? need / capTot : 0;           // < 1 quando há folga: o ritmo é reduzido proporcionalmente
  let alvo = cabem.length ? custoU(cabem[0]) / 2 : 0, usado = 0;
  for (const x of util) {
    alvo += orc(x) * fator;
    while (cabem.length && usado + custoU(cabem[0]) / 2 <= alvo + 0.01) {
      const u = cabem.shift(); u.forEach((id, j) => x.itens.push(j ? {k: 't', id, anexo: u[0]} : {k: 't', id})); usado += custoU(u);
    }
  }
  if (cabem.length) cabem.flat().forEach(id => util[util.length - 1].itens.push({k: 't', id}));
  util.forEach(x => { if (!x.itens.length) x.tipo = 'livre'; });
  // reta final: revisão rápida de Ouro, depois Prata, depois Bronze
  const rf = ['Ouro', 'Prata', 'Bronze'].flatMap(p => T.filter(t => t.p === p && t.n).sort((a, b) => a.rk - b.rk).map(t => t.id));
  for (const x of final) {
    if (x.tipo !== 'final') continue;
    let orc = Math.round(x.cap * 0.8);
    while (rf.length && orc >= CUSTO_RF) { x.itens.push({k: 'rf', id: rf.shift()}); orc -= CUSTO_RF; }
    if (!x.itens.length) x.tipo = 'livre';
  }
  return {criado: hoje(), ini, fim, prova: cfg.prova, dias, naoCouberam: sobra.filter(id => T[id].p !== 'Complementar'), complementaresFora: sobra.filter(id => T[id].p === 'Complementar').length, F};
}

function aplicarPlano(desde) {
  const novo = gerarPlano(S.cfg, desde);
  if (novo.erro) { toast(novo.erro); return false; }
  if (desde && S.plano) { novo.dias = S.plano.dias.filter(x => x.d < desde).concat(novo.dias); novo.ini = S.plano.ini; }
  S.plano = novo; S.dia = null; salvar(); return true;
}

// ---------------- progresso ----------------
const diaPlano = d => S.plano && S.plano.dias.find(x => x.d === d);
const itemFeito = it => it.k === 't' ? !!S.estudo[it.id] : !!S.rf[it.id];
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
  const feito = S.estudo[t.id];
  return `<div class="item ${feito ? 'done' : ''} ${anexo != null ? 'anexo' : ''}" style="border-left-color:var(--${t.a})">${anexo != null ? `<div class="tiny muted" style="margin-bottom:4px">➕ Complemento de <b>${esc(T[anexo].t)}</b></div>` : ''}
    <div class="top"><div><div class="sub">${areaDot(t.a)}${esc(AREA_NOME[t.a])} · ${esc(t.e)}</div><div class="ttl">${esc(t.t)}</div></div><span class="pill ${t.p}">${t.p.toUpperCase()}</span></div>
    <div class="facts"><span class="fact">⏱️ ${hm(CUSTO[t.p])}</span>${incidencia(t)}</div>
    ${listaSubtemas(t, true)}
    <div class="chk"><input type="checkbox" id="e${t.id}" ${feito ? 'checked' : ''} onchange="marcarEstudo(${t.id},'${d}')"><label for="e${t.id}">${feito ? 'Tema estudado em ' + fmtShort(feito) : 'Marcar tema como estudado'}</label>
    ${feito ? `<div class="dom" title="Como ficou o tema?">${[1, 2, 3].map(v => `<button class="${S.dom[t.id] === v ? 'on' : ''}" onclick="dominio(${t.id},${v})">${['😟', '🙂', '😎'][v - 1]}</button>`).join('')}</div>` : ''}</div></div>`;
}
function cardRev(r) {
  const t = T[r.id], k = r.id + '|' + r.int, feito = S.rev[k], atraso = diff(r.due, hoje());
  return `<div class="item ${feito ? 'done' : ''}" style="border-left-color:var(--acc)">
    <div class="top"><div><div class="sub">${areaDot(t.a)}${esc(AREA_NOME[t.a])} · revisão de ${r.int} dias · ${hm(CUSTO_REV)}${atraso > 0 && !feito ? ` · <span style="color:var(--warn)">atrasada ${atraso}d</span>` : ''}</div><div class="ttl">${esc(t.t)}</div></div><span class="pill Revisao">REVISÃO</span></div>
    <details class="q"><summary>▸ Subtemas do tema</summary>${listaSubtemas(t, false)}</details>
    <div class="chk"><input type="checkbox" id="r${k}" ${feito ? 'checked' : ''} onchange="marcarRev('${k}')"><label for="r${k}">${feito ? 'Revisado' : 'Marcar revisão como feita'}</label></div></div>`;
}
function cardRF(it) {
  const t = T[it.id], feito = S.rf[it.id];
  return `<div class="item ${feito ? 'done' : ''}" style="border-left-color:#d6456f">
    <div class="top"><div><div class="sub">${areaDot(t.a)}${esc(AREA_NOME[t.a])} · revisão final · ${hm(CUSTO_RF)}</div><div class="ttl">${esc(t.t)}</div></div><span class="pill ${t.p}">${t.p.toUpperCase()}</span></div>
    <details class="q"><summary>▸ Subtemas do tema</summary>${listaSubtemas(t, false)}</details>
    <div class="chk"><input type="checkbox" id="f${t.id}" ${feito ? 'checked' : ''} onchange="marcarRF(${t.id})"><label for="f${t.id}">${feito ? 'Revisado' : 'Marcar como revisado'}</label></div></div>`;
}
const kpi = (v, l) => `<div class="kpi"><b>${v}</b><span>${l}</span></div>`;

// ---------------- telas ----------------
function renderHoje() {
  const el = document.getElementById('hoje');
  if (!S.plano) { el.innerHTML = `<div class="card"><h2>Bem-vindo 👋</h2><p>Configure a data da prova e suas horas de estudo para gerar o cronograma.</p><button class="btn pri" onclick="ir('cfg')">Configurar agora</button></div>`; return; }
  const d = S.dia || hoje(), x = diaPlano(d), [fn, fc] = fase(x);
  const revs = revisoesDoDia(d), itens = x ? x.itens : [];
  const tot = itens.length + revs.length, ok = itens.filter(itemFeito).length + revs.filter(r => S.rev[r.id + '|' + r.int]).length;
  const minutos = itens.reduce((m, it) => m + (it.k === 't' ? CUSTO[T[it.id].p] : CUSTO_RF), 0) + revs.length * CUSTO_REV;
  const pend = pendentesAte(d);
  const novos = itens.filter(i => i.k === 't'), rfs = itens.filter(i => i.k === 'rf');
  let corpo = '';
  if (novos.length) corpo += `<div class="card"><h2>📚 Conteúdo do dia</h2>${novos.map(i => cardTema(T[i.id], d, i.anexo)).join('')}</div>`;
  if (revs.length) corpo += `<div class="card"><h2>🔁 Revisões espaçadas (${revs.length})</h2>${revs.map(cardRev).join('')}</div>`;
  if (rfs.length) corpo += `<div class="card"><h2>🎯 Revisão final</h2>${rfs.map(cardRF).join('')}</div>`;
  if (x && x.tipo === 'livre') corpo += `<div class="card"><h2>🌤️ Dia livre</h2><p class="small">Nenhum tema novo programado. Use o dia para colocar em dia as revisões atrasadas e reforçar os temas que você marcou com 😟.</p></div>`;
  if (x && x.tipo === 'folga') corpo += `<div class="card"><h2>🌿 Descanso</h2><p class="small">Dia sem estudo programado. Descansar faz parte do plano.</p></div>`;
  if (!x) corpo += `<div class="card"><p>Esta data está fora do cronograma (${fmtFull(S.plano.ini)} a ${fmtFull(S.plano.fim)}).</p></div>`;
  el.innerHTML = `<div class="grid2"><div>
    <div class="card"><div class="dayhead"><div><span class="pill ${fc}">${esc(fn)}</span>
      <div class="dt" style="margin-top:6px">${esc(fmtLong(d))}</div><div class="small muted">${d === hoje() ? 'Hoje · ' : ''}${tot} ${tot === 1 ? 'tarefa' : 'tarefas'} · ~${hm(minutos)} planejados${x && x.cap ? ' de ' + hm(x.cap) + ' disponíveis' : ''}</div></div>
      <div class="legend"><span class="pill Ouro">OURO</span><span class="pill Prata">PRATA</span><span class="pill Bronze">BRONZE</span></div></div>
      <div class="bar" style="margin-top:12px"><div style="width:${tot ? ok / tot * 100 : 0}%"></div></div><div class="small muted" style="margin-top:6px">${ok}/${tot} concluídas</div></div>
    ${corpo}</div><div>
    <div class="card"><h2>📌 Acompanhamento</h2>
      ${pend ? `<div class="note warn">🔴 <b>${pend} ${pend === 1 ? 'tema pendente' : 'temas pendentes'}</b> de dias anteriores.<br><span class="small">Se acumulou, use <b>Ajustes → Replanejar a partir de hoje</b>: o app redistribui o que falta até a prova.</span></div>` : '<div class="note">✅ Nenhuma pendência de dias anteriores.</div>'}
      <div class="kpis" style="margin-top:10px">${kpi(Object.keys(S.estudo).length, 'temas estudados')}${kpi(Object.keys(S.rev).length, 'revisões feitas')}</div></div>
    <div class="card"><h2>🔎 Navegar</h2><div class="row"><button class="btn" onclick="mudaDia(-1)">← Anterior</button><button class="btn" onclick="S.dia=null;salvar();renderHoje()">Hoje</button><button class="btn" onclick="mudaDia(1)">Próximo →</button></div>
      <input type="date" style="margin-top:10px" value="${d}" min="${S.plano.ini}" max="${S.plano.fim}" onchange="S.dia=this.value||null;salvar();renderHoje()"></div>
  </div></div>`;
}

function renderPlano() {
  const el = document.getElementById('plano');
  if (!S.plano) { el.innerHTML = '<div class="card">Gere o cronograma em Ajustes.</div>'; return; }
  const f = renderPlano.f = renderPlano.f || {q: '', a: '', p: '', s: ''};
  const hj = hoje(), q = f.q.toLowerCase();
  const dias = S.plano.dias.filter(x => {
    const ts = x.itens.map(i => T[i.id]);
    if (q && !ts.some(t => (t.t + ' ' + t.e + ' ' + t.sub.map(s => s[0]).join(' ')).toLowerCase().includes(q))) return false;
    if (f.a && !ts.some(t => t.a === f.a)) return false;
    if (f.p && !x.itens.some(i => i.k === 't' && T[i.id].p === f.p)) return false;
    const done = x.itens.length && x.itens.every(itemFeito);
    if (f.s === 'ok' && !done) return false;
    if (f.s === 'pend' && (done || !x.itens.length)) return false;
    return true;
  });
  let mes = '', html = '';
  for (const x of dias) {
    const m = parse(x.d).toLocaleDateString('pt-BR', {month: 'long', year: 'numeric'});
    if (m !== mes) { if (mes) html += '</div>'; html += `<div class="month">${m}</div><div class="days">`; mes = m; }
    const ok = x.itens.filter(itemFeito).length, n = x.itens.length, [, fc] = fase(x);
    const cor = {Ouro: 'var(--ouro)', Prata: 'var(--prata)', Bronze: 'var(--bronze)', Complementar: 'var(--comp)', Final: '#d6456f', Revisao: 'var(--acc)'}[fc] || 'var(--line)';
    const resumo = x.tipo === 'folga' ? 'descanso' : n ? x.itens.map(i => T[i.id].t).join(' · ') : 'dia livre';
    html += `<button class="dbtn ${x.d === hj ? 'today' : ''} ${n && ok === n ? 'ok' : ''} ${x.d < hj && ok < n ? 'late' : ''}" style="border-top-color:${cor}" onclick="S.dia='${x.d}';salvar();ir('hoje')">
      <b>${DIAS_SEM[parse(x.d).getDay()]} ${fmtShort(x.d)}</b><div class="k">${esc(resumo)}</div>${n ? `<div class="mb"><div style="width:${ok / n * 100}%"></div></div>` : ''}</button>`;
  }
  if (mes) html += '</div>';
  const nt = S.plano.dias.reduce((s, x) => s + x.itens.filter(i => i.k === 't').length, 0);
  el.innerHTML = `<div class="card"><h2>🗓️ Roteiro completo até a prova</h2>
    <p class="small muted">${fmtFull(S.plano.ini)} → ${fmtFull(S.plano.fim)} · ${S.plano.dias.length} dias · ${nt} temas · reta final de revisão: ${S.plano.F} dias</p>
    <div class="filters"><input class="full" type="search" placeholder="Buscar tema ou subtema…" value="${esc(f.q)}" oninput="renderPlano.f.q=this.value;refiltra('plano')">
      <select onchange="renderPlano.f.a=this.value;renderPlano()"><option value="">Todas as áreas</option>${AREAS.map(a => `<option value="${a}" ${f.a === a ? 'selected' : ''}>${AREA_NOME[a]}</option>`).join('')}</select>
      <select onchange="renderPlano.f.p=this.value;renderPlano()"><option value="">Todas as prioridades</option>${TIERS.map(p => `<option ${f.p === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
      <select onchange="renderPlano.f.s=this.value;renderPlano()"><option value="">Todos</option><option value="pend" ${f.s === 'pend' ? 'selected' : ''}>Pendentes</option><option value="ok" ${f.s === 'ok' ? 'selected' : ''}>Concluídos</option></select></div>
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
    html += `<details class="grp" ${f.a || q ? 'open' : ''}><summary><span>${areaDot(a)}${AREA_NOME[a]}</span><span class="small muted">${est}/${la.length} estudados ▾</span></summary>`;
    for (const e of esp) {
      html += `<div class="esp">${esc(e)}</div>`;
      for (const t of la.filter(t => t.e === e).sort((x, y) => x.rk - y.rk)) {
        html += `<details class="item" style="border-left-color:var(--${a});padding:10px 12px"><summary style="list-style:none;cursor:pointer"><div class="top"><div><div class="ttl" style="font-size:14px">${esc(t.t)}</div><div class="sub">${t.sub.length} subtemas · ${quandoTema(t.id)}</div></div><span class="pill ${t.p}">${t.p.toUpperCase()}</span></div></summary>
          <div class="facts"><span class="fact">⏱️ ${hm(CUSTO[t.p])}</span>${incidencia(t)}</div>${listaSubtemas(t, true)}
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
      <select onchange="renderTemas.f.a=this.value;renderTemas()"><option value="">Todas as áreas</option>${AREAS.map(a => `<option value="${a}" ${f.a === a ? 'selected' : ''}>${AREA_NOME[a]}</option>`).join('')}</select>
      <select onchange="renderTemas.f.p=this.value;renderTemas()"><option value="">Todas as prioridades</option>${TIERS.map(p => `<option ${f.p === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
      <select onchange="renderTemas.f.s=this.value;renderTemas()"><option value="">Todos</option><option value="pend" ${f.s === 'pend' ? 'selected' : ''}>Não estudados</option><option value="ok" ${f.s === 'ok' ? 'selected' : ''}>Estudados</option></select></div>
    <div class="small muted">${lista.length} temas</div>${html}</div>`;
}

function renderPerf() {
  const el = document.getElementById('perf');
  const rel = T.filter(t => t.n > 0);
  const hb = (lab, ok, tot, cor) => `<div class="hb"><span>${lab}</span><div class="t"><div style="width:${tot ? ok / tot * 100 : 0}%;background:${cor}"></div></div><b>${ok}/${tot}</b></div>`;
  const porTier = TIERS.map(p => { const l = rel.filter(t => t.p === p); return [p, l.filter(t => S.estudo[t.id]).length, l.length]; });
  const porArea = AREAS.map(a => { const l = rel.filter(t => t.a === a && t.p !== 'Complementar'); return [a, l.filter(t => S.estudo[t.id]).length, l.length]; });
  const base = rel.filter(t => t.p !== 'Complementar'), est = base.filter(t => S.estudo[t.id]).length;
  const dom1 = Object.entries(S.dom).filter(([, v]) => v === 1).map(([id]) => T[id]);
  let atraso = 0; if (S.cfg) atraso = revisoesDoDia(hoje()).filter(r => r.due < hoje()).length;
  // ritmo: temas planejados até hoje x estudados
  const plan = S.plano ? S.plano.dias.filter(x => x.d < hoje()).reduce((s, x) => s + x.itens.filter(i => i.k === 't').length, 0) : 0;
  el.innerHTML = `<div class="card"><h2>📊 Desempenho do roteiro</h2><div class="kpis">${kpi(Math.round(est / base.length * 100) + '%', 'de Ouro + Prata + Bronze')}${kpi(Object.keys(S.estudo).length, 'temas estudados')}${kpi(Object.keys(S.rev).length, 'revisões feitas')}${kpi(S.cfg ? Math.max(0, diff(hoje(), S.cfg.prova)) : '—', 'dias para a prova')}</div>
    ${S.plano ? `<div class="note ${Object.keys(S.estudo).length < plan ? 'warn' : ''}" style="margin-top:10px">Ritmo: ${plan} temas estavam planejados até ontem; você estudou ${Object.keys(S.estudo).length}. ${atraso ? `${atraso} revisões atrasadas.` : ''}</div>` : ''}</div>
    <div class="grid2"><div>
    <div class="card"><h2>Por prioridade</h2>${porTier.map(([p, o, t]) => hb(`<span class="pill ${p}">${p}</span>`, o, t, `var(--${p === 'Complementar' ? 'comp' : p.toLowerCase()})`)).join('')}</div>
    <div class="card"><h2>Por área <span class="small muted">(Ouro + Prata + Bronze)</span></h2>${porArea.map(([a, o, t]) => hb(AREA_NOME[a], o, t, `var(--${a})`)).join('')}</div>
    </div><div>
    <div class="card"><h2>😟 Temas para reforçar</h2><p class="small muted">Temas que você marcou como 😟 depois de estudar. Eles ganham uma revisão extra 3 dias depois.</p>
      ${dom1.map(t => `<div class="tema"><span class="small">${areaDot(t.a)}${esc(t.t)}</span><span class="pill ${t.p}">${t.p}</span></div>`).join('') || '<p class="small muted">Nenhum ainda.</p>'}</div>
    ${S.plano && S.plano.naoCouberam.length ? `<div class="card"><h2>⚠️ Não couberam no cronograma</h2><p class="small">${S.plano.naoCouberam.length} temas não couberam nas horas disponíveis. Aumente as horas em Ajustes ou estude-os nos dias livres: ${S.plano.naoCouberam.slice(0, 40).map(id => esc(T[id].t)).join(', ')}${S.plano.naoCouberam.length > 40 ? '…' : ''}</p></div>` : ''}
    </div></div>`;
}

// ---------------- ajustes ----------------
const cfgPadrao = () => ({inicio: hoje(), prova: '2027-09-12', min: [120, 240, 240, 240, 240, 240, 300], complementar: true});
function renderCfg(rasc) {
  const el = document.getElementById('cfg'), c = rasc || S.cfg || cfgPadrao();
  const prev = gerarPlano(c);
  const nt = prev.dias ? prev.dias.reduce((s, x) => s + x.itens.filter(i => i.k === 't').length, 0) : 0;
  const media = prev.dias ? (nt / Math.max(1, prev.dias.filter(x => x.tipo === 'estudo').length)).toFixed(1).replace('.', ',') : 0;
  el.innerHTML = `<div class="card"><h2>⚙️ ${S.cfg ? 'Ajustes do cronograma' : 'Montar meu cronograma'}</h2>
    <div class="grid2"><div>
      <label class="small muted">Início dos estudos</label><input type="date" id="ci" value="${c.inicio}">
      <label class="small muted" style="display:block;margin-top:10px">Data da prova (ENAMED)</label><input type="date" id="cp" value="${c.prova}">
      <div class="tiny muted" style="margin-top:4px">O ENAMED 2025 foi em 19/10/2025 e o de 2026 em 13/09/2026. Ajuste a data quando o INEP publicar o edital.</div>
      <label class="small muted" style="display:block;margin-top:12px">Horas de estudo por dia da semana (0 = descanso)</label>
      <div class="wk">${DIAS_SEM.map((d, i) => `<div><label>${d}</label><input type="number" inputmode="decimal" min="0" max="14" step="0.5" id="h${i}" value="${(c.min[i] || 0) / 60}"></div>`).join('')}</div>
      <label class="small" style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" id="cc" ${c.complementar ? 'checked' : ''}> Incluir os ${T.filter(t => t.p === 'Complementar' && t.n).length} temas complementares como complementos dos temas Prata/Bronze da mesma especialidade</label>
      <div class="row" style="margin-top:14px"><button class="btn pri" onclick="salvarCfg(false)">${S.cfg ? 'Gerar de novo do início' : 'Gerar cronograma'}</button>
      ${S.plano ? '<button class="btn" onclick="salvarCfg(true)">Replanejar a partir de hoje</button>' : ''}</div>
      <div class="tiny muted" style="margin-top:6px">“Replanejar” mantém o histórico e o que você já estudou e redistribui o que falta de hoje até a prova.</div>
    </div><div>
      <div class="note"><b>Prévia</b><br>${prev.erro ? esc(prev.erro) : `${prev.dias.length} dias · ${nt} temas (≈${media} por dia de estudo) · reta final de ${prev.F} dias${prev.naoCouberam.length ? `<br><span style="color:var(--warn)">⚠️ ${prev.naoCouberam.length} temas não cabem: aumente as horas ou mude a data.</span>` : '<br>✅ Todos os temas Ouro, Prata e Bronze cabem.'}${prev.complementaresFora ? `<br><span class="tiny">${prev.complementaresFora} complementares ficaram de fora por falta de tempo.</span>` : ''}`}</div>
      <div class="note" style="margin-top:10px"><b>Como o cronograma é montado</b><br>
        1) <b style="color:var(--ouro)">Ouro</b> → <b style="color:var(--prata)">Prata</b> → <b style="color:var(--bronze)">Bronze</b>: primeiro os temas principais, alternando as áreas conforme o peso de cada uma na prova.<br>
        2) Cada tema vem com os subtemas e pontos-chave que você precisa dominar.<br>
        3) Tempo por tema: Ouro 2h, Prata 1h30, Bronze 1h, usando até 75% das horas do dia. O restante fica para as revisões.<br>
        4) Cada tema estudado gera revisões automáticas com 7, 30 e 90 dias, e com 3 dias se você marcar 😟.<br>
        5) Os complementares (caíram 1–2 vezes) não ficam acumulados no fim: cada um entra no mesmo dia de um tema Prata ou Bronze da mesma especialidade, como complemento curto (40 min).<br>6) Na reta final, revisão rápida de todos os temas Ouro, depois Prata e Bronze.<br>
        <span class="tiny muted">As prioridades vêm da análise de ${META.n_questoes} questões do ENARE 2021/22–2024/25, do Revalida 2022/1–2026/1 e do ENAMED 2025–2026. Pesaram mais os temas que se repetem nas provas do INEP, que é a banca do ENAMED.</span></div>
    </div></div></div>
    <div class="card"><h2>💾 Backup</h2><p class="small muted">Seu progresso fica salvo só neste aparelho. Exporte de vez em quando para não perder nada.</p>
      <div class="row"><button class="btn" onclick="exportar()">Exportar progresso</button><button class="btn" onclick="importar()">Importar progresso</button><button class="btn dng" onclick="zerar()">Apagar tudo</button></div></div>
    <div class="card"><h2>📱 Instalar no iPhone</h2><p class="small">No Safari, toque em <b>Compartilhar</b> (□↑) e depois em <b>Adicionar à Tela de Início</b>. O app abre em tela cheia e funciona sem internet.</p></div>`;
  ['ci', 'cp', 'cc', ...DIAS_SEM.map((_, i) => 'h' + i)].forEach(id => document.getElementById(id).addEventListener('change', () => renderCfg(lerCfg())));
}
const lerCfg = () => ({inicio: document.getElementById('ci').value, prova: document.getElementById('cp').value,
  min: DIAS_SEM.map((_, i) => Math.round((+document.getElementById('h' + i).value || 0) * 60)), complementar: document.getElementById('cc').checked});
function salvarCfg(replanejar) {
  const c = lerCfg();
  if (!c.inicio || !c.prova || c.prova <= c.inicio) return toast('Confira as datas.');
  if (!c.min.some(Boolean)) return toast('Defina horas em pelo menos um dia.');
  if (!replanejar && S.plano && !confirm('Gerar de novo do início? O que você já estudou continua marcado; só a distribuição dos dias muda.')) return;
  S.cfg = c;
  if (aplicarPlano(replanejar ? (hoje() > c.inicio ? hoje() : c.inicio) : null)) { toast('Cronograma pronto ✅'); ir('hoje'); }
}
function exportar() {
  const b = new Blob([JSON.stringify(S)], {type: 'application/json'}), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = `cronograma-enamed-${hoje()}.json`; a.click();
}
function importar() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json,.json';
  i.onchange = () => { const r = new FileReader(); r.onload = () => { try { S = Object.assign(padrao(), JSON.parse(r.result)); salvar(); toast('Progresso importado'); ir('hoje'); } catch (e) { toast('Arquivo inválido'); } }; r.readAsText(i.files[0]); };
  i.click();
}
function zerar() { if (confirm('Apagar cronograma e progresso deste aparelho?') && confirm('Tem certeza? Não dá para desfazer.')) { S = padrao(); salvar(); ir('cfg'); } }

// ---------------- ações ----------------
function marcarEstudo(id, d) {
  if (S.estudo[id]) { delete S.estudo[id]; delete S.dom[id]; } else S.estudo[id] = d && d <= hoje() ? d : hoje();
  salvar(); rerender(); toast(S.estudo[id] ? 'Tema estudado. Revisões agendadas 🔁' : 'Desmarcado');
}
function marcarSub(k) {
  if (S.sub[k]) delete S.sub[k]; else S.sub[k] = hoje();
  const id = +k.split('|')[0], t = T[id];
  if (!S.estudo[id] && t.sub.every((_, i) => S.sub[id + '|' + i])) { S.estudo[id] = S.dia && S.dia <= hoje() ? S.dia : hoje(); toast('Todos os subtemas feitos: tema concluído ✅'); }
  salvar(); rerender();
}
function dominio(id, v) { S.dom[id] = v; salvar(); rerender(); }
function marcarRev(k) { if (S.rev[k]) delete S.rev[k]; else S.rev[k] = hoje(); salvar(); rerender(); }
function marcarRF(id) { if (S.rf[id]) delete S.rf[id]; else S.rf[id] = hoje(); salvar(); rerender(); }
function mudaDia(n) { const d = add(S.dia || hoje(), n); if (S.plano && (d < S.plano.ini || d > S.plano.fim)) return; S.dia = d; salvar(); renderHoje(); scrollTo(0, 0); }

let aba = 'hoje';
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
  document.getElementById('hcountl').textContent = n >= 0 ? `dias até ${fmtShort(S.cfg.prova)}` : 'prova realizada';
  const tot = T.filter(t => t.n && t.p !== 'Complementar').length;
  document.getElementById('hsub').textContent = `${Math.round(Object.keys(S.estudo).length / tot * 100)}% concluído · ENARE · ENAMED · Revalida`;
}
document.getElementById('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) ir(b.dataset.t); });
ir(S.plano ? 'hoje' : 'cfg');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
