# Oliva

This is an [Expo](https://expo.dev) mobile app for reading the whole Bible one verse at a time, in a calm full-screen feed that uses the scrolling habit people already have. The app is called **Oliva** (Psalm 1:3, Psalm 52:8); its companion is Oliva, a small watercolor olive sprout. Brand and character: `docs/brand/`.

## Run it

```bash
npm install
npx expo start --ios       # opens in Expo Go on the iOS Simulator
npx tsc --noEmit           # typecheck
npx expo lint              # lint
npm run build:bible        # rebuild assets/bible/bible.db from data/jnd.json and data/aelf.json
```

## Repository layout

```
.
├── README.md                 ← you are here
├── AGENTS.md                 ← instructions for AI coding agents
├── CLAUDE.md                 ← points Claude Code to AGENTS.md
├── app.json                  ← Expo config
├── data/                     ← Bible sources: jnd.json (J. N. Darby, public domain), aelf.json (© AELF)
├── assets/bible/bible.db     ← the read-only Bible database the app reads, one chapter at a time
├── scripts/build-bible-db.mjs ← builds bible.db from data/*.json (rules in its header)
├── src/
│   ├── app/                  ← routes only (Expo Router)
│   │   ├── _layout.tsx       ← root stack: fonts, theme, gestures
│   │   └── (tabs)/           ← native tabs: today/ · index (Read) · discover/
│   ├── theme/                ← design tokens: colors (light + dark), typography, spacing, motion
│   ├── components/           ← shared UI: ThemedText, GlassSurface, Pill, Button, Card, SpriteSheet
│   │   └── oliva/            ← the Oliva character: celebration sprite
│   ├── domains/              ← shared models, data access and state (no UI)
│   │   ├── books/            ← Bible text, verse addresses, reading progress, likes
│   │   └── plans/            ← reading plans: catalogue and progress
│   ├── features/
│   │   └── read/             ← the verse feed: components/ hooks/ stores/ utils/ constants.ts
│   └── data/                 ← bundled data: bible/<CODE>.json, plans/plan-groups.json
└── docs/
    ├── README.md             ← documentation index: every file, what it does, when to read it
    ├── engineering/
    │   └── architecture.md   ← where code lives under src/ and the rules that keep it there
    ├── brand/
    │   ├── foundations.md    ← why, motivation, how we treat people, voice
    │   └── design-system.md  ← look, motion, sound, components (§13.1: where each lives in code)
    ├── product/
    │   └── features.md       ← what the app does, screen by screen; roadmap
    └── research/
        ├── scroll-the-bible-teardown.md
        ├── mobbin-references.md
        ├── avatar-evaluation.md
        └── redesign-report/  ← HTML report with mockups + reference frames
```

Start with [`docs/README.md`](docs/README.md).
