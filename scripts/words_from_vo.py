#!/usr/bin/env python3
"""Word timings for YOUR voiceover. The board's "script" must be what is said (same words, same order).
   words_from_vo.py board.json vo.wav [--voice id]     -> writes "words" into the board
The script is spoken word by word with espeak-ng and aligned to the recording with DTW; needs numpy + ffmpeg."""
import argparse, json, re, subprocess, tempfile, wave
from pathlib import Path
import numpy as np
SR, HOP, WIN = 16000, 320, 640                     # 50 frames per second

def load(path):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'])
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768

def features(x):
    x = np.append(x, np.zeros(WIN))
    fr = np.lib.stride_tricks.sliding_window_view(x, WIN)[::HOP] * np.hanning(WIN)
    power = np.abs(np.fft.rfft(fr, 1024)) ** 2
    mel = lambda f: 2595 * np.log10(1 + f / 700)
    edges = 700 * (10 ** (np.linspace(mel(60), mel(7600), 28) / 2595) - 1)
    freqs = np.fft.rfftfreq(1024, 1 / SR)
    bank = np.array([np.clip(np.minimum((freqs - a) / (b - a), (c - freqs) / (c - b)), 0, None) for a, b, c in zip(edges, edges[1:], edges[2:])])
    logmel = np.log(power @ bank.T + 1e-8)
    dct = np.cos(np.pi / 26 * (np.arange(26) + .5)[None, :] * np.arange(1, 13)[:, None])
    c = logmel @ dct.T
    c = (c - c.mean(0)) / (c.std(0) + 1e-6)
    energy = np.log((fr ** 2).mean(1) + 1e-8); energy = (energy - energy.mean()) / (energy.std() + 1e-6)
    f = np.hstack([c, energy[:, None] * 2.5]).astype(np.float32)
    return f / (np.linalg.norm(f, axis=1, keepdims=True) + 1e-6)

def dtw(a, b, band=None):
    n, m = len(a), len(b); band = band or max(n, m) // 6
    D = np.full((n + 1, m + 1), np.inf, np.float32); D[0, 0] = 0
    for k in range(2, n + m + 1):                  # one anti-diagonal per step, vectorised
        i = np.arange(max(1, k - m), min(n, k - 1) + 1); j = k - i
        keep = np.abs(i * m / n - j) <= band; i, j = i[keep], j[keep]
        if not len(i): continue
        cost = 1 - (a[i - 1] * b[j - 1]).sum(1)
        D[i, j] = cost + np.minimum(np.minimum(D[i - 1, j - 1], D[i - 1, j]), D[i, j - 1])
    i, j, path = n, m, []
    while i > 0 and j > 0:
        path.append((i - 1, j - 1))
        s = np.argmin((D[i - 1, j - 1], D[i - 1, j], D[i, j - 1]))
        if s == 0: i, j = i - 1, j - 1
        elif s == 1: i -= 1
        else: j -= 1
    return path[::-1]

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('board'); ap.add_argument('vo'); ap.add_argument('--voice')
    x = ap.parse_args(); bp = Path(x.board); sb = json.loads(bp.read_text())
    voice = x.voice or sb.get('voice', 'id')
    tokens = sb['script'].split()
    synth, spans, t = [np.zeros(int(.15 * SR), np.float32)], [], .15
    with tempfile.TemporaryDirectory() as tmp:
        for tok in tokens:
            w = f'{tmp}/w.wav'
            subprocess.check_call(['espeak-ng', '-v', voice, '-s', '165', '-w', w, re.sub(r'[^\w\- ]', '', tok) or 'a'])
            s = load(w); loud = np.nonzero(np.abs(s) > .01)[0]
            s = s[loud[0]:loud[-1] + 1] if len(loud) else s
            pause = .4 if tok[-1] in '.?!' else .18 if tok[-1] in ',;:' else 0
            spans.append((t, t + len(s) / SR)); synth += [s, np.zeros(int(pause * SR), np.float32)]; t += len(s) / SR + pause
    voice_audio = load(x.vo); A, B = features(np.concatenate(synth)), features(voice_audio)
    path = dtw(A, B); first, last = {}, {}
    for i, j in path: first.setdefault(i, j); last[i] = j
    rms = np.array([np.sqrt((voice_audio[k:k + WIN] ** 2).mean() + 1e-12) for k in range(0, len(voice_audio), HOP)])
    loud = rms > 10 ** (-40 / 20)
    words = []
    for tok, (s, e) in zip(tokens, spans):
        i0 = min(int(s * SR / HOP), len(A) - 1); i1 = min(int(e * SR / HOP), len(A) - 1)
        a, b = first[i0], last[i1]
        while a < b and a < len(loud) and not loud[a]: a += 1          # never start a word inside a pause
        while b > a and b < len(loud) and not loud[b]: b -= 1
        words.append({'w': tok, 's': round(a * HOP / SR, 3), 'e': round(max(b * HOP / SR, a * HOP / SR + .08), 3)})
    for p, q in zip(words, words[1:]):
        if q['s'] < p['s'] + .06: q['s'] = round(p['s'] + .06, 3)
        p['e'] = round(min(max(p['e'], p['s'] + .06), q['s']), 3)
    sb['words'] = words; bp.write_text(json.dumps(sb, ensure_ascii=False, indent=1) + '\n')
    print(f'{len(words)} words aligned, {words[0]["s"]:.2f}-{words[-1]["e"]:.2f}s of {len(voice_audio) / SR:.2f}s')

if __name__ == '__main__':
    main()
