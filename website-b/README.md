# AP Technologies — Official Engineering Website

A high-performance, modern B2B engineering website for **AP Technologies** — an engineering company operating across advanced composite reinforcement (GFRP), structural profiles, and structural strengthening/rehabilitation (CFRP & Turnkey Services).

Built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, and **Tailwind CSS v4**, featuring an industrial-premium visual identity, interactive shader visualization, responsive layouts, dark/light theme switching, and decoupled centralized configuration.

---

## 🏗️ Business & Engineering Architecture

The website is structured into two core business divisions:

### Main Division I — GFRP (Glass Fibre Reinforced Polymer)
1. **GFRP Rebars (`/gfrp/rebars`)**: Concrete reinforcement bars (straight lengths, 50–100 m coils, meshes, bent stirrups, custom sand-coated/ribbed surfaces, and specialized fire-resistant configurations) replacing conventional mild steel to eliminate corrosion in chloride and aggressive environments.
2. **GFRP Profiles (`/gfrp/profiles`)**: Pultruded structural members (Angles, Channels, Beams, Light Poles, Canopies, Agricultural Greenhouses, 100% Glass Fibre Pallets, and Non-Conductive FRP Scaffolding).

### Main Division II — Strengthening & Rehabilitation
1. **CFRP Rebars (`/strengthening/cfrp-rebars`)**: High-stiffness carbon fibre polymer reinforcement bars for specialized structural concrete and near-surface mounted (NSM) strengthening (kept strictly distinct from GFRP rebars and external wrapping systems).
2. **Building Repairing & Strengthening Services (`/strengthening/services`)**: A 5-stage turnkey structural rehabilitation workflow:
   - **Stage 01: NDT Testing** (Field condition inspection, crack mapping, corrosion distress evaluation)
   - **Stage 02: Structural Audits** (Load capacity evaluation, deflections, operational usage changes)
   - **Stage 03: Design Consultancy** (Retrofit analysis, institute approvals, structural calculations)
   - **Stage 04: Application & Execution** (Concrete substrate repair, PMM, epoxy injection grouting, CFRP wrapping/laminates, and RC/steel jacketing)
   - **Stage 05: Turnkey Solutions** (Complete single-window project delivery without full demolition)

---

## 📋 Prerequisites

Before installing and running the project locally, ensure the following are installed on your system (Windows, macOS, or Linux):

1. **Node.js**: `v20.x` or `v22.x` (LTS recommended)
   - Download from: [https://nodejs.org/](https://nodejs.org/)
   - Verify installation:
     ```bash
     node -v
     npm -v
     ```
2. **Git**: Version control system
   - Download from: [https://git-scm.com/](https://git-scm.com/)
   - Verify installation:
     ```bash
     git --v
     ```

---

## 🚀 Quick Start & Installation

### 1. Clone the Repository
```bash
git clone https://github.com/khushjain-28/AP-Technologies-Website.git
cd AP-Technologies-Website
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Variable Setup
Copy `.env.example` to `.env.local` and fill in the values:

```bash
cp .env.example .env.local
```

| Variable | Required | Scope | Purpose |
| :--- | :--- | :--- | :--- |
| `ENQUIRY_ENDPOINT_URL` | Yes, to accept leads | **Server only** | Supabase `public-enquiry` function the enquiry form forwards to. |
| `ENQUIRY_ENDPOINT_KEY` | Optional | **Server only** | Publishable (anon) key sent as the `apikey` header. Never the service-role key. |
| `NEXT_PUBLIC_SITE_URL` | Production | Build time | Real `https://` domain for canonical URLs, sitemap and social previews. |

**Never commit `.env.local` or any secret to version control.** Without `ENQUIRY_ENDPOINT_URL` the form shows a clear error and offers WhatsApp instead of pretending to send.

### 4. Run the Local Development Server
```bash
npm run dev
```

Open your browser and navigate to:
```
http://localhost:3000
```

The site will hot-reload as you make edits to pages or configs.

---

## 🛠️ Production Build & Verification

To create an optimized production build and verify that all static pages generate correctly:

```bash
# Build the project
npm run build

# Start the production server
npm run start
```

Access the production server at `http://localhost:3000`.

### Linting & Code Quality
```bash
npm run lint
```

---

## ⚙️ Content Management Guide (No Code Changes Needed)

All critical business, technical, and contact details are centralized in `src/config/`. You can update content without modifying React component code:

| File | Purpose | Content Included |
| :--- | :--- | :--- |
| `src/config/site.ts` | **Company & Contact** | Phone numbers, WhatsApp, emails, address, GST, founder details, locations. |
| `src/config/gfrp.ts` | **GFRP Rebars** | Physical specs, Steel vs GFRP comparisons, surface options, 8-stage manufacturing, standards. |
| `src/config/profiles.ts` | **GFRP Profiles** | Angles, Channels, Beams, Sheds, Pallets, Scaffolding, property summaries, disclosures. |
| `src/config/strengthening.ts` | **Division II** | CFRP Rebar distinctions, 5-stage building repair services, deliverables, execution gallery. |
| `src/config/cfrp.ts` | **CFRP Materials** | Carbon sheets, laminates, plates, NSM grooved bars, complementary methods, consultant ecosystem. |
| `src/config/projects.ts` | **Portfolio** | Residential, Commercial, Industrial, Hospital, and Strengthening case studies. |
| `src/config/calculator.ts` | **Calculator** | Bar diameters, GFRP weight table and defaults for the Steel vs GFRP calculator. |
| `src/config/documents.ts` | **PDF Downloads** | Technical submittal documents and PDF datasheets in `public/docs/`. |
| `src/config/applications.ts` | **Sectors** | Infrastructure, Highway, Marine, and Drainage application divisions. |

---

## 📁 Project Directory Structure

```
AP-Technologies-Website/
├── public/                     # Static assets
│   ├── docs/                   # Downloadable technical PDF brochures
│   └── images/                 # Optimized project & product photography
│       └── ap/                 # Authentic AP Technologies factory, site & profile images
├── src/
│   ├── app/                    # Next.js App Router routes
│   │   ├── about/              # About AP Technologies & leadership
│   │   ├── cfrp/               # CFRP overview (backward-compatible)
│   │   ├── contact/            # Engineering enquiry form & direct desk contacts
│   │   ├── gfrp/               # Main Division I (GFRP) landing page
│   │   │   ├── profiles/       # Category B: GFRP Structural Profiles
│   │   │   └── rebars/         # Category A: GFRP Rebars Concrete Reinforcement
│   │   ├── projects/           # Categorized engineering project portfolio
│   │   ├── strengthening/      # Main Division II (Strengthening) landing page
│   │   │   ├── cfrp-rebars/    # Category A: CFRP Rebars
│   │   │   └── services/       # Category B: 5-Stage Building Repairing & Strengthening
│   │   ├── technical/          # Technical datasheets & PDF library
│   │   ├── globals.css         # Theme tokens (light/dark mode) & typography
│   │   ├── layout.tsx          # Root layout, ThemeProvider & navigation
│   │   └── page.tsx            # High-impact homepage
│   ├── components/             # Reusable UI & section components
│   │   ├── forms/              # EnquiryForm with division selection
│   │   ├── layout/             # Navbar (2-division dropdowns) & Footer
│   │   ├── sections/           # Division showcases, galleries, and workflows
│   │   └── ui/                 # SpotlightCard, HeroShaderCanvas, RevealAnimation, ThemeToggle
│   └── config/                 # Centralized content configurations
├── .env.example                # Environment variables template
├── .gitignore                  # Git exclusion rules
├── next.config.ts              # Next.js configuration
├── package.json                # Dependencies and npm scripts
├── package-lock.json           # Exact dependency lockfile
├── postcss.config.mjs          # PostCSS configuration for Tailwind
├── README.md                   # Project documentation
└── tsconfig.json               # TypeScript configuration
```

---

## 🔒 Security & Data Integrity

- **Enquiry pipeline**: the form posts to `/api/enquiry` (same origin). That route handler checks the origin, re-validates every field, applies a per-IP limit and a honeypot, then forwards to the Supabase function from the server. No endpoint, key or secret is shipped to the browser. The in-memory limiter is best-effort; add rate limiting or CAPTCHA on the Supabase function for real protection.
- **UTM attribution**: `utm_source` / `utm_campaign` are captured on landing and sent with the enquiry.
- **Technical documents**: the MoRTH, IRC and Karnataka PWD PDFs in `public/docs/` are previewable and downloadable from the Technical Centre. Datasheets not yet supplied are labelled as pending.
- **Calculator**: the Steel vs GFRP calculator (`src/config/calculator.ts`) is an indicative weight tool, not a structural design tool.
- **Publication toggles**: `fireClaimApproved` and `verticalExclusivityApproved` in `src/config/gfrp.ts` control the two company positioning claims; `siteConfig.settings.publicApproved` controls whether client names are shown on project cards (currently off pending client permission).
- **Headers and images**: security headers are set in `next.config.ts`; all imagery is local (no remote image hosts); `/cfrp` permanently redirects to `/strengthening`.
- No hardcoded secrets: tokens and keys are excluded via `.gitignore`.

## 📞 Support & Contacts

For engineering inquiries or website maintenance:
- **Founder**: Amol Patil (B.E. Civil)
- **Technical Support**: `support@aptechno.biz` / `amolp3727@gmail.com`
- **Phone**: `+91 8180821364` / `+91 9011095915`
- **Headquarters**: Kolhapur, Maharashtra, India
