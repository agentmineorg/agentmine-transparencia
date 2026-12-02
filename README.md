# AgentMine Civic (`civic.agentmine.org`)

Global, multi-user AI civic agent that organizes live official government procurement and public spending data for **any city or country** a user asks for.

## Live Open-Government Adapters

| Jurisdiction | Route Example | Official Live Source |
| :--- | :--- | :--- |
| **Colombia** (all ~1,100 municipalities) | `/co/popayan`, `/co/bogota`, `/co/medellin`, `/co/cali` | [SECOP II (`datos.gov.co`)](https://www.datos.gov.co/Gastos-Gubernamentales/SECOP-II-Contratos-Electr-nicos/jbjy-vk9h) |
| **United States** (federal + cities/states) | `/us/austin`, `/us/new-york`, `/us/miami`, `/us/federal` | [USAspending.gov (US Treasury)](https://api.usaspending.gov/) |
| **Global (170+ countries)** | `/mx/all`, `/br/all`, `/pe/all`, `/global` | [World Bank Open Procurement](https://projects.worldbank.org/) |

Legacy `transparencia.agentmine.org` routes redirect cleanly (`301`) to `civic.agentmine.org/co/popayan`.

## Live 4-Design Consumer Switcher (`?design=x|gemini|reddit|tiktok`)

Switch between 4 complete consumer-grade visual systems in 1 tap (persisted in `localStorage` and shareable via `?design=`):
1. **X / Feed (`x`)** — pure `#000` canvas, `1px` hairlines, underlined tabs, timeline post ergonomics.
2. **Gemini / Google (`gemini`)** — crisp light `#fff`/`#f0f4f9`, prominent AI omni-bar, clean editorial cards.
3. **Reddit / Threads (`reddit`)** — high-density scannable `#f6f7f8` feed with left attention-score rail and flairs.
4. **TikTok / Cards (`tiktok`)** — mobile-first dark focus deck with hero numbers and right vertical action rail.

## Development & Verification

```bash
npm run check
npm test
npm run dev
```

License: MIT — Part of [AgentMine.org](https://agentmine.org).
