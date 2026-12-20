"""Original Field Drive score, "Folded Horizon". No samples, soundfonts or third-party melodies.
Requires Python, NumPy, SciPy, ffmpeg. Usage: python scripts/render-field-drive-score.py output.mp3
"""
from pathlib import Path
import sys, subprocess
import numpy as np
from scipy.signal import butter, sosfilt
rate=44100
beat=60/78
bars=12
n=round(4*bars*beat*rate)
mix=np.zeros((n,2),dtype=np.float64); rng=np.random.default_rng(660412)
chords=[(38,[54,57,62,64]),(43,[55,59,62,66]),(35,[54,57,59,62]),(33,[52,57,62,64]),
        (42,[54,57,62,66]),(43,[55,59,62,64]),(40,[55,59,62,66]),(33,[52,57,61,64]),
        (38,[54,57,62,66]),(43,[55,59,62,64]),(40,[55,59,62,64]),(33,[52,57,62,64])]
def filt(x, spec, kind):return sosfilt(butter(2,spec,btype=kind,fs=rate,output='sos'),x)
def add(a,x,pan):
 i=round(a*rate)%n; L,R=np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)
 z=x[:,None]*np.array([L,R])[None,:]; k=min(len(z),n-i)
 mix[i:i+k]+=z[:k]
 if k<len(z):mix[:len(z)-k]+=z[k:]
def string(note,kind='steel',dur=2.0):
 """Damped, dispersive resonant modes; pick position changes with each articulation."""
 f=440*2**((note-69)/12); t=np.arange(round(dur*rate))/rate
 y=np.zeros_like(t); bend=(.0028 if kind=='steel' else .0014)*f*.037*(1-np.exp(-t/.037))
 pick=rng.uniform(.13,.24)
 for j in range(1,min(int(11000/f),32)+1):
  mag=np.sin(np.pi*j*pick)/(j**(1.18 if kind=='steel' else 1.55))
  decay={'steel':1.03,'bass':.9,'bell':1.40}.get(kind,1.1)/(1+.23*(j-1)**.8)
  y+=mag*np.sin(2*np.pi*(j*(f*t+bend)*np.sqrt(1+3.2e-5*j*j))+.11*j)*np.exp(-t/decay)
 y*=1-np.exp(-t/(.003 if kind!='bell' else .012))
 if kind=='steel': y+=.07*filt(rng.standard_normal(len(t)),[1400,7600],'bandpass')*np.exp(-t/.013)
 if kind=='bass': y=filt(y,640,'lowpass')
 if kind=='bell': y=filt(y,2800,'lowpass')
 y*=np.minimum(1,np.maximum(0,(dur-t)/.12));return y
def brush(d,f1,f2):
 t=np.arange(round(d*rate))/rate
 return filt(rng.normal(size=len(t)),[f1,f2],'bandpass')*np.minimum(1,t/.019)*np.exp(-4.7*t/d)*np.minimum(1,(d-t)/.032)
motifs={0:[(1.45,69), (2.5,66)],1:[(.5,64),(2.1,62)],3:[(1.45,64),(2.6,61)],4:[(.3,62),(1.45,66),(3.05,69)],
       6:[(.45,67),(1.65,66),(2.57,62)],7:[(1.15,64)],8:[(.6,69),(2.36,71)],9:[(.15,69),(1.65,66)],
       10:[(1.0,64),(2.53,62)],11:[(.4,61),(2.36,64)]}
for bar,(bass,notes) in enumerate(chords):
 base=bar*4*beat
 # Alternating open-voiced bass, syncopated fingerpicked strings and a high answering line.
 add(base,string(bass,'bass',2.2)*.37,-.05)
 add(base+2.6*beat,string(bass+(7 if bar not in [3,7,11] else 12),'bass',1.15)*.18,.02)
 idxs=([0,2,1,3,1,2] if bar%2==0 else [0,1,3,2,1,3])
 for ph,ix,vel in zip([.09,.72,1.32,2.05,2.78,3.48],idxs,[.38,.22,.25,.31,.21,.24]):
  when=base+ph*beat+rng.uniform(-.009,.009)
  add(when,string(notes[ix],dur=2.3)*vel,-.32-.06*(ix%2))
 for ph,note in motifs.get(bar,[]):
  a=base+ph*beat; add(a,string(note,'bell',2.6)*.193,.43)
 # Light brush on beats two and four with ghost brush/sweep, not a continuous shaker.
 for ph,vel in [(1,.086),(2.74,.025),(3,.073)]:
  add(base+ph*beat+rng.uniform(-.012,.012),brush(.26,740,6900)*vel,.13+rng.uniform(-.11,.11))
 # Small resonant kick/heel; reserve space for engine fundamental.
 for ph in [0,2.03]:
  t=np.arange(int(.19*rate))/rate
  x=np.sin(2*np.pi*(69*t+16*.03*(1-np.exp(-t/.03))))*np.exp(-t/.049)*(1-np.exp(-t/.006))
  add(base+ph*beat,x*.09,-.07)
dry=mix.copy()
for lag,amp,swap in [(.038,.105,True),(.066,.073,False),(.109,.059,True),(.148,.030,True),(.216,.025,False)]:
 q=np.roll(dry,round(lag*rate),axis=0);mix+=amp*(q[:,::-1] if swap else q)
for ch in [0,1]:mix[:,ch]=filt(mix[:,ch],38,'highpass')
# Preserve placement and width, but keep the musical center stable behind moving SFX.
l,r=np.sqrt(np.mean(mix*mix,axis=0)); geometric=(l*r)**.5
mix[:,0]*=(geometric/l)**.90;mix[:,1]*=(geometric/r)**.90
mix=np.tanh(1.13*mix);mix*=.81/abs(mix).max()
out=Path(sys.argv[1] if len(sys.argv)>1 else 'folded-horizon.mp3')
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-','-codec:a','libmp3lame','-q:a','3','-write_xing','1','-metadata','title=Folded Horizon','-metadata','comment=Original Field Drive composition',str(out)],input=mix.astype('<f4').tobytes(),check=True)
print(out,len(mix)/rate,out.stat().st_size)
