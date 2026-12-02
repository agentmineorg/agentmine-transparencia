/**
 * AgentMine Civic — Global Multi-User Government Data Engine.
 * Routes any jurisdiction/place URL (e.g. /co/popayan, /co/bogota, /us/austin, /mx/all, /global)
 * to live official open-government data adapters:
 *   1. Colombia (/co/...) -> SECOP II (datos.gov.co)
 *   2. United States (/us/...) -> USAspending.gov (US Treasury)
 *   3. Global & 170+ countries (/mx, /br, /pe, /ar, /cl, /ec, /es, /in, /ke, /global...) -> World Bank Open Procurement API
 */

import {
  buildMonthlyTimelineFromContracts,
  enrichAndSummarizeEfficiency,
  getDateRangeForPeriod,
  normalizePeriod,
} from './analytics.js';
import { computeCivicSummary, fetchSecopContracts, fetchSecopOverview } from './secop.js';

export const USASPENDING_SEARCH_URL = 'https://api.usaspending.gov/api/v2/search/spending_by_award/';
export const NYC_CROL_URL = 'https://data.cityofnewyork.us/resource/dg92-zbpx.json';
export const CHICAGO_CONTRACTS_URL = 'https://data.cityofchicago.org/resource/rsxa-ify5.json';
export const WORLDBANK_PROC_URL = 'https://search.worldbank.org/api/v2/procnotices';

export const FEATURED_SPACES = [
  { country: 'co', place: 'popayan', label: 'Popayán', region: 'Colombia', source: 'SECOP II', path: '/co/popayan', lang: 'es' },
  { country: 'co', place: 'bogota', label: 'Bogotá', region: 'Colombia', source: 'SECOP II', path: '/co/bogota', lang: 'es' },
  { country: 'co', place: 'medellin', label: 'Medellín', region: 'Colombia', source: 'SECOP II', path: '/co/medellin', lang: 'es' },
  { country: 'co', place: 'cali', label: 'Cali', region: 'Colombia', source: 'SECOP II', path: '/co/cali', lang: 'es' },
  { country: 'us', place: 'new-york', label: 'New York, NY', region: 'USA', source: 'NYC Open Data', path: '/us/new-york', lang: 'en' },
  { country: 'us', place: 'chicago', label: 'Chicago, IL', region: 'USA', source: 'Chicago Open Data', path: '/us/chicago', lang: 'en' },
  { country: 'mx', place: 'all', label: 'México', region: 'Global', source: 'World Bank', path: '/mx/all', lang: 'es' },
  { country: 'br', place: 'all', label: 'Brasil', region: 'Global', source: 'World Bank', path: '/br/all', lang: 'es' },
  { country: 'global', place: 'all', label: 'Global', region: '170+ Countries', source: 'World Bank', path: '/global', lang: 'en' },
];

export const COUNTRY_META = {
  co: { code: 'CO', name: 'Colombia', lang: 'es', currency: 'COP', source: 'SECOP II (datos.gov.co)' },
  us: { code: 'US', name: 'United States', lang: 'en', currency: 'USD', source: 'USAspending.gov (US Treasury)' },
  mx: { code: 'MX', name: 'México', lang: 'es', currency: 'USD', source: 'World Bank Procurement' },
  br: { code: 'BR', name: 'Brasil', lang: 'es', currency: 'USD', source: 'World Bank Procurement' },
  pe: { code: 'PE', name: 'Perú', lang: 'es', currency: 'USD', source: 'World Bank Procurement' },
  ar: { code: 'AR', name: 'Argentina', lang: 'es', currency: 'USD', source: 'World Bank Procurement' },
  cl: { code: 'CL', name: 'Chile', lang: 'es', currency: 'USD', source: 'World Bank Procurement' },
  ec: { code: 'EC', name: 'Ecuador', lang: 'es', currency: 'USD', source: 'World Bank Procurement' },
  es: { code: 'ES', name: 'España', lang: 'es', currency: 'USD', source: 'World Bank Procurement' },
  in: { code: 'IN', name: 'India', lang: 'en', currency: 'USD', source: 'World Bank Procurement' },
  ke: { code: 'KE', name: 'Kenya', lang: 'en', currency: 'USD', source: 'World Bank Procurement' },
  ng: { code: 'NG', name: 'Nigeria', lang: 'en', currency: 'USD', source: 'World Bank Procurement' },
  ua: { code: 'UA', name: 'Ukraine', lang: 'en', currency: 'USD', source: 'World Bank Procurement' },
  ph: { code: 'PH', name: 'Philippines', lang: 'en', currency: 'USD', source: 'World Bank Procurement' },
  global: { code: 'GLOBAL', name: 'Global', lang: 'en', currency: 'USD', source: 'World Bank Open Procurement' },
};

export const US_PLACES = {
  austin: { city: 'Austin', state: 'TX', label: 'Austin, TX' },
  'new-york': { city: 'New York', state: 'NY', label: 'New York, NY' },
  nyc: { city: 'New York', state: 'NY', label: 'New York, NY' },
  'san-francisco': { city: 'San Francisco', state: 'CA', label: 'San Francisco, CA' },
  'los-angeles': { city: 'Los Angeles', state: 'CA', label: 'Los Angeles, CA' },
  chicago: { city: 'Chicago', state: 'IL', label: 'Chicago, IL' },
  miami: { city: 'Miami', state: 'FL', label: 'Miami, FL' },
  seattle: { city: 'Seattle', state: 'WA', label: 'Seattle, WA' },
  boston: { city: 'Boston', state: 'MA', label: 'Boston, MA' },
  washington: { city: 'Washington', state: 'DC', label: 'Washington, DC' },
  houston: { city: 'Houston', state: 'TX', label: 'Houston, TX' },
  dallas: { city: 'Dallas', state: 'TX', label: 'Dallas, TX' },
  atlanta: { city: 'Atlanta', state: 'GA', label: 'Atlanta, GA' },
  denver: { city: 'Denver', state: 'CO', label: 'Denver, CO' },
  phoenix: { city: 'Phoenix', state: 'AZ', label: 'Phoenix, AZ' },
  texas: { state: 'TX', label: 'Texas' },
  california: { state: 'CA', label: 'California' },
  florida: { state: 'FL', label: 'Florida' },
  federal: { label: 'US Federal' },
  all: { label: 'US Federal' },
};

const CO_CITY_LABELS = {
  popayan: 'Popayán',
  bogota: 'Bogotá',
  medellin: 'Medellín',
  cali: 'Cali',
  barranquilla: 'Barranquilla',
  cartagena: 'Cartagena',
  bucaramanga: 'Bucaramanga',
  pereira: 'Pereira',
  manizales: 'Manizales',
  pasto: 'Pasto',
  neiva: 'Neiva',
  ibague: 'Ibagué',
  cucuta: 'Cúcuta',
  villavicencio: 'Villavicencio',
  'santa-marta': 'Santa Marta',
  armenia: 'Armenia',
  monteria: 'Montería',
  tunja: 'Tunja',
  all: 'Colombia',
};

const TOPIC_MAP = {
  mayor: { lens: 'alcaldia_popayan', keywords: '', label_es: 'Alcaldía', label_en: 'City Hall' },
  alcaldia: { lens: 'alcaldia_popayan', keywords: '', label_es: 'Alcaldía', label_en: 'City Hall' },
  all: { lens: 'all', keywords: '', label_es: 'Todo', label_en: 'All' },
  'animal-welfare': { lens: 'bienestar_animal', keywords: 'animal shelter veterinary', label_es: 'Bienestar Animal', label_en: 'Animal Welfare' },
  'bienestar-animal': { lens: 'bienestar_animal', keywords: 'animal shelter veterinary', label_es: 'Bienestar Animal', label_en: 'Animal Welfare' },
  infrastructure: { lens: 'obras_infraestructura', keywords: 'infrastructure construction road bridge', label_es: 'Obras', label_en: 'Infrastructure' },
  obras: { lens: 'obras_infraestructura', keywords: 'infrastructure construction road bridge', label_es: 'Obras', label_en: 'Infrastructure' },
  health: { lens: 'salud_educacion', keywords: 'health hospital medical education', label_es: 'Salud y Educación', label_en: 'Health & Education' },
  salud: { lens: 'salud_educacion', keywords: 'health hospital medical education', label_es: 'Salud y Educación', label_en: 'Health & Education' },
};

export function slugify(input = '') {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function titleCaseSlug(slug = '') {
  if (!slug || slug === 'all') return 'All';
  return slug
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function getPlaceDisplayName(country, placeSlug) {
  const c = String(country || 'co').toLowerCase();
  const p = slugify(placeSlug || 'all');
  if (c === 'global') return p && p !== 'all' ? titleCaseSlug(p) : 'Global';
  if (c === 'co') return CO_CITY_LABELS[p] || (p === 'all' ? 'Colombia' : titleCaseSlug(p));
  if (c === 'us') return US_PLACES[p]?.label || (p === 'all' ? 'US Federal' : titleCaseSlug(p));
  const cm = COUNTRY_META[c];
  if (!p || p === 'all') return cm?.name || c.toUpperCase();
  return `${titleCaseSlug(p)}, ${cm?.name || c.toUpperCase()}`;
}

export function parseCivicRoute(pathname = '/', searchParams = new URLSearchParams()) {
  const parts = String(pathname || '/')
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .filter(Boolean)
    .map((s) => decodeURIComponent(s));

  const q = (searchParams.get('q') || '').trim();
  const sort = (searchParams.get('sort') || 'date_desc').trim();
  const design = (searchParams.get('design') || '').trim().toLowerCase();
  const themeParam = (searchParams.get('theme') || '').trim().toLowerCase();
  const theme = themeParam === 'light' || themeParam === 'dark' ? themeParam : '';
  const lensParam = (searchParams.get('lens') || '').trim();
  const period = normalizePeriod(searchParams.get('period') || '2026');

  if (parts.length === 0) {
    return {
      isHub: true,
      country: 'co',
      place: 'popayan',
      topic: 'all',
      lens: lensParam || 'all',
      q,
      sort,
      period,
      design,
      theme,
      canonicalPath: '/',
      displayPlace: 'Popayán',
      countryName: 'Colombia',
      lang: 'es',
    };
  }

  const first = slugify(parts[0]);

  // Direct city shortcut like /popayan, /bogota, /austin, /miami
  if (parts.length === 1 && CO_CITY_LABELS[first] && first !== 'all') {
    return {
      redirectTo: `/co/${first}`,
      isHub: false,
      country: 'co',
      place: first,
      topic: 'all',
      lens: lensParam || 'all',
      q,
      sort,
      period,
      design,
      theme,
      canonicalPath: `/co/${first}`,
      displayPlace: CO_CITY_LABELS[first],
      countryName: 'Colombia',
      lang: 'es',
    };
  }
  if (parts.length === 1 && US_PLACES[first] && first !== 'all') {
    return {
      redirectTo: `/us/${first}`,
      isHub: false,
      country: 'us',
      place: first,
      topic: 'all',
      lens: lensParam || 'all',
      q,
      sort,
      period,
      design,
      theme,
      canonicalPath: `/us/${first}`,
      displayPlace: US_PLACES[first].label,
      countryName: 'United States',
      lang: 'en',
    };
  }

  // Country route: /global, /co, /co/popayan, /us/austin/infrastructure, /mx/all
  const isKnownCountry = first === 'global' || Boolean(COUNTRY_META[first]) || /^[a-z]{2}$/.test(first);
  const country = isKnownCountry ? first : 'global';
  const place = isKnownCountry
    ? slugify(parts[1] || (country === 'co' ? 'popayan' : country === 'us' ? 'austin' : 'all'))
    : first;
  const topic = slugify(parts[2] || 'all') || 'all';
  const meta = COUNTRY_META[country] || {
    code: country.toUpperCase(),
    name: country.toUpperCase(),
    lang: 'en',
    currency: 'USD',
    source: 'World Bank Procurement',
  };
  const displayPlace = getPlaceDisplayName(country, place);
  const canonicalPath =
    country === 'global' && place === 'all' && topic === 'all'
      ? '/global'
      : topic && topic !== 'all'
        ? `/${country}/${place}/${topic}`
        : `/${country}/${place}`;

  return {
    isHub: false,
    country,
    place,
    topic,
    lens: lensParam || TOPIC_MAP[topic]?.lens || 'all',
    q,
    sort,
    period,
    design,
    theme,
    canonicalPath,
    displayPlace,
    countryName: meta.name,
    lang: meta.lang,
  };
}

/**
 * Natural-language AI Omni-bar resolver:
 * Maps free-form user input ("Popayán bienestar animal", "Austin infrastructure", "Bogotá", "Mexico water")
 * into a live shareable route + filter.
 */
export function resolveNaturalQuery(rawInput = '') {
  const input = String(rawInput || '').trim();
  if (!input) {
    return { path: '/global', country: 'global', place: 'all', topic: 'all', q: '', label: 'Global' };
  }

  const normalized = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  let detectedTopic = 'all';
  let remainder = normalized;

  if (/bienestar animal|animal|refugio|albergue|perro|mascota/.test(normalized)) {
    detectedTopic = 'bienestar-animal';
    remainder = remainder.replace(/bienestar animal|animal welfare|refugios?|albergues?/g, ' ');
  } else if (/alcaldia|mayor|city hall/.test(normalized)) {
    detectedTopic = 'alcaldia';
    remainder = remainder.replace(/alcaldia de|alcaldia|mayor|city hall/g, ' ');
  } else if (/obra|paviment|infraestructura|infrastructure|roads?|bridge|highway/.test(normalized)) {
    detectedTopic = 'infrastructure';
  } else if (/salud|hospital|educacion|colegio|health|medical|school/.test(normalized)) {
    detectedTopic = 'health';
  }

  // Match known Colombian cities
  for (const [slug, label] of Object.entries(CO_CITY_LABELS)) {
    if (slug === 'all') continue;
    const token = slug.replace(/-/g, ' ');
    if (normalized.includes(token)) {
      const extraQ = remainder.replace(new RegExp(`\\b${token}\\b`, 'g'), '').replace(/\b(de|en|colombia|co)\b/g, '').trim();
      const path = detectedTopic !== 'all' ? `/co/${slug}/${detectedTopic}` : `/co/${slug}`;
      return { path, country: 'co', place: slug, topic: detectedTopic, q: extraQ, label: `${label}, CO` };
    }
  }

  // Match known US cities / states
  for (const [slug, info] of Object.entries(US_PLACES)) {
    if (slug === 'all') continue;
    const token = slug.replace(/-/g, ' ');
    if (normalized.includes(token)) {
      const extraQ = remainder.replace(new RegExp(`\\b${token}\\b`, 'g'), '').replace(/\b(usa|us|united states|tx|ny|ca|fl|il|wa|ma|dc)\b/g, '').trim();
      const path = detectedTopic !== 'all' ? `/us/${slug}/${detectedTopic}` : `/us/${slug}`;
      return { path, country: 'us', place: slug, topic: detectedTopic, q: extraQ, label: info.label };
    }
  }

  // Match countries
  const countryAliases = [
    ['co', /\b(colombia|secop)\b/],
    ['us', /\b(usa|united states|estados unidos|usaspending|federal)\b/],
    ['mx', /\b(mexico|cdmx|monterrey|guadalajara)\b/],
    ['br', /\b(brasil|brazil|sao paulo|rio)\b/],
    ['pe', /\b(peru|lima)\b/],
    ['ar', /\b(argentina|buenos aires)\b/],
    ['cl', /\b(chile|santiago)\b/],
    ['ec', /\b(ecuador|quito|guayaquil)\b/],
    ['es', /\b(espana|spain|madrid|barcelona)\b/],
    ['in', /\b(india|delhi|mumbai)\b/],
    ['ke', /\b(kenya|nairobi)\b/],
    ['ua', /\b(ukraine|ucrania|kyiv)\b/],
  ];

  for (const [code, rx] of countryAliases) {
    if (rx.test(normalized)) {
      const extraQ = normalized.replace(rx, '').replace(/\b(en|in|de|of)\b/g, '').trim();
      const path = code === 'co' ? '/co/all' : code === 'us' ? '/us/federal' : `/${code}/all`;
      return { path, country: code, place: code === 'us' ? 'federal' : 'all', topic: detectedTopic, q: extraQ, label: COUNTRY_META[code].name };
    }
  }

  // If user typed a single word/city name with no country, check global World Bank search with q
  return {
    path: '/global',
    country: 'global',
    place: 'all',
    topic: 'all',
    q: input,
    label: `Global · ${input}`,
  };
}

function analyzeGlobalAwardSignals(contract, { providerCounts = new Map(), largeThreshold = 1_000_000 } = {}) {
  const signals = [];
  let score = 0;

  if (contract.value >= largeThreshold) {
    score += 28;
    signals.push({
      code: 'large_award',
      severity: 'medium',
      label: contract.currency === 'USD' ? 'Major award ($1M+ USD)' : 'High-value award',
      detail: `Award value of $${Math.round(contract.value).toLocaleString('en-US')} ${contract.currency} warrants public deliverable tracking.`,
    });
  } else if (contract.value >= largeThreshold / 4) {
    score += 14;
    signals.push({
      code: 'notable_award',
      severity: 'info',
      label: 'Notable public contract',
      detail: `Public commitment of $${Math.round(contract.value).toLocaleString('en-US')} ${contract.currency}.`,
    });
  }

  if (contract.signed_at && contract.ends_at) {
    const startMs = Date.parse(contract.signed_at);
    const endMs = Date.parse(contract.ends_at);
    if (Number.isFinite(startMs) && Number.isFinite(endMs)) {
      const days = Math.round((endMs - startMs) / 86_400_000);
      if (days > 730) {
        score += 18;
        signals.push({
          code: 'multi_year',
          severity: 'medium',
          label: `Multi-year commitment (${days} days)`,
          detail: `Long duration (${contract.signed_at} to ${contract.ends_at}) — verify annual milestone reviews.`,
        });
      }
    }
  }

  const provKey = (contract.provider || '').toLowerCase();
  const provCount = providerCounts.get(provKey) || 0;
  if (provCount >= 2 && provKey && provKey !== 'open tender / tbd' && provKey !== 'sin proveedor') {
    score += 16;
    signals.push({
      code: 'repeat_vendor',
      severity: 'info',
      label: `Repeat recipient (${provCount} in sample)`,
      detail: `"${contract.provider}" appears ${provCount} times in this query — check cumulative contract value.`,
    });
  }

  if (/direct|sole source|single source/i.test(contract.modality || '')) {
    score += 26;
    signals.push({
      code: 'direct_modality',
      severity: 'medium',
      label: 'Direct / sole-source selection',
      detail: `Selection method: ${contract.modality}. Verify market benchmark and justification.`,
    });
  }

  const attentionScore = Math.min(100, score);
  const attentionLevel = attentionScore >= 45 ? 'high' : attentionScore >= 20 ? 'medium' : 'normal';
  return { ...contract, attention_score: attentionScore, attention_level: attentionLevel, signals };
}

function stripHtml(s = '') {
  return String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function buildSocrataDateClauses(field, period) {
  if (!period || period === 'all') return [];
  const { startDate, endDate } = getDateRangeForPeriod(period);
  const out = [];
  if (startDate) out.push(`${field} >= '${startDate}T00:00:00'`);
  if (endDate) out.push(`${field} < '${endDate}T00:00:00'`);
  return out;
}

async function fetchJsonSafe(url, { fetchImpl = fetch, timeoutMs = 6500, headers = {} } = {}) {
  const resp = await fetchImpl(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'AgentMineCivic/0.3 (+https://civic.agentmine.org)', ...headers },
    signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(timeoutMs) : undefined,
  });
  if (!resp.ok) throw new Error(`Upstream returned HTTP ${resp.status}`);
  return resp.json();
}

export async function fetchNycContracts({ topic = 'all', q = '', period = '2026', limit = 30, offset = 0, sort = 'date_desc', fetchImpl = fetch } = {}) {
  const safeLimit = Math.max(1, Math.min(80, Math.round(Number(limit) || 30)));
  const safeOffset = Math.max(0, Math.round(Number(offset) || 0));
  const dateRange = getDateRangeForPeriod(period);
  const clauses = ["section_name = 'Procurement'", 'contract_amount IS NOT NULL', ...buildSocrataDateClauses('start_date', dateRange.period)];
  const kw = [q, TOPIC_MAP[topic]?.keywords?.split(' ')[0] || ''].filter(Boolean).join(' ').replace(/['"\\;]/g, '').trim().toUpperCase();
  if (kw) {
    clauses.push(`(upper(short_title) like '%${kw}%' OR upper(agency_name) like '%${kw}%' OR upper(vendor_name) like '%${kw}%')`);
  }
  const where = clauses.join(' AND ');
  const order = sort === 'value_desc' ? 'contract_amount DESC' : 'start_date DESC';
  const rowsParams = new URLSearchParams({ $where: where, $order: order, $limit: String(safeLimit), $offset: String(safeOffset) });
  const isDirect = `(upper(selection_method_description) like '%SOLE%' OR upper(selection_method_description) like '%DIRECT%' OR upper(selection_method_description) like '%NEGOTIATED%')`;
  const aggParams = new URLSearchParams({
    $select: `count(*) as total_count, sum(contract_amount) as total_value, sum(case(${isDirect}, 1, true, 0)) as direct_count`,
    $where: where,
  });
  const monthlyParams = new URLSearchParams({
    $select: 'date_trunc_ym(start_date) as month, count(*) as count, sum(contract_amount) as contracted',
    $where: `${where} AND start_date IS NOT NULL`,
    $group: 'month',
    $order: 'month ASC',
    $limit: '60',
  });

  const [rows, aggRows, monthlyRows] = await Promise.all([
    fetchJsonSafe(`${NYC_CROL_URL}?${rowsParams.toString()}`, { fetchImpl, timeoutMs: 8000 }),
    fetchJsonSafe(`${NYC_CROL_URL}?${aggParams.toString()}`, { fetchImpl, timeoutMs: 6500 }).catch(() => null),
    fetchJsonSafe(`${NYC_CROL_URL}?${monthlyParams.toString()}`, { fetchImpl, timeoutMs: 6500 }).catch(() => null),
  ]);

  const normalized = (Array.isArray(rows) ? rows : []).map((r) => {
    const val = Number(r.contract_amount) || 0;
    const reqId = String(r.request_id || r.pin || 'NYC-AWARD');
    const title = String(r.short_title || 'NYC Procurement Award').trim();
    const extra = stripHtml(r.additional_description_1 || '');
    const obj = extra && extra.toLowerCase() !== title.toLowerCase() ? `${title} — ${extra}` : title;
    const url = r.request_id ? `https://a856-cityrecord.nyc.gov/RequestDetail/${encodeURIComponent(r.request_id)}` : 'https://data.cityofnewyork.us/City-Government/City-Record-Online/dg92-zbpx';
    return {
      id: reqId,
      reference: String(r.pin || reqId),
      entity: String(r.agency_name || 'City of New York').trim(),
      city: 'New York',
      department: 'NY',
      country: 'US',
      currency: 'USD',
      source_name: 'NYC Open Data (City Record)',
      status: String(r.type_of_notice_description || 'Award').trim(),
      contract_type: String(r.category_description || 'Municipal Contract').trim(),
      modality: String(r.selection_method_description || 'Municipal Procurement').trim(),
      modality_justification: '',
      provider: String(r.vendor_name || 'See Notice').trim(),
      object: obj,
      duration: 'See notice',
      signed_at: r.start_date ? String(r.start_date).slice(0, 10) : null,
      ends_at: r.end_date ? String(r.end_date).slice(0, 10) : null,
      added_days: 0,
      value: val,
      value_cop: val,
      paid_cop: 0,
      paid_pct: 0,
      secop_url: url,
      source_url: url,
    };
  });
  const providerCounts = new Map();
  for (const c of normalized) {
    const k = c.provider.toLowerCase();
    providerCounts.set(k, (providerCounts.get(k) || 0) + 1);
  }
  const analyzed = normalized.map((c) => analyzeGlobalAwardSignals(c, { providerCounts, largeThreshold: 1_000_000 }));
  if (sort === 'attention_desc') analyzed.sort((a, b) => b.attention_score - a.attention_score || b.value - a.value);
  const { contracts: enriched, efficiency } = enrichAndSummarizeEfficiency(analyzed, { currency: 'USD' });
  const sampleSummary = computeCivicSummary(enriched);
  const agg = Array.isArray(aggRows) && aggRows[0] ? aggRows[0] : null;
  const totalCount = agg ? Math.round(Number(agg.total_count) || 0) : sampleSummary.total_contracts;
  const totalVal = agg ? Number(agg.total_value) || 0 : sampleSummary.total_cop;
  const directCount = agg ? Math.round(Number(agg.direct_count) || 0) : sampleSummary.direct_count;

  const timeline =
    Array.isArray(monthlyRows) && monthlyRows.length
      ? monthlyRows.filter((m) => m.month).map((m) => ({
          month: String(m.month).slice(0, 7),
          count: Math.round(Number(m.count) || 0),
          contracted: Number(m.contracted) || 0,
          paid: 0,
        }))
      : buildMonthlyTimelineFromContracts(enriched);

  return {
    source: 'NYC Open Data — City Record Online Procurement (data.cityofnewyork.us)',
    currency: 'USD',
    period: dateRange,
    fetched_at: new Date().toISOString(),
    pagination: { limit: safeLimit, offset: safeOffset, returned: enriched.length, total_records: totalCount, has_more: safeOffset + enriched.length < totalCount },
    summary: {
      ...sampleSummary,
      is_exact_total: Boolean(agg),
      sample_count: enriched.length,
      total_contracts: totalCount,
      total_cop: totalVal,
      total_paid_cop: 0,
      paid_pct: 0,
      direct_count: directCount,
      direct_pct: totalCount > 0 ? Math.round((directCount / totalCount) * 1000) / 10 : 0,
    },
    timeline,
    efficiency,
    contracts: enriched,
  };
}

export async function fetchNycOverview({ period = '2026', q = '', fetchImpl = fetch } = {}) {
  const dateRange = getDateRangeForPeriod(period);
  const clauses = ["section_name = 'Procurement'", 'contract_amount IS NOT NULL', ...buildSocrataDateClauses('start_date', dateRange.period)];
  const cleanQ = String(q || '').replace(/['"\\;]/g, '').trim().toUpperCase();
  if (cleanQ) clauses.push(`(upper(short_title) like '%${cleanQ}%' OR upper(agency_name) like '%${cleanQ}%' OR upper(vendor_name) like '%${cleanQ}%')`);
  const baseWhere = clauses.join(' AND ');
  const isDirect = `(upper(selection_method_description) like '%SOLE%' OR upper(selection_method_description) like '%DIRECT%' OR upper(selection_method_description) like '%NEGOTIATED%')`;
  const isMayor = `(upper(agency_name) like '%MAYOR%' OR upper(agency_name) like '%ADMIN%' OR upper(agency_name) like '%CITYWIDE%')`;
  const isAnimal = `(upper(short_title) like '%ANIMAL%' OR upper(short_title) like '%VETERINAR%' OR upper(short_title) like '%SHELTER%')`;
  const isInfra = `(upper(short_title) like '%INFRASTRUCT%' OR upper(short_title) like '%CONSTRUCT%' OR upper(short_title) like '%ROAD%' OR upper(short_title) like '%BRIDGE%' OR upper(agency_name) like '%TRANSPORT%' OR upper(agency_name) like '%DESIGN AND CONSTRUCTION%')`;
  const isHealth = `(upper(short_title) like '%HEALTH%' OR upper(short_title) like '%MEDICAL%' OR upper(short_title) like '%SCHOOL%' OR upper(agency_name) like '%HEALTH%' OR upper(agency_name) like '%EDUCATION%')`;

  const params = new URLSearchParams({
    $select: [
      'count(*) as all_count', 'sum(contract_amount) as all_val', `sum(case(${isDirect}, 1, true, 0)) as all_direct`,
      `sum(case(${isMayor}, 1, true, 0)) as alc_count`, `sum(case(${isMayor}, contract_amount, true, 0)) as alc_val`, `sum(case(${isMayor} AND ${isDirect}, 1, true, 0)) as alc_direct`,
      `sum(case(${isAnimal}, 1, true, 0)) as ani_count`, `sum(case(${isAnimal}, contract_amount, true, 0)) as ani_val`, `sum(case(${isAnimal} AND ${isDirect}, 1, true, 0)) as ani_direct`,
      `sum(case(${isInfra}, 1, true, 0)) as obr_count`, `sum(case(${isInfra}, contract_amount, true, 0)) as obr_val`, `sum(case(${isInfra} AND ${isDirect}, 1, true, 0)) as obr_direct`,
      `sum(case(${isHealth}, 1, true, 0)) as sal_count`, `sum(case(${isHealth}, contract_amount, true, 0)) as sal_val`, `sum(case(${isHealth} AND ${isDirect}, 1, true, 0)) as sal_direct`,
    ].join(', '),
    $where: baseWhere,
  });

  const rows = await fetchJsonSafe(`${NYC_CROL_URL}?${params.toString()}`, { fetchImpl, timeoutMs: 8000 });
  const row = (Array.isArray(rows) && rows[0]) || {};
  const makeCat = (topic, label_es, label_en, prefix) => {
    const count = Math.round(Number(row[`${prefix}_count`]) || 0);
    const contracted = Number(row[`${prefix}_val`]) || 0;
    const directCount = Math.round(Number(row[`${prefix}_direct`]) || 0);
    return { topic, label_es, label_en, count, contracted, paid: 0, paid_pct: 0, direct_count: directCount, direct_pct: count > 0 ? Math.round((directCount / count) * 1000) / 10 : 0 };
  };
  return {
    source: 'NYC Open Data — Live SoQL Aggregation',
    currency: 'USD',
    period: dateRange,
    fetched_at: new Date().toISOString(),
    categories: [
      makeCat('all', 'Todo (Ciudad)', 'All Agencies', 'all'),
      makeCat('alcaldia', 'Alcaldía / Admin', 'City / Admin', 'alc'),
      makeCat('bienestar-animal', 'Bienestar Animal', 'Animal Welfare', 'ani'),
      makeCat('infrastructure', 'Obras', 'Infrastructure', 'obr'),
      makeCat('health', 'Salud y Ed.', 'Health & Ed.', 'sal'),
    ],
    resource_origins: [],
    spending_destinations: [],
  };
}

export async function fetchChicagoContracts({ topic = 'all', q = '', period = '2026', limit = 30, offset = 0, sort = 'date_desc', fetchImpl = fetch } = {}) {
  const safeLimit = Math.max(1, Math.min(80, Math.round(Number(limit) || 30)));
  const safeOffset = Math.max(0, Math.round(Number(offset) || 0));
  const dateRange = getDateRangeForPeriod(period);
  const clauses = ['approval_date IS NOT NULL', 'award_amount > 0', ...buildSocrataDateClauses('approval_date', dateRange.period)];
  const kw = [q, TOPIC_MAP[topic]?.keywords?.split(' ')[0] || ''].filter(Boolean).join(' ').replace(/['"\\;]/g, '').trim().toUpperCase();
  if (kw) {
    clauses.push(`(upper(purchase_order_description) like '%${kw}%' OR upper(department) like '%${kw}%' OR upper(vendor_name) like '%${kw}%')`);
  }
  const where = clauses.join(' AND ');
  const order = sort === 'value_desc' ? 'award_amount DESC' : 'approval_date DESC';
  const rowsParams = new URLSearchParams({ $where: where, $order: order, $limit: String(safeLimit), $offset: String(safeOffset) });
  const isDirect = `(upper(contract_type) like '%SOLE%' OR upper(contract_type) like '%DIRECT%' OR upper(contract_type) like '%NON-COMPETITIVE%')`;
  const aggParams = new URLSearchParams({
    $select: `count(*) as total_count, sum(award_amount) as total_value, sum(case(${isDirect}, 1, true, 0)) as direct_count`,
    $where: where,
  });
  const monthlyParams = new URLSearchParams({
    $select: 'date_trunc_ym(approval_date) as month, count(*) as count, sum(award_amount) as contracted',
    $where: where,
    $group: 'month',
    $order: 'month ASC',
    $limit: '60',
  });

  const [rows, aggRows, monthlyRows] = await Promise.all([
    fetchJsonSafe(`${CHICAGO_CONTRACTS_URL}?${rowsParams.toString()}`, { fetchImpl, timeoutMs: 8000 }),
    fetchJsonSafe(`${CHICAGO_CONTRACTS_URL}?${aggParams.toString()}`, { fetchImpl, timeoutMs: 6500 }).catch(() => null),
    fetchJsonSafe(`${CHICAGO_CONTRACTS_URL}?${monthlyParams.toString()}`, { fetchImpl, timeoutMs: 6500 }).catch(() => null),
  ]);

  const normalized = (Array.isArray(rows) ? rows : []).map((r) => {
    const val = Number(r.award_amount) || 0;
    const id = String(r.purchase_order_contract_number || r.specification_number || 'CHI-CONTRACT');
    const url = 'https://data.cityofchicago.org/Administration-Finance/Contracts/rsxa-ify5';
    return {
      id,
      reference: String(r.specification_number || id),
      entity: String(r.department || 'City of Chicago').trim(),
      city: 'Chicago',
      department: 'IL',
      country: 'US',
      currency: 'USD',
      source_name: 'Chicago Open Data',
      status: r.revision_number && Number(r.revision_number) > 0 ? `Amended (Rev ${r.revision_number})` : 'Approved',
      contract_type: String(r.contract_type || 'Municipal Contract').trim(),
      modality: String(r.contract_type || 'City Procurement').trim(),
      modality_justification: '',
      provider: String(r.vendor_name || 'Unknown Vendor').trim(),
      object: String(r.purchase_order_description || r.contract_type || 'Municipal contract').trim(),
      duration: 'See city portal',
      signed_at: r.approval_date ? String(r.approval_date).slice(0, 10) : null,
      ends_at: r.end_date ? String(r.end_date).slice(0, 10) : null,
      added_days: 0,
      value: val,
      value_cop: val,
      paid_cop: 0,
      paid_pct: 0,
      secop_url: url,
      source_url: url,
    };
  });
  const providerCounts = new Map();
  for (const c of normalized) {
    const k = c.provider.toLowerCase();
    providerCounts.set(k, (providerCounts.get(k) || 0) + 1);
  }
  const analyzed = normalized.map((c) => analyzeGlobalAwardSignals(c, { providerCounts, largeThreshold: 1_000_000 }));
  if (sort === 'attention_desc') analyzed.sort((a, b) => b.attention_score - a.attention_score || b.value - a.value);
  const { contracts: enriched, efficiency } = enrichAndSummarizeEfficiency(analyzed, { currency: 'USD' });
  const sampleSummary = computeCivicSummary(enriched);
  const agg = Array.isArray(aggRows) && aggRows[0] ? aggRows[0] : null;
  const totalCount = agg ? Math.round(Number(agg.total_count) || 0) : sampleSummary.total_contracts;
  const totalVal = agg ? Number(agg.total_value) || 0 : sampleSummary.total_cop;
  const directCount = agg ? Math.round(Number(agg.direct_count) || 0) : sampleSummary.direct_count;

  const timeline =
    Array.isArray(monthlyRows) && monthlyRows.length
      ? monthlyRows.filter((m) => m.month).map((m) => ({
          month: String(m.month).slice(0, 7),
          count: Math.round(Number(m.count) || 0),
          contracted: Number(m.contracted) || 0,
          paid: 0,
        }))
      : buildMonthlyTimelineFromContracts(enriched);

  return {
    source: 'City of Chicago Open Data — Municipal Contracts (data.cityofchicago.org)',
    currency: 'USD',
    period: dateRange,
    fetched_at: new Date().toISOString(),
    pagination: { limit: safeLimit, offset: safeOffset, returned: enriched.length, total_records: totalCount, has_more: safeOffset + enriched.length < totalCount },
    summary: {
      ...sampleSummary,
      is_exact_total: Boolean(agg),
      sample_count: enriched.length,
      total_contracts: totalCount,
      total_cop: totalVal,
      total_paid_cop: 0,
      paid_pct: 0,
      direct_count: directCount,
      direct_pct: totalCount > 0 ? Math.round((directCount / totalCount) * 1000) / 10 : 0,
    },
    timeline,
    efficiency,
    contracts: enriched,
  };
}

export async function fetchChicagoOverview({ period = '2026', q = '', fetchImpl = fetch } = {}) {
  const dateRange = getDateRangeForPeriod(period);
  const clauses = ['approval_date IS NOT NULL', 'award_amount > 0', ...buildSocrataDateClauses('approval_date', dateRange.period)];
  const cleanQ = String(q || '').replace(/['"\\;]/g, '').trim().toUpperCase();
  if (cleanQ) clauses.push(`(upper(purchase_order_description) like '%${cleanQ}%' OR upper(department) like '%${cleanQ}%' OR upper(vendor_name) like '%${cleanQ}%')`);
  const baseWhere = clauses.join(' AND ');
  const isDirect = `(upper(contract_type) like '%SOLE%' OR upper(contract_type) like '%DIRECT%')`;
  const isMayor = `(upper(department) like '%MAYOR%' OR upper(department) like '%FINANCE%' OR upper(department) like '%ADMIN%')`;
  const isAnimal = `(upper(purchase_order_description) like '%ANIMAL%' OR upper(department) like '%ANIMAL%' OR upper(purchase_order_description) like '%VETERINAR%')`;
  const isInfra = `(upper(purchase_order_description) like '%CONSTRUCT%' OR upper(purchase_order_description) like '%STREET%' OR upper(department) like '%TRANSPORT%' OR upper(department) like '%WATER%')`;
  const isHealth = `(upper(department) like '%HEALTH%' OR upper(purchase_order_description) like '%MEDICAL%' OR upper(purchase_order_description) like '%EDUCATION%')`;

  const params = new URLSearchParams({
    $select: [
      'count(*) as all_count', 'sum(award_amount) as all_val', `sum(case(${isDirect}, 1, true, 0)) as all_direct`,
      `sum(case(${isMayor}, 1, true, 0)) as alc_count`, `sum(case(${isMayor}, award_amount, true, 0)) as alc_val`, `sum(case(${isMayor} AND ${isDirect}, 1, true, 0)) as alc_direct`,
      `sum(case(${isAnimal}, 1, true, 0)) as ani_count`, `sum(case(${isAnimal}, award_amount, true, 0)) as ani_val`, `sum(case(${isAnimal} AND ${isDirect}, 1, true, 0)) as ani_direct`,
      `sum(case(${isInfra}, 1, true, 0)) as obr_count`, `sum(case(${isInfra}, award_amount, true, 0)) as obr_val`, `sum(case(${isInfra} AND ${isDirect}, 1, true, 0)) as obr_direct`,
      `sum(case(${isHealth}, 1, true, 0)) as sal_count`, `sum(case(${isHealth}, award_amount, true, 0)) as sal_val`, `sum(case(${isHealth} AND ${isDirect}, 1, true, 0)) as sal_direct`,
    ].join(', '),
    $where: baseWhere,
  });

  const rows = await fetchJsonSafe(`${CHICAGO_CONTRACTS_URL}?${params.toString()}`, { fetchImpl, timeoutMs: 8000 });
  const row = (Array.isArray(rows) && rows[0]) || {};
  const makeCat = (topic, label_es, label_en, prefix) => {
    const count = Math.round(Number(row[`${prefix}_count`]) || 0);
    const contracted = Number(row[`${prefix}_val`]) || 0;
    const directCount = Math.round(Number(row[`${prefix}_direct`]) || 0);
    return { topic, label_es, label_en, count, contracted, paid: 0, paid_pct: 0, direct_count: directCount, direct_pct: count > 0 ? Math.round((directCount / count) * 1000) / 10 : 0 };
  };
  return {
    source: 'Chicago Open Data — Live SoQL Aggregation',
    currency: 'USD',
    period: dateRange,
    fetched_at: new Date().toISOString(),
    categories: [
      makeCat('all', 'Todo (Ciudad)', 'All Departments', 'all'),
      makeCat('alcaldia', 'Alcaldía / Admin', 'Mayor / Admin', 'alc'),
      makeCat('bienestar-animal', 'Bienestar Animal', 'Animal Care', 'ani'),
      makeCat('infrastructure', 'Obras', 'Infrastructure', 'obr'),
      makeCat('health', 'Salud y Ed.', 'Health & Ed.', 'sal'),
    ],
    resource_origins: [],
    spending_destinations: [],
  };
}

export async function fetchUsaSpendingContracts({
  place = 'austin',
  topic = 'all',
  q = '',
  period = '2026',
  limit = 30,
  offset = 0,
  sort = 'date_desc',
  fetchImpl = fetch,
} = {}) {
  const slug = slugify(place || 'new-york');
  if (slug === 'new-york' || slug === 'nyc') {
    return fetchNycContracts({ topic, q, period, limit, offset, sort, fetchImpl });
  }
  if (slug === 'chicago') {
    return fetchChicagoContracts({ topic, q, period, limit, offset, sort, fetchImpl });
  }

  const safeLimit = Math.max(1, Math.min(50, Math.round(Number(limit) || 30)));
  const safeOffset = Math.max(0, Math.round(Number(offset) || 0));
  const page = Math.floor(safeOffset / safeLimit) + 1;
  const dateRange = getDateRangeForPeriod(period);
  const placeInfo = US_PLACES[slug] || { city: titleCaseSlug(slug), label: titleCaseSlug(slug) };

  const filters = {
    award_type_codes: ['A', 'B', 'C', 'D'],
    time_period: [
      {
        start_date: dateRange.startDate || '2022-01-01',
        end_date: dateRange.endDate || '2027-12-31',
      },
    ],
  };

  if (placeInfo.city && placeInfo.state) {
    filters.place_of_performance_locations = [{ country: 'USA', city: placeInfo.city, state: placeInfo.state }];
  } else if (placeInfo.state) {
    filters.place_of_performance_locations = [{ country: 'USA', state: placeInfo.state }];
  } else if (slug !== 'all' && slug !== 'federal' && placeInfo.city) {
    filters.place_of_performance_locations = [{ country: 'USA', city: placeInfo.city }];
  }

  const topicKw = TOPIC_MAP[topic]?.keywords || '';
  const combinedQ = [q, topicKw].filter(Boolean).join(' ').trim();
  if (combinedQ) {
    filters.keywords = combinedQ.split(/\s+/).filter((w) => w.length >= 2).slice(0, 5);
  }

  const payload = {
    fields: [
      'Award ID',
      'Recipient Name',
      'Award Amount',
      'Start Date',
      'End Date',
      'Awarding Agency',
      'Description',
      'Place of Performance City Code',
      'Place of Performance State Code',
    ],
    filters,
    limit: safeLimit,
    page,
    sort: sort === 'value_desc' ? 'Award Amount' : 'Start Date',
    order: 'desc',
  };

  const resp = await fetchImpl(USASPENDING_SEARCH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent': 'AgentMineCivic/0.3 (+https://civic.agentmine.org)',
    },
    body: JSON.stringify(payload),
    signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(6500) : undefined,
  });

  if (!resp.ok) {
    throw new Error(`USAspending.gov returned HTTP ${resp.status}`);
  }

  const json = await resp.json();
  const rows = Array.isArray(json?.results) ? json.results : [];

  const normalized = rows.map((r) => {
    const val = Number(r['Award Amount']) || 0;
    const start = r['Start Date'] ? String(r['Start Date']).slice(0, 10) : null;
    const end = r['End Date'] ? String(r['End Date']).slice(0, 10) : null;
    const awardUrl = r.generated_internal_id
      ? `https://www.usaspending.gov/award/${encodeURIComponent(r.generated_internal_id)}`
      : 'https://www.usaspending.gov/search';

    let duration = 'N/A';
    if (start && end) {
      const days = Math.max(1, Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000));
      if (Number.isFinite(days)) duration = `${days} days`;
    }

    return {
      id: String(r['Award ID'] || r.internal_id || 'US-AWARD'),
      reference: String(r['Award ID'] || ''),
      entity: String(r['Awarding Agency'] || 'US Federal Agency').trim(),
      city: placeInfo.city || placeInfo.label || 'USA',
      department: String(r['Place of Performance State Code'] || placeInfo.state || 'USA'),
      country: 'US',
      currency: 'USD',
      source_name: 'USAspending.gov',
      status: 'Active / Awarded',
      contract_type: 'Federal Contract',
      modality: 'Federal Procurement',
      modality_justification: '',
      provider: String(r['Recipient Name'] || 'Unknown Recipient').trim(),
      object: String(r.Description || 'Federal contract award (see USAspending dossier for line-item breakdown).').trim(),
      duration,
      signed_at: start,
      ends_at: end,
      added_days: 0,
      value: val,
      value_cop: val,
      paid_cop: 0,
      paid_pct: 0,
      secop_url: awardUrl,
      source_url: awardUrl,
    };
  });

  const providerCounts = new Map();
  for (const c of normalized) {
    const k = c.provider.toLowerCase();
    providerCounts.set(k, (providerCounts.get(k) || 0) + 1);
  }

  const analyzed = normalized.map((c) => analyzeGlobalAwardSignals(c, { providerCounts, largeThreshold: 1_000_000 }));
  if (sort === 'attention_desc') {
    analyzed.sort((a, b) => b.attention_score - a.attention_score || b.value - a.value);
  }
  const { contracts: enriched, efficiency } = enrichAndSummarizeEfficiency(analyzed, { currency: 'USD' });
  const sampleSummary = computeCivicSummary(enriched);
  const hasNext = Boolean(json?.page_metadata?.hasNext);

  return {
    source: 'USAspending.gov — Official US Treasury Federal Awards',
    currency: 'USD',
    period: dateRange,
    fetched_at: new Date().toISOString(),
    pagination: {
      limit: safeLimit,
      offset: safeOffset,
      returned: enriched.length,
      total_records: hasNext ? safeOffset + enriched.length + 1 : safeOffset + enriched.length,
      has_more: hasNext,
    },
    summary: { ...sampleSummary, is_exact_total: false, sample_count: enriched.length, total_paid_cop: 0, paid_pct: 0 },
    timeline: buildMonthlyTimelineFromContracts(enriched),
    efficiency,
    contracts: enriched,
  };
}

export async function fetchWorldBankContracts({
  country = 'global',
  place = 'all',
  topic = 'all',
  q = '',
  period = '2026',
  limit = 30,
  offset = 0,
  sort = 'date_desc',
  fetchImpl = fetch,
} = {}) {
  const safeLimit = Math.max(1, Math.min(40, Math.round(Number(limit) || 30)));
  const safeOffset = Math.max(0, Math.round(Number(offset) || 0));
  const dateRange = getDateRangeForPeriod(period);
  const params = new URLSearchParams({
    format: 'json',
    rows: String(safeLimit),
    os: String(safeOffset),
  });

  const code = String(country || 'global').toUpperCase();
  if (code !== 'GLOBAL' && /^[A-Z]{2}$/.test(code)) {
    params.set('project_ctry_code', code);
  }

  const terms = [];
  if (place && slugify(place) !== 'all') terms.push(titleCaseSlug(slugify(place)));
  if (TOPIC_MAP[topic]?.keywords) terms.push(TOPIC_MAP[topic].keywords.split(' ')[0]);
  if (q) terms.push(q);
  if (terms.length) params.set('qterm', terms.join(' ').trim());

  const resp = await fetchImpl(`${WORLDBANK_PROC_URL}?${params.toString()}`, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'AgentMineCivic/0.3 (+https://civic.agentmine.org)',
    },
  });

  if (!resp.ok) {
    throw new Error(`World Bank Procurement API returned HTTP ${resp.status}`);
  }

  const json = await resp.json();
  const rows = Array.isArray(json?.procnotices) ? json.procnotices : [];
  const totalCount = Math.round(Number(json?.total) || rows.length);

  const normalized = rows.map((r) => {
    const id = String(r.id || r.bid_reference_no || 'WB-NOTICE');
    const ctry = String(r.project_ctry_name || code || 'Global').trim();
    const org = String(r.contact_organization || r.project_name || `${ctry} Public Agency`).trim();
    const desc = String(r.bid_description || r.project_name || 'Public procurement notice').trim();
    const method = String(r.procurement_method_name || r.notice_type || 'Open Procurement').trim();
    const parsedDate = r.noticedate ? new Date(r.noticedate) : null;
    const signedAt = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString().slice(0, 10) : String(r.noticedate || '');
    const deadline = r.submission_deadline_date ? String(r.submission_deadline_date).slice(0, 10) : null;
    const detailUrl = `https://projects.worldbank.org/en/projects-operations/procurement-detail/${encodeURIComponent(id)}`;

    return {
      id,
      reference: String(r.bid_reference_no || r.project_id || ''),
      entity: org,
      city: ctry,
      department: String(r.project_id || ''),
      country: code,
      currency: 'USD',
      source_name: 'World Bank Open Procurement',
      status: String(r.notice_status || r.notice_type || 'Published').trim(),
      contract_type: String(r.notice_type || 'Procurement Notice').trim(),
      modality: method,
      modality_justification: String(r.project_name || ''),
      provider: String(r.notice_type === 'Contract Award' ? (r.project_name || 'Awarded Vendor') : 'Open Tender / Bidding').trim(),
      object: desc,
      duration: deadline ? `Deadline ${deadline}` : 'See notice',
      signed_at: signedAt || null,
      ends_at: deadline,
      added_days: 0,
      value: 0,
      value_cop: 0,
      paid_cop: 0,
      paid_pct: 0,
      secop_url: detailUrl,
      source_url: detailUrl,
    };
  });

  const providerCounts = new Map();
  const analyzed = normalized.map((c) => analyzeGlobalAwardSignals(c, { providerCounts, largeThreshold: 500_000 }));
  if (sort === 'attention_desc') {
    analyzed.sort((a, b) => b.attention_score - a.attention_score);
  }
  const { contracts: enriched, efficiency } = enrichAndSummarizeEfficiency(analyzed, { currency: 'USD' });
  const sampleSummary = computeCivicSummary(enriched);

  return {
    source: 'World Bank International Public Procurement (170+ Countries)',
    currency: 'USD',
    period: dateRange,
    fetched_at: new Date().toISOString(),
    pagination: { limit: safeLimit, offset: safeOffset, returned: enriched.length, total_records: totalCount, has_more: safeOffset + enriched.length < totalCount },
    summary: { ...sampleSummary, is_exact_total: Boolean(json?.total), sample_count: enriched.length, total_contracts: totalCount, total_paid_cop: 0, paid_pct: 0 },
    timeline: buildMonthlyTimelineFromContracts(enriched),
    efficiency,
    contracts: enriched,
  };
}

export async function fetchCivicData({
  country = 'co',
  place = 'popayan',
  topic = 'all',
  lens = '',
  q = '',
  period = '2026',
  limit = 30,
  offset = 0,
  sort = 'date_desc',
  fetchImpl = fetch,
} = {}) {
  const c = slugify(country || 'co') || 'co';
  const p = slugify(place || (c === 'co' ? 'popayan' : c === 'us' ? 'austin' : 'all'));
  const t = slugify(topic || 'all') || 'all';
  const displayPlace = getPlaceDisplayName(c, p);
  const meta = COUNTRY_META[c] || {
    code: c.toUpperCase(),
    name: c.toUpperCase(),
    lang: 'en',
    currency: 'USD',
    source: 'World Bank Open Procurement',
  };

  let data;
  if (c === 'co') {
    const resolvedLens = lens || TOPIC_MAP[t]?.lens || 'all';
    data = await fetchSecopContracts({
      city: displayPlace,
      lens: resolvedLens,
      q,
      period,
      limit,
      offset,
      sort,
      fetchImpl,
    });
    data.currency = 'COP';
  } else if (c === 'us') {
    data = await fetchUsaSpendingContracts({
      place: p,
      topic: t,
      q,
      period,
      limit,
      offset,
      sort,
      fetchImpl,
    });
  } else {
    data = await fetchWorldBankContracts({
      country: c,
      place: p,
      topic: t,
      q,
      period,
      limit,
      offset,
      sort,
      fetchImpl,
    });
  }

  return {
    space: {
      country: c,
      country_name: meta.name,
      place: p,
      display_place: displayPlace,
      topic: t,
      lang: meta.lang,
      currency: data.currency || meta.currency,
      canonical_path:
        c === 'global' && p === 'all' && t === 'all'
          ? '/global'
          : t !== 'all'
            ? `/${c}/${p}/${t}`
            : `/${c}/${p}`,
    },
    ...data,
  };
}

/**
 * Unified Multi-Category Overview endpoint (/api/overview):
 * Returns the full category comparison matrix (exact counts, contracted, paid %, direct %)
 * for ANY city/country so users see all categories in one table instead of clicking tab-by-tab.
 */
export async function fetchCivicOverview({
  country = 'co',
  place = 'popayan',
  period = '2026',
  q = '',
  fetchImpl = fetch,
} = {}) {
  const c = slugify(country || 'co') || 'co';
  const p = slugify(place || (c === 'co' ? 'popayan' : c === 'us' ? 'new-york' : 'all'));
  const displayPlace = getPlaceDisplayName(c, p);

  if (c === 'co') {
    const ov = await fetchSecopOverview({ city: displayPlace, period, q, fetchImpl });
    return { country: c, place: p, display_place: displayPlace, ...ov };
  }
  if (c === 'us' && (p === 'new-york' || p === 'nyc')) {
    const ov = await fetchNycOverview({ period, q, fetchImpl });
    return { country: c, place: p, display_place: displayPlace, ...ov };
  }
  if (c === 'us' && p === 'chicago') {
    const ov = await fetchChicagoOverview({ period, q, fetchImpl });
    return { country: c, place: p, display_place: displayPlace, ...ov };
  }

  // Universal fallback for other US / Global jurisdictions: summarize top categories in parallel
  const topics = [
    ['all', 'Todo', 'All'],
    ['infrastructure', 'Obras', 'Infrastructure'],
    ['health', 'Salud y Ed.', 'Health & Ed.'],
    ['bienestar-animal', 'Bienestar Animal', 'Animal Welfare'],
  ];
  const results = await Promise.all(
    topics.map(async ([topic, label_es, label_en]) => {
      try {
        const d = await fetchCivicData({ country: c, place: p, topic, period, q, limit: 25, fetchImpl });
        return {
          topic,
          label_es,
          label_en,
          count: d.summary?.total_contracts || 0,
          contracted: d.summary?.total_cop || 0,
          paid: d.summary?.total_paid_cop || 0,
          paid_pct: d.summary?.paid_pct || 0,
          direct_count: d.summary?.direct_count || 0,
          direct_pct: d.summary?.direct_pct || 0,
        };
      } catch {
        return { topic, label_es, label_en, count: 0, contracted: 0, paid: 0, paid_pct: 0, direct_count: 0, direct_pct: 0 };
      }
    })
  );

  return {
    country: c,
    place: p,
    display_place: displayPlace,
    source: COUNTRY_META[c]?.source || 'Global Open Procurement',
    currency: COUNTRY_META[c]?.currency || 'USD',
    period: getDateRangeForPeriod(period),
    fetched_at: new Date().toISOString(),
    categories: results,
    resource_origins: [],
    spending_destinations: [],
  };
}
