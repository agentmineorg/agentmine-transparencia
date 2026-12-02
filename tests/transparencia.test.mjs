import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzeOpsCompensation,
  classifySpendingBucket,
  enrichAndSummarizeEfficiency,
  getDateRangeForPeriod,
  parseDurationMonths,
} from '../src/analytics.js';
import { buildOrEvolveLivingPage } from '../src/builder-agent.js';
import { fetchCuipoRevenue, resolveCuipoEntityName } from '../src/cuipo.js';
import {
  parseCivicRoute,
  resolveNaturalQuery,
} from '../src/global-gov.js';
import worker from '../src/index.js';
import {
  analyzeContractSignals,
  buildSecopWhereClause,
  computeCivicSummary,
  fetchSecopContracts,
  fetchSecopOverview,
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

test('analytics classifies CAPEX vs Mission vs Admin/OPS and computes individual OPS SMLMV rates without flagging companies', () => {
  const dr = getDateRangeForPeriod('2026');
  assert.equal(dr.startDate, '2026-01-01');
  assert.equal(dr.endDate, '2027-01-01');

  assert.equal(parseDurationMonths({ duration: '11 Mes(es)' }), 11);
  assert.equal(parseDurationMonths({ duration: '90 Dia(s)' }), 3);

  const indOps = {
    id: 'OPS-1',
    currency: 'COP',
    contract_type: 'Prestación de servicios',
    modality: 'Contratación directa',
    provider: 'JUAN CARLOS PEREZ GOMEZ',
    object: 'Prestar servicios profesionales de apoyo a la gestión administrativa en bienestar animal',
    duration: '10 Mes(es)',
    signed_at: '2026-01-15',
    value: 120_000_000,
    value_cop: 120_000_000,
  };
  const companyVet = {
    id: 'VET-1',
    currency: 'COP',
    contract_type: 'Prestación de servicios',
    modality: 'Selección abreviada',
    provider: 'CLINICA VETERINARIA CAUCA S.A.S',
    object: 'Suministro de alimento concentrado y jornadas de esterilización y vacunación canina',
    duration: '85 Dia(s)',
    signed_at: '2026-02-01',
    value: 400_000_000,
    value_cop: 400_000_000,
  };
  const roadWork = {
    id: 'OBRA-1',
    currency: 'COP',
    contract_type: 'Obra',
    modality: 'Licitación pública',
    provider: 'CONSTRUCTORA SUR LTDA',
    object: 'Construcción y pavimentación de vía urbana',
    duration: '6 Mes(es)',
    signed_at: '2026-03-01',
    value: 500_000_000,
    value_cop: 500_000_000,
  };

  assert.equal(classifySpendingBucket(indOps).bucket, 'admin_ops');
  assert.equal(classifySpendingBucket(companyVet).bucket, 'mission');
  assert.equal(classifySpendingBucket(roadWork).bucket, 'capex');

  const compInd = analyzeOpsCompensation(indOps);
  assert.equal(compInd.is_individual_ops, true);
  assert.equal(compInd.monthly_rate, 12_000_000);
  assert.equal(compInd.reference_unit, 'SMLMV');
  assert.ok(compInd.reference_multiple > 8);
  assert.equal(compInd.market_flag, true);

  // Corporate veterinary operator must NOT be misclassified as an individual salary
  const compCo = analyzeOpsCompensation(companyVet);
  assert.equal(compCo.is_organization, true);
  assert.equal(compCo.is_individual_ops, false);

  const { efficiency } = enrichAndSummarizeEfficiency([indOps, companyVet, roadWork], { currency: 'COP' });
  assert.equal(efficiency.sample_size, 3);
  assert.equal(efficiency.ops_summary.individual_count, 1);
  assert.equal(efficiency.ops_summary.above_market_count, 1);
  assert.equal(efficiency.ops_summary.median_monthly, 12_000_000);
});

test('fetchSecopContracts and fetchSecopOverview return exact aggregated totals, pagination, timeline, and category matrix', async () => {
  const mockFetch = async (url) => {
    const u = String(url);
    if (u.includes('all_count')) {
      return new Response(
        JSON.stringify([
          {
            all_count: '14962', all_val: '1358977792022', all_paid: '470348279774', all_direct: '12777',
            alc_count: '4290', alc_val: '187166129066', alc_paid: '0', alc_direct: '4160',
            ani_count: '67', ani_val: '3691329087', ani_paid: '840812406', ani_direct: '52',
            obr_count: '1321', obr_val: '256401142546', obr_paid: '47055462005', obr_direct: '1247',
            sal_count: '3679', sal_val: '598139151291', sal_paid: '286847743122', sal_direct: '2440',
            prop_val: '346807158343', prop_paid: '224527360014',
            inv_val: '950482458088', inv_paid: '243773159561',
            func_val: '404466301845', func_paid: '225730902936',
          },
        ]),
        { status: 200 }
      );
    }
    if (u.includes('date_trunc_ym')) {
      return new Response(
        JSON.stringify([
          { month: '2026-01-01T00:00:00.000', count: '40', contracted: '2500000000', paid: '900000000', direct_count: '31', direct_value: '1100000000' },
          { month: '2026-02-01T00:00:00.000', count: '53', contracted: '2145450147', paid: '552576806', direct_count: '40', direct_value: '1000000000' },
        ]),
        { status: 200 }
      );
    }
    return new Response(JSON.stringify([SAMPLE_RAW]), { status: 200 });
  };

  const ov = await fetchSecopOverview({ city: 'Popayán', period: '2026', fetchImpl: mockFetch });
  assert.equal(ov.categories.length, 5);
  assert.equal(ov.categories[0].count, 14962);
  assert.equal(ov.categories[2].topic, 'bienestar-animal');
  assert.equal(ov.categories[2].count, 67);
  assert.equal(ov.resource_origins[0].label, 'Recursos Propios');
  assert.equal(ov.spending_destinations[0].label, 'Inversión');

  const data = await fetchSecopContracts({ city: 'Popayán', lens: 'bienestar_animal', period: '2026', limit: 30, offset: 0, fetchImpl: mockFetch });
  assert.equal(data.summary.is_exact_total, true);
  assert.equal(data.summary.total_contracts, 93);
  assert.equal(data.pagination.has_more, true);
  assert.equal(data.timeline.length, 2);
  assert.equal(data.timeline[0].month, '2026-01');
  assert.ok(data.efficiency);

  // Verify UI renders period bar, intel deck, load-more, Living Studio, and separate Estilo vs Tema controls
  const html = await (await worker.fetch(new Request('https://civic.agentmine.org/co/popayan?period=2025&theme=dark'), {})).text();
  assert.match(html, /id="period-bar"/);
  assert.match(html, /id="intel-deck"/);
  assert.match(html, /id="living-studio"/);
  assert.match(html, /id="theme-toggle"/);
  assert.match(html, /id="roles-trigger"/);
  assert.match(html, /id="load-more-btn"/);
  assert.match(html, /"period":"2025"/);
  assert.match(html, /"theme":"dark"/);
});

test('CUIPO revenue adapter resolves municipalities and computes quarterly inflows cleanly', async () => {
  assert.equal(resolveCuipoEntityName('popayan'), 'POPAYAN');
  assert.equal(resolveCuipoEntityName('bogota'), 'BOGOTA D.C.');
  assert.equal(resolveCuipoEntityName('cali'), 'SANTIAGO DE CALI');

  const mockCuipoFetch = async () =>
    new Response(
      JSON.stringify([
        { periodo: '20260301', nombre_entidad: 'POPAYAN', cuenta: '1', nombre_cuenta: 'INGRESOS', total: '225000000000' },
        { periodo: '20260301', nombre_entidad: 'POPAYAN', cuenta: '1.1.01', nombre_cuenta: 'TRIBUTARIOS', total: '119000000000' },
        { periodo: '20260301', nombre_entidad: 'POPAYAN', cuenta: '1.1.01.01', nombre_cuenta: 'DIRECTOS', total: '75000000000' },
        { periodo: '20260301', nombre_entidad: 'POPAYAN', cuenta: '1.1.01.02.200', nombre_cuenta: 'ICA', total: '29000000000' },
        { periodo: '20260301', nombre_entidad: 'POPAYAN', cuenta: '1.1.02.06', nombre_cuenta: 'TRANSFERENCIAS', total: '95000000000' },
        { periodo: '20260601', nombre_entidad: 'POPAYAN', cuenta: '1', nombre_cuenta: 'INGRESOS', total: '545000000000' },
        { periodo: '20260601', nombre_entidad: 'POPAYAN', cuenta: '1.1.01', nombre_cuenta: 'TRIBUTARIOS', total: '160000000000' },
        { periodo: '20260601', nombre_entidad: 'POPAYAN', cuenta: '1.1.01.01', nombre_cuenta: 'DIRECTOS', total: '82000000000' },
        { periodo: '20260601', nombre_entidad: 'POPAYAN', cuenta: '1.1.01.02.200', nombre_cuenta: 'ICA', total: '42000000000' },
        { periodo: '20260601', nombre_entidad: 'POPAYAN', cuenta: '1.1.02.06', nombre_cuenta: 'TRANSFERENCIAS', total: '353000000000' },
      ]),
      { status: 200 }
    );

  const rev = await fetchCuipoRevenue({ place: 'popayan', period: '2026', fetchImpl: mockCuipoFetch });
  assert.equal(rev.available, true);
  assert.equal(rev.total_recaudo, 545_000_000_000);
  assert.equal(rev.quarters.length, 2);
  assert.equal(rev.quarters[0].inflow_direct_tax, 75_000_000_000);
  assert.equal(rev.quarters[1].inflow_direct_tax, 7_000_000_000);
  assert.equal(rev.quarters[1].inflow_total, 320_000_000_000);
});

test('Civic Builder Agent constructs, versions, and evolves Living Pages with citizen requests & foundation benchmarks', async () => {
  // Create a citizen request + a local foundation benchmark via API
  const reqRes = await worker.fetch(
    new Request('https://civic.agentmine.org/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: 'co', place: 'popayan', topic: 'bienestar-animal', period: '2026', prompt: 'Comparar costos del albergue público con fundaciones locales', author_role: 'veedor' }),
    }),
    {}
  );
  assert.equal(reqRes.status, 201);
  const reqJson = await reqRes.json();
  assert.equal(reqJson.ok, true);

  const voteRes = await worker.fetch(
    new Request(`https://civic.agentmine.org/api/requests/${reqJson.request.id}/vote`, { method: 'POST' }),
    {}
  );
  assert.equal(voteRes.status, 200);
  const voteJson = await voteRes.json();
  assert.equal(voteJson.request.votes, 2);

  const benchRes = await worker.fetch(
    new Request('https://civic.agentmine.org/api/benchmarks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        country: 'co',
        place: 'popayan',
        topic: 'bienestar-animal',
        period: '2026',
        org_name: 'Fundación Huellas Test',
        monthly_budget: 10_000_000,
        units_served_monthly: 100,
        unit_label: 'animales/mes',
        admin_salary_monthly: 0,
        volunteer_count: 10,
      }),
    }),
    {}
  );
  assert.equal(benchRes.status, 201);

  const mockAllFetch = async (url) => {
    const u = String(url);
    if (u.includes('9axr-9gnb')) {
      return new Response(
        JSON.stringify([
          { periodo: '20260301', nombre_entidad: 'POPAYAN', cuenta: '1', nombre_cuenta: 'INGRESOS', total: '225000000000' },
          { periodo: '20260301', nombre_entidad: 'POPAYAN', cuenta: '1.1.01', nombre_cuenta: 'TRIBUTARIOS', total: '119000000000' },
          { periodo: '20260301', nombre_entidad: 'POPAYAN', cuenta: '1.1.01.01', nombre_cuenta: 'DIRECTOS', total: '75000000000' },
          { periodo: '20260301', nombre_entidad: 'POPAYAN', cuenta: '1.1.02.06', nombre_cuenta: 'TRANSFERENCIAS', total: '95000000000' },
        ]),
        { status: 200 }
      );
    }
    if (u.includes('all_count')) {
      return new Response(JSON.stringify([{ all_count: '14962', all_val: '1358977792022', all_paid: '470348279774', all_direct: '12777', ani_count: '67', ani_val: '3691329087', ani_paid: '840812406', ani_direct: '52' }]), { status: 200 });
    }
    if (u.includes('date_trunc_ym')) {
      return new Response(JSON.stringify([{ month: '2026-01-01T00:00:00.000', count: '67', contracted: '3691329087', paid: '840812406', direct_count: '52', direct_value: '2100000000' }]), { status: 200 });
    }
    return new Response(JSON.stringify([SAMPLE_RAW]), { status: 200 });
  };

  const built = await buildOrEvolveLivingPage({}, {
    country: 'co',
    place: 'popayan',
    topic: 'bienestar-animal',
    period: '2026',
    goal: 'Recaudo vs gasto y eficiencia de Bienestar Animal frente a fundaciones',
    fetchImpl: mockAllFetch,
  });

  assert.equal(built.page.current_version, 1);
  assert.ok(built.page.blueprint.blocks.some((b) => b.type === 'revenue_vs_spending'));
  assert.ok(built.page.blueprint.blocks.some((b) => b.type === 'gov_vs_foundation' && b.benchmarks.length >= 1));
  assert.equal(built.requests[0].status, 'resolved');

  const getPageRes = await worker.fetch(new Request('https://civic.agentmine.org/api/page?country=co&place=popayan&topic=bienestar-animal&period=2026'), {});
  assert.equal(getPageRes.status, 200);
  const getPageJson = await getPageRes.json();
  assert.equal(getPageJson.page.active_version, 1);
  assert.ok(getPageJson.benchmarks.length >= 1);
});
