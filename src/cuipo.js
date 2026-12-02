/**
 * Official Colombia Municipal Revenue Execution Adapter (CUIPO — Contraloría General / OVCF).
 * Source: datos.gov.co dataset 9axr-9gnb (OVCF - CUIPO - Ejecución de Ingresos).
 * Works for all ~1,100 municipalities and districts of Colombia, returning:
 *   - Revenue breakdown by official category (Direct Taxes / Predial, ICA, Other Indirect Taxes, SGP, Other Transfers, Capital)
 *   - Quarterly cashflow (Q1, Q2, Q3, Q4 deltas computed from cumulative CUIPO cutoffs)
 */

export const CUIPO_REVENUE_URL = 'https://www.datos.gov.co/resource/9axr-9gnb.json';

const CUIPO_ENTITY_MAP = {
  popayan: 'POPAYAN',
  bogota: 'BOGOTA D.C.',
  medellin: 'DISTRITO ESPECIAL DE CIENCIA, TECNOLOGIA E INNOVACION DE MEDELLIN',
  cali: 'SANTIAGO DE CALI',
  barranquilla: 'BARRANQUILLA, DISTRITO ESPECIAL, INDUSTRIAL Y PORTUARIO',
  cartagena: 'CARTAGENA DE INDIAS, DISTRITO TURISTICO Y CULTURAL',
  pasto: 'SAN JUAN DE PASTO',
  bucaramanga: 'BUCARAMANGA',
  pereira: 'PEREIRA',
  manizales: 'MANIZALES',
  neiva: 'NEIVA',
  ibague: 'IBAGUE',
  cucuta: 'SAN JOSE DE CUCUTA',
  villavicencio: 'VILLAVICENCIO',
  'santa-marta': 'DISTRITO TURISTICO, CULTURAL E HISTORICO DE SANTA MARTA',
  armenia: 'ARMENIA',
  monteria: 'MONTERIA',
  tunja: 'TUNJA',
};

const ACCOUNT_CODES = [
  '1',             // Total Ingresos
  '1.1',           // Ingresos Corrientes
  '1.1.01',        // Ingresos Tributarios
  '1.1.01.01',     // Impuestos Directos (Predial, etc.)
  '1.1.01.02',     // Impuestos Indirectos
  '1.1.01.02.200', // Industria y Comercio (ICA)
  '1.1.02',        // Ingresos No Tributarios
  '1.1.02.06',     // Transferencias Corrientes
  '1.1.02.06.001', // Sistema General de Participaciones (SGP)
  '1.2',           // Recursos de Capital
];

function slugifyCity(city = '') {
  return String(city || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function resolveCuipoEntityName(placeOrCity = 'popayan') {
  const slug = slugifyCity(placeOrCity);
  if (CUIPO_ENTITY_MAP[slug]) return CUIPO_ENTITY_MAP[slug];
  return slug.replace(/-/g, ' ').toUpperCase();
}

function resolveCuipoYear(period = '2026') {
  const p = String(period || '2026').trim();
  if (/^20\d{2}$/.test(p)) return p;
  return '2026';
}

function quarterMeta(periodoStr = '') {
  const mm = String(periodoStr).slice(4, 6);
  const yr = String(periodoStr).slice(0, 4);
  if (mm === '03') return { q: 'Q1', label_es: `T1 (Ene–Mar ${yr})`, label_en: `Q1 (Jan–Mar ${yr})` };
  if (mm === '06') return { q: 'Q2', label_es: `T2 (Abr–Jun ${yr})`, label_en: `Q2 (Apr–Jun ${yr})` };
  if (mm === '09') return { q: 'Q3', label_es: `T3 (Jul–Sep ${yr})`, label_en: `Q3 (Jul–Sep ${yr})` };
  if (mm === '12') return { q: 'Q4', label_es: `T4 (Oct–Dic ${yr})`, label_en: `Q4 (Oct–Dec ${yr})` };
  return { q: mm || 'Q', label_es: `${periodoStr}`, label_en: `${periodoStr}` };
}

export async function fetchCuipoRevenue({
  place = 'popayan',
  period = '2026',
  fetchImpl = fetch,
} = {}) {
  const slug = slugifyCity(place);
  if (!slug || slug === 'all' || slug === 'colombia') {
    return { available: false, reason: 'Select a Colombian municipality to inspect municipal CUIPO revenue.' };
  }

  const year = resolveCuipoYear(period);
  const entityName = resolveCuipoEntityName(place);
  const safeEntity = entityName.replace(/['"\\;]/g, '');
  const codesList = ACCOUNT_CODES.map((c) => `'${c}'`).join(',');

  const params = new URLSearchParams({
    $select: 'periodo, nombre_entidad, cuenta, nombre_cuenta, sum(total_recaudo) as total',
    $where: `nombre_entidad = '${safeEntity}' AND periodo >= '${year}0101' AND periodo < '${Number(year) + 1}0101' AND cuenta in(${codesList})`,
    $group: 'periodo, nombre_entidad, cuenta, nombre_cuenta',
    $order: 'periodo ASC, cuenta ASC',
    $limit: '200',
  });

  const resp = await fetchImpl(`${CUIPO_REVENUE_URL}?${params.toString()}`, {
    headers: { Accept: 'application/json', 'User-Agent': 'AgentMineCivic/0.4 (+https://civic.agentmine.org)' },
    signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined,
  });

  if (!resp.ok) {
    throw new Error(`CUIPO (datos.gov.co) returned HTTP ${resp.status}`);
  }

  const rows = await resp.json();
  if (!Array.isArray(rows) || rows.length === 0) {
    return {
      available: false,
      entity: entityName,
      year,
      source: 'CUIPO — Contraloría General (datos.gov.co/resource/9axr-9gnb)',
      source_url: 'https://www.datos.gov.co/resource/9axr-9gnb.json',
      reason: `No se encontraron reportes CUIPO para "${entityName}" en ${year}.`,
    };
  }

  // Group by periodo -> Map(cuenta -> total)
  const byPeriod = new Map();
  for (const r of rows) {
    const per = String(r.periodo || '');
    if (!per) continue;
    if (!byPeriod.has(per)) byPeriod.set(per, new Map());
    const acct = String(r.cuenta || '');
    const val = Number(r.total) || 0;
    // Take max in case duplicate sub-rows appear under the same cuenta
    const prev = byPeriod.get(per).get(acct) || 0;
    byPeriod.get(per).set(acct, Math.max(prev, val));
  }

  const sortedPeriods = Array.from(byPeriod.keys()).sort();
  const quarters = [];
  let prevCum = { total: 0, taxes: 0, direct: 0, ica: 0, indirect: 0, transfers: 0, sgp: 0, capital: 0 };

  for (const per of sortedPeriods) {
    const m = byPeriod.get(per);
    const cum = {
      total: m.get('1') || (m.get('1.1') || 0) + (m.get('1.2') || 0),
      taxes: m.get('1.1.01') || 0,
      direct: m.get('1.1.01.01') || 0,
      indirect: m.get('1.1.01.02') || 0,
      ica: m.get('1.1.01.02.200') || 0,
      non_tax: m.get('1.1.02') || 0,
      transfers: m.get('1.1.02.06') || 0,
      sgp: m.get('1.1.02.06.001') || 0,
      capital: m.get('1.2') || 0,
    };

    const meta = quarterMeta(per);
    quarters.push({
      periodo: per,
      quarter: meta.q,
      label_es: meta.label_es,
      label_en: meta.label_en,
      cumulative_total: cum.total,
      inflow_total: Math.max(0, cum.total - prevCum.total),
      inflow_taxes: Math.max(0, cum.taxes - prevCum.taxes),
      inflow_direct_tax: Math.max(0, cum.direct - prevCum.direct),
      inflow_ica: Math.max(0, cum.ica - prevCum.ica),
      inflow_transfers: Math.max(0, cum.transfers - prevCum.transfers),
      inflow_capital: Math.max(0, cum.capital - prevCum.capital),
    });
    prevCum = cum;
  }

  const latestPeriod = sortedPeriods[sortedPeriods.length - 1];
  const latestMap = byPeriod.get(latestPeriod);
  const totalRevenue = latestMap.get('1') || 0;
  const directTax = latestMap.get('1.1.01.01') || 0;
  const ica = latestMap.get('1.1.01.02.200') || 0;
  const otherIndirect = Math.max(0, (latestMap.get('1.1.01.02') || 0) - ica);
  const sgp = latestMap.get('1.1.02.06.001') || 0;
  const otherTransfers = Math.max(0, (latestMap.get('1.1.02.06') || 0) - sgp);
  const otherNonTax = Math.max(0, (latestMap.get('1.1.02') || 0) - (latestMap.get('1.1.02.06') || 0));
  const capital = latestMap.get('1.2') || 0;

  const pct = (v) => (totalRevenue > 0 ? Math.round((v / totalRevenue) * 1000) / 10 : 0);

  const categories = [
    { code: '1.1.01.01', label_es: 'Impuestos Directos (Predial y otros)', label_en: 'Direct Taxes (Property Tax)', amount: directTax, pct: pct(directTax) },
    { code: '1.1.01.02.200', label_es: 'Industria y Comercio (ICA)', label_en: 'Business & Commerce Tax (ICA)', amount: ica, pct: pct(ica) },
    { code: '1.1.01.02-other', label_es: 'Otros Impuestos Indirectos (Gasolina, Avisos)', label_en: 'Other Indirect Taxes', amount: otherIndirect, pct: pct(otherIndirect) },
    { code: '1.1.02.06.001', label_es: 'Sistema General de Participaciones (SGP Nación)', label_en: 'National Transfers (SGP)', amount: sgp, pct: pct(sgp) },
    { code: '1.1.02.06-other', label_es: 'Otras Transferencias Corrientes', label_en: 'Other Current Transfers', amount: otherTransfers, pct: pct(otherTransfers) },
    { code: '1.1.02-other', label_es: 'Tasas, Multas y No Tributarios', label_en: 'Fees, Fines & Non-Tax', amount: otherNonTax, pct: pct(otherNonTax) },
    { code: '1.2', label_es: 'Recursos de Capital (Créditos / Balance)', label_en: 'Capital Resources', amount: capital, pct: pct(capital) },
  ].filter((c) => c.amount > 0).sort((a, b) => b.amount - a.amount);

  return {
    available: true,
    entity: rows[0]?.nombre_entidad || entityName,
    year,
    latest_cutoff: latestPeriod,
    latest_cutoff_label: quarterMeta(latestPeriod).label_es,
    currency: 'COP',
    total_recaudo: totalRevenue,
    total_tributarios: latestMap.get('1.1.01') || 0,
    total_transferencias: latestMap.get('1.1.02.06') || 0,
    total_capital: capital,
    categories,
    quarters,
    source: 'OVCF - CUIPO Ejecución de Ingresos (Contraloría General / datos.gov.co)',
    source_url: 'https://www.datos.gov.co/Gastos-Gubernamentales/OVCF-CUIPO-Ejecucion-de-Ingresos/9axr-9gnb',
  };
}
