/**
 * Neutral Citizen AI Contract Auditor for AgentMine Civic (Global & Local Open Gov).
 * Uses Cloudflare Workers AI when bound, with deterministic structured fallback.
 * Never accuses anyone of a crime — translates legal/procurement jargon into plain language
 * and generates concrete oversight questions for public accountability.
 */

const SPANISH_COUNTRIES = new Set(['CO', 'MX', 'PE', 'AR', 'CL', 'EC', 'ES', 'UY', 'PY', 'BO', 'CR', 'PA', 'DO', 'GT']);

function fmtMoney(n, currency = 'COP') {
  const num = Number(n) || 0;
  if (num <= 0) return currency === 'COP' ? 'Monto no especificado' : 'Amount not specified';
  const locale = currency === 'COP' ? 'es-CO' : 'en-US';
  return `$${Math.round(num).toLocaleString(locale)} ${currency}`;
}

function isSpanishContract(contract = {}) {
  const c = String(contract.country || 'CO').toUpperCase();
  if (SPANISH_COUNTRIES.has(c)) return true;
  if (contract.currency === 'COP') return true;
  if (String(contract.source_name || '').includes('SECOP')) return true;
  return false;
}

export function buildDeterministicAudit(contract) {
  const es = isSpanishContract(contract);
  const currency = contract.currency || 'COP';
  const value = Number(contract.value ?? contract.value_cop) || 0;
  const sourceLabel = contract.source_name || (currency === 'COP' ? 'SECOP II (datos.gov.co)' : 'Official Open Government Data');
  const signalLines = (contract.signals || []).map((s) => `${s.label}: ${s.detail}`);

  if (es) {
    const questions = [
      `¿Cuáles son los entregables verificables y actas de supervisión que respaldan ${value > 0 ? `el valor de ${fmtMoney(value, currency)}` : 'este proceso'} en el registro ${contract.id}?`,
    ];

    if (/directa|sole|single/i.test(contract.modality || '')) {
      questions.push(
        `¿Cómo se verificó que el valor pactado mediante "${contract.modality}" está alineado con precios de mercado (estudio de mercado)?`
      );
    } else {
      questions.push(
        `¿Cuántos oferentes participaron en la modalidad "${contract.modality}" y cuál fue el criterio de evaluación técnica y económica?`
      );
    }

    if (contract.added_days > 0) {
      questions.push(
        `¿Qué causa técnica o administrativa motivó la prórroga de ${contract.added_days} día(s) y si generó costos adicionales para la entidad?`
      );
    } else {
      questions.push(
        `¿Dónde puede la ciudadanía consultar las evidencias finales (informes, actas o beneficiarios atendidos) al cierre del ${contract.ends_at || 'plazo pactado'}?`
      );
    }

    return {
      engine: 'deterministic-civic-auditor',
      plain_summary: `${contract.entity} registró un proceso con ${contract.provider}${value > 0 ? ` por ${fmtMoney(value, currency)}` : ''} (${contract.modality}, estado: ${contract.status}). Objeto: ${(contract.object || '').slice(0, 260)}${(contract.object || '').length > 260 ? '…' : ''}`,
      cost_and_modality: `${value > 0 ? `Valor total ${fmtMoney(value, currency)}` : 'Proceso sin monto adjudicado publicado aún'}${contract.paid_cop > 0 ? `, pagado reportado ${fmtMoney(contract.paid_cop, currency)} (${contract.paid_pct}%)` : ''}. Modalidad: ${contract.modality}${contract.modality_justification ? ` — ${contract.modality_justification}` : ''}. Plazo: ${contract.duration || 'no reportado'}${contract.added_days > 0 ? ` (+${contract.added_days} días adicionados)` : ''}.`,
      signals_to_verify:
        signalLines.length > 0
          ? signalLines
          : [`Sin alertas estadísticas automáticas en esta muestra; se recomienda revisar los documentos oficiales en ${sourceLabel}.`],
      citizen_questions: questions,
      disclaimer: `Análisis automático sobre datos abiertos oficiales de ${sourceLabel}. Las señales estadísticas son insumos para veeduría ciudadana informada y no constituyen acusación ni dictamen legal.`,
    };
  }

  const questions = [
    `What verifiable deliverables, milestone reports, or inspection records back ${value > 0 ? fmtMoney(value, currency) : 'this procurement'} under award ${contract.id}?`,
    /direct|sole|single/i.test(contract.modality || '')
      ? `What market benchmark justified selecting "${contract.modality}" without open competitive bidding?`
      : `How many vendors submitted bids under "${contract.modality}" and what technical/price criteria determined the award?`,
    `Where can residents inspect final performance outcomes and disbursements before/after ${contract.ends_at || 'the scheduled completion date'}?`,
  ];

  return {
    engine: 'deterministic-civic-auditor',
    plain_summary: `${contract.entity} awarded or published a public record with ${contract.provider}${value > 0 ? ` for ${fmtMoney(value, currency)}` : ''} (${contract.modality}, status: ${contract.status}). Scope: ${(contract.object || '').slice(0, 260)}${(contract.object || '').length > 260 ? '…' : ''}`,
    cost_and_modality: `${value > 0 ? `Total obligation: ${fmtMoney(value, currency)}` : 'Tender / notice without final award value listed'}. Method: ${contract.modality}. Timeline: ${contract.duration || 'Not reported'}.`,
    signals_to_verify:
      signalLines.length > 0
        ? signalLines
        : [`No automated statistical flags triggered; review the official dossier on ${sourceLabel}.`],
    citizen_questions: questions,
    disclaimer: `Automated analysis of official open government data (${sourceLabel}). Statistical signals support informed civic oversight and do not constitute accusations or legal findings.`,
  };
}

export async function auditContractWithAi(contract, env = {}) {
  const fallback = buildDeterministicAudit(contract);
  if (!env?.AI || typeof env.AI.run !== 'function') {
    return fallback;
  }

  const es = isSpanishContract(contract);
  const systemPrompt = es
    ? [
        'Eres un auditor cívico imparcial de datos abiertos gubernamentales.',
        'Traduce contratos y licitaciones públicas a español claro y directo, con rigor y neutralidad.',
        'REGLAS ESTRICTAS:',
        '1. NUNCA acuses de corrupción ni delito a nadie; solo señala hechos objetivos del registro oficial y preguntas concretas de veeduría.',
        '2. Responde SOLO en JSON válido con las claves exactas: plain_summary (string), cost_and_modality (string), signals_to_verify (array de strings), citizen_questions (array de 3 strings).',
      ].join('\n')
    : [
        'You are an impartial civic data auditor for official open government procurement records.',
        'Translate public contracts into clear, plain English with precision and neutrality.',
        'STRICT RULES:',
        '1. NEVER accuse any person or organization of wrongdoing; cite only objective facts from the official record and constructive oversight questions.',
        '2. Respond ONLY with valid JSON containing exact keys: plain_summary (string), cost_and_modality (string), signals_to_verify (array of strings), citizen_questions (array of 3 strings).',
      ].join('\n');

  const userPayload = JSON.stringify({
    id: contract.id,
    source: contract.source_name,
    country: contract.country,
    currency: contract.currency || 'COP',
    entity: contract.entity,
    city: contract.city,
    provider: contract.provider,
    value: contract.value ?? contract.value_cop,
    paid_cop: contract.paid_cop,
    paid_pct: contract.paid_pct,
    modality: contract.modality,
    justification: contract.modality_justification,
    status: contract.status,
    duration: contract.duration,
    signed_at: contract.signed_at,
    ends_at: contract.ends_at,
    added_days: contract.added_days,
    object: String(contract.object || '').slice(0, 700),
    signals: contract.signals,
  });

  try {
    const res = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Analyze this official public procurement record:\n${userPayload}` },
      ],
      max_tokens: 550,
      temperature: 0.2,
    });
    const rawText = typeof res === 'string' ? res : res?.response || '';
    const match = rawText.match(/\{[\s\S]*\}/);
    if (!match) return fallback;
    const parsed = JSON.parse(match[0]);
    if (!parsed.plain_summary || !Array.isArray(parsed.citizen_questions)) return fallback;
    return {
      engine: 'workers-ai:@cf/meta/llama-3.3-70b-instruct-fp8-fast',
      plain_summary: String(parsed.plain_summary),
      cost_and_modality: String(parsed.cost_and_modality || fallback.cost_and_modality),
      signals_to_verify:
        Array.isArray(parsed.signals_to_verify) && parsed.signals_to_verify.length
          ? parsed.signals_to_verify.map(String)
          : fallback.signals_to_verify,
      citizen_questions: parsed.citizen_questions.slice(0, 4).map(String),
      disclaimer: fallback.disclaimer,
    };
  } catch {
    return fallback;
  }
}
