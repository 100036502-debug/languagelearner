# Browser QA checklist

Run the commands in the README before manual QA. The Node suite verifies grading, local calendar math, transactions, progression, game commands, content constraints, and service-worker cache behavior; it does not simulate browser rendering, permissions, or touch input.

| Scenario | What to check |
| --- | --- |
| Fresh desktop at 1440×900, mobile at 375×667 | No horizontal scroll; the path starts with a purple start button; guidebook and navigation are reachable and the phone drawer closes when a tab opens. |
| Onboarding | Start → Continue → choose a reason → pick a daily goal → Start from zero. Finish the four warm-up prompts, then open Say hello. Try the placement path separately from an empty profile. |
| Keyboard and touch | Navigate with Tab/Shift+Tab, Activate with Enter/Space; verify focus returns from dialogs. Use number shortcuts, build with tiles, match pairs, and submit a typed answer. See distinct icons on success and wrong answers. |
| Lesson error and refill | Mistype a near match (e.g. `garcias` for `gracias` when a Spanish typing prompt asks for it) and see the typo feedback. Make genuine mistakes; confirm retries and a heart pause after five. Resume with unlimited hearts, a refill, or a practice run. |
| Speech and motion | Play both audio rates. Permit or deny mic; verify the speaking skip and listening transcript. Enable reduced motion and confirm confetti/shake stop. Switch themes. |
| Arcade | Play Blitz with all three power-ups; win a Boss Battle; finish Memory on each difficulty. Play Sprint, Falling Words, both story branches, the daily puzzle, and karaoke with and without mic access. Check XP, gems and personal score tables. |
| Persistence | Reload after completing a lesson and after buying an item. Export a backup, reset and re-import. Change simulated local time/date and verify quest rollover, heart regeneration and streak calendar. |
| Production offline | Build, preview, visit online, wait for service-worker activation, then reload offline and enter a lesson and an arcade game. Confirm the browser install action where supported. |
| Console and audits | Check for failed requests and JS errors; run a Lighthouse mobile profile against the production preview. No Lighthouse result was measured in the sandbox. |
