# Solopreneur OS – Bakery Management System

AI-powered WhatsApp order management dashboard built with **React.js + Vite**, **Tailwind CSS**, **Recharts**, and **Node.js + Express** with local JSON persistence for **Meera's Home Bakery (Bengaluru)**.

---

## Architecture

```text
├── package.json                  # Root Node/Express + concurrently dev/build scripts
├── data/
│   ├── initial_messages.txt      # Baseline 15 WhatsApp messages (12 original + 3 new)
│   ├── messages.json             # Persisted WhatsApp messages JSON store
│   ├── orders.json               # Persisted orders, bills, baking schedules & replies
│   └── replied_state.json        # Persisted answered/unanswered customer reply flags
├── server/
│   ├── index.js                  # Express API server (+ serves built React app)
│   ├── storage.js                # Local JSON persistence & transcript mutations
│   └── engine/
│       ├── config.js             # Menu pricing, 4 kg capacity, 24h notice, assumptions
│       ├── parser.js             # WhatsApp parser (orders, mods, cancellations, payments)
│       ├── billing.js            # Cupcake bundles, repeat discounts, delivery fee, balances
│       ├── planner.js            # 24h notice checks, 0.5 kg rule, daily 4 kg capacity & overflow
│       ├── replies.js            # Customer WhatsApp reply generator
│       └── processor.js          # Full state orchestrator & Recharts data builder
├── client/
│   ├── package.json              # React, Vite, Tailwind CSS, Recharts, Lucide icons
│   └── src/
│       ├── App.jsx               # Dark blue sidebar + white SaaS dashboard + 6 views
│       └── components/           # Overview, Orders, Billing, Baking, Replies, Messages
└── tests/
    ├── engine.test.js            # Business logic & calculation verification tests
    └── api.test.js               # Express API & JSON persistence integration tests
```

---

## Exact Terminal Commands to Run

### Option 1: Development Mode (Express API + Vite HMR)
```powershell
npm install
npm --prefix client install
npm run dev
```
Then open: **http://localhost:5173** (API runs on `http://localhost:3001`).

### Option 2: Production Build (Single Node.js Server)
```powershell
npm install
npm --prefix client install
npm run build
npm start
```
Then open: **http://localhost:3001**

### Run Automated Tests
```powershell
node --test tests/engine.test.js tests/api.test.js
```

---

## Verified 15-Message Metrics

- **Active Order Value:** ₹7,533 (`Rohit ₹1,145 + Kavya ₹2,088 + Imran ₹1,900 + Divya ₹1,520 + Neha ₹880`)
- **Amount Paid:** ₹2,145 (`Rohit ₹1,145 FULLY PAID + Kavya ₹1,000 GPay advance`)
- **Amount Pending:** ₹5,388 (`Kavya ₹1,088 + Imran ₹1,900 + Divya ₹1,520 + Neha ₹880`)
- **Thursday Cake Demand:** `5 kg` (`Kavya 2 kg + Imran 2 kg + Neha 1 kg`) vs. **4 kg** daily limit → **1 kg overflow** (Neha flagged as `Pending Capacity Confirmation` with reschedule prompt to Friday/Saturday)
