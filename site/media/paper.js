import {projectedStock} from './stock-geometry.js';

const WIDTH = 900;
const HEIGHT = 1650;
const groupNames = [
  ['agent', 'Agent identities'],
  ['oauth_grant', 'OAuth grants'],
  ['endpoint_app', 'Endpoint AI apps'],
  ['remote_mcp', 'Remote MCP connections']
];
let lastSignature = '';
let ticket;
export function printTexture(records, identity=null) {
  const signature = JSON.stringify([records.map(r => [r.id, r.name, r.kind, r.platform]),identity]);
  if (ticket && signature === lastSignature) return ticket;
  lastSignature = signature;
  ticket = document.createElement('canvas');
  ticket.width = WIDTH;
  ticket.height = HEIGHT;
  const layer = ticket.getContext('2d');
  if (!records.length && !identity) return ticket;
  layer.fillStyle = '#252921';
  const line = (str,y,size=35,weight=500) => {
    layer.font = weight + ' ' + size + 'px ui-monospace, SFMono-Regular, Consolas, monospace';
    layer.fillText(str,55,y,790);
  };
  const rule = (y) => {
    for (let x=55; x<WIDTH-55; x+=20) layer.fillRect(x,y,11,3);
  };
  line('FIELD INVENTORY',112,76,700);
  line(identity?'Absolute Trust / Registration':'Absolute Trust / Discovery',176,40);
  rule(216);
  if(identity){
    line('IDENTITY SECURITY POSTURE MANAGEMENT',265,30,700);
    line('Identity record / issued at activation',317,32);
    let y=384;
    for(const [heading,values] of [
      ['REGISTERED AGENT',[identity.name,identity.id]],
      ['ACCOUNTABLE OWNER',[identity.owner]],
      ['APPROVED READ ACCESS',identity.scopes],
      ['LIFECYCLE',['Active at issue']]
    ]){
      rule(y);line(heading,y+=56,34,700);
      for(const value of values)line(value,y+=68,47,700);
      y+=42;
    }
    rule(y);line('Approved for the renewal workflow.',y+58,32);
    return ticket;
  }
  line('ILLUSTRATIVE WORKSPACE',265,33,700);
  line('Observed owner: Marcus Vance',308,29);
  line(records.length+' evidence record'+(records.length===1?'':'s'),349,38);
  let y=390;
  for (const [tag,heading] of groupNames) {
    const rows=records.filter(r=>r.kind===tag);
    if (!rows.length) continue;
    rule(y); y+=54;
    line(heading.toUpperCase(), y,34,700); y+=54;
    for (const row of rows) {
      line(row.name,y,45,700); y+=46;
      line(row.source.toUpperCase()+' / '+row.platform,y,27); y+=52;
    }
    y+=16;
  }
  rule(y);y+=51;
  line('Review before registration.',y,32);
  return ticket;
}

// Coordinates are the projected vertices of the original Blender shape keys. Each
// triangle maps the same stock UV coordinates as the physical sheet moves and curls.
function inkTriangle(ctx,texture,src,dst) {
  const [a,b,c]=src, [p,q,r]=dst;
  const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1];
  const det=ux*vy-uy*vx;if (Math.abs(det)<0.0001) return;
  const gx=q[0]-p[0],gy=q[1]-p[1],hx=r[0]-p[0],hy=r[1]-p[1];
  const aa=(gx*vy-hx*uy)/det,cc=(hx*ux-gx*vx)/det;
  const bb=(gy*vy-hy*uy)/det,dd=(hy*ux-gy*vx)/det;
  ctx.save();ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.lineTo(...r);ctx.closePath();ctx.clip();
  ctx.transform(aa,bb,cc,dd,p[0]-aa*a[0]-cc*a[1],p[1]-bb*a[0]-dd*a[1]);
  ctx.drawImage(texture,0,0);ctx.restore();
}

/** Call after painting the original 16:9 camera frame across the whole canvas.
 * blankPlate:true indicates the native revised camera render, where real Cycles
 * paper shading is already present. The legacy fallback optionally covers its ink.
 */
export function renderPrintedInventory(ctx, frame, records=[], {blankPlate=false,identity=null}={}) {
  const strips=projectedStock[frame];
  if (!strips || strips.length<2) return;
  const width=ctx.canvas.width,height=ctx.canvas.height;
  const rows=strips.map(([v,lx,ly,mx,my,rx,ry])=>({
    y:v*HEIGHT, points:[[lx*width,ly*height],[mx*width,my*height],[rx*width,ry*height]]
  }));
  if (rows.every(row=>row.points.every(([x])=>x<0)) || rows.every(row=>row.points.every(([x])=>x>width))) return;
  ctx.save();ctx.resetTransform();
  if (!blankPlate) {
    ctx.beginPath();ctx.moveTo(...rows[0].points[0]);
    for (const row of rows.slice(1))ctx.lineTo(...row.points[0]);
    for (const row of [...rows].reverse())ctx.lineTo(...row.points[2]);
    ctx.closePath();
    const first=rows[0].points[0],last=rows.at(-1).points[2];
    const shade=ctx.createLinearGradient(first[0],first[1],last[0],last[1]);
    shade.addColorStop(0,'#dfd7bd');shade.addColorStop(.27,'#e5ddc6');
    shade.addColorStop(.86,'#dbd2b9');shade.addColorStop(1,'#bfb398');
    ctx.fillStyle=shade;ctx.fill();
  }
  if (records.length || identity) {
    const texture=printTexture(records,identity);
    ctx.globalCompositeOperation='multiply';
    for (let i=1;i<rows.length;i++) {
      const a=rows[i-1], b=rows[i];
      for (let j=0;j<2;j++) {
        const x=j*WIDTH/2,next=x+WIDTH/2;
        const st=[[x,a.y],[next,a.y],[next,b.y],[x,b.y]];
        const dt=[a.points[j],a.points[j+1],b.points[j+1],b.points[j]];
        inkTriangle(ctx,texture,[st[0],st[1],st[2]],[dt[0],dt[1],dt[2]]);
        inkTriangle(ctx,texture,[st[0],st[2],st[3]],[dt[0],dt[2],dt[3]]);
      }
    }
  }
  ctx.restore();
}
