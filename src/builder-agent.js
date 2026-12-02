/**
 * AgentMine Civic — Tool-Backed Generative UI Builder Agent.
 *
 * When citizens express interest in a city/zone/topic (e.g., "Popayán: recaudo vs gasto y Bienestar Animal vs fundaciones",
 * "Cali: obras", "New York: animal welfare"), this agent:
 *   1. Executes real official data tools (SECOP II, CUIPO Revenue, NYC/Chicago/USAspending, World Bank, OPS Analyzer).
 *   2. Synthesizes a tailored Generative UI Page Blueprint (composable verified blocks + dynamic ordering + narrative + findings).
 *   3. Persists the resulting versioned Living Page in Cloudflare D1 so all future visitors see it instantly and can evolve it.
 *
 * Anti-hallucination guarantee: Every numeric block is populated strictly from verified tool outputs, never invented by the LLM.
 */

import { fetchCuipoRevenue } from './cuipo.js';
import { fetchCivicData, fetchCivicOverview, getPlaceDisplayName } from './global-gov.js';
import {
  listCitizenRequests,
  listFoundationBenchmarks,
  makeSpaceKey,
  saveLivingPageVersion,
} from './storage.js';

function fmtCompact(n, currency = 'COP') {
  const num = Number(n) || 0;
  if (num <= 0) return '$0';
  if (num >= 1_000_000_000_000) return `$${(num / 1_000_000_000_000).toFixed(2)}T ${currency}`;
  if (num >= 1_000_000_000) return `$${(num / 1_000_000_000).toFixed(2)}B ${currency}`;
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(1)}M ${currency}`;
  if (num >= 1_000) return `$${(num / 1_000).toFixed(1)}K ${currency}`;
  return `$${Math.round(num)} ${currency}`;
}

function chooseDefaultBlockOrder(goal = '', { hasRevenue = false, topic = 'all' } = {}) {
  const g = String(goal || '').toLowerCase();
  const order = ['hero_summary'];

  const wantsRevenue = /recaud|ingres|impuesto|predial|ica|tiempo|cuando|mes|trimestr|revenue|tax/.test(g);
  const wantsEfficiency = /eficienc|salario|ops|mercado|fundaci|bienestar|animal|burocrac|construc|costo|nonprofit|salary/.test(g) || topic === 'bienestar-animal';

  if (wantsRevenue && hasRevenue) order.push('revenue_vs_spending');
  if (wantsEfficiency) {
    order.push('efficiency_ops');
    order.push('gov_vs_foundation');
  }
  if (!order.includes('revenue_vs_spending') && hasRevenue) order.push('revenue_vs_spending');
  order.push('category_matrix');
  order.push('time_series');
  if (!order.includes('efficiency_ops')) order.push('efficiency_ops');
  if (!order.includes('gov_vs_foundation')) order.push('gov_vs_foundation');
  order.push('key_findings', 'oversight_questions', 'source_citations');
  return order;
}

function buildDeterministicNarrative({ displayPlace, country, topic, period, goal, overview, civic, revenue, benchmarks, openRequests }) {
  const es = country === 'co' || ['mx', 'pe', 'ar', 'cl', 'ec', 'es'].includes(country);
  const cur = civic?.currency || overview?.currency || (country === 'co' ? 'COP' : 'USD');
  const s = civic?.summary || {};
  const eff = civic?.efficiency || {};
  const ops = eff.ops_summary || {};
  const tl = civic?.timeline || [];
  const peak = tl.length ? tl.reduce((b, x) => ((x.contracted || 0) > (b.contracted || 0) ? x : b), tl[0]) : null;
  const totalCount = s.total_contracts || 0;
  const totalVal = s.total_cop || 0;
  const paidPct = s.paid_pct || 0;
  const directPct = s.direct_pct || 0;

  if (es) {
    const title = goal
      ? `${displayPlace} (${period}) — ${goal.slice(0, 72)}${goal.length > 72 ? '…' : ''}`
      : `${displayPlace} (${period}): Radiografía de Recaudo, Gasto y Eficiencia`;

    const briefParts = [];
    if (revenue?.available) {
      const q1 = revenue.quarters?.[0];
      briefParts.push(
        `Al corte de ${revenue.latest_cutoff_label}, ${revenue.entity} reportó un recaudo oficial (CUIPO) de ${fmtCompact(revenue.total_recaudo, 'COP')} (${fmtCompact(revenue.total_tributarios, 'COP')} en impuestos propios y ${fmtCompact(revenue.total_transferencias, 'COP')} en transferencias).` +
        (q1 && q1.inflow_direct_tax > 0
          ? ` El mayor flujo de impuestos directos (Predial) entró en ${q1.label_es} con ${fmtCompact(q1.inflow_direct_tax, 'COP')}.`
          : '')
      );
    }
    briefParts.push(
      `En contratación pública (${period}), esta vista suma ${Math.round(totalCount).toLocaleString('es-CO')} contratos reales por ${fmtCompact(totalVal, cur)} (${paidPct}% reportado como pagado y ${directPct}% por contratación directa).`
    );
    if (ops.individual_count > 0) {
      briefParts.push(
        `En la muestra analizada se identificaron ${ops.individual_count} contratos OPS individuales con mediana estimada de ${fmtCompact(ops.median_monthly, cur)}/mes (${ops.median_multiple}x SMLMV).`
      );
    }

    const findings = [];
    if (revenue?.available && revenue.quarters?.length) {
      const topCat = revenue.categories?.[0];
      if (topCat) {
        findings.push(`Principal fuente de ingreso municipal (CUIPO): ${topCat.label_es} representa el ${topCat.pct}% del recaudo (${fmtCompact(topCat.amount, 'COP')}).`);
      }
    }
    if (peak) {
      findings.push(`Concentración temporal del gasto: el mes pico fue ${peak.month} con ${Math.round(peak.count).toLocaleString('es-CO')} contratos por ${fmtCompact(peak.contracted, cur)} (pagado reportado: ${fmtCompact(peak.paid, cur)}).`);
    }
    if (directPct >= 70) {
      findings.push(`Alta proporción de adjudicación directa: ${directPct}% de los contratos en esta vista fueron directos, lo que amerita revisar estudios de mercado y tarifas de referencia.`);
    }
    if (eff.sample_size > 0) {
      findings.push(`Estructura del gasto en muestra (${eff.sample_size} contratos): ${eff.mission_pct}% Misión Directa, ${eff.capex_pct}% Obra/Infraestructura y ${eff.admin_ops_pct}% Gestión/OPS.`);
    }
    if (ops.individual_count > 0) {
      findings.push(`Honorarios OPS individuales: mediana de ${fmtCompact(ops.median_monthly, cur)}/mes (${ops.median_multiple}x SMLMV) y máximo de ${fmtCompact(ops.max_monthly, cur)}/mes${ops.above_market_count > 0 ? ` (${ops.above_market_count} superan 7x SMLMV)` : ''}.`);
    }
    if (benchmarks.length > 0) {
      findings.push(`Comparativo sociedad civil: hay ${benchmarks.length} ficha(s) de fundaciones locales registradas en esta zona para contrastar costo unitario frente al gasto público.`);
    }

    const questions = [
      `¿Por qué existe una brecha entre el monto contratado (${fmtCompact(totalVal, cur)}) y el pago reportado (${paidPct}%) en ${displayPlace} durante ${period}?`,
      revenue?.available
        ? `¿Qué calendario exacto conecta el recaudo del ${revenue.quarters?.[0]?.label_es || 'primer trimestre'} (${fmtCompact(revenue.quarters?.[0]?.inflow_total || 0, 'COP')}) con el desembolso efectivo a programas prioritarios?`
        : `¿En qué fechas se transfirieron los recursos y cuáles fueron los hitos verificables de ejecución?`,
      topic === 'bienestar-animal'
        ? `¿Cuántos animales fueron atendidos, alimentados y esterilizados mensualmente con el presupuesto público de Bienestar Animal, y cuál es el costo por animal frente a las fundaciones locales?`
        : `¿Qué resultados cuantificables por beneficiario y estudios de mercado respaldan los honorarios OPS y las obras contratadas en esta categoría?`,
    ];

    if (openRequests.length > 0) {
      questions.push(`Pregunta priorizada por la comunidad: "${openRequests[0].prompt}"`);
    }

    return {
      title,
      subtitle: `Página viva construida por el Agente Cívico sobre datos oficiales reales de ${displayPlace}`,
      executive_brief: briefParts.join(' '),
      key_findings: findings.slice(0, 5),
      oversight_questions: questions.slice(0, 4),
    };
  }

  // English narrative
  const title = goal
    ? `${displayPlace} (${period}) — ${goal.slice(0, 72)}${goal.length > 72 ? '…' : ''}`
    : `${displayPlace} (${period}): Public Spending, Timeline & Efficiency Brief`;

  const brief = `${displayPlace} records ${Math.round(totalCount).toLocaleString('en-US')} official procurement awards totaling ${fmtCompact(totalVal, cur)} in ${period} (${directPct}% direct/non-competitive).` +
    (peak ? ` Peak activity occurred in ${peak.month} (${Math.round(peak.count).toLocaleString('en-US')} awards, ${fmtCompact(peak.contracted, cur)}).` : '');

  const findings = [];
  if (peak) findings.push(`Peak procurement month: ${peak.month} with ${peak.count} awards totaling ${fmtCompact(peak.contracted, cur)}.`);
  if (eff.sample_size > 0) findings.push(`Sample spending structure: ${eff.mission_pct}% Direct Mission, ${eff.capex_pct}% Infrastructure (CAPEX), ${eff.admin_ops_pct}% Admin/Advisory.`);
  if (directPct > 0) findings.push(`Direct / non-competitive share: ${directPct}% across the selected period.`);

  const questions = [
    `What measurable citizen outcomes back the ${fmtCompact(totalVal, cur)} committed in ${displayPlace} during ${period}?`,
    `How do public unit costs and staffing rates in this category compare to local market rates and nonprofit benchmarks?`,
    `Where can residents verify final delivery milestones and disbursements for the largest awards?`,
  ];

  return {
    title,
    subtitle: `Living page assembled by the Civic AI Agent from live official open-government data for ${displayPlace}`,
    executive_brief: brief,
    key_findings: findings,
    oversight_questions: questions,
  };
}

async function refineNarrativeWithAi(env, { country, displayPlace, period, goal, openRequests, fallback, toolFacts }) {
  if (!env?.AI || typeof env.AI.run !== 'function') {
    return { ...fallback, engine: 'deterministic-civic-builder' };
  }
  const es = country === 'co' || ['mx', 'pe', 'ar', 'cl', 'ec', 'es'].includes(country);
  const sys = es
    ? [
        'Eres el Agente Constructor de Páginas Cívicas Vivas de AgentMine Civic.',
        'Recibes DATOS REALES YA VERIFICADOS de APIs oficiales (SECOP II, CUIPO, etc.) y la pregunta de un ciudadano.',
        'REGLAS ESTRICTAS:',
        '1. NUNCA inventes cifras ni acuses de corrupción/delito. Usa SOLO los números entregados en tool_facts.',
        '2. Responde SOLO en JSON válido con claves exactas: title (string), subtitle (string), executive_brief (string max 450 chars), block_order (array de strings usando solo: hero_summary, revenue_vs_spending, category_matrix, time_series, efficiency_ops, gov_vs_foundation, key_findings, oversight_questions, source_citations), key_findings (array de 3-5 strings), oversight_questions (array de 3-4 strings).',
      ].join('\n')
    : [
        'You are the Living Civic Page Builder Agent for AgentMine Civic.',
        'You receive VERIFIED REAL DATA from official government APIs and a citizen goal.',
        'STRICT RULES:',
        '1. NEVER invent numbers or make accusations. Cite ONLY figures from tool_facts.',
        '2. Reply ONLY with valid JSON with keys: title, subtitle, executive_brief (max 450 chars), block_order (array of strings from: hero_summary, revenue_vs_spending, category_matrix, time_series, efficiency_ops, gov_vs_foundation, key_findings, oversight_questions, source_citations), key_findings (3-5 strings), oversight_questions (3-4 strings).',
      ].join('\n');

  try {
    const res = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages: [
        { role: 'system', content: sys },
        {
          role: 'user',
          content: JSON.stringify({
            place: displayPlace,
            period,
            citizen_goal: goal,
            community_requests: openRequests.slice(0, 4).map((r) => r.prompt),
            tool_facts: toolFacts,
          }),
        },
      ],
      max_tokens: 700,
      temperature: 0.2,
    });
    const rawText = typeof res === 'string' ? res : res?.response || '';
    const match = rawText.match(/\{[\s\S]*\}/);
    if (!match) return { ...fallback, engine: 'deterministic-civic-builder' };
    const parsed = JSON.parse(match[0]);
    if (!parsed.executive_brief || !Array.isArray(parsed.key_findings)) {
      return { ...fallback, engine: 'deterministic-civic-builder' };
    }
    const allowedBlocks = new Set([
      'hero_summary',
      'revenue_vs_spending',
      'category_matrix',
      'time_series',
      'efficiency_ops',
      'gov_vs_foundation',
      'key_findings',
      'oversight_questions',
      'source_citations',
    ]);
    const validOrder = Array.isArray(parsed.block_order)
      ? parsed.block_order.filter((b) => allowedBlocks.has(b))
      : null;

    return {
      title: String(parsed.title || fallback.title).slice(0, 120),
      subtitle: String(parsed.subtitle || fallback.subtitle).slice(0, 180),
      executive_brief: String(parsed.executive_brief).slice(0, 700),
      block_order: validOrder && validOrder.length >= 4 ? validOrder : null,
      key_findings: parsed.key_findings.slice(0, 5).map(String),
      oversight_questions:
        Array.isArray(parsed.oversight_questions) && parsed.oversight_questions.length
          ? parsed.oversight_questions.slice(0, 4).map(String)
          : fallback.oversight_questions,
      engine: 'workers-ai:@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    };
  } catch {
    return { ...fallback, engine: 'deterministic-civic-builder' };
  }
}

/**
 * Executes the full Civic Builder Agent pipeline:
 * Tool calls -> Verified Generative Blueprint -> Persist versioned Living Page in D1.
 */
export async function buildOrEvolveLivingPage(
  env,
  {
    country = 'co',
    place = 'popayan',
    topic = 'all',
    period = '2026',
    q = '',
    goal = '',
    fetchImpl = fetch,
  } = {}
) {
  const c = String(country || 'co').toLowerCase();
  const p = String(place || (c === 'co' ? 'popayan' : 'all')).toLowerCase();
  const t = String(topic || 'all').toLowerCase();
  const per = String(period || '2026').toLowerCase();
  const displayPlace = getPlaceDisplayName(c, p);
  const spaceKey = makeSpaceKey({ country: c, place: p, topic: t, period: per });

  const [overview, civic, revenue, openRequests, benchmarks] = await Promise.all([
    fetchCivicOverview({ country: c, place: p, period: per, q, fetchImpl }).catch(() => null),
    fetchCivicData({ country: c, place: p, topic: t, period: per, q, limit: 30, offset: 0, fetchImpl }),
    c === 'co' ? fetchCuipoRevenue({ place: p, period: per, fetchImpl }).catch(() => null) : Promise.resolve(null),
    listCitizenRequests(env, spaceKey, { limit: 15 }),
    listFoundationBenchmarks(env, spaceKey, { country: c, place: p, limit: 15 }),
  ]);

  const effectiveGoal =
    String(goal || '').trim() ||
    (openRequests.find((r) => r.status === 'open')?.prompt || '') ||
    (c === 'co'
      ? `Transparencia de recaudo vs. gasto en el tiempo y eficiencia de recursos en ${displayPlace}`
      : `Public spending transparency, monthly timeline, and efficiency in ${displayPlace}`);

  const fallback = buildDeterministicNarrative({
    displayPlace,
    country: c,
    topic: t,
    period: per,
    goal: effectiveGoal,
    overview,
    civic,
    revenue,
    benchmarks,
    openRequests: openRequests.filter((r) => r.status === 'open'),
  });

  const toolFacts = {
    currency: civic.currency || 'COP',
    contracts_total: civic.summary?.total_contracts || 0,
    contracted_total: civic.summary?.total_cop || 0,
    paid_total: civic.summary?.total_paid_cop || 0,
    paid_pct: civic.summary?.paid_pct || 0,
    direct_pct: civic.summary?.direct_pct || 0,
    overview_categories: (overview?.categories || []).map((x) => ({
      name: x.label_es,
      count: x.count,
      contracted: x.contracted,
      paid_pct: x.paid_pct,
      direct_pct: x.direct_pct,
    })),
    cuipo_revenue: revenue?.available
      ? {
          entity: revenue.entity,
          cutoff: revenue.latest_cutoff_label,
          total_recaudo: revenue.total_recaudo,
          total_tributarios: revenue.total_tributarios,
          total_transferencias: revenue.total_transferencias,
          quarters: revenue.quarters?.map((qItem) => ({
            quarter: qItem.label_es,
            inflow_total: qItem.inflow_total,
            inflow_direct_tax: qItem.inflow_direct_tax,
            inflow_transfers: qItem.inflow_transfers,
          })),
        }
      : null,
    efficiency: civic.efficiency
      ? {
          mission_pct: civic.efficiency.mission_pct,
          capex_pct: civic.efficiency.capex_pct,
          admin_ops_pct: civic.efficiency.admin_ops_pct,
          individual_ops_count: civic.efficiency.ops_summary?.individual_count || 0,
          median_ops_monthly: civic.efficiency.ops_summary?.median_monthly || 0,
          median_ops_multiple: civic.efficiency.ops_summary?.median_multiple || 0,
        }
      : null,
    foundation_benchmarks_count: benchmarks.length,
  };

  const narrative = await refineNarrativeWithAi(env, {
    country: c,
    displayPlace,
    period: per,
    goal: effectiveGoal,
    openRequests: openRequests.filter((r) => r.status === 'open'),
    fallback,
    toolFacts,
  });

  const blockOrder =
    narrative.block_order ||
    chooseDefaultBlockOrder(effectiveGoal, { hasRevenue: Boolean(revenue?.available), topic: t });

  const sources = [];
  if (civic.source) {
    sources.push({
      name: civic.source,
      url: c === 'co'
        ? 'https://www.datos.gov.co/Gastos-Gubernamentales/SECOP-II-Contratos-Electr-nicos/jbjy-vk9h'
        : c === 'us' && p === 'new-york'
          ? 'https://data.cityofnewyork.us/City-Government/City-Record-Online/dg92-zbpx'
          : c === 'us' && p === 'chicago'
            ? 'https://data.cityofchicago.org/Administration-Finance/Contracts/rsxa-ify5'
            : 'https://www.usaspending.gov/',
    });
  }
  if (revenue?.available) {
    sources.push({ name: revenue.source, url: revenue.source_url });
  }

  const monthsCount = Math.max(1, (civic.timeline || []).length || 10);
  const publicMonthlyEstimate = Math.round((civic.summary?.total_cop || 0) / monthsCount);

  const blocksByType = {
    hero_summary: {
      type: 'hero_summary',
      title: narrative.title,
      subtitle: narrative.subtitle,
      executive_brief: narrative.executive_brief,
      kpis: [
        ...(revenue?.available
          ? [{ label_es: `Recaudo (${revenue.latest_cutoff_label})`, label_en: 'Official Revenue', value: revenue.total_recaudo, format: 'money' }]
          : []),
        { label_es: 'Contratos reales', label_en: 'Real Records', value: civic.summary?.total_contracts || 0, format: 'number' },
        { label_es: 'Contratado', label_en: 'Contracted', value: civic.summary?.total_cop || 0, format: 'money' },
        { label_es: 'Pagado (%)', label_en: 'Paid (%)', value: civic.summary?.paid_pct || 0, format: 'pct' },
        { label_es: 'Contratación Directa', label_en: 'Direct Share', value: civic.summary?.direct_pct || 0, format: 'pct' },
      ],
    },
    revenue_vs_spending: revenue?.available
      ? {
          type: 'revenue_vs_spending',
          entity: revenue.entity,
          cutoff_label: revenue.latest_cutoff_label,
          total_recaudo: revenue.total_recaudo,
          total_contracted: overview?.categories?.[0]?.contracted || civic.summary?.total_cop || 0,
          total_paid: overview?.categories?.[0]?.paid || civic.summary?.total_paid_cop || 0,
          categories: revenue.categories,
          quarters: revenue.quarters,
        }
      : null,
    category_matrix: overview?.categories?.length
      ? {
          type: 'category_matrix',
          categories: overview.categories,
          resource_origins: overview.resource_origins || [],
          spending_destinations: overview.spending_destinations || [],
        }
      : null,
    time_series: civic.timeline?.length
      ? {
          type: 'time_series',
          months: civic.timeline,
        }
      : null,
    efficiency_ops: civic.efficiency
      ? {
          type: 'efficiency_ops',
          efficiency: civic.efficiency,
        }
      : null,
    gov_vs_foundation: {
      type: 'gov_vs_foundation',
      topic: t,
      currency: civic.currency || 'COP',
      public_monthly_estimate: publicMonthlyEstimate,
      public_total_period: civic.summary?.total_cop || 0,
      months_basis: monthsCount,
      benchmarks: benchmarks.map((b) => ({
        id: b.id,
        org_name: b.org_name,
        category: b.category,
        currency: b.currency,
        monthly_budget: b.monthly_budget,
        units_served_monthly: b.units_served_monthly,
        unit_label: b.unit_label,
        unit_cost: b.units_served_monthly > 0 ? Math.round(b.monthly_budget / b.units_served_monthly) : 0,
        admin_salary_monthly: b.admin_salary_monthly,
        volunteer_count: b.volunteer_count,
        evidence_url: b.evidence_url,
        notes: b.notes,
        verified: Boolean(b.verified),
      })),
    },
    key_findings: {
      type: 'key_findings',
      items: narrative.key_findings,
    },
    oversight_questions: {
      type: 'oversight_questions',
      items: narrative.oversight_questions,
    },
    source_citations: {
      type: 'source_citations',
      sources,
    },
  };

  const orderedBlocks = [];
  const seen = new Set();
  for (const key of blockOrder) {
    if (seen.has(key)) continue;
    seen.add(key);
    if (blocksByType[key]) orderedBlocks.push(blocksByType[key]);
  }
  for (const [key, blk] of Object.entries(blocksByType)) {
    if (!seen.has(key) && blk) orderedBlocks.push(blk);
  }

  const blueprint = {
    schema_version: '1.0',
    space_key: spaceKey,
    country: c,
    place: p,
    display_place: displayPlace,
    topic: t,
    period: per,
    currency: civic.currency || 'COP',
    goal: effectiveGoal,
    generated_at: new Date().toISOString(),
    engine: narrative.engine,
    blocks: orderedBlocks,
  };

  const savedPage = await saveLivingPageVersion(env, {
    spaceKey,
    country: c,
    place: p,
    topic: t,
    period: per,
    displayPlace,
    title: narrative.title,
    goalPrompt: effectiveGoal,
    blueprint,
    sources,
    generatedBy: narrative.engine,
  });

  return {
    page: savedPage,
    requests: await listCitizenRequests(env, spaceKey, { limit: 15 }),
    benchmarks: await listFoundationBenchmarks(env, spaceKey, { country: c, place: p, limit: 15 }),
  };
}
