# 🌱 EcoTrack — Carbon Footprint Tracker & Reduction Platform

**Built for PromptWar by Hack2Skill**

Most of us have a vague sense that driving instead of taking the bus, or eating meat every day, "isn't great for the planet" — but very few people could actually tell you *how much* CO₂ their week added up to. EcoTrack tries to fix that. It's a simple dashboard where you log your daily activities — commute, electricity use, food, shopping, waste — and it turns them into real carbon numbers, then nudges you toward ways to bring that number down.

🔗 **Live Demo:** https://vaishnavi-khatri2005.github.io/ecotrack/

---

## 🎯 Chosen Vertical

**Sustainability / Climate Action**

The honest problem here is awareness, not willpower. People generally *want* to reduce their footprint, they just don't have an easy way to see it. EcoTrack's whole pitch is to take something abstract — "my environmental impact" — and turn it into a number you can actually watch go up or down based on your choices.

---

## 🧠 Approach & Logic

I built this around a couple of core ideas:

**Show the math, don't hide it.** Every number on the dashboard comes from a simple formula — `Activity Value × Emission Factor = CO₂` — and I wanted users to be able to see that, not just trust a black box. So a logged activity like "15.5 km by petrol car" shows its working: `15.5 × 0.23 kg CO₂/km = 3.565 kg CO₂`.

**Break it down by category.** A single "carbon score" doesn't tell you what to actually change. So everything is split into five categories that map to real-life decisions — Transportation, Electricity, Food, Shopping, and Waste — each with its own emission factors (petrol car vs. electric car, grid power vs. solar, and so on).

**Don't just track — close the loop.** Logging emissions alone doesn't reduce them. So the recommendation engine looks at whichever category is your biggest contributor and surfaces suggestions for that specifically. Commit to one, complete it, and the estimated reduction gets credited back against your total — so the app actually reflects progress, not just guilt.

**Make progress visible over time.** A 30-day trend, a monthly reduction goal, and a rough annual projection give both short-term feedback ("did today help or hurt?") and a longer-term sense of whether you're actually on track.

---

## ⚙️ How the Solution Works

### Data Layer
Everything currently runs on the client side, through a service layer (`src/services/api.js`) that wraps `localStorage` behind Promise-based functions like `fetchProfile` and `saveActivities`. I deliberately wrote it to *look* like it's talking to a real backend API, so that swapping `localStorage` for actual HTTP calls down the line shouldn't require rewriting much.

Rather than dumping everything into one big object, data is split across separate keys so concerns stay isolated:
- `ecotrack_profile` — user profile & target goals
- `ecotrack_activities` — logged activity records
- `ecotrack_recommendations` — recommendation commit/completion status
- `ecotrack_achievements` — unlocked badges
- `ecotrack_emission_factors` — versioned conversion factors

### Calculation Engine
Each logged activity gets multiplied against a versioned emission-factor table to produce a `co2` value, and the raw input is stored alongside it — so you can always trace a number back to where it came from.

### Dashboard & Analytics
From the activity log, the dashboard works out:
- This month's total and average daily emissions
- Your single biggest emission source ("Peak Source")
- A rough annual projection, scaled from the last 30 days
- Month-over-month percentage change
- Progress against your monthly reduction goal

### Visualizations
The charts — the 30-day trend line and the category breakdown ring — are hand-built SVG components rather than a charting library. Mostly so they'd actually match the neon-glassmorphic dark theme (green, cyan, purple accents) instead of fighting against it.

### Recommendations Engine
Suggestions are ranked based on your highest-emitting category. Each one moves through a small state machine — `pending → active (committed) → completed` — and completing one applies its estimated reduction to your running total.

### Data Portability
You can export your full activity history as JSON and import it back later, with validation on import so a malformed or incompatible file gets rejected with a clear error instead of silently breaking things.

### Accessibility
Built with WCAG AA contrast, semantic HTML (`<main>`, `<nav>`, `<section>`), `aria-label`s on the custom charts and sliders, and full keyboard navigation — since a sustainability tool isn't very useful if it only works for some people.

---

## 🛠️ Tech Stack

- **React 19** + **Vite** — frontend framework & build tooling
- **lucide-react** — icons
- **Custom SVG** — all charts, no charting library
- **Browser `localStorage`** — persistence (built to be swapped for a real backend later)
- **GitHub Pages** — deployment

---

## 📐 Assumptions Made

- **No backend or login (yet):** Everything lives in `localStorage`, so this is a single-user, single-browser experience for now. The service layer is structured so a real backend can slot in later without a major rewrite.
- **Emission factors are estimates, not live data:** Numbers like `0.23 kg CO₂/km` for a petrol car are reasonable published averages, not region-specific or real-time. They're versioned, so they can be updated later without breaking older logged entries.
- **Everything is self-reported:** There's no integration with smart meters, transit cards, or bank statements to auto-detect activity — you log it yourself.
- **Shopping assumes a generic currency unit (`$`)** for general spend-based calculations.
- **Validation flags unrealistic entries, but doesn't verify truth:** If you log something like 30 hours of electricity use in a day, the app will warn you — but it can't actually verify what you log is accurate.

---

## 🚀 Getting Started Locally

```bash
# Clone the repo
git clone https://github.com/Vaishnavi-khatri2005/ecotrack.git
cd ecotrack

# Install dependencies
npm install

# Run the dev server
npm run dev
```

The app will be available at `http://localhost:5173/ecotrack/`.

### Deployment
This project is deployed to GitHub Pages:
```bash
npm run deploy
```

---

## 🌍 Why It Matters

Most climate anxiety comes from feeling like there's nothing concrete you can do. EcoTrack is a small attempt to fix that — make the impact visible, make the next step obvious, and let people actually see their own progress instead of guessing.

**Track. Reduce. Inspire.**
