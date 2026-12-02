/**
 * Universal Civic Efficiency, Time-Window, and OPS Compensation Analyzer.
 * Works across any city/country (Colombia COP/SMLMV, USA USD, Global USD).
 * Produces objective, verifiable spending breakdowns ("Obra / CAPEX" vs "Misión Directa" vs "Gestión / OPS")
 * and market-band comparisons for individual service contracts without accusing any person or party.
 */

export const CO_SMLMV_BY_YEAR = {
  2024: 1_300_000,
  2025: 1_423_500,
  2026: 1_423_500, // Conservative statutory baseline; updated when official decree changes
};

export const US_MONTHLY_MEDIAN_USD = 5_200; // Approx. BLS median full-time monthly earnings benchmark

export const VALID_PERIODS = ['2026', '2025', '2024', 'last12m', 'all'];

export function normalizePeriod(period = '2026') {
  const p = String(period || '2026').trim().toLowerCase();
  if (VALID_PERIODS.includes(p)) return p;
  if (/^20\d{2}$/.test(p)) return p;
  return '2026';
}

/**
 * Resolves a period selector into ISO start/end dates [startDate, endDateExclusive).
 */
export function getDateRangeForPeriod(period = '2026', now = new Date()) {
  const p = normalizePeriod(period);
  if (p === 'all') {
    return { period: 'all', startDate: null, endDate: null, label_es: 'Histórico', label_en: 'All Time' };
  }
  if (p === 'last12m') {
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    const start = new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth(), 1));
    return {
      period: 'last12m',
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
      label_es: 'Últimos 12 meses',
      label_en: 'Last 12 Months',
    };
  }
  const yr = Number(p);
  if (Number.isFinite(yr) && yr >= 2015 && yr <= 2035) {
    return {
      period: String(yr),
      startDate: `${yr}-01-01`,
      endDate: `${yr + 1}-01-01`,
      label_es: `Año ${yr}`,
      label_en: `Year ${yr}`,
    };
  }
  return { period: '2026', startDate: '2026-01-01', endDate: '2027-01-01', label_es: 'Año 2026', label_en: 'Year 2026' };
}

/**
 * Parses contract duration into approximate months from either the duration text
 * (e.g. "85 Dia(s)", "11 Mes(es)", "1 Año(s)", "180 days") or signed_at -> ends_at dates.
 */
export function parseDurationMonths(contract = {}) {
  const dur = String(contract.duration || '').trim().toLowerCase();
  if (dur) {
    const numMatch = dur.match(/(\d+(?:[.,]\d+)?)/);
    if (numMatch) {
      const n = Number(numMatch[1].replace(',', '.'));
      if (Number.isFinite(n) && n > 0) {
        if (/mes|month/.test(dur)) return Math.round(n * 100) / 100;
        if (/a[nñ]o|year/.test(dur)) return Math.round(n * 12 * 100) / 100;
        if (/sem|week/.test(dur)) return Math.round((n / 4.345) * 100) / 100;
        if (/d[ií]a|day/.test(dur)) return Math.round((n / 30) * 100) / 100;
      }
    }
  }

  if (contract.signed_at && contract.ends_at) {
    const startMs = Date.parse(contract.signed_at);
    const endMs = Date.parse(contract.ends_at);
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs) {
      const days = (endMs - startMs) / 86_400_000;
      if (days >= 7 && days <= 3650) {
        return Math.round((days / 30) * 100) / 100;
      }
    }
  }

  return null;
}

const ORG_PROVIDER_RX =
  /\b(s\.?a\.?s\.?|s\.?a\.?|ltda|limitada|inc\.?|llc|corp\.?|corporation|company|co\.|fundaci[oó]n|corporaci[oó]n|asociaci[oó]n|consorcio|uni[oó]n temporal|cooperativa|empresa|constructora|ingenier[ií]a|inmobiliaria|hospital|cl[ií]nica|ips|ese|universidad|instituto|centro|grupo|servicios|soluciones|comercializadora|distribuidora|droguer[ií]a|farmacia|ferreter[ií]a|laboratorio|agencia|federaci[oó]n|iglesia|junta|municipio|alcald[ií]a|gobernaci[oó]n|banco|seguros|telecom|energi[aá]|acueducto|veterinaria|foundation|association|university|partners|systems|technologies|consulting|builders|medical|health)\b/i;

export function isLikelyOrganization(providerName = '') {
  const p = String(providerName || '').trim();
  if (!p || /sin proveedor|unknown|open tender|see notice/i.test(p)) return true;
  if (ORG_PROVIDER_RX.test(p)) return true;
  if (/\d{3,}/.test(p)) return true; // NITs, numbered consortiums, etc.
  return false;
}

const CAPEX_RX =
  /\b(obra p[uú]blica|construcci[oó]n|paviment|adecuaci[oó]n|remodelaci[oó]n|infraestructura|mejoramiento vial|rehabilitaci[oó]n vial|alcantarillado|acueducto|puente|edificaci[oó]n|mantenimiento de infraestructura|mantenimiento locativo|construction|paving|bridge|highway|renovation|building)\b/i;

const MISSION_RX =
  /\b(alimento|concentrado|medicament|vacun|esteriliz|veterinari|albergue|refugio|fauna|quir[uú]rg|insumos m[eé]dic|equipos m[eé]dic|dotaci[oó]n|suministro|compraventa|alimentaci[oó]n escolar|pae|raciones|ambulancia|hospitaliz|docente|maestro|atenci[oó]n integral|jornadas de|kit escolar|transporte escolar|medical supplies|food|shelter|animal care|vaccine|equipment|supplies|textbook|clinical)\b/i;

const ADMIN_OPS_RX =
  /\b(apoyo a la gesti[oó]n|apoyo administrativo|apoyo log[ií]stico|apoyo t[eé]cnico|apoyo jur[ií]dico|asesor[ií]a|consultor[ií]a|comunicaciones|prensa|redes sociales|publicidad|interventor[ií]a|supervisi[oó]n administrativa|servicios profesionales|servicios de apoyo|formulaci[oó]n de|plan de manejo|papeler[ií]a|vi[aá]ticos|eventos|protocolo|management support|consulting|advisory|communications|administrative|legal services|staffing)\b/i;

/**
 * Classifies a contract into 3 objective spending buckets:
 *  - capex: Construction & physical infrastructure
 *  - mission: Direct citizen/beneficiary supplies, clinical care, food, education, operations
 *  - admin_ops: Administrative support, management OPS, consulting, communications
 */
export function classifySpendingBucket(contract = {}) {
  const type = String(contract.contract_type || '').toLowerCase();
  const obj = String(contract.object || '').toLowerCase();
  const combined = `${type} ${obj}`;

  if (/\bobra\b/.test(type) || CAPEX_RX.test(obj)) {
    return {
      bucket: 'capex',
      label_es: 'Obra / Infraestructura',
      label_en: 'Infrastructure (CAPEX)',
    };
  }

  if (/\b(suministro|compraventa)\b/.test(type)) {
    return {
      bucket: 'mission',
      label_es: 'Misión Directa / Insumos',
      label_en: 'Direct Mission / Supplies',
    };
  }

  const hasMission = MISSION_RX.test(obj);
  const hasAdmin = ADMIN_OPS_RX.test(obj);

  // If it explicitly mentions direct mission delivery (e.g. food, vaccines, veterinary clinical care)
  // and does NOT primarily say "apoyo a la gestión / asesoría / formulación", classify as mission.
  if (hasMission && !/\b(apoyo a la gesti[oó]n|asesor[ií]a|formulaci[oó]n|comunicaciones)\b/i.test(obj)) {
    return {
      bucket: 'mission',
      label_es: 'Misión Directa / Insumos',
      label_en: 'Direct Mission / Supplies',
    };
  }

  if (hasAdmin || /\b(prestaci[oó]n de servicios|consultor[ií]a)\b/.test(type) || /direct|sole/i.test(contract.modality || '')) {
    return {
      bucket: 'admin_ops',
      label_es: 'Gestión / OPS / Asesoría',
      label_en: 'Admin / Staffing / Advisory',
    };
  }

  if (hasMission || /inversi[oó]n/i.test(contract.spending_dest || '')) {
    return {
      bucket: 'mission',
      label_es: 'Misión Directa / Insumos',
      label_en: 'Direct Mission / Supplies',
    };
  }

  return {
    bucket: 'admin_ops',
    label_es: 'Gestión / OPS / Asesoría',
    label_en: 'Admin / Staffing / Advisory',
  };
}

/**
 * Estimates monthly compensation & market benchmark band for individual service/OPS contracts.
 * Distinguishes individual contractors (persona natural) from corporate operators (persona jurídica).
 */
export function analyzeOpsCompensation(contract = {}) {
  const value = Number(contract.value ?? contract.value_cop) || 0;
  const currency = contract.currency || 'COP';
  const type = String(contract.contract_type || '').toLowerCase();
  const obj = String(contract.object || '').toLowerCase();
  const isServiceContract =
    /prestaci[oó]n de servicios|consultor|service|advisory|staffing/i.test(type) ||
    /prestar (los )?servicios profesionales|apoyo a la gesti[oó]n|servicios de apoyo/i.test(obj);

  const months = parseDurationMonths(contract);
  const isOrg = isLikelyOrganization(contract.provider);
  const monthlyRate = value > 0 && months && months >= 0.4 ? Math.round(value / months) : null;

  // Individual OPS heuristic: service contract + non-organization name + plausible individual monthly rate
  const maxPlausibleIndividual = currency === 'COP' ? 45_000_000 : 35_000;
  const isIndividualOps = Boolean(
    isServiceContract && !isOrg && monthlyRate !== null && monthlyRate > 0 && monthlyRate <= maxPlausibleIndividual
  );

  let referenceUnit = null;
  let referenceMultiple = null;
  let marketBand = null;
  let marketFlag = false;

  if (isIndividualOps && monthlyRate) {
    if (currency === 'COP') {
      const year = contract.signed_at ? Number(String(contract.signed_at).slice(0, 4)) : 2026;
      const smlmv = CO_SMLMV_BY_YEAR[year] || CO_SMLMV_BY_YEAR[2026];
      referenceUnit = 'SMLMV';
      referenceMultiple = Math.round((monthlyRate / smlmv) * 10) / 10;
      if (referenceMultiple > 7) {
        marketBand = { code: 'above_market', label_es: 'Alto honorario (>7 SMLMV)', label_en: 'High rate (>7x min wage)' };
        marketFlag = true;
      } else if (referenceMultiple > 4) {
        marketBand = { code: 'senior', label_es: 'Profesional senior (4–7 SMLMV)', label_en: 'Senior rate (4–7x min wage)' };
      } else if (referenceMultiple > 2) {
        marketBand = { code: 'mid', label_es: 'Técnico / Profesional (2–4 SMLMV)', label_en: 'Mid-level (2–4x min wage)' };
      } else {
        marketBand = { code: 'entry', label_es: 'Operativo / Auxiliar (≤2 SMLMV)', label_en: 'Entry / Ops (≤2x min wage)' };
      }
    } else {
      referenceUnit = 'US_MEDIAN';
      referenceMultiple = Math.round((monthlyRate / US_MONTHLY_MEDIAN_USD) * 10) / 10;
      if (referenceMultiple > 3) {
        marketBand = { code: 'above_market', label_es: 'Tarifa alta (>3x mediana)', label_en: 'High rate (>3x median)' };
        marketFlag = true;
      } else if (referenceMultiple > 1.5) {
        marketBand = { code: 'senior', label_es: 'Tarifa senior (1.5–3x)', label_en: 'Senior rate (1.5–3x)' };
      } else {
        marketBand = { code: 'mid', label_es: 'Tarifa estándar', label_en: 'Standard market band' };
      }
    }
  }

  return {
    duration_months: months,
    monthly_rate: monthlyRate,
    is_service_contract: isServiceContract,
    is_individual_ops: isIndividualOps,
    is_organization: isOrg,
    reference_unit: referenceUnit,
    reference_multiple: referenceMultiple,
    market_band: marketBand,
    market_flag: marketFlag,
  };
}

/**
 * Enriches an array of analyzed contracts with spending bucket and compensation metrics,
 * and computes a full efficiency summary for the sample.
 */
export function enrichAndSummarizeEfficiency(contracts = [], { currency = 'COP' } = {}) {
  const buckets = {
    capex: { key: 'capex', label_es: 'Obra / Infraestructura', label_en: 'Infrastructure (CAPEX)', count: 0, total: 0, pct: 0 },
    mission: { key: 'mission', label_es: 'Misión Directa / Insumos', label_en: 'Direct Mission', count: 0, total: 0, pct: 0 },
    admin_ops: { key: 'admin_ops', label_es: 'Gestión / OPS / Asesoría', label_en: 'Admin / OPS', count: 0, total: 0, pct: 0 },
  };

  const individualOps = [];
  let grandTotal = 0;

  const enriched = contracts.map((c) => {
    const val = Number(c.value ?? c.value_cop) || 0;
    const bucketInfo = classifySpendingBucket(c);
    const comp = analyzeOpsCompensation(c);

    grandTotal += val;
    const b = buckets[bucketInfo.bucket];
    b.count += 1;
    b.total += val;

    if (comp.is_individual_ops && comp.monthly_rate) {
      individualOps.push({
        id: c.id,
        entity: c.entity,
        provider: c.provider,
        object: String(c.object || '').slice(0, 120),
        monthly_rate: comp.monthly_rate,
        duration_months: comp.duration_months,
        total_value: val,
        reference_multiple: comp.reference_multiple,
        reference_unit: comp.reference_unit,
        market_band: comp.market_band,
        market_flag: comp.market_flag,
        bucket: bucketInfo.bucket,
      });
    }

    return {
      ...c,
      spending_bucket: bucketInfo.bucket,
      spending_bucket_label_es: bucketInfo.label_es,
      spending_bucket_label_en: bucketInfo.label_en,
      duration_months: comp.duration_months,
      monthly_rate: comp.monthly_rate,
      is_individual_ops: comp.is_individual_ops,
      reference_multiple: comp.reference_multiple,
      reference_unit: comp.reference_unit,
      market_band: comp.market_band,
    };
  });

  for (const b of Object.values(buckets)) {
    b.pct = grandTotal > 0 ? Math.round((b.total / grandTotal) * 1000) / 10 : 0;
  }

  individualOps.sort((a, b) => b.monthly_rate - a.monthly_rate);
  const rates = individualOps.map((x) => x.monthly_rate).sort((a, b) => a - b);
  const medianMonthly =
    rates.length === 0
      ? 0
      : rates.length % 2 === 1
        ? rates[(rates.length - 1) / 2]
        : Math.round((rates[rates.length / 2 - 1] + rates[rates.length / 2]) / 2);
  const avgMonthly = rates.length > 0 ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length) : 0;
  const maxMonthly = rates.length > 0 ? rates[rates.length - 1] : 0;
  const aboveMarketCount = individualOps.filter((x) => x.market_flag).length;

  const smlmvRef = CO_SMLMV_BY_YEAR[2026];
  const medianMultiple =
    medianMonthly > 0
      ? Math.round((medianMonthly / (currency === 'COP' ? smlmvRef : US_MONTHLY_MEDIAN_USD)) * 10) / 10
      : 0;

  return {
    contracts: enriched,
    efficiency: {
      currency,
      sample_size: enriched.length,
      sample_total: grandTotal,
      buckets: [buckets.mission, buckets.capex, buckets.admin_ops],
      mission_pct: buckets.mission.pct,
      capex_pct: buckets.capex.pct,
      admin_ops_pct: buckets.admin_ops.pct,
      ops_summary: {
        individual_count: individualOps.length,
        median_monthly: medianMonthly,
        avg_monthly: avgMonthly,
        max_monthly: maxMonthly,
        median_multiple: medianMultiple,
        reference_unit: currency === 'COP' ? 'SMLMV' : 'US_MEDIAN',
        reference_value: currency === 'COP' ? smlmvRef : US_MONTHLY_MEDIAN_USD,
        above_market_count: aboveMarketCount,
        top_individual_ops: individualOps.slice(0, 6),
      },
    },
  };
}

/**
 * Builds a monthly timeline from raw contract rows (fallback when an upstream API
 * does not expose server-side GROUP BY month, e.g. World Bank).
 */
export function buildMonthlyTimelineFromContracts(contracts = []) {
  const byMonth = new Map();
  for (const c of contracts) {
    if (!c.signed_at || c.signed_at.length < 7) continue;
    const month = c.signed_at.slice(0, 7);
    const cur = byMonth.get(month) || { month, count: 0, contracted: 0, paid: 0 };
    cur.count += 1;
    cur.contracted += Number(c.value ?? c.value_cop) || 0;
    cur.paid += Number(c.paid_cop) || 0;
    byMonth.set(month, cur);
  }
  return Array.from(byMonth.values()).sort((a, b) => a.month.localeCompare(b.month));
}
