<div align="center">

# <code>&lt;/S&gt;caffold</code> — Developer Workspace & Identity OS

**A unified, closed-loop developer workspace connecting identity, task tracking, ambient AI copilot, live showcase, and ATS resume compilation.**

[![Chitkara University](https://img.shields.io/badge/Chitkara%20University-CSE--25CSE0203-blue?style=for-the-badge)](https://www.chitkara.edu.in/)
[![Group](https://img.shields.io/badge/Group-3G5-orange?style=for-the-badge)](#-team--module-ownership)
[![React](https://img.shields.io/badge/React-18%2F19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![MySQL](https://img.shields.io/badge/MySQL-Express%20API-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](./database/scaffold_dbms.sql)
[![Groq AI](https://img.shields.io/badge/Groq%20AI-Llama%20%2F%20GPT--OSS-f55036?style=for-the-badge)](https://groq.com/)
[![License](https://img.shields.io/badge/License-Proprietary%20Academic-red?style=for-the-badge)](#-proprietary-academic-notice-not-open-source)

---

### 🌐 Live Production Deployment
**Production URL**: [https://scaffold-app-90278.web.app](https://scaffold-app-90278.web.app)  
*Continuous deployment via Firebase Hosting with SPA client-side rewrite rules.*

---

</div>

> [!IMPORTANT]
> ### 🔒 PROPRIETARY ACADEMIC WORK — NOT OPEN SOURCE
> **This repository and codebase are NOT open source.**  
> This project is a proprietary academic engineering evaluation submission for **Chitkara University (Course 25CSE0203 — Front End Engineering-II)** by **Group 3G5**. It is **NOT** licensed under MIT, Apache, GPL, BSD, or any other open-source or copyleft license. No commercial rights, re-distribution permissions, public re-hosting rights, or assignment re-use rights are granted. See the [full proprietary notice](#-proprietary-academic-notice-not-open-source) at the bottom of this document.

---

## 📌 Executive Summary

Modern developers often scatter their identity across disconnected tools: a Markdown file for task tracking, a static resume in Google Docs, a fragmented GitHub portfolio, and generic ChatGPT prompts for interview prep.

**Scaffold** solves this by enforcing a **continuous, closed-loop developer data architecture**:

```
[ Developer Profile ] ──► [ AI Recommendations ] ──► [ Kanban Tracker ]
         ▲                                                    │
         │                                                    ▼
[ ATS Resume Sheet ] ◄────────────────────────────── [ Portfolio Showcase ]
```

1. **Profile**: Users configure their target role, contact details, core technical competencies, and bio once.
2. **AI Recommendations**: Groq-powered AI reads the live profile to suggest tailored system architectures and project ideas.
3. **Kanban Tracker**: Tasks are managed across *To-Do*, *In Progress*, and *Done* states, syncing asynchronously to Cloud Firestore.
4. **Portfolio Showcase**: Completed (*Done*) projects automatically feed into a responsive, public/private shareable developer portfolio.
5. **ATS Resume**: All profile records and verified completed projects compile instantly into an ATS-friendly, printable PDF sheet.

---

## ⚡ Key Highlights & Core Capabilities

### 1. 🎛️ Workspace Settings Slide-Over Drawer
Accessible via the navbar gear icon or pressing <kbd>?</kbd> / <kbd>Shift + /</kbd>:
- **💾 Data Management & Backup**:
  - **Export JSON**: Download a complete backup of workspace state (profile, projects, and UI preferences).
  - **Import JSON**: Restore or merge workspace state from a backup file with automatic schema validation.
  - **Purge Cache**: Reset local storage without touching authenticated Firestore cloud records.
- **🎨 Appearance & UX Customization**:
  - **Reduce Motion & Glow**: Disables intense CRT/neon bloom and animations for low-power devices.
  - **Compact Density**: Tightens row and card padding for dense workstation displays.
  - **Default Landing Route**: Configure whether Scaffold boots into Home (`/`), Dashboard (`/dashboard`), or Tracker (`/tracker`).
- **🌐 Public Portfolio Visibility**:
  - Toggle showcase between **Public** (shareable at `/u/:userId`) and **Private** (persisted to Firestore via `isPublic`).
  - One-click public showcase link copy (`/u/<uid>`), accessible to recruiters without requiring login.
- **☁️ Cloud Data Sync Status**:
  - Honest status indicator: `● Synced` (authenticated), `● Syncing...` (active request), or `○ Local Session`.
  - Live timestamp tracking (*Last sync: [time]*).
  - **Sync Now** button: Actively re-fetches documents (`getProfile` + `getProjects`) from Cloud Firestore to refresh client cache.
- **ℹ️ System Diagnostics**:
  - Real-time client storage footprint monitor (KB size and active keys count).
  - Framework runtime info (React 18/19, Vite 5, Cloud Firestore).

---

### 2. 🤖 Multi-Tier AI Intelligence Architecture
Scaffold implements three specialized AI touchpoints engineered for different developer workflows:

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                                  Scaffold AI Ecosystem                                  │
├──────────────────────────┬─────────────────────────────┬────────────────────────────────┤
│ 🟢 Ambient Floating      │ 🟣 Deep-Work Assistant      │ 🎙️ Mock Interview Arena        │
│    (AiBubble.jsx)        │    (Assistant.jsx)          │    (Interview.jsx)             │
├──────────────────────────┼─────────────────────────────┼────────────────────────────────┤
│ • Pinned on EVERY page   │ • Full-screen deep session  │ • Technical interview prep     │
│ • Zero-latency site FAQs │ • Multi-mode coach (4 modes)│ • 5 tracks (Viva/React/Cloud)  │
│ • Live user & ATS lookup │ • Comprehensive ATS audits  │ • Real-time 1–10 AI scoring    │
│ • Strictly scoped guards │ • System architecture docs  │ • 1-Click Kanban task creation │
└──────────────────────────┴─────────────────────────────┴────────────────────────────────┘
```

- **Shared Service Layer (`src/services/aiService.js`)**: All AI modules share a single, unified Groq Cloud API service (`openai/gpt-oss-20b`), ensuring zero duplicate network code, consistent error handling, and robust local keyword heuristic fallbacks for offline reliability.
- **Strict Ambient Guardrails**: If an off-topic query or deep-work query is sent to `AiBubble`, it politely redirects the user to `/assistant` or `/interview`.

---

### 3. ⌨️ Keyboard Accelerators & Master Shortcut Reference
Scaffold is engineered as a keyboard-first Developer OS. Every primary action, route transition, and dialog can be triggered via hardware keystrokes:

| Shortcut | Action | Scope | Description |
|---|---|---|---|
| <kbd>Ctrl + K</kbd> or <kbd>/</kbd> | **Command Palette** | Global | Opens fuzzy command & search palette with keyboard navigation |
| <kbd>Alt + F</kbd> | **Toggle Full Screen** | Global | Enters/exits native HTML5 full-screen mode with on-screen exit badge |
| <kbd>Alt + 1</kbd> | **Navigate to Home** | Global | Jump to `/` (Landing Page) |
| <kbd>Alt + 2</kbd> | **Navigate to Dashboard** | Global | Jump to `/dashboard` (Developer Metrics & ATS Index) |
| <kbd>Alt + 3</kbd> | **Navigate to Profile** | Global | Jump to `/profile` (Developer Identity Hub) |
| <kbd>Alt + 4</kbd> | **Navigate to Tracker** | Global | Jump to `/tracker` (Kanban Task Board) |
| <kbd>Alt + 5</kbd> | **Navigate to Portfolio** | Global | Jump to `/portfolio` (Live Showcase) |
| <kbd>Alt + 6</kbd> | **Navigate to Resume** | Global | Jump to `/resume` (ATS Printable Sheet) |
| <kbd>Alt + 7</kbd> | **Navigate to Assistant** | Global | Jump to `/assistant` (Deep-Work AI Workspace) |
| <kbd>Alt + 8</kbd> | **Navigate to Interview** | Global | Jump to `/interview` (AI Mock Interview & Viva Prep Arena) |
| <kbd>Alt + N</kbd> | **Quick Add Card** | Tracker | Opens new project task creation modal |
| <kbd>Alt + E</kbd> / <kbd>Ctrl + P</kbd> | **Export / Print Resume** | Global / Resume | Triggers browser-native `@media print` PDF generator |
| <kbd>Alt + A</kbd> | **Focus AI Copilot** | Global | Opens or focuses the ambient bottom-right AI bubble |
| <kbd>Alt + L</kbd> | **Sign Out Modal** | Global | Triggers account sign-out confirmation dialog |
| <kbd>?</kbd> or <kbd>Shift + /</kbd> | **Workspace Settings** | Global | Slides out the Settings & Backup drawer |
| <kbd>T</kbd> | **Cycle Theme** | Global | Cycles between **Dark**, **Light**, and **Cyber** (CRT Scanlines) |
| <kbd>Esc</kbd> | **Dismiss Modal/Drawer** | Global | Universally closes open popups, drawers, or command palette |
| <kbd>↑</kbd> / <kbd>↓</kbd> + <kbd>Enter</kbd> | **Palette Navigation** | Modal | Traverses command palette items with auto-scrolling viewport |

---

### 4. 📊 Developer Modules Breakdown

| Module | Route | Key Capabilities |
|---|---|---|
| **Terminal Boot** | `/boot` | Animated terminal boot sequence simulating hardware checks and environment setup. |
| **Authentication** | `/login` | Firebase Auth (Email/Password + Google OAuth), custom math Security Check challenge, password visibility toggles, and self-service password reset. |
| **Home OS** | `/` | Platform entry point with interactive metrics, tech stack tags, and quick-action triggers. |
| **Dashboard** | `/dashboard` | Developer OS overview with automated **Profile Readiness %**, **ATS Index Score (0–100)**, Kanban project metrics, and AI career cards. |
| **Profile Hub** | `/profile` | Comprehensive developer identity form (target role, languages, frameworks, dev tools, bio, education, social links) synced to Cloud Firestore. |
| **Kanban Tracker** | `/tracker` | Drag-and-drop task board with **To-Do**, **In Progress**, and **Done** columns, real-time CRUD, status dropdowns, and search filtering. |
| **Portfolio Showcase** | `/portfolio` | Authenticated developer showcase preview auto-populated from completed tracker projects and verified skills, with 1-click public URL sharing. |
| **Public Dynamic Portfolio** | `/u/:userId` | Unauthenticated, recruiter-ready dynamic route (`useParams`) that fetches a developer's public profile and projects directly from Firestore while respecting private draft mode. |
| **ATS Resume Sheet** | `/resume` | Standardized, single-page ATS-compliant resume compiled directly from profile and project history. Exportable to PDF using browser-native `@media print` styling. |
| **AI Assistant** | `/assistant` | Deep-work generative intelligence console with 4 dedicated coaching modes: *ATS Resume Coach*, *Project Inspiration*, *Portfolio Bio Writer*, and *System Architecture*. |
| **AI Mock Interview & Viva Prep** | `/interview` | Interactive technical screening & viva defense cockpit with 5 specialized tracks (Scaffold Viva Defense, Frontend React, Backend, System Design, Behavioral), live stopwatch, code scratchpad, turn-by-turn AI evaluation, and 1-click Kanban task creation. |
| **Terminal 404** | `*` (Catch-all) | Custom terminal-themed error diagnostic console (`404_`) displaying simulated curl response, invalid path telemetry, and instant recovery links. |

---

### 5. 📈 ATS Scoring Algorithm & Profile Readiness Engine
Scaffold incorporates a real-time mathematical scoring engine in `Dashboard.jsx` that computes two distinct developer benchmarks:

1. **Profile Readiness Index (0–100%)**:
   - Evaluates form completion: Name, Target Role, Contact Details, Bio (>50 chars), Skills (Languages, Frameworks, Tools), and Education.
   - Provides granular missing-field checklists to guide developers toward a complete profile.

2. **ATS Optimization Score (0–100 Index)**:
   - Evaluates resume competitiveness based on real industry hiring criteria:
     - **Contact & Role Clarity (25%)**: Complete title, email, phone, location, and GitHub/LinkedIn URLs.
     - **Skill Density & Categorization (30%)**: Structured balance of programming languages, modern frameworks, and developer tooling.
     - **Project Execution & Proof-of-Work (35%)**: Minimum of 2 completed projects (`Done` column) with live demo and GitHub repository links.
     - **Summary & Impact Keywords (10%)**: Bio length and action-oriented phrasing.

---

## 🏗️ System Architecture

```
                          ┌──────────────────────────┐
                          │   React 18/19 Root SPA   │
                          │        (App.jsx)         │
                          └─────────────┬────────────┘
                                        │
           ┌────────────────────────────┼────────────────────────────┐
           ▼                            ▼                            ▼
┌──────────────────────┐     ┌──────────────────────┐     ┌──────────────────────┐
│  AuthContext.jsx     │     │  ProfileContext.jsx  │     │  TrackerContext.jsx  │
│  Firebase Auth state │     │  User doc sync       │     │  Projects subcol     │
└──────────┬───────────┘     └──────────┬───────────┘     └──────────┬───────────┘
           │                            │                            │
           └────────────────────────────┼────────────────────────────┘
                                        ▼
                          ┌──────────────────────────┐
                          │        Layout.jsx        │
                          ├──────────────────────────┤
                          │ • Navbar & SettingsBtn   │
                          │ • SettingsDrawer.jsx     │
                          │ • CommandPalette.jsx     │
                          │ • AiBubble.jsx (Copilot) │
                          │ • ExitFullScreen Badge   │
                          │ • Outlet (Active Route)  │
                          │ • Footer.jsx             │
                          └─────────────┬────────────┘
                                        │
                     ┌──────────────────┼──────────────────┐
                     ▼                  ▼                  ▼
        ┌─────────────────────────┐ ┌─────────────────────────┐ ┌─────────────────────────┐
        │ Cloud Firestore Backend │ │ Express + MySQL Backend │ │     Groq Cloud API      │
        │ • profiles/{userId}     │ │ • server/server.js      │ │ • openai/gpt-oss-20b    │
        │ • profiles/.../projects │ │ • Views, SPs & Triggers │ │ • aiService.js shared   │
        └─────────────────────────┘ └─────────────────────────┘ └─────────────────────────┘
```

---

## 🛠️ Technical Stack & Dependencies

| Layer | Technologies | Version / Details |
|---|---|---|
| **Core Framework** | React, ReactDOM | `^19.2.8` / React 18 Compatibility Mode |
| **Application Routing** | React Router DOM | `^7.18.3` (Declarative Client-Side SPA Routing) |
| **Build & Tooling** | Vite, `@vitejs/plugin-react` | `^5.4.21` (Fast HMR & Rollup Bundler) |
| **Cloud Infrastructure** | Google Firebase Platform | `^12.17.1` (Auth, Cloud Firestore, Hosting) |
| **Relational Backend (DBMS)** | Express.js + MySQL (`mysql2`) | `server/server.js` + `database/scaffold_dbms.sql` (Views, SPs, Triggers, Cursors) |
| **AI / LLM Engine** | Groq Cloud API | Model: `openai/gpt-oss-20b` (REST endpoint) |
| **Testing Suite** | Vitest + React Testing Library | `vitest@^2.1.9`, `@testing-library/react`, `jsdom` (36 passing tests) |
| **Styling & Design Tokens** | Tailwind CSS + CSS Custom Properties | Multi-theme token engine (Dark, Light, Cyber) |
| **Iconography** | FontAwesome CDN | FontAwesome 6.4.0 SVG & Webfonts |

---

## 👥 Team & Module Ownership

This project is an academic engineering submission for **Chitkara University (25CSE0203 — Front End Engineering-II)** by **Group 3G5**:

| Member | Primary Ownership | Managed Files & Architecture |
|---|---|---|
| **Tiksha** *(Team Lead)* | UI/UX & Design Tokens | `styles/globals.css`, `Navbar.jsx`, `Footer.jsx`, `Home.jsx`, component stylesheets, responsive viewports |
| **Tammana** | Routing, Forms & Page Logic | `App.jsx` routes, `Login.jsx`, `Profile.jsx`, `Dashboard.jsx`, `Tracker.jsx`, `Portfolio.jsx`, `Resume.jsx` |
| **Pranav Pushya** | Firebase, State, AI & Deployment | `src/firebase/*`, `src/services/aiService.js`, `src/components/AiBubble.jsx`, `SettingsDrawer.jsx`, `CommandPalette.jsx`, Context state, CI/CD Hosting |

---

## 📁 Repository Directory Structure

```text
scaffold/
├── .firebase/                  # Firebase CLI hosting hash cache (gitignored)
├── .firebaserc                 # Firebase project alias (scaffold-app-90278)
├── .gitignore                  # Git exclusions (.env, node_modules, dist, .firebase)
├── database/
│   └── scaffold_dbms.sql       # MySQL schema, views, stored procedures, triggers & cursors
├── firebase.json               # Firebase Hosting rewrite rules for SPA routing
├── index.html                  # HTML5 entry point with fonts & CSS tokens
├── package.json                # Project dependencies (UNLICENSED / Private)
├── server/                     # Express + MySQL REST backend API
│   ├── .env.example            # Backend MySQL connection env template
│   ├── db.js                   # MySQL connection pool
│   ├── package.json            # Express, cors, dotenv, mysql2
│   └── server.js               # REST endpoints (/api/dashboard, /projects, /interviews, etc.)
├── styles/                     # Global CSS & multi-theme design tokens
└── vite.config.js              # Vite React & Vitest configuration

└── src/
    ├── App.jsx                 # Route declarations, lazy loading & ProtectedRoute wrappers
    ├── main.jsx                # React DOM client entry point
    │
    ├── api/
    │   └── dbApi.js            # Frontend REST client for Express + MySQL API
    │
    ├── components/             # Reusable & shared UI components
    │   ├── AiBubble.jsx        # Ambient floating AI copilot widget
    │   ├── CommandPalette.jsx  # Global search & command modal (Ctrl+K)
    │   ├── Footer.jsx          # Application footer
    │   ├── Layout.jsx          # Master layout (Navbar, Palette, Bubble, Footer)
    │   ├── Navbar.jsx          # Fixed navigation header with settings trigger
    │   ├── ProtectedRoute.jsx  # Auth route guard redirecting to /login
    │   └── SettingsDrawer.jsx  # Workspace preferences & data management drawer
    │
    ├── context/                # React Context state management
    │   ├── AuthContext.jsx     # Firebase Auth user state & lifecycle
    │   ├── ProfileContext.jsx  # Firestore profile synchronization
    │   ├── ThemeContext.jsx    # Dark/Light/Cyber theme engine & DB sync
    │   └── TrackerContext.jsx  # Kanban project data store (Firestore + MySQL sync)
    │
    ├── firebase/               # Firebase SDK initialization
    │   ├── authService.js      # Email/Password, Google OAuth, password reset
    │   ├── firebaseConfig.js   # Firebase App & Firestore db instances
    │   └── firestoreService.js # Firestore CRUD operations & timeout guards
    │
    ├── hooks/                  # Custom React Hooks
    │   ├── useAuth.js          # Hook for AuthContext
    │   ├── useGlobalShortcuts.js# Global keyboard event listener
    │   ├── useProfile.js       # Hook for ProfileContext
    │   ├── useTheme.js         # Hook for multi-theme engine
    │   └── useTracker.js       # Hook for TrackerContext
    │
    ├── pages/                  # Page route views
    │   ├── Assistant/          # Dedicated deep-work AI coaching page
    │   ├── Boot/               # Terminal-style boot diagnostic sequence
    │   ├── Dashboard/          # Developer OS hub & ATS score calculator
    │   ├── Home/               # Public landing page
    │   ├── Interview/          # AI Mock Interview Arena & Viva Prep Cockpit
    │   ├── Login/              # Authentication & custom security challenge
    │   ├── NotFound/           # Terminal-style 404 diagnostic recovery page
    │   ├── Portfolio/          # Live developer showcase (/portfolio & public /u/:userId)
    │   ├── Profile/            # Developer identity form
    │   ├── Resume/             # ATS-formatted printable resume sheet
    │   └── Tracker/            # Kanban project management board
    │
    ├── services/               # Shared backend service utilities
    │   └── aiService.js        # Centralized Groq API completions & markdown parser
    │
    ├── utils/                  # Pure helper utilities
    │   └── captchaUtils.js     # Math security check generator & validator
    │
    └── test/                   # Automated Vitest + RTL test suites (36 passing tests)
        ├── AiBubble.test.jsx   # Ambient floating AI copilot tests
        ├── captchaUtils.test.js# Pure unit tests for math captcha generator & validator
        ├── Footer.test.jsx     # Semantic layout and component integration tests
        ├── Interview.test.jsx  # Multi-stage mock interview & track selection tests
        ├── NotFound.test.jsx   # 404 route resolution & document title lifecycle tests
        ├── ProtectedRoute.test.jsx # Context-mocked route authentication tests
        └── setup.js            # Vitest + Jest-DOM matcher extensions
```

---

## ⚙️ Local Development & Evaluation Setup

### Prerequisites
- **Node.js**: v18.x or higher
- **npm**: v9.x or higher

### Step-by-Step Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/pranav-pushya/Scaffold.git
   cd Scaffold/scaffold
   ```

2. **Install project dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Create a `.env` file in the project root containing your Firebase and Groq credentials:
   ```env
   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   VITE_GROQ_API_KEY=your_groq_api_key
   ```

4. **Run Automated Test Suite (CLO06)**:
   ```bash
   npm test
   ```
   Executes Vitest in single-pass mode (`36 tests across 6 test suites, 0 failures`).

5. **Optional — Start the MySQL Express Backend API**:
   ```bash
   # Import database/scaffold_dbms.sql into MySQL, then:
   cd server
   npm install
   # Copy .env.example to .env and configure DB credentials
   node server.js
   ```
   Runs on `http://localhost:5000` (set `VITE_API_URL` in root `.env` if customized).

6. **Start the local development server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

6. **Execute Production Build**:
   ```bash
   npm run build
   ```
   Compiles assets into `dist/` with route-level code splitting and asset optimization.

7. **Deploy to Firebase Hosting**:
   ```bash
   npm run build
   firebase deploy --only hosting
   ```

---

## 🔒 Proprietary Academic Notice (NOT Open Source)

> ### ⚠️ STRICT PROPRIETARY NOTICE
> **This repository and its codebase are NOT open source.**  
> 
> This project is the exclusive intellectual property of **Tiksha**, **Tammana**, and **Pranav Pushya**, developed as an official academic engineering evaluation project for **Course 25CSE0203 (Front End Engineering-II)** at **Chitkara University**.
> 
> - **No Open Source License**: No license (MIT, Apache, GPL, BSD, etc.) is granted.
> - **Prohibited Actions**: Any unauthorized copying, commercial distribution, public re-hosting, assignment plagiarism, or reproduction of this source code without the express written permission of the authors and Chitkara University is strictly prohibited.
> 
> *Copyright © 2026 Tiksha, Tammana, Pranav Pushya — All Rights Reserved.*
