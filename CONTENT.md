# Authoring a Wordwild course

The shipped `src/data/spanish.json` is the canonical runtime data, generated from `scripts/vocab.txt` and `scripts/dialogues.txt` using `node scripts/course.mjs`. To edit the starter course, edit those source files and regenerate. A new course can be written directly in JSON; translate prompts/explanations into the course’s source language. The app shell itself is English in v1.

## The hierarchy

- **Course:** stable `id` (such as `en-fr` or `en-ja`), display names, target speech `locale` (such as `fr-FR`), `direction`, `words`, `units`.
- **Unit:** stable `id`, translated `title`/`description`, `boss` name, icon, ordered `skills`.
- **Skill:** stable `id`, `title`, `local` title in the target language, `description`, `tips`, 1–5 ordered `lessons`. Tips include a short rule and one `target`/`source` example.
- **Lesson:** stable `id`, `title`, referenced `wordIds`, and 10–15 exercises. Mix modalities and start with recognition before production. Make distractors plausible but unambiguously wrong.
- **Word:** stable `id`, `target`, `source`, `alternates` array, optional `romanization`, `partOfSpeech`, `tags`, `image` (emoji string or `null`), and `audio` (reserved clip identifier or `null`; the current app uses TTS).
- **Exercise:** stable unique `id`, `type`, `wordIds`, `prompt`, accepted `answers`, `explanation`. Depending on the type, add the fields below. `lang` labels and TTS use the course locale. Treat `wordIds` as SRS targets and name any spelling variants explicitly.

| `type` | Extra fields and conventions |
| --- | --- |
| `choice`, `blank`, `picture` | `options` (2–6), optional `image` emoji. One option must match an answer when normalized. Include a textual cue for pictures. |
| `typing` | No extra fields. Include accepted regional translations in `answers`. |
| `bank` | `tiles`, including duplicates required by the answer. Use one tile per word. |
| `listening` | `audioText`, optional `options`; without options the learner types. |
| `speaking` | `audioText`; typically the accepted answer is the exact phrase. |
| `match` | `pairs` of `{ "a": "target", "b": "source" }`, with no duplicates within each side. Use `["matched"]` in `answers`. |
| `hearbank` | `audioText` and `tiles`. |
| `story` | `lines` (4–6 objects with `speaker` and `text`), and `options`. Ask one comprehension question. |

Example exercise:

```json
{
  "id": "cafe-welcome-1",
  "type": "choice",
  "wordIds": ["cafe-bonjour"],
  "prompt": "What does “Bonjour” mean?",
  "options": ["Hello", "Thank you", "Please", "Goodbye"],
  "answers": ["Hello", "Good morning"],
  "explanation": "Bonjour is a greeting used during the day.",
  "image": "👋"
}
```

## Register and validate

1. Add the file as `assets/courses/french.json` (or another descriptive filename).
2. Add `{ "id": "en-fr", "sourceLanguage": "English", "targetLanguage": "French", "flag": "🇫🇷", "file": "french.json" }` to `src/data/catalog.json`. This requires no JavaScript changes. Leave the bundled default `en-es` entry in place.
3. Run `npm run validate -- assets/courses/french.json` and fix all errors before shipping. Validation checks both shape and semantics: distinct IDs, valid word references, one unambiguous choice, buildable tile answers, and valid match pairs. Use `src/data/course.schema.json` for editor autocomplete; TypeScript/Zod consumers can import `courseSchema` from `src/data/validator.ts`.
4. Build, choose the course from the sidebar or Settings, and play its first lessons and review exercises. Refresh to verify selection and separate progress. The offline build automatically includes added courses. Story Adventure and Karaoke currently contain Spanish-specific stories/phrases. A daily puzzle is offered only if the course has five-letter entries; word-bank exercises should only be used where whitespace-delimited tiles are appropriate.

Never reuse a word ID for a different meaning or reorder lesson progression in an update without considering learner progress. Make sure TTS fallback text is available and that no answer depends exclusively on recognizing a color, image, or sound.
