import { auditContractWithAi } from './ai-auditor.js';
import { buildOrEvolveLivingPage } from './builder-agent.js';
import { fetchCuipoRevenue } from './cuipo.js';
import {
  COUNTRY_META,
  FEATURED_SPACES,
  fetchCivicData,
  fetchCivicOverview,
  parseCivicRoute,
  resolveNaturalQuery,
} from './global-gov.js';
import {
  analyzeContractSignals,
  fetchSecopContractById,
  fetchSecopContracts,
  LENS_PRESETS,
  normalizeSecopContract,
} from './secop.js';
import {
  CIVIC_ROLES,
  createCitizenRequest,
  createFoundationBenchmark,
  getLivingPage,
  listCitizenRequests,
  listFoundationBenchmarks,
  listLivingPages,
  makeSpaceKey,
  voteCitizenRequest,
} from './storage.js';
import { renderCivicHtml } from './ui.js';

const CANONICAL_HOST = 'civic.agentmine.org';
const LEGACY_HOST = 'transparencia.agentmine.org';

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
      'Cache-Control': maxAge > 0 ? `public, max-age=${maxAge}, stale-while-revalidate=${maxAge * 4}` : 'no-store',
      ...CORS,
    },
  });
}

async function withEdgeCache(request, ctx, maxAge, producer) {
  const cache = typeof caches !== 'undefined' && caches?.default ? caches.default : null;
  if (cache && request.method === 'GET') {
    const cached = await cache.match(request);
    if (cached) return cached;
  }
  const response = await producer();
  if (cache && request.method === 'GET' && response.status === 200 && maxAge > 0) {
    const putPromise = cache.put(request, response.clone()).catch(() => {});
    if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(putPromise);
  }
  return response;
}

function buildLlmsTxt(baseUrl) {
  return [
    '# AgentMine Civic — Global AI Agent for Open Government Data',
    '> Multi-user civic intelligence platform organizing live public procurement & government spending for any city or country.',
    '> Adapters: Colombia SECOP II (datos.gov.co), US Treasury USAspending.gov, World Bank Global Procurement (170+ countries).',
    '',
    '## Dynamic Civic Space URLs',
    `- Global Explorer: ${baseUrl}/`,
    `- Colombia municipal spaces: ${baseUrl}/co/popayan, ${baseUrl}/co/bogota, ${baseUrl}/co/medellin, ${baseUrl}/co/cali`,
    `- United States federal & city spaces: ${baseUrl}/us/austin, ${baseUrl}/us/new-york, ${baseUrl}/us/miami`,
    `- Global & country spaces: ${baseUrl}/mx/all, ${baseUrl}/br/all, ${baseUrl}/global`,
    `- Design modes via query param: ?design=x | ?design=gemini | ?design=reddit | ?design=tiktok`,
    '',
    '## API Endpoints',
    `- Unified global data (with exact totals, monthly timeline & efficiency): ${baseUrl}/api/civic?country=co&place=popayan&period=2026&limit=30&offset=0`,
    `- Multi-category city overview matrix: ${baseUrl}/api/overview?country=co&place=popayan&period=2026`,
    `- Natural-language place resolver: ${baseUrl}/api/resolve?input=Austin+infrastructure`,
    `- Featured spaces catalog: ${baseUrl}/api/spaces`,
    `- Legacy Colombia SECOP endpoint: ${baseUrl}/api/contracts?city=Popayan&lens=alcaldia_popayan&period=2026`,
    `- Citizen AI Auditor (POST JSON { "contract": {...} } or { "id": "..." }): ${baseUrl}/api/audit`,
    `- Health: ${baseUrl}/api/health`,
    '',
    '## AgentMine Ecosystem',
    '- Core PoUW Protocol: https://agentmine.org',
    '- Models & $/s Benchmarks: https://models.agentmine.org',
    '- Autonomous Browser Bridge: https://bridge.agentmine.org',
    '- Video Studio: https://shorts.agentmine.org',
  ].join('\n') + '\n';
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname, hostname } = url;
    const baseUrl = `${url.protocol}//${url.host}`;

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS });
    }

    // Redirect legacy transparencia.agentmine.org browser traffic cleanly to civic.agentmine.org
    if (
      hostname === LEGACY_HOST &&
      request.method === 'GET' &&
      !pathname.startsWith('/api/') &&
      pathname !== '/llms.txt' &&
      pathname !== '/robots.txt' &&
      pathname !== '/sitemap.xml' &&
      pathname !== '/favicon.ico'
    ) {
      const targetPath = pathname === '/' || pathname === '/index.html' ? '/co/popayan' : pathname;
      const targetUrl = `https://${CANONICAL_HOST}${targetPath}${url.search}`;
      return Response.redirect(targetUrl, 301);
    }

    if (pathname === '/api/health' && request.method === 'GET') {
      return json(
        {
          ok: true,
          service: 'AgentMine Civic (Living Generative-UI Open Government AI)',
          adapters: ['colombia-secop-ii', 'colombia-cuipo-revenue', 'usa-usaspending', 'nyc-chicago-open-data', 'worldbank-global-170'],
          default_city: 'Popayán',
          designs: ['x', 'gemini', 'reddit', 'tiktok'],
          themes: ['light', 'dark'],
          lenses: Object.keys(LENS_PRESETS),
          roles: CIVIC_ROLES.map((r) => r.id),
          ai_enabled: Boolean(env?.AI),
          d1_enabled: Boolean(env?.DB),
        },
        200,
        60
      );
    }

    if (pathname === '/api/spaces' && request.method === 'GET') {
      return json({ spaces: FEATURED_SPACES, countries: COUNTRY_META }, 200, 300);
    }

    if (pathname === '/api/resolve' && request.method === 'GET') {
      const input = url.searchParams.get('input') || url.searchParams.get('q') || '';
      return json(resolveNaturalQuery(input), 200, 60);
    }

    if (pathname === '/api/revenue' && request.method === 'GET') {
      return withEdgeCache(request, ctx, 600, async () => {
        try {
          const country = (url.searchParams.get('country') || 'co').toLowerCase();
          const place = url.searchParams.get('place') || 'popayan';
          const period = url.searchParams.get('period') || '2026';
          if (country !== 'co') {
            return json({ available: false, reason: 'Municipal CUIPO revenue adapter currently covers all Colombian municipalities; other jurisdictions use procurement overview.' }, 200, 300);
          }
          const data = await fetchCuipoRevenue({ place, period });
          return json(data, 200, 600);
        } catch (err) {
          return json({ error: String(err?.message || err) }, 502, 0);
        }
      });
    }

    if (pathname === '/api/pages' && request.method === 'GET') {
      try {
        const limit = Number(url.searchParams.get('limit') || 20);
        const pages = await listLivingPages(env, { limit });
        return json({ ok: true, roles: CIVIC_ROLES, pages }, 200, 15);
      } catch (err) {
        return json({ error: String(err?.message || err) }, 500, 0);
      }
    }

    if (pathname === '/api/page' && request.method === 'GET') {
      try {
        const country = (url.searchParams.get('country') || 'co').toLowerCase();
        const place = (url.searchParams.get('place') || (country === 'co' ? 'popayan' : 'all')).toLowerCase();
        const topic = (url.searchParams.get('topic') || 'all').toLowerCase();
        const period = (url.searchParams.get('period') || '2026').toLowerCase();
        const version = url.searchParams.get('version') ? Number(url.searchParams.get('version')) : null;
        const spaceKey = makeSpaceKey({ country, place, topic, period });
        const [page, requests, benchmarks] = await Promise.all([
          getLivingPage(env, spaceKey, { version }),
          listCitizenRequests(env, spaceKey, { limit: 20 }),
          listFoundationBenchmarks(env, spaceKey, { country, place, limit: 15 }),
        ]);
        return json({ ok: true, space_key: spaceKey, page, requests, benchmarks, roles: CIVIC_ROLES }, 200, 0);
      } catch (err) {
        return json({ error: String(err?.message || err) }, 500, 0);
      }
    }

    if (pathname === '/api/agent/build' && request.method === 'POST') {
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: 'Invalid JSON body' }, 400, 0);
      }
      try {
        const result = await buildOrEvolveLivingPage(env, {
          country: body?.country || 'co',
          place: body?.place || 'popayan',
          topic: body?.topic || 'all',
          period: body?.period || '2026',
          q: body?.q || '',
          goal: body?.goal || '',
        });
        return json({ ok: true, ...result }, 200, 0);
      } catch (err) {
        return json({ error: String(err?.message || err) }, 502, 0);
      }
    }

    if (pathname === '/api/requests' && request.method === 'POST') {
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: 'Invalid JSON body' }, 400, 0);
      }
      try {
        const spaceKey =
          body?.space_key ||
          makeSpaceKey({
            country: body?.country || 'co',
            place: body?.place || 'popayan',
            topic: body?.topic || 'all',
            period: body?.period || '2026',
          });
        const created = await createCitizenRequest(env, {
          spaceKey,
          prompt: body?.prompt,
          authorName: body?.author_name || 'Ciudadano',
          authorRole: body?.author_role || 'citizen',
        });
        return json({ ok: true, request: created }, 201, 0);
      } catch (err) {
        return json({ error: String(err?.message || err) }, 400, 0);
      }
    }

    const voteMatch = pathname.match(/^\/api\/requests\/(\d+)\/vote$/);
    if (voteMatch && request.method === 'POST') {
      try {
        const updated = await voteCitizenRequest(env, Number(voteMatch[1]));
        if (!updated) return json({ error: 'Request not found' }, 404, 0);
        return json({ ok: true, request: updated }, 200, 0);
      } catch (err) {
        return json({ error: String(err?.message || err) }, 500, 0);
      }
    }

    if (pathname === '/api/benchmarks' && request.method === 'POST') {
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: 'Invalid JSON body' }, 400, 0);
      }
      try {
        const spaceKey =
          body?.space_key ||
          makeSpaceKey({
            country: body?.country || 'co',
            place: body?.place || 'popayan',
            topic: body?.topic || 'bienestar-animal',
            period: body?.period || '2026',
          });
        const created = await createFoundationBenchmark(env, {
          spaceKey,
          orgName: body?.org_name,
          category: body?.category || body?.topic || 'bienestar-animal',
          currency: body?.currency || (body?.country === 'co' || !body?.country ? 'COP' : 'USD'),
          monthlyBudget: body?.monthly_budget,
          unitsServedMonthly: body?.units_served_monthly,
          unitLabel: body?.unit_label || 'animales/mes',
          adminSalaryMonthly: body?.admin_salary_monthly,
          volunteerCount: body?.volunteer_count,
          evidenceUrl: body?.evidence_url || '',
          notes: body?.notes || '',
        });
        return json({ ok: true, benchmark: created }, 201, 0);
      } catch (err) {
        return json({ error: String(err?.message || err) }, 400, 0);
      }
    }

    if (pathname === '/api/overview' && request.method === 'GET') {
      return withEdgeCache(request, ctx, 600, async () => {
        try {
          const country = url.searchParams.get('country') || 'co';
          const place = url.searchParams.get('place') || (country === 'co' ? 'popayan' : 'all');
          const period = url.searchParams.get('period') || '2026';
          const q = url.searchParams.get('q') || '';
          const data = await fetchCivicOverview({ country, place, period, q });
          return json(data, 200, 600);
        } catch (err) {
          return json({ error: String(err?.message || err) }, 502, 0);
        }
      });
    }

    if (pathname === '/api/civic' && request.method === 'GET') {
      return withEdgeCache(request, ctx, 180, async () => {
        try {
          const country = url.searchParams.get('country') || 'co';
          const place = url.searchParams.get('place') || (country === 'co' ? 'popayan' : 'all');
          const topic = url.searchParams.get('topic') || 'all';
          const lens = url.searchParams.get('lens') || '';
          const q = url.searchParams.get('q') || '';
          const period = url.searchParams.get('period') || '2026';
          const limit = Number(url.searchParams.get('limit') || 30);
          const offset = Number(url.searchParams.get('offset') || 0);
          const sort = url.searchParams.get('sort') || 'date_desc';

          const data = await fetchCivicData({ country, place, topic, lens, q, period, limit, offset, sort });
          return json(data, 200, 180);
        } catch (err) {
          return json({ error: String(err?.message || err) }, 502, 0);
        }
      });
    }

    if (pathname === '/api/contracts' && request.method === 'GET') {
      try {
        const city = url.searchParams.get('city') || 'Popayán';
        const lens = url.searchParams.get('lens') || 'alcaldia_popayan';
        const q = url.searchParams.get('q') || '';
        const period = url.searchParams.get('period') || '2026';
        const limit = Number(url.searchParams.get('limit') || 30);
        const offset = Number(url.searchParams.get('offset') || 0);
        const sort = url.searchParams.get('sort') || 'date_desc';

        const data = await fetchSecopContracts({ city, lens, q, period, limit, offset, sort });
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
        if (!contract) return json({ error: 'Record not found in SECOP II', id }, 404, 30);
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
        return json({ error: 'Invalid JSON body' }, 400, 0);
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
        return json({ error: 'Send { "id": "..." } or { "contract": {...} }.' }, 400, 0);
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
      const urls = [
        `${baseUrl}/`,
        `${baseUrl}/co/popayan`,
        `${baseUrl}/co/bogota`,
        `${baseUrl}/co/medellin`,
        `${baseUrl}/co/cali`,
        `${baseUrl}/us/austin`,
        `${baseUrl}/us/new-york`,
        `${baseUrl}/mx/all`,
        `${baseUrl}/global`,
        `${baseUrl}/llms.txt`,
      ];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
        .map((u) => `  <url><loc>${u.replace(/&/g, '&amp;')}</loc></url>`)
        .join('\n')}\n</urlset>\n`;
      return new Response(xml, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }

    if (pathname === '/favicon.ico' && request.method === 'GET') {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#000000"/><circle cx="16" cy="16" r="9" fill="none" stroke="#ffffff" stroke-width="2.5"/><path d="M16 7v18M7 16h18" stroke="#1d9bf0" stroke-width="1.8" opacity="0.9"/></svg>`;
      return new Response(svg, {
        headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400' },
      });
    }

    if (request.method === 'GET' && !pathname.startsWith('/api/')) {
      const route = parseCivicRoute(pathname, url.searchParams);
      if (route.redirectTo) {
        return Response.redirect(`${baseUrl}${route.redirectTo}${url.search}`, 302);
      }
      return new Response(renderCivicHtml({ baseUrl, route, featuredSpaces: FEATURED_SPACES }), {
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60' },
      });
    }

    return new Response('Not Found', { status: 404 });
  },
};
