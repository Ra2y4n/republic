import { run } from "./balance";
for (const r of run()) console.log(`${r.name.padEnd(8)} wins ${r.wins.toFixed(0)}%  avg treasury ${r.treasury}m`);
