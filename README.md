# Aurora offline HSK vocabulary

Aurora bundles the bilingual HSK 2025 vocabulary from **Zitou (zitou.app)**, dataset `Maqsudjonpolatov/hsk-chinese-uzbek-russian`. The CSV is stored at `data/hsk_uz_ru.csv` and the generated offline JavaScript pack at `data/hsk3-6.js` (mirrored under `www/data/`).

- Dataset: https://huggingface.co/datasets/Maqsudjonpolatov/hsk-chinese-uzbek-russian
- License: **CC BY 4.0**. Attribution: **Zitou (zitou.app)**.
- Includes simplified/traditional characters, pinyin with tone marks, Russian and Uzbek meanings, and HSK 2025 level.
- Russian and Uzbek glosses are AI-assisted and community-reviewed, not official exam translations; rare senses may need correction.
- Imported HSK 2025 counts: HSK1 294, HSK2 197, HSK3 487, HSK4 972, HSK5 1547, HSK6 1685. The app uses these actual dataset counts instead of pretending they equal older HSK 3.0 targets.

Regenerate the offline pack with `python3 scripts/import_hsk_dataset.py`. The importer rejects malformed rows and fails if counts differ from the pinned reference.
