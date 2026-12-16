// The desktop is photographed obliquely. Each strip follows both panel edges.
let cached='',texture;
export function paintPricing(ctx,corners,width,height,state){
 const signature=[state.xaaBaseline,state.xaa.step,state.delegatedComparison?.human].join('/');
 if(signature!==cached){
  texture??=document.createElement('canvas');texture.width=600;texture.height=460;
  const g=texture.getContext('2d'),step=state.xaa.step;
  const gradient=g.createLinearGradient(0,0,580,460);
  gradient.addColorStop(0,'#14233e');gradient.addColorStop(1,'#0b1020');
  g.fillStyle=gradient;g.fillRect(0,0,600,460);
  const line=(label,x,y,size,color,weight=500)=>{g.fillStyle=color;g.font=weight+' '+size+'px Arial';g.fillText(label,x,y,540);};
  line('DEAL DESK',34,55,25,'#adbefc',700);
  line('Renewal pricing',32,152,62,'#ffffff',650);
  line('Requested by Marcus Vance',34,205,33,'#c1cde1');
  g.fillStyle='#293650';g.fillRect(32,245,536,2);
  line('AGENT',34,301,22,'#abbad5',650);line('Aria',34,358,48,'#ffffff',650);
  g.fillStyle='#293650';g.fillRect(32,391,536,46);
  g.fillStyle=step>=2?'#91efc2':'#f4c775';g.beginPath();g.arc(57,414,7,0,Math.PI*2);g.fill();
  line(['Employee approval required','Grant received','Read authorized','Price released'][step],80,424,26,'#e9efff');
  cached=signature;
 }
 const [tl,tr,br,bl]=corners,lerp=(a,b,t)=>a+(b-a)*t;
 ctx.save();ctx.scale(width/945,height/540);
 ctx.beginPath();corners.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();
 const rows=72;
 for(let row=0;row<rows;row++){
  const t=row/rows,next=(row+1)/rows,x=lerp(tl[0],bl[0],t),y=lerp(tl[1],bl[1],t);
  const rx=lerp(tr[0],br[0],t),ry=lerp(tr[1],br[1],t);
  ctx.save();ctx.transform((rx-x)/600,(ry-y)/600,(bl[0]-tl[0])/460,(bl[1]-tl[1])/460,x,y);
  ctx.drawImage(texture,0,t*460,600,460/rows,0,0,600,(next-t)*460+1.5);ctx.restore();
 }
 ctx.restore();
}
