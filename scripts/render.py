#!/usr/bin/env python3
"""storyboard.json -> MP4.  render.py board.json -o out.mp4 [--audio vo.mp3] [--still 1,4.5] [--start a --end b]"""
import argparse,json,re,subprocess,functools,threading,tempfile,wave,shutil
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import numpy as np
from playwright.sync_api import sync_playwright
RT=Path(__file__).resolve().parent.parent/'runtime'
norm=lambda s:re.sub(r"[^\w']",'',s.lower())

def duration(f):
    return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]))

def get_words(sb,audio):
    if sb.get('words'): return sb['words']
    if audio:
        try:
            from faster_whisper import WhisperModel
            segs,_=WhisperModel('small',compute_type='int8').transcribe(audio,word_timestamps=True)
            return [{'w':w.word.strip(),'s':w.start,'e':w.end} for s in segs for w in s.words]
        except Exception as e:
            print('WARNING: transcription unavailable, estimating word times:',e)
    toks=sb['script'].split()
    wt=[len(norm(t))+3+(5 if t[-1] in '.?!' else 2 if t[-1]==',' else 0) for t in toks]
    total=duration(audio) if audio else sum(wt)/19
    out=[];c=0
    for t,w in zip(toks,wt):
        s=c/sum(wt)*total;c+=w;out.append({'w':t,'s':s,'e':c/sum(wt)*total})
    return out

def captions(words):
    """1-2 words per card, lowercase, as in the reference."""
    small={'a','an','the','to','if','you','your','so','and','of','in','on','is','it','he','di','ke','dan','yang','si','itu','kamu'}
    out=[];i=0
    while i<len(words):
        g=[words[i]];i+=1
        if i<len(words) and g[0]['w'][-1] not in '.,?!':
            joined=len(norm(g[0]['w']))+1+len(norm(words[i]['w']))
            if joined<=(13 if norm(g[0]['w']) in small else 11): g.append(words[i]);i+=1
        out.append({'text':' '.join(w['w'] for w in g).lower().strip('.,!?'),'s':g[0]['s'],'e':g[-1]['e']})
    for a,b in zip(out,out[1:]):
        if b['s']-a['e']<.35:a['e']=b['s']
    return out

def dedupe(caps,overlays):
    """A label that names something replaces the caption for those words ("hideCaption": true hides all)."""
    labels=[o for o in overlays if o.get('type') in('tag','title')]
    def hidden(c):
        for o in labels:
            if c['e']<=o['at']-.15 or c['s']>=o['at']+min(o.get('dur',1.6),1.2): continue
            said={norm(w) for w in (str(o.get('text',''))+' '+str(o.get('sub',''))).split()}
            if o.get('hideCaption') or all(norm(w) in said for w in c['text'].split()): return True
        return False
    return [c for c in caps if not hidden(c)]

def when(spec,words):
    """'a box', 'box#2' (second occurrence) or 'a box+0.4' -> seconds."""
    m=re.match(r'^(.*?)(?:#(\d+))?(?:([+-]\d*\.?\d+))?$',spec);phrase,n,off=m.group(1),m.group(2),float(m.group(3) or 0)
    p=[norm(x) for x in phrase.split()];ws=[norm(w['w']) for w in words]
    hits=[i for i in range(len(ws)) if ws[i:i+len(p)]==p];k=int(n or 1)-1
    if k>=len(hits): raise SystemExit(f"phrase not found in narration: {spec!r}")
    return round(words[hits[k]]['s']+off,3)

def resolve(node,words):
    """Every 'at' may be seconds or a spoken phrase. 'until' (same forms) replaces 'dur' so timing follows the voice."""
    if isinstance(node,list): return [resolve(x,words) for x in node]
    if not isinstance(node,dict): return node
    out={k:resolve(v,words) for k,v in node.items()}
    if isinstance(out.get('night'),list): # [start, end, strength?] pairs may use phrases too
        out['night']=[[when(x,words) if isinstance(x,str) else x for x in span] for span in out['night']]
    if isinstance(out.get('at'),str): out['at']=when(out['at'],words)
    if 'until' in out:
        end=when(out['until'],words) if isinstance(out['until'],str) else out['until']
        out['dur']=round(max(.1,end-out.get('at',0)),3)
    return out

SR=48000
def sfx_bank():
    r=np.random.default_rng(1)
    def tone(dur,f0,f1,decay,amp):
        x=np.arange(int(dur*SR))/SR;f=f0+(f1-f0)*x/dur
        return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x*decay)*np.minimum(1,x/.004)*amp
    def noise(dur,k,amp,env):
        x=np.linspace(0,1,int(dur*SR));return np.convolve(r.standard_normal(len(x)),np.ones(k)/k,'same')*env(x)*amp
    add=lambda a,b:np.pad(a,(0,max(0,len(b)-len(a))))+np.pad(b,(0,max(0,len(a)-len(b))))
    return {'whoosh':noise(.4,28,.55,lambda x:np.sin(np.pi*x)**2),'pop':tone(.09,420,900,38,.22),
     'ding':add(tone(.6,1320,1320,7,.16),tone(.6,1980,1980,9,.09)),'sparkle':add(tone(.45,2200,3400,8,.07),tone(.45,2900,4200,10,.05)),
     'buzz':np.sign(tone(.28,150,120,4,1))*.09,'thud':add(tone(.22,110,55,16,.6),noise(.08,8,.25,lambda x:(1-x)**3)),
     'boom':add(tone(.9,90,35,4.5,.7),noise(.9,40,1.6,lambda x:(1-x)**3)),'click':noise(.02,2,.25,lambda x:1-x),
     'rise':tone(.35,300,900,3,.12),'rain':noise(1.0,4,.10,lambda x:np.ones_like(x))}
FX_SFX={'sparks':'click','burst':'boom','dust':'thud','sparkle':'sparkle','spinArrow':'rise','forceArrow':'rise','beam':'rise'}
OV_SFX={'emote':'pop','title':'pop','tag':'pop','pill':'pop','bubble':'pop','counter':'ding','inset':'whoosh','ff':'click','rec':'click','flash':'click','badge':'pop','label':'click','icon':'pop'}
ICON_SFX={'check':'ding','cross':'buzz','no':'buzz'}

def mix_audio(video,total,vo,path):
    bank=sfx_bank();mix=np.zeros(int(total*SR)+SR)
    def put(t,name,gain=1.0):
        if name not in bank: raise SystemExit(f'unknown sfx {name!r}; known: {", ".join(bank)}')
        s=bank[name]*gain;i=max(0,int(t*SR));s=s[:max(0,len(mix)-i)];mix[i:i+len(s)]+=s
    for k in video['camera'][1:]:
        m=k.get('move',1.1)
        if m>0: put(k['at']+m*.5-.2,'whoosh',.55 if m>.8 else .8)
    for o in video.get('overlays',[]):
        name=o.get('sfx') or (ICON_SFX.get(o.get('icon')) if o['type'] in('icon','badge') else None) or ('buzz' if o.get('crossed') else OV_SFX.get(o['type']))
        if name and name!='none': put(o['at'],name)
    for f in video.get('fx',[]):
        name=f.get('sfx') or FX_SFX.get(f['type'])
        if f['type']=='rain':
            for i in range(int(f.get('dur',total))): put(f['at']+i,'rain')
        elif name and name!='none': put(f['at'],name)
    for a in video.get('actors',[]):
        for k in a.get('keys',[]):
            if k.get('jump') and k.get('to'): put(k['at']+k.get('dur',.6),'thud',.6)
            elif k.get('show'): put(k['at'],'pop')
            elif k.get('place'): put(k['at']+k.get('dur',.7),'thud',.7)
            elif k.get('hold'): put(k['at']+.3,'click')
    for e in video.get('sfx',[]): put(e['at'],e['name'],e.get('gain',1))
    with wave.open(path,'wb') as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(mix,-1,1)*32767).astype(np.int16).tobytes())

# Voice + SFX, normalised to the references' loudness (about -20 LUFS), 48 kHz stereo AAC.
def audio_args(wav,vo,start,first_index):
    loud='loudnorm=I=-20:TP=-2:LRA=7,aresample=48000'
    cmd=['-ss',str(start),'-i',wav]
    if vo: cmd+=['-ss',str(start),'-i',vo,'-filter_complex',f'[{first_index}][{first_index+1}]amix=inputs=2:normalize=0,{loud}[a]']
    else: cmd+=['-filter_complex',f'[{first_index}]{loud}[a]']
    return cmd+['-map','0:v','-map','[a]','-c:a','aac','-b:a','192k','-ac','2']

def main():
    a=argparse.ArgumentParser();a.add_argument('board');a.add_argument('-o','--out',default='out.mp4');a.add_argument('--audio')
    a.add_argument('--still');a.add_argument('--start',type=float,default=0);a.add_argument('--end',type=float);a.add_argument('--fps',type=int,default=60);a.add_argument('--jobs',type=int,default=1,help='parallel chunks (use CPU cores/2)');a.add_argument('--video-only',action='store_true');a.add_argument('--mux-from',help='dir with chunk files p*.mp4 (made with --video-only --start/--end) to join + add audio');a.add_argument('--assets-dir',help='optional dir containing custom .js asset modules served at /assets/');a.add_argument('--plan',type=float,metavar='SECONDS',help='lock word timings into the board and print the chunk list for parallel rendering');x=a.parse_args()
    sb=json.loads(Path(x.board).read_text());words=get_words(sb,x.audio)
    if x.plan:
        total=duration(x.audio) if x.audio else words[-1]['e']+.6
        Path(x.board).write_text(json.dumps({**sb,'words':words},ensure_ascii=False,indent=1))
        last=int(round(total*x.fps));step=int(round(x.plan*x.fps))
        print(json.dumps([{'i':f'{n:03d}','start':f/x.fps,'end':min(f+step,last)/x.fps} for n,f in enumerate(range(0,last,step))]));return
    video=resolve({k:v for k,v in sb.items() if k not in('words','script')},words)
    video['captions']=dedupe(captions(words),video.get('overlays',[]));video['camera'].sort(key=lambda k:k['at'])
    total=duration(x.audio) if x.audio else words[-1]['e']+.6
    video['duration']=total
    frame=lambda t:int(round(t*x.fps))
    def join(parts,end,out):
        tmp=Path(tempfile.mkdtemp());(tmp/'l.txt').write_text(''.join(f"file '{f.resolve()}'\n" for f in parts));wav=str(tmp/'a.wav');mix_audio(video,total,x.audio,wav)
        cmd=['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',str(tmp/'l.txt')]+audio_args(wav,x.audio,x.start,1)
        subprocess.check_call(cmd+['-c:v','copy','-movflags','+faststart','-t',str(end-x.start),out]);shutil.rmtree(tmp);print(out)
    end=min(x.end or total,total)
    if x.mux_from:
        parts=sorted(Path(x.mux_from).glob('**/p*.mp4'))
        if not parts: raise SystemExit('no chunk files in '+x.mux_from)
        join(parts,end,x.out);return
    if x.jobs>1 and not x.still:
        import sys
        n=x.jobs;first,last=frame(x.start),frame(end);edges=[(first+(last-first)*i//n)/x.fps for i in range(n+1)];tmp=Path(tempfile.mkdtemp());ps=[]
        for i in range(n):
            f=tmp/f'p{i:03d}.mp4';ps.append((subprocess.Popen([sys.executable,__file__,x.board,'-o',str(f),'--start',str(edges[i]),'--end',str(edges[i+1]),'--fps',str(x.fps),'--video-only']+(['--audio',x.audio] if x.audio else [])+(['--assets-dir',x.assets_dir] if x.assets_dir else [])),f))
        if any([p.wait() for p,_ in ps]): raise SystemExit('chunk failed')
        join([f for _,f in ps],end,x.out);shutil.rmtree(tmp);return
    custom_assets=Path(x.assets_dir).resolve() if x.assets_dir else (Path(x.board).resolve().parent/'assets')
    class Q(SimpleHTTPRequestHandler):
        extensions_map={**SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript'}
        def translate_path(self,path):
            clean=path.split('?',1)[0].split('#',1)[0]
            if clean.startswith('/assets/'):
                rel=clean[len('/assets/'):].lstrip('/')
                cand=custom_assets/rel
                if custom_assets.is_dir() and cand.is_file():
                    return str(cand)
            return super().translate_path(path)
        def log_message(self,*a):pass
    srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(RT)));threading.Thread(target=srv.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=b.new_page(viewport={'width':1080,'height':1920});errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
        pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html');pg.wait_for_function('window.__ready',timeout=30000)
        pg.set_default_timeout(120000);pg.evaluate('v=>window.__init(v)',video)
        def shot(t):
            pg.evaluate('t=>window.__seek(t)',t);img=pg.screenshot(type='jpeg',quality=92)
            if errs: raise SystemExit('browser error: '+errs[0])
            return img
        if x.still:
            for t in x.still.split(','):
                f=f'{Path(x.out).with_suffix("")}_{float(t):05.2f}.jpg';Path(f).write_bytes(shot(float(t)));print(f)
        else:
            cmd=['ffmpeg','-v','error','-y','-f','image2pipe','-framerate',str(x.fps),'-i','-']
            if not x.video_only:
                wav=tempfile.mktemp('.wav');mix_audio(video,total,x.audio,wav);cmd+=audio_args(wav,x.audio,x.start,1)
            cmd+=['-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart']+(['-an'] if x.video_only else [])+[x.out]
            ff=subprocess.Popen(cmd,stdin=subprocess.PIPE)
            for f in range(frame(x.start),frame(end)): ff.stdin.write(shot(f/x.fps))
            ff.stdin.close()
            if ff.wait(): raise SystemExit('ffmpeg failed')
            print(x.out)
        b.close()
    srv.shutdown()
if __name__=='__main__':
    main()
