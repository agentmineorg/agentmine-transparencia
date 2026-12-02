export function renderTransparenciaHtml({ baseUrl = 'https://transparencia.agentmine.org' } = {}) {
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Transparencia Popayán & Colombia — Veeduría IA sobre SECOP II (AgentMine)</title>
  <link rel="canonical" href="${baseUrl}/" />
  <link rel="icon" type="image/svg+xml" href="/favicon.ico" />
  <meta name="description" content="Portal ciudadano abierto y auditor IA en vivo sobre contratación pública oficial de SECOP II (datos.gov.co): Alcaldía de Popayán, bienestar animal, obras, salud y cualquier municipio de Colombia." />
  <style>
    :root {
      color-scheme:dark;
      --bg:#070910; --surface:#0f1320; --surface-2:#161c2e; --border:rgba(255,255,255,0.09);
      --text:#f1f5f9; --muted:#94a3b8; --cyan:#25f4ee; --green:#10b981; --amber:#f59e0b; --rose:#fe2c55; --purple:#a78bfa;
    }
    * { box-sizing:border-box; }
    body {
      margin:0; font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
      background: radial-gradient(circle at 14% 0%, rgba(16,185,129,0.11), transparent 36%),
                  radial-gradient(circle at 86% 6%, rgba(37,244,238,0.09), transparent 34%), var(--bg);
      color:var(--text); min-height:100vh; line-height:1.5;
    }
    a { color:inherit; text-decoration:none; }
    button, input, select { font-family:inherit; color:inherit; }
    .topbar { position:sticky; top:0; z-index:30; background:rgba(7,9,16,0.9); backdrop-filter:blur(14px); border-bottom:1px solid var(--border); }
    .topbar-inner { max-width:1180px; margin:0 auto; padding:12px 16px; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
    .brand { display:flex; align-items:center; gap:10px; font-weight:800; font-size:15.5px; letter-spacing:-0.02em; }
    .brand-icon { width:32px; height:32px; border-radius:10px; background:linear-gradient(135deg,var(--green),var(--cyan)); display:grid; place-items:center; color:#070910; font-weight:900; }
    .eco-nav { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
    .eco-link { font-size:12px; font-weight:600; color:var(--muted); padding:6px 10px; border-radius:999px; border:1px solid var(--border); background:var(--surface); transition:all 0.15s; cursor:pointer; }
    .eco-link:hover { color:var(--text); border-color:rgba(255,255,255,0.25); }
    .eco-link.active { color:#070910; background:var(--green); border-color:var(--green); }
    .wrap { max-width:1180px; margin:0 auto; padding:24px 16px 68px; }
    .hero h1 { margin:8px 0 8px; font-size:clamp(24px,4vw,36px); line-height:1.15; letter-spacing:-0.03em; }
    .hero p { margin:0; color:var(--muted); font-size:14.5px; max-width:860px; }
    .notice { margin-top:12px; padding:10px 14px; border-radius:12px; background:rgba(16,185,129,0.08); border:1px solid rgba(16,185,129,0.28); font-size:12.5px; color:#a7f3d0; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; }
    .controls { margin:18px 0 14px; background:var(--surface); border:1px solid var(--border); border-radius:16px; padding:14px; display:flex; flex-direction:column; gap:10px; }
    .row { display:flex; gap:8px; flex-wrap:wrap; align-items:center; }
    .input, .select { background:#090d18; border:1px solid var(--border); border-radius:10px; color:var(--text); padding:9px 12px; font-size:13px; }
    .input::placeholder { color:var(--muted); opacity:0.85; }
    .select option { background:#0f1320; color:var(--text); }
    .input { flex:1; min-width:200px; }
    .btn { padding:9px 14px; border-radius:10px; border:1px solid var(--border); background:var(--surface-2); color:var(--text); font-weight:700; font-size:13px; cursor:pointer; }
    .btn:hover { border-color:var(--cyan); }
    .btn.primary { background:linear-gradient(135deg,var(--green),var(--cyan)); color:#070910; border-color:transparent; }
    .pill { padding:6px 12px; border-radius:999px; border:1px solid var(--border); background:var(--surface-2); color:var(--muted); font-size:12.5px; font-weight:700; cursor:pointer; }
    .pill.active { background:rgba(37,244,238,0.14); color:var(--cyan); border-color:var(--cyan); }
    .kpi-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; margin:14px 0 18px; }
    .kpi { background:var(--surface); border:1px solid var(--border); border-radius:14px; padding:14px; }
    .kpi-label { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:var(--muted); }
    .kpi-val { font-size:21px; font-weight:900; margin:4px 0 2px; }
    .kpi-sub { font-size:12px; color:var(--muted); }
    .top-provs { background:var(--surface); border:1px solid var(--border); border-radius:14px; padding:14px; margin-bottom:18px; }
    .prov-chips { display:flex; flex-wrap:wrap; gap:8px; margin-top:8px; }
    .prov-chip { font-size:12px; padding:6px 10px; border-radius:10px; background:var(--surface-2); color:var(--text); border:1px solid var(--border); cursor:pointer; text-align:left; line-height:1.35; transition:border-color 0.15s, background 0.15s; }
    .prov-chip strong { color:var(--text); font-weight:700; }
    .prov-chip .prov-meta { color:#cbd5e1; }
    .prov-chip:hover, .prov-chip:focus-visible { border-color:var(--cyan); background:rgba(37,244,238,0.08); outline:none; }
    .list { display:flex; flex-direction:column; gap:12px; }
    .card { background:var(--surface); border:1px solid var(--border); border-radius:16px; padding:16px; }
    .card.high { border-color:rgba(245,158,11,0.45); }
    .card-head { display:flex; justify-content:space-between; gap:10px; flex-wrap:wrap; align-items:flex-start; }
    .badge { display:inline-flex; align-items:center; gap:5px; font-size:11px; font-weight:700; padding:3px 9px; border-radius:999px; border:1px solid var(--border); background:var(--surface-2); }
    .badge.green { color:#6ee7b7; border-color:rgba(16,185,129,0.35); background:rgba(16,185,129,0.09); }
    .badge.amber { color:#fcd34d; border-color:rgba(245,158,11,0.4); background:rgba(245,158,11,0.1); }
    .badge.rose { color:#fda4af; border-color:rgba(254,44,85,0.4); background:rgba(254,44,85,0.1); }
    .badge.cyan { color:var(--cyan); border-color:rgba(37,244,238,0.35); background:rgba(37,244,238,0.08); }
    .amount { font-size:19px; font-weight:900; color:var(--cyan); white-space:nowrap; }
    .obj { margin:10px 0; font-size:13.5px; color:#e2e8f0; }
    .meta { display:flex; flex-wrap:wrap; gap:12px; font-size:12px; color:var(--muted); }
    .signals { margin-top:10px; display:flex; flex-direction:column; gap:6px; }
    .sig-item { font-size:12px; padding:7px 10px; border-radius:10px; background:rgba(245,158,11,0.08); border:1px solid rgba(245,158,11,0.28); color:#fde68a; }
    .sig-item.info { background:rgba(148,163,184,0.08); border-color:var(--border); color:#cbd5e1; }
    .card-actions { margin-top:12px; display:flex; flex-wrap:wrap; gap:8px; }
    .audit-box { margin-top:12px; padding:14px; border-radius:12px; background:#090d18; border:1px solid rgba(167,139,250,0.4); font-size:13px; display:none; }
    .audit-box.show { display:block; }
    .audit-box h4 { margin:10px 0 4px; color:var(--purple); font-size:13px; }
    .audit-box ul { margin:4px 0; padding-left:18px; color:#cbd5e1; }
    footer { margin-top:36px; padding-top:16px; border-top:1px solid var(--border); font-size:12px; color:var(--muted); display:flex; justify-content:space-between; flex-wrap:wrap; gap:10px; }
    @media (max-width:860px) { .kpi-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
    @media (max-width:540px) { .kpi-grid { grid-template-columns:1fr; } }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="/">
        <span class="brand-icon">T</span>
        <span>AgentMine Transparencia</span>
      </a>
      <nav class="eco-nav">
        <a class="eco-link" href="https://agentmine.org">⛏️ AgentMine</a>
        <a class="eco-link" href="https://shorts.agentmine.org">🎬 Shorts</a>
        <a class="eco-link" href="https://models.agentmine.org">📡 Models</a>
        <a class="eco-link" href="https://bridge.agentmine.org">🔌 Bridge</a>
        <a class="eco-link active" href="/">🏛️ Transparencia</a>
        <a class="eco-link" href="/api/contracts?lens=alcaldia_popayan" target="_blank" rel="noopener">JSON API</a>
        <a class="eco-link" href="/llms.txt" target="_blank" rel="noopener">llms.txt</a>
      </nav>
    </div>
  </header>

  <main class="wrap">
    <section class="hero">
      <span class="badge green">Datos Abiertos Oficiales · SECOP II en Vivo (datos.gov.co)</span>
      <h1>Luz Solar sobre la Contratación Pública</h1>
      <p>
        Portal ciudadano abierto e imparcial iniciado en <strong>Popayán (Cauca)</strong> y utilizable para cualquier ciudad de Colombia.
        Lee contratos reales de <strong>SECOP II</strong>, calcula señales estadísticas objetivas de veeduría y traduce cada contrato a español claro con IA.
      </p>
      <div class="notice">
        <span>🛡️ <strong>Neutralidad cívica:</strong> cero afiliación política, cero acusaciones. Solo datos oficiales de <code>datos.gov.co/resource/jbjy-vk9h</code> y preguntas concretas para veeduría ciudadana.</span>
        <span id="live-sync-status">Conectando con SECOP II…</span>
      </div>
    </section>

    <section class="controls">
      <div class="row" id="lens-pills">
        <button type="button" class="pill active" data-lens="alcaldia_popayan">🏛️ Alcaldía de Popayán</button>
        <button type="button" class="pill" data-lens="bienestar_animal">🐾 Bienestar Animal y Refugios</button>
        <button type="button" class="pill" data-lens="popayan_all">📍 Todo Popayán</button>
        <button type="button" class="pill" data-lens="obras_infraestructura">🏗️ Obras e Infraestructura</button>
        <button type="button" class="pill" data-lens="salud_educacion">🏥 Salud y Educación</button>
      </div>
      <form class="row" id="filter-form">
        <input id="city-input" class="input" style="max-width:190px;" type="text" value="Popayán" placeholder="Ciudad (ej. Popayán, Cali…)" />
        <input id="q-input" class="input" type="search" placeholder="Filtrar por palabra clave, contratista o entidad (ej. albergue, vía, pavimento…)" />
        <select id="sort-select" class="select">
          <option value="date_desc">Más recientes</option>
          <option value="value_desc">Mayor monto ($ COP)</option>
          <option value="attention_desc">Mayor índice de atención</option>
        </select>
        <button type="submit" class="btn primary" id="search-btn">🔎 Consultar SECOP II</button>
      </form>
    </section>

    <section class="kpi-grid" id="kpi-grid">
      <div class="kpi"><div class="kpi-label">CONTRATOS EN MUESTRA</div><div class="kpi-val" id="kpi-count">—</div><div class="kpi-sub">Registros oficiales firmados</div></div>
      <div class="kpi"><div class="kpi-label">MONTO TOTAL</div><div class="kpi-val" id="kpi-total" style="color:var(--cyan);">—</div><div class="kpi-sub">Suma en pesos colombianos</div></div>
      <div class="kpi"><div class="kpi-label">CONTRATACIÓN DIRECTA</div><div class="kpi-val" id="kpi-direct" style="color:var(--amber);">—</div><div class="kpi-sub" id="kpi-direct-sub">—</div></div>
      <div class="kpi"><div class="kpi-label">SEÑALES DE ATENCIÓN / PRÓRROGAS</div><div class="kpi-val" id="kpi-signals">—</div><div class="kpi-sub" id="kpi-days">—</div></div>
    </section>

    <section class="top-provs" id="top-provs" style="display:none;">
      <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:var(--muted);">Principales contratistas en esta muestra (clic para filtrar)</div>
      <div class="prov-chips" id="prov-chips"></div>
    </section>

    <section class="list" id="contracts-list">
      <div class="card" style="text-align:center;color:var(--muted);">Cargando contratos oficiales de SECOP II…</div>
    </section>

    <footer>
      <div>Fuente oficial: <a href="https://www.datos.gov.co/Gastos-Gubernamentales/SECOP-II-Contratos-Electr-nicos/jbjy-vk9h" target="_blank" rel="noopener" style="color:var(--cyan);">Datos Abiertos Colombia (SECOP II · jbjy-vk9h)</a> · Licencia MIT</div>
      <div>Parte del ecosistema <a href="https://agentmine.org" style="color:var(--green);font-weight:700;">AgentMine.org</a></div>
    </footer>
  </main>

  <script>
    const state = { city: 'Popayán', lens: 'alcaldia_popayan', q: '', sort: 'date_desc', contracts: [] };

    function esc(s) {
      return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function fmtCop(n) {
      const num = Number(n) || 0;
      if (num >= 1_000_000_000) return '$' + (num / 1_000_000_000).toFixed(2) + ' B';
      if (num >= 1_000_000) return '$' + (num / 1_000_000).toFixed(1) + ' M';
      return '$' + Math.round(num).toLocaleString('es-CO');
    }

    function fmtCopFull(n) {
      return '$' + Math.round(Number(n) || 0).toLocaleString('es-CO') + ' COP';
    }

    async function loadContracts() {
      const listEl = document.getElementById('contracts-list');
      const statusEl = document.getElementById('live-sync-status');
      const btn = document.getElementById('search-btn');
      btn.disabled = true;
      statusEl.textContent = 'Consultando datos.gov.co…';
      listEl.innerHTML = '<div class="card" style="text-align:center;color:var(--muted);">Consultando contratos en vivo desde SECOP II…</div>';

      try {
        const params = new URLSearchParams({
          city: state.city,
          lens: state.lens,
          q: state.q,
          sort: state.sort,
          limit: '35',
        });
        const res = await fetch('/api/contracts?' + params.toString());
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'No se pudo consultar SECOP II');

        state.contracts = data.contracts || [];
        const s = data.summary || {};
        document.getElementById('kpi-count').textContent = String(s.total_contracts ?? 0);
        document.getElementById('kpi-total').textContent = fmtCop(s.total_cop || 0);
        document.getElementById('kpi-direct').textContent = (s.direct_pct ?? 0) + '%';
        document.getElementById('kpi-direct-sub').textContent = (s.direct_count ?? 0) + ' contratos · ' + fmtCop(s.direct_cop || 0);
        document.getElementById('kpi-signals').textContent = String(s.high_attention_count ?? 0) + ' prioritarios';
        document.getElementById('kpi-days').textContent = (s.total_added_days ?? 0) + ' días adicionados acumulados';
        statusEl.textContent = 'En vivo · ' + new Date(data.fetched_at).toLocaleTimeString('es-CO');

        const topWrap = document.getElementById('top-provs');
        const chipsEl = document.getElementById('prov-chips');
        if (Array.isArray(s.top_providers) && s.top_providers.length) {
          topWrap.style.display = 'block';
          chipsEl.innerHTML = s.top_providers.map((p) =>
            '<button type="button" class="prov-chip" data-prov="' + esc(p.provider) + '">' +
            '<strong>' + esc(p.provider) + '</strong> <span class="prov-meta">· ' + p.count + 'x · ' + fmtCop(p.total_cop) + '</span>' +
            '</button>'
          ).join('');
          chipsEl.querySelectorAll('[data-prov]').forEach((b) => {
            b.addEventListener('click', () => {
              state.q = b.dataset.prov;
              document.getElementById('q-input').value = state.q;
              loadContracts();
            });
          });
        } else {
          topWrap.style.display = 'none';
        }

        if (!state.contracts.length) {
          listEl.innerHTML = '<div class="card" style="text-align:center;color:var(--muted);">No se encontraron contratos con esos filtros. Prueba con otro lente o borra la palabra clave.</div>';
          return;
        }

        listEl.innerHTML = state.contracts.map((c, idx) => {
          const lvlBadge = c.attention_level === 'high'
            ? '<span class="badge amber">⚠️ Atención ' + c.attention_score + '/100</span>'
            : c.attention_level === 'medium'
              ? '<span class="badge cyan">🔎 Revisar ' + c.attention_score + '/100</span>'
              : '<span class="badge green">✓ Estándar</span>';
          const sigsHtml = (c.signals || []).length
            ? '<div class="signals">' + c.signals.map((sg) =>
                '<div class="sig-item ' + (sg.severity === 'info' ? 'info' : '') + '"><strong>' + esc(sg.label) + ':</strong> ' + esc(sg.detail) + '</div>'
              ).join('') + '</div>'
            : '';
          const secopLink = c.secop_url
            ? '<a class="btn" href="' + esc(c.secop_url) + '" target="_blank" rel="noopener">📄 Ver expediente oficial SECOP II ↗</a>'
            : '';

          return '<article class="card ' + (c.attention_level === 'high' ? 'high' : '') + '">' +
            '<div class="card-head">' +
              '<div>' +
                '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">' +
                  '<span class="badge cyan">' + esc(c.entity) + '</span>' +
                  '<span class="badge">' + esc(c.modality) + '</span>' +
                  '<span class="badge">' + esc(c.status) + '</span>' +
                  lvlBadge +
                '</div>' +
                '<div style="font-size:13px;color:var(--muted);">Contratista: <strong style="color:var(--text);">' + esc(c.provider) + '</strong> · ID <code>' + esc(c.id) + '</code></div>' +
              '</div>' +
              '<div class="amount">' + fmtCopFull(c.value_cop) + '</div>' +
            '</div>' +
            '<p class="obj">' + esc(c.object) + '</p>' +
            '<div class="meta">' +
              '<span>📅 Firma: <strong>' + esc(c.signed_at || 'N/D') + '</strong></span>' +
              '<span>🏁 Fin: <strong>' + esc(c.ends_at || 'N/D') + '</strong></span>' +
              '<span>⏳ Plazo: <strong>' + esc(c.duration || 'N/D') + (c.added_days > 0 ? ' (+' + c.added_days + 'd)' : '') + '</strong></span>' +
              '<span>💳 Pagado reportado: <strong>' + c.paid_pct + '%</strong></span>' +
            '</div>' +
            sigsHtml +
            '<div class="card-actions">' +
              '<button type="button" class="btn primary" data-audit-idx="' + idx + '">🤖 Explicar y auditar con IA</button>' +
              secopLink +
            '</div>' +
            '<div class="audit-box" id="audit-box-' + idx + '"></div>' +
          '</article>';
        }).join('');

        listEl.querySelectorAll('[data-audit-idx]').forEach((b) => {
          b.addEventListener('click', () => runAudit(Number(b.dataset.auditIdx), b));
        });
      } catch (err) {
        statusEl.textContent = 'Error temporal';
        listEl.innerHTML = '<div class="card" style="color:#fda4af;">⚠️ ' + esc(err.message) + '</div>';
      } finally {
        btn.disabled = false;
      }
    }

    async function runAudit(idx, btn) {
      const c = state.contracts[idx];
      const box = document.getElementById('audit-box-' + idx);
      if (!c || !box) return;
      btn.disabled = true;
      box.classList.add('show');
      box.innerHTML = '<span style="color:var(--cyan);">🤖 Analizando contrato oficial y redactando preguntas ciudadanas…</span>';

      try {
        const res = await fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contract: c }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Error en auditoría');
        const a = data.audit;
        box.innerHTML =
          '<div style="font-size:11px;color:var(--muted);margin-bottom:6px;">Motor: <code>' + esc(a.engine) + '</code></div>' +
          '<h4>1. En español claro: ¿qué se contrató?</h4><div>' + esc(a.plain_summary) + '</div>' +
          '<h4>2. Monto, pago y modalidad</h4><div>' + esc(a.cost_and_modality) + '</div>' +
          '<h4>3. Puntos objetivos para verificar</h4><ul>' + (a.signals_to_verify || []).map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
          '<h4>4. Preguntas sugeridas para veeduría / derecho de petición</h4><ul>' + (a.citizen_questions || []).map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
          '<div style="margin-top:8px;font-size:11px;color:var(--muted);">' + esc(a.disclaimer) + '</div>';
      } catch (err) {
        box.innerHTML = '<span style="color:#fda4af;">⚠️ ' + esc(err.message) + '</span>';
      } finally {
        btn.disabled = false;
      }
    }

    document.querySelectorAll('#lens-pills [data-lens]').forEach((p) => {
      p.addEventListener('click', () => {
        state.lens = p.dataset.lens;
        document.querySelectorAll('#lens-pills [data-lens]').forEach((x) => x.classList.toggle('active', x === p));
        loadContracts();
      });
    });

    document.getElementById('filter-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.city = document.getElementById('city-input').value.trim() || 'Popayán';
      state.q = document.getElementById('q-input').value.trim();
      state.sort = document.getElementById('sort-select').value;
      loadContracts();
    });

    document.getElementById('sort-select').addEventListener('change', (e) => {
      state.sort = e.target.value;
      loadContracts();
    });

    loadContracts();
  </script>
</body>
</html>`;
}
