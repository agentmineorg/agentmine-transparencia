/**
 * AgentMine Civic — Multi-User Global UI with Live 4-Design Switcher:
 *   1. X / Feed       (pure #000, 1px hairlines, underlined tabs, timeline posts)
 *   2. Gemini / Google (crisp light #fff/#f0f4f9, prominent AI prompt bar, editorial cards)
 *   3. Reddit / Threads (dense scannable #f6f7f8/#fff, left score rail, compact flairs)
 *   4. TikTok / Cards  (pure #000 mobile snap-deck, big numbers, right vertical action rail)
 */

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderCivicHtml({
  baseUrl = 'https://civic.agentmine.org',
  route = {
    isHub: false,
    country: 'co',
    place: 'popayan',
    topic: 'all',
    lens: 'all',
    q: '',
    sort: 'date_desc',
    design: '',
    canonicalPath: '/co/popayan',
    displayPlace: 'Popayán',
    countryName: 'Colombia',
    lang: 'es',
  },
  featuredSpaces = [],
} = {}) {
  const safeInitialState = JSON.stringify({
    country: route.country || 'co',
    place: route.place || 'popayan',
    topic: route.topic || 'all',
    lens: route.lens || 'all',
    q: route.q || '',
    sort: route.sort || 'date_desc',
    period: route.period || '2026',
    design: route.design || '',
    theme: route.theme || '',
    displayPlace: route.displayPlace || 'Popayán',
    countryName: route.countryName || 'Colombia',
    lang: route.lang || 'es',
    isHub: Boolean(route.isHub),
    featuredSpaces,
  }).replace(/</g, '\\u003c');

  const pageTitle = route.isHub
    ? 'AgentMine Civic — Global AI Public Data Explorer'
    : `${route.displayPlace} (${route.countryName}) — AgentMine Civic`;

  return `<!doctype html>
<html lang="${escHtml(route.lang || 'es')}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>${escHtml(pageTitle)}</title>
  <link rel="canonical" href="${escHtml(baseUrl + (route.canonicalPath || '/'))}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.ico" />
  <meta name="description" content="Global multi-user AI civic agent organizing live government contracts and open public data for any city or country." />
  <style>
    /* ===== Base Reset & Design Tokens ===== */
    *, *::before, *::after { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: var(--bg);
      color: var(--text);
      min-height: 100vh;
      line-height: 1.45;
      transition: background-color 0.15s ease, color 0.15s ease;
    }
    a { color: inherit; text-decoration: none; }
    button, input, select { font-family: inherit; color: inherit; }
    button { background: none; border: 0; padding: 0; cursor: pointer; }
    svg { display: block; flex-shrink: 0; }
    .tabular { font-variant-numeric: tabular-nums; }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); }

    /* ===== DESIGN 1: X / FEED (Pure Black, 1px Hairlines, X Blue) ===== */
    body[data-design="x"] {
      color-scheme: dark;
      --bg: #000000;
      --surface: #000000;
      --surface-2: #16181c;
      --hover: rgba(255,255,255,0.035);
      --border: #2f3336;
      --text: #e7e9ea;
      --muted: #71767b;
      --accent: #1d9bf0;
      --accent-soft: rgba(29,155,240,0.14);
      --accent-text: #ffffff;
      --warn: #ffd400;
      --warn-bg: rgba(255,212,0,0.11);
      --danger: #f4212e;
      --danger-bg: rgba(244,33,46,0.12);
      --ok: #00ba7c;
      --header-bg: rgba(0,0,0,0.82);
      --shell-max: 600px;
    }

    /* ===== DESIGN 2: GEMINI / GOOGLE (Crisp Light, Tonal Surface, Google Blue) ===== */
    body[data-design="gemini"] {
      color-scheme: light;
      --bg: #ffffff;
      --surface: #ffffff;
      --surface-2: #f0f4f9;
      --hover: #f8fafd;
      --border: #e3e3e3;
      --text: #1f1f1f;
      --muted: #444746;
      --accent: #0b57d0;
      --accent-soft: #d3e3fd;
      --accent-text: #ffffff;
      --warn: #b06000;
      --warn-bg: #fef7e0;
      --danger: #b3261e;
      --danger-bg: #fce8e6;
      --ok: #137333;
      --header-bg: rgba(255,255,255,0.92);
      --shell-max: 760px;
    }

    /* ===== DESIGN 3: REDDIT / THREADS (Dense Crisp Light, Score Rail, Reddit Orange) ===== */
    body[data-design="reddit"] {
      color-scheme: light;
      --bg: #f6f7f8;
      --surface: #ffffff;
      --surface-2: #eaedef;
      --hover: #f2f4f5;
      --border: #dfe2e5;
      --text: #0f1a1c;
      --muted: #576f76;
      --accent: #ff4500;
      --accent-soft: rgba(255,69,0,0.1);
      --accent-text: #ffffff;
      --warn: #c25100;
      --warn-bg: #fff3e6;
      --danger: #d93a00;
      --danger-bg: #ffebe5;
      --ok: #014980;
      --header-bg: rgba(255,255,255,0.95);
      --shell-max: 780px;
    }

    /* ===== DESIGN 4: TIKTOK / CARDS (Pure Black Mobile Snap-Deck, Crimson Rail) ===== */
    body[data-design="tiktok"] {
      color-scheme: dark;
      --bg: #000000;
      --surface: #121212;
      --surface-2: #1f1f23;
      --hover: rgba(255,255,255,0.06);
      --border: #27272a;
      --text: #ffffff;
      --muted: #a1a1aa;
      --accent: #fe2c55;
      --accent-soft: rgba(254,44,85,0.16);
      --accent-text: #ffffff;
      --warn: #facc15;
      --warn-bg: rgba(250,204,21,0.14);
      --danger: #fe2c55;
      --danger-bg: rgba(254,44,85,0.16);
      --ok: #22c55e;
      --header-bg: rgba(0,0,0,0.88);
      --shell-max: 480px;
    }

    /* ===== INDEPENDENT THEME OVERRIDES (Claro / Light vs. Oscuro / Dark for EVERY Estilo!) ===== */
    body[data-theme="light"] {
      color-scheme: light;
      --bg: #ffffff;
      --surface: #ffffff;
      --surface-2: #f1f5f9;
      --hover: #f8fafc;
      --border: #e2e8f0;
      --text: #0f172a;
      --muted: #475569;
      --warn: #b45309;
      --warn-bg: #fef3c7;
      --danger: #b91c1c;
      --danger-bg: #fee2e2;
      --ok: #15803d;
      --header-bg: rgba(255,255,255,0.92);
    }
    body[data-design="reddit"][data-theme="light"] {
      --bg: #f6f7f8;
      --surface: #ffffff;
      --surface-2: #eaedef;
    }
    body[data-design="gemini"][data-theme="light"] {
      --surface-2: #f0f4f9;
      --hover: #f8fafd;
      --border: #e3e3e3;
      --text: #1f1f1f;
      --muted: #444746;
    }
    body[data-theme="dark"] {
      color-scheme: dark;
      --bg: #000000;
      --surface: #0b0d10;
      --surface-2: #16181c;
      --hover: rgba(255,255,255,0.045);
      --border: #2f3336;
      --text: #e7e9ea;
      --muted: #8b949e;
      --warn: #ffd400;
      --warn-bg: rgba(255,212,0,0.12);
      --danger: #f4212e;
      --danger-bg: rgba(244,33,46,0.14);
      --ok: #00ba7c;
      --header-bg: rgba(0,0,0,0.86);
    }
    body[data-design="x"][data-theme="dark"] {
      --surface: #000000;
    }
    body[data-design="tiktok"][data-theme="light"] .t-card {
      background: linear-gradient(160deg, #ffffff 0%, #f1f5f9 100%);
      color: var(--text);
    }
    body[data-design="tiktok"][data-theme="light"] .t-tag { background: rgba(15,23,42,0.07); color: var(--text); }
    body[data-design="tiktok"][data-theme="light"] .t-rail-btn { color: var(--text); }
    body[data-design="tiktok"][data-theme="light"] .t-rail-circle { background: rgba(15,23,42,0.09); color: var(--text); }
    body[data-design="tiktok"][data-theme="light"] .t-rail-btn.ai .t-rail-circle { background: var(--accent); color: #fff; }

    /* ===== Sticky Compact Topbar (2 clear controls: Estilo + Tema) ===== */
    .topbar {
      position: sticky;
      top: 0;
      z-index: 40;
      background: var(--header-bg);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--border);
    }
    .topbar-inner {
      max-width: var(--shell-max);
      margin: 0 auto;
      padding: 8px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .topbar-controls {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .ctrl-group {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .ctrl-label {
      font-size: 10.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
    }
    @media (max-width: 520px) {
      .ctrl-label { display: none; }
    }
    .theme-toggle {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 11px;
      font-weight: 700;
      padding: 5px 9px;
      border-radius: 999px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text);
      white-space: nowrap;
      transition: border-color 0.12s;
    }
    .theme-toggle:hover { border-color: var(--accent); }
    .roles-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 11px;
      font-weight: 700;
      padding: 5px 9px;
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent);
      white-space: nowrap;
    }
    .brand-cluster {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .brand-mark {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: var(--text);
      color: var(--bg);
      display: grid;
      place-items: center;
      font-weight: 800;
      font-size: 13px;
      flex-shrink: 0;
    }
    body[data-design="gemini"] .brand-mark { background: var(--accent); color: #fff; border-radius: 50%; }
    body[data-design="reddit"] .brand-mark { background: var(--accent); color: #fff; border-radius: 50%; }
    body[data-design="tiktok"] .brand-mark { background: var(--accent); color: #fff; }

    .space-trigger {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 5px 10px;
      border-radius: 999px;
      background: var(--surface-2);
      color: var(--text);
      font-size: 13px;
      font-weight: 700;
      max-width: 175px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      border: 1px solid transparent;
      transition: border-color 0.15s, background-color 0.15s;
    }
    .space-trigger:hover { border-color: var(--border); }
    .space-trigger .space-text { overflow: hidden; text-overflow: ellipsis; }

    /* Live Design Switcher (1-tap segmented control) */
    .design-switcher {
      display: inline-flex;
      align-items: center;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 2px;
      gap: 1px;
      flex-shrink: 0;
    }
    .ds-btn {
      font-size: 11px;
      font-weight: 700;
      padding: 5px 8px;
      border-radius: 999px;
      color: var(--muted);
      transition: background-color 0.12s, color 0.12s;
      white-space: nowrap;
    }
    .ds-btn:hover { color: var(--text); }
    .ds-btn.active {
      background: var(--text);
      color: var(--bg);
    }
    body[data-design="gemini"] .ds-btn.active { background: var(--accent); color: #fff; }
    body[data-design="reddit"] .ds-btn.active { background: var(--accent); color: #fff; }
    body[data-design="tiktok"] .ds-btn.active { background: var(--accent); color: #fff; }

    /* ===== Main App Shell ===== */
    .shell {
      max-width: var(--shell-max);
      margin: 0 auto;
      min-height: calc(100vh - 50px);
    }
    body[data-design="x"] .shell {
      border-left: 1px solid var(--border);
      border-right: 1px solid var(--border);
    }
    @media (max-width: 620px) {
      body[data-design="x"] .shell { border-left: 0; border-right: 0; }
    }
    body[data-design="gemini"] .shell { padding: 12px 14px 64px; }
    body[data-design="reddit"] .shell { padding: 10px 10px 64px; }
    body[data-design="tiktok"] .shell { padding: 0 0 40px; }

    /* ===== Gemini / Global Omni Prompt Bar ===== */
    .omni-wrap {
      padding: 10px 12px 6px;
    }
    body[data-design="gemini"] .omni-wrap { padding: 14px 0 12px; }
    body[data-design="reddit"] .omni-wrap { padding: 4px 0 8px; }
    body[data-design="tiktok"] .omni-wrap { padding: 8px 12px 4px; }

    .omni-form {
      display: flex;
      align-items: center;
      gap: 8px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 6px 8px 6px 14px;
      transition: border-color 0.15s, box-shadow 0.15s;
    }
    .omni-form:focus-within {
      border-color: var(--accent);
    }
    body[data-design="gemini"] .omni-form {
      background: var(--surface-2);
      border-color: var(--border);
      padding: 10px 10px 10px 18px;
      border-radius: 28px;
    }
    body[data-design="gemini"] .omni-form:focus-within {
      background: var(--surface);
      border-color: var(--accent);
      box-shadow: 0 2px 12px rgba(11,87,208,0.12);
    }
    .omni-icon { color: var(--muted); }
    body[data-design="gemini"] .omni-icon { color: var(--accent); }
    .omni-input {
      flex: 1;
      min-width: 0;
      background: transparent;
      border: 0;
      outline: none;
      font-size: 14px;
      color: var(--text);
    }
    .omni-input::placeholder { color: var(--muted); }
    .omni-go {
      height: 30px;
      padding: 0 12px;
      border-radius: 999px;
      background: var(--accent);
      color: var(--accent-text);
      font-size: 12px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
    }
    .omni-go:disabled { opacity: 0.55; cursor: wait; }

    /* Quick Place Pills (only prominent on Hub or Gemini, compact scrollable strip everywhere) */
    .quick-places {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      scrollbar-width: none;
      padding: 6px 12px 4px;
    }
    .quick-places::-webkit-scrollbar { display: none; }
    body[data-design="gemini"] .quick-places,
    body[data-design="reddit"] .quick-places { padding: 8px 0 4px; }
    .qp-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 5px 11px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;
      flex-shrink: 0;
      transition: background-color 0.12s, border-color 0.12s;
    }
    .qp-chip:hover { background: var(--surface-2); }
    .qp-chip.active {
      background: var(--accent-soft);
      border-color: var(--accent);
      color: var(--accent);
    }
    body[data-design="x"] .qp-chip.active,
    body[data-design="tiktok"] .qp-chip.active {
      color: #ffffff;
    }
    .qp-region { font-size: 10.5px; color: var(--muted); font-weight: 500; }

    /* ===== Topic Tabs (Horizontal Scrollable Underline Strip — Mobile-First!) ===== */
    .tabs-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--border);
      padding: 0 8px;
      gap: 6px;
    }
    body[data-design="gemini"] .tabs-bar,
    body[data-design="reddit"] .tabs-bar {
      padding: 0;
      margin-top: 6px;
    }
    .tabs-scroll {
      display: flex;
      overflow-x: auto;
      scrollbar-width: none;
      gap: 2px;
      flex: 1;
    }
    .tabs-scroll::-webkit-scrollbar { display: none; }
    .tab-btn {
      position: relative;
      padding: 11px 12px;
      font-size: 13.5px;
      font-weight: 600;
      color: var(--muted);
      white-space: nowrap;
      flex-shrink: 0;
      transition: color 0.12s, background-color 0.12s;
    }
    .tab-btn:hover { color: var(--text); background: var(--hover); }
    .tab-btn.active { color: var(--text); font-weight: 700; }
    .tab-btn.active::after {
      content: "";
      position: absolute;
      left: 12px;
      right: 12px;
      bottom: 0;
      height: 3px;
      border-radius: 999px;
      background: var(--accent);
    }
    .sort-select {
      font-size: 12px;
      font-weight: 600;
      color: var(--muted);
      background: transparent;
      border: 0;
      padding: 6px 4px;
      outline: none;
      cursor: pointer;
      flex-shrink: 0;
    }
    .sort-select option {
      background: var(--surface);
      color: var(--text);
    }

    /* ===== Compact Collapsible Insights Bar (Never blocks first viewport!) ===== */
    .insights-bar {
      border-bottom: 1px solid var(--border);
      background: var(--surface);
    }
    body[data-design="gemini"] .insights-bar {
      border: 1px solid var(--border);
      border-radius: 14px;
      margin: 12px 0;
      overflow: hidden;
    }
    body[data-design="reddit"] .insights-bar {
      border: 1px solid var(--border);
      border-radius: 10px;
      margin: 10px 0;
      overflow: hidden;
    }
    .insights-summary {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 9px 14px;
      font-size: 12.5px;
      color: var(--muted);
      text-align: left;
    }
    .insights-summary:hover { background: var(--hover); }
    .insights-metrics {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px 10px;
      min-width: 0;
    }
    .insights-metrics strong { color: var(--text); font-weight: 700; }
    .insights-toggle {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      font-weight: 600;
      color: var(--accent);
      white-space: nowrap;
      flex-shrink: 0;
    }
    .insights-drawer {
      display: none;
      padding: 0 14px 12px;
      border-top: 1px solid var(--border);
    }
    .insights-drawer.open { display: block; }
    .kpi-mini-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 8px;
      padding: 10px 0;
    }
    @media (max-width: 540px) {
      .kpi-mini-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    .kpi-mini {
      background: var(--surface-2);
      border-radius: 10px;
      padding: 8px 10px;
    }
    .kpi-mini-label { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; color: var(--muted); }
    .kpi-mini-val { font-size: 16px; font-weight: 800; color: var(--text); margin-top: 2px; }
    .prov-heading { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); margin: 4px 0 8px; }
    .prov-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .prov-chip {
      font-size: 12px;
      padding: 6px 10px;
      border-radius: 999px;
      background: var(--surface-2);
      color: var(--text);
      border: 1px solid var(--border);
      text-align: left;
      line-height: 1.3;
      transition: border-color 0.12s, background-color 0.12s;
    }
    .prov-chip:hover { border-color: var(--accent); }
    .prov-chip strong { color: var(--text); font-weight: 700; }
    .prov-chip .prov-meta { color: var(--muted); }

    /* Active filter banner */
    .active-filter-row {
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 14px;
      font-size: 12.5px;
      background: var(--accent-soft);
      color: var(--text);
      border-bottom: 1px solid var(--border);
    }
    .active-filter-row.show { display: flex; }
    .clear-filter-btn {
      font-size: 12px;
      font-weight: 700;
      color: var(--accent);
      padding: 3px 8px;
      border-radius: 999px;
      background: var(--surface);
    }

    /* ===== Time Period Bar ===== */
    .period-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 7px 14px;
      border-bottom: 1px solid var(--border);
      background: var(--surface);
      flex-wrap: wrap;
    }
    body[data-design="gemini"] .period-bar,
    body[data-design="reddit"] .period-bar {
      border: 1px solid var(--border);
      border-radius: 12px;
      margin: 8px 0 0;
    }
    .period-group {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex-wrap: wrap;
    }
    .period-label {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
      margin-right: 4px;
    }
    .period-btn {
      font-size: 11.5px;
      font-weight: 700;
      padding: 4px 9px;
      border-radius: 999px;
      color: var(--muted);
      background: var(--surface-2);
      border: 1px solid transparent;
      transition: background-color 0.12s, color 0.12s, border-color 0.12s;
    }
    .period-btn:hover { color: var(--text); border-color: var(--border); }
    .period-btn.active {
      background: var(--accent);
      color: var(--accent-text);
    }
    .period-scope-note {
      font-size: 11px;
      color: var(--muted);
    }

    /* ===== Living Generative-UI Studio (AI-Constructed Civic Pages) ===== */
    .living-studio {
      border-bottom: 1px solid var(--border);
      background: var(--surface);
    }
    body[data-design="gemini"] .living-studio,
    body[data-design="reddit"] .living-studio {
      border: 1px solid var(--border);
      border-radius: 14px;
      margin: 10px 0;
      overflow: hidden;
    }
    body[data-design="tiktok"] .living-studio {
      margin: 6px 10px;
      border: 1px solid var(--border);
      border-radius: 16px;
      overflow: hidden;
    }
    .ls-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 9px 12px;
      background: var(--accent-soft);
      border-bottom: 1px solid var(--border);
      flex-wrap: wrap;
    }
    .ls-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11.5px;
      font-weight: 800;
      color: var(--accent);
    }
    .ls-ver {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border);
    }
    .ls-body { padding: 12px; }
    .ls-prompt-row {
      display: flex;
      gap: 6px;
      align-items: center;
    }
    .ls-prompt-input {
      flex: 1;
      min-width: 0;
      padding: 8px 12px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      font-size: 13px;
    }
    .ls-prompt-input:focus { outline: none; border-color: var(--accent); }
    .ls-build-btn {
      padding: 8px 13px;
      border-radius: 10px;
      background: var(--accent);
      color: var(--accent-text);
      font-size: 12px;
      font-weight: 800;
      white-space: nowrap;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .ls-build-btn:disabled { opacity: 0.6; cursor: wait; }
    .ls-starters {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 8px;
    }
    .ls-starter-chip {
      font-size: 11.5px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text);
    }
    .ls-starter-chip:hover { border-color: var(--accent); color: var(--accent); }
    .gen-blocks { display: flex; flex-direction: column; gap: 10px; margin-top: 12px; }
    .gen-block {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 11px 12px;
    }
    .gen-block h3 { margin: 0 0 4px; font-size: 15px; font-weight: 800; color: var(--text); }
    .gen-block h4 { margin: 0 0 6px; font-size: 11.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; color: var(--accent); }
    .gen-brief { margin: 6px 0 8px; font-size: 13px; line-height: 1.5; color: var(--text); }
    .gen-list { margin: 4px 0 0; padding-left: 18px; font-size: 12.5px; color: var(--text); }
    .gen-list li { margin-bottom: 5px; }
    .gen-kpi-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
      gap: 6px;
      margin-top: 8px;
    }
    .gen-kpi {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 7px 9px;
    }
    .gen-kpi-l { font-size: 10px; font-weight: 700; text-transform: uppercase; color: var(--muted); }
    .gen-kpi-v { font-size: 14px; font-weight: 800; color: var(--text); margin-top: 2px; }
    .rev-bar-row { margin-bottom: 7px; }
    .rev-bar-head { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 3px; color: var(--text); }
    .rev-bar-track { height: 7px; border-radius: 999px; background: var(--surface); overflow: hidden; border: 1px solid var(--border); }
    .rev-bar-fill { height: 100%; background: var(--ok); border-radius: 999px; }
    .comm-box {
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--border);
    }
    .comm-req-list { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; }
    .comm-req {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 7px 10px;
      border-radius: 10px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      font-size: 12px;
    }
    .comm-vote-btn {
      font-size: 11px;
      font-weight: 800;
      padding: 4px 8px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--accent);
      flex-shrink: 0;
    }
    .comm-vote-btn:hover { border-color: var(--accent); }
    .bench-card {
      padding: 8px 10px;
      border-radius: 10px;
      background: var(--surface);
      border: 1px solid var(--border);
      margin-bottom: 6px;
      font-size: 12px;
    }
    .bench-card strong { color: var(--text); }

    /* ===== Civic Intelligence Deck (Master Table + Timeline + Efficiency/OPS) ===== */
    .intel-deck {
      border-bottom: 1px solid var(--border);
      background: var(--surface);
    }
    body[data-design="gemini"] .intel-deck {
      border: 1px solid var(--border);
      border-radius: 14px;
      margin: 10px 0;
      overflow: hidden;
    }
    body[data-design="reddit"] .intel-deck {
      border: 1px solid var(--border);
      border-radius: 10px;
      margin: 10px 0;
      overflow: hidden;
    }
    body[data-design="tiktok"] .intel-deck {
      margin: 6px 10px;
      border: 1px solid var(--border);
      border-radius: 16px;
      overflow: hidden;
    }
    .intel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 12px;
      border-bottom: 1px solid var(--border);
      background: var(--surface-2);
      flex-wrap: wrap;
    }
    .intel-tabs {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex-wrap: wrap;
    }
    .intel-tab {
      font-size: 11.5px;
      font-weight: 700;
      padding: 5px 10px;
      border-radius: 999px;
      color: var(--muted);
      transition: background-color 0.12s, color 0.12s;
    }
    .intel-tab:hover { color: var(--text); }
    .intel-tab.active {
      background: var(--surface);
      color: var(--text);
      box-shadow: 0 1px 2px rgba(0,0,0,0.08);
    }
    .intel-collapse-btn {
      font-size: 11.5px;
      font-weight: 700;
      color: var(--accent);
      padding: 4px 8px;
    }
    .intel-body { padding: 10px 12px 12px; }
    .intel-body.collapsed { display: none; }
    .intel-pane { display: none; }
    .intel-pane.active { display: block; }

    /* Master Category Table */
    .matrix-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
    .matrix-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12.5px;
      min-width: 440px;
    }
    .matrix-table th {
      text-align: right;
      font-size: 10.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
      padding: 6px 8px;
      border-bottom: 1px solid var(--border);
      white-space: nowrap;
    }
    .matrix-table th:first-child { text-align: left; }
    .matrix-table td {
      text-align: right;
      padding: 8px 8px;
      border-bottom: 1px solid var(--border);
      color: var(--text);
      white-space: nowrap;
    }
    .matrix-table td:first-child { text-align: left; font-weight: 700; }
    .matrix-row { cursor: pointer; transition: background-color 0.12s; }
    .matrix-row:hover { background: var(--hover); }
    .matrix-row.active { background: var(--accent-soft); }
    .matrix-row.active td:first-child { color: var(--accent); }
    .matrix-sub { font-size: 11px; color: var(--muted); margin-top: 8px; line-height: 1.4; }
    .origin-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 10px;
    }
    .origin-pill {
      font-size: 11.5px;
      padding: 4px 9px;
      border-radius: 999px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text);
    }
    .origin-pill span { color: var(--muted); }

    /* Monthly Timeline Chart */
    .tl-legend {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 10px;
      font-size: 11.5px;
      color: var(--muted);
    }
    .tl-legend-items { display: flex; gap: 12px; align-items: center; }
    .tl-dot { width: 9px; height: 9px; border-radius: 3px; display: inline-block; margin-right: 4px; }
    .tl-dot.contracted { background: var(--accent); }
    .tl-dot.paid { background: var(--ok); }
    .tl-chart {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(28px, 1fr);
      gap: 6px;
      align-items: end;
      height: 126px;
      padding: 8px 4px 2px;
      overflow-x: auto;
      border-bottom: 1px solid var(--border);
    }
    .tl-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      height: 100%;
      justify-content: flex-end;
      gap: 4px;
    }
    .tl-bars {
      display: flex;
      align-items: flex-end;
      gap: 2px;
      width: 100%;
      justify-content: center;
      flex: 1;
    }
    .tl-bar {
      width: 10px;
      min-height: 2px;
      border-radius: 3px 3px 0 0;
      transition: height 0.2s ease;
    }
    .tl-bar.contracted { background: var(--accent); }
    .tl-bar.paid { background: var(--ok); }
    .tl-m { font-size: 10px; font-weight: 700; color: var(--muted); }
    .tl-cnt { font-size: 9.5px; color: var(--muted); }

    /* Efficiency, Buckets, OPS Thermometer & Foundation Comparator */
    .eff-stack {
      display: flex;
      height: 12px;
      border-radius: 999px;
      overflow: hidden;
      background: var(--surface-2);
      margin: 6px 0 10px;
    }
    .eff-seg.mission { background: var(--ok); }
    .eff-seg.capex { background: var(--accent); }
    .eff-seg.admin_ops { background: var(--warn); }
    .eff-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
      margin-bottom: 12px;
    }
    @media (max-width: 520px) {
      .eff-grid { grid-template-columns: 1fr; }
    }
    .eff-card {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 8px 10px;
    }
    .eff-card-title { font-size: 11px; font-weight: 700; color: var(--muted); display: flex; align-items: center; gap: 6px; }
    .eff-card-val { font-size: 15px; font-weight: 800; color: var(--text); margin-top: 2px; }
    .eff-card-sub { font-size: 11px; color: var(--muted); margin-top: 2px; }
    .ops-box {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 10px 12px;
      margin-bottom: 10px;
    }
    .ops-box h4 {
      margin: 0 0 6px;
      font-size: 12px;
      font-weight: 800;
      color: var(--text);
    }
    .ops-list { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; }
    .ops-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 12px;
      padding: 6px 8px;
      border-radius: 8px;
      background: var(--surface);
      border: 1px solid var(--border);
    }
    .ops-item-left { min-width: 0; }
    .ops-item-name { font-weight: 700; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 280px; }
    .ops-item-obj { font-size: 11px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 280px; }
    .ops-item-rate { text-align: right; flex-shrink: 0; font-weight: 800; color: var(--text); }
    .ops-item-mult { font-size: 10.5px; font-weight: 700; color: var(--warn); display: block; }

    /* Foundation vs Government Interactive Comparator */
    .cmp-box {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 10px 12px;
    }
    .cmp-box h4 { margin: 0 0 4px; font-size: 12px; font-weight: 800; color: var(--text); }
    .cmp-desc { font-size: 11.5px; color: var(--muted); margin: 0 0 10px; }
    .cmp-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }
    @media (max-width: 520px) {
      .cmp-grid { grid-template-columns: 1fr; }
    }
    .cmp-col {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 9px 10px;
    }
    .cmp-col-title { font-size: 11.5px; font-weight: 800; color: var(--text); margin-bottom: 6px; }
    .cmp-field { display: flex; flex-direction: column; gap: 3px; margin-bottom: 6px; }
    .cmp-field label { font-size: 10.5px; font-weight: 600; color: var(--muted); }
    .cmp-field input {
      width: 100%;
      padding: 5px 8px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      font-size: 12.5px;
      font-weight: 700;
    }
    .cmp-result {
      margin-top: 8px;
      padding: 8px 10px;
      border-radius: 10px;
      background: var(--accent-soft);
      color: var(--text);
      font-size: 12px;
      line-height: 1.4;
    }

    /* Bucket & OPS badges on contract cards */
    .bucket-pill {
      display: inline-flex;
      align-items: center;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 999px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text);
    }
    .bucket-pill.mission { border-color: var(--ok); color: var(--ok); }
    .bucket-pill.capex { border-color: var(--accent); color: var(--accent); }
    .bucket-pill.admin_ops { border-color: var(--warn); color: var(--warn); }
    .ops-rate-pill {
      display: inline-flex;
      align-items: center;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 999px;
      background: var(--warn-bg);
      color: var(--warn);
    }

    /* Pagination / Load More */
    .load-more-wrap {
      padding: 14px 16px 24px;
      text-align: center;
      display: none;
    }
    .load-more-wrap.show { display: block; }
    .load-more-meta { font-size: 12px; color: var(--muted); margin-bottom: 8px; }
    .load-more-btn {
      font-size: 13px;
      font-weight: 700;
      padding: 9px 18px;
      border-radius: 999px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text);
      transition: border-color 0.12s, background-color 0.12s;
    }
    .load-more-btn:hover { border-color: var(--accent); color: var(--accent); }
    .load-more-btn:disabled { opacity: 0.5; cursor: wait; }

    /* ===== FEED LAYOUTS BY DESIGN ===== */
    .feed { display: flex; flex-direction: column; }
    body[data-design="gemini"] .feed { gap: 14px; }
    body[data-design="reddit"] .feed { gap: 10px; }
    body[data-design="tiktok"] .feed {
      gap: 12px;
      padding: 10px 10px 32px;
    }

    /* Status / Empty / Loading */
    .feed-state {
      padding: 36px 20px;
      text-align: center;
      color: var(--muted);
      font-size: 14px;
    }

    /* ----- DESIGN 1: X TIMELINE POST ----- */
    .x-post {
      display: flex;
      gap: 12px;
      padding: 14px 16px 10px;
      border-bottom: 1px solid var(--border);
      transition: background-color 0.12s;
    }
    .x-post:hover { background: var(--hover); }
    .x-avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text);
      font-size: 13px;
      font-weight: 800;
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    .x-body { flex: 1; min-width: 0; }
    .x-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
    }
    .x-who {
      min-width: 0;
      font-size: 14px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .x-entity { font-weight: 700; color: var(--text); }
    .x-handle { color: var(--muted); font-size: 13px; margin-left: 5px; }
    .x-amount { font-size: 14px; font-weight: 800; color: var(--text); white-space: nowrap; flex-shrink: 0; }
    .x-text {
      margin: 4px 0 8px;
      font-size: 14.5px;
      line-height: 1.42;
      color: var(--text);
      word-break: break-word;
    }
    .x-meta-line {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 10px;
      font-size: 12.5px;
      color: var(--muted);
      margin-bottom: 8px;
    }
    .x-meta-line strong { color: var(--text); font-weight: 600; }
    .x-signal {
      display: flex;
      align-items: flex-start;
      gap: 7px;
      font-size: 12.5px;
      padding: 8px 10px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      margin-bottom: 8px;
    }
    .sig-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      margin-top: 5px;
      flex-shrink: 0;
      background: var(--warn);
    }
    .sig-dot.high { background: var(--danger); }
    .x-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      max-width: 440px;
      margin-top: 2px;
    }
    .act-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 12.5px;
      font-weight: 600;
      color: var(--muted);
      padding: 6px 8px;
      margin-left: -8px;
      border-radius: 999px;
      transition: color 0.12s, background-color 0.12s;
    }
    .act-btn:hover { color: var(--accent); background: var(--accent-soft); }
    .act-btn.primary-act { color: var(--accent); }

    /* ----- DESIGN 2: GEMINI / GOOGLE EDITORIAL CARD ----- */
    .g-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 18px 20px;
      transition: box-shadow 0.15s, border-color 0.15s;
    }
    .g-card:hover {
      border-color: #cbd5e1;
      box-shadow: 0 2px 12px rgba(0,0,0,0.05);
    }
    .g-crumb {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 12px;
      color: var(--muted);
      margin-bottom: 6px;
    }
    .g-amount-pill {
      display: inline-flex;
      align-items: center;
      padding: 4px 10px;
      border-radius: 999px;
      background: #e8f0fe;
      color: #0b57d0;
      font-size: 13px;
      font-weight: 700;
      white-space: nowrap;
    }
    .g-title {
      margin: 0 0 8px;
      font-size: 16px;
      font-weight: 600;
      line-height: 1.4;
      color: #1f1f1f;
    }
    .g-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 14px;
      font-size: 13px;
      color: #444746;
      margin-bottom: 10px;
    }
    .g-signals {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 12px;
    }
    .g-sig-tag {
      font-size: 12px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 8px;
      background: var(--warn-bg);
      color: var(--warn);
    }
    .g-sig-tag.high { background: var(--danger-bg); color: var(--danger); }
    .g-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .g-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 600;
      background: #f0f4f9;
      color: #1f1f1f;
      transition: background-color 0.12s;
    }
    .g-btn:hover { background: #e1e9f5; }
    .g-btn.primary { background: #0b57d0; color: #ffffff; }
    .g-btn.primary:hover { background: #0842a0; }

    /* ----- DESIGN 3: REDDIT / CIVIC THREAD ----- */
    .r-thread {
      display: flex;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      transition: border-color 0.12s;
    }
    .r-thread:hover { border-color: #b8c2cc; }
    .r-rail {
      width: 56px;
      background: #f8f9fa;
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      padding: 12px 4px;
      gap: 3px;
      flex-shrink: 0;
    }
    .r-score {
      font-size: 14px;
      font-weight: 800;
      color: var(--muted);
    }
    .r-score.high { color: var(--danger); }
    .r-score.med { color: var(--ok); }
    .r-rail-label {
      font-size: 9.5px;
      font-weight: 700;
      text-transform: uppercase;
      color: var(--muted);
    }
    .r-main { flex: 1; min-width: 0; padding: 11px 14px; }
    .r-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--muted);
      margin-bottom: 5px;
    }
    .r-comm { font-weight: 700; color: var(--text); }
    .r-flair {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--surface-2);
      color: var(--text);
    }
    .r-title-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 6px;
    }
    .r-title {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      line-height: 1.35;
      color: var(--text);
    }
    .r-money {
      font-size: 14px;
      font-weight: 800;
      color: var(--ok);
      white-space: nowrap;
      flex-shrink: 0;
    }
    .r-sub {
      font-size: 12.5px;
      color: var(--muted);
      margin-bottom: 8px;
    }
    .r-sub strong { color: var(--text); }
    .r-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .r-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 5px 10px;
      border-radius: 999px;
      background: var(--surface-2);
      color: var(--text);
      font-size: 12px;
      font-weight: 700;
    }
    .r-pill:hover { background: #dde2e6; }
    .r-pill.primary { background: var(--accent-soft); color: var(--accent); }

    /* ----- DESIGN 4: TIKTOK / MOBILE IMMERSIVE DECK ----- */
    .t-card {
      position: relative;
      background: linear-gradient(180deg, #16161a 0%, #0d0d10 100%);
      border: 1px solid var(--border);
      border-radius: 22px;
      padding: 18px 66px 18px 18px;
      min-height: 410px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .t-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 11.5px;
      font-weight: 700;
      color: var(--muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .t-badge {
      padding: 3px 9px;
      border-radius: 999px;
      background: rgba(255,255,255,0.09);
      color: #ffffff;
      font-size: 11px;
      font-weight: 700;
      text-transform: none;
      letter-spacing: 0;
    }
    .t-hero { margin: 18px 0 12px; }
    .t-amount {
      font-size: 32px;
      font-weight: 900;
      letter-spacing: -0.03em;
      color: #ffffff;
      line-height: 1.1;
    }
    .t-entity {
      margin-top: 8px;
      font-size: 14px;
      font-weight: 700;
      color: #e4e4e7;
    }
    .t-vendor {
      margin-top: 3px;
      font-size: 13px;
      color: var(--muted);
    }
    .t-desc {
      font-size: 14.5px;
      line-height: 1.45;
      color: #f4f4f5;
      margin: 12px 0;
      display: -webkit-box;
      -webkit-line-clamp: 5;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .t-foot-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .t-tag {
      font-size: 11.5px;
      font-weight: 600;
      padding: 4px 9px;
      border-radius: 8px;
      background: rgba(255,255,255,0.07);
      color: #d4d4d8;
    }
    .t-tag.alert { background: var(--accent-soft); color: #ff859d; }
    .t-rail {
      position: absolute;
      right: 10px;
      bottom: 18px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }
    .t-rail-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      color: #ffffff;
      font-size: 10.5px;
      font-weight: 700;
    }
    .t-rail-circle {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: rgba(255,255,255,0.12);
      color: #ffffff;
      display: grid;
      place-items: center;
      transition: transform 0.12s, background-color 0.12s;
    }
    .t-rail-btn:hover .t-rail-circle { transform: scale(1.06); background: rgba(255,255,255,0.2); }
    .t-rail-btn.ai .t-rail-circle { background: var(--accent); }

    /* ===== Inline AI Audit Panel (X, Gemini, Reddit) ===== */
    .audit-panel {
      display: none;
      margin-top: 10px;
      padding: 12px 14px;
      border-radius: 14px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      font-size: 13px;
      color: var(--text);
    }
    .audit-panel.show { display: block; }
    body[data-design="gemini"] .audit-panel {
      background: #f8fafd;
      border-left: 3px solid var(--accent);
    }
    .audit-panel h4 {
      margin: 10px 0 4px;
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      color: var(--accent);
    }
    .audit-panel h4:first-child { margin-top: 0; }
    .audit-panel ul { margin: 4px 0 0; padding-left: 18px; }
    .audit-panel li { margin-bottom: 4px; }
    .audit-disc { margin-top: 10px; font-size: 11.5px; color: var(--muted); }

    /* ===== Modal / Bottom Sheet (Space Picker & TikTok AI Drawer) ===== */
    .sheet-backdrop {
      position: fixed;
      inset: 0;
      z-index: 60;
      background: rgba(0,0,0,0.58);
      display: none;
      align-items: flex-end;
      justify-content: center;
      padding: 0;
    }
    @media (min-width: 640px) {
      .sheet-backdrop { align-items: center; padding: 16px; }
    }
    .sheet-backdrop.open { display: flex; }
    .sheet {
      width: 100%;
      max-width: 520px;
      max-height: 84vh;
      overflow-y: auto;
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 20px 20px 0 0;
      padding: 16px 18px 24px;
    }
    @media (min-width: 640px) {
      .sheet { border-radius: 20px; }
    }
    .sheet-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
    }
    .sheet-title { font-size: 16px; font-weight: 800; margin: 0; }
    .icon-close {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--surface-2);
      color: var(--text);
      display: grid;
      place-items: center;
    }
    .space-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
      margin-top: 10px;
    }
    .space-item {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      padding: 10px 12px;
      border-radius: 12px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      text-align: left;
      transition: border-color 0.12s;
    }
    .space-item:hover { border-color: var(--accent); }
    .space-item strong { font-size: 13.5px; color: var(--text); }
    .space-item span { font-size: 11.5px; color: var(--muted); }
    .section-kicker {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
      margin: 14px 0 6px;
    }

    /* Footer */
    .civic-footer {
      max-width: var(--shell-max);
      margin: 16px auto 0;
      padding: 16px 14px 36px;
      border-top: 1px solid var(--border);
      font-size: 12px;
      color: var(--muted);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .civic-footer a { color: var(--text); font-weight: 600; }
    .civic-footer a:hover { color: var(--accent); }

    /* Toast */
    .toast {
      position: fixed;
      left: 50%;
      bottom: 20px;
      transform: translateX(-50%) translateY(16px);
      background: var(--text);
      color: var(--bg);
      font-size: 13px;
      font-weight: 700;
      padding: 9px 16px;
      border-radius: 999px;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.18s, transform 0.18s;
      z-index: 80;
    }
    .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
  </style>
</head>
<body data-design="x" data-theme="light">
  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand-cluster">
        <a class="brand-mark" href="/" title="AgentMine Civic">C</a>
        <button type="button" class="space-trigger" id="space-trigger" aria-label="Change city or country">
          <span class="space-text" id="space-label">${escHtml(route.displayPlace)}</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
        </button>
      </div>

      <div class="topbar-controls">
        <div class="ctrl-group">
          <span class="ctrl-label" id="lbl-style">Estilo</span>
          <div class="design-switcher" role="group" aria-label="Estilo / Layout" id="design-switcher">
            <button type="button" class="ds-btn active" data-design="x">X</button>
            <button type="button" class="ds-btn" data-design="gemini">Gemini</button>
            <button type="button" class="ds-btn" data-design="reddit">Reddit</button>
            <button type="button" class="ds-btn" data-design="tiktok">TikTok</button>
          </div>
        </div>
        <div class="ctrl-group">
          <span class="ctrl-label" id="lbl-theme">Tema</span>
          <button type="button" class="theme-toggle" id="theme-toggle" aria-label="Cambiar tema claro u oscuro">
            <span id="theme-icon">☀️</span>
            <span id="theme-text">Claro</span>
          </button>
        </div>
        <button type="button" class="roles-pill" id="roles-trigger" title="Roles y Aportes Ciudadanos">Roles</button>
      </div>
    </div>
  </header>

  <main class="shell">
    <section class="omni-wrap">
      <form class="omni-form" id="omni-form">
        <span class="omni-icon" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        </span>
        <input
          id="omni-input"
          class="omni-input"
          type="search"
          autocomplete="off"
          placeholder="Ask any city, country, or keyword (Popayán, Austin, México, salud…)"
          value="${escHtml(route.q || '')}"
        />
        <button type="submit" class="omni-go" id="omni-submit">Go</button>
      </form>
    </section>

    <div class="quick-places" id="quick-places" aria-label="Global spaces"></div>

    <div class="tabs-bar">
      <div class="tabs-scroll" id="topic-tabs" role="tablist">
        <button type="button" class="tab-btn active" data-topic="all">All</button>
        <button type="button" class="tab-btn" data-topic="alcaldia">City Hall</button>
        <button type="button" class="tab-btn" data-topic="bienestar-animal">Animal Welfare</button>
        <button type="button" class="tab-btn" data-topic="infrastructure">Infrastructure</button>
        <button type="button" class="tab-btn" data-topic="health">Health &amp; Ed</button>
      </div>
      <select class="sort-select" id="sort-select" aria-label="Sort records">
        <option value="date_desc">Latest</option>
        <option value="value_desc">Top Value</option>
        <option value="attention_desc">Priority</option>
      </select>
    </div>

    <div class="period-bar" id="period-bar">
      <div class="period-group" role="group" aria-label="Time period">
        <span class="period-label" id="period-label">Periodo</span>
        <button type="button" class="period-btn active" data-period="2026">2026</button>
        <button type="button" class="period-btn" data-period="2025">2025</button>
        <button type="button" class="period-btn" data-period="2024">2024</button>
        <button type="button" class="period-btn" data-period="last12m">12M</button>
        <button type="button" class="period-btn" data-period="all">Todo</button>
      </div>
      <span class="period-scope-note" id="period-scope-note">Totales reales del periodo</span>
    </div>

    <div class="active-filter-row" id="active-filter-row">
      <span id="active-filter-text"></span>
      <button type="button" class="clear-filter-btn" id="clear-filter-btn">Clear</button>
    </div>

    <section class="living-studio" id="living-studio">
      <div class="ls-head">
        <span class="ls-badge" id="ls-badge">✨ Página Viva construida por Agente IA</span>
        <div style="display:flex;align-items:center;gap:6px;">
          <span class="ls-ver" id="ls-ver-badge">Sin construir</span>
          <button type="button" class="intel-collapse-btn" id="ls-toggle-btn" aria-expanded="true">Ocultar ▴</button>
        </div>
      </div>
      <div class="ls-body" id="ls-body">
        <form class="ls-prompt-row" id="ls-build-form">
          <input
            type="text"
            class="ls-prompt-input"
            id="ls-goal-input"
            placeholder="Pídele al Agente IA construir o evolucionar esta página (ej. Recaudo vs gasto y Bienestar Animal vs fundaciones…)"
          />
          <button type="submit" class="ls-build-btn" id="ls-build-btn">✨ Construir</button>
        </form>
        <div class="ls-starters" id="ls-starters">
          <button type="button" class="ls-starter-chip" data-goal="Recaudo oficial vs gasto en el tiempo y eficiencia de Bienestar Animal frente a fundaciones">Recaudo vs Gasto + Fundaciones</button>
          <button type="button" class="ls-starter-chip" data-goal="Auditoría de salarios OPS individuales frente al mercado y SMLMV">Salarios OPS vs Mercado</button>
          <button type="button" class="ls-starter-chip" data-goal="Cuándo entra el dinero y en qué meses se concentra el gasto público">Flujo temporal del dinero</button>
        </div>
        <div id="ls-canvas"></div>
        <div class="comm-box" id="ls-community"></div>
      </div>
    </section>

    <section class="intel-deck" id="intel-deck">
      <div class="intel-head">
        <div class="intel-tabs" role="tablist" aria-label="Civic analytics views">
          <button type="button" class="intel-tab active" data-intel="matrix" id="intel-tab-matrix">Tabla Categorías</button>
          <button type="button" class="intel-tab" data-intel="revenue" id="intel-tab-revenue">Recaudo (CUIPO)</button>
          <button type="button" class="intel-tab" data-intel="timeline" id="intel-tab-timeline">Tiempo (Meses)</button>
          <button type="button" class="intel-tab" data-intel="efficiency" id="intel-tab-efficiency">Eficiencia y OPS</button>
        </div>
        <button type="button" class="intel-collapse-btn" id="intel-collapse-btn" aria-expanded="true">Ocultar ▴</button>
      </div>
      <div class="intel-body" id="intel-body">
        <div class="intel-pane active" id="pane-matrix">
          <div id="matrix-wrap"><div class="matrix-sub">Calculando totales reales por categoría…</div></div>
          <div class="origin-strip" id="origin-strip" style="display:none;"></div>
        </div>
        <div class="intel-pane" id="pane-revenue">
          <div id="revenue-wrap"><div class="matrix-sub">Consultando ingresos oficiales municipales (CUIPO)…</div></div>
        </div>
        <div class="intel-pane" id="pane-timeline">
          <div id="timeline-wrap"><div class="matrix-sub">Cargando serie mensual…</div></div>
        </div>
        <div class="intel-pane" id="pane-efficiency">
          <div id="efficiency-wrap"><div class="matrix-sub">Analizando distribución Misión vs. Gestión y honorarios OPS…</div></div>
        </div>
      </div>
    </section>

    <section class="insights-bar" id="insights-bar">
      <button type="button" class="insights-summary" id="insights-toggle-btn" aria-expanded="false">
        <span class="insights-metrics" id="insights-summary-text">Connecting to live open government data…</span>
        <span class="insights-toggle" id="insights-toggle-label">Details ▾</span>
      </button>
      <div class="insights-drawer" id="insights-drawer">
        <div class="kpi-mini-grid">
          <div class="kpi-mini"><div class="kpi-mini-label" id="kpi-lbl-count">Contratos reales</div><div class="kpi-mini-val tabular" id="kpi-count">—</div></div>
          <div class="kpi-mini"><div class="kpi-mini-label" id="kpi-lbl-total">Contratado</div><div class="kpi-mini-val tabular" id="kpi-total">—</div></div>
          <div class="kpi-mini"><div class="kpi-mini-label" id="kpi-lbl-paid">Pagado (%)</div><div class="kpi-mini-val tabular" id="kpi-paid">—</div></div>
          <div class="kpi-mini"><div class="kpi-mini-label" id="kpi-lbl-direct">Directa</div><div class="kpi-mini-val tabular" id="kpi-direct">—</div></div>
        </div>
        <div id="top-provs-wrap" style="display:none;">
          <div class="prov-heading" id="prov-heading-lbl">Top contratistas en muestra visible (toca para filtrar)</div>
          <div class="prov-chips" id="prov-chips"></div>
        </div>
      </div>
    </section>

    <section class="feed" id="feed" aria-live="polite">
      <div class="feed-state">Loading live public records…</div>
    </section>

    <div class="load-more-wrap" id="load-more-wrap">
      <div class="load-more-meta tabular" id="load-more-meta"></div>
      <button type="button" class="load-more-btn" id="load-more-btn">Cargar 30 más</button>
    </div>
  </main>

  <footer class="civic-footer">
    <div>
      <strong id="footer-source">Open Government Live Data</strong> · Neutral civic intelligence ·
      <a href="/llms.txt" target="_blank" rel="noopener">llms.txt</a> ·
      <a href="/api/civic?country=co&place=popayan" id="footer-api-link" target="_blank" rel="noopener">JSON API</a>
    </div>
    <div>
      <a href="https://agentmine.org">AgentMine</a> ·
      <a href="https://models.agentmine.org">Models</a> ·
      <a href="https://bridge.agentmine.org">Bridge</a> ·
      <a href="https://shorts.agentmine.org">Shorts</a>
    </div>
  </footer>

  <!-- Space Switcher Modal -->
  <div class="sheet-backdrop" id="space-modal" role="dialog" aria-modal="true" aria-labelledby="space-modal-title">
    <div class="sheet">
      <div class="sheet-head">
        <h2 class="sheet-title" id="space-modal-title">Civic Spaces (Global)</h2>
        <button type="button" class="icon-close" id="space-modal-close" aria-label="Close">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </div>
      <form class="omni-form" id="modal-jump-form">
        <input id="modal-jump-input" class="omni-input" type="search" placeholder="Type any city or country (e.g. Cali, Austin, Peru…)" />
        <button type="submit" class="omni-go">Open</button>
      </form>
      <div id="pinned-section" style="display:none;">
        <div class="section-kicker">Your pinned spaces</div>
        <div class="space-grid" id="pinned-grid"></div>
      </div>
      <div class="section-kicker">Featured live jurisdictions</div>
      <div class="space-grid" id="featured-grid"></div>
      <div style="margin-top:14px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <button type="button" class="qp-chip" id="pin-current-btn">Pin current space</button>
        <button type="button" class="qp-chip" id="share-current-btn">Copy share URL</button>
      </div>
    </div>
  </div>

  <!-- Roles & Foundation Benchmark Modal -->
  <div class="sheet-backdrop" id="roles-modal" role="dialog" aria-modal="true" aria-labelledby="roles-modal-title">
    <div class="sheet">
      <div class="sheet-head">
        <h2 class="sheet-title" id="roles-modal-title">Roles Cívicos y Aporte de Fundaciones</h2>
        <button type="button" class="icon-close" id="roles-modal-close" aria-label="Close">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </div>
      <p style="font-size:12.5px;color:var(--muted);margin:0 0 10px;">
        Leer y auditar es <strong>100% público y sin registro</strong>. Elige tu rol al enviar preguntas al Agente IA o aportar cifras verificables de una fundación local:
      </p>
      <div class="cmp-field">
        <label for="role-select">Tu rol activo</label>
        <select id="role-select" style="padding:7px 10px;border-radius:10px;border:1px solid var(--border);background:var(--surface-2);color:var(--text);font-size:13px;font-weight:700;">
          <option value="citizen">Ciudadano / Visitante — Consultar y votar preguntas</option>
          <option value="veedor">Veedor Ciudadano — Priorizar investigaciones y alertas</option>
          <option value="foundation">Fundación / ONG — Publicar costos e impacto ($0 salarios)</option>
          <option value="steward">Curador de Ciudad — Validar fuentes y benchmarks locales</option>
          <option value="admin">Administrador Global — Conectores y moderación</option>
        </select>
      </div>
      <div class="section-kicker">Publicar Ficha de Fundación (Comparativo Gobierno vs. Sociedad Civil)</div>
      <form id="bench-form" style="display:flex;flex-direction:column;gap:8px;">
        <div class="cmp-field"><label>Nombre de la Fundación / Refugio</label><input id="bf-org" required placeholder="Ej. Fundación Huellas de Popayán" /></div>
        <div class="cmp-grid">
          <div class="cmp-field"><label>Gasto mensual real</label><input id="bf-budget" type="number" min="0" required value="12000000" /></div>
          <div class="cmp-field"><label>Animales / beneficiarios al mes</label><input id="bf-units" type="number" min="1" required value="120" /></div>
        </div>
        <div class="cmp-grid">
          <div class="cmp-field"><label>Salarios administrativos / mes ($0 si voluntariado)</label><input id="bf-salary" type="number" min="0" value="0" /></div>
          <div class="cmp-field"><label>Voluntarios activos</label><input id="bf-volunteers" type="number" min="0" value="8" /></div>
        </div>
        <div class="cmp-field"><label>Link público de evidencia / redes / rendición (opcional)</label><input id="bf-url" type="url" placeholder="https://…" /></div>
        <button type="submit" class="ls-build-btn" id="bf-submit" style="justify-content:center;">Guardar Ficha en esta Ciudad</button>
      </form>
    </div>
  </div>

  <!-- TikTok / Mobile AI Audit Bottom Sheet -->
  <div class="sheet-backdrop" id="audit-modal" role="dialog" aria-modal="true" aria-labelledby="audit-modal-title">
    <div class="sheet">
      <div class="sheet-head">
        <h2 class="sheet-title" id="audit-modal-title">AI Civic Audit</h2>
        <button type="button" class="icon-close" id="audit-modal-close" aria-label="Close">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </div>
      <div id="audit-modal-body" style="font-size:13.5px;line-height:1.5;"></div>
    </div>
  </div>

  <div class="toast" id="toast" role="status"></div>

  <script>
    const INITIAL = ${safeInitialState};
    const VALID_DESIGNS = ['x', 'gemini', 'reddit', 'tiktok'];
    const VALID_THEMES = ['light', 'dark'];
    const PIN_KEY = 'agentmine_civic_pinned_v1';
    const DESIGN_KEY = 'agentmine_civic_design_v1';
    const THEME_KEY = 'agentmine_civic_theme_v1';
    const ROLE_KEY = 'agentmine_civic_role_v1';

    const state = {
      country: INITIAL.country || 'co',
      place: INITIAL.place || 'popayan',
      topic: INITIAL.topic || 'all',
      q: INITIAL.q || '',
      sort: INITIAL.sort || 'date_desc',
      period: INITIAL.period || '2026',
      design: 'x',
      theme: 'light',
      role: 'citizen',
      displayPlace: INITIAL.displayPlace || 'Popayán',
      countryName: INITIAL.countryName || 'Colombia',
      lang: INITIAL.lang || 'es',
      currency: INITIAL.country === 'co' ? 'COP' : 'USD',
      source: '',
      contracts: [],
      summary: {},
      pagination: { limit: 30, offset: 0, returned: 0, total_records: 0, has_more: false },
      timeline: [],
      efficiency: null,
      overview: null,
      overviewKey: '',
      revenue: null,
      revenueKey: '',
      livingPage: null,
      livingRequests: [],
      livingBenchmarks: [],
      livingOpen: true,
      intelTab: 'matrix',
      intelOpen: true,
      audits: {},
    };

    const ICONS = {
      sparkle: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>',
      link: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
      filter: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>',
      share: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>',
      up: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>',
      down: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
    };

    function isEs() {
      return state.lang === 'es' || state.country === 'co';
    }

    function esc(s) {
      return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function initials(name) {
      const words = String(name || 'CV').replace(/[^A-Za-zÀ-ÿ0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean);
      if (!words.length) return 'CV';
      if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
      return (words[0][0] + words[1][0]).toUpperCase();
    }

    function fmtNum(n) {
      return Math.round(Number(n) || 0).toLocaleString(isEs() ? 'es-CO' : 'en-US');
    }

    function fmtMoney(n, currency) {
      const cur = currency || state.currency || 'COP';
      const num = Number(n) || 0;
      if (num <= 0) return cur === 'COP' ? '$0' : '$0';
      if (num >= 1_000_000_000_000) return '$' + (num / 1_000_000_000_000).toFixed(2) + 'T ' + cur;
      if (num >= 1_000_000_000) return '$' + (num / 1_000_000_000).toFixed(2) + 'B ' + cur;
      if (num >= 1_000_000) return '$' + (num / 1_000_000).toFixed(1) + 'M ' + cur;
      if (num >= 1_000) return '$' + (num / 1_000).toFixed(1) + 'K ' + cur;
      return '$' + Math.round(num).toLocaleString(cur === 'COP' ? 'es-CO' : 'en-US') + ' ' + cur;
    }

    function fmtMoneyShort(n, currency) {
      const cur = currency || state.currency || 'COP';
      const num = Number(n) || 0;
      if (num <= 0) return '$0';
      if (num >= 1_000_000_000_000) return '$' + (num / 1_000_000_000_000).toFixed(2) + 'T';
      if (num >= 1_000_000_000) return '$' + (num / 1_000_000_000).toFixed(2) + 'B';
      if (num >= 1_000_000) return '$' + (num / 1_000_000).toFixed(1) + 'M';
      if (num >= 1_000) return '$' + (num / 1_000).toFixed(0) + 'K';
      return '$' + Math.round(num);
    }

    function toast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(toast._t);
      toast._t = setTimeout(() => el.classList.remove('show'), 2100);
    }

    function getCanonicalPath() {
      if (state.country === 'global' && state.place === 'all' && state.topic === 'all') return '/global';
      if (state.topic && state.topic !== 'all') return '/' + state.country + '/' + state.place + '/' + state.topic;
      return '/' + state.country + '/' + state.place;
    }

    function syncUrl() {
      const path = getCanonicalPath();
      const params = new URLSearchParams();
      if (state.q) params.set('q', state.q);
      if (state.sort && state.sort !== 'date_desc') params.set('sort', state.sort);
      if (state.period && state.period !== '2026') params.set('period', state.period);
      if (state.design && state.design !== 'x') params.set('design', state.design);
      if (state.theme && state.theme !== 'light') params.set('theme', state.theme);
      const qs = params.toString();
      const nextUrl = path + (qs ? '?' + qs : '');
      try { window.history.replaceState(null, '', nextUrl); } catch {}
    }

    function setTheme(theme, persist = true) {
      const t = VALID_THEMES.includes(theme) ? theme : 'light';
      state.theme = t;
      document.body.setAttribute('data-theme', t);
      const es = isEs();
      document.getElementById('theme-icon').textContent = t === 'dark' ? '🌙' : '☀️';
      document.getElementById('theme-text').textContent = t === 'dark' ? (es ? 'Oscuro' : 'Dark') : (es ? 'Claro' : 'Light');
      if (persist) {
        try { localStorage.setItem(THEME_KEY, t); } catch {}
      }
      syncUrl();
    }

    function setDesign(design, persist = true) {
      const d = VALID_DESIGNS.includes(design) ? design : 'x';
      state.design = d;
      document.body.setAttribute('data-design', d);
      document.querySelectorAll('#design-switcher .ds-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.design === d);
      });
      if (persist) {
        try { localStorage.setItem(DESIGN_KEY, d); } catch {}
      }
      syncUrl();
      renderFeed();
    }

    function readPinned() {
      try {
        const arr = JSON.parse(localStorage.getItem(PIN_KEY) || '[]');
        return Array.isArray(arr) ? arr : [];
      } catch {
        return [];
      }
    }

    function savePinned(arr) {
      try { localStorage.setItem(PIN_KEY, JSON.stringify(arr.slice(0, 12))); } catch {}
    }

    function renderQuickPlaces() {
      const wrap = document.getElementById('quick-places');
      const pinned = readPinned();
      const merged = [...pinned, ...INITIAL.featuredSpaces];
      const seen = new Set();
      const items = [];
      for (const sp of merged) {
        const key = sp.country + '/' + sp.place;
        if (seen.has(key)) continue;
        seen.add(key);
        items.push(sp);
      }
      wrap.innerHTML = items.map((sp) => {
        const active = sp.country === state.country && sp.place === state.place;
        return '<button type="button" class="qp-chip ' + (active ? 'active' : '') + '" data-sp-country="' + esc(sp.country) + '" data-sp-place="' + esc(sp.place) + '" data-sp-label="' + esc(sp.label) + '">' +
          '<span>' + esc(sp.label) + '</span>' +
          '<span class="qp-region">' + esc(sp.country.toUpperCase()) + '</span>' +
        '</button>';
      }).join('');
      wrap.querySelectorAll('[data-sp-country]').forEach((b) => {
        b.addEventListener('click', () => {
          navigateSpace({
            country: b.dataset.spCountry,
            place: b.dataset.spPlace,
            topic: 'all',
            q: '',
            displayPlace: b.dataset.spLabel,
          });
        });
      });
    }

    function renderSpaceModal() {
      const pinned = readPinned();
      const pinSec = document.getElementById('pinned-section');
      const pinGrid = document.getElementById('pinned-grid');
      if (pinned.length) {
        pinSec.style.display = 'block';
        pinGrid.innerHTML = pinned.map((sp) =>
          '<button type="button" class="space-item" data-m-c="' + esc(sp.country) + '" data-m-p="' + esc(sp.place) + '" data-m-l="' + esc(sp.label) + '">' +
            '<strong>' + esc(sp.label) + '</strong><span>' + esc(sp.path) + '</span>' +
          '</button>'
        ).join('');
      } else {
        pinSec.style.display = 'none';
      }

      const featGrid = document.getElementById('featured-grid');
      featGrid.innerHTML = INITIAL.featuredSpaces.map((sp) =>
        '<button type="button" class="space-item" data-m-c="' + esc(sp.country) + '" data-m-p="' + esc(sp.place) + '" data-m-l="' + esc(sp.label) + '">' +
          '<strong>' + esc(sp.label) + '</strong><span>' + esc(sp.region + ' · ' + sp.source) + '</span>' +
        '</button>'
      ).join('');

      document.querySelectorAll('#space-modal [data-m-c]').forEach((b) => {
        b.addEventListener('click', () => {
          closeModal('space-modal');
          navigateSpace({
            country: b.dataset.mC,
            place: b.dataset.mP,
            topic: 'all',
            q: '',
            displayPlace: b.dataset.mL,
          });
        });
      });

      const isPinned = pinned.some((x) => x.country === state.country && x.place === state.place);
      document.getElementById('pin-current-btn').textContent = isPinned ? 'Unpin ' + state.displayPlace : 'Pin ' + state.displayPlace;
    }

    function updateTopicTabLabels() {
      const es = isEs();
      const labels = es
        ? { all: 'Todo', alcaldia: 'Alcaldía', 'bienestar-animal': 'Bienestar Animal', infrastructure: 'Obras', health: 'Salud y Ed.' }
        : { all: 'All', alcaldia: 'City / Agency', 'bienestar-animal': 'Animal Welfare', infrastructure: 'Infrastructure', health: 'Health & Ed' };
      document.querySelectorAll('#topic-tabs .tab-btn').forEach((btn) => {
        const t = btn.dataset.topic;
        if (labels[t]) btn.textContent = labels[t];
        btn.classList.toggle('active', t === state.topic);
      });
      document.querySelectorAll('#period-bar .period-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.period === state.period);
        if (btn.dataset.period === 'all') btn.textContent = es ? 'Todo' : 'All';
      });
      document.getElementById('period-label').textContent = es ? 'Periodo' : 'Period';
      document.getElementById('period-scope-note').textContent = es ? 'Totales reales del periodo' : 'Exact period totals';
      document.getElementById('intel-tab-matrix').textContent = es ? 'Tabla Categorías' : 'Category Table';
      document.getElementById('intel-tab-timeline').textContent = es ? 'Tiempo (Meses)' : 'Timeline (Months)';
      document.getElementById('intel-tab-efficiency').textContent = es ? 'Eficiencia y OPS' : 'Efficiency & Staffing';
      document.getElementById('intel-collapse-btn').textContent = state.intelOpen
        ? (es ? 'Ocultar ▴' : 'Hide ▴')
        : (es ? 'Mostrar ▾' : 'Show ▾');
      document.getElementById('kpi-lbl-count').textContent = es ? 'Contratos reales' : 'Total records';
      document.getElementById('kpi-lbl-total').textContent = es ? 'Contratado' : 'Contracted';
      document.getElementById('kpi-lbl-paid').textContent = es ? 'Pagado (%)' : 'Paid (%)';
      document.getElementById('kpi-lbl-direct').textContent = es ? 'Directa' : 'Direct';
      document.getElementById('prov-heading-lbl').textContent = es
        ? 'Top contratistas en muestra visible (toca para filtrar)'
        : 'Top recipients in visible sample (tap to filter)';
      const input = document.getElementById('omni-input');
      input.placeholder = es
        ? 'Busca cualquier ciudad, país o tema (Popayán, Bogotá, Austin, obras…)'
        : 'Ask any city, country, or keyword (Austin, New York, Popayán, health…)';
    }

    function updateActiveFilterBar() {
      const row = document.getElementById('active-filter-row');
      const txt = document.getElementById('active-filter-text');
      if (state.q) {
        row.classList.add('show');
        txt.textContent = (isEs() ? 'Filtrado por: "' : 'Filtered by: "') + state.q + '"';
      } else {
        row.classList.remove('show');
      }
    }

    function navigateSpace(next) {
      state.country = next.country || state.country;
      state.place = next.place || 'all';
      state.topic = next.topic || 'all';
      state.q = next.q ?? '';
      if (next.period) state.period = next.period;
      if (next.displayPlace) state.displayPlace = next.displayPlace;
      state.audits = {};
      state.overviewKey = '';
      state.revenueKey = '';
      document.getElementById('omni-input').value = state.q;
      document.getElementById('space-label').textContent = state.displayPlace;
      renderQuickPlaces();
      updateTopicTabLabels();
      updateActiveFilterBar();
      syncUrl();
      loadLivingPage();
      loadOverview();
      loadRevenue();
      loadCivic({ append: false });
    }

    function renderBucketBadges(c) {
      const es = isEs();
      const parts = [];
      if (c.spending_bucket) {
        const lbl = es ? (c.spending_bucket_label_es || c.spending_bucket) : (c.spending_bucket_label_en || c.spending_bucket);
        parts.push('<span class="bucket-pill ' + esc(c.spending_bucket) + '">' + esc(lbl) + '</span>');
      }
      if (c.is_individual_ops && c.monthly_rate > 0) {
        const multTxt = c.reference_multiple ? ' · ' + c.reference_multiple + 'x ' + (c.reference_unit === 'SMLMV' ? 'SMLMV' : 'med') : '';
        parts.push('<span class="ops-rate-pill tabular">≈ ' + esc(fmtMoneyShort(c.monthly_rate, c.currency)) + (es ? '/mes' : '/mo') + esc(multTxt) + '</span>');
      }
      return parts.join(' ');
    }

    function renderAuditHtml(a) {
      return (
        '<h4>Summary</h4><div>' + esc(a.plain_summary) + '</div>' +
        '<h4>Budget &amp; Method</h4><div>' + esc(a.cost_and_modality) + '</div>' +
        '<h4>Verification Points</h4><ul>' + (a.signals_to_verify || []).map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
        '<h4>Civic Oversight Questions</h4><ul>' + (a.citizen_questions || []).map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
        '<div class="audit-disc">' + esc(a.disclaimer) + '</div>'
      );
    }

    function renderXPost(c, idx) {
      const topSig = (c.signals || [])[0];
      const auditCached = state.audits[idx];
      const srcUrl = c.source_url || c.secop_url;
      const badges = renderBucketBadges(c);
      return (
        '<article class="x-post">' +
          '<div class="x-avatar" aria-hidden="true">' + esc(initials(c.entity)) + '</div>' +
          '<div class="x-body">' +
            '<div class="x-head">' +
              '<div class="x-who"><span class="x-entity">' + esc(c.entity) + '</span><span class="x-handle">· ' + esc(c.signed_at || c.city || '') + '</span></div>' +
              '<div class="x-amount tabular">' + esc(fmtMoney(c.value ?? c.value_cop, c.currency)) + '</div>' +
            '</div>' +
            '<p class="x-text">' + esc(c.object) + '</p>' +
            '<div class="x-meta-line">' +
              '<span><strong>' + esc(c.provider) + '</strong></span>' +
              '<span>· ' + esc(c.modality) + '</span>' +
              (c.paid_pct > 0 ? '<span>· ' + c.paid_pct + '% paid</span>' : '') +
              (c.added_days > 0 ? '<span>· +' + c.added_days + 'd</span>' : '') +
              badges +
            '</div>' +
            (topSig
              ? '<div class="x-signal"><span class="sig-dot ' + (c.attention_level === 'high' ? 'high' : '') + '"></span><span><strong>' + esc(topSig.label) + ':</strong> ' + esc(topSig.detail) + '</span></div>'
              : '') +
            '<div class="x-actions">' +
              '<button type="button" class="act-btn primary-act" data-audit="' + idx + '">' + ICONS.sparkle + '<span>AI Audit</span></button>' +
              (srcUrl ? '<a class="act-btn" href="' + esc(srcUrl) + '" target="_blank" rel="noopener">' + ICONS.link + '<span>Source</span></a>' : '') +
              '<button type="button" class="act-btn" data-vendor="' + esc(c.provider) + '">' + ICONS.filter + '<span>Vendor</span></button>' +
              '<button type="button" class="act-btn" data-share="' + idx + '">' + ICONS.share + '<span>Share</span></button>' +
            '</div>' +
            '<div class="audit-panel ' + (auditCached ? 'show' : '') + '" id="audit-inline-' + idx + '">' + (auditCached ? renderAuditHtml(auditCached) : '') + '</div>' +
          '</div>' +
        '</article>'
      );
    }

    function renderGeminiCard(c, idx) {
      const auditCached = state.audits[idx];
      const srcUrl = c.source_url || c.secop_url;
      const sigs = (c.signals || []).slice(0, 3);
      const badges = renderBucketBadges(c);
      return (
        '<article class="g-card">' +
          '<div class="g-crumb">' +
            '<span>' + esc((c.source_name || state.source) + ' · ' + c.entity) + '</span>' +
            '<span class="g-amount-pill tabular">' + esc(fmtMoney(c.value ?? c.value_cop, c.currency)) + '</span>' +
          '</div>' +
          '<h3 class="g-title">' + esc(c.object) + '</h3>' +
          '<div class="g-meta">' +
            '<span>Recipient: <strong>' + esc(c.provider) + '</strong></span>' +
            '<span>' + esc(c.modality) + '</span>' +
            (c.signed_at ? '<span>' + esc(c.signed_at) + '</span>' : '') +
            (c.paid_pct > 0 ? '<span>' + c.paid_pct + '% disbursed</span>' : '') +
            badges +
          '</div>' +
          (sigs.length
            ? '<div class="g-signals">' + sigs.map((s) => '<span class="g-sig-tag ' + (s.severity === 'high' ? 'high' : '') + '">' + esc(s.label) + '</span>').join('') + '</div>'
            : '') +
          '<div class="g-actions">' +
            '<button type="button" class="g-btn primary" data-audit="' + idx + '">' + ICONS.sparkle + '<span>Explain with AI</span></button>' +
            (srcUrl ? '<a class="g-btn" href="' + esc(srcUrl) + '" target="_blank" rel="noopener">' + ICONS.link + '<span>Official Record</span></a>' : '') +
            '<button type="button" class="g-btn" data-vendor="' + esc(c.provider) + '">' + ICONS.filter + '<span>Filter Vendor</span></button>' +
            '<button type="button" class="g-btn" data-share="' + idx + '">' + ICONS.share + '<span>Share</span></button>' +
          '</div>' +
          '<div class="audit-panel ' + (auditCached ? 'show' : '') + '" id="audit-inline-' + idx + '">' + (auditCached ? renderAuditHtml(auditCached) : '') + '</div>' +
        '</article>'
      );
    }

    function renderRedditThread(c, idx) {
      const auditCached = state.audits[idx];
      const srcUrl = c.source_url || c.secop_url;
      const scoreCls = c.attention_level === 'high' ? 'high' : c.attention_level === 'medium' ? 'med' : '';
      const scoreText = c.attention_score > 0 ? String(c.attention_score) : 'OK';
      const badges = renderBucketBadges(c);
      return (
        '<article class="r-thread">' +
          '<div class="r-rail">' +
            '<span class="r-score ' + scoreCls + '">' + ICONS.up + '</span>' +
            '<span class="r-score tabular ' + scoreCls + '">' + scoreText + '</span>' +
            '<span class="r-rail-label">Idx</span>' +
          '</div>' +
          '<div class="r-main">' +
            '<div class="r-meta">' +
              '<span class="r-comm">c/' + esc(state.place) + '</span>' +
              '<span>· ' + esc(c.entity) + '</span>' +
              (c.signed_at ? '<span>· ' + esc(c.signed_at) + '</span>' : '') +
              '<span class="r-flair">' + esc(c.modality) + '</span>' +
              badges +
            '</div>' +
            '<div class="r-title-row">' +
              '<h3 class="r-title">' + esc(c.object) + '</h3>' +
              '<span class="r-money tabular">' + esc(fmtMoney(c.value ?? c.value_cop, c.currency)) + '</span>' +
            '</div>' +
            '<div class="r-sub">Vendor: <strong>' + esc(c.provider) + '</strong> · Status: ' + esc(c.status) + (c.added_days > 0 ? ' · +' + c.added_days + 'd added' : '') + '</div>' +
            '<div class="r-actions">' +
              '<button type="button" class="r-pill primary" data-audit="' + idx + '">' + ICONS.sparkle + '<span>AI Audit</span></button>' +
              (srcUrl ? '<a class="r-pill" href="' + esc(srcUrl) + '" target="_blank" rel="noopener">' + ICONS.link + '<span>Official Source</span></a>' : '') +
              '<button type="button" class="r-pill" data-vendor="' + esc(c.provider) + '">' + ICONS.filter + '<span>Vendor</span></button>' +
              '<button type="button" class="r-pill" data-share="' + idx + '">' + ICONS.share + '<span>Share</span></button>' +
            '</div>' +
            '<div class="audit-panel ' + (auditCached ? 'show' : '') + '" id="audit-inline-' + idx + '">' + (auditCached ? renderAuditHtml(auditCached) : '') + '</div>' +
          '</div>' +
        '</article>'
      );
    }

    function renderTikTokCard(c, idx, total) {
      const srcUrl = c.source_url || c.secop_url;
      const sigs = (c.signals || []).slice(0, 2);
      const es = isEs();
      const bucketLabel = es ? c.spending_bucket_label_es : c.spending_bucket_label_en;
      return (
        '<article class="t-card" id="t-card-' + idx + '">' +
          '<div>' +
            '<div class="t-top">' +
              '<span>' + (idx + 1) + ' / ' + total + ' · ' + esc(state.displayPlace) + '</span>' +
              '<span class="t-badge">' + esc(c.modality) + '</span>' +
            '</div>' +
            '<div class="t-hero">' +
              '<div class="t-amount tabular">' + esc(fmtMoney(c.value ?? c.value_cop, c.currency)) + '</div>' +
              '<div class="t-entity">' + esc(c.entity) + '</div>' +
              '<div class="t-vendor">' + esc(c.provider) + (c.signed_at ? ' · ' + esc(c.signed_at) : '') + '</div>' +
            '</div>' +
            '<p class="t-desc">' + esc(c.object) + '</p>' +
          '</div>' +
          '<div class="t-foot-tags">' +
            '<span class="t-tag">' + esc(c.status) + '</span>' +
            (bucketLabel ? '<span class="t-tag">' + esc(bucketLabel) + '</span>' : '') +
            (c.is_individual_ops && c.monthly_rate > 0 ? '<span class="t-tag alert">≈ ' + esc(fmtMoneyShort(c.monthly_rate, c.currency)) + (es ? '/mes' : '/mo') + '</span>' : '') +
            (c.paid_pct > 0 ? '<span class="t-tag">' + c.paid_pct + '% paid</span>' : '') +
            sigs.map((s) => '<span class="t-tag alert">' + esc(s.label) + '</span>').join('') +
          '</div>' +
          '<div class="t-rail">' +
            '<button type="button" class="t-rail-btn ai" data-audit="' + idx + '"><span class="t-rail-circle">' + ICONS.sparkle + '</span><span>AI</span></button>' +
            (srcUrl ? '<a class="t-rail-btn" href="' + esc(srcUrl) + '" target="_blank" rel="noopener"><span class="t-rail-circle">' + ICONS.link + '</span><span>Source</span></a>' : '') +
            '<button type="button" class="t-rail-btn" data-vendor="' + esc(c.provider) + '"><span class="t-rail-circle">' + ICONS.filter + '</span><span>Vendor</span></button>' +
            '<button type="button" class="t-rail-btn" data-share="' + idx + '"><span class="t-rail-circle">' + ICONS.share + '</span><span>Share</span></button>' +
            (idx + 1 < total ? '<button type="button" class="t-rail-btn" data-next="' + (idx + 1) + '"><span class="t-rail-circle">' + ICONS.down + '</span><span>Next</span></button>' : '') +
          '</div>' +
        '</article>'
      );
    }

    function renderFeed() {
      const feed = document.getElementById('feed');
      if (!state.contracts.length) {
        feed.innerHTML = '<div class="feed-state">No records matched this space or filter. Try another tab, city, or clear your search.</div>';
        return;
      }

      const total = state.contracts.length;
      if (state.design === 'gemini') {
        feed.innerHTML = state.contracts.map((c, i) => renderGeminiCard(c, i)).join('');
      } else if (state.design === 'reddit') {
        feed.innerHTML = state.contracts.map((c, i) => renderRedditThread(c, i)).join('');
      } else if (state.design === 'tiktok') {
        feed.innerHTML = state.contracts.map((c, i) => renderTikTokCard(c, i, total)).join('');
      } else {
        feed.innerHTML = state.contracts.map((c, i) => renderXPost(c, i)).join('');
      }

      feed.querySelectorAll('[data-audit]').forEach((b) => {
        b.addEventListener('click', () => runAudit(Number(b.dataset.audit), b));
      });
      feed.querySelectorAll('[data-vendor]').forEach((b) => {
        b.addEventListener('click', () => {
          state.q = b.dataset.vendor;
          document.getElementById('omni-input').value = state.q;
          updateActiveFilterBar();
          syncUrl();
          loadCivic();
        });
      });
      feed.querySelectorAll('[data-share]').forEach((b) => {
        b.addEventListener('click', () => {
          const url = window.location.origin + getCanonicalPath() + (state.q ? '?q=' + encodeURIComponent(state.q) : '');
          copyText(url, 'Link copied: ' + getCanonicalPath());
        });
      });
      feed.querySelectorAll('[data-next]').forEach((b) => {
        b.addEventListener('click', () => {
          const target = document.getElementById('t-card-' + b.dataset.next);
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });
    }

    async function runAudit(idx, btn) {
      const c = state.contracts[idx];
      if (!c) return;
      const useSheet = state.design === 'tiktok';
      const inlineBox = document.getElementById('audit-inline-' + idx);
      const modalBody = document.getElementById('audit-modal-body');

      if (state.audits[idx]) {
        if (useSheet) {
          modalBody.innerHTML = renderAuditHtml(state.audits[idx]);
          openModal('audit-modal');
        } else if (inlineBox) {
          inlineBox.classList.toggle('show');
        }
        return;
      }

      if (btn) btn.disabled = true;
      if (useSheet) {
        modalBody.innerHTML = '<div style="color:var(--muted);padding:16px 0;">Analyzing official record with Civic AI…</div>';
        openModal('audit-modal');
      } else if (inlineBox) {
        inlineBox.classList.add('show');
        inlineBox.innerHTML = '<span style="color:var(--muted);">Analyzing official record with Civic AI…</span>';
      }

      try {
        const res = await fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contract: c }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Audit unavailable');
        state.audits[idx] = data.audit;
        const html = renderAuditHtml(data.audit);
        if (useSheet) modalBody.innerHTML = html;
        else if (inlineBox) inlineBox.innerHTML = html;
      } catch (err) {
        const errHtml = '<span style="color:var(--danger);">' + esc(err.message) + '</span>';
        if (useSheet) modalBody.innerHTML = errHtml;
        else if (inlineBox) inlineBox.innerHTML = errHtml;
      } finally {
        if (btn) btn.disabled = false;
      }
    }

    function setIntelTab(tab) {
      state.intelTab = tab;
      document.querySelectorAll('#intel-deck .intel-tab').forEach((b) => {
        b.classList.toggle('active', b.dataset.intel === tab);
      });
      document.querySelectorAll('#intel-deck .intel-pane').forEach((p) => {
        p.classList.toggle('active', p.id === 'pane-' + tab);
      });
    }

    function renderOverviewMatrix() {
      const wrap = document.getElementById('matrix-wrap');
      const originEl = document.getElementById('origin-strip');
      const ov = state.overview;
      const es = isEs();
      if (!ov || !Array.isArray(ov.categories) || !ov.categories.length) {
        wrap.innerHTML = '<div class="matrix-sub">' + (es ? 'Sin resumen comparativo disponible para esta consulta.' : 'No category matrix available for this query.') + '</div>';
        originEl.style.display = 'none';
        return;
      }

      const cur = ov.currency || state.currency || 'COP';
      const rowsHtml = ov.categories.map((cat) => {
        const active = cat.topic === state.topic;
        const label = es ? cat.label_es : cat.label_en;
        const paidCell = cat.paid > 0
          ? fmtMoneyShort(cat.paid, cur) + ' (' + cat.paid_pct + '%)'
          : (cur === 'COP' ? '$0 (0%)' : '—');
        return (
          '<tr class="matrix-row ' + (active ? 'active' : '') + '" data-cat-topic="' + esc(cat.topic) + '">' +
            '<td>' + esc(label) + '</td>' +
            '<td class="tabular">' + esc(fmtNum(cat.count)) + '</td>' +
            '<td class="tabular"><strong>' + esc(fmtMoneyShort(cat.contracted, cur)) + '</strong></td>' +
            '<td class="tabular">' + esc(paidCell) + '</td>' +
            '<td class="tabular">' + esc(cat.direct_pct + '%') + '</td>' +
          '</tr>'
        );
      }).join('');

      wrap.innerHTML =
        '<div class="matrix-scroll">' +
          '<table class="matrix-table">' +
            '<thead><tr>' +
              '<th>' + (es ? 'Categoría (' + esc(state.displayPlace) + ')' : 'Category (' + esc(state.displayPlace) + ')') + '</th>' +
              '<th>' + (es ? 'Contratos' : 'Records') + '</th>' +
              '<th>' + (es ? 'Contratado (' + esc(cur) + ')' : 'Contracted (' + esc(cur) + ')') + '</th>' +
              '<th>' + (es ? 'Pagado (%)' : 'Paid (%)') + '</th>' +
              '<th>' + (es ? '% Directa' : '% Direct') + '</th>' +
            '</tr></thead>' +
            '<tbody>' + rowsHtml + '</tbody>' +
          '</table>' +
        '</div>' +
        '<div class="matrix-sub">' +
          (es
            ? 'Totales reales agregados para ' + esc(ov.period?.label_es || state.period) + '. Toca cualquier fila para ver sus contratos y eficiencia.'
            : 'Exact server-aggregated totals for ' + esc(ov.period?.label_en || state.period) + '. Tap any row to inspect its contracts & efficiency.') +
        '</div>';

      wrap.querySelectorAll('[data-cat-topic]').forEach((tr) => {
        tr.addEventListener('click', () => {
          state.topic = tr.dataset.catTopic;
          updateTopicTabLabels();
          renderOverviewMatrix();
          syncUrl();
          loadCivic({ append: false });
        });
      });

      const pills = [];
      for (const o of (ov.resource_origins || []).slice(0, 3)) {
        pills.push('<span class="origin-pill"><strong>' + esc(o.label) + '</strong> <span>· ' + esc(fmtMoneyShort(o.contracted, cur)) + (o.paid_pct > 0 ? ' (' + o.paid_pct + '% ' + (es ? 'pag.' : 'paid') + ')' : '') + '</span></span>');
      }
      for (const d of (ov.spending_destinations || []).slice(0, 2)) {
        pills.push('<span class="origin-pill"><strong>' + esc(d.label) + '</strong> <span>· ' + esc(fmtMoneyShort(d.contracted, cur)) + '</span></span>');
      }
      if (pills.length) {
        originEl.style.display = 'flex';
        originEl.innerHTML = pills.join('');
      } else {
        originEl.style.display = 'none';
      }
    }

    async function loadOverview() {
      const key = [state.country, state.place, state.period, state.q].join('|');
      if (state.overviewKey === key && state.overview) {
        renderOverviewMatrix();
        return;
      }
      const wrap = document.getElementById('matrix-wrap');
      const es = isEs();
      wrap.innerHTML = '<div class="matrix-sub">' + (es ? 'Calculando totales reales por categoría para ' : 'Aggregating real category totals for ') + esc(state.displayPlace) + '…</div>';
      try {
        const params = new URLSearchParams({
          country: state.country,
          place: state.place,
          period: state.period,
          q: state.q,
        });
        const res = await fetch('/api/overview?' + params.toString());
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Overview unavailable');
        state.overview = data;
        state.overviewKey = key;
        renderOverviewMatrix();
      } catch (err) {
        wrap.innerHTML = '<div class="matrix-sub" style="color:var(--danger);">' + esc(err.message) + '</div>';
      }
    }

    function renderTimelineChart() {
      const wrap = document.getElementById('timeline-wrap');
      const tl = state.timeline || [];
      const es = isEs();
      const cur = state.currency || 'COP';
      if (!tl.length) {
        wrap.innerHTML = '<div class="matrix-sub">' + (es ? 'No hay suficientes fechas en este periodo para graficar la serie mensual.' : 'Not enough dated records in this period to build a monthly chart.') + '</div>';
        return;
      }

      const maxVal = Math.max(...tl.map((m) => Math.max(m.contracted || 0, m.paid || 0)), 1);
      const peak = tl.reduce((best, curM) => ((curM.contracted || 0) > (best.contracted || 0) ? curM : best), tl[0]);
      const monthNamesEs = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      const monthNamesEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

      const cols = tl.slice(-18).map((m) => {
        const mm = Number(String(m.month || '').slice(5, 7)) || 1;
        const yy = String(m.month || '').slice(2, 4);
        const mLbl = (es ? monthNamesEs : monthNamesEn)[Math.max(0, Math.min(11, mm - 1))] + (tl.length > 12 ? " '" + yy : '');
        const hC = Math.max(3, Math.round(((m.contracted || 0) / maxVal) * 86));
        const hP = m.paid > 0 ? Math.max(2, Math.round((m.paid / maxVal) * 86)) : 0;
        const tip = m.month + ': ' + fmtNum(m.count) + ' contratos · ' + fmtMoney(m.contracted, cur) + (m.paid > 0 ? ' · Pagado: ' + fmtMoney(m.paid, cur) : '');
        return (
          '<div class="tl-col" title="' + esc(tip) + '">' +
            '<div class="tl-bars">' +
              '<div class="tl-bar contracted" style="height:' + hC + 'px"></div>' +
              (hP > 0 ? '<div class="tl-bar paid" style="height:' + hP + 'px"></div>' : '') +
            '</div>' +
            '<div class="tl-m">' + esc(mLbl) + '</div>' +
            '<div class="tl-cnt tabular">' + esc(fmtNum(m.count)) + '</div>' +
          '</div>'
        );
      }).join('');

      wrap.innerHTML =
        '<div class="tl-legend">' +
          '<div class="tl-legend-items">' +
            '<span><span class="tl-dot contracted"></span>' + (es ? 'Contratado por mes' : 'Contracted / month') + '</span>' +
            '<span><span class="tl-dot paid"></span>' + (es ? 'Pagado reportado' : 'Reported paid') + '</span>' +
          '</div>' +
          '<span class="tabular">' + (es ? 'Pico: ' : 'Peak: ') + '<strong>' + esc(peak.month) + '</strong> (' + esc(fmtMoneyShort(peak.contracted, cur)) + ' · ' + esc(fmtNum(peak.count)) + ')</span>' +
        '</div>' +
        '<div class="tl-chart">' + cols + '</div>' +
        '<div class="matrix-sub">' +
          (es
            ? 'Muestra en qué meses se concentran los contratos y cuánto del monto contratado figura como pagado en la fuente oficial.'
            : 'Shows when contracts spike across the calendar and how much of contracted funds appear disbursed in official data.') +
        '</div>';
    }

    function renderEfficiencyPanel() {
      const wrap = document.getElementById('efficiency-wrap');
      const eff = state.efficiency;
      const es = isEs();
      const cur = state.currency || 'COP';
      if (!eff || !eff.sample_size) {
        wrap.innerHTML = '<div class="matrix-sub">' + (es ? 'Sin registros cargados para calcular eficiencia.' : 'No loaded records to analyze efficiency.') + '</div>';
        return;
      }

      const bMission = eff.buckets.find((b) => b.key === 'mission') || { pct: 0, total: 0, count: 0 };
      const bCapex = eff.buckets.find((b) => b.key === 'capex') || { pct: 0, total: 0, count: 0 };
      const bAdmin = eff.buckets.find((b) => b.key === 'admin_ops') || { pct: 0, total: 0, count: 0 };
      const ops = eff.ops_summary || {};

      // Estimate monthly public spending in this category for the interactive Foundation vs Gov comparator
      const monthsInPeriod = Math.max(1, (state.timeline || []).length || 12);
      const totalPeriodSpend = Number(state.summary?.total_cop) || eff.sample_total || 0;
      const defaultGovMonthly = Math.round(totalPeriodSpend / monthsInPeriod);
      const isAnimal = state.topic === 'bienestar-animal';
      const defaultGovUnits = isAnimal ? 300 : 500;
      const defaultFoundMonthly = cur === 'COP' ? 12_000_000 : 8_000;
      const defaultFoundUnits = isAnimal ? 120 : 200;

      const topOpsHtml = (ops.top_individual_ops || []).length
        ? '<div class="ops-list">' + ops.top_individual_ops.slice(0, 4).map((o) =>
            '<div class="ops-item">' +
              '<div class="ops-item-left">' +
                '<div class="ops-item-name">' + esc(o.provider) + '</div>' +
                '<div class="ops-item-obj">' + esc(o.object) + '</div>' +
              '</div>' +
              '<div class="ops-item-rate tabular">' +
                esc(fmtMoneyShort(o.monthly_rate, cur)) + (es ? '/mes' : '/mo') +
                (o.reference_multiple ? '<span class="ops-item-mult">' + esc(o.reference_multiple + 'x ' + (o.reference_unit === 'SMLMV' ? 'SMLMV' : 'med')) + '</span>' : '') +
              '</div>' +
            '</div>'
          ).join('') + '</div>'
        : '<div class="matrix-sub">' + (es ? 'En esta vista predominan contratos con empresas/entidades o sin duración mensual individual.' : 'This view is dominated by organizational contracts or records without individual monthly duration.') + '</div>';

      wrap.innerHTML =
        '<div class="matrix-sub" style="margin-top:0;margin-bottom:6px;">' +
          (es
            ? 'Distribución del gasto en la muestra analizada (' + eff.sample_size + ' contratos): <strong>Misión directa</strong> vs. <strong>Obra</strong> vs. <strong>Gestión/OPS</strong>.'
            : 'Spend breakdown across analyzed sample (' + eff.sample_size + ' records): <strong>Direct Mission</strong> vs. <strong>Infrastructure</strong> vs. <strong>Admin/OPS</strong>.') +
        '</div>' +
        '<div class="eff-stack" role="img" aria-label="Spend efficiency bar">' +
          '<div class="eff-seg mission" style="width:' + bMission.pct + '%"></div>' +
          '<div class="eff-seg capex" style="width:' + bCapex.pct + '%"></div>' +
          '<div class="eff-seg admin_ops" style="width:' + bAdmin.pct + '%"></div>' +
        '</div>' +
        '<div class="eff-grid">' +
          '<div class="eff-card"><div class="eff-card-title"><span class="tl-dot paid"></span>' + (es ? 'Misión Directa' : 'Direct Mission') + '</div><div class="eff-card-val tabular">' + bMission.pct + '%</div><div class="eff-card-sub tabular">' + esc(fmtMoneyShort(bMission.total, cur)) + ' · ' + bMission.count + '</div></div>' +
          '<div class="eff-card"><div class="eff-card-title"><span class="tl-dot contracted"></span>' + (es ? 'Obra / CAPEX' : 'Infra / CAPEX') + '</div><div class="eff-card-val tabular">' + bCapex.pct + '%</div><div class="eff-card-sub tabular">' + esc(fmtMoneyShort(bCapex.total, cur)) + ' · ' + bCapex.count + '</div></div>' +
          '<div class="eff-card"><div class="eff-card-title"><span class="tl-dot" style="background:var(--warn)"></span>' + (es ? 'Gestión / OPS' : 'Admin / OPS') + '</div><div class="eff-card-val tabular">' + bAdmin.pct + '%</div><div class="eff-card-sub tabular">' + esc(fmtMoneyShort(bAdmin.total, cur)) + ' · ' + bAdmin.count + '</div></div>' +
        '</div>' +
        '<div class="ops-box">' +
          '<h4>' + (es ? 'Termómetro de Honorarios OPS (Personas Naturales vs. Mercado)' : 'Individual Staffing / OPS Rate Thermometer') + '</h4>' +
          '<div class="matrix-sub" style="margin-top:0;">' +
            (ops.individual_count > 0
              ? (es
                  ? '<strong>' + ops.individual_count + '</strong> contratos OPS individuales detectados · Mediana: <strong>' + esc(fmtMoneyShort(ops.median_monthly, cur)) + '/mes</strong> (' + ops.median_multiple + 'x SMLMV) · Máximo: <strong>' + esc(fmtMoneyShort(ops.max_monthly, cur)) + '/mes</strong>' + (ops.above_market_count > 0 ? ' · <strong style="color:var(--warn)">' + ops.above_market_count + ' sobre 7x SMLMV</strong>' : '')
                  : '<strong>' + ops.individual_count + '</strong> individual contracts detected · Median: <strong>' + esc(fmtMoneyShort(ops.median_monthly, cur)) + '/mo</strong> (' + ops.median_multiple + 'x median) · Max: <strong>' + esc(fmtMoneyShort(ops.max_monthly, cur)) + '/mo</strong>')
              : (es ? 'Sin contratos OPS de persona natural con plazo calculable en esta página.' : 'No individual staffing contracts with computable monthly rate on this page.')) +
          '</div>' +
          topOpsHtml +
        '</div>' +
        '<div class="cmp-box">' +
          '<h4>' + (es ? 'Comparador Objetivo: Sector Público vs. Fundación / Sociedad Civil' : 'Objective Benchmark: Public Spending vs. Nonprofit / Civic Org') + '</h4>' +
          '<p class="cmp-desc">' +
            (es
              ? 'Compara el costo mensual público de esta categoría (' + esc(state.displayPlace) + ') contra una fundación local con voluntariado ($0 salarios). Ajusta las cifras con datos verificables:'
              : 'Compare public monthly spend in this category (' + esc(state.displayPlace) + ') against a local volunteer-run nonprofit ($0 admin salaries). Adjust with verified numbers:') +
          '</p>' +
          '<div class="cmp-grid">' +
            '<div class="cmp-col">' +
              '<div class="cmp-col-title">' + (es ? 'Esquema Público (promedio mensual)' : 'Public Scheme (monthly avg)') + '</div>' +
              '<div class="cmp-field"><label>' + (es ? 'Gasto público / mes (' + cur + ')' : 'Public spend / mo (' + cur + ')') + '</label><input type="number" id="cmp-gov-spend" value="' + defaultGovMonthly + '" min="0" step="100000" /></div>' +
              '<div class="cmp-field"><label>' + (es ? (isAnimal ? 'Animales atendidos / mes' : 'Beneficiarios / unidades / mes') : (isAnimal ? 'Animals served / mo' : 'Beneficiaries / units / mo')) + '</label><input type="number" id="cmp-gov-units" value="' + defaultGovUnits + '" min="1" step="10" /></div>' +
            '</div>' +
            '<div class="cmp-col">' +
              '<div class="cmp-col-title">' + (es ? 'Fundación Local (voluntarios $0 salario)' : 'Local Nonprofit ($0 admin salary)') + '</div>' +
              '<div class="cmp-field"><label>' + (es ? 'Gasto fundación / mes (' + cur + ')' : 'Nonprofit spend / mo (' + cur + ')') + '</label><input type="number" id="cmp-fnd-spend" value="' + defaultFoundMonthly + '" min="0" step="100000" /></div>' +
              '<div class="cmp-field"><label>' + (es ? (isAnimal ? 'Animales atendidos / mes' : 'Beneficiarios / unidades / mes') : (isAnimal ? 'Animals served / mo' : 'Beneficiaries / units / mo')) + '</label><input type="number" id="cmp-fnd-units" value="' + defaultFoundUnits + '" min="1" step="10" /></div>' +
            '</div>' +
          '</div>' +
          '<div class="cmp-result tabular" id="cmp-result"></div>' +
        '</div>';

      function recalcCmp() {
        const gSpend = Math.max(0, Number(document.getElementById('cmp-gov-spend')?.value) || 0);
        const gUnits = Math.max(1, Number(document.getElementById('cmp-gov-units')?.value) || 1);
        const fSpend = Math.max(0, Number(document.getElementById('cmp-fnd-spend')?.value) || 0);
        const fUnits = Math.max(1, Number(document.getElementById('cmp-fnd-units')?.value) || 1);
        const gUnitCost = gSpend / gUnits;
        const fUnitCost = fSpend / fUnits;
        const ratio = fUnitCost > 0 ? (gUnitCost / fUnitCost).toFixed(1) : '—';
        const unitWord = es ? (isAnimal ? 'animal/mes' : 'unidad/mes') : (isAnimal ? 'animal/mo' : 'unit/mo');
        const out = document.getElementById('cmp-result');
        if (!out) return;
        out.innerHTML =
          (es ? 'Costo público: ' : 'Public cost: ') + '<strong>' + esc(fmtMoney(gUnitCost, cur)) + ' / ' + unitWord + '</strong> · ' +
          (es ? 'Fundación: ' : 'Nonprofit: ') + '<strong>' + esc(fmtMoney(fUnitCost, cur)) + ' / ' + unitWord + '</strong>' +
          (Number(ratio) > 0
            ? '<br/><strong>' + (es ? 'Relación: ' + ratio + 'x ' + (Number(ratio) >= 1 ? 'más costoso en el esquema público' : 'más económico en el esquema público') : 'Ratio: ' + ratio + 'x ' + (Number(ratio) >= 1 ? 'higher public unit cost' : 'lower public unit cost')) + '</strong>'
            : '');
      }
      ['cmp-gov-spend', 'cmp-gov-units', 'cmp-fnd-spend', 'cmp-fnd-units'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', recalcCmp);
      });
      recalcCmp();
    }

    function updatePaginationUi() {
      const wrap = document.getElementById('load-more-wrap');
      const meta = document.getElementById('load-more-meta');
      const btn = document.getElementById('load-more-btn');
      const loaded = state.contracts.length;
      const total = state.pagination?.total_records || loaded;
      const hasMore = Boolean(state.pagination?.has_more);
      const es = isEs();

      if (loaded > 0 && (hasMore || total > loaded)) {
        wrap.classList.add('show');
        meta.textContent = es
          ? 'Mostrando ' + fmtNum(loaded) + ' de ' + fmtNum(total) + ' contratos reales en ' + (state.period === 'all' ? 'todo el histórico' : state.period)
          : 'Showing ' + fmtNum(loaded) + ' of ' + fmtNum(total) + ' real records in ' + state.period;
        btn.style.display = hasMore ? 'inline-block' : 'none';
        btn.textContent = es ? 'Cargar 30 más' : 'Load 30 more';
      } else {
        wrap.classList.remove('show');
      }
    }

    async function loadCivic({ append = false } = {}) {
      const feed = document.getElementById('feed');
      const sumText = document.getElementById('insights-summary-text');
      const goBtn = document.getElementById('omni-submit');
      const moreBtn = document.getElementById('load-more-btn');
      const nextOffset = append ? state.contracts.length : 0;

      goBtn.disabled = true;
      if (moreBtn) moreBtn.disabled = true;
      if (!append) {
        sumText.textContent = (isEs() ? 'Consultando totales reales para ' : 'Syncing real totals for ') + state.displayPlace + '…';
        feed.innerHTML = '<div class="feed-state">' + (isEs() ? 'Cargando registros oficiales de ' : 'Fetching live records for ') + esc(state.displayPlace) + '…</div>';
      }

      try {
        const params = new URLSearchParams({
          country: state.country,
          place: state.place,
          topic: state.topic,
          q: state.q,
          period: state.period,
          sort: state.sort,
          limit: '30',
          offset: String(nextOffset),
        });
        const apiUrl = '/api/civic?' + params.toString();
        document.getElementById('footer-api-link').href = apiUrl;

        const res = await fetch(apiUrl);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load public records');

        const incoming = data.contracts || [];
        state.contracts = append ? state.contracts.concat(incoming) : incoming;
        state.summary = data.summary || {};
        state.pagination = data.pagination || { limit: 30, offset: nextOffset, returned: incoming.length, total_records: state.contracts.length, has_more: false };
        state.currency = data.currency || data.space?.currency || 'COP';
        state.source = data.source || '';
        if (!append) {
          state.timeline = data.timeline || [];
          state.efficiency = data.efficiency || null;
          state.audits = {};
        }
        if (data.space?.display_place) state.displayPlace = data.space.display_place;
        if (data.space?.lang) state.lang = data.space.lang;

        document.getElementById('space-label').textContent = state.displayPlace;
        document.getElementById('footer-source').textContent = state.source || 'Open Government Data';
        updateTopicTabLabels();

        const s = state.summary;
        const es = isEs();
        document.getElementById('kpi-count').textContent = fmtNum(s.total_contracts ?? 0);
        document.getElementById('kpi-total').textContent = fmtMoney(s.total_cop || 0, state.currency);
        document.getElementById('kpi-paid').textContent = s.total_paid_cop > 0
          ? fmtMoneyShort(s.total_paid_cop, state.currency) + ' (' + (s.paid_pct ?? 0) + '%)'
          : (state.currency === 'COP' ? '$0 (0%)' : '—');
        document.getElementById('kpi-direct').textContent = (s.direct_pct ?? 0) + '%';

        const scopeTag = s.is_exact_total
          ? (es ? ' reales' : ' total')
          : (es ? ' muestra' : ' sample');

        sumText.innerHTML =
          '<strong class="tabular">' + esc(fmtNum(s.total_contracts ?? 0)) + '</strong>' + scopeTag +
          (s.total_cop > 0 ? ' · <strong class="tabular">' + esc(fmtMoney(s.total_cop, state.currency)) + '</strong>' : '') +
          (s.paid_pct > 0 ? ' · <strong>' + esc(String(s.paid_pct)) + '%</strong> ' + (es ? 'pagado' : 'paid') : '') +
          (s.direct_pct > 0 ? ' · <strong>' + esc(String(s.direct_pct)) + '%</strong> ' + (es ? 'directa' : 'direct') : '') +
          ' · <span>' + esc(state.displayPlace + ' · ' + state.period) + '</span>';

        const topWrap = document.getElementById('top-provs-wrap');
        const chipsEl = document.getElementById('prov-chips');
        if (Array.isArray(s.top_providers) && s.top_providers.length) {
          topWrap.style.display = 'block';
          chipsEl.innerHTML = s.top_providers.map((p) =>
            '<button type="button" class="prov-chip" data-prov="' + esc(p.provider) + '">' +
              '<strong>' + esc(p.provider) + '</strong> <span class="prov-meta">· ' + p.count + 'x' + (p.total_cop > 0 ? ' · ' + fmtMoney(p.total_cop, state.currency) : '') + '</span>' +
            '</button>'
          ).join('');
          chipsEl.querySelectorAll('[data-prov]').forEach((b) => {
            b.addEventListener('click', () => {
              state.q = b.dataset.prov;
              document.getElementById('omni-input').value = state.q;
              state.overviewKey = '';
              updateActiveFilterBar();
              syncUrl();
              loadOverview();
              loadCivic({ append: false });
            });
          });
        } else {
          topWrap.style.display = 'none';
        }

        renderTimelineChart();
        renderEfficiencyPanel();
        renderFeed();
        updatePaginationUi();
      } catch (err) {
        sumText.textContent = isEs() ? 'Fuente temporalmente no disponible' : 'Source temporarily unavailable';
        if (!append) feed.innerHTML = '<div class="feed-state" style="color:var(--danger);">' + esc(err.message) + '</div>';
      } finally {
        goBtn.disabled = false;
        if (moreBtn) moreBtn.disabled = false;
      }
    }

    async function handleOmniQuery(raw) {
      const text = String(raw || '').trim();
      if (!text) {
        state.q = '';
        state.overviewKey = '';
        updateActiveFilterBar();
        syncUrl();
        loadOverview();
        loadCivic({ append: false });
        return;
      }
      try {
        const res = await fetch('/api/resolve?input=' + encodeURIComponent(text));
        const r = await res.json();
        const switchedPlace = r.country !== 'global' || /\bglobal\b/i.test(text);
        if (switchedPlace && (r.country !== state.country || r.place !== state.place || r.topic !== 'all')) {
          navigateSpace({
            country: r.country,
            place: r.place,
            topic: r.topic || 'all',
            q: r.q || '',
            displayPlace: r.label ? r.label.split(',')[0] : state.displayPlace,
          });
        } else {
          state.q = text;
          state.overviewKey = '';
          updateActiveFilterBar();
          syncUrl();
          loadOverview();
          loadCivic({ append: false });
        }
      } catch {
        state.q = text;
        state.overviewKey = '';
        updateActiveFilterBar();
        syncUrl();
        loadOverview();
        loadCivic({ append: false });
      }
    }

    function openModal(id) {
      document.getElementById(id).classList.add('open');
    }
    function closeModal(id) {
      document.getElementById(id).classList.remove('open');
    }

    function copyText(text, msg) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => toast(msg)).catch(() => toast(text));
      } else {
        toast(text);
      }
    }

    // Event bindings
    document.querySelectorAll('#design-switcher .ds-btn').forEach((b) => {
      b.addEventListener('click', () => {
        setDesign(b.dataset.design, true);
        toast('Design: ' + b.textContent);
      });
    });

    document.querySelectorAll('#topic-tabs .tab-btn').forEach((b) => {
      b.addEventListener('click', () => {
        state.topic = b.dataset.topic;
        updateTopicTabLabels();
        renderOverviewMatrix();
        syncUrl();
        loadLivingPage();
        loadCivic({ append: false });
      });
    });

    function renderRevenuePane() {
      const wrap = document.getElementById('revenue-wrap');
      const rev = state.revenue;
      const es = isEs();
      if (!rev || !rev.available) {
        wrap.innerHTML = '<div class="matrix-sub">' + esc(rev?.reason || (es ? 'Selecciona un municipio colombiano para ver el recaudo oficial CUIPO por categoría y trimestre.' : 'Official municipal CUIPO revenue is currently connected for Colombian municipalities.')) + '</div>';
        return;
      }
      const cur = rev.currency || 'COP';
      const catsHtml = (rev.categories || []).map((c) =>
        '<div class="rev-bar-row">' +
          '<div class="rev-bar-head"><span><strong>' + esc(es ? c.label_es : c.label_en) + '</strong></span><span class="tabular"><strong>' + esc(fmtMoneyShort(c.amount, cur)) + '</strong> · ' + c.pct + '%</span></div>' +
          '<div class="rev-bar-track"><div class="rev-bar-fill" style="width:' + Math.min(100, c.pct) + '%"></div></div>' +
        '</div>'
      ).join('');

      const qRows = (rev.quarters || []).map((q) =>
        '<tr>' +
          '<td>' + esc(es ? q.label_es : q.label_en) + '</td>' +
          '<td class="tabular"><strong>' + esc(fmtMoneyShort(q.inflow_total, cur)) + '</strong></td>' +
          '<td class="tabular">' + esc(fmtMoneyShort(q.inflow_direct_tax, cur)) + '</td>' +
          '<td class="tabular">' + esc(fmtMoneyShort(q.inflow_ica, cur)) + '</td>' +
          '<td class="tabular">' + esc(fmtMoneyShort(q.inflow_transfers, cur)) + '</td>' +
        '</tr>'
      ).join('');

      wrap.innerHTML =
        '<div class="matrix-sub" style="margin-top:0;margin-bottom:8px;">' +
          '<strong>' + esc(rev.entity) + '</strong> · Corte <strong>' + esc(rev.latest_cutoff_label) + '</strong> · Recaudo total oficial: <strong class="tabular">' + esc(fmtMoney(rev.total_recaudo, cur)) + '</strong>' +
        '</div>' +
        catsHtml +
        (qRows
          ? '<div class="matrix-scroll" style="margin-top:10px;"><table class="matrix-table"><thead><tr><th>' + (es ? 'Trimestre (cuándo entra)' : 'Quarter') + '</th><th>' + (es ? 'Ingreso neto' : 'Net Inflow') + '</th><th>' + (es ? 'Imp. Directos (Predial)' : 'Direct Tax') + '</th><th>ICA</th><th>' + (es ? 'Transferencias' : 'Transfers') + '</th></tr></thead><tbody>' + qRows + '</tbody></table></div>'
          : '') +
        '<div class="matrix-sub">Fuente oficial: <a href="' + esc(rev.source_url) + '" target="_blank" rel="noopener" style="color:var(--accent);font-weight:700;">' + esc(rev.source) + '</a></div>';
    }

    async function loadRevenue() {
      const key = [state.country, state.place, state.period].join('|');
      if (state.revenueKey === key && state.revenue) {
        renderRevenuePane();
        return;
      }
      const wrap = document.getElementById('revenue-wrap');
      if (state.country !== 'co') {
        state.revenue = { available: false, reason: 'Municipal CUIPO revenue connects all ~1,100 Colombian municipalities; use Category Table & Timeline for US/Global cities.' };
        state.revenueKey = key;
        renderRevenuePane();
        return;
      }
      wrap.innerHTML = '<div class="matrix-sub">Consultando recaudo oficial CUIPO para ' + esc(state.displayPlace) + '…</div>';
      try {
        const res = await fetch('/api/revenue?' + new URLSearchParams({ country: state.country, place: state.place, period: state.period }));
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'CUIPO unavailable');
        state.revenue = data;
        state.revenueKey = key;
        renderRevenuePane();
      } catch (err) {
        wrap.innerHTML = '<div class="matrix-sub" style="color:var(--danger);">' + esc(err.message) + '</div>';
      }
    }

    function renderGenerativeBlocks(bp) {
      if (!bp || !Array.isArray(bp.blocks)) return '';
      const es = isEs();
      const cur = bp.currency || state.currency || 'COP';
      return '<div class="gen-blocks">' + bp.blocks.map((blk) => {
        if (blk.type === 'hero_summary') {
          const kpis = (blk.kpis || []).map((k) => {
            const val = k.format === 'money' ? fmtMoneyShort(k.value, cur) : k.format === 'pct' ? k.value + '%' : fmtNum(k.value);
            return '<div class="gen-kpi"><div class="gen-kpi-l">' + esc(es ? k.label_es : k.label_en) + '</div><div class="gen-kpi-v tabular">' + esc(val) + '</div></div>';
          }).join('');
          return '<div class="gen-block"><h3>' + esc(blk.title) + '</h3><div class="matrix-sub" style="margin-top:0;">' + esc(blk.subtitle) + '</div><p class="gen-brief">' + esc(blk.executive_brief) + '</p><div class="gen-kpi-row">' + kpis + '</div></div>';
        }
        if (blk.type === 'revenue_vs_spending') {
          const qs = (blk.quarters || []).map((q) =>
            '<span class="origin-pill"><strong>' + esc(es ? q.label_es : q.label_en) + '</strong> <span>· +' + esc(fmtMoneyShort(q.inflow_total, cur)) + ' (Predial: ' + esc(fmtMoneyShort(q.inflow_direct_tax, cur)) + ')</span></span>'
          ).join('');
          return '<div class="gen-block"><h4>' + (es ? 'Recaudo Oficial (CUIPO) vs. Gasto Contratado' : 'Official Revenue vs. Contracted Spend') + '</h4>' +
            '<div class="gen-brief" style="margin-top:0;">Recaudado (' + esc(blk.cutoff_label) + '): <strong>' + esc(fmtMoney(blk.total_recaudo, cur)) + '</strong> · Contratado: <strong>' + esc(fmtMoney(blk.total_contracted, cur)) + '</strong> · Pagado reportado: <strong>' + esc(fmtMoney(blk.total_paid, cur)) + '</strong></div>' +
            '<div class="origin-strip">' + qs + '</div></div>';
        }
        if (blk.type === 'gov_vs_foundation') {
          const benches = blk.benchmarks || [];
          const benchHtml = benches.length
            ? benches.map((b) =>
                '<div class="bench-card"><strong>' + esc(b.org_name) + '</strong> ' + (b.verified ? '✅' : '· <em>Aporte ciudadano</em>') + '<br/>' +
                  'Presupuesto: <strong class="tabular">' + esc(fmtMoneyShort(b.monthly_budget, b.currency)) + '/mes</strong> · Atiende: <strong>' + esc(fmtNum(b.units_served_monthly)) + ' ' + esc(b.unit_label) + '</strong> · Costo unitario: <strong class="tabular">' + esc(fmtMoney(b.unit_cost, b.currency)) + '</strong> · Salarios admin: <strong>' + esc(fmtMoneyShort(b.admin_salary_monthly, b.currency)) + '</strong> (' + b.volunteer_count + ' vol.)' +
                  (b.evidence_url ? ' · <a href="' + esc(b.evidence_url) + '" target="_blank" rel="noopener" style="color:var(--accent);font-weight:700;">Evidencia</a>' : '') +
                '</div>'
              ).join('')
            : '<div class="matrix-sub" style="margin-top:0;">' + (es ? 'Aún no hay fichas de fundaciones locales registradas para esta zona. Usa el botón <strong>Roles</strong> arriba para publicar datos reales de una fundación (ej. $0 salarios voluntarios) y compararlos aquí.' : 'No local nonprofit benchmarks submitted yet for this zone. Tap <strong>Roles</strong> above to publish verified local nonprofit numbers.') + '</div>';
          return '<div class="gen-block"><h4>' + (es ? 'Sector Público vs. Fundaciones / Sociedad Civil' : 'Public Spend vs. Local Nonprofits') + '</h4>' +
            '<div class="gen-brief" style="margin-top:0;">' + (es ? 'Gasto público mensual promedio estimado en esta categoría: ' : 'Estimated public monthly spend in this category: ') + '<strong class="tabular">' + esc(fmtMoney(blk.public_monthly_estimate, cur)) + (es ? '/mes' : '/mo') + '</strong> (' + blk.months_basis + ' meses)</div>' +
            benchHtml + '</div>';
        }
        if (blk.type === 'key_findings' && blk.items?.length) {
          return '<div class="gen-block"><h4>' + (es ? 'Hallazgos Verificados (Datos Oficiales)' : 'Verified Findings') + '</h4><ul class="gen-list">' + blk.items.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></div>';
        }
        if (blk.type === 'oversight_questions' && blk.items?.length) {
          return '<div class="gen-block"><h4>' + (es ? 'Preguntas de Veeduría / Derecho de Petición' : 'Civic Oversight Questions') + '</h4><ul class="gen-list">' + blk.items.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></div>';
        }
        if (blk.type === 'source_citations' && blk.sources?.length) {
          return '<div class="gen-block"><h4>' + (es ? 'Fuentes Oficiales Consultadas por el Agente' : 'Official Sources Queried') + '</h4><div class="origin-strip">' +
            blk.sources.map((s) => '<a class="origin-pill" href="' + esc(s.url) + '" target="_blank" rel="noopener" style="color:var(--accent);font-weight:700;">' + esc(s.name) + ' ↗</a>').join('') +
            '</div></div>';
        }
        return '';
      }).join('') + '</div>';
    }

    function renderLivingStudio() {
      const badge = document.getElementById('ls-ver-badge');
      const canvas = document.getElementById('ls-canvas');
      const comm = document.getElementById('ls-community');
      const buildBtn = document.getElementById('ls-build-btn');
      const es = isEs();
      const page = state.livingPage;

      if (page && page.blueprint) {
        badge.textContent = 'v' + page.active_version + ' · ' + (page.interest_count || 1) + (es ? ' iter.' : ' builds');
        buildBtn.textContent = es ? '✨ Evolucionar' : '✨ Evolve';
        const verBtns = (page.versions || []).length > 1
          ? '<div class="origin-strip" style="margin-top:8px;">' + page.versions.slice(0, 6).map((v) =>
              '<button type="button" class="ls-starter-chip" data-ver="' + v.version + '" style="' + (v.version === page.active_version ? 'border-color:var(--accent);color:var(--accent);' : '') + '">v' + v.version + '</button>'
            ).join('') + '</div>'
          : '';
        canvas.innerHTML = verBtns + renderGenerativeBlocks(page.blueprint);
        canvas.querySelectorAll('[data-ver]').forEach((b) => {
          b.addEventListener('click', () => loadLivingPage(Number(b.dataset.ver)));
        });
      } else {
        badge.textContent = es ? 'Sin construir aún' : 'Not built yet';
        buildBtn.textContent = es ? '✨ Construir' : '✨ Build Page';
        canvas.innerHTML = '<div class="matrix-sub">' + (es
          ? 'Esta zona (' + esc(state.displayPlace) + ' · ' + esc(state.period) + ') todavía no tiene una Página Viva construida por el Agente IA. Elige una sugerencia o escribe qué quieres aclarar y el agente consultará SECOP II + CUIPO para construirla ahora.'
          : 'No AI-constructed Living Page exists for ' + esc(state.displayPlace) + ' yet. Pick a starter or type what you want investigated and the agent will build it live from official data.') + '</div>';
      }

      const openReqs = (state.livingRequests || []).filter((r) => r.status === 'open');
      comm.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
          '<span style="font-size:11.5px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:0.04em;">' + (es ? 'Evolución Comunitaria (' + openReqs.length + ' pendientes)' : 'Community Requests (' + openReqs.length + ' open)') + '</span>' +
          '<button type="button" class="ls-starter-chip" id="open-bench-shortcut">+ ' + (es ? 'Aportar datos de Fundación' : 'Add Nonprofit Data') + '</button>' +
        '</div>' +
        '<form id="comm-req-form" class="ls-prompt-row" style="margin-top:6px;">' +
          '<input id="comm-req-input" class="ls-prompt-input" placeholder="' + (es ? 'Propón qué más debe investigar el agente en ' + esc(state.displayPlace) + '…' : 'Propose what the agent should investigate next…') + '" />' +
          '<button type="submit" class="ls-starter-chip" style="padding:7px 11px;font-weight:800;">' + (es ? 'Proponer' : 'Submit') + '</button>' +
        '</form>' +
        (openReqs.length
          ? '<div class="comm-req-list">' + openReqs.slice(0, 5).map((r) =>
              '<div class="comm-req">' +
                '<div><strong>' + esc(r.prompt) + '</strong> <span style="color:var(--muted);">· ' + esc(r.author_role) + '</span></div>' +
                '<button type="button" class="comm-vote-btn tabular" data-vote="' + r.id + '">▲ ' + r.votes + '</button>' +
              '</div>'
            ).join('') + '</div>'
          : '');

      document.getElementById('open-bench-shortcut')?.addEventListener('click', () => openModal('roles-modal'));
      document.getElementById('comm-req-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const inp = document.getElementById('comm-req-input');
        const txt = inp.value.trim();
        if (!txt) return;
        inp.value = '';
        try {
          const res = await fetch('/api/requests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ country: state.country, place: state.place, topic: state.topic, period: state.period, prompt: txt, author_role: state.role }),
          });
          if (res.ok) {
            toast(es ? 'Solicitud agregada a la cola comunitaria' : 'Request added to community queue');
            loadLivingPage();
          }
        } catch {}
      });
      comm.querySelectorAll('[data-vote]').forEach((b) => {
        b.addEventListener('click', async () => {
          b.disabled = true;
          try {
            await fetch('/api/requests/' + b.dataset.vote + '/vote', { method: 'POST' });
            loadLivingPage();
          } catch {}
        });
      });
    }

    async function loadLivingPage(version = null) {
      try {
        const params = new URLSearchParams({ country: state.country, place: state.place, topic: state.topic, period: state.period });
        if (version) params.set('version', String(version));
        const res = await fetch('/api/page?' + params.toString());
        const data = await res.json();
        if (res.ok) {
          state.livingPage = data.page || null;
          state.livingRequests = data.requests || [];
          state.livingBenchmarks = data.benchmarks || [];
          renderLivingStudio();
        }
      } catch {}
    }

    async function triggerAgentBuild(goalText) {
      const btn = document.getElementById('ls-build-btn');
      const canvas = document.getElementById('ls-canvas');
      const es = isEs();
      btn.disabled = true;
      canvas.innerHTML = '<div class="gen-block" style="margin-top:10px;"><div class="matrix-sub" style="margin:0;">' + (es
        ? '⚙️ <strong>Agente Cívico trabajando:</strong> 1) Consultando SECOP II + CUIPO oficial de ' + esc(state.displayPlace) + ' → 2) Analizando eficiencia y salarios OPS → 3) Ensamblando Página Viva y guardando versión en D1…'
        : '⚙️ <strong>Civic Agent building:</strong> 1) Querying official open data for ' + esc(state.displayPlace) + ' → 2) Analyzing spend efficiency → 3) Publishing Living Page to D1…') + '</div></div>';
      try {
        const res = await fetch('/api/agent/build', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            country: state.country,
            place: state.place,
            topic: state.topic,
            period: state.period,
            q: state.q,
            goal: goalText || '',
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Build failed');
        state.livingPage = data.page;
        state.livingRequests = data.requests || [];
        state.livingBenchmarks = data.benchmarks || [];
        renderLivingStudio();
        toast((es ? 'Página Viva publicada: v' : 'Living Page published: v') + (data.page?.active_version || 1));
      } catch (err) {
        canvas.innerHTML = '<div class="matrix-sub" style="color:var(--danger);">' + esc(err.message) + '</div>';
      } finally {
        btn.disabled = false;
      }
    }

    document.getElementById('theme-toggle').addEventListener('click', () => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      setTheme(next, true);
      toast((isEs() ? 'Tema: ' : 'Theme: ') + (next === 'dark' ? (isEs() ? 'Oscuro' : 'Dark') : (isEs() ? 'Claro' : 'Light')));
    });

    document.getElementById('roles-trigger').addEventListener('click', () => {
      document.getElementById('role-select').value = state.role;
      openModal('roles-modal');
    });
    document.getElementById('roles-modal-close').addEventListener('click', () => closeModal('roles-modal'));
    document.getElementById('role-select').addEventListener('change', (e) => {
      state.role = e.target.value;
      try { localStorage.setItem(ROLE_KEY, state.role); } catch {}
      toast((isEs() ? 'Rol activo: ' : 'Active role: ') + state.role);
    });

    document.getElementById('bench-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('bf-submit');
      btn.disabled = true;
      try {
        const res = await fetch('/api/benchmarks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            country: state.country,
            place: state.place,
            topic: state.topic === 'all' ? 'bienestar-animal' : state.topic,
            period: state.period,
            currency: state.currency,
            org_name: document.getElementById('bf-org').value,
            monthly_budget: Number(document.getElementById('bf-budget').value) || 0,
            units_served_monthly: Number(document.getElementById('bf-units').value) || 1,
            unit_label: state.topic === 'bienestar-animal' || state.topic === 'all' ? 'animales/mes' : 'beneficiarios/mes',
            admin_salary_monthly: Number(document.getElementById('bf-salary').value) || 0,
            volunteer_count: Number(document.getElementById('bf-volunteers').value) || 0,
            evidence_url: document.getElementById('bf-url').value,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Error saving benchmark');
        closeModal('roles-modal');
        document.getElementById('bf-org').value = '';
        toast(isEs() ? 'Ficha de fundación guardada — evoluciona la página para verla integrada' : 'Nonprofit benchmark saved');
        loadLivingPage();
      } catch (err) {
        toast(err.message);
      } finally {
        btn.disabled = false;
      }
    });

    document.getElementById('ls-build-form').addEventListener('submit', (e) => {
      e.preventDefault();
      triggerAgentBuild(document.getElementById('ls-goal-input').value.trim());
    });

    document.querySelectorAll('#ls-starters .ls-starter-chip').forEach((b) => {
      b.addEventListener('click', () => {
        document.getElementById('ls-goal-input').value = b.dataset.goal || '';
        triggerAgentBuild(b.dataset.goal || '');
      });
    });

    document.getElementById('ls-toggle-btn').addEventListener('click', () => {
      state.livingOpen = !state.livingOpen;
      document.getElementById('ls-body').style.display = state.livingOpen ? 'block' : 'none';
      document.getElementById('ls-toggle-btn').setAttribute('aria-expanded', String(state.livingOpen));
      document.getElementById('ls-toggle-btn').textContent = state.livingOpen ? (isEs() ? 'Ocultar ▴' : 'Hide ▴') : (isEs() ? 'Mostrar ▾' : 'Show ▾');
    });

    document.querySelectorAll('#period-bar .period-btn').forEach((b) => {
      b.addEventListener('click', () => {
        state.period = b.dataset.period;
        state.overviewKey = '';
        state.revenueKey = '';
        updateTopicTabLabels();
        syncUrl();
        loadLivingPage();
        loadOverview();
        loadRevenue();
        loadCivic({ append: false });
      });
    });

    document.querySelectorAll('#intel-deck .intel-tab').forEach((b) => {
      b.addEventListener('click', () => {
        if (!state.intelOpen) {
          state.intelOpen = true;
          document.getElementById('intel-body').classList.remove('collapsed');
          document.getElementById('intel-collapse-btn').setAttribute('aria-expanded', 'true');
          updateTopicTabLabels();
        }
        setIntelTab(b.dataset.intel);
      });
    });

    document.getElementById('intel-collapse-btn').addEventListener('click', () => {
      state.intelOpen = !state.intelOpen;
      document.getElementById('intel-body').classList.toggle('collapsed', !state.intelOpen);
      document.getElementById('intel-collapse-btn').setAttribute('aria-expanded', String(state.intelOpen));
      updateTopicTabLabels();
    });

    document.getElementById('load-more-btn').addEventListener('click', () => {
      loadCivic({ append: true });
    });

    document.getElementById('sort-select').addEventListener('change', (e) => {
      state.sort = e.target.value;
      syncUrl();
      loadCivic({ append: false });
    });

    document.getElementById('omni-form').addEventListener('submit', (e) => {
      e.preventDefault();
      handleOmniQuery(document.getElementById('omni-input').value);
    });

    document.getElementById('clear-filter-btn').addEventListener('click', () => {
      state.q = '';
      state.overviewKey = '';
      document.getElementById('omni-input').value = '';
      updateActiveFilterBar();
      syncUrl();
      loadOverview();
      loadCivic({ append: false });
    });

    document.getElementById('insights-toggle-btn').addEventListener('click', () => {
      const drawer = document.getElementById('insights-drawer');
      const open = drawer.classList.toggle('open');
      document.getElementById('insights-toggle-btn').setAttribute('aria-expanded', String(open));
      document.getElementById('insights-toggle-label').textContent = open ? 'Hide ▴' : 'Details ▾';
    });

    document.getElementById('space-trigger').addEventListener('click', () => {
      renderSpaceModal();
      openModal('space-modal');
    });
    document.getElementById('space-modal-close').addEventListener('click', () => closeModal('space-modal'));
    document.getElementById('audit-modal-close').addEventListener('click', () => closeModal('audit-modal'));
    ['space-modal', 'audit-modal', 'roles-modal'].forEach((id) => {
      document.getElementById(id).addEventListener('click', (e) => {
        if (e.target.id === id) closeModal(id);
      });
    });

    document.getElementById('modal-jump-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = document.getElementById('modal-jump-input').value.trim();
      if (!val) return;
      closeModal('space-modal');
      document.getElementById('modal-jump-input').value = '';
      handleOmniQuery(val);
    });

    document.getElementById('pin-current-btn').addEventListener('click', () => {
      const pinned = readPinned();
      const idx = pinned.findIndex((x) => x.country === state.country && x.place === state.place);
      if (idx >= 0) {
        pinned.splice(idx, 1);
        toast('Removed from pinned spaces');
      } else {
        pinned.unshift({
          country: state.country,
          place: state.place,
          label: state.displayPlace,
          path: getCanonicalPath(),
        });
        toast('Pinned ' + state.displayPlace);
      }
      savePinned(pinned);
      renderQuickPlaces();
      renderSpaceModal();
    });

    document.getElementById('share-current-btn').addEventListener('click', () => {
      const url = window.location.origin + getCanonicalPath();
      copyText(url, 'Copied ' + url);
    });

    // Boot
    (function boot() {
      let initialDesign = INITIAL.design;
      if (!VALID_DESIGNS.includes(initialDesign)) {
        try { initialDesign = localStorage.getItem(DESIGN_KEY) || 'x'; } catch { initialDesign = 'x'; }
      }
      if (!VALID_DESIGNS.includes(initialDesign)) initialDesign = 'x';

      let initialTheme = INITIAL.theme;
      if (!VALID_THEMES.includes(initialTheme)) {
        try { initialTheme = localStorage.getItem(THEME_KEY) || 'light'; } catch { initialTheme = 'light'; }
      }
      if (!VALID_THEMES.includes(initialTheme)) initialTheme = 'light';

      try {
        const savedRole = localStorage.getItem(ROLE_KEY);
        if (savedRole) state.role = savedRole;
      } catch {}

      document.getElementById('sort-select').value = state.sort;
      renderQuickPlaces();
      updateTopicTabLabels();
      updateActiveFilterBar();
      setDesign(initialDesign, false);
      setTheme(initialTheme, false);
      loadLivingPage();
      loadOverview();
      loadRevenue();
      loadCivic({ append: false });
    })();
  </script>
</body>
</html>`;
}

// Backwards-compatible export alias
export const renderTransparenciaHtml = renderCivicHtml;
