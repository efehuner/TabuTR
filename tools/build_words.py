"""Assemble and validate 3,000 Turkish Tabu cards across 4 difficulty tiers."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TMP_DIR = ROOT / 'tools' / 'tmp_words'
DATA_DIR = ROOT / 'js' / 'data'
TARGET_PER_TIER = 750

TIERS = [
    ('easy', ['easy_a.json', 'easy_b.json'], 'wordsEasy.js', 'WORDS_EASY', 'Kolay (Easy)'),
    ('medium', ['medium_a.json', 'medium_b.json'], 'wordsMedium.js', 'WORDS_MEDIUM', 'Orta (Medium)'),
    ('hard', ['hard_a.json', 'hard_b.json'], 'wordsHard.js', 'WORDS_HARD', 'Zor (Hard)'),
    ('very_hard', ['vhard_a.json', 'vhard_b.json', 'vhard_c.json'], 'wordsVeryHard.js', 'WORDS_VERY_HARD', 'Çok Zor (Very Hard)'),
]


def clean_str(val: object) -> str:
    return re.sub(r'\s+', ' ', str(val or '').strip())


def tr_norm(val: object) -> str:
    s = clean_str(val)
    return s.replace('İ', 'i').replace('I', 'ı').lower()


def validate_row(row: object) -> list[str] | None:
    if not isinstance(row, list) or len(row) != 6:
        return None
    cleaned = [clean_str(x) for x in row]
    if any(not x for x in cleaned):
        return None
    word = cleaned[0]
    taboo = cleaned[1:]
    w_norm = tr_norm(word)
    t_norms = [tr_norm(t) for t in taboo]
    if len(set(t_norms)) != 5:
        return None
    if w_norm in t_norms:
        return None
    return cleaned


def write_js_array(path: Path, export_name: str, label: str, rows: list[list[str]]) -> None:
    lines = [
        f'/** TabuTR – {label} Türkçe Tabu kelime veri seti ({len(rows)} kart). */',
        f'export const {export_name} = [',
    ]
    for row in rows:
        lines.append('  ' + json.dumps(row, ensure_ascii=False) + ',')
    lines.append('];')
    lines.append('')
    path.write_text('\n'.join(lines), encoding='utf-8')


def main() -> int:
    seen_global: set[str] = set()
    tier_rows: dict[str, list[list[str]]] = {}
    stats: dict[str, dict[str, int]] = {}

    for tier_id, files, _, _, _ in TIERS:
        valid_rows: list[list[str]] = []
        raw_count = 0
        invalid_count = 0
        dup_count = 0

        for fname in files:
            fpath = TMP_DIR / fname
            if not fpath.exists():
                print(f'MISSING: {fpath}')
                continue
            data = json.loads(fpath.read_text(encoding='utf-8'))
            raw_count += len(data)
            for row in data:
                cleaned = validate_row(row)
                if not cleaned:
                    invalid_count += 1
                    continue
                key = tr_norm(cleaned[0])
                if key in seen_global:
                    dup_count += 1
                    continue
                seen_global.add(key)
                valid_rows.append(cleaned)

        tier_rows[tier_id] = valid_rows
        stats[tier_id] = {
            'raw': raw_count,
            'invalid': invalid_count,
            'dup': dup_count,
            'unique': len(valid_rows),
        }

    print('=== Word Dataset Report ===')
    all_ready = True
    for tier_id, _, _, _, label in TIERS:
        st = stats[tier_id]
        status = 'OK' if st['unique'] >= TARGET_PER_TIER else f'NEED {TARGET_PER_TIER - st["unique"]} MORE'
        if st['unique'] < TARGET_PER_TIER:
            all_ready = False
        print(f"{tier_id:10s} | raw={st['raw']:4d} invalid={st['invalid']:3d} dup={st['dup']:3d} unique={st['unique']:4d} | {status}")

    if not all_ready and '--force' not in sys.argv:
        print('Not all tiers reached 750 unique words yet.')
        return 1

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    for tier_id, _, js_name, export_name, label in TIERS:
        sliced = tier_rows[tier_id][:TARGET_PER_TIER]
        write_js_array(DATA_DIR / js_name, export_name, label, sliced)
        print(f'Wrote {len(sliced)} cards to js/data/{js_name}')

    return 0


if __name__ == '__main__':
    raise SystemExit(main())
