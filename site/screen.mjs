import {monitorCorners} from './media/monitor-corners.mjs';

// Match a live HTML surface to the evaluated camera and four corners of the Blender display.
export function attachWorkstationSurface(frameElement, tools, evidence, onSelect) {
 const parent=frameElement.parentElement;
 const display=document.createElement('div');
 display.className='projected-monitor';display.hidden=true;
 display.innerHTML='<div class="monitor-chrome"><i></i><span>Marcus’s workspace</span></div><div class="monitor-tabs" role="group" aria-label="Applications on the physical monitor"></div><div class="monitor-main"><div class="monitor-section"></div><h3></h3><dl><dt>Workspace item</dt><dd></dd><dt>Account</dt><dd></dd><dt>Environment</dt><dd></dd></dl></div>';
 parent.append(display);
 const tabs=display.querySelector('.monitor-tabs');
 let active=0,current=0;
 function select(i){active=i;display.querySelector('h3').textContent=tools[i][1];const item=evidence[i];display.querySelector('.monitor-section').textContent=i===2||i===3?'LOCAL WORKSPACE':'ENTERPRISE WORKSPACE';const values=[item.name,item.owner,item.platform];display.querySelectorAll('.monitor-main dd').forEach((value,index)=>value.textContent=values[index]);[...tabs.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));}
 tools.forEach(([name],i)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>onSelect(i);tabs.append(b);});select(0);
 const width=740,height=416;
 function place(frame){
  current=frame;const base=Math.floor(frame),t=frame-base,left=monitorCorners[base],right=monitorCorners[base+1];
  const corners=!t||!left||!right?left:left.map((p,i)=>p.map((v,j)=>v+(right[i][j]-v)*t));const shown=corners&&frame>=99&&frame<=141;
  display.hidden=!shown;if(!shown)return;
  const w=parent.clientWidth,h=parent.clientHeight;
  const rw=Math.max(w,h*16/9),rh=rw*9/16;
  const pts=corners.map(([x,y])=>[x*rw+(w-rw)/2,y*rh+(h-rh)/2]);
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=pts;
  const sx=x0-x1+x2-x3,sy=y0-y1+y2-y3;
  const dx1=x1-x2,dx2=x3-x2,dy1=y1-y2,dy2=y3-y2,det=dx1*dy2-dx2*dy1;
  if(Math.abs(det)<.001){display.hidden=true;return;}
  const g=(sx*dy2-dx2*sy)/det,hp=(dx1*sy-sx*dy1)/det;
  const a=x1-x0+g*x1,b=y1-y0+g*y1,c=x3-x0+hp*x3,d=y3-y0+hp*y3;
  display.style.transform='matrix3d('+[a/width,b/width,0,g/width,c/height,d/height,0,hp/height,0,0,1,0,x0,y0,0,1].join(',')+')';
  display.style.opacity=String(Math.min(1,(frame-98)/5,(142-frame)/5));
 }
 new ResizeObserver(()=>place(current)).observe(parent);
 return {place,select};
}
