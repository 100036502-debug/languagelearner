# Wordwild

**Little lessons. Big adventures.** Follow the Spanish Trail with Pip, an original red panda with a teal scarf, a map, and a questionable sense of direction. Wordwild is local-first: no account, ads, analytics, paid currency, or server is needed.

## Run it

Requires Node.js 22.12 or newer. The native entrypoint needs **no install**:

```sh
npm run dev                 # http://localhost:5173
npm test                    # Node unit and flow tests
npm run validate            # validate the starter content
npm run build               # write the production site to dist/
npm run preview             # serve dist/ at http://localhost:5173
```

With package-registry access, `npm install` enables the **React + Vite + TypeScript + Tailwind CSS + Framer Motion + Zustand** entrypoint. `npm run dev` and `npm run build` select it when the packages are available. Use `npm run framework:build` to require that toolchain and run TypeScript checking, or pass `-- --native` to force the dependency-free entrypoint. Both paths share the view templates, interaction controller, course data and CSS. Use `-- --port 4173` to change ports.

Open **Learn → Start** to find the onboarding flow. Choose a reason and a pace, take the placement check, or jump straight into the four-prompt warm-up. **Games** has eight modes; try Word Blitz, Memory Match, or the first Boss Battle without advancing the trail. `Tab` and `Enter` work throughout; use `1`–`4` to select an answer in a lesson or play one immediately during Blitz and Boss Battles. In typing exercises, `Enter` checks your answer. On mobile, tap **More** for the shop, leagues, profile, and settings.

## What’s inside

- An original Spanish curriculum: 5 units, 8 skills, 40 lessons, and 600 vocabulary entries and exercises. Lessons cover all ten exercise types, including contextual mini-dialogues. Wrong answers are retried; case, accents, punctuation, and small typographic slips don’t cost a heart.
- XP, levels, combos, streaks, gems, 5 regenerating hearts, streak protections, lesson chests, daily and monthly goals, a cosmetic shop, and 30+ three-tier achievements. Unlimited hearts and hidden streaks are optional.
- SM-2-inspired word review, recent mistakes, adaptive review/shortcuts, guidebook cards, a searchable lexicon, and progress stats. Review sessions can earn a heart even when the main trail is paused.
- Word Blitz, bosses, Memory Match, Sentence Sprint, Falling Words, Story Adventure, a date-seeded five-letter puzzle, and Pronunciation Karaoke. Best results are saved on this device. Friends and leagues are explicitly simulated.
- Dark/light/system themes, synthesized sound effects and ambient music, TTS, browser speech recognition with skip, reduced motion, and a responsive keyboard-accessible layout.

## Offline and speech

For deployment, serve `dist/` at the origin root over HTTPS. The service worker precaches the app, course data, and original artwork; the manifest contains standard and maskable app icons. Visit once while connected and let the service worker finish installing before disconnecting. To test in Chromium: build and preview, open DevTools → Application → Service Workers, wait for an activated worker, then toggle Offline and reload. Use the browser’s Install action when available. The Vite **development** server intentionally doesn’t register a service worker so it can hot-reload without a stale cache.

Speech synthesis and recognition are browser/OS services. Installed local voices can work offline; recognition and some voices may need a network or permissions. Listening exercises always offer a transcript and speaking exercises can be skipped. Pronunciation Karaoke highlights estimated syllable timing and measures transcript matches, not acoustic pronunciation quality. Reminders are opt-in, in-app only and only shown when Wordwild is open.

## Architecture and storage

| Path | Responsibility |
| --- | --- |
| `src/main.tsx`, `src/entry.js` | React/Framer/Zustand runtime and dependency-free entrypoint |
| `src/application.js` | Hash navigation, actions, dialogs, focus and reminder lifecycle |
| `src/components/` | Shared view elements, original icon system, mascot wrapper |
| `src/features/` | Learn path, lesson player, learning/game screens |
| `src/data/` | Course catalog, indexes, content, validation, simulated social provider |
| `src/lib/`, `src/store/` | Grading, calendar arithmetic, SRS, audio, state, rewards and adapter |
| `src/models.ts` | Typed content, progress, storage and leaderboard contracts |
| `scripts/`, `tests/` | Data tools, offline build, logic/interaction/service-worker tests |

`createProgressStore(adapter)` uses `load()` and `save(progress)`; the defaults point to scoped `localStorage` keys. To swap in Supabase/Firebase, hydrate a local cache from the remote snapshot before mounting, and supply an adapter that reads that cache and schedules authenticated, debounced writes. Keep merge/conflict resolution (especially rewarded chests and quests) and user scoping in the adapter/backend, not the screens. For real leagues, replace the `LeaderboardProvider` in `src/data/social.js` with cached server standings and move promotion/XP verification server-side. Versioned JSON backups can be exported/imported in **Settings**. No microphone recordings are stored by Wordwild.

Daily progress uses local calendar date keys. Streaks do not double-count the same day or move the last-active date backwards when crossing a time zone. Heart regeneration and SRS use elapsed timestamps. A reset affects the active course only; switching course keeps separate progress.

## Authoring

See [CONTENT.md](CONTENT.md) for the course schema, language catalog registration, and content validation.

## Delivery and verification

| Milestone | Working scope |
| --- | --- |
| M1 | Original design, responsive shell, SVG Pip, hash routing, storage adapter |
| M2–M3 | Validated course, ten exercise variants, retry queue, scoring, completion |
| M4–M5 | Trail, placement/warm-up, guidebook, quests, profile, wardrobe and shop |
| M6–M7 | Spaced review, vocabulary, stats, simulated leagues and friends |
| M8 | Eight arcade modes, rewards, personal records, puzzle sharing |
| M9 | Audio, motion preferences, service-worker precache, tests and authoring docs |

The zero-install build, content validation and Node tests are runnable without registry access. The npm registry was unreachable in the implementation sandbox; a dependency-installed Vite build, real browser/microphone playtest, and Lighthouse score were not verified there. See [QA.md](QA.md) for the browser acceptance checklist.
