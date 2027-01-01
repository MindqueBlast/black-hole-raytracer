import { downloadBlob } from "./download.js";
const card = document.getElementById("convergence");
const curve = card.querySelector(".curve");
const range = card.querySelector("input");
const save = card.querySelector("button");
curve.textContent = "Loading recorded measurements…";
async function show() {
  const response = await fetch("/research/numeric-validation.json");
  if (!response.ok) throw Error();
  const results = (await response.json()).results;
  const get = (key) => results.find((r) => r.test === key);
  const { rows, summary } = get("T5");
  const capture = get("T3").summary,
    deflection = get("T2").summary;
  const table = document.createElement("table");
  table.className = "prediction-table";
  table.innerHTML = `<caption>Recorded Float64 results</caption><thead><tr><th>Quantity</th><th>Predicted</th><th>Measured</th></tr></thead><tbody>
 <tr><th>Capture threshold (rₛ)</th><td>${capture.exact}</td><td>${capture.bc}</td></tr>
 <tr><th>Deflection coefficient</th><td>${deflection.expectedCoefficient.toFixed(6)}</td><td>${deflection.extrapolatedCoefficient.toFixed(6)}</td></tr>
 <tr><th>Convergence order</th><td>${summary.expected}</td><td>${summary.order.toFixed(4)}</td></tr></tbody>`;
  const box = document.createElement("div");
  box.className = "prediction-wrap";
  box.tabIndex = 0;
  box.append(table);
  card.before(box);
  const estimate = (r) =>
    rows[0].error * (r.eps / rows[0].eps) ** summary.expected;
  const x = (i) => 62 + 91 * i,
    y = (error) => 52 + (-6 - Math.log10(error)) * 30;
  function draw() {
    const index = Number(range.value),
      row = rows[index];
    const ratio = row.error / estimate(row);
    card.querySelector("output").textContent =
      row.eps + " · " + (100 * (ratio - 1)).toFixed(2) + "% vs. prediction";
    const grid = Array.from(
      { length: 7 },
      (_, i) =>
        `<path d="M55 ${52 + 30 * i}h380" stroke="#ddd5ca"/><text x="9" y="${56 + 30 * i}">1e−${i + 6}</text>`,
    ).join("");
    curve.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 313" width="920" height="626" role="img" aria-label="Angular error on a log scale against halved step scales">
    <rect width="460" height="313" fill="#fffaf2"/>
    <g font-family="sans-serif" font-size="12" fill="#352c25">
    <text x="12" y="21" font-size="14">T5 · Absolute angular error (rad)</text>
    ${grid}
    <path stroke="#a44112" fill="none" stroke-width="2.5" d="M${rows.map((r, i) => [x(i), y(r.error)]).join("L")}"/>
    <path stroke="#162335" fill="none" stroke-dasharray="5 4" stroke-width="1.6" d="M${rows.map((r, i) => [x(i), y(estimate(r))]).join("L")}"/>
    ${rows.map((r, i) => `<circle cx="${x(i)}" cy="${y(r.error)}" r="${i === index ? 7 : 4}" fill="#a44112" stroke="white"/><text x="${x(i)}" y="251" text-anchor="middle">${r.eps}</text>`).join("")}
    <text x="12" y="278">ε = ${row.eps} · measured ${row.error.toExponential(4)} · predicted ${estimate(row).toExponential(4)}</text>
    <text x="12" y="298">Dashed: fourth-order scaling anchored at ε = 0.08</text>
   </g></svg>`;
  }
  range.disabled = save.disabled = false;
  range.oninput = draw;
  curve.onclick = (e) => {
    const r = curve.getBoundingClientRect();
    range.value = Math.round(
      (((e.clientX - r.left) * 460) / r.width - 62) / 91,
    );
    draw();
  };
  save.onclick = () =>
    downloadBlob(
      "T5-convergence-comparison.svg",
      new Blob([curve.innerHTML], { type: "image/svg+xml" }),
    );
  draw();
}
show().catch(() => {
  curve.textContent =
    "Measurements unavailable. Download the Float64 data below or reload to retry.";
});
