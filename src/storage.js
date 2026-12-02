/**
 * Dual-mode persistence layer for AgentMine Civic Living Pages:
 * - Uses Cloudflare D1 (`env.DB`) in production.
 * - Falls back seamlessly to an in-memory store for tests and local runs without D1 bound.
 */

export const CIVIC_ROLES = [
  { id: 'citizen', label_es: 'Ciudadano / Visitante', label_en: 'Citizen / Visitor', can_read: true, can_request: true, can_benchmark: false, can_moderate: false },
  { id: 'veedor', label_es: 'Veedor Ciudadano', label_en: 'Civic Watchdog', can_read: true, can_request: true, can_benchmark: true, can_moderate: false },
  { id: 'foundation', label_es: 'Fundación / ONG', label_en: 'Foundation / Nonprofit', can_read: true, can_request: true, can_benchmark: true, can_moderate: false },
  { id: 'steward', label_es: 'Curador de Ciudad', label_en: 'City Steward', can_read: true, can_request: true, can_benchmark: true, can_moderate: true },
  { id: 'admin', label_es: 'Administrador Global', label_en: 'Global Admin', can_read: true, can_request: true, can_benchmark: true, can_moderate: true },
];

const memoryStore = {
  pages: new Map(), // space_key -> page row
  versions: new Map(), // space_key -> version[]
  requests: [], // request rows
  benchmarks: [], // benchmark rows
  nextReqId: 1,
  nextBenchId: 1,
};

export function makeSpaceKey({ country = 'co', place = 'popayan', topic = 'all', period = '2026' } = {}) {
  return [
    String(country || 'co').toLowerCase(),
    String(place || 'all').toLowerCase(),
    String(topic || 'all').toLowerCase(),
    String(period || '2026').toLowerCase(),
  ].join(':');
}

function hasD1(env) {
  return Boolean(env?.DB && typeof env.DB.prepare === 'function');
}

export async function getLivingPage(env, spaceKey, { version = null } = {}) {
  if (hasD1(env)) {
    const page = await env.DB.prepare('SELECT * FROM civic_pages WHERE space_key = ?1').bind(spaceKey).first();
    if (!page) return null;
    const targetVer = version ? Number(version) : Number(page.current_version);
    const verRow = await env.DB.prepare(
      'SELECT * FROM page_versions WHERE space_key = ?1 AND version = ?2'
    ).bind(spaceKey, targetVer).first();
    const historyRes = await env.DB.prepare(
      'SELECT version, goal_prompt, generated_by, created_at FROM page_versions WHERE space_key = ?1 ORDER BY version DESC LIMIT 12'
    ).bind(spaceKey).all();

    return {
      ...page,
      active_version: verRow?.version || page.current_version,
      goal_prompt: verRow?.goal_prompt || '',
      generated_by: verRow?.generated_by || 'civic-builder-agent',
      blueprint: verRow ? JSON.parse(verRow.blueprint_json) : null,
      sources: verRow ? JSON.parse(verRow.sources_json || '[]') : [],
      versions: historyRes?.results || [],
    };
  }

  const page = memoryStore.pages.get(spaceKey);
  if (!page) return null;
  const vers = memoryStore.versions.get(spaceKey) || [];
  const targetVer = version ? Number(version) : page.current_version;
  const verRow = vers.find((v) => v.version === targetVer) || vers[vers.length - 1];
  return {
    ...page,
    active_version: verRow?.version || page.current_version,
    goal_prompt: verRow?.goal_prompt || '',
    generated_by: verRow?.generated_by || 'civic-builder-agent',
    blueprint: verRow?.blueprint || null,
    sources: verRow?.sources || [],
    versions: [...vers].reverse().slice(0, 12).map((v) => ({
      version: v.version,
      goal_prompt: v.goal_prompt,
      generated_by: v.generated_by,
      created_at: v.created_at,
    })),
  };
}

export async function listLivingPages(env, { limit = 20 } = {}) {
  const safeLimit = Math.max(1, Math.min(50, Number(limit) || 20));
  if (hasD1(env)) {
    const res = await env.DB.prepare(
      'SELECT space_key, country, place, topic, period, display_place, title, current_version, interest_count, updated_at FROM civic_pages ORDER BY updated_at DESC LIMIT ?1'
    ).bind(safeLimit).all();
    return res?.results || [];
  }
  return Array.from(memoryStore.pages.values())
    .sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)))
    .slice(0, safeLimit);
}

export async function saveLivingPageVersion(env, {
  spaceKey,
  country,
  place,
  topic,
  period,
  displayPlace,
  title,
  goalPrompt,
  blueprint,
  sources = [],
  generatedBy = 'civic-builder-agent',
}) {
  const now = new Date().toISOString();
  if (hasD1(env)) {
    const existing = await env.DB.prepare('SELECT current_version, interest_count FROM civic_pages WHERE space_key = ?1')
      .bind(spaceKey)
      .first();
    const nextVersion = existing ? Number(existing.current_version) + 1 : 1;

    if (existing) {
      await env.DB.prepare(
        'UPDATE civic_pages SET title = ?2, current_version = ?3, interest_count = interest_count + 1, updated_at = ?4 WHERE space_key = ?1'
      ).bind(spaceKey, title, nextVersion, now).run();
    } else {
      await env.DB.prepare(
        'INSERT INTO civic_pages (space_key, country, place, topic, period, display_place, title, current_version, interest_count, status, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 1, 1, ?8, ?9, ?9)'
      ).bind(spaceKey, country, place, topic, period, displayPlace, title, 'published', now).run();
    }

    await env.DB.prepare(
      'INSERT INTO page_versions (space_key, version, goal_prompt, blueprint_json, sources_json, generated_by, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)'
    ).bind(spaceKey, nextVersion, goalPrompt, JSON.stringify(blueprint), JSON.stringify(sources), generatedBy, now).run();

    await env.DB.prepare(
      "UPDATE citizen_requests SET status = 'resolved', resolved_version = ?2 WHERE space_key = ?1 AND status = 'open'"
    ).bind(spaceKey, nextVersion).run();

    return getLivingPage(env, spaceKey, { version: nextVersion });
  }

  const existing = memoryStore.pages.get(spaceKey);
  const nextVersion = existing ? existing.current_version + 1 : 1;
  memoryStore.pages.set(spaceKey, {
    space_key: spaceKey,
    country,
    place,
    topic,
    period,
    display_place: displayPlace,
    title,
    current_version: nextVersion,
    interest_count: (existing?.interest_count || 0) + 1,
    status: 'published',
    created_at: existing?.created_at || now,
    updated_at: now,
  });
  const vers = memoryStore.versions.get(spaceKey) || [];
  vers.push({ version: nextVersion, goal_prompt: goalPrompt, blueprint, sources, generated_by: generatedBy, created_at: now });
  memoryStore.versions.set(spaceKey, vers);
  for (const r of memoryStore.requests) {
    if (r.space_key === spaceKey && r.status === 'open') {
      r.status = 'resolved';
      r.resolved_version = nextVersion;
    }
  }
  return getLivingPage(env, spaceKey, { version: nextVersion });
}

export async function listCitizenRequests(env, spaceKey, { limit = 20 } = {}) {
  const safeLimit = Math.max(1, Math.min(50, Number(limit) || 20));
  if (hasD1(env)) {
    const res = await env.DB.prepare(
      'SELECT * FROM citizen_requests WHERE space_key = ?1 ORDER BY CASE WHEN status = \'open\' THEN 0 ELSE 1 END, votes DESC, created_at DESC LIMIT ?2'
    ).bind(spaceKey, safeLimit).all();
    return res?.results || [];
  }
  return memoryStore.requests
    .filter((r) => r.space_key === spaceKey)
    .sort((a, b) => (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1) || b.votes - a.votes)
    .slice(0, safeLimit);
}

export async function createCitizenRequest(env, { spaceKey, prompt, authorName = 'Ciudadano', authorRole = 'citizen' }) {
  const cleanPrompt = String(prompt || '').trim().slice(0, 400);
  if (!cleanPrompt) throw new Error('Prompt is required');
  const cleanAuthor = String(authorName || 'Ciudadano').trim().slice(0, 60) || 'Ciudadano';
  const validRoleIds = new Set(CIVIC_ROLES.map((r) => r.id));
  const cleanRole = validRoleIds.has(authorRole) ? authorRole : 'citizen';
  const now = new Date().toISOString();

  if (hasD1(env)) {
    const res = await env.DB.prepare(
      'INSERT INTO citizen_requests (space_key, prompt, author_name, author_role, votes, status, created_at) VALUES (?1, ?2, ?3, ?4, 1, \'open\', ?5) RETURNING *'
    ).bind(spaceKey, cleanPrompt, cleanAuthor, cleanRole, now).first();
    return res;
  }
  const row = {
    id: memoryStore.nextReqId++,
    space_key: spaceKey,
    prompt: cleanPrompt,
    author_name: cleanAuthor,
    author_role: cleanRole,
    votes: 1,
    status: 'open',
    resolved_version: null,
    created_at: now,
  };
  memoryStore.requests.unshift(row);
  return row;
}

export async function voteCitizenRequest(env, id) {
  const numId = Number(id);
  if (!Number.isFinite(numId) || numId <= 0) return null;
  if (hasD1(env)) {
    return env.DB.prepare('UPDATE citizen_requests SET votes = votes + 1 WHERE id = ?1 RETURNING *').bind(numId).first();
  }
  const found = memoryStore.requests.find((r) => r.id === numId);
  if (!found) return null;
  found.votes += 1;
  return found;
}

export async function listFoundationBenchmarks(env, spaceKey, { country = '', place = '', limit = 15 } = {}) {
  const safeLimit = Math.max(1, Math.min(40, Number(limit) || 15));
  const placePrefix = country && place ? `${String(country).toLowerCase()}:${String(place).toLowerCase()}:%` : null;

  if (hasD1(env)) {
    const res = placePrefix
      ? await env.DB.prepare(
          'SELECT * FROM foundation_benchmarks WHERE space_key = ?1 OR space_key LIKE ?2 ORDER BY verified DESC, created_at DESC LIMIT ?3'
        ).bind(spaceKey, placePrefix, safeLimit).all()
      : await env.DB.prepare(
          'SELECT * FROM foundation_benchmarks WHERE space_key = ?1 ORDER BY verified DESC, created_at DESC LIMIT ?2'
        ).bind(spaceKey, safeLimit).all();
    return res?.results || [];
  }

  return memoryStore.benchmarks
    .filter((b) => b.space_key === spaceKey || (placePrefix && b.space_key.startsWith(placePrefix.slice(0, -1))))
    .slice(0, safeLimit);
}

export async function createFoundationBenchmark(env, {
  spaceKey,
  orgName,
  category = 'bienestar-animal',
  currency = 'COP',
  monthlyBudget = 0,
  unitsServedMonthly = 1,
  unitLabel = 'animales/mes',
  adminSalaryMonthly = 0,
  volunteerCount = 0,
  evidenceUrl = '',
  notes = '',
}) {
  const cleanOrg = String(orgName || '').trim().slice(0, 120);
  if (!cleanOrg) throw new Error('Organization name is required');
  const budget = Math.max(0, Number(monthlyBudget) || 0);
  const units = Math.max(1, Number(unitsServedMonthly) || 1);
  const salary = Math.max(0, Number(adminSalaryMonthly) || 0);
  const volunteers = Math.max(0, Math.round(Number(volunteerCount) || 0));
  const safeUrl = /^https?:\/\//i.test(String(evidenceUrl || '').trim()) ? String(evidenceUrl).trim().slice(0, 300) : '';
  const cleanNotes = String(notes || '').trim().slice(0, 400);
  const cleanUnit = String(unitLabel || 'unidades/mes').trim().slice(0, 40);
  const now = new Date().toISOString();

  if (hasD1(env)) {
    return env.DB.prepare(
      'INSERT INTO foundation_benchmarks (space_key, org_name, category, currency, monthly_budget, units_served_monthly, unit_label, admin_salary_monthly, volunteer_count, evidence_url, notes, verified, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, 0, ?12) RETURNING *'
    )
      .bind(spaceKey, cleanOrg, category, currency, budget, units, cleanUnit, salary, volunteers, safeUrl, cleanNotes, now)
      .first();
  }

  const row = {
    id: memoryStore.nextBenchId++,
    space_key: spaceKey,
    org_name: cleanOrg,
    category,
    currency,
    monthly_budget: budget,
    units_served_monthly: units,
    unit_label: cleanUnit,
    admin_salary_monthly: salary,
    volunteer_count: volunteers,
    evidence_url: safeUrl,
    notes: cleanNotes,
    verified: 0,
    created_at: now,
  };
  memoryStore.benchmarks.unshift(row);
  return row;
}
