/**
 * Live SECOP II (datos.gov.co) client, PII sanitizer, and objective civic transparency analyzer.
 * Source: Official Colombia Open Data dataset jbjy-vk9h (SECOP II - Contratos Electrónicos).
 */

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

export function buildSecopWhereClause({ city = 'Popayán', lens = 'alcaldia_popayan', q = '' } = {}) {
  const cleanCity = sanitizeSoqlLiteral(city || 'Popayán').toUpperCase();
  const cleanQ = sanitizeSoqlLiteral(q).toUpperCase();
  const clauses = ['fecha_de_firma IS NOT NULL'];

  // Normalize accents for reliable Colombian city matching in SECOP II
  const noAccents = cleanCity.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const cityToken = noAccents.includes('POPAY')
    ? 'POPAY'
    : noAccents.includes('BOGOT')
      ? 'BOGOT'
      : noAccents.includes('MEDELL')
        ? 'MEDELL'
        : noAccents.includes('CARTAGEN')
          ? 'CARTAGENA'
          : noAccents.includes('BARRANQUILL')
            ? 'BARRANQUILLA'
            : noAccents;

  const normalizedLens = lens === 'mayor' || lens === 'alcaldia' ? 'alcaldia_popayan'
    : lens === 'animal_welfare' ? 'bienestar_animal'
    : lens === 'infrastructure' ? 'obras_infraestructura'
    : lens === 'health_education' ? 'salud_educacion'
    : lens;

  if (normalizedLens === 'alcaldia_popayan') {
    if (cityToken === 'BOGOT') {
      clauses.push(`(upper(nombre_entidad) like '%ALCALD%BOGOT%' OR upper(nombre_entidad) like '%SECRETARIA DISTRITAL%' OR upper(ciudad) like '%BOGOT%')`);
    } else if (cityToken === 'ALL' || cityToken === 'COLOMBIA' || !cityToken) {
      clauses.push(`upper(nombre_entidad) like '%ALCALD%'`);
    } else {
      clauses.push(`upper(nombre_entidad) like '%ALCALD%${cityToken}%'`);
    }
  } else if (normalizedLens === 'bienestar_animal') {
    if (cityToken === 'POPAY') {
      clauses.push(`(upper(ciudad) like '%${cityToken}%' OR upper(departamento) = 'CAUCA' OR upper(nombre_entidad) like '%${cityToken}%')`);
    } else if (cityToken && cityToken !== 'ALL' && cityToken !== 'COLOMBIA') {
      clauses.push(`(upper(ciudad) like '%${cityToken}%' OR upper(nombre_entidad) like '%${cityToken}%')`);
    }
    clauses.push(
      `(upper(objeto_del_contrato) like '%BIENESTAR ANIMAL%' OR upper(objeto_del_contrato) like '%ALBERGUE%ANIMAL%' OR upper(objeto_del_contrato) like '%REFUGIO%ANIMAL%' OR upper(objeto_del_contrato) like '%ESTERILIZ%CANIN%' OR upper(objeto_del_contrato) like '%PERRO%' OR upper(objeto_del_contrato) like '%FAUNA%' OR upper(objeto_del_contrato) like '%VETERINAR%' OR upper(descripcion_del_proceso) like '%BIENESTAR ANIMAL%')`
    );
  } else if (normalizedLens === 'obras_infraestructura') {
    if (cityToken && cityToken !== 'ALL' && cityToken !== 'COLOMBIA') {
      clauses.push(`(upper(ciudad) like '%${cityToken}%' OR upper(nombre_entidad) like '%${cityToken}%')`);
    }
    clauses.push(`(upper(tipo_de_contrato) like '%OBRA%' OR upper(objeto_del_contrato) like '%PAVIMENT%' OR upper(objeto_del_contrato) like '%INFRAESTRUCTURA%' OR upper(objeto_del_contrato) like '%CONSTRUCCI%')`);
  } else if (normalizedLens === 'salud_educacion') {
    if (cityToken && cityToken !== 'ALL' && cityToken !== 'COLOMBIA') {
      clauses.push(`(upper(ciudad) like '%${cityToken}%' OR upper(nombre_entidad) like '%${cityToken}%')`);
    }
    clauses.push(`(upper(nombre_entidad) like '%HOSPITAL%' OR upper(objeto_del_contrato) like '%SALUD%' OR upper(objeto_del_contrato) like '%EDUCACI%' OR upper(objeto_del_contrato) like '%DOCENTE%')`);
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

export async function fetchSecopContracts({
  city = 'Popayán',
  lens = 'alcaldia_popayan',
  q = '',
  limit = 30,
  sort = 'date_desc',
  fetchImpl = fetch,
} = {}) {
  const safeLimit = Math.max(1, Math.min(80, Math.round(Number(limit) || 30)));
  const where = buildSecopWhereClause({ city, lens, q });
  const order = sort === 'value_desc' ? 'valor_del_contrato DESC' : 'fecha_de_firma DESC';

  const params = new URLSearchParams({
    $where: where,
    $order: order,
    $limit: String(safeLimit),
  });

  const resp = await fetchImpl(`${SECOP_DATASET_URL}?${params.toString()}`, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'AgentMineTransparencia/0.1 (+https://transparencia.agentmine.org)',
    },
  });

  if (!resp.ok) {
    throw new Error(`SECOP II (datos.gov.co) respondió HTTP ${resp.status}`);
  }

  const rows = await resp.json();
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

  return {
    source: 'SECOP II — Datos Abiertos Colombia (datos.gov.co/resource/jbjy-vk9h)',
    fetched_at: new Date().toISOString(),
    query: { city, lens, q, limit: safeLimit, sort },
    summary: computeCivicSummary(analyzed),
    contracts: analyzed,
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
