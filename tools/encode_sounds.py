#!/usr/bin/env python3
"""Makes the small copies of TF2's sounds that pack_tf2.py puts in tf2/sounds: FOLDER/sound/NAME.webm, in Opus.

Usage: python3 tools/encode_sounds.py TF HL2    TF and HL2 are those folders of the full TF2. The result goes in "out"

Needs ffmpeg and takes about 15 minutes. It continues where it stopped. TF2 also plays the sounds of Half-Life 2 in hl2,
so those are in it too. The few files in fail.txt, such as sound/test/*.bcs, are not sounds.
"""
import os
import struct
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
def index(d):
    b=open(d,'rb').read(); _,ver,tree=struct.unpack('<III',b[:12]); h=28 if ver==2 else 12; p=h; out={}
    def s():
        nonlocal p
        e=b.index(b'\0',p); r=b[p:e].decode('latin1'); p=e+1; return r
    while (ext:=s()):
        while (path:=s()):
            while (n:=s()):
                _,pre,arc,off,ln,_=struct.unpack('<IHHIIH',b[p:p+18]); p+=18; data=b[p:p+pre]; p+=pre
                out[f"{path}/{n}.{ext}".lower()]=(d,arc,off+(h+tree if arc==0x7fff else 0),ln,data)
    return out
def read(e):
    d,arc,off,ln,pre=e
    if not ln: return pre
    with open(d if arc==0x7fff else d.replace('_dir.vpk',f'_{arc:03d}.vpk'),'rb') as x: x.seek(off); return pre+x.read(ln)
T,H=(x.rstrip('/')+'/' for x in sys.argv[1:3])
a={}
for f in (H+'hl2_sound_misc_dir.vpk',T+'tf2_sound_vo_english_dir.vpk',T+'tf2_sound_misc_dir.vpk'): a.update(index(f))
def one(k):
    o=f'out/{k}.webm'; src=f'out/{k}.src'
    if os.path.exists(o) and os.path.getsize(o): return
    os.makedirs(os.path.dirname(o),exist_ok=True); open(src,'wb').write(read(a[k]))
    st=subprocess.run(['ffprobe','-v','error','-select_streams','a:0','-show_entries','stream=channels','-of','csv=p=0',src],capture_output=True,text=True).stdout.strip().startswith('2')
    rate='64k' if st else '28k' if k.startswith('sound/vo/') else '40k'
    r=subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-map','a:0','-map_metadata','-1','-ac','2' if st else '1','-ar','48000','-c:a','libopus','-b:a',rate,'-fflags','+bitexact','-f','webm',o+'.tmp'],capture_output=True,text=True)
    os.remove(src)
    if r.returncode==0: os.rename(o+'.tmp',o)
    else: open('fail.txt','a').write(f'{k}\t{r.stderr[:200]!r}\n')
if __name__=='__main__':
    with ThreadPoolExecutor(5) as e: list(e.map(one,[k for k in sorted(a) if k.startswith('sound/') and k.split('/')[1] not in ('commentary','combined','midi')]))
