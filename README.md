# 🛡️ CPSL — Cyber-Physical Security Layer

[![Netlify Status](https://api.netlify.com/api/v1/badges/a3f695eb-3cb2-4817-b62c-a633bdb3d84b/deploy-status)](https://app.netlify.com/projects/cyberphysicalsecuritylayer/deploys)

**Next.js TRL 4 interactive prototype for evidence-grade cyber-physical incident reconstruction targeting UK SMEs.**

Built around the 4-stage **Incident Reconstruction Engine (IRE)** with capture-time integrity sealing, cross-modal clock reconciliation, an Observed `[O]` / Inferred `[I]` Evidence Graph & Gap Ledger, and constrained plain-English narratives.

## 🚀 Features

- ✅ **4-Stage IRE Pipeline (TRL 4):**
  - **Stage A:** Ingest & Integrity Seal (SHA-256 + hourly Merkle root, edge-only video & raw logs)
  - **Stage B:** Cross-Modal Clock Reconciliation (`true time = (1 + α) × device time + β`)
  - **Stage C:** Evidence Graph & Gap Ledger (separates Observed `[O]` facts from Inferred `[I]` links)
  - **Stage D:** Constrained Narrative Compiler & Suspicion Chain with evidence IDs
- ✅ **Isolated Per-Site Workspaces** — Separate cameras, telemetry feeds, clock profiles, and incident queues
- ✅ **3 Commercial Plans** — Core (`£199/mo`), Pro (`£449/mo`), and Multi-site (`£1,200/4 sites/mo`) enforced live across the UI
- ✅ **Sealed Evidence Packs & Insurer Risk Reports** — Printable/PDF-ready chain-of-custody reports
- ✅ **Persistent Demo State** — Client-side `localStorage` + React Context (`output: 'export'` static build for Netlify)

## 🔗 Links

- 🌐 **Live App:** https://cyberphysicalsecuritylayer.netlify.app
- 💻 **GitHub:** https://github.com/muhammadashhar138-CPSL/cpsl-platform
- 📊 **Netlify Dashboard:** https://app.netlify.com/projects/cyberphysicalsecuritylayer

## 🏃 Quick Start

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Open browser
# http://localhost:3000
```

### Demo Credentials
- **Email:** `test@cpsl.co.uk`
- **Password:** `demo123456`
- Or click **🎭 Demo Login**

## 📋 Demo Flow

1. Click **🎭 Demo Login** (opens Multi-Site Overview on the default Multi-site plan).
2. Select a site (e.g. **Western Deals Ltd — Birmingham Warehouse**) or create a new Day-0 site via **+ Add New Site**.
3. Click **▶ Start Monitoring** to stream metadata-only events (auto-triggers a tailored Suspicion Chain after **18 seconds**), or click **⚡ Simulate Incident** to trigger one immediately (alternates between Physical → Cyber Intrusion and Tailgating scenarios).
4. Review the `[O]` / `[I]` Suspicion Chain, rate the narrative (`Useful` / `Noise` / `Unsure`), complete response actions on **Incident Detail**, and export a **Sealed Evidence Pack** or **Insurer Risk Report**.

## 🏗️ Architecture

- **Frontend:** Next.js 16 (`output: 'export'`), React 19, TypeScript
- **State Management:** React Context + `useReducer` persisted to `localStorage` (`cpsl_v2`)
- **Deployment:** Netlify static export (`out/`)

## 📦 Build

```bash
npm run lint
npm run build
```

## 📄 License

© 2026 Cyber-Physical Security Layer Ltd. All rights reserved.
