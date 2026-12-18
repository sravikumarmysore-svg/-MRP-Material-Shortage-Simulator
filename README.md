# AeroPlan — MRP & Material Shortage Simulator

A browser-based manufacturing planning demonstration built with HTML, CSS and vanilla JavaScript. It is designed as a portfolio project for Production Planning & Control (PPC), Material Planning and Supply Chain roles.

## Live demo

After enabling GitHub Pages, the site will be available at:

`https://sravikumarmysore-svg.github.io/-MRP-Material-Shortage-Simulator/`

Replace `sravikumarmysore-svg` with your GitHub username.

## Features

- Finished-goods demand input
- Two-level BOM explosion (finished assembly → sub-assemblies → purchased components)
- Stock, open purchase order (PO), open purchase requisition (PR), and safety-stock netting
- Material shortage report with lead-time visibility
- Clear-to-build (CTB) estimate based on the tightest component constraint
- Planner attention list for shortages and long-lead items
- CSV inventory import and CSV shortage-report export
- Responsive layout for desktop and mobile
- No backend, paid service, build step, or software installation required

## Files

```text
MRP-Material-Shortage-Simulator/
├── index.html
├── style.css
├── script.js
├── README.md
└── sample-data/
    ├── bom.csv
    └── inventory.csv
```

## Run locally

Open `index.html` in a modern browser. For normal use, no local server is required.

## Publish with GitHub Pages (browser-only)

1. Sign in at https://github.com.
2. Create a **Public** repository named `MRP-Material-Shortage-Simulator`.
3. Open the new repository and choose **Add file → Upload files**.
4. Upload `index.html`, `style.css`, `script.js`, `README.md`, and the `sample-data` folder. Keep `index.html` at the repository root.
5. Commit the upload to the `main` branch.
6. Open **Settings → Pages**.
7. Under **Build and deployment**, choose **Deploy from a branch**.
8. Select branch `main` and folder `/(root)`, then click **Save**.
9. Wait for the Pages deployment to finish. Open the URL shown in the Pages settings.

## How to use

1. Change customer demand (finished units).
2. Select whether to include safety stock.
3. Select which incoming supply to count: open PO + open PR, open PO only, or stock only.
4. Select **Calculate MRP** (calculations also refresh as inputs change).
5. Review the shortage report, CTB estimate and planner attention list.
6. Use **Export shortage report** to download a CSV.
7. Use **Download CSV template** to get the required inventory import columns, populate it, and use **Import inventory CSV**.

### CSV upload columns

`material,description,stock,openPO,openPR,safetyStock,leadTimeDays`

All quantity values must be numeric and non-negative.

## Calculation logic

For each material:

`Net shortage = MAX(0, gross requirement + safety stock − stock − eligible open supply)`

The supply selector determines which incoming quantities are included:
- **Include open PO + open PR:** stock + open PO + open PR
- **Open PO only:** stock + open PO
- **Stock only:** stock

CTB is estimated from the most constrained component coverage ratio. It is a simplified planning indicator, not a full SAP MRP run.

## Important limitations

This is a demonstration application using fictional aerospace-style codes and sample values. It is not connected to SAP or any ERP. It does not currently model dated receipts, reservations, quality inspection/blocked stock, scrap factors, alternate BOMs, BOM effectivity, lot sizes, minimum order quantities, firmed orders, or capacity constraints. The simple CTB logic assumes all included supply is usable for the planning horizon.

Do not upload confidential company BOMs, customer names, supplier prices, controlled technical data, or export-controlled aerospace information to a public repository.
