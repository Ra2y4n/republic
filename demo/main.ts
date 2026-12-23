import { newGame } from "../src/engine/newGame";
import { endMonth, propose, payDebt, courtParty, confidenceVote, type State } from "../src/engine/turn";
import { currentEvent, choose } from "../src/engine/events";
import { support } from "../src/engine/parliament";
import policies from "../src/data/policies.json";

let s: State = newGame("meren-1980"), result = "";
const app = document.getElementById("app")!;
const btn = (act: string, arg: string | number, label: string, off = false) =>
  `<button data-a="${act}" data-v="${arg}" ${off || (result && act !== "new") ? "disabled" : ""}>${label}</button>`;

function render() {
  const e = currentEvent(s);
  const stats = Object.entries({ ...s.stats, support: support(s.parties) }).map(([k, v]) => `<div>${k}<b>${Math.round(v)}</b></div>`).join("");
  app.innerHTML = `<h1>The Republic: engine test</h1>
<p>Month ${s.month} of 12. Treasury ${Math.round(s.treasury)}m. Political capital ${s.capital}.</p><div class="g">${stats}</div>
${result ? `<h2>${result}</h2>` : s.month >= 12 ? btn("vote", "", "Call the confidence vote") : e ? `<h2>${e.title}</h2>${e.choices.map((c, i) => btn("event", i, c.label)).join("")}` : btn("next", "", "End month")}
<h2>Debts</h2>${s.ledger.map((d) => `<p>${d.title}: ${d.status.replace("_", " ")} ${d.status === "fulfilled" || d.status === "disputed" ? "" : btn("pay", d.id, `Pay ${d.cost}m`)}</p>`).join("")}
<h2>Policies</h2>${policies.map((p) => btn("policy", p.id, `${p.name} (${p.pc})`, s.capital < p.pc || s.enacted.some((x) => x.id === p.id))).join("")}
<h2>Lobby a party (3 capital, once each)</h2>${s.parties.map((p) => btn("court", p.id, `${p.id}: ${p.attitude.toFixed(1)}`, s.capital < 3 || s.courted.includes(p.id))).join("")}
<h2>Clues and actions</h2>${[...s.log].reverse().map((l) => `<p>${l}</p>`).join("") || "<p>Nothing observed yet.</p>"}
<hr>${btn("new", "", "New game")}`;
}

app.addEventListener("click", (ev) => {
  const { a, v = "" } = (ev.target as HTMLElement).dataset;
  if (!a) return;
  if (a === "next") s = endMonth(s);
  if (a === "event") s = choose(s, Number(v));
  if (a === "pay") s = payDebt(s, v);
  if (a === "court") s = courtParty(s, v);
  if (a === "policy") {
    const before = s.enacted.length;
    s = propose(s, v);
    if (s.enacted.length === before) s = { ...s, log: [...s.log, `Month ${s.month}: the ${v} proposal did not pass.`] };
  }
  if (a === "vote") { const n = confidenceVote(s); result = `${n} votes of 120. ${n >= 61 ? "You survive." : "You lose the Assembly."}`; }
  if (a === "new") { s = newGame(String(Date.now())); result = ""; }
  render();
});
render();
