// AeroPlan MRP Simulator
// All calculations run locally in the browser. No server or external library is required.

const demo = {
  // BOM quantities are required per one finished aircraft bracket assembly.
  bom: [
    { parent: "FG-100", child: "SFG-200", qty: 1, level: 1 },
    { parent: "FG-100", child: "SFG-300", qty: 2, level: 1 },
    { parent: "SFG-200", child: "RM-101", qty: 2, level: 2 },
    { parent: "SFG-200", child: "RM-102", qty: 4, level: 2 },
    { parent: "SFG-300", child: "RM-103", qty: 1, level: 2 },
    { parent: "SFG-300", child: "RM-104", qty: 3, level: 2 }
  ],
  inventory: [
    { material: "SFG-200", description: "Machined support sub-assembly", stock: 35, openPO: 20, openPR: 0, safetyStock: 5, leadTimeDays: 12 },
    { material: "SFG-300", description: "Precision bracket sub-assembly", stock: 190, openPO: 0, openPR: 15, safetyStock: 10, leadTimeDays: 18 },
    { material: "RM-101", description: "Aluminium alloy plate 7075-T6", stock: 180, openPO: 100, openPR: 40, safetyStock: 30, leadTimeDays: 21 },
    { material: "RM-102", description: "Aerospace fastener NAS series", stock: 360, openPO: 100, openPR: 0, safetyStock: 50, leadTimeDays: 28 },
    { material: "RM-103", description: "Titanium bar Ti-6Al-4V", stock: 80, openPO: 40, openPR: 20, safetyStock: 25, leadTimeDays: 35 },
    { material: "RM-104", description: "Certified aerospace bushing", stock: 500, openPO: 0, openPR: 0, safetyStock: 60, leadTimeDays: 14 }
  ]
};

let inventory = structuredClone(demo.inventory);
let latestRows = [];

const $ = (id) => document.getElementById(id);
const number = (value) => Math.max(0, Number(value) || 0);
const fmt = (value) => Math.round(value).toLocaleString("en-IN");

function explodeRequirements(finishedDemand) {
  // Calculate sub-assembly demand first, then explode each sub-assembly into raw materials.
  const requirements = {};
  const subAssemblies = demo.bom.filter(row => row.level === 1);
  const rawRows = demo.bom.filter(row => row.level === 2);

  subAssemblies.forEach(row => {
    requirements[row.child] = (requirements[row.child] || 0) + finishedDemand * row.qty;
  });

  rawRows.forEach(row => {
    const parentDemand = requirements[row.parent] || 0;
    requirements[row.child] = (requirements[row.child] || 0) + parentDemand * row.qty;
  });

  // Include sub-assemblies and raw materials in the report.
  return requirements;
}

function calculate() {
  const demand = number($("demandInput").value);
  const requirements = explodeRequirements(demand);
  const safetyIncluded = $("safetyPolicy").value === "include";
  const supplyPolicy = $("supplyPolicy").value;

  latestRows = inventory.map(item => {
    const gross = requirements[item.material] || 0;
    const safety = safetyIncluded ? number(item.safetyStock) : 0;
    const stock = number(item.stock);
    const po = (supplyPolicy === "all" || supplyPolicy === "po") ? number(item.openPO) : 0;
    const pr = supplyPolicy === "all" ? number(item.openPR) : 0;
    const available = stock + po + pr;
    const net = Math.max(0, gross + safety - available);
    const surplus = Math.max(0, available - gross - safety);
    return { ...item, gross, safety, stock, po, pr, available, net, surplus };
  });

  renderTable(latestRows);
  renderSummary(demand, latestRows);
  renderActions(latestRows);
  renderBom(demand);
}

function renderTable(rows) {
  $("materialTable").innerHTML = rows.map(row => {
    const status = row.net > 0 ? "Shortage" : (row.available < row.gross + row.safety + row.leadTimeDays ? "Review" : "Covered");
    const className = row.net > 0 ? "short" : (status === "Review" ? "watch" : "covered");
    return `<tr>
      <td class="material-code">${row.material}</td><td>${row.description}</td>
      <td class="num">${fmt(row.gross)}</td><td class="num">${fmt(row.stock)}</td>
      <td class="num">${fmt(row.po)}</td><td class="num">${fmt(row.pr)}</td>
      <td class="num">${fmt(row.safety)}</td><td class="num"><strong>${fmt(row.net)}</strong></td>
      <td>${row.leadTimeDays} days</td><td><span class="status ${className}">${status}</span></td>
    </tr>`;
  }).join("");
  $("materialCount").textContent = `${rows.length} materials`;
}

function renderSummary(demand, rows) {
  const grossTotal = rows.reduce((sum, row) => sum + row.gross, 0);
  const shortageTotal = rows.reduce((sum, row) => sum + row.net, 0);
  const shortageRows = rows.filter(row => row.net > 0);
  // Estimate buildable finished units from the tightest component coverage ratio.
  const ratios = rows.filter(row => row.gross > 0).map(row => {
    const usable = row.available - row.safety;
    return Math.max(0, usable / row.gross) * demand;
  });
  const ctb = demand === 0 || ratios.length === 0 ? 0 : Math.min(demand, Math.floor(Math.min(...ratios)));
  const pct = demand === 0 ? 0 : Math.min(100, (ctb / demand) * 100);

  $("grossDemandKpi").textContent = fmt(grossTotal);
  $("shortageKpi").textContent = fmt(shortageTotal);
  $("shortMaterialsKpi").textContent = fmt(shortageRows.length);
  $("ctbKpi").textContent = `${fmt(ctb)} / ${fmt(demand)}`;
  $("ctbUnits").textContent = fmt(ctb);
  $("ctbProgress").style.width = `${pct}%`;
  $("demandSummary").textContent = fmt(demand);
  $("buildGap").textContent = fmt(Math.max(0, demand - ctb));
  $("ctbExplanation").textContent = demand === 0
    ? "Enter a demand quantity to calculate build feasibility."
    : `${fmt(ctb)} of ${fmt(demand)} units are supported by the current stock and selected incoming supply assumptions (${Math.round(pct)}%).`;
}

function renderActions(rows) {
  const shortages = rows.filter(row => row.net > 0).sort((a,b) => b.net - a.net);
  const longLead = rows.filter(row => row.gross > 0 && row.leadTimeDays >= 28);
  const items = [];
  shortages.slice(0, 4).forEach(row => items.push({
    cls: "critical", title: `Expedite / confirm ${row.material}`,
    text: `${fmt(row.net)} units short; stated lead time ${row.leadTimeDays} days. Confirm supplier commit date and alternate source.`
  }));
  longLead.filter(row => !shortages.some(s => s.material === row.material)).slice(0, 2).forEach(row => items.push({
    cls: "", title: `Monitor long-lead item ${row.material}`,
    text: `${row.leadTimeDays}-day lead time. Validate PO schedule against the production need date.`
  }));
  if (!items.length) items.push({ cls: "good", title: "No material shortages identified", text: "Current sample supply covers the calculated gross requirements and selected safety-stock policy." });
  $("actionList").innerHTML = items.map(item => `<div class="action-item ${item.cls}"><strong>${item.title}</strong>${item.text}</div>`).join("");
}

function renderBom(demand) {
  const rows = demo.bom.map(row => {
    const total = demand * (row.level === 1 ? row.qty : row.qty * (demo.bom.find(x => x.child === row.parent)?.qty || 1));
    return `<div class="bom-row level-${row.level}">
      <span class="bom-code">${row.child}</span><span>${row.level === 1 ? "Sub-assembly" : "Purchased component"}</span>
      <span class="bom-qty">${row.qty} per ${row.parent} · ${fmt(total)} total</span>
    </div>`;
  });
  $("bomTree").innerHTML = `<div class="bom-row"><span class="bom-code">FG-100</span><strong>Finished assembly</strong><span class="bom-qty">${fmt(demand)} units planned</span></div>${rows.join("")}`;
}

function downloadFile(filename, content, type = "text/csv") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function exportReport() {
  if (!latestRows.length) calculate();
  const headers = ["material","description","grossRequirement","stock","openPO","openPR","safetyStock","netShortage","leadTimeDays","status"];
  const lines = latestRows.map(row => [
    row.material, `"${row.description.replaceAll('"','""')}"`, row.gross, row.stock, row.po, row.pr,
    row.safety, row.net, row.leadTimeDays, row.net > 0 ? "Shortage" : "Covered"
  ].join(","));
  downloadFile("aeroplan-material-shortage-report.csv", [headers.join(","), ...lines].join("\n"));
}

function downloadTemplate() {
  const csv = "material,description,stock,openPO,openPR,safetyStock,leadTimeDays\nRM-101,Aluminium alloy plate 7075-T6,180,100,40,30,21\n";
  downloadFile("inventory-upload-template.csv", csv);
}

function parseCsvLine(line) {
  // Small CSV parser supporting quoted fields and commas inside quoted descriptions.
  const result = []; let value = ""; let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"' && line[i + 1] === '"' && quoted) { value += '"'; i++; }
    else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) { result.push(value.trim()); value = ""; }
    else value += char;
  }
  result.push(value.trim());
  return result;
}

function importInventory(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const lines = String(reader.result).trim().split(/\r?\n/);
      const headers = parseCsvLine(lines.shift()).map(x => x.toLowerCase());
      const required = ["material","description","stock","openpo","openpr","safetystock","leadtimedays"];
      if (!required.every(key => headers.includes(key))) throw new Error("CSV is missing one or more required columns.");
      const imported = lines.filter(Boolean).map(line => {
        const cells = parseCsvLine(line);
        const row = Object.fromEntries(headers.map((key,index) => [key,cells[index] ?? ""]));
        return {
          material: row.material, description: row.description, stock: number(row.stock),
          openPO: number(row.openpo), openPR: number(row.openpr), safetyStock: number(row.safetystock),
          leadTimeDays: number(row.leadtimedays)
        };
      });
      if (!imported.length) throw new Error("No inventory rows found in the CSV.");
      inventory = imported;
      calculate();
      alert(`Imported ${imported.length} inventory rows. Materials not present in the sample BOM will show zero gross demand.`);
    } catch (error) { alert(`Import failed: ${error.message}`); }
    $("inventoryUpload").value = "";
  };
  reader.readAsText(file);
}

$("calculateBtn").addEventListener("click", calculate);
$("exportBtn").addEventListener("click", exportReport);
$("downloadCsvBtn").addEventListener("click", downloadTemplate);
$("resetBtn").addEventListener("click", () => {
  inventory = structuredClone(demo.inventory);
  $("demandInput").value = 120;
  $("safetyPolicy").value = "include";
  $("supplyPolicy").value = "all";
  calculate();
});
["demandInput","safetyPolicy","supplyPolicy"].forEach(id => $(id).addEventListener("input", calculate));
$("inventoryUpload").addEventListener("change", event => {
  if (event.target.files[0]) importInventory(event.target.files[0]);
});

// Calculate once when the page opens so the dashboard has a useful first view.
calculate();
