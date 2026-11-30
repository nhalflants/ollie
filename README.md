# Oliva

This is an [Expo](https://expo.dev) mobile app for reading the whole Bible one verse at a time, in a calm full-screen feed that uses the scrolling habit people already have. The app is called **Oliva** (Psalm 1:3, Psalm 52:8); its companion is Oliva, a small watercolor olive sprout. Brand and character: `docs/brand/`.

## Run it

```bash
npm install
npx expo start --ios       # opens in Expo Go on the iOS Simulator
npx tsc --noEmit           # typecheck
npx expo lint              # lint
npm run build:bible        # regenerate src/data/bible/GEN.json from data/jnd.json
```

## Repository layout

```
.
├── README.md                 ← you are here
├── AGENTS.md                 ← instructions for AI coding agents
├── CLAUDE.md                 ← points Claude Code to AGENTS.md
├── app.json                  ← Expo config
├── data/jnd.json             ← Bible text: French J. N. Darby (public domain), whole Bible
├── scripts/build-bible.mjs   ← splits data/jnd.json into one small JSON per book
├── src/
│   ├── app/                  ← routes only (Expo Router)
│   │   ├── _layout.tsx       ← root stack: fonts, theme, gestures
│   │   └── (tabs)/           ← native tabs: today/ · index (Read) · discover/
│   ├── theme/                ← design tokens: colors (light + dark), typography, spacing, motion
│   ├── components/           ← shared primitives: ThemedText, GlassSurface, Pill, Button, Card
│   ├── features/
│   │   ├── bible/            ← book loading, on-device reading state
│   │   ├── oliva/            ← Oliva sprite player
│   │   └── read/             ← the verse feed: slides, chapter end, title cards, top bar, rail, progress thread
│   └── data/                 ← bundled data: bible/GEN.json
└── docs/
    ├── README.md             ← documentation index: every file, what it does, when to read it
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
