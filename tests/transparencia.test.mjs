import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseCivicRoute,
  resolveNaturalQuery,
} from '../src/global-gov.js';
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
  assert.equal(c.currency, 'COP');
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

test('Global multi-user router and natural-language resolver map cities and countries cleanly', () => {
  const pop = parseCivicRoute('/co/popayan');
  assert.equal(pop.country, 'co');
  assert.equal(pop.place, 'popayan');
  assert.equal(pop.displayPlace, 'Popayán');

  const austin = parseCivicRoute('/us/austin/infrastructure');
  assert.equal(austin.country, 'us');
  assert.equal(austin.place, 'austin');
  assert.equal(austin.topic, 'infrastructure');
  assert.equal(austin.displayPlace, 'Austin, TX');

  const shortcut = parseCivicRoute('/popayan');
  assert.equal(shortcut.redirectTo, '/co/popayan');

  const q1 = resolveNaturalQuery('Popayán bienestar animal');
  assert.equal(q1.country, 'co');
  assert.equal(q1.place, 'popayan');
  assert.equal(q1.topic, 'bienestar-animal');

  const q2 = resolveNaturalQuery('Austin infrastructure');
  assert.equal(q2.country, 'us');
  assert.equal(q2.place, 'austin');
  assert.equal(q2.topic, 'infrastructure');

  const q3 = resolveNaturalQuery('Mexico agua');
  assert.equal(q3.country, 'mx');
});

test('Worker serves civic.agentmine.org with all 4 designs, redirects legacy host, and supports ES + EN AI audits', async () => {
  const homeRes = await worker.fetch(new Request('https://civic.agentmine.org/co/popayan'), {});
  assert.equal(homeRes.status, 200);
  const homeHtml = await homeRes.text();
  assert.match(homeHtml, /AgentMine Civic/);
  assert.match(homeHtml, /body\[data-design="x"\]/);
  assert.match(homeHtml, /body\[data-design="gemini"\]/);
  assert.match(homeHtml, /body\[data-design="reddit"\]/);
  assert.match(homeHtml, /body\[data-design="tiktok"\]/);
  assert.match(homeHtml, /button,\s*input,\s*select\s*\{[^}]*color:\s*inherit/);
  assert.match(homeHtml, /\.prov-chip\s*\{[^}]*color:\s*var\(--text\)/);

  // Legacy transparencia.agentmine.org redirects 301 to civic.agentmine.org/co/popayan
  const legacyRes = await worker.fetch(new Request('https://transparencia.agentmine.org/?design=gemini'), {});
  assert.equal(legacyRes.status, 301);
  assert.equal(legacyRes.headers.get('location'), 'https://civic.agentmine.org/co/popayan?design=gemini');

  // Shortcut city route redirects 302
  const shortRes = await worker.fetch(new Request('https://civic.agentmine.org/austin'), {});
  assert.equal(shortRes.status, 302);
  assert.equal(shortRes.headers.get('location'), 'https://civic.agentmine.org/us/austin');

  const healthRes = await worker.fetch(new Request('https://civic.agentmine.org/api/health'), {});
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.ok, true);
  assert.deepEqual(health.designs, ['x', 'gemini', 'reddit', 'tiktok']);

  const spacesRes = await worker.fetch(new Request('https://civic.agentmine.org/api/spaces'), {});
  assert.equal(spacesRes.status, 200);
  const spaces = await spacesRes.json();
  assert.ok(spaces.spaces.length >= 8);

  // Spanish deterministic AI audit (Colombia)
  const auditCoRes = await worker.fetch(
    new Request('https://civic.agentmine.org/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contract: SAMPLE_RAW }),
    }),
    {}
  );
  assert.equal(auditCoRes.status, 200);
  const auditCo = await auditCoRes.json();
  assert.equal(auditCo.ok, true);
  assert.match(auditCo.audit.disclaimer, /SECOP II/);

  // English deterministic AI audit (USA)
  const auditUsRes = await worker.fetch(
    new Request('https://civic.agentmine.org/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contract: {
          id: 'US-TEST-1',
          country: 'US',
          currency: 'USD',
          source_name: 'USAspending.gov',
          entity: 'Department of Transportation',
          provider: 'AUSTIN INFRA LLC',
          modality: 'Federal Procurement',
          status: 'Active',
          object: 'Bridge structural inspection',
          value: 2_500_000,
          signals: [],
        },
      }),
    }),
    {}
  );
  assert.equal(auditUsRes.status, 200);
  const auditUs = await auditUsRes.json();
  assert.equal(auditUs.ok, true);
  assert.match(auditUs.audit.disclaimer, /USAspending\.gov/);
});
