# Expiry Alert AI

Expiry Alert AI is a comprehensive **Enterprise Document Expiry & Compliance Management System** designed to track, audit, and analyze business agreements, permits, and policies. Built with a modern dark-slate theme, the application streamlines contract management, automates renewal schedules, computes compliance risk scores, and integrates a powerful AI assistant to eliminate the risk of missed expiration deadlines.

---

## 🚀 Key Features

### 1. Unified Intelligence Dashboard
*   **Compliance Health Index**: A dynamic, real-time score representing overall contract hygiene based on active, warning, and expired status ratios.
*   **Active KPI Trackers**: Total active records, overdue items, critical-priority warnings, and aggregate financial renewal costs.
*   **Visual Spending Forecast**: High-resolution interactive charts showcasing upcoming month-by-month renewal expenditures and departmental budget distributions.

### 2. Interactive AI Assistant (Gemini-Powered)
*   **Context-Aware Chat**: Converse directly with the Expiry Alert compliance advisor to inspect contract details, ask query-based questions (e.g., *"What is the renewal value of the Microsoft Enterprise Software Agreement?"*), or check workloads by manager or department.
*   **Automated Document Search**: Fallback programmatic NLP search is built in to guarantee accurate answers even when API connections are offline.

### 3. Smart Document Management & Lifecycle Actions
*   **Document Ledger**: A rich repository supporting pagination, sorting (by risk score, cost, or expiry date), and filtering by department or status.
*   **Lifecycle Control**: 
    *   **Renew Document**: Extend expirations by a 1-year automatic cycle or customize next-renewal metrics directly.
    *   **Archive / Restore**: Move inactive contracts to the archive or restore them back to the active ledger in one click.
    *   **Purge**: Permanently delete records with administrative safeguards.
*   **Heuristics & AI field extractor (OCR)**: Parse uploaded files or text blocks to extract document names, categories, departments, vendors, values, and expiration dates.

### 4. Bulk CSV Data Ingestion
*   **Bulk Import Module**: Easily parse and bulk-load rows of existing contracts directly into the application with standard headers.

### 5. Detailed Audits & Logs
*   **System Action Ledger**: A robust, filterable activity stream tracking administrative and compliance changes (who renewed, deleted, or updated which document) to satisfy corporate governance rules.

---

## 🛠️ Technology Stack

### **Frontend**
*   **React 18** with **Vite** as the build engine.
*   **Tailwind CSS** for clean, responsive, and responsive utility-based interfaces.
*   **Lucide React** for premium, clean stroke iconography.
*   **Recharts** & **D3** for fluid, dynamic charts.
*   **Framer Motion** (`motion/react`) for responsive layout transitions.

### **Backend Server**
*   **Node.js** with **Express** running in TypeScript (`tsx`).
*   **@google/genai** official SDK for integration with Gemini models.
*   Local persistent file database (`server_db.json`) simulating robust storage operations cleanly.

---

## ⚙️ Environment Configuration

To connect the advanced AI risk grading and conversational capabilities, configure the following key inside a `.env` file at the root:

```env
# Google Gemini Developer Secret Key (keep secure, never expose to client)
GEMINI_API_KEY=your_gemini_api_key_here
```

---

## 📦 Local Installation & Setup

Follow these steps to run the application on your local machine:

### 1. Clone & Navigate
```bash
git clone <repository_url>
cd expiry-alert-ai
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Run in Development Mode
To boot the full-stack server and watch for frontend edits, run:
```bash
npm run dev
```
The server will start on port `3000` (accessible at `http://localhost:3000`).

### 4. Build for Production
To bundle and compile both the frontend and custom Express backend:
```bash
npm run build
```
This command compiles static files into `dist/` and compiles the backend server into a single, optimized file (`dist/server.cjs`) via `esbuild`.

### 5. Start Production Server
```bash
npm start
```

---

## 📂 Architecture & Component Breakdown

*   `server.ts` — The core Express backend setting up the AI middleware, managing simulated state, executing OCR parsing heuristics, and hosting the Gemini chat stream.
*   `src/components/DashboardTab.tsx` — Dynamic summaries, compliance gauges, upcoming expiry tables, and analytics plots.
*   `src/components/RecordsTab.tsx` — The operational contract table, details drawer, renewal/archive/purge controller, OCR upload form, and bulk CSV importer.
*   `src/components/AssistantTab.tsx` — The full-screen conversational intelligence portal connecting managers with the contract database.
*   `src/components/LogsTab.tsx` — Real-time administrative activity trail logs.
*   `src/components/SettingsTab.tsx` — Interface for toggling system rules and managing user information.
