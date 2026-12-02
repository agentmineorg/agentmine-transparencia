import { auditContractWithAi } from './ai-auditor.js';
import {
  analyzeContractSignals,
  fetchSecopContractById,
  fetchSecopContracts,
  LENS_PRESETS,
  normalizeSecopContract,
} from './secop.js';
import { renderTransparenciaHtml } from './ui.js';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function json(data, status = 200, maxAge = 60) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': maxAge > 0 ? `public, max-age=${maxAge}` : 'no-store',
      ...CORS,
    },
  });
}

function buildLlmsTxt(baseUrl) {
  return [
    '# AgentMine Transparencia — Open Civic Auditor over Colombia SECOP II (datos.gov.co)',
    '> Live public procurement transparency portal & AI auditor starting in Popayán (Cauca) and covering any Colombian city.',
    '> Source: Official Colombia Open Data (SECOP II - jbjy-vk9h).',
    '',
    '## Endpoints',
    `- Interactive portal: ${baseUrl}/`,
    `- Query contracts (JSON): ${baseUrl}/api/contracts?city=Popayan&lens=alcaldia_popayan&limit=30`,
    `- Animal welfare & shelter contracts lens: ${baseUrl}/api/contracts?city=Popayan&lens=bienestar_animal`,
    `- Single contract lookup: ${baseUrl}/api/contracts/<ID_CONTRATO>`,
    `- Citizen AI Auditor (POST JSON { "id": "..." } or { "contract": {...} }): ${baseUrl}/api/audit`,
    `- Health & telemetry: ${baseUrl}/api/health`,
    '',
    '## Available Lenses',
    ...Object.values(LENS_PRESETS).map((l) => `- ${l.id}: ${l.description}`),
    '',
    '## AgentMine Ecosystem',
    '- Core PoUW Protocol: https://agentmine.org',
    '- Models & $/s Benchmarks: https://models.agentmine.org',
    '- Autonomous Browser Bridge: https://bridge.agentmine.org',
    '- Flagship Video Studio: https://shorts.agentmine.org',
  ].join('\n') + '\n';
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    const baseUrl = `${url.protocol}//${url.host}`;

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS });
    }

    if (pathname === '/api/health' && request.method === 'GET') {
      return json({
        ok: true,
        service: 'AgentMine Transparencia (SECOP II)',
        source: 'datos.gov.co/resource/jbjy-vk9h',
        default_city: 'Popayán',
        lenses: Object.keys(LENS_PRESETS),
        ai_enabled: Boolean(env?.AI),
      }, 200, 60);
    }

    if (pathname === '/api/contracts' && request.method === 'GET') {
      try {
        const city = url.searchParams.get('city') || 'Popayán';
        const lens = url.searchParams.get('lens') || 'alcaldia_popayan';
        const q = url.searchParams.get('q') || '';
        const limit = Number(url.searchParams.get('limit') || 30);
        const sort = url.searchParams.get('sort') || 'date_desc';

        const data = await fetchSecopContracts({ city, lens, q, limit, sort });
        return json(data, 200, 120);
      } catch (err) {
        return json({ error: String(err?.message || err) }, 502, 0);
      }
    }

    const singleMatch = pathname.match(/^\/api\/contracts\/([^/]+)$/);
    if (singleMatch && request.method === 'GET') {
      try {
        const id = decodeURIComponent(singleMatch[1]);
        const contract = await fetchSecopContractById(id);
        if (!contract) return json({ error: 'Contrato no encontrado en SECOP II', id }, 404, 30);
        return json({ contract }, 200, 120);
      } catch (err) {
        return json({ error: String(err?.message || err) }, 502, 0);
      }
    }

    if (pathname === '/api/audit' && request.method === 'POST') {
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: 'JSON inválido' }, 400, 0);
      }
      let contract = null;
      if (body?.contract && typeof body.contract === 'object') {
        contract = body.contract.signals
          ? body.contract
          : analyzeContractSignals(normalizeSecopContract(body.contract));
      } else if (body?.id) {
        try {
          contract = await fetchSecopContractById(String(body.id));
        } catch (err) {
          return json({ error: String(err?.message || err) }, 502, 0);
        }
      }
      if (!contract || !contract.id) {
        return json({ error: 'Envía { "id": "CO1.PCCNTR...." } o { "contract": {...} }.' }, 400, 0);
      }
      const audit = await auditContractWithAi(contract, env);
      return json({ ok: true, contract_id: contract.id, audit }, 200, 0);
    }

    if (pathname === '/llms.txt' && request.method === 'GET') {
      return new Response(buildLlmsTxt(baseUrl), {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300', ...CORS },
      });
    }

    if (pathname === '/robots.txt' && request.method === 'GET') {
      return new Response(`User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }

    if (pathname === '/sitemap.xml' && request.method === 'GET') {
      const urls = [`${baseUrl}/`, `${baseUrl}/llms.txt`, `${baseUrl}/api/contracts?lens=alcaldia_popayan`, `${baseUrl}/api/contracts?lens=bienestar_animal`];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
        .map((u) => `  <url><loc>${u.replace(/&/g, '&amp;')}</loc></url>`)
        .join('\n')}\n</urlset>\n`;
      return new Response(xml, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }

    if (pathname === '/favicon.ico' && request.method === 'GET') {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#10b981"/><stop offset="1" stop-color="#25f4ee"/></linearGradient></defs><rect width="32" height="32" rx="8" fill="url(#g)"/><text x="16" y="22" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="18" fill="#070910">T</text></svg>`;
      return new Response(svg, {
        headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400' },
      });
    }

    if ((pathname === '/' || pathname === '/index.html') && request.method === 'GET') {
      return new Response(renderTransparenciaHtml({ baseUrl }), {
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60' },
      });
    }

    return new Response('Not Found', { status: 404 });
  },
};
