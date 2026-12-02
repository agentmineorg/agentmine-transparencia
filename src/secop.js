/**
 * Live SECOP II (datos.gov.co) client, PII sanitizer, real SoQL aggregations,
 * monthly timeline, and objective civic transparency analyzer.
 * Source: Official Colombia Open Data dataset jbjy-vk9h (SECOP II - Contratos Electrónicos).
 */

import {
  buildMonthlyTimelineFromContracts,
  enrichAndSummarizeEfficiency,
  getDateRangeForPeriod,
} from './analytics.js';

export const SECOP_DATASET_URL = 'https://www.datos.gov.co/resource/jbjy-vk9h.json';

export const LENS_PRESETS = {
  alcaldia_popayan: {
    id: 'alcaldia_popayan',
    label: 'Mayor / City Hall',
    label_es: 'Alcaldía',
    description: 'Contratos recientes firmados por la alcaldía de la ciudad.',
  },
  all: {
    id: 'all',
    label: 'All Agencies',
    label_es: 'Todas las entidades',
    description: 'Todas las entidades públicas contratando en la ciudad.',
  },
  popayan_all: {
    id: 'popayan_all',
    label: 'All Agencies',
    label_es: 'Todas las entidades',
    description: 'Todas las entidades públicas contratando en la ciudad.',
  },
  bienestar_animal: {
    id: 'bienestar_animal',
    label: 'Animal Welfare',
    label_es: 'Bienestar Animal',
    description: 'Contratos de bienestar animal, albergues, refugios, fauna y esterilizaciones.',
  },
  obras_infraestructura: {
    id: 'obras_infraestructura',
    label: 'Infrastructure',
    label_es: 'Obras e Infraestructura',
    description: 'Obra pública, vías, pavimentación, infraestructura y mantenimiento.',
  },
  salud_educacion: {
    id: 'salud_educacion',
    label: 'Health & Education',
    label_es: 'Salud y Educación',
    description: 'Contratos en hospitales, salud pública, colegios y educación.',
  },
};

function sanitizeSoqlLiteral(input) {
  return String(input || '')
    .trim()
    .replace(/['"\\;]/g, '')
    .slice(0, 80);
}

function parseNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Strips any personal IDs or bank account numbers and normalizes a raw SECOP II record
 * into a clean, public, institutional contract object.
 */
export function normalizeSecopContract(raw = {}) {
  const valueCop = parseNum(raw.valor_del_contrato);
  const paidCop = parseNum(raw.valor_pagado);
  const billedCop = parseNum(raw.valor_facturado);
  const advanceCop = parseNum(raw.valor_de_pago_adelantado);
  const pendingPayCop = parseNum(raw.valor_pendiente_de_pago);
  const addedDays = Math.max(0, Math.round(parseNum(raw.dias_adicionados)));

  const modality = String(raw.modalidad_de_contratacion || 'Sin especificar').trim();
  const justification = String(raw.justificacion_modalidad_de || '').trim();
  const objectText = String(raw.objeto_del_contrato || raw.descripcion_del_proceso || 'Sin descripción').trim();
  const secopUrl =
    typeof raw.urlproceso === 'string'
      ? raw.urlproceso
      : raw.urlproceso?.url || '';

  const paidPct = valueCop > 0 ? Math.min(100, Math.round((paidCop / valueCop) * 1000) / 10) : 0;

  return {
    id: String(raw.id_contrato || '').trim(),
    reference: String(raw.referencia_del_contrato || '').trim(),
    entity: String(raw.nombre_entidad || 'Entidad sin nombre').trim(),
    entity_nit: String(raw.nit_entidad || '').trim(),
    city: String(raw.ciudad || '').trim(),
    department: String(raw.departamento || '').trim(),
    country: 'CO',
    currency: 'COP',
    source_name: 'SECOP II (datos.gov.co)',
    status: String(raw.estado_contrato || 'Desconocido').trim(),
    contract_type: String(raw.tipo_de_contrato || 'Sin especificar').trim(),
    modality,
    modality_justification: justification,
    provider: String(raw.proveedor_adjudicado || 'Sin proveedor').trim(),
    provider_is_pyme: String(raw.es_pyme || '').toLowerCase() === 'si',
    object: objectText,
    duration: String(raw.duraci_n_del_contrato || '').trim(),
    signed_at: raw.fecha_de_firma ? String(raw.fecha_de_firma).slice(0, 10) : null,
    ends_at: raw.fecha_de_fin_del_contrato ? String(raw.fecha_de_fin_del_contrato).slice(0, 10) : null,
    added_days: addedDays,
    value_cop: valueCop,
    paid_cop: paidCop,
    billed_cop: billedCop,
    advance_cop: advanceCop,
    pending_payment_cop: pendingPayCop,
    paid_pct: paidPct,
    resource_origin: String(raw.origen_de_los_recursos || '').trim(),
    spending_dest: String(raw.destino_gasto || '').trim(),
    secop_url: secopUrl,
    source_url: secopUrl,
    value: valueCop,
  };
}

/**
 * Computes objective, non-defamatory civic oversight signals ("señales estadísticas de veeduría")
 * so citizens know where to ask informed questions first.
 */
export function analyzeContractSignals(contract, { providerCounts = new Map(), nowMs = Date.now() } = {}) {
  const signals = [];
  let score = 0;

  const isDirect = /directa/i.test(contract.modality);
  if (isDirect && contract.value_cop >= 80_000_000) {
    score += 30;
    signals.push({
      code: 'direct_high_value',
      severity: 'medium',
      label: 'Contratación directa de monto alto',
      detail: `Modalidad "${contract.modality}" por $${Math.round(contract.value_cop).toLocaleString('es-CO')} COP (revisar justificación de idoneidad y precios de referencia).`,
    });
  } else if (isDirect && contract.value_cop > 0) {
    score += 10;
    signals.push({
      code: 'direct_modality',
      severity: 'info',
      label: 'Contratación directa',
      detail: contract.modality_justification || 'Adjudicación directa sin licitación competitiva.',
    });
  }

  if (contract.added_days > 0) {
    const sev = contract.added_days >= 60 ? 'high' : 'medium';
    score += contract.added_days >= 60 ? 30 : 18;
    signals.push({
      code: 'added_days',
      severity: sev,
      label: `Prórroga de ${contract.added_days} día(s)`,
      detail: `Se adicionaron ${contract.added_days} días al plazo original (verificar si hubo adición presupuestal o retraso de ejecución).`,
    });
  }

  if (contract.advance_cop > 0) {
    score += 20;
    signals.push({
      code: 'advance_payment',
      severity: 'medium',
      label: 'Pago adelantado / anticipo',
      detail: `Registra pago adelantado de $${Math.round(contract.advance_cop).toLocaleString('es-CO')} COP (verificar póliza y plan de amortización).`,
    });
  }

  if (contract.value_cop >= 300_000_000) {
    score += 18;
    signals.push({
      code: 'large_budget',
      severity: 'medium',
      label: 'Monto superior a $300M COP',
      detail: 'Contrato de alto impacto presupuestal prioritario para seguimiento ciudadano.',
    });
  }

  if (contract.ends_at) {
    const endMs = Date.parse(contract.ends_at);
    if (Number.isFinite(endMs) && endMs < nowMs && contract.value_cop > 0 && contract.paid_pct < 30 && !/terminado|liquidado|cerrado/i.test(contract.status)) {
      score += 22;
      signals.push({
        code: 'past_end_low_execution',
        severity: 'high',
        label: 'Plazo vencido con bajo pago reportado',
        detail: `Fecha fin ${contract.ends_at}, estado "${contract.status}" y solo ${contract.paid_pct}% pagado registrado en SECOP II.`,
      });
    }
  }

  const provKey = contract.provider.toLowerCase();
  const provCount = providerCounts.get(provKey) || 0;
  if (provCount >= 3 && provKey !== 'sin proveedor') {
    score += 15;
    signals.push({
      code: 'repeat_contractor',
      severity: 'info',
      label: `Contratista recurrente (${provCount} en muestra)`,
      detail: `"${contract.provider}" aparece ${provCount} veces en esta consulta (revisar acumulación de contratos y cumplimiento previo).`,
    });
  }

  const attentionScore = Math.min(100, score);
  const attentionLevel = attentionScore >= 45 ? 'high' : attentionScore >= 20 ? 'medium' : 'normal';

  return {
    ...contract,
    attention_score: attentionScore,
    attention_level: attentionLevel,
    signals,
  };
}

export function computeCivicSummary(analyzedContracts = []) {
  const totalContracts = analyzedContracts.length;
  let totalCop = 0;
  let directCount = 0;
  let directCop = 0;
  let totalAddedDays = 0;
  let highAttentionCount = 0;
  const providerTotals = new Map();

  for (const c of analyzedContracts) {
    totalCop += c.value_cop;
    if (/directa/i.test(c.modality)) {
      directCount += 1;
      directCop += c.value_cop;
    }
    totalAddedDays += c.added_days;
    if (c.attention_level === 'high') highAttentionCount += 1;
    const key = c.provider || 'Sin proveedor';
    const cur = providerTotals.get(key) || { provider: key, count: 0, total_cop: 0 };
    cur.count += 1;
    cur.total_cop += c.value_cop;
    providerTotals.set(key, cur);
  }

  const topProviders = Array.from(providerTotals.values())
    .sort((a, b) => b.total_cop - a.total_cop)
    .slice(0, 6);

  return {
    total_contracts: totalContracts,
    total_cop: totalCop,
    direct_count: directCount,
    direct_pct: totalContracts > 0 ? Math.round((directCount / totalContracts) * 1000) / 10 : 0,
    direct_cop: directCop,
    total_added_days: totalAddedDays,
    high_attention_count: highAttentionCount,
    top_providers: topProviders,
  };
}

function getSecopCityToken(city = 'Popayán') {
  const cleanCity = sanitizeSoqlLiteral(city || 'Popayán').toUpperCase();
  const noAccents = cleanCity.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (noAccents.includes('POPAY')) return 'POPAY';
  if (noAccents.includes('BOGOT')) return 'BOGOT';
  if (noAccents.includes('MEDELL')) return 'MEDELL';
  if (noAccents.includes('CARTAGEN')) return 'CARTAGENA';
  if (noAccents.includes('BARRANQUILL')) return 'BARRANQUILLA';
  return noAccents;
}

function getSecopLensConditions(cityToken) {
  const isAlcaldia =
    cityToken === 'BOGOT'
      ? `(upper(nombre_entidad) like '%ALCALD%BOGOT%' OR upper(nombre_entidad) like '%SECRETARIA DISTRITAL%' OR upper(ciudad) like '%BOGOT%')`
      : cityToken === 'ALL' || cityToken === 'COLOMBIA' || !cityToken
        ? `upper(nombre_entidad) like '%ALCALD%'`
        : `upper(nombre_entidad) like '%ALCALD%${cityToken}%'`;

  const isAnimal = `(upper(objeto_del_contrato) like '%BIENESTAR ANIMAL%' OR upper(objeto_del_contrato) like '%ALBERGUE%ANIMAL%' OR upper(objeto_del_contrato) like '%REFUGIO%ANIMAL%' OR upper(objeto_del_contrato) like '%ESTERILIZ%CANIN%' OR upper(objeto_del_contrato) like '%PERRO%' OR upper(objeto_del_contrato) like '%FAUNA%' OR upper(objeto_del_contrato) like '%VETERINAR%')`;

  const isObras = `(upper(tipo_de_contrato) like '%OBRA%' OR upper(objeto_del_contrato) like '%PAVIMENT%' OR upper(objeto_del_contrato) like '%INFRAESTRUCTURA%' OR upper(objeto_del_contrato) like '%CONSTRUCCI%')`;

  const isSalud = `(upper(nombre_entidad) like '%HOSPITAL%' OR upper(objeto_del_contrato) like '%SALUD%' OR upper(objeto_del_contrato) like '%EDUCACI%' OR upper(objeto_del_contrato) like '%DOCENTE%')`;

  return { isAlcaldia, isAnimal, isObras, isSalud };
}

function buildDateClauses(period) {
  if (!period || period === 'all') return [];
  const { startDate, endDate } = getDateRangeForPeriod(period);
  const out = [];
  if (startDate) out.push(`fecha_de_firma >= '${startDate}T00:00:00'`);
  if (endDate) out.push(`fecha_de_firma < '${endDate}T00:00:00'`);
  return out;
}

export function buildSecopWhereClause({ city = 'Popayán', lens = 'alcaldia_popayan', q = '', period = '' } = {}) {
  const cleanQ = sanitizeSoqlLiteral(q).toUpperCase();
  const clauses = ['fecha_de_firma IS NOT NULL', ...buildDateClauses(period)];
  const cityToken = getSecopCityToken(city);
  const { isAlcaldia, isAnimal, isObras, isSalud } = getSecopLensConditions(cityToken);

  const normalizedLens = lens === 'mayor' || lens === 'alcaldia' ? 'alcaldia_popayan'
    : lens === 'animal_welfare' ? 'bienestar_animal'
    : lens === 'infrastructure' ? 'obras_infraestructura'
    : lens === 'health_education' ? 'salud_educacion'
    : lens;

  if (normalizedLens === 'alcaldia_popayan') {
    clauses.push(isAlcaldia);
  } else if (normalizedLens === 'bienestar_animal') {
    if (cityToken === 'POPAY') {
      clauses.push(`(upper(ciudad) like '%${cityToken}%' OR upper(departamento) = 'CAUCA' OR upper(nombre_entidad) like '%${cityToken}%')`);
    } else if (cityToken && cityToken !== 'ALL' && cityToken !== 'COLOMBIA') {
      clauses.push(`(upper(ciudad) like '%${cityToken}%' OR upper(nombre_entidad) like '%${cityToken}%')`);
    }
    clauses.push(isAnimal);
  } else if (normalizedLens === 'obras_infraestructura') {
    if (cityToken && cityToken !== 'ALL' && cityToken !== 'COLOMBIA') {
      clauses.push(`(upper(ciudad) like '%${cityToken}%' OR upper(nombre_entidad) like '%${cityToken}%')`);
    }
    clauses.push(isObras);
  } else if (normalizedLens === 'salud_educacion') {
    if (cityToken && cityToken !== 'ALL' && cityToken !== 'COLOMBIA') {
      clauses.push(`(upper(ciudad) like '%${cityToken}%' OR upper(nombre_entidad) like '%${cityToken}%')`);
    }
    clauses.push(isSalud);
  } else {
    if (cityToken && cityToken !== 'ALL' && cityToken !== 'COLOMBIA') {
      clauses.push(`(upper(ciudad) like '%${cityToken}%' OR upper(nombre_entidad) like '%${cityToken}%')`);
    }
  }

  if (cleanQ) {
    clauses.push(
      `(upper(objeto_del_contrato) like '%${cleanQ}%' OR upper(descripcion_del_proceso) like '%${cleanQ}%' OR upper(proveedor_adjudicado) like '%${cleanQ}%' OR upper(nombre_entidad) like '%${cleanQ}%')`
    );
  }

  return clauses.join(' AND ');
}

async function fetchSocrataJson(params, { fetchImpl = fetch, timeoutMs = 7000 } = {}) {
  const resp = await fetchImpl(`${SECOP_DATASET_URL}?${params.toString()}`, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'AgentMineCivic/0.3 (+https://civic.agentmine.org)',
    },
    signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(timeoutMs) : undefined,
  });
  if (!resp.ok) {
    throw new Error(`SECOP II (datos.gov.co) respondió HTTP ${resp.status}`);
  }
  return resp.json();
}

export async function fetchSecopContracts({
  city = 'Popayán',
  lens = 'alcaldia_popayan',
  q = '',
  period = '2026',
  limit = 30,
  offset = 0,
  sort = 'date_desc',
  fetchImpl = fetch,
} = {}) {
  const safeLimit = Math.max(1, Math.min(80, Math.round(Number(limit) || 30)));
  const safeOffset = Math.max(0, Math.round(Number(offset) || 0));
  const dateRange = getDateRangeForPeriod(period);
  const where = buildSecopWhereClause({ city, lens, q, period: dateRange.period });
  const order = sort === 'value_desc' ? 'valor_del_contrato DESC' : 'fecha_de_firma DESC';

  const rowsParams = new URLSearchParams({
    $where: where,
    $order: order,
    $limit: String(safeLimit),
    $offset: String(safeOffset),
  });

  const isDirect = `upper(modalidad_de_contratacion) like '%DIRECTA%'`;
  const monthlyParams = new URLSearchParams({
    $select: [
      'date_trunc_ym(fecha_de_firma) as month',
      'count(*) as count',
      'sum(valor_del_contrato) as contracted',
      'sum(valor_pagado) as paid',
      `sum(case(${isDirect}, 1, true, 0)) as direct_count`,
      `sum(case(${isDirect}, valor_del_contrato, true, 0)) as direct_value`,
    ].join(', '),
    $where: where,
    $group: 'month',
    $order: 'month ASC',
    $limit: '120',
  });

  const [rows, monthlyRows] = await Promise.all([
    fetchSocrataJson(rowsParams, { fetchImpl, timeoutMs: 18000 }),
    fetchSocrataJson(monthlyParams, { fetchImpl, timeoutMs: 18000 }).catch(() => null),
  ]);

  const normalized = (Array.isArray(rows) ? rows : []).map(normalizeSecopContract);

  const providerCounts = new Map();
  for (const c of normalized) {
    const k = c.provider.toLowerCase();
    providerCounts.set(k, (providerCounts.get(k) || 0) + 1);
  }

  const analyzed = normalized.map((c) => analyzeContractSignals(c, { providerCounts }));
  if (sort === 'attention_desc') {
    analyzed.sort((a, b) => b.attention_score - a.attention_score || b.value_cop - a.value_cop);
  }

  const { contracts: enriched, efficiency } = enrichAndSummarizeEfficiency(analyzed, { currency: 'COP' });
  const sampleSummary = computeCivicSummary(enriched);

  const hasExactMonthly = Array.isArray(monthlyRows) && monthlyRows.length > 0;
  const timeline = hasExactMonthly
    ? monthlyRows
        .filter((r) => r.month)
        .map((r) => ({
          month: String(r.month).slice(0, 7),
          count: Math.round(parseNum(r.count)),
          contracted: parseNum(r.contracted),
          paid: parseNum(r.paid),
          direct_count: Math.round(parseNum(r.direct_count)),
          direct_value: parseNum(r.direct_value),
        }))
    : buildMonthlyTimelineFromContracts(enriched);

  // Derive exact server-side totals by summing the exact grouped monthly buckets (single scan!)
  const exactTotalCount = hasExactMonthly
    ? timeline.reduce((a, m) => a + m.count, 0)
    : sampleSummary.total_contracts;
  const exactTotalCop = hasExactMonthly
    ? timeline.reduce((a, m) => a + m.contracted, 0)
    : sampleSummary.total_cop;
  const exactTotalPaid = hasExactMonthly
    ? timeline.reduce((a, m) => a + m.paid, 0)
    : enriched.reduce((a, c) => a + c.paid_cop, 0);
  const exactDirectCount = hasExactMonthly
    ? timeline.reduce((a, m) => a + (m.direct_count || 0), 0)
    : sampleSummary.direct_count;
  const exactDirectCop = hasExactMonthly
    ? timeline.reduce((a, m) => a + (m.direct_value || 0), 0)
    : sampleSummary.direct_cop;
  const exactPaidPct = exactTotalCop > 0 ? Math.min(100, Math.round((exactTotalPaid / exactTotalCop) * 1000) / 10) : 0;
  const exactDirectPct = exactTotalCount > 0 ? Math.round((exactDirectCount / exactTotalCount) * 1000) / 10 : 0;

  return {
    source: 'SECOP II — Datos Abiertos Colombia (datos.gov.co/resource/jbjy-vk9h)',
    fetched_at: new Date().toISOString(),
    period: dateRange,
    query: { city, lens, q, period: dateRange.period, limit: safeLimit, offset: safeOffset, sort },
    pagination: {
      limit: safeLimit,
      offset: safeOffset,
      returned: enriched.length,
      total_records: exactTotalCount,
      has_more: safeOffset + enriched.length < exactTotalCount,
    },
    summary: {
      ...sampleSummary,
      is_exact_total: hasExactMonthly,
      sample_count: enriched.length,
      total_contracts: exactTotalCount,
      total_cop: exactTotalCop,
      total_paid_cop: exactTotalPaid,
      paid_pct: exactPaidPct,
      direct_count: exactDirectCount,
      direct_pct: exactDirectPct,
      direct_cop: exactDirectCop,
    },
    timeline: timeline.map(({ month, count, contracted, paid }) => ({ month, count, contracted, paid })),
    efficiency,
    contracts: enriched,
  };
}

/**
 * Single-pass multi-category city overview for Colombia (SECOP II):
 * Returns exact counts, contracted totals, paid totals, % execution, % direct,
 * resource origins, and spending destinations in ONE single Socrata table scan.
 */
export async function fetchSecopOverview({
  city = 'Popayán',
  period = '2026',
  q = '',
  fetchImpl = fetch,
} = {}) {
  const dateRange = getDateRangeForPeriod(period);
  const cityToken = getSecopCityToken(city);
  const cleanQ = sanitizeSoqlLiteral(q).toUpperCase();
  const { isAlcaldia, isAnimal, isObras, isSalud } = getSecopLensConditions(cityToken);

  const clauses = ['fecha_de_firma IS NOT NULL', ...buildDateClauses(dateRange.period)];
  if (cityToken && cityToken !== 'ALL' && cityToken !== 'COLOMBIA') {
    clauses.push(`(upper(ciudad) like '%${cityToken}%' OR upper(nombre_entidad) like '%${cityToken}%')`);
  }
  if (cleanQ) {
    clauses.push(
      `(upper(objeto_del_contrato) like '%${cleanQ}%' OR upper(descripcion_del_proceso) like '%${cleanQ}%' OR upper(proveedor_adjudicado) like '%${cleanQ}%' OR upper(nombre_entidad) like '%${cleanQ}%')`
    );
  }
  const baseWhere = clauses.join(' AND ');
  const isDirect = `upper(modalidad_de_contratacion) like '%DIRECTA%'`;
  const isPropios = `origen_de_los_recursos = 'Recursos Propios'`;
  const isInversion = `destino_gasto = 'Inversión'`;
  const isFunc = `destino_gasto = 'Funcionamiento'`;

  const matrixParams = new URLSearchParams({
    $select: [
      'count(*) as all_count',
      'sum(valor_del_contrato) as all_val',
      'sum(valor_pagado) as all_paid',
      `sum(case(${isDirect}, 1, true, 0)) as all_direct`,

      `sum(case(${isAlcaldia}, 1, true, 0)) as alc_count`,
      `sum(case(${isAlcaldia}, valor_del_contrato, true, 0)) as alc_val`,
      `sum(case(${isAlcaldia}, valor_pagado, true, 0)) as alc_paid`,
      `sum(case(${isAlcaldia} AND ${isDirect}, 1, true, 0)) as alc_direct`,

      `sum(case(${isAnimal}, 1, true, 0)) as ani_count`,
      `sum(case(${isAnimal}, valor_del_contrato, true, 0)) as ani_val`,
      `sum(case(${isAnimal}, valor_pagado, true, 0)) as ani_paid`,
      `sum(case(${isAnimal} AND ${isDirect}, 1, true, 0)) as ani_direct`,

      `sum(case(${isObras}, 1, true, 0)) as obr_count`,
      `sum(case(${isObras}, valor_del_contrato, true, 0)) as obr_val`,
      `sum(case(${isObras}, valor_pagado, true, 0)) as obr_paid`,
      `sum(case(${isObras} AND ${isDirect}, 1, true, 0)) as obr_direct`,

      `sum(case(${isSalud}, 1, true, 0)) as sal_count`,
      `sum(case(${isSalud}, valor_del_contrato, true, 0)) as sal_val`,
      `sum(case(${isSalud}, valor_pagado, true, 0)) as sal_paid`,
      `sum(case(${isSalud} AND ${isDirect}, 1, true, 0)) as sal_direct`,

      `sum(case(${isPropios}, valor_del_contrato, true, 0)) as prop_val`,
      `sum(case(${isPropios}, valor_pagado, true, 0)) as prop_paid`,
      `sum(case(${isInversion}, valor_del_contrato, true, 0)) as inv_val`,
      `sum(case(${isInversion}, valor_pagado, true, 0)) as inv_paid`,
      `sum(case(${isFunc}, valor_del_contrato, true, 0)) as func_val`,
      `sum(case(${isFunc}, valor_pagado, true, 0)) as func_paid`,
    ].join(', '),
    $where: baseWhere,
  });

  const matrixRows = await fetchSocrataJson(matrixParams, { fetchImpl, timeoutMs: 25000 });
  const row = (Array.isArray(matrixRows) && matrixRows[0]) || {};

  const makeCat = (topic, label_es, label_en, prefix) => {
    const count = Math.round(parseNum(row[`${prefix}_count`]));
    const contracted = parseNum(row[`${prefix}_val`]);
    const paid = parseNum(row[`${prefix}_paid`]);
    const directCount = Math.round(parseNum(row[`${prefix}_direct`]));
    return {
      topic,
      label_es,
      label_en,
      count,
      contracted,
      paid,
      paid_pct: contracted > 0 ? Math.min(100, Math.round((paid / contracted) * 1000) / 10) : 0,
      direct_count: directCount,
      direct_pct: count > 0 ? Math.round((directCount / count) * 1000) / 10 : 0,
    };
  };

  const categories = [
    makeCat('all', 'Todo (Ciudad)', 'All Agencies', 'all'),
    makeCat('alcaldia', 'Alcaldía', 'City Hall', 'alc'),
    makeCat('bienestar-animal', 'Bienestar Animal', 'Animal Welfare', 'ani'),
    makeCat('infrastructure', 'Obras', 'Infrastructure', 'obr'),
    makeCat('health', 'Salud y Ed.', 'Health & Ed.', 'sal'),
  ];

  const allVal = parseNum(row.all_val);
  const allPaid = parseNum(row.all_paid);
  const propVal = parseNum(row.prop_val);
  const propPaid = parseNum(row.prop_paid);
  const distVal = Math.max(0, allVal - propVal);
  const distPaid = Math.max(0, allPaid - propPaid);
  const invVal = parseNum(row.inv_val);
  const invPaid = parseNum(row.inv_paid);
  const funcVal = parseNum(row.func_val);
  const funcPaid = parseNum(row.func_paid);

  const resource_origins = [];
  if (propVal > 0) {
    resource_origins.push({
      label: 'Recursos Propios',
      contracted: propVal,
      paid: propPaid,
      paid_pct: Math.min(100, Math.round((propPaid / propVal) * 1000) / 10),
    });
  }
  if (distVal > 0) {
    resource_origins.push({
      label: 'Transferencias / Otros',
      contracted: distVal,
      paid: distPaid,
      paid_pct: Math.min(100, Math.round((distPaid / distVal) * 1000) / 10),
    });
  }

  const spending_destinations = [];
  if (invVal > 0) {
    spending_destinations.push({
      label: 'Inversión',
      contracted: invVal,
      paid: invPaid,
      paid_pct: Math.min(100, Math.round((invPaid / invVal) * 1000) / 10),
    });
  }
  if (funcVal > 0) {
    spending_destinations.push({
      label: 'Funcionamiento',
      contracted: funcVal,
      paid: funcPaid,
      paid_pct: Math.min(100, Math.round((funcPaid / funcVal) * 1000) / 10),
    });
  }

  return {
    source: 'SECOP II — Datos Abiertos Colombia (agregación real SoQL)',
    currency: 'COP',
    period: dateRange,
    fetched_at: new Date().toISOString(),
    categories,
    resource_origins,
    spending_destinations,
  };
}

export async function fetchSecopContractById(contractId, { fetchImpl = fetch } = {}) {
  const cleanId = sanitizeSoqlLiteral(contractId);
  if (!cleanId) return null;
  const params = new URLSearchParams({
    $where: `id_contrato = '${cleanId}'`,
    $limit: '1',
  });
  const resp = await fetchImpl(`${SECOP_DATASET_URL}?${params.toString()}`, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'AgentMineTransparencia/0.1 (+https://transparencia.agentmine.org)',
    },
  });
  if (!resp.ok) throw new Error(`SECOP II respondió HTTP ${resp.status}`);
  const rows = await resp.json();
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return analyzeContractSignals(normalizeSecopContract(rows[0]));
}
