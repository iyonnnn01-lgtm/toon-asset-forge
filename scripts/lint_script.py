#!/usr/bin/env python3
"""Check a storyboard script against the structure measured in the reference videos (see references/script-writing.md).
Run after tts_words.py (or with a real voiceover) so pace is measured on real word times."""
import json, re, sys
from pathlib import Path
b = json.loads(Path(sys.argv[1]).read_text())
script = b['script']; words = b.get('words'); low = script.lower()
toks = [re.sub(r"[^\w']", '', w) for w in low.split()]
HOOK = r"^(kalau|jika|if |this is not|ini bukan|bayangkan)"
TURN = {'tapi', 'tetapi', 'jadi', 'makanya', 'lalu', 'sampai', 'ternyata', 'sayangnya', 'maka', 'masalahnya', 'setiap', 'saat', 'but', 'so', 'until', 'then'}
NAME = r"(itu namanya|itulah|itu (dia )?|that's (the|his|your|a)|those (are|is))"
out = []
def check(ok, label, detail): out.append(f"{'PASS' if ok else 'WARN'}  {label}: {detail}")
check(bool(re.match(HOOK, low.strip())), 'hook', 'opens with a condition or contradiction' if re.match(HOOK, low.strip()) else 'open with "Kalau/If you ..., ..." or "Ini bukan ..."')
turns = [i for i, w in enumerate(toks) if w in TURN]
if words:
    dur = words[-1]['e'] - words[0]['s']; wps = len(words) / dur
    check(wps >= 2.5, 'pace', f'{wps:.2f} words/s (reference median 3.4 English; aim >= 2.6 in Indonesian)')
    ts = [words[0]['s']] + [words[i]['s'] for i in turns if i < len(words)] + [words[-1]['e']]
    gap = max(y - x for x, y in zip(ts, ts[1:]))
    check(gap <= 9, 'turns', f'{len(turns)} turns, longest stretch without one {gap:.1f}s (reference median 4.8s)')
else:
    check(False, 'pace', 'no word times yet: run tts_words.py first')
    check(len(turns) >= max(1, len(toks) // 16), 'turns', f'{len(turns)} turns in {len(toks)} words')
names = len(re.findall(NAME, low))
check(names >= 1, 'naming beat', f'{names} ("itu namanya X" / "that\'s the X", show the label on X)')
last = [s for s in re.split(r'(?<=[.!?])\s+', script.strip()) if s][-1]
check(not last.rstrip().endswith('.') or len(last.split()) <= 7, 'ending', f'last line "{last}" (short, or leads back into the opening so the video loops)')
long = [s for s in re.split(r'[.!?,]+', script) if len(s.split()) > 14]
check(not long, 'clause length', 'all clauses <= 14 words' if not long else f'{len(long)} clause(s) over 14 words')
print('\n'.join(out))
