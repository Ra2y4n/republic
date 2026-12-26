# The Republic

Power has a price.

**Play live:** https://republic-pchy.onrender.com/

`npm install`, then `npm test` and `npm run typecheck`.

- `src/engine`: pure game logic
- `src/data`: game content
- `prototype`: playable single-page version (open in a browser)

## Current web preview

Requires Node 24. Run `npm run build` and `npm start`, then visit `http://localhost:4173`.
Alternatively open `dist/play.html` directly for the offline browser game. The new command room uses the TypeScript engine; the original illustrated prototype is preserved at `dist/original.html`.

Progress is saved locally in the browser. This is a playable twelve-month campaign prototype. Render deployment configuration is in `render.yaml`.

## Milestone 2: the domestic campaign

- Ledger entries preserve their origin and timeline. Settlement, negotiation, refusal, missed deadlines, and exposure have persistent consequences. Sealed files are revealed through intelligence or when called in.
- The Treasury shows a forecast and the prior month's accounts. Unpaid commitments at the borrowing ceiling become arrears rather than unlimited cash deficits.
- Twelve policies, eight events, a twelve-month term and a legacy report are playable. Additional content is provisional until the full design bible can be reconciled.
- `npm run smoke` checks deterministic replay, ledger behavior, the borrowing ceiling, 100 seeded campaigns, and offline UI interactions without third-party packages.
- `npm run build && npm run balance` tests five automatic strategies. Balance is not final: stronger strategies currently win too reliably.

## Milestone 3: international affairs

- The Foreign Ministry offers six initiatives: Western and Eastern financing, regional trade, non-alignment, and diplomatic envoys.
- One initiative per month consumes political capital. Loans create recorded international obligations; paying or disputing foreign creditors affects relations.
- Competing aid packages cause ongoing diplomatic pressure. Sanctions activate below 25 relationship points and lift at 40; restrictions reduce monthly revenue and regional trade adds revenue.
- Saved domestic campaigns automatically gain the initial diplomatic state when the Foreign Ministry is accessed. New campaigns contain it from the start.
- The offline smoke test covers foreign loans, restrictions, relief, diplomacy action limits and the interactive UI path.

## Milestone 4: defense and border crises

- The Defense Council tracks readiness, morale, border tension, and security phases.
- Six monthly directives include oversight, mobilization, mediation, civilian relief, an emergency war mandate and a ceasefire.
- Conflict reduces the economy, public trust and stability, increases monthly expenditure, and records relief and military obligations. Ceasefires create reconstruction commitments. The system is abstract and has no tactical battles.
- The Treasury includes security expenditure and the smoke tests cover directives, budget costs, ceasefires, permanent obligations, and UI interactions.

## Milestone 5: regional administration

- Four districts track local trust, services, administrative access and civilian, contested, interim or autonomous status.
- The Regional Council provides five decisions, with costs, prerequisites and a single authorization per month. Reconstruction grants create lasting obligations.
- Ongoing conflict disrupts frontier administration; a ceasefire moves the district to interim administration. Civilian restoration requires adequate confidence, public services and access.
- Local conditions affect tax revenue, stability and administration costs. The Treasury and dispatch archive expose these consequences. The final legacy report also measures regional confidence, services, conflict duration and unresolved districts.
- The regional names and thresholds are provisional; this is a political simulation, not a tactical map.

## Milestone 6: people and promises

- Ten individual dossiers track working relationships, institutional allegiance, competence, influence, archival clues and recorded interventions.
- Private audiences improve rapport. Civilian archive reviews uncover missing clues and may expose sealed obligations. Both consume political capital.
- A funding promise improves political support immediately but creates a permanent ledger obligation due within three months. Fulfilment improves rapport; refusal or a missed deadline causes a lasting relationship penalty, applied only once.
- Rapport changes the impact of factional actions, without undermining independent judicial or media oversight.
- Existing saves gain the new system automatically. The offline tests exercise the political consultation and ledger paths.

## Milestone 7: campaign release

- Conditional cabinet crises reflect constitutional trust, national stability, active conflict and civilian recovery. Unaffordable choices are disabled.
- A selectable fictional district map shows local trust and governance status.
- GitHub Actions runs the dependency-free smoke test and balance simulation on every push and pull request.

## Render deployment

Create a Static Site from this repository on Render. Use build command `node scripts/build.mjs`, publish directory `dist` and Node 24. The included Blueprint can also configure these settings. No database or secrets are required.

The campaign remains an original strategy prototype: the map is schematic, conflict is abstract, and final difficulty tuning remains provisional. Render deployment is live at the link above. The deployed command room and interactive district map were checked in a real browser; broader visual QA and difficulty tuning remain ongoing.

### Campaign tools
- Export save creates a portable JSON backup of the current presidency. Import save validates the file and asks before replacing local progress.
- The Ledger can be filtered by inherited, government and crisis obligations. Sealed records remain unavailable until revealed.
- The policy desk estimates votes before proposing legislation. A forecast is not a promise of final confidence.
- The Treasury shows the projected closing balance and available borrowing headroom. The Term Archive tracks changes after each closed month.
- Civil service salary and provincial petition crises can arise during the later months, depending on national conditions.

