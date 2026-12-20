"""Bake motion only from the local, verified WebPs. No video is uploaded.
Use the two displacement fields and occlusion weights from RIFE 4.9,
then sample original-resolution pixels rather than upscaling model RGB.
"""
import os
os.environ['OMP_NUM_THREADS']='1'
os.environ['OPENBLAS_NUM_THREADS']='1'
import io, sys, json, math, hashlib, urllib.request, subprocess, time
from pathlib import Path
import multiprocessing as mp
import cv2, numpy as np, onnx, onnxruntime as ort
from PIL import Image
from functools import lru_cache
cv2.setNumThreads(1)
os.chdir(Path(__file__).resolve().parents[1])
root=Path('.interpolation')
root.mkdir(exist_ok=True)
model=root/'rife49.onnx'
url='https://huggingface.co/edgetools/rife/resolve/321b593c5f36c26f5b08fa2838dcf5eece382fa0/rife49.onnx'
manifest=json.loads(Path('site/media/packs/manifest.json').read_text())
@lru_cache(maxsize=4)
def source(k,n):
 info=manifest[k];i,j=info['offsets'][n-1:n+1]
 with open('site/'+info['url'],'rb') as fh:
  fh.seek(i)
  return cv2.imdecode(np.frombuffer(fh.read(j-i),np.uint8),1)
@lru_cache(maxsize=1)
def session():
 m=onnx.load(model)
 del m.graph.output[:]
 for name,c in [('Slice_30',2),('Slice_33',2),('Sigmoid',1)]:
  m.graph.output.append(onnx.helper.make_tensor_value_info('/'+name+'_output_0',onnx.TensorProto.FLOAT,[1,c,None,None]))
 opts=ort.SessionOptions();opts.intra_op_num_threads=1;opts.inter_op_num_threads=1
 return ort.InferenceSession(m.SerializeToString(),opts,providers=['CPUExecutionProvider'])
def predict(a,b,t,width):
 h=round(width*a.shape[0]/a.shape[1])
 def tensor(im):
  x=cv2.resize(im,(width,h),interpolation=cv2.INTER_AREA)
  return np.ascontiguousarray(x[:,:,::-1].transpose(2,0,1)[None],np.float32)/255
 fields=session().run(None,{'img0':tensor(a),'img1':tensor(b),'timestep':np.array([t],np.float32)})
 return [np.ascontiguousarray(x[0,:,:h,:width].transpose(1,2,0)) for x in fields]
def warp(a,b,flow):
 h,w=a.shape[:2];fh,fw=flow[0].shape[:2]
 def sample(im,field):
  uv=cv2.resize(field,(w,h),interpolation=cv2.INTER_LINEAR)
  uv[:,:,0]*=w/fw;uv[:,:,1]*=h/fh
  uv[:,:,0]+=np.arange(w,dtype=np.float32);uv[:,:,1]+=np.arange(h,dtype=np.float32)[:,None]
  return cv2.remap(im,uv,None,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
 l=sample(a,flow[0]);r=sample(b,flow[1]);alpha=cv2.resize(flow[2],(w,h))
 return cv2.blendLinear(l,r,alpha,1-alpha)
def job(task):
 k,f,part=task
 src=part['src'];tiers=[src] if src!='opening' else ['opening-1080','opening-540','opening-2160']
 width=640 if src in ['film-outcome','film-delegate','film-handoff','film-review'] or (src=='pricing-room' and part['a']>=65) else 448
 if k=='meeting' and 74<=int(f)<=84:width=1152
 steps=part['ticks']+part.get('bridge',0)
 for j in range(1,steps):
  name=f'{k}-{f}-{j}.webp'
  todo=[s for s in tiers if not (root/s/name).exists()]
  if not todo:continue
  def pair(s):return source(s,part['a']),source(s,part['b'])
  a,b=pair(tiers[0]);t=j/steps
  flow=None if np.array_equal(a,b) else predict(a,b,t,width)
  for s in todo:
   dest=root/s/name
   x,y=pair(s);pic=x if flow is None else warp(x,y,flow)
   im=Image.fromarray(cv2.cvtColor(pic,cv2.COLOR_BGR2RGB))
   temp=dest.with_suffix('.tmp')
   im.save(temp,format='WEBP',quality=91,method=2)
   temp.replace(dest)
 return k
if __name__=='__main__':
 if not model.exists():urllib.request.urlretrieve(url,model)
 assert hashlib.sha256(model.read_bytes()).hexdigest()=='76e4cef9ab42fa7dd4e8f6e4aba47462051e3faa969e4bca6479784fbab0ac6f'
 plan=json.loads(subprocess.check_output(['node','tools/timeline.mjs']))
 for s in manifest:(root/s).mkdir(exist_ok=True)
 tasks=[(k,f,p) for k,fs in plan.items() for f,p in fs.items() if 'src' in p]
 begin=time.time()
 with mp.Pool(int(os.getenv('WORKERS',6))) as pool:
  for i,k in enumerate(pool.imap_unordered(job,tasks),1):
   if i%25==0 or i==1 or i==len(tasks): print(i,len(tasks),k,round(time.time()-begin,1),flush=True)
