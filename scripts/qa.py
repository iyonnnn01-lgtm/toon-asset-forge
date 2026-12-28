#!/usr/bin/env python3
"""Automatic QA for a bruhtester storyboard.  Renders stills at the important moments, measures them against the
numbers taken from the reference shorts and writes a contact sheet for the reviewer agent (agents/qa-reviewer.md).

  qa.py board.json  --out qa_out [--refs refs_dir_or_videos] [--times 1,3,5]
  qa.py lineup      # regression sheet of characters, animals and props (examples/lineup.json)
Exit code 1 when a hard check fails."""
import argparse,json,subprocess,sys
from pathlib import Path
import cv2,numpy as np
from render import get_words,resolve
HERE=Path(__file__).resolve().parent;ROOT=HERE.parent
T=json.loads((ROOT/'references/style-targets.json').read_text())

def stats(img):
    img=cv2.resize(img,(540,960));g=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY);hsv=cv2.cvtColor(img,cv2.COLOR_BGR2HSV)
    m=np.ones(g.shape,bool);m[595:705]=False;dark=(g<50)&m;edges=cv2.Canny(g,60,150)>0
    band=img[612:690];white=((band>235).all(2)).mean();ys=img[:290];yellow=(((ys[...,2]>220)&(ys[...,1]>170)&(ys[...,0]<110))).mean()
    return dict(dark_frac=dark[m].mean(),edge_density=edges[m].mean(),mean_sat=hsv[...,1].mean()/255,mean_luma=g.mean()/255,luma_std=g[m].std()/255,caption_white=white,title_yellow=yellow)

def dead_time(board,limit=3.0):
    """Stretches longer than `limit` s where nothing new starts (no camera key, actor key, overlay or effect)."""
    sb=json.loads(Path(board).read_text());words=get_words(sb,None);end=words[-1]['e']+.6
    b=resolve({k:v for k,v in sb.items() if k not in('words','script')},words)
    ev=[c['at'] for c in b.get('camera',[])]+[o['at'] for o in b.get('overlays',[])]+[f['at'] for f in b.get('fx',[])]+[k['at'] for a in b.get('actors',[]) for k in a.get('keys',[])]
    clash=[]
    for a in b.get('actors',[]):
        ks=[k for k in a.get('keys',[]) if isinstance(k.get('at'),(int,float))]
        for n,k in enumerate(ks): # listed in story order: with real voice timings a later step must not start earlier
            if n and k['at']<ks[n-1]['at']-.02: clash.append(f"cue order: {a.get('id',a.get('type'))} key {n} starts at {k['at']:.2f}s, before the key listed above it ({ks[n-1]['at']:.2f}s)")
            if 'to' in k and any('to' in m and k['at']<m['at']<k['at']+k.get('dur',.6)-.15 for m in ks[n+1:]): clash.append(f"cue overlap: {a.get('id',a.get('type'))} move at {k['at']:.2f}s is cut by the next move")
    ts=sorted({0.0,end,*[t for t in ev if isinstance(t,(int,float)) and 0<=t<=end]})
    cams=len(b.get('camera',[]))
    if cams>2 and end/cams<2.6: clash.append(f'busy camera: a new shot every {end/cams:.1f}s (references: one travel every ~4.5s, 1.8s long); merge shots')
    return clash+[f'dead time: nothing new for {y-x:.1f}s ({x:.1f}-{y:.1f}s)' for x,y in zip(ts,ts[1:]) if y-x>limit]

def pick_times(board):
    sb=json.loads(Path(board).read_text());words=get_words(sb,None);dur=words[-1]['e']+.6
    b=resolve({k:v for k,v in sb.items() if k not in('words','script')},words);ts=[.4]
    for k in b['camera'][1:]:
        if isinstance(k['at'],(int,float)):ts.append(k['at']+min(k.get('move',.6),.9)+.4)
    for o in b.get('overlays',[]):
        if isinstance(o['at'],(int,float)):ts.append(o['at']+.4)
    for f in b.get('fx',[]): ts.append(f['at']+.35)
    for a in b.get('actors',[]):
        ts+=[k['at']+k.get('dur',.6)*.5 for k in a.get('keys',[]) if isinstance(k['at'],(int,float))]
    ts=sorted({round(min(t,dur-.2),2) for t in ts})
    return ts if len(ts)<=16 else [ts[i*(len(ts)-1)//15] for i in range(16)]

def main():
    a=argparse.ArgumentParser();a.add_argument('board');a.add_argument('--out',default='qa_out');a.add_argument('--refs');a.add_argument('--times');a.add_argument('--assets-dir');x=a.parse_args()
    board=str(ROOT/'examples/lineup.json') if x.board=='lineup' else x.board;out=Path(x.out);out.mkdir(parents=True,exist_ok=True)
    times=[float(t) for t in x.times.split(',')] if x.times else pick_times(board)
    subprocess.check_call([sys.executable,str(HERE/'render.py'),board,'-o',str(out/'f.mp4'),'--still',','.join(map(str,times))]+(['--assets-dir',x.assets_dir] if x.assets_dir else []),stdout=subprocess.DEVNULL)
    files=sorted(out.glob('f_*.jpg'));rows=[];issues=[];hard=False
    for f in files:
        s=stats(cv2.imread(str(f)));r={'file':f.name,**{k:round(float(v),4) for k,v in s.items()}};flags=[]
        for k in('dark_frac','edge_density','mean_sat','mean_luma','luma_std'):
            lo,hi=T[k]['p10'],T[k]['p90'];pad=(hi-lo)*.35
            if s[k]<lo-pad:flags.append(f'{k} too low ({s[k]:.3f} < {lo})')
            if s[k]>hi+pad:flags.append(f'{k} too high ({s[k]:.3f} > {hi})')
        if s['luma_std']<.05:flags.append('HARD: frame looks blank/flat');hard=True
        if s['edge_density']<T['edge_density']['p10']*.5:flags.append('ink outlines missing or far too faint')
        r['flags']=flags;rows.append(r);issues+= [f'{f.name}: {m}' for m in flags]
    # contact sheet (render row, optional reference row)
    th=[cv2.resize(cv2.imread(str(f)),(270,480)) for f in files]
    for im,f in zip(th,files):cv2.putText(im,f.stem[2:],(8,24),cv2.FONT_HERSHEY_SIMPLEX,.7,(255,255,255),2)
    sheet=np.hstack(th[:8]);
    if len(th)>8:sheet=np.vstack([sheet,np.hstack(th[8:16]+[np.zeros_like(th[0])]*(16-len(th)))])
    cv2.imwrite(str(out/'sheet.jpg'),sheet)
    if x.refs:
        p=Path(x.refs);vids=sorted(p.glob('**/video.mp4'))+sorted(p.glob('*.mp4'))+sorted(p.glob('*.webm')) if p.is_dir() else [p];fr=[]
        for v in vids[:8]:
            c=cv2.VideoCapture(str(v));n=int(c.get(7));c.set(1,int(n*.37));ok,im=c.read()
            if ok:fr.append(cv2.resize(im,(270,480)))
        if fr:cv2.imwrite(str(out/'refs_sheet.jpg'),np.hstack(fr[:8]))
    issues+=dead_time(board)
    (out/'qa_report.json').write_text(json.dumps({'frames':rows,'issues':issues,'hard_fail':hard},indent=1))
    print(json.dumps({'sheet':str(out/'sheet.jpg'),'refs_sheet':str(out/'refs_sheet.jpg') if x.refs else None,'issues':issues,'hard_fail':hard},indent=1))
    print('\nNEXT: hand sheet.jpg (+ refs_sheet.jpg) to the reviewer agent: agents/qa-reviewer.md')
    sys.exit(1 if hard else 0)
if __name__=='__main__':
    main()
