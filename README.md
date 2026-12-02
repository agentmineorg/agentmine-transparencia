# AgentMine Transparencia (`transparencia.agentmine.org`)

**Portal ciudadano abierto y auditor IA en vivo sobre datos abiertos oficiales de contratación pública de Colombia (SECOP II — `datos.gov.co`), iniciado en Popayán (Cauca) y utilizable para cualquier municipio.**

- **Sitio en vivo:** https://transparencia.agentmine.org
- **API abierta:** `GET /api/contracts?city=Popayan&lens=alcaldia_popayan` · `GET /api/contracts?lens=bienestar_animal` · `POST /api/audit`
- **Descubrimiento para agentes:** `/llms.txt`

## Qué hace
1. Consulta en vivo el dataset oficial de **SECOP II — Contratos Electrónicos** (`datos.gov.co/resource/jbjy-vk9h`).
2. Redacta automáticamente datos personales sensibles (cédulas de supervisores/ordenadores y números de cuenta bancaria), dejando solo datos institucionales públicos.
3. Calcula **señales estadísticas objetivas de veeduría ciudadana** (contratación directa de alto monto, prórrogas / días adicionados, anticipos, baja ejecución reportada tras vencimiento, concentración de contratistas).
4. Traduce cualquier contrato a español claro con **Cloudflare Workers AI** y genera 3 preguntas concretas para veeduría ciudadana o derechos de petición — con neutralidad estricta y enlaces directos al expediente oficial en `community.secop.gov.co`.

## Desarrollo y pruebas
```bash
npm run check
npm test
npx wrangler deploy
```

Licencia **MIT** · Parte del ecosistema abierto [AgentMine](https://agentmine.org).
