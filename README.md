# Lamp

This is an [Expo](https://expo.dev) mobile app for reading the whole Bible one verse at a time, in a calm full-screen feed that uses the scrolling habit people already have. "Lamp" is a working title (Psalm 119:105).

**Status:** first build. Design system, tab navigation and the Read feed (F3) for Genesis, with a basic Selah at the end of each chapter. Today and Discover are placeholders.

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
│   ├── theme/                ← design tokens: colors, scenes, typography, spacing, motion
│   ├── components/           ← shared primitives: ThemedText, GlassSurface, Pill, Button, Card, SceneBackground
│   ├── features/
│   │   ├── bible/            ← book loading, scene resolution, on-device reading state
│   │   └── read/             ← the verse feed: slides, Selah, top bar, rail, progress thread
│   └── data/                 ← bundled data: bible/GEN.json, scenes.json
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
