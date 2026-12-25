#!/usr/bin/env python3
"""Check a rendered MP4 against the delivery spec: 1080x1920, 60 fps, 48 kHz stereo, about -20 LUFS."""
import json, re, subprocess, sys
f = sys.argv[1]
info = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_streams', '-of', 'json', f]))['streams']
v = next(s for s in info if s['codec_type'] == 'video'); a = next((s for s in info if s['codec_type'] == 'audio'), {})
log = subprocess.run(['ffmpeg', '-nostats', '-i', f, '-vn', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
found = re.findall(r'I:\s+(-?[\d.]+) LUFS', log); lufs = float(found[-1]) if found else None
checks = [('size', f"{v['width']}x{v['height']}", (v['width'], v['height']) == (1080, 1920)),
          ('fps', v['r_frame_rate'], v['r_frame_rate'] == '60/1'),
          ('audio', f"{a.get('sample_rate')} Hz x{a.get('channels')}", a.get('sample_rate') == '48000' and a.get('channels') == 2),
          ('loudness', f'{lufs} LUFS', lufs is not None and -24 <= lufs <= -17)]
for name, value, ok in checks: print(f"{'PASS' if ok else 'FAIL'}  {name}: {value}")
sys.exit(0 if all(ok for *_, ok in checks) else 1)
