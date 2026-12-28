#!/usr/bin/env python3
"""Offline narration for a storyboard: needs espeak-ng (apt install espeak-ng).
  tts_words.py board.json -o out/vo.wav [--voice en-us+f3] [--speed 150] [--pitch 55]
Writes the voice-over WAV and injects exact word times into board.json ("words"), so render.py --audio out/vo.wav
is perfectly in sync. It is a robotic voice: replace vo.wav with your own recording (and delete "words" to
re-time it with faster-whisper) for a final cut."""
import argparse,json,re,subprocess,tempfile,wave,sys
from pathlib import Path
import numpy as np
a=argparse.ArgumentParser();a.add_argument('board');a.add_argument('-o','--out',default='vo.wav');a.add_argument('--voice',help='espeak-ng voice; default: storyboard "voice", else en-us+f3');a.add_argument('--speed',help='espeak words/min; default: storyboard "speed", else 200');a.add_argument('--pitch',default='55');a.add_argument('--gap',type=float,default=.14);a.add_argument('--lead',type=float,default=.3);a.add_argument('--tail',type=float,help='silence after the last word (room for the final beat)');x=a.parse_args()
bp=Path(x.board);sb=json.loads(bp.read_text());SR=22050
x.voice=x.voice or sb.get('voice','en-us+f3');x.speed=str(x.speed or sb.get('speed',200));x.tail=x.tail if x.tail is not None else sb.get('tail',.7)
sents=[s for s in re.findall(r'[^.!?]+[.!?]?',sb['script']) if s.strip()]
def speak(t,path):subprocess.check_call(['espeak-ng','-v',x.voice,'-s',x.speed,'-p',x.pitch,'-w',path,t])
def pho_ms(w):
    o=subprocess.check_output(['espeak-ng','-v',x.voice,'-s',x.speed,'--pho','-q',w],text=True)
    return max(40,sum(float(l.split()[1]) for l in o.splitlines() if l.strip() and l.split()[0] not in('_','_:') and len(l.split())>1) or 60)
audio=[np.zeros(int(x.lead*SR))];words=[];t=x.lead
for s in sents:
    f=tempfile.mktemp('.wav');speak(s.strip(),f)
    with wave.open(f) as w:sr=w.getframerate();d=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
    if sr!=SR:d=np.interp(np.linspace(0,len(d),int(len(d)*SR/sr),endpoint=False),np.arange(len(d)),d)
    nz=np.where(np.abs(d)>.01)[0];s0,e0=(nz[0],nz[-1]) if len(nz) else (0,len(d)-1);dur=(e0-s0)/SR
    toks=s.split();ms=np.array([pho_ms(re.sub(r"[^\w']",'',w) or 'a')+(120 if w[-1] in',;' else 0) for w in toks]);ms=ms/ms.sum()*dur;c=t+s0/SR
    for w,m in zip(toks,ms):words.append({'w':w,'s':round(c,3),'e':round(c+m,3)});c+=m
    audio.append(d[:e0+1]);t+=(e0+1)/SR;audio.append(np.zeros(int(x.gap*SR)));t+=x.gap
audio.append(np.zeros(int(x.tail*SR)));a_=np.concatenate(audio);a_=a_/max(1e-6,np.abs(a_).max())*.9
Path(x.out).parent.mkdir(parents=True,exist_ok=True)
with wave.open(x.out,'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((a_*32767).astype(np.int16).tobytes())
sb['words']=words;bp.write_text(json.dumps(sb,indent=1,ensure_ascii=False));print(f'{x.out}: {len(a_)/SR:.1f}s, {len(words)} words -> {bp}')
