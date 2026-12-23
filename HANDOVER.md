# The Republic: handover notes

A single-player, turn-based political strategy game. You are the President of the fictional republic of Selvara in 1980.

## What exists
- **Design bible** (separate document, not in this zip): characters, Ledger specification, 20 policy choices, 37 events, legacy scoring, architecture.
- **prototype/the-republic.html**: the illustrated playable version (title scene, prologue, portraits). It has its OWN older logic and does not use `src/engine`.
- **src/engine + src/data**: the newer TypeScript engine, with tests.
- **prototype/engine-test.html**: plain page for playing the new engine.

## Run it
Open either HTML file in a browser. For the code (needs Node.js): `npm install`, `npm test`, `npm run typecheck`, `npm run balance`, `npm run demo` (writes dist/engine-test.html).

## In the engine now
Seeded randomness, monthly turn, budget and copper shock, Support from party attitudes, debts (pay, lapse into dispute), compounding crises, borrowing limit, lobbying, confidence vote, 6 policies, 5 events, 10 characters with clues and one action each. Refusal and renegotiation exist as functions but the turn and demo do not offer them.

## Missing
Most policies and events, Ledger visibility levels and political credit, secrets being exposed, traits affecting behaviour, stat drift and reported (imperfect) values, endings, Legacy Report, History Books, Last Day, save/load, React UI, final report. Later stages (war, occupation, diplomacy) are not started.

## Known issues
- Balance (200 seeds per bot): tax+pay 60% wins, pay-only 30%, random 1%, building and doing nothing 0%. Tuned on the same seeds it was tested on.
- The Treasury goes far too negative; the penalties are weak.
- Code differs from the design bible in places (values in src/data/tuning.json, lobbying, event details). Decide which is correct.
- The older prototype is too easy: always taking the first choice wins.

## Suggested next steps
Finish events and policies, make the building strategy viable, fix the economy, add save/load, then build the React UI on this engine.

## Git
Commit author is a placeholder ("Project Owner"). Change it before publishing if needed.
