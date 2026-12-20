# Aurora — Chinese Learning

Offline-first Chinese-learning app with Russian and Uzbek interface, packaged for Android with Capacitor.

## Build APK
1. Create a GitHub repository and upload all files in this folder (including the hidden `.github` directory).
2. Open **Actions → Build Aurora APK → Run workflow**, or push to `main`.
3. Download the `Aurora-APK` artifact from the completed workflow run.

## HSK 1–6 curriculum architecture
- Six HSK levels are represented in the curriculum model.
- Every level has 15 themed lesson slots, bilingual lesson titles, lesson-by-lesson progression, and saved completion state.
- All six HSK levels have an offline-loaded vocabulary file (`data/hsk3-6.js`) plus a shared vocabulary schema (`data/hsk3-6.schema.json`).
- Dictionary filters, daily homework, daily word quest, lesson navigation and the course map are wired to levels 1–6.
- Unlocking is sequential: the prior level's 15 lessons must be completed, and the next level's minimum vocabulary bank must be present.
- Targets: HSK 2025 bilingual dataset totals: HSK 1 294; HSK 2 197; HSK 3 487; HSK 4 972; HSK 5 1,547; HSK 6 1,685 (5,182 cumulative).

## HSK 3–6 vocabulary import and provenance
The build uses the committed Zitou Chinese–Uzbek–Russian CSV (CC BY 4.0) and runs `scripts/import_hsk_dataset.py` to generate offline packs. It uses the dataset's `hsk_2025` level column, tone-marked pinyin and bilingual glosses; entries are distributed across 15 lessons. The dataset card reports 487 / 972 / 1,547 / 1,685 entries for HSK 3 / 4 / 5 / 6, below the syllabus targets of 500 / 1,000 / 1,600 / 1,800. The source says its translations are AI-assisted and community-reviewed, not official glosses. Aurora therefore imports the available bilingual content but does not falsely mark those levels complete: progression remains locked until the full target count is available. The runtime still validates Hanzi, pinyin, both translations, lesson numbers and duplicates.

To regenerate locally, run `python3 scripts/import_hsk_dataset.py` followed by `node scripts/qa.js` and `node scripts/runtime_check.js`. The importer checks the pinned per-level counts and rejects malformed or duplicate entries. The CSV is included in `data/hsk_uz_ru.csv`; the CI workflow imports this committed file and does not need to download the dataset during the build. Attribution: Zitou, `https://zitou.app`, CC BY 4.0; dataset: `https://huggingface.co/datasets/Maqsudjonpolatov/hsk-chinese-uzbek-russian`.

## Device performance
The GitHub workflow builds a debug APK. Actual 60/90/120 FPS performance, touch behavior, audio, haptics and compatibility need measurement on physical devices. A 120 Hz display alone does not guarantee 120 FPS in Android WebView.


## v22 engineering work

- Backup import now enforces a size limit, checks the version and required object shapes, restores only recognized state fields, clamps numeric settings, validates the selected language/theme/style/scope, and filters malformed custom vocabulary before saving.
- `scripts/qa.js` validates the offline HSK 3–6 pack structure, required fields, duplicate keys, lesson ranges, lesson coverage warnings, and critical integration guards.
- GitHub Actions runs this QA gate before Android packaging. Empty HSK 3–6 packs are reported as warnings (not passed off as complete dictionaries); levels remain locked until verified vocabulary reaches the required target.

Run locally with `node scripts/qa.js`.


## v23 — curriculum and release QA hardening

- Added a release QA gate that parses every inline JavaScript block and the offline vocabulary extension before Android packaging.
- QA checks required app files, source/www synchronization, pack structure, pinyin/Hanzi fields, translation presence, duplicate vocabulary across all advanced levels, lesson index bounds, and Android workflow integration.
- HSK 1–6 bilingual vocabulary is generated at build time from the attributed CC BY 4.0 Zitou dataset; incomplete levels remain locked.
- Build metadata is now versioned as 23.0.0.
- Existing HSK1/2 practice fallback is retained to avoid empty-pool crashes while advanced vocabulary is not yet installed.

## Content provenance

The bundled Zitou bilingual dataset supplies the six HSK 2025 vocabulary banks. Its Russian/Uzbek glosses are AI-assisted and community-reviewed, not official exam translations; do not describe them as official.


## v24 — bilingual HSK content pipeline

- Added a reproducible CSV importer for the open Zitou Chinese–Uzbek–Russian vocabulary dataset, pinned to a specific source revision in CI.
- GitHub Actions now fetches the source, creates offline HSK 3–6 packs, synchronizes the app data, then runs QA before building the Android APK.
- Added CC BY 4.0 attribution and an explicit notice that the translations are AI-assisted and community-reviewed.
- The source currently contains fewer words per level than the official 2025 syllabus targets; the app intentionally keeps incomplete levels locked rather than pretending the dataset is complete.

## Русская грамматика HSK 1–6

В разделе «Практика → Грамматика» доступны правила с фильтром по уровню. Каждая карточка содержит схему построения, пример с пиньинем и русским переводом, разбор элементов предложения, объяснение смысла, частую ошибку и мини-вопрос с проверкой ответа. Сейчас добавлено 15 базовых конструкций HSK 1–6; набор можно расширять в массиве `GRAMMAR` в `aurora.html`. Грамматические объяснения написаны для русскоязычного учащегося.


## HSK 2025 bilingual dictionary (v26)

The project includes the Zitou Chinese–Uzbek–Russian vocabulary dataset (8,296 source rows), licensed CC BY 4.0 with attribution to Zitou (zitou.app). Russian/Uzbek glosses are AI-assisted and community-reviewed, not official exam translations. Aurora imports the HSK 2025 levels 1–6 into its offline dictionary: 294, 197, 487, 972, 1,547 and 1,685 words respectively. The build uses the committed CSV and does not need a network download to populate vocabulary. See `data/README.md`.


## v27 — release candidate

- Updated app build label and Android package metadata to 27.0.0.
- Confirmed the committed HSK 2025 CSV imports 5,182 bilingual entries across all six levels with no rejected or duplicate rows.
- Confirmed every level's 15 lesson slots contain vocabulary and all six runtime thresholds match the imported counts.
- The Android APK is produced by the included GitHub Actions workflow (`Actions → Build Aurora APK`). This source archive itself does not contain a compiled APK.
