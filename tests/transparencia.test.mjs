import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../src/index.js';
import {
  analyzeContractSignals,
  buildSecopWhereClause,
  computeCivicSummary,
  normalizeSecopContract,
} from '../src/secop.js';

const SAMPLE_RAW = {
  id_contrato: 'CO1.PCCNTR.9999999',
  referencia_del_contrato: '2026-TEST-01',
  nombre_entidad: 'ALCALDÍA DE POPAYÁN',
  nit_entidad: '891580006',
  ciudad: 'Popayán',
  departamento: 'Cauca',
  estado_contrato: 'En ejecución',
  tipo_de_contrato: 'Prestación de servicios',
  modalidad_de_contratacion: 'Contratación directa',
  justificacion_modalidad_de: 'Servicios profesionales',
  proveedor_adjudicado: 'CONSTRUCTORA DEMO SAS',
  objeto_del_contrato: 'Mantenimiento del centro de bienestar animal en Popayán',
  duraci_n_del_contrato: '60 Dia(s)',
  fecha_de_firma: '2026-06-01T10:00:00.000',
  fecha_de_fin_del_contrato: '2026-08-01T23:59:00.000',
  dias_adicionados: '75',
  valor_del_contrato: '350000000',
  valor_pagado: '50000000',
  valor_de_pago_adelantado: '40000000',
  n_mero_de_documento_supervisor: '9999999999',
  n_mero_de_cuenta: '1234567890',
  urlproceso: { url: 'https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=DEMO' },
};

test('normalizeSecopContract strips personal IDs/bank numbers and computes execution %', () => {
  const c = normalizeSecopContract(SAMPLE_RAW);
  assert.equal(c.id, 'CO1.PCCNTR.9999999');
  assert.equal(c.value_cop, 350_000_000);
  assert.equal(c.added_days, 75);
  assert.equal('n_mero_de_documento_supervisor' in c, false);
  assert.equal('n_mero_de_cuenta' in c, false);
  assert.ok(c.paid_pct > 14 && c.paid_pct < 15);
});

test('analyzeContractSignals flags direct high-value, added days, advance payment, and low post-end execution', () => {
  const c = normalizeSecopContract(SAMPLE_RAW);
  const analyzed = analyzeContractSignals(c, { nowMs: Date.parse('2026-12-01T00:00:00Z') });
  const codes = new Set(analyzed.signals.map((s) => s.code));
  assert.ok(codes.has('direct_high_value'));
  assert.ok(codes.has('added_days'));
  assert.ok(codes.has('advance_payment'));
  assert.ok(codes.has('large_budget'));
  assert.ok(codes.has('past_end_low_execution'));
  assert.equal(analyzed.attention_level, 'high');

  const summary = computeCivicSummary([analyzed]);
  assert.equal(summary.total_contracts, 1);
  assert.equal(summary.direct_pct, 100);
  assert.equal(summary.total_added_days, 75);
});

test('buildSecopWhereClause safely sanitizes SoQL input and supports bienestar_animal lens', () => {
  const w = buildSecopWhereClause({ city: "Popayán'; DROP TABLE--", lens: 'bienestar_animal', q: 'perro' });
  assert.equal(w.includes(';'), false);
  assert.match(w, /upper\(departamento\) = 'CAUCA'/);
  assert.match(w, /BIENESTAR ANIMAL/);
  assert.match(w, /PERRO/);
});

test('Worker serves /, /api/health, /llms.txt, and POST /api/audit (deterministic fallback)', async () => {
  const homeRes = await worker.fetch(new Request('https://transparencia.agentmine.org/'), {});
  assert.equal(homeRes.status, 200);
  const homeHtml = await homeRes.text();
  assert.match(homeHtml, /SECOP II/);
  assert.match(homeHtml, /color-scheme:\s*dark/);
  assert.match(homeHtml, /button,\s*input,\s*select\s*\{[^}]*color:inherit/);
  assert.match(homeHtml, /\.prov-chip\s*\{[^}]*color:var\(--text\)/);

  const healthRes = await worker.fetch(new Request('https://transparencia.agentmine.org/api/health'), {});
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.ok, true);
  assert.equal(health.default_city, 'Popayán');

  const auditRes = await worker.fetch(
    new Request('https://transparencia.agentmine.org/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contract: SAMPLE_RAW }),
    }),
    {}
  );
  assert.equal(auditRes.status, 200);
  const auditJson = await auditRes.json();
  assert.equal(auditJson.ok, true);
  assert.ok(auditJson.audit.citizen_questions.length >= 3);
  assert.match(auditJson.audit.disclaimer, /SECOP II/);
});
