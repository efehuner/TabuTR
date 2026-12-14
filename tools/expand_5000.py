"""Expand all 4 difficulty tiers by +250 cards each (5,000 total) with strict deduplication & anti-overlap validation."""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / 'js' / 'data'
EXP_DIR = ROOT / 'tools' / 'tmp_v24'

TARGETS = [
    ('wordsEasy.js', 'WORDS_EASY', 'Kolay (Easy)', 'easy_5k.json', 1500),
    ('wordsMedium.js', 'WORDS_MEDIUM', 'Orta (Medium)', 'medium_5k.json', 1500),
    ('wordsHard.js', 'WORDS_HARD', 'Zor (Hard)', 'hard_5k.json', 1000),
    ('wordsVeryHard.js', 'WORDS_VERY_HARD', 'Çok Zor (Very Hard)', 'vhard_5k.json', 1000),
]


def clean_str(val: object) -> str:
    return re.sub(r'\s+', ' ', str(val or '').strip())


def tr_norm(val: object) -> str:
    return clean_str(val).replace('İ', 'i').replace('I', 'ı').lower()


def tokens(s: str) -> list[str]:
    return [t for t in re.split(r'[^a-zçğıöşü0-9]+', tr_norm(s)) if len(t) >= 2]


def has_part_overlap(word: str, taboo: str) -> bool:
    w_norm = tr_norm(word)
    t_norm = tr_norm(taboo)
    w_toks = tokens(word)
    t_toks = tokens(taboo)
    for wt in w_toks:
        if len(wt) >= 3 and wt in t_norm:
            return True
        if len(wt) >= 4:
            stem = wt[:4]
            for tt in t_toks:
                if len(tt) >= 4 and tt.startswith(stem):
                    return True
    for tt in t_toks:
        if len(tt) >= 3 and tt in w_norm:
            return True
    return False


def load_js_array(filename: str) -> list[list[str]]:
    txt = (DATA_DIR / filename).read_text(encoding='utf-8')
    m = re.search(r'\[.*\]', txt, re.S)
    return json.loads(re.sub(r',\s*\]$', ']', m.group(0)))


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


def is_valid_card(row: object, seen: set[str]) -> list[str] | None:
    if not isinstance(row, list) or len(row) != 6:
        return None
    cleaned = [clean_str(x) for x in row]
    if any(not x for x in cleaned):
        return None
    w = cleaned[0]
    w_key = tr_norm(w)
    if w_key in seen:
        return None
    t_norms = [tr_norm(t) for t in cleaned[1:]]
    if len(set(t_norms)) != 5 or w_key in t_norms:
        return None
    if any(has_part_overlap(w, t) for t in cleaned[1:]):
        return None
    return cleaned


def main() -> int:
    seen: set[str] = set()
    bases: dict[str, list[list[str]]] = {}

    for js_file, _, _, _, _ in TARGETS:
        arr = load_js_array(js_file)
        for r in arr:
            key = tr_norm(r[0])
            assert key not in seen, f'Dup in base {js_file}: {r[0]}'
            seen.add(key)
        bases[js_file] = arr

    for js_file, export_name, label, add_file, target_count in TARGETS:
        add_path = EXP_DIR / add_file
        adds = json.loads(add_path.read_text(encoding='utf-8'))
        cur = bases[js_file]
        added = 0
        rejected = 0
        for row in adds:
            if len(cur) >= target_count:
                break
            c = is_valid_card(row, seen)
            if c:
                seen.add(tr_norm(c[0]))
                cur.append(c)
                added += 1
            else:
                rejected += 1
        print(f'{js_file}: added={added}, rejected={rejected}, total={len(cur)} / {target_count}')
        assert len(cur) == target_count, f'{js_file} reached {len(cur)} < {target_count}'

    # Global re-verification
    all_words = []
    for js_file, _, _, _, _ in TARGETS:
        for r in bases[js_file]:
            assert len(r) == 6
            assert not any(has_part_overlap(r[0], t) for t in r[1:]), f'Overlap in {r[0]}'
            all_words.append(tr_norm(r[0]))
    assert len(all_words) == 5000 and len(set(all_words)) == 5000

    for js_file, export_name, label, _, _ in TARGETS:
        write_js_array(DATA_DIR / js_file, export_name, label, bases[js_file])

    print('SUCCESS: 5,000 clean cards written (0 duplicates, 0 overlaps)!')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
