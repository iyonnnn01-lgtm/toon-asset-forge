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
    small={'a','an','the','to','if','you','your','so','and','of','in','on','is','it','he','di','ke','dan','yang','si'}
    out=[];i=0
    while i<len(words):
        g=[words[i]];i+=1
        if i<len(words) and norm(g[0]['w']) in small and g[0]['w'][-1] not in '.,?!' and len(norm(words[i]['w']))<=8: g.append(words[i]);i+=1
        out.append({'text':' '.join(w['w'] for w in g).lower().strip('.,!?'),'s':g[0]['s'],'e':g[-1]['e']})
    for a,b in zip(out,out[1:]):
        if b['s']-a['e']<.35:a['e']=b['s']
    return out

def resolve(node,words):
    """Every 'at' may be seconds or a spoken phrase ('a box', 'box#2' = second occurrence)."""
    if isinstance(node,list): return [resolve(x,words) for x in node]
    if not isinstance(node,dict): return node
    out={k:resolve(v,words) for k,v in node.items()}
    if isinstance(out.get('at'),str):
        m=re.match(r'^(.*?)(?:#(\d+))?(?:([+-]\d*\.?\d+))?$',out['at']);phrase,n,off=m.group(1),m.group(2),float(m.group(3) or 0)
        p=[norm(x) for x in phrase.split()];ws=[norm(w['w']) for w in words]
        hits=[i for i in range(len(ws)) if ws[i:i+len(p)]==p]
        k=int(n or 1)-1
        if k>=len(hits): raise SystemExit(f"phrase not found in narration: {out['at']!r}")
        out['at']=round(words[hits[k]]['s']+off,3)
    return out

def mix_audio(video,total,vo,path):
    sr=44100;mix=np.zeros(int(total*sr)+sr);r=np.random.default_rng(1)
    def put(t,s):
        i=int(t*sr);s=s[:max(0,len(mix)-i)];mix[i:i+len(s)]+=s
    n=int(.35*sr);x=np.linspace(0,1,n)
    whoosh=np.convolve(r.standard_normal(n),np.ones(24)/24,'same')*np.sin(np.pi*x)**2*.45
    y=np.linspace(0,.09,int(.09*sr));pop=np.sin(2*np.pi*(420+2600*y)*y)*np.exp(-y*40)*.22
    for k in video['camera'][1:]:
        if k.get('move',.6)>0: put(k['at'],whoosh)
    for o in video.get('overlays',[]): put(o['at'],pop)
    with wave.open(path,'wb') as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(mix,-1,1)*32767).astype(np.int16).tobytes())

def main():
    a=argparse.ArgumentParser();a.add_argument('board');a.add_argument('-o','--out',default='out.mp4');a.add_argument('--audio')
    a.add_argument('--still');a.add_argument('--start',type=float,default=0);a.add_argument('--end',type=float);a.add_argument('--fps',type=int,default=30);a.add_argument('--jobs',type=int,default=1,help='parallel chunks (use CPU cores/2)');a.add_argument('--video-only',action='store_true');a.add_argument('--mux-from',help='dir with chunk files p*.mp4 (made with --video-only --start/--end) to join + add audio');a.add_argument('--assets-dir',help='optional dir containing custom .js asset modules served at /assets/');x=a.parse_args()
    sb=json.loads(Path(x.board).read_text());words=get_words(sb,x.audio)
    video=resolve({k:v for k,v in sb.items() if k not in('words','script')},words)
    video['captions']=captions(words);video['camera'].sort(key=lambda k:k['at'])
    total=duration(x.audio) if x.audio else words[-1]['e']+.6
    video['duration']=total
    if x.mux_from:
        parts=sorted(Path(x.mux_from).glob('p*.mp4'));tmp=Path(tempfile.mkdtemp());(tmp/'l.txt').write_text(''.join(f"file '{f.resolve()}'\n" for f in parts));wav=str(tmp/'a.wav');mix_audio(video,total,x.audio,wav)
        cmd=['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',str(tmp/'l.txt'),'-i',wav]
        if x.audio: cmd+=['-i',x.audio,'-filter_complex','[1][2]amix=inputs=2:normalize=0[a]','-map','0:v','-map','[a]']
        else: cmd+=['-map','0:v','-map','1:a']
        subprocess.check_call(cmd+['-c:v','copy','-c:a','aac','-shortest',x.out]);print(x.out);return
    if x.jobs>1 and not x.still:
        import sys,os
        end=min(x.end or total,total);n=x.jobs;edges=[round(x.start+(end-x.start)*i/n*x.fps)/x.fps for i in range(n+1)];tmp=Path(tempfile.mkdtemp());ps=[]
        for i in range(n):
            f=tmp/f'p{i}.mp4';ps.append((subprocess.Popen([sys.executable,__file__,x.board,'-o',str(f),'--start',str(edges[i]),'--end',str(edges[i+1]),'--fps',str(x.fps),'--video-only']+(['--audio',x.audio] if x.audio else [])+(['--assets-dir',x.assets_dir] if x.assets_dir else [])),f))
        if any(p.wait() for p,_ in ps): raise SystemExit('chunk failed')
        (tmp/'l.txt').write_text(''.join(f"file '{f}'\n" for _,f in ps));wav=str(tmp/'a.wav');mix_audio(video,total,x.audio,wav)
        cmd=['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',str(tmp/'l.txt'),'-ss',str(x.start),'-i',wav]
        if x.audio: cmd+=['-ss',str(x.start),'-i',x.audio,'-filter_complex','[1][2]amix=inputs=2:normalize=0[a]','-map','0:v','-map','[a]']
        else: cmd+=['-map','0:v','-map','1:a']
        subprocess.check_call(cmd+['-c:v','copy','-c:a','aac','-t',str(end-x.start),x.out]);print(x.out);shutil.rmtree(tmp);return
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
            end=min(x.end or total,total);wav=tempfile.mktemp('.wav');mix_audio(video,total,x.audio,wav)
            cmd=['ffmpeg','-v','error','-y','-f','image2pipe','-framerate',str(x.fps),'-i','-']
            if not x.video_only:
                cmd+=['-ss',str(x.start),'-i',wav]
                if x.audio: cmd+=['-ss',str(x.start),'-i',x.audio,'-filter_complex','[1][2]amix=inputs=2:normalize=0[a]','-map','0:v','-map','[a]']
            cmd+=['-c:v','libx264','-crf','19','-pix_fmt','yuv420p']+(['-an'] if x.video_only else ['-c:a','aac'])+['-t',str(end-x.start),x.out]
            ff=subprocess.Popen(cmd,stdin=subprocess.PIPE)
            for f in range(int(x.start*x.fps),int(end*x.fps)): ff.stdin.write(shot(f/x.fps))
            ff.stdin.close()
            if ff.wait(): raise SystemExit('ffmpeg failed')
            print(x.out)
        b.close()
    srv.shutdown()
if __name__=='__main__':
    main()
