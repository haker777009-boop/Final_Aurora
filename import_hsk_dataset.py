#!/usr/bin/env python3
"""Build Aurora's offline HSK 1–6 packs from the pinned Zitou bilingual CSV.

The upstream Russian/Uzbek glosses are AI-assisted and community-reviewed,
not official exam translations. Missing translations are never fabricated.
"""
from __future__ import annotations
import argparse, csv, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
DEFAULT_SOURCE = ROOT / 'data' / 'hsk_uz_ru.csv'
OUTS = [ROOT / 'data' / 'hsk3-6.js', ROOT / 'www' / 'data' / 'hsk3-6.js']
LEVELS = {1: 294, 2: 197, 3: 487, 4: 972, 5: 1547, 6: 1685}
HAN = re.compile(r'[\u3400-\u9fff]')
PINYIN = re.compile(r'[a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]', re.I)


def clean(s: str) -> str:
    return (s or '').strip()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--source', type=pathlib.Path, default=DEFAULT_SOURCE)
    ap.add_argument('--allow-partial', action='store_true', help='Import available valid rows, while recording exact counts and leaving missing data visible.')
    args = ap.parse_args()
    if not args.source.exists():
        print(f'Missing source CSV: {args.source}', file=sys.stderr)
        return 2

    packs = {f'hsk{n}': [] for n in LEVELS}
    rejected = {n: 0 for n in LEVELS}
    seen = {n: set() for n in LEVELS}
    with args.source.open('r', encoding='utf-8-sig', newline='') as f:
        reader = csv.DictReader(f)
        required = {'simplified', 'pinyin', 'uzbek', 'russian', 'hsk_2025'}
        missing = required - set(reader.fieldnames or [])
        if missing:
            print('CSV missing columns: ' + ', '.join(sorted(missing)), file=sys.stderr)
            return 2
        for row in reader:
            raw_level = clean(row.get('hsk_2025'))
            if not raw_level:
                continue
            try:
                level = int(float(raw_level))
            except ValueError:
                continue
            if level not in LEVELS:
                continue
            h, p = clean(row.get('simplified')), clean(row.get('pinyin'))
            ru, uz = clean(row.get('russian')), clean(row.get('uzbek'))
            key = (h, p)
            if not h or not HAN.search(h) or len(h) > 12 or not p or not PINYIN.search(p) or not ru or not uz or key in seen[level]:
                rejected[level] += 1
                continue
            seen[level].add(key)
            packs[f'hsk{level}'].append({'k': f'{h}|{p}', 'h': h, 'p': p, 'ru': ru, 'uz': uz})

    counts = {int(k[3:]): len(v) for k, v in packs.items()}
    for level, rows in packs.items():
        n = int(level[3:])
        # Distribute source order evenly among 15 lessons; stable across builds.
        for idx, word in enumerate(rows):
            lesson = min(15, (idx * 15 // max(len(rows), 1)) + 1)
            word['l'] = {level: [lesson]}

    for level, target in LEVELS.items():
        if counts[level] != target:
            print(f'HSK{level}: source has {counts[level]} entries; HSK 2025 reference count is {target}.', file=sys.stderr)
            if not args.allow_partial:
                print('Refusing to mark an incomplete level as complete. Use --allow-partial to import valid available entries.', file=sys.stderr)
                return 3

    js = '/* Generated from Maqsudjonpolatov/hsk-chinese-uzbek-russian (Zitou), CC BY 4.0.\n' \
         '   Russian/Uzbek glosses are AI-assisted and community-reviewed; verify rare senses.\n' \
         '   Regenerate with: python scripts/import_hsk_dataset.py --allow-partial */\n' \
         'window.AURORA_HSK_SOURCE = ' + json.dumps({
             'name': 'Zitou HSK Chinese–Uzbek–Russian',
             'url': 'https://huggingface.co/datasets/Maqsudjonpolatov/hsk-chinese-uzbek-russian',
             'license': 'CC BY 4.0',
             'attribution': 'Zitou (zitou.app)',
             'standard': 'HSK 2025',
             'translationNote': 'AI-assisted, community-reviewed translations; not official exam glosses.',
             'counts': {str(k): v for k, v in counts.items()},
             'referenceCounts': {str(k): v for k, v in LEVELS.items()},
         }, ensure_ascii=False, separators=(',', ':')) + ';\n' \
         'window.AURORA_HSK_PACKS = ' + json.dumps(packs, ensure_ascii=False, separators=(',', ':')) + ';\n'
    for out in OUTS:
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(js, encoding='utf-8')
    print('Imported HSK 2025:', ', '.join(f'HSK{k}={v}' for k, v in counts.items()))
    print('Rejected malformed/duplicate rows:', rejected)
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
