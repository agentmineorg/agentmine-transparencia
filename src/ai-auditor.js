/**
 * Neutral Citizen AI Contract Auditor for Transparencia Popayán (SECOP II).
 * Uses Cloudflare Workers AI when bound, with deterministic structured fallback.
 * Never accuses anyone of a crime — translates legal/procurement jargon into clear citizen Spanish
 * and generates concrete oversight questions for public accountability.
 */

function fmtCop(n) {
  return `$${Math.round(Number(n) || 0).toLocaleString('es-CO')} COP`;
}

export function buildDeterministicAudit(contract) {
  const signalLines = (contract.signals || []).map((s) => `${s.label}: ${s.detail}`);
  const questions = [
    `¿Cuáles son los entregables verificables y las actas de supervisión que respaldan el pago de ${fmtCop(contract.value_cop)} en el contrato ${contract.id}?`,
  ];

  if (/directa/i.test(contract.modality)) {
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
      `¿Qué causa técnica o administrativa motivó la prórroga de ${contract.added_days} día(s) y generó costos adicionales para la entidad?`
    );
  } else {
    questions.push(
      `¿Dónde puede la ciudadanía consultar las evidencias finales (fotos, informes o beneficiarios atendidos) al finalizar el ${contract.ends_at || 'plazo pactado'}?`
    );
  }

  return {
    engine: 'deterministic-civic-auditor',
    plain_summary: `${contract.entity} contrató con ${contract.provider} por ${fmtCop(contract.value_cop)} (${contract.modality}, estado: ${contract.status}). Objeto: ${contract.object.slice(0, 260)}${contract.object.length > 260 ? '…' : ''}`,
    cost_and_modality: `Valor total ${fmtCop(contract.value_cop)}, pagado reportado ${fmtCop(contract.paid_cop)} (${contract.paid_pct}%). Modalidad: ${contract.modality}${contract.modality_justification ? ` — ${contract.modality_justification}` : ''}. Plazo: ${contract.duration || 'no reportado'}${contract.added_days > 0 ? ` (+${contract.added_days} días adicionados)` : ''}.`,
    signals_to_verify: signalLines.length > 0 ? signalLines : ['Sin alertas estadísticas automáticas en esta muestra; se recomienda verificar actas de cumplimiento en SECOP II.'],
    citizen_questions: questions,
    disclaimer: 'Análisis automático sobre datos abiertos oficiales de SECOP II (datos.gov.co). Las señales estadísticas son insumos para veeduría ciudadana informada y no constituyen acusación ni dictamen legal.',
  };
}

export async function auditContractWithAi(contract, env = {}) {
  const fallback = buildDeterministicAudit(contract);
  if (!env?.AI || typeof env.AI.run !== 'function') {
    return fallback;
  }

  const systemPrompt = [
    'Eres un auditor cívico imparcial de datos abiertos de contratación pública colombiana (SECOP II).',
    'Tu trabajo es traducir contratos públicos a español claro y ciudadano, con rigor, empatía y neutralidad.',
    'REGLAS ESTRICTAS:',
    '1. NUNCA acuses de corrupción ni delito a nadie; solo señala hechos objetivos del registro oficial y preguntas útiles de veeduría.',
    '2. Responde SOLO en JSON válido con las claves exactas: plain_summary (string), cost_and_modality (string), signals_to_verify (array de strings), citizen_questions (array de 3 strings).',
  ].join('\n');

  const userPayload = JSON.stringify({
    id: contract.id,
    entity: contract.entity,
    city: contract.city,
    provider: contract.provider,
    value_cop: contract.value_cop,
    paid_cop: contract.paid_cop,
    paid_pct: contract.paid_pct,
    modality: contract.modality,
    justification: contract.modality_justification,
    status: contract.status,
    duration: contract.duration,
    signed_at: contract.signed_at,
    ends_at: contract.ends_at,
    added_days: contract.added_days,
    object: contract.object.slice(0, 700),
    signals: contract.signals,
  });

  try {
    const res = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Analiza este contrato oficial de SECOP II:\n${userPayload}` },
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
      signals_to_verify: Array.isArray(parsed.signals_to_verify) && parsed.signals_to_verify.length
        ? parsed.signals_to_verify.map(String)
        : fallback.signals_to_verify,
      citizen_questions: parsed.citizen_questions.slice(0, 4).map(String),
      disclaimer: fallback.disclaimer,
    };
  } catch {
    return fallback;
  }
}
