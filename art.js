// Grave Acres — original hi-bit pixel art, top-down 3/4 view (v27).
// Every picture is drawn by code on a grid of square pixels. Shapes are lit like real objects: a round
// shape is shaded like a ball, a stalk or limb like a cylinder, a flat face by which way it points.
// The light comes from the top left. Each color becomes a 5-tone ramp (shadows lean purple, highlights
// lean warm), the tones are dithered where they meet, a cool moonlight rim catches the right edges,
// parts that overlap get a soft contact shadow, and the outline takes a dark shade of the color it
// wraps instead of plain black. Characters have 4 idle frames, an attack pose and a back view.
// art(key) returns an <svg> showing the sprite as crisp images, so the game uses pictures as before.
(function(){
const INK='#120c1e';
// ---------- colors ----------
const hex=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
const toHex=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const x=hex(a),y=hex(b);return toHex(x.map((v,i)=>v+(y[i]-v)*t))};
const RAMPS={};
// 5 tones from a base color: deep shadow, shadow, base, light, highlight
const ramp=c=>RAMPS[c]||(RAMPS[c]=[mix(c,'#170c2c',.6),mix(c,'#2a1c58',.33),c,mix(c,'#fff0c2',.27),mix(c,'#fffbea',.55)]);
const lt=(c,t=.3)=>mix(c,'#fff8e8',t), dk=(c,t=.3)=>mix(c,'#140e22',t);
const L3=(()=>{const v=[-.5,-.64,.58],n=Math.hypot(...v);return v.map(x=>x/n)})();   // the light, from the top left and in front
const AMB=.16;
const BAYER=[[.2,.7],[.95,.45]];

// ---------- the pixel grid ----------
function Grid(w,h){this.w=w;this.h=h;const n=w*h;this.c=new Array(n).fill(null);this.L=new Float32Array(n);this.part=new Int32Array(n).fill(-1);this.fx=new Uint8Array(n);this.out=null;this.cur=0}
const G=Grid.prototype;
// fx flags: 1 = fixed color (no lighting), 2 = no outline around it, 16 = dither this surface (big, smooth surfaces only)
G.put=function(x,y,c,L,fx=0,part=this.cur){x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=this.w||y>=this.h)return;const i=y*this.w+x;this.c[i]=c;this.L[i]=L;this.fx[i]=fx;this.part[i]=part};
G.next=function(){return ++this.cur};
const opt=o=>typeof o==='number'?{L:o}:(o||{});
const lit=(nx,ny,nz)=>AMB+(1-AMB)*Math.max(0,nx*L3[0]+ny*L3[1]+nz*L3[2]);
// a ball (or egg) shape
G.ball=function(cx,cy,rx,ry,c,o){o=opt(o);const p=o.part??this.next(),bias=o.bias||0;
  for(let y=Math.floor(cy-ry);y<=Math.ceil(cy+ry);y++)for(let x=Math.floor(cx-rx);x<=Math.ceil(cx+rx);x++){const a=(x+.5-cx)/rx,b=(y+.5-cy)/ry,d=a*a+b*b;if(d>1)continue;
    this.put(x,y,c,Math.min(1,lit(a,b,Math.sqrt(1-d))+bias),o.fx||0,p)}return this};
// a standing cylinder (stalks, legs, bodies) and a lying one (arms, logs)
G.cyl=function(x,y,w,h,c,o){o=opt(o);const p=o.part??this.next(),bias=o.bias||0;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=w>1?((i+.5)/w)*2-1:0;this.put(x+i,y+j,c,Math.min(1,lit(a*.95,-.15,Math.sqrt(Math.max(0,1-a*a*.9)))+bias),o.fx||0,p)}return this};
G.cylH=function(x,y,w,h,c,o){o=opt(o);const p=o.part??this.next(),bias=o.bias||0;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const b=h>1?((j+.5)/h)*2-1:0;this.put(x+i,y+j,c,Math.min(1,lit(-.1,b*.95,Math.sqrt(Math.max(0,1-b*b*.9)))+bias),o.fx||0,p)}return this};
// flat shapes: L is how brightly the face is lit (top faces in 3/4 view are bright, fronts medium, sides dark)
G.rect=function(x,y,w,h,c,o){o=opt(o);const p=o.part??this.next(),L=o.L??.62;for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.put(x+i,y+j,c,L,o.fx||0,p);return this};
G.poly=function(pts,c,o){o=opt(o);const p=o.part??this.next(),L=o.L??.62,round=o.round;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;pts.forEach(q=>{x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])});
  const cx=(x0+x1)/2,cy=(y0+y1)/2,rx=(x1-x0)/2||1,ry=(y1-y0)/2||1;
  for(let y=Math.floor(y0);y<=Math.ceil(y1);y++){const yc=y+.5,xs=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]<=yc)!==(b[1]<=yc))xs.push(a[0]+(yc-a[1])*(b[0]-a[0])/(b[1]-a[1]))}
    xs.sort((a,b)=>a-b);for(let k=0;k+1<xs.length;k+=2)for(let x=Math.ceil(xs[k]-.5);x<=Math.floor(xs[k+1]-.5);x++){
      let LL=L;if(round){const a=Math.max(-1,Math.min(1,(x+.5-cx)/rx)),b=Math.max(-1,Math.min(1,(y+.5-cy)/ry)),d=Math.min(.98,a*a+b*b);LL=Math.min(1,lit(a,b,Math.sqrt(1-d))+(o.bias||0))}
      this.put(x,y,c,LL,o.fx||0,p)}}return this};
G.line=function(x0,y0,x1,y1,c,o){o=opt(o);const p=o.part??this.next(),L=o.L??.6,wd=o.w||1;const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))||1;
  for(let i=0;i<=n;i++)for(let k=0;k<wd;k++){const t=i/n,x=Math.round(x0+(x1-x0)*t),y=Math.round(y0+(y1-y0)*t);this.put(x+(Math.abs(y1-y0)>Math.abs(x1-x0)?k:0),y+(Math.abs(y1-y0)>Math.abs(x1-x0)?0:k),c,wd>1?(k===0?Math.min(1,L+.2):k===wd-1?L-.22:L):L,o.fx||0,p)}return this};
// exact pixels in an exact color (faces, sparkles, fine details)
G.px=function(list,c,fx=1){const p=this.next();list.forEach(([x,y])=>this.put(x,y,c,.6,fx|1,p));return this};
G.eye=function(x,y,o={}){const p=this.next(),col=o.c||INK;
  if(o.size===1){this.put(x,y,col,0,1,p);return this}
  if(o.closed){this.put(x,y+1,col,0,1,p);this.put(x+1,y+1,col,0,1,p);return this}
  this.put(x,y,col,0,1,p);this.put(x+1,y,col,0,1,p);this.put(x,y+1,col,0,1,p);this.put(x+1,y+1,col,0,1,p);if(o.tall){this.put(x,y+2,col,0,1,p);this.put(x+1,y+2,col,0,1,p)}
  this.put(x,y,'#ffffff',0,1,p);return this};
// a soft shadow on the ground under a sprite (drawn first, see-through, never outlined)
G.shadow=function(cx,cy,rx,ry,a=.42){const col='#0a0614'+Math.round(a*255).toString(16).padStart(2,'0');
  for(let y=Math.floor(cy-ry);y<=Math.ceil(cy+ry);y++)for(let x=Math.floor(cx-rx);x<=Math.ceil(cx+rx);x++){const q=(x+.5-cx)/rx,r=(y+.5-cy)/ry;if(q*q+r*r<=1)this.put(x,y,col,0,1|2|8,-2)}return this};   // 8 = shadow
// ---------- finishing: light → colors, contact shadows, moonlight rim, outline ----------
G.finish=function(o={}){const w=this.w,h=this.h,n=w*h,out=new Array(n).fill(null);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,c=this.c[i];if(c===null)continue;
    if(this.fx[i]&1){out[i]=c;continue}
    let v=this.L[i]*4;if(this.fx[i]&16)v+=(BAYER[y&1][x&1]-.5)*.4;
    let band=Math.max(0,Math.min(4,Math.round(v-.25)));
    // contact shadow: the pixel just under a different part (an arm over a body, a leaf over soil) is one step darker
    const up=y>0?y*w-w+x:-1;if(up>=0&&this.c[up]!==null&&this.part[up]!==this.part[i]&&this.part[up]>=0&&!(this.fx[up]&8))band=Math.max(0,band-1);
    let col=ramp(c)[band];
    // moonlight rim: the right edge of each shape catches a cool glow
    if(o.rim!==false&&band<=2&&(x===w-1||this.c[i+1]===null||this.fx[i+1]&8))col=mix(col,'#8fb6ff',.2);
    out[i]=col}
  // outline: a dark shade of the color it wraps; on the lower and right sides (away from the light) nearly black
  const fin=out.slice();
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(this.c[i]!==null&&!(this.fx[i]&8))continue;
    let best=null,side=0;
    for(const [dx,dy,s] of [[1,0,0],[-1,0,1],[0,1,0],[0,-1,1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h)continue;const j=Y*w+X;if(this.c[j]===null||(this.fx[j]&2)||(this.fx[j]&8))continue;best=j;side=Math.max(side,s)}
    if(best===null)continue;
    const base=this.c[best];fin[i]=o.solidLine?mix(ramp(base)[0],INK,.8):side?mix(ramp(base)[0],INK,.72):mix(ramp(base)[0],INK,.35)}   // solidLine: one dark outline all round (the logo)
  this.out=fin;return this};
G.toSVG=function(){const w=this.w,o=this.out||this.c;let s='';
  for(let y=0;y<this.h;y++){let x=0;while(x<w){const c=o[y*w+x];if(c===null){x++;continue}let n=1;while(x+n<w&&o[y*w+x+n]===c)n++;s+=`<rect x="${x}" y="${y}" width="${n}" height="1" fill="${c}"/>`;x+=n}}
  return s};

// ---------- the sprite list ----------
// SP[key] = {w, h, d: draw(g, frame), f: number of frames}. Frame numbers: 0..3 idle loop; 'atk' the attack pose.
const SP={};
const def=(key,w,d,frames=1,h=w,extra)=>{SP[key]=Object.assign({n:w,h,d,f:frames},extra||{})};

// ================= Icons (16×16) =================
def('coin',16,g=>{g.ball(8,8,6.5,6.5,'#ffcf4a',{bias:.05});g.rect(7,4,2,8,'#c98a12',{fx:1});g.px([[5,5]],'#fff6c9');g.finish({rim:false})});
def('bone',16,g=>{g.cylH(4,7,8,2,'#f3ecd8');for(const [x,y] of [[3,6],[3,10],[13,6],[13,10]])g.ball(x,y,2,2,'#f3ecd8',{part:g.cur});g.finish({rim:false})});
def('star',16,g=>{g.poly([[8,1],[10,6],[15,6],[11,9],[12.5,15],[8,11.5],[3.5,15],[5,9],[1,6],[6,6]],'#7bd36b',{round:true});g.px([[7,5]],'#e6ffd6');g.finish({rim:false})});
def('drop',16,g=>{g.poly([[8,1],[13,9],[12,13],[8,15],[4,13],[3,9]],'#4aa8f0',{round:true});g.px([[6,9],[6,10],[7,8]],'#d6f0ff');g.finish({rim:false})});
def('lock',16,g=>{g.rect(5,2,6,2,'#b9bdd0',{L:.8});g.cyl(4,3,2,5,'#b9bdd0');g.cyl(10,3,2,5,'#b9bdd0');g.rect(3,7,10,8,'#ffcf4a',{L:.62});g.rect(3,7,10,1,'#ffcf4a',{L:.95});g.rect(7,9,2,3,INK,{fx:1});g.finish({rim:false})});
def('gear',16,g=>{const M='#b9bdd0';[[7,0],[7,14],[0,7],[14,7],[2,2],[12,2],[2,12],[12,12]].forEach(([x,y])=>g.rect(x,y,2,2,M,{L:.6}));g.ball(8,8,5.5,5.5,M);g.ball(8,8,2,2,'#3a3550',{fx:1});g.finish({rim:false})});
def('sparkle',16,g=>{g.poly([[8,0],[9.5,6.5],[16,8],[9.5,9.5],[8,16],[6.5,9.5],[0,8],[6.5,6.5]],'#fff3a8',{round:true});g.rect(7,7,2,2,'#ffffff',{fx:1});g.finish({rim:false})});
def('trophy',16,g=>{g.ball(8,5,4,4,'#ffcf4a');g.rect(4,1,8,3,'#ffcf4a',{L:.7});g.cyl(7,9,2,3,'#ffcf4a');g.rect(5,12,6,2,'#c98a12',{L:.5});g.cylH(1,3,3,3,'#ffcf4a');g.cylH(12,3,3,3,'#ffcf4a');g.px([[5,3]],'#fff6c9');g.finish({rim:false})});
def('gift',16,g=>{g.rect(2,6,12,9,'#e0679e',{L:.55});g.rect(1,4,14,3,'#f07aa8',{L:.85});g.rect(7,4,2,11,'#ffcf4a',{fx:1});g.px([[5,1],[6,2],[7,3],[10,1],[9,2],[8,3]],'#ffcf4a');g.finish({rim:false})});
def('flask',16,g=>{g.cyl(6,1,4,4,'#cfe3f0');g.poly([[6,5],[10,5],[14,13],[13,15],[3,15],[2,13]],'#cfe3f0',{round:true});g.poly([[4.5,10],[11.5,10],[13.5,13],[12.5,14.5],[3.5,14.5],[2.5,13]],'#8cff5a',{round:true});g.px([[7,12],[9,11]],'#e6ffd6');g.rect(5,0,6,1,'#8a5a2b',{fx:1});g.finish({rim:false})});
def('swords',16,g=>{g.line(2,2,11,11,'#d6dbe8',{w:2});g.line(14,2,5,11,'#d6dbe8',{w:2});g.rect(9,11,4,2,'#8a5a2b',{L:.55});g.rect(3,11,4,2,'#8a5a2b',{L:.55});g.rect(11,13,3,2,'#ffcf4a',{L:.7});g.rect(2,13,3,2,'#ffcf4a',{L:.7});g.finish({rim:false})});
const glass=(g,plus)=>{g.ball(6.5,6.5,5,5,'#d8ecff');g.ball(6.5,6.5,3.6,3.6,'#7bb8e8',{bias:.1});g.line(10,10,14,14,'#8a5a2b',{w:2});g.rect(4,6,5,1,'#ffffff',{fx:1});if(plus)g.rect(6,4,1,5,'#ffffff',{fx:1});g.finish({rim:false})};
def('zoomIn',16,g=>glass(g,true));def('zoomOut',16,g=>glass(g,false));
def('stall',16,g=>{g.rect(2,8,12,7,'#a8774a',{L:.55});g.rect(3,10,10,3,'#5a3a20',{fx:1});for(let i=0;i<7;i++)g.rect(1+i*2,3,2,4,i%2?'#f3ecd8':'#d24a3a',{L:.75});g.rect(1,2,14,1,'#d24a3a',{L:.95});g.px([[4,11],[6,11],[9,11],[11,11]],'#ffcf4a');g.finish({rim:false})});
// soil feeds: a little sack with a mark on it
const sack=(g,col,mark)=>{g.poly([[4,4],[12,4],[14,14],[2,14]],col,{round:true});g.cyl(5,2,6,2,col);g.rect(4,4,8,1,'#8a5a2b',{fx:1});mark(g);g.finish({rim:false})};
def('worm',16,g=>sack(g,'#b08a5a',g=>{g.px([[5,9],[6,8],[7,9],[8,10],[9,9],[10,8],[11,9]],'#ff9ab8');g.px([[11,8]],INK)}));
def('blood',16,g=>sack(g,'#e8e0d0',g=>{g.poly([[8,6],[10.5,10],[9.5,12],[6.5,12],[5.5,10]],'#d0302a',{fx:1})}));
def('bonemeal',16,g=>sack(g,'#c9b98f',g=>{g.rect(6,9,4,1,'#ffffff',{fx:1});g.px([[5,8],[5,10],[10,8],[10,10]],'#ffffff')}));
def('guano',16,g=>sack(g,'#8a7aa0',g=>{g.px([[4,8],[5,8],[5,9],[6,9],[7,9],[8,9],[9,9],[10,9],[10,8],[11,8],[6,10],[7,10],[8,10],[9,10],[7,11],[8,11],[7,8],[8,8],[6,7],[9,7]],'#1d1a2b');g.px([[7,9],[8,9]],'#ffcf4a')}));
def('mulch',16,g=>sack(g,'#4a6a8a',g=>{g.ball(8,9.5,2.5,2.5,'#fff3c4',{fx:1});g.ball(9,9,1.6,1.8,'#4a6a8a',{fx:1})}));
def('sprout2',16,g=>{g.cyl(7,6,2,9,LEAF2);g.poly([[8,9],[2,5],[5,11]],LEAF,{round:true});g.poly([[9,7],[15,3],[12,9]],LEAF,{round:true});g.finish({rim:false})});

// ================= Graveyard pieces (3/4 view: you see each thing's top as well as its front) =================
const STONE='#a9a6c2',WOOD='#9a6a3e',MOSS='#5fa84a';
const base3=(g,x,w,y=31,c=STONE)=>{g.rect(x,y+2,w,4,c,{L:.38});g.rect(x,y,w,2,c,{L:.92})};   // a slab: top face, then front face
const moss=(g,pts)=>{g.px(pts,MOSS);g.px(pts.slice(0,2).map(([x,y])=>[x,y-1]),'#8fdc6a')};
// rounded headstone
def('stone0',32,g=>{g.shadow(17,37,12,2.6,.35);base3(g,4,24);
  g.poly([[7,32],[7,12],[9,7],[13,4],[19,4],[23,7],[25,12],[25,32]],STONE,{L:.58});g.poly([[9,7],[13,4],[19,4],[23,7],[22,5],[19,2],[13,2],[10,5]],STONE,{L:.95});
  for(const [y,w] of [[13,10],[16,10],[19,8]])g.rect(16-w/2,y,w,1,dk(STONE,.35),{fx:1});g.px([[21,9],[20,10],[21,11],[20,12],[21,13]],dk(STONE,.45));
  moss(g,[[8,30],[24,30],[9,29],[23,29],[10,31],[22,31]]);g.finish()},1,40);
// stone obelisk: a tall pointed pillar on a slab, with a carved band and moss
def('stone2',32,g=>{g.shadow(17,37,11,2.6,.35);base3(g,7,18);
  g.rect(11,26,10,5,STONE,{L:.5});g.rect(10,24,12,2,STONE,{L:.95});          // a stepped plinth
  g.poly([[12.5,24],[13,9],[19,9],[19.5,24]],STONE,{L:.58});                     // the shaft, a little narrower at the top
  g.poly([[13,9],[16,3],[19,9]],STONE,{L:.95});g.px([[16,3],[16,4]],lt(STONE,.3)); // the pointed cap catches the moonlight
  g.rect(13,12,6,1,dk(STONE,.35),{fx:1});g.px([[15,15],[16,15],[15,17],[16,17],[15,19],[16,19]],dk(STONE,.3));g.px([[18,20],[18,21]],dk(STONE,.45));
  moss(g,[[8,30],[23,30],[9,31],[12,25]]);g.finish()},1,40);
// leaning wooden post with a little lantern hanging from its arm (the lantern glows)
def('wood0',32,g=>{g.shadow(17,37,10,2.4,.35);g.ball(15,34,7,2.4,'#6b4a2e',{bias:-.1});
  g.poly([[12,34],[13,7],[16,7],[16,34]],WOOD,{L:.55});g.poly([[13,7],[16,7],[16,5],[13,5]],WOOD,{L:.9});      // the post
  g.poly([[16,9],[25,8],[25,10],[16,11]],WOOD,{L:.6});g.poly([[16,9],[25,8],[25,7],[16,8]],WOOD,{L:.9});      // the arm
  g.px([[23,11],[23,12]],'#3a3550');                                                                         // the hook
  g.rect(21,13,5,1,'#4a4560',{L:.7});g.rect(21,14,5,5,'#ffcf4a',{fx:1});g.rect(22,15,3,3,'#fff3b0',{fx:1});g.rect(21,19,5,1,'#4a4560',{L:.5});   // the lantern
  g.px([[20,15],[26,16],[23,20]],'#ffcf4a88');
  g.px([[14,12],[15,20],[14,27]],dk(WOOD,.35));g.px([[13,30],[16,31]],MOSS);g.finish()},1,40);
// a notched wooden board
def('wood2',32,g=>{g.shadow(17,37,10,2.4,.35);g.ball(16,34,8,2.4,'#6b4a2e',{bias:-.1});
  g.poly([[9,35],[9,10],[12,7],[16,9],[20,6],[23,9],[23,35]],WOOD,{L:.55});g.poly([[9,10],[12,7],[16,9],[20,6],[23,9],[23,7],[20,4],[16,7],[12,5],[9,8]],WOOD,{L:.9});
  for(const y of [15,21,27])g.rect(10,y,12,1,dk(WOOD,.3),{fx:1});g.px([[13,18],[14,18],[17,24],[18,24],[19,24]],'#3a2a20');moss(g,[[10,34],[22,34]]);g.finish()},1,40);
// gargoyle on a plinth (its eyes flare in frame 1)
def('garg0',32,(g,f)=>{const G2='#8d8aa3';g.shadow(16,37,12,2.6,.35);g.rect(8,26,16,9,STONE,{L:.5});g.rect(7,24,18,2,STONE,{L:.95});
  g.poly([[2,10],[10,14],[10,21],[5,18]],G2,{round:true});g.poly([[30,10],[22,14],[22,21],[27,18]],G2,{round:true});
  g.ball(16,18,6.5,6,G2);g.ball(16,11,5.5,5,G2);g.px([[12,6],[12,5],[20,6],[20,5]],G2);
  g.rect(13,10,2,2,f?'#d8ff9a':'#8cff5a',{fx:1});g.rect(18,10,2,2,f?'#d8ff9a':'#8cff5a',{fx:1});g.px([[14,14],[15,14],[16,14],[17,14],[18,14]],INK);g.px([[15,15],[17,15]],'#ffffff');
  g.rect(10,29,12,1,dk(STONE,.35),{fx:1});g.finish()},2,40);
// stone urn with a mossy plant
def('garg1',32,g=>{g.shadow(16,37,11,2.6,.35);g.rect(9,26,14,9,STONE,{L:.5});g.rect(8,24,16,2,STONE,{L:.95});
  g.poly([[11,23],[21,23],[23,16],[20,11],[12,11],[9,16]],'#8d8aa3',{round:true});g.ball(16,10,6,2,'#8d8aa3',{bias:.15});
  g.ball(16,7,5,3.4,'#5fa84a');g.px([[13,4],[16,3],[19,4]],'#8fdc6a');g.rect(12,18,8,1,dk(STONE,.4),{fx:1});g.finish()},1,40);
// grave bed (tilled soil seen from above) and an open grave (an empty one waiting for a seed)
def('bed',48,g=>{const S=SOIL;g.rect(2,3,44,21,S,{L:.62,fx:16});g.rect(2,24,44,4,S,{L:.28});
  for(const y of [7,12,17,21]){g.rect(4,y,40,1,dk(S,.25),{fx:1});g.rect(4,y-1,40,1,lt(S,.12),{fx:1})}
  g.px([[8,9],[17,5],[31,10],[40,14],[12,19],[26,19],[36,22],[6,14]],'#9a7048');g.px([[14,4],[34,17],[22,13]],'#5a3d25');
  g.px([[2,4],[3,3],[45,4],[44,3],[2,23],[45,22],[2,11],[45,16]],'#4f8a48');g.finish({rim:false})},1,30);
def('bedOpen',48,g=>{const S=SOIL;g.rect(2,3,44,21,S,{L:.62,fx:16});g.rect(2,24,44,4,S,{L:.28});
  g.ball(24,14,13,6,'#1c120a',{fx:1});g.ball(24,12,12,4,'#2b1c10',{fx:1});g.rect(12,13,24,2,'#3b2716',{fx:1});
  g.px([[7,7],[40,8],[8,21],[39,20]],'#9a7048');g.px([[2,4],[3,3],[45,4],[44,3],[2,23],[45,22]],'#4f8a48');g.finish({rim:false})},1,30);
// weeds and grass on a plot you haven't bought yet
def('weeds',40,g=>{const W='#4a7a3a';for(const [x0,x1,y1] of [[8,6,16],[9,12,12],[10,15,18],[21,19,17],[22,25,10],[23,28,16],[16,15,19],[30,33,18]])g.line(x0,30,x1,y1,W,{w:2});
  g.px([[6,15],[12,11],[25,9],[28,15],[33,17]],'#7aaa5a');g.finish()},1,32);
// iron fence, a tile that repeats along the back: posts with spear tips, two rails
def('fence',16,g=>{const I='#5b5680';g.rect(0,9,16,2,I,{L:.75});g.rect(0,17,16,2,I,{L:.55});
  for(const x of [3,11]){g.cyl(x,5,2,17,'#4b4862');g.poly([[x-.5,5],[x+1,1],[x+2.5,5]],'#6f6c88')}g.rect(0,22,16,2,'#3a3550',{L:.4});g.finish({rim:false})},1,24);
// the dead oak, seen from slightly above (a crow blinks in the branches)
def('tree',64,(g,f)=>{const T='#5a4a6a';g.shadow(32,60,18,4,.4);
  g.poly([[26,61],[38,61],[36,44],[37,30],[27,30],[28,44]],T,{round:true});g.ball(32,60,8,2.4,T,{bias:-.1});
  const br=(x0,y0,x1,y1,w)=>g.line(x0,y0,x1,y1,T,{w,L:.55});
  br(31,32,17,18,4);br(17,18,8,14,3);br(17,18,14,6,3);br(34,33,48,19,4);br(48,19,58,14,3);br(48,19,52,7,3);
  br(32,31,32,9,4);br(32,15,25,4,3);br(33,15,41,3,3);br(17,18,6,22,2);br(48,20,56,27,2);
  g.px([[30,47],[31,48],[32,53],[33,40]],'#3a2e48');g.rect(43,8,5,3,'#1d1a2b',{fx:1});g.px([[44,7],[43,7]],'#1d1a2b');g.px([[f===5?47:46,9]],'#ffcf4a');g.finish();
  // swaying in the wind, one pixel at a time: the finished picture is slid sideways row by row, the treetop most and the
  // roots not at all, so every pixel stays square (8 frames: rest, bend 1-2-3 pixels, hold, ease back)
  const lean=[0,1,2,3,3,2,1,0][f]||0;if(lean){const w=g.w,o=g.out,n=o.slice();for(let y=0;y<56;y++){const d=Math.round(lean*(56-y)/50);if(!d)continue;
    for(let x=w-1;x>=0;x--)n[y*w+x]=x-d>=0?o[y*w+x-d]:null}g.out=n}},8);
// mausoleum: a stone tomb with a peaked roof, columns and a dark doorway (a faint glow inside)
def('mausoleum',64,(g,f)=>{const S='#9a97b0';g.shadow(32,60,26,4,.4);
  g.rect(6,54,52,6,S,{L:.38});g.rect(6,51,52,3,S,{L:.92});                          // steps
  g.rect(10,24,44,27,S,{L:.55});                                                     // front wall
  g.poly([[6,24],[32,8],[58,24]],S,{L:.6});g.poly([[6,24],[32,8],[58,24],[58,21],[32,5],[6,21]],lt(S,.1),{L:.95});   // roof: front gable and the sloped top
  for(const x of [12,46])g.cyl(x,25,6,26,'#bdbad0');
  g.poly([[25,51],[25,35],[32,30],[39,35],[39,51]],'#141020',{fx:1});g.rect(31,40,2,2,f?'#b6ff7a':'#8cff5a',{fx:1});
  g.rect(22,15,20,3,dk(S,.25),{fx:1});g.px([[29,16],[31,16],[33,16],[35,16]],'#d6d3e6');
  g.px([[9,53],[10,52],[54,53],[53,52],[19,50],[44,50]],MOSS);g.px([[20,28],[21,29],[43,33],[44,34]],dk(S,.4));g.finish()},2);
// a burning torch (4 flame frames)
def('torch',32,(g,f)=>{g.shadow(16,31,5,1.6,.3);g.cyl(14,16,5,15,'#8a5a2b');g.rect(12,13,9,4,'#5b5680',{L:.6});
  const k=f%4,fl=[[[16,1],[22,8],[21,13],[11,13],[10,8]],[[15,2],[21,7],[22,13],[10,13],[11,9]],[[17,1],[23,9],[21,13],[11,13],[10,9]],[[16,2],[21,8],[22,13],[10,13],[11,8]]][k];
  g.poly(fl,'#f07a1a',{fx:1});g.poly([[16,5],[19,10],[19,13],[13,13],[13,10]],'#ffc23a',{fx:1});g.rect(15,9,2,4,'#fff6b0',{fx:1});g.finish()},4);
// a town cottage in 3/4 view, and the same cottage after an overrun
def('house',48,g=>{g.shadow(24,45,20,3,.35);g.rect(7,22,34,22,'#c9a77a',{L:.55});g.poly([[3,23],[24,6],[45,23]],'#9a3a3a',{L:.75});g.poly([[3,23],[24,6],[24,3],[3,20]],lt('#9a3a3a',.1),{L:.95});
  g.cyl(33,6,5,10,'#7a6a5a');g.rect(20,31,8,13,'#5a3a20',{L:.4});g.rect(10,27,7,6,'#ffe07a',{fx:1});g.rect(31,27,7,6,'#ffe07a',{fx:1});g.px([[13,27],[13,28],[13,29],[13,30],[13,31],[13,32],[10,30],[11,30],[12,30],[14,30],[15,30],[16,30]],'#5a3a20');g.finish()});
def('ruin',48,g=>{g.shadow(24,45,20,3,.35);g.poly([[7,44],[7,24],[12,20],[16,26],[22,17],[28,27],[34,20],[41,28],[41,44]],'#8a7a6a',{L:.55});g.rect(20,32,8,12,'#1d1a2b',{fx:1});
  g.px([[11,31],[13,36],[33,31],[35,38],[16,41]],'#5a4a3a');g.px([[18,14],[19,11],[30,13],[31,9],[32,6]],'#6a6a7a');g.finish()});
// ---------- one building for each town (v34): shown in the town list and along the skyline when you raid it ----------
const shingles=(g,x0,x1,y0,y1,c)=>{for(let y=y0;y<=y1;y+=3)g.rect(x0,y,x1-x0,1,dk(c,.3),{fx:1})};
// Pickleton: a little green farm cottage with a brown shingle roof and a pickle barrel by the door
def('tPickle',48,g=>{const W='#9fd27a',R='#8a5a3a';g.shadow(24,45,20,3,.35);
  g.rect(7,24,28,20,W,{L:.55});
  g.poly([[5,25],[23,9],[41,25]],R,{L:.7});g.poly([[5,25],[23,9],[23,7],[5,23]],R,{L:.92});
  for(const y of [15,19,23])g.rect(Math.round(23-(y-9)*18/16)+1,y,Math.round((y-9)*36/16)-2,1,dk(R,.3),{fx:1});
  g.cyl(29,8,4,8,'#7a6a5a');g.rect(19,32,7,12,'#6b4a2e',{L:.4});g.px([[24,38]],'#ffcf4a');
  g.rect(11,29,6,5,'#ffe07a',{fx:1});g.px([[14,29],[14,30],[14,31],[14,32],[14,33],[11,31],[12,31],[13,31],[15,31],[16,31]],'#6b4a2e');
  g.rect(28,29,6,5,'#ffe07a',{fx:1});g.px([[31,29],[31,30],[31,31],[31,32],[31,33],[28,31],[29,31],[30,31],[32,31],[33,31]],'#6b4a2e');
  g.cyl(38,35,9,9,'#9a6a3a');g.rect(38,37,9,1,'#5a3a20',{fx:1});g.rect(38,41,9,1,'#5a3a20',{fx:1});g.ball(42.5,35,4.5,1.6,'#3a2a20',{fx:1});   // the barrel, open at the top
  g.poly([[40,35],[41,25],[44,24],[45,35]],'#5fa84a',{round:true});g.px([[42,27],[43,30],[41,32],[44,33]],'#8fdc6a');g.finish()});           // a big pickle poking out
// Hayford: a red barn with a hay loft, a white-trimmed door and a round hay bale
def('tHay',48,g=>{const R='#b8402f',H='#e8c65a';g.shadow(24,45,21,3,.35);
  g.rect(8,24,32,20,R,{L:.55});
  g.poly([[5,26],[9,14],[24,6],[39,14],[43,26]],dk(R,.1),{L:.72});g.poly([[9,14],[24,6],[39,14],[38,12],[24,4],[10,12]],R,{L:.95});
  g.rect(20,13,8,7,'#3a2018',{fx:1});g.px([[21,19],[22,18],[24,19],[25,18],[27,19],[23,20]],H);g.rect(19,12,10,1,'#f3ecd8',{fx:1});
  g.rect(17,29,14,15,'#7a2a20',{L:.45});g.line(17,29,30,43,'#f3ecd8');g.line(30,29,17,43,'#f3ecd8');
  g.rect(16,28,16,1,'#f3ecd8',{fx:1});g.rect(16,28,1,16,'#f3ecd8',{fx:1});g.rect(31,28,1,16,'#f3ecd8',{fx:1});
  g.ball(8,40,6,4.5,H,{bias:.05});g.px([[5,38],[8,37],[11,39],[6,41],[10,42]],dk(H,.3));g.ball(42,42,4,2.5,H);g.finish()});
// Mudbury: a round mud hut under a tall straw roof, with a muddy puddle out front
def('tMud',48,g=>{const M='#8a6040',T='#c9a24a';g.shadow(24,45,19,3,.35);
  g.cyl(10,27,28,17,M);g.px([[13,32],[16,38],[33,31],[35,39],[28,41],[12,41]],dk(M,.25));g.px([[15,30],[31,36]],lt(M,.2));
  g.poly([[5,29],[24,4],[43,29]],T,{round:true});
  for(let x=7;x<42;x+=3)g.px([[x,29],[x+1,30]],dk(T,.35));g.px([[24,4],[24,5]],dk(T,.4));
  g.rect(20,34,8,10,'#3a2818',{fx:1});g.ball(24,34,4,2.5,'#3a2818',{fx:1});g.rect(13,33,4,3,'#ffe07a',{fx:1});
  g.ball(38,45,7,1.8,'#4a4a5e',{fx:1});g.px([[35,45],[36,45],[40,44]],'#8a8aa8');g.finish()});
// Cobble Creek: a cobblestone cottage with a slate roof and a waterwheel turning in the creek
def('tCobble',48,g=>{const C='#a29eb4',SL='#4f5d8a';g.shadow(22,45,20,3,.35);
  g.rect(5,24,28,20,C,{L:.55});
  for(let y=26;y<44;y+=4)for(let x=5+((y/4)%2)*3;x<33;x+=6){g.rect(x,y,1,3,dk(C,.35),{fx:1});g.rect(x,y+3,6,1,dk(C,.3),{fx:1})}
  g.poly([[2,25],[19,10],[36,25]],SL,{L:.7});g.poly([[2,25],[19,10],[19,8],[2,23]],SL,{L:.92});shingles(g,10,28,15,24,SL);
  g.cyl(8,10,4,9,C);g.rect(15,33,7,11,'#5a3a20',{L:.4});g.rect(25,29,5,5,'#ffe07a',{fx:1});
  g.ball(39,33,8,8,'#8a5a2b');g.ball(39,33,5.5,5.5,'#3a2a20',{fx:1});g.line(39,26,39,40,'#a8774a');g.line(32,33,46,33,'#a8774a');g.ball(39,33,1.5,1.5,'#c08a52',{fx:1});   // the waterwheel
  g.rect(30,41,18,4,'#4aa8f0',{fx:1});g.px([[32,41],[36,42],[41,41],[45,42],[34,44],[43,44]],'#d6f0ff');g.finish()});
// Fort Turnip: a log palisade with a gate and a watchtower flying a turnip flag
def('tFort',48,g=>{const L='#8a5a2b';g.shadow(24,45,22,3,.35);
  g.rect(16,13,16,11,'#a8774a',{L:.55});g.poly([[14,14],[24,8],[34,14]],'#6b4a2e',{L:.8});g.rect(21,16,6,4,'#1d1a2b',{fx:1});   // the watchtower
  g.line(24,8,24,1,'#5a4a3a');g.poly([[25,1],[33,3],[25,5]],'#9a5ac8',{L:.85});g.px([[27,3],[28,3]],'#f3ecd8');g.px([[25,1],[26,1]],'#5fa84a');   // the turnip flag
  for(let x=2;x<46;x+=4){const top=22+((x/4)%2);g.cyl(x,top,4,44-top,L);g.poly([[x,top],[x+2,top-3],[x+4,top]],lt(L,.1),{L:.9})}   // the logs, each with a pointed top
  g.rect(2,30,44,2,'#5a3a20',{L:.5});g.rect(18,31,12,13,'#3a2414',{fx:1});g.rect(18,30,12,2,'#6b4a2e',{L:.7});g.px([[23,36],[24,36],[23,40],[24,40]],'#8a8aa0');g.finish()});
// Castle Kale: a stone keep with three crenellated towers, an arched gate and green kale banners
def('tCastle',48,g=>{const S='#a9a6c2';g.shadow(24,45,22,3,.35);
  const tower=(x,y,w)=>{g.rect(x,y,w,44-y,S,{L:.55});for(let i=0;i<w;i+=4)g.rect(x+i,y-3,2,3,S,{L:.92});g.rect(x,y,w,1,S,{L:.92})};
  tower(17,9,14);tower(3,16,11);tower(34,16,11);g.rect(14,24,20,20,S,{L:.5});
  g.rect(20,33,8,11,'#1d1a2b',{fx:1});g.ball(24,33,4,3,'#1d1a2b',{fx:1});g.rect(20,32,8,1,dk(S,.35),{fx:1});
  g.rect(23,13,2,5,'#1d1a2b',{fx:1});g.rect(7,21,2,4,'#1d1a2b',{fx:1});g.rect(39,21,2,4,'#1d1a2b',{fx:1});
  for(const x of [6,38]){g.rect(x,27,4,8,'#3f9a45',{fx:1});g.px([[x,35],[x+3,35]],'#3f9a45');g.px([[x+1,29],[x+2,30],[x+1,31]],'#8fdc6a')}   // kale banners
  g.px([[10,30],[13,38],[29,27],[36,40],[18,40]],dk(S,.3));g.finish()});
// The Capital: a grand white hall with columns, a pediment and a golden dome
def('tCapital',48,g=>{const W='#efe8d6',GD='#ffcf4a';g.shadow(24,45,22,3,.35);
  g.rect(18,12,12,6,W,{L:.6});g.ball(24,11,7,6,GD,{bias:.05});g.line(24,5,24,1,'#8a8aa0');g.rect(25,1,4,2,'#d24a3a',{fx:1});   // the dome and its flag
  g.rect(5,24,38,3,W,{L:.9});g.poly([[4,24],[24,15],[44,24]],W,{L:.75});g.px([[23,20],[24,20],[25,20]],GD);
  for(let i=0;i<6;i++)g.cyl(7+i*6.4,27,3,12,W);
  g.rect(4,39,40,2,W,{L:.9});g.rect(3,41,42,2,W,{L:.7});g.rect(2,43,44,2,W,{L:.5});                 // the steps
  g.rect(22,30,4,9,'#3a3550',{fx:1});g.finish()});
// the loot chest (frame 1: the lock glints)
def('chest',32,(g,f)=>{g.shadow(16,29,13,2.4,.35);g.rect(4,14,24,13,'#a8774a',{L:.5});g.poly([[4,14],[6,7],[26,7],[28,14]],'#c08a52',{L:.85});
  g.rect(4,13,24,2,'#ffcf4a',{L:.7});g.rect(8,7,2,20,'#c98a12',{L:.6});g.rect(22,7,2,20,'#c98a12',{L:.6});g.rect(14,12,4,5,'#ffcf4a',{L:.8});g.rect(15,14,2,2,INK,{fx:1});
  if(f)g.px([[13,11],[19,11],[16,9]],'#ffffff');g.finish()},2);
// the full moon
def('moon',32,g=>{g.ball(16,16,13,13,'#fff6c9',{bias:.15});g.ball(11,12,3,3,'#e8dca4',{fx:1});g.ball(19,20,4,3,'#e8dca4',{fx:1});g.ball(21,10,2,2,'#e8dca4',{fx:1});g.finish({rim:false})});
// the dirt road across the battlefield (repeats sideways): packed dirt with wheel ruts and pebbles, grass at its edges
def('tilePath',32,g=>{g.rect(0,6,32,20,SOIL,{L:.6,fx:16});g.rect(0,11,32,1,dk(SOIL,.2),{fx:1});g.rect(0,20,32,1,dk(SOIL,.2),{fx:1});
  g.px([[4,8],[13,15],[22,9],[28,23],[9,24],[19,18]],'#9a7048');g.px([[7,14],[25,16]],'#5a3d25');
  for(const x of [1,6,12,18,23,29]){g.px([[x,6],[x+1,5]],'#46634d');g.px([[x+2,26],[x+3,27]],'#46634d')}g.finish({rim:false})});
// ground texture for the graveyard (repeats): dark grass with tufts and a few pebbles
// a little flame on a zombie a torch mob set on fire (v40); frame 2 flickers
def('flame',16,(g,f)=>{
  // a teardrop of fire, drawn row by row in exact colors (fire glows, so no shading): orange outside, yellow, a pale core
  const W=[0,0,.6,1,1.5,2,2.5,3,3.5,4,4.4,4.6,4.6,4.2,3.6,2.6];
  for(let y=2;y<16;y++){const lean=y<8?(f?1:-1)*(8-y)/6:0,cx=8+lean;
    for(let x=0;x<16;x++){const d=Math.abs(x+.5-cx),w=W[y];if(d>w)continue;
      const c=d<w-3.2&&y>8?'#fff4c2':d<w-1.6&&y>5?'#ffc23a':'#f0602a';g.put(x,y,c,.6,1|2,0)}}
  g.px([[f?3:12,f?3:2],[f?11:4,1]],'#ffc23a');g.out=g.c.slice()},2);
// ---------- v37: wrecked graves and town walls ----------
// a grave bed a torch mob tore up: churned clods, a scorch mark, chips of broken headstone
def('bedRuin',48,g=>{const S=SOIL;g.rect(2,3,44,21,S,{L:.5,fx:16});g.rect(2,24,44,4,S,{L:.24});
  g.ball(30,14,9,5,'#2a2030',{fx:1});g.ball(31,14,6,3,'#1d1724',{fx:1});                                     // scorch from a torch
  for(const [x,y,r] of [[8,8,3],[14,18,2.5],[22,6,2],[40,20,3],[38,6,2],[6,20,2]])g.ball(x,y,r,r*.8,'#9a7048',{bias:.05});   // dug-up clods
  g.px([[12,11],[13,11],[25,20],[26,21],[42,12],[18,22],[34,24]],'#a9a6c2');g.px([[12,12],[26,22],[42,13]],'#6f6c88');   // stone chips
  g.px([[2,4],[45,4],[2,23],[45,22]],'#4f8a48');g.finish({rim:false})},1,30);
// a headstone snapped in two: the stump still standing, the top lying in the dirt
def('hsBroken',32,g=>{g.shadow(17,37,12,2.6,.35);base3(g,4,24);
  g.poly([[7,32],[7,20],[10,18],[13,21],[16,17],[19,20],[22,18],[25,21],[25,32]],STONE,{L:.58});g.rect(7,19,18,1,dk(STONE,.2),{fx:1});
  g.px([[11,24],[12,25],[20,27],[21,26]],dk(STONE,.35));
  g.poly([[2,36],[4,31],[9,29],[14,30],[16,34],[14,37],[4,37]],STONE,{L:.85});g.px([[6,33],[9,32],[12,33]],dk(STONE,.35));   // the top piece, lying down
  g.px([[26,35],[28,36],[24,37]],STONE);moss(g,[[8,31],[24,31]]);g.finish()},1,40);
def('hammer',16,g=>{g.line(4,13,10,7,'#a8774a',{w:2});g.rect(8,2,7,4,'#b9bdd0',{L:.75});g.rect(8,2,7,1,'#e8ebf5',{fx:1});g.finish({rim:false})});
// the town wall across the townsfolk's side of the road (32×12, repeats sideways, shown at 2×): whole, cracked, and rubble
const wallBase=(g)=>{const W='#9a96a8';g.rect(0,0,32,2,W,{L:.95});g.rect(0,2,32,10,W,{L:.55});
  for(let y=2;y<12;y+=3){g.rect(0,y+2,32,1,dk(W,.35),{fx:1});for(let x=((y/3)%2)*4;x<32;x+=8)g.rect(x,y,1,3,dk(W,.35),{fx:1})}
  g.rect(0,11,32,1,dk(W,.5),{fx:1});g.px([[5,1],[20,1],[29,1]],lt(W,.3));g.px([[11,6],[26,9]],'#5fa84a')};
def('tileWall',32,g=>{wallBase(g);g.finish({rim:false})},1,12);
def('tileWallCrack',32,g=>{wallBase(g);g.px([[8,2],[9,3],[9,4],[10,5],[9,6],[10,7],[22,4],[23,5],[22,6],[23,7],[24,8],[23,9]],'#2a2638');g.px([[15,0],[16,0],[16,1],[3,0]],'#4a4560');g.finish({rim:false})},1,12);   // chips knocked off the top
def('tileWallBroke',32,g=>{const W='#9a96a8';
  const top=x=>7+Math.round(2*Math.sin(x*.9)+1.2*Math.sin(x*2.3));
  for(let x=0;x<32;x++){const t=top(x);if(x%11===5||x%11===6)continue;for(let y=t;y<12;y++)g.put(x,y,y===t?lt(W,.1):W,y===t?.9:.5,0,1)}
  for(const [x,y] of [[3,5],[12,4],[19,6],[27,5],[8,3]])g.rect(x,y,2,2,W,{L:.8});
  g.px([[4,10],[14,9],[24,10]],dk(W,.4));g.finish({rim:false})},1,12);
// the night sky over a fight (v36): bands of color that get lighter toward the horizon (with a checkerboard of pixels
// between bands, the pixel-art way to blend), a few stars, and a line of distant hills. 64×24, repeats sideways, shown at 2×.
def('tileSky',64,g=>{const B=['#120e22','#15112a','#1e1838','#272046','#312855','#3b3163'];   // v39: taller (64×40), more sky over the fight
  const band=y=>y<6?0:y<12?1:y<18?2:y<23?3:y<27?4:5;
  for(let y=0;y<40;y++)for(let x=0;x<64;x++){let b=band(y);if((y===5||y===11||y===17||y===22||y===26)&&(x+y)%2)b=Math.min(5,b+1);g.put(x,y,B[b],.6,1|2,0)}
  g.px([[5,2],[19,5],[33,1],[46,4],[58,8],[27,9],[11,13],[52,15],[38,18],[3,21],[23,17],[61,24],[44,27],[14,26]],'#ffffff');
  g.px([[40,7],[14,6],[61,3],[24,2],[36,12],[8,9],[55,19],[30,22],[18,29],[49,11]],'#9d93c8');
  const hill=x=>Math.round(33.5-1.6*Math.sin(x/64*Math.PI*4)-1.2*Math.sin(x/64*Math.PI*10+1));
  for(let x=0;x<64;x++){const h=hill(x);for(let y=h;y<40;y++)g.put(x,y,y===h?'#33405a':'#232c3c',.6,1|2,0)}
  for(const tx of [9,10,30,47,48,49])g.px([[tx,hill(tx)-1]],'#1b2230');   // a few far-off trees
  g.out=g.c.slice()},1,40);
// v42: the ground every building in a fight's skyline stands on: a low grassy bank with a stone footing along its front,
// so no building floats above the horizon. Drawn in the grass tile's own colors; 56×8, always shown at exactly 1×.
def('footing',56,g=>{const G0='#2b3a33',G1='#34463c',G2='#46634d',G3='#56785a',ST='#5a5772',ST2='#6f6b8a',DK='#211c2c';
  for(let x=0;x<56;x++){const e=Math.min(x,55-x),top=e<4?3-Math.floor(e*.75):0;   // rounded ends
    for(let y=top;y<8;y++){let c=y<3?(y===top?G3:G2):y===7?G0:G1;g.put(x,y,c,.6,1|2,0)}}
  // the stone footing: a row of set stones along the front, with dark joints
  for(let x=5;x<51;x++){const j=(x-5)%6===5;g.put(x,3,j?DK:ST2,.6,1|2,0);g.put(x,4,j?DK:ST,.6,1|2,0);g.put(x,5,(x+3)%6===5?DK:ST,.6,1|2,0)}
  for(let x=5;x<51;x++)g.put(x,6,DK,.6,1|2,0);
  g.px([[2,6],[9,7],[17,7],[30,7],[42,7],[53,6],[24,7]],G2,3);g.px([[3,5],[52,5],[10,7],[43,7]],G3,3);   // grass tufts over the edge
  g.out=g.c.slice()},1,8);
def('tileGrass',32,g=>{g.rect(0,0,32,32,'#34463c',{fx:1});
  for(const [x,y] of [[3,5],[17,3],[27,9],[9,18],[22,21],[5,27],[29,28],[14,12]]){g.px([[x,y],[x+1,y-1],[x+2,y]],'#46634d');g.px([[x+1,y]],'#56785a')}
  g.px([[11,7],[25,15],[7,23],[19,29]],'#2b3a33');g.px([[20,10],[4,14]],'#5a5772');g.finish({rim:false})});

// ================= Crops (40×40, seen from slightly above). Ripe crops sway between two frames. =================
const SOIL='#7a5434',LEAF='#5fbf4a',LEAF2='#3f9a3a',PINK='#ff9ab8';
const mound=(g,cx=20,cy=33,rx=12,ry=3.6)=>{g.shadow(cx,cy+1.5,rx+2,ry);g.ball(cx,cy,rx,ry,SOIL,{bias:-.12});g.px([[cx-rx+3,cy],[cx+rx-4,cy-1],[cx+2,cy+1]],'#9a7048')};
const smile=(g,x,y,c=INK)=>g.px([[x,y],[x+1,y+1],[x+2,y+1],[x+3,y]],c);
const leafAt=(g,x0,y0,x1,y1,c=LEAF,w=3)=>{const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1,nx=-dy/l*w/2,ny=dx/l*w/2;g.poly([[x0,y0],[(x0+x1)/2+nx,(y0+y1)/2+ny],[x1,y1],[(x0+x1)/2-nx,(y0+y1)/2-ny]],c,{round:true})};
const heartLeaf=(g,x,y,c=LEAF,s=1)=>{g.ball(x-1.6*s,y,2.2*s,2*s,c,{part:g.next()});g.ball(x+1.6*s,y,2.2*s,2*s,c,{part:g.cur});g.poly([[x-3.6*s,y+.6*s],[x+3.6*s,y+.6*s],[x,y+4*s]],c,{round:true,part:g.cur})};

// Ghost Carrot
def('radish',40,(g,f)=>{const W='#f4ecdf',s=f===1?1:0;g.shadow(20,36,8,2.4);
  g.poly([[11,14],[29,14],[26,24],[22,32],[20,37],[18,32],[14,24]],W,{round:true});g.ball(20,14,9,4,W,{bias:.12});
  g.line(17,12,12+s,2,LEAF,{w:2});g.line(20,12,20,1,LEAF,{w:2});g.line(23,12,28+s,3,LEAF,{w:2});g.px([[11+s,3],[13,1],[19,0],[21,0],[29+s,2],[27,4]],'#8fe86a');
  g.px([[14,27],[15,28],[24,26],[23,27]],dk(W,.22));g.eye(15,18);g.eye(23,18);smile(g,18,22);g.px([[13,21],[27,21]],PINK);g.finish()},2);
def('radish_g',40,g=>{mound(g);g.ball(20,30,5,2.6,'#f4ecdf',{bias:.1});
  for(const [x,y,c] of [[11,10,LEAF2],[15,6,LEAF],[20,4,LEAF],[25,6,LEAF],[29,11,LEAF2],[8,17,LEAF2],[32,18,LEAF2]])g.line(20,29,x,y,c,{w:2});
  g.px([[18,29],[21,29]],INK);g.finish()});
// Moon Corn: a purple cob between green husks
def('corn',40,(g,f)=>{const P='#a87af0',s=f===1?1:0;g.shadow(20,37,9,2.4);
  leafAt(g,16,36,6-s,10,LEAF2,6);leafAt(g,24,36,34+s,10,LEAF,6);
  g.ball(20,20,7.5,14,P);
  for(let y=8;y<32;y+=3)for(let x=15+((y/3)&1);x<26;x+=3)g.px([[x,y]],dk(P,.35));
  g.px([[19,4],[20,3],[21,4],[18,5],[22,5],[20,2]],'#ffe07a');
  g.eye(16,17);g.eye(22,17);smile(g,18,22);g.px([[14,20],[25,20]],PINK);g.finish()},2);
def('corn_g',40,g=>{mound(g,20,34,10,3);g.cyl(18,6,5,29,LEAF);leafAt(g,19,24,6,15,LEAF2,5);leafAt(g,22,18,35,10,LEAF2,5);leafAt(g,19,31,9,29,LEAF,4);
  g.ball(26,22,3,5,'#a8e08a');g.px([[26,17],[27,16],[25,16]],'#d6b4ff');g.px([[20,1],[19,2],[21,2],[18,3],[22,3],[20,3],[20,4],[17,4],[23,4]],'#e8d27a');g.finish()});
// Moonflower: from above you look into the open white trumpet
def('moonfl',40,(g,f)=>{const W='#eef1ff',o=f===1?1:0;g.shadow(20,35,13,3);
  heartLeaf(g,9,28,LEAF,1.4);heartLeaf(g,31,27,LEAF2,1.4);heartLeaf(g,24,33,LEAF,1.1);
  g.ball(20,18,13+o,11+o,W,{bias:.05});
  for(const [x,y] of [[20,7],[9,14],[31,14],[12,26],[28,26]])g.line(20,18,x,y,dk(W,.12),{fx:1});
  g.ball(20,18,5,4.5,'#fff3b0',{bias:.1});g.px([[18,17],[22,17]],INK);g.px([[19,20],[20,20],[21,20]],INK);
  g.px(o?[[4,6],[35,9],[33,3]]:[[5,9],[34,5],[3,3]],'#fff6c9',3);g.finish()},2);
def('moonfl_g',40,g=>{mound(g,20,34,9,3);g.line(21,4,21,33,'#8a6a4a',{w:2});
  g.line(19,32,16,24,LEAF2,{w:2});g.line(16,24,23,17,LEAF2,{w:2});g.line(23,17,18,10,LEAF2,{w:2});
  heartLeaf(g,12,25,LEAF,1.2);heartLeaf(g,27,18,LEAF,1.2);heartLeaf(g,13,12,LEAF2,1);
  g.poly([[17,9],[19,1],[22,8]],'#eef1ff',{round:true});g.px([[19,4],[20,6],[21,3]],'#c9d2f0');g.finish()});
// Grin Gourd
def('pump',40,(g,f)=>{const O='#f08a2e',sw=f===1?1:0;g.shadow(20,35,14,3.2);
  g.ball(12,24,8,9,O,{bias:-.05});g.ball(28,24,8,9,O,{bias:-.05});g.ball(20,23,10,10.5,O);
  g.cyl(18,8,4,6,'#6a8a3a');g.poly([[22,10],[30+sw,7],[27,12]],LEAF,{round:true});
  g.poly([[13,19],[17,19],[15,23]],'#3a1a0a',{fx:1});g.poly([[23,19],[27,19],[25,23]],'#3a1a0a',{fx:1});g.px([[14,20],[24,20]],'#ffd84a');
  g.poly([[11,26],[29,26],[27,30],[13,30]],'#3a1a0a',{fx:1});g.px([[14,26],[18,26],[22,26],[26,26],[16,29],[20,29],[24,29]],'#ffd84a');g.finish()},2);
def('pump_g',40,g=>{g.shadow(20,34,15,3);g.ball(20,31,16,4,SOIL,{bias:-.1});
  g.line(4,30,36,28,LEAF2,{w:2});g.ball(10,22,6,5,LEAF);g.ball(30,20,6,5,LEAF);g.ball(20,16,5,4.5,LEAF2);g.cyl(19,18,2,10,LEAF2);
  g.ball(22,28,5,4,'#9bd36b');g.px([[33,13],[34,12],[35,13],[34,14]],'#ffcf4a');g.finish()});
// Ghost Pepper: a fiery wrinkled pod, steaming
def('pepper',40,(g,f)=>{const R='#e0402e',s=f===1?1:0;g.shadow(20,37,8,2.4);
  g.poly([[11,13],[29,13],[27,24],[23,31],[19,37],[16,33],[17,26],[12,20]],R,{round:true});
  g.ball(20,12,8,3.4,'#5fbf4a');g.poly([[12,12],[16,9],[20,11],[24,9],[28,12],[20,15]],LEAF,{round:true});g.line(20,10,23,3,LEAF2,{w:2});
  g.px([[15,18],[15,21],[25,17],[24,22]],dk(R,.4));
  g.px([[15,17],[16,18],[24,18],[25,17]],INK);g.eye(16,19,{size:1});g.eye(23,19,{size:1});g.px([[18,24],[19,23],[20,23],[21,24]],INK);
  g.px(s?[[31,10],[32,8],[31,6],[34,14],[35,12]]:[[32,11],[31,9],[32,7],[35,15],[34,13]],'#ffb56a',3);g.finish()},2);
def('pepper_g',40,g=>{mound(g);g.cyl(19,14,2,18,LEAF2);
  for(const [x,y,r] of [[13,20,6],[27,18,6],[20,11,5],[14,28,4.5],[27,27,4.5]])g.ball(x,y,r,r*.85,LEAF);
  g.px([[11,16],[12,15],[13,16],[12,17],[29,13],[30,12],[31,13],[30,14]],'#ffffff');g.px([[12,16],[30,13]],'#ffe07a');
  g.cyl(23,22,2,5,'#8fdc6a');g.cyl(16,24,2,4,'#8fdc6a');g.finish()});
// Gloom Plum: a sleepy purple fruit under a leafy cap
def('egg',40,(g,f)=>{const P='#7a3ac8',z=f===1;g.shadow(20,36,11,2.8);
  g.ball(20,22,12,12,P);g.poly([[12,11],[16,8],[20,10],[24,8],[28,11],[20,14]],LEAF,{round:true});g.cyl(19,4,2,6,LEAF2);
  g.ball(14,17,3,2,lt(P,.35),{fx:1});
  g.eye(14,22,{closed:true});g.eye(23,22,{closed:true});g.px([[18,27],[19,28],[20,28],[21,27]],INK);g.px([[12,25],[28,25]],PINK);
  g.px(z?[[30,6],[31,6],[32,6],[31,7],[30,8],[31,8],[32,8],[34,2],[35,2],[35,3],[34,4],[35,4]]:[[30,8],[31,8],[32,8],[31,9],[30,10],[31,10],[32,10]],'#c9d2f0',3);g.finish()},2);
def('egg_g',40,g=>{mound(g);g.cyl(19,14,2,18,LEAF2);g.ball(12,19,7,5,LEAF);g.ball(28,17,7,5,LEAF);g.ball(20,11,6,4.5,LEAF2);
  g.poly([[20,22],[23,25],[20,29],[17,25]],'#a87af0',{round:true});g.px([[19,25],[20,24],[21,25],[20,26]],'#ffe07a');g.finish()});
// Venus Snaptrap: two hungry jaws, seen from above (frame 1: they gape wider)
def('trap',40,(g,f)=>{const G1='#6fd357',w=f===1?1:0;g.shadow(20,36,13,3);
  leafAt(g,20,36,6,30,LEAF2,5);leafAt(g,20,36,34,30,LEAF2,5);g.cyl(18,26,4,10,LEAF2);
  g.ball(20,25+w,14,6,'#5fbf4a');g.ball(20,19,14,5+w,'#ff7aa8',{fx:0});g.ball(20,13-w,14,7,G1);
  for(let x=7;x<34;x+=3){g.px([[x,19-w],[x+1,20-w]],'#f4ffe0');g.px([[x+1,21+w],[x+2,22+w]],'#f4ffe0')}
  g.eye(14,10-w);g.eye(24,10-w);g.px([[12,8-w],[13,9-w],[27,8-w],[26,9-w]],INK);g.finish()},2);
def('trap_g',40,g=>{mound(g,20,33,14,4);g.cyl(19,22,2,10,LEAF2);
  const mini=(x,y)=>{g.ball(x,y+2,5,2.4,'#5fbf4a');g.ball(x,y,5,2.4,'#6fd357');g.px([[x-3,y+1],[x,y+1],[x+3,y+1]],'#ff7aa8');g.px([[x-4,y],[x-1,y],[x+2,y]],'#f4ffe0')};
  mini(10,27);mini(30,26);mini(20,18);g.finish()});
// Spook Cap: a droopy purple cap with glowing spots (frame 1: the spots pulse)
def('mush',40,(g,f)=>{const P='#7a4ab0',gl=f===1?'#d8ff9a':'#b6ff7a';g.shadow(20,37,10,2.6);
  g.cyl(15,22,10,14,'#e8dcc4');g.ball(20,16,17,11,P);g.poly([[3,18],[37,18],[33,22],[7,22]],dk(P,.1),{round:true});
  for(const [x,y,r] of [[11,12,2],[21,9,2.6],[29,14,1.8],[16,17,1.6],[26,19,1.4]])g.ball(x,y,r,r*.8,gl,{fx:1});
  g.px([[16,27],[17,28],[18,27]],INK);g.px([[22,27],[23,28],[24,27]],INK);g.px([[19,31],[20,31]],INK);g.finish()},2);
def('mush_g',40,g=>{mound(g,20,34,14,3.4);g.px([[6,33],[8,32],[11,34],[29,33],[32,34],[34,32],[16,35],[24,35]],'#e8e2f4',3);
  const pin=(x,y,h,r)=>{g.cyl(x-1,y,3,h,'#e8dcc4');g.ball(x,y,r,r*.7,'#9a6ad0')};pin(11,26,7,3.4);pin(20,20,13,4.4);pin(28,27,6,3);
  g.px([[20,18],[11,25]],'#b6ff7a');g.finish()});
// Corpse Lily: a huge maroon ruffled bloom around a tall pale spike, with a couple of flies
def('lily',40,(g,f)=>{const M='#a0285e',s=f===1;g.shadow(20,35,16,3.4);
  g.ball(20,27,17,8,M);for(const [x,y] of [[5,25],[11,20],[20,19],[29,20],[35,25]])g.ball(x,y+2,4,3,M,{part:g.cur});
  g.ball(20,27,11,5,dk(M,.3),{bias:-.15});g.px([[9,29],[13,32],[27,32],[31,29]],'#6a1a3e');
  g.poly([[16,29],[17,12],[20,2],[23,12],[24,29]],'#ffe07a',{round:true});
  g.px([[18,17],[22,17]],INK);g.px([[19,20],[20,21],[21,20]],INK);
  g.px(s?[[31,6],[7,9],[33,12]]:[[32,8],[6,7],[35,13]],INK);g.px(s?[[32,6],[8,9]]:[[33,8],[7,7]],'#c9d2f0');g.finish()},2);
def('lily_g',40,g=>{mound(g);g.poly([[15,33],[16,17],[20,3],[24,17],[25,33]],'#6a8a4a',{round:true});
  g.poly([[13,33],[15,22],[19,32]],'#8a3a5a',{round:true});g.poly([[27,33],[25,22],[21,32]],'#8a3a5a',{round:true});
  g.px([[18,12],[21,16],[17,21],[22,24],[19,27],[21,9]],'#4a6a3a');g.finish()});
// the generic first stages and other graves
def('sprout',40,g=>{mound(g,20,33,8,3);g.cyl(19,22,2,10,LEAF2);leafAt(g,20,24,10,18,LEAF,4);leafAt(g,20,23,30,16,LEAF,4);g.finish()});
def('dirt',40,g=>{g.shadow(20,34,14,3.6);g.ball(20,31,13,5,SOIL,{bias:-.08});g.ball(19,28,8,3,'#8a6040');
  g.px([[14,27],[15,28],[16,27],[17,28],[18,27],[19,28],[20,27],[21,28],[22,27]],INK);g.px([[8,31],[30,31],[26,27],[11,33]],'#5a3d25');g.finish()});
def('wilt',40,g=>{const D='#8a7a4a';mound(g,20,33,9,3);g.line(20,32,20,17,D,{w:2});g.line(20,18,12,23,D);g.line(20,21,29,27,D);g.line(20,17,24,10,D);
  leafAt(g,12,23,8,30,'#9a8a5a',3);leafAt(g,29,27,32,33,'#9a8a5a',3);g.px([[24,10],[25,9]],'#7a5a3a');g.finish()});
// the zombie hand clawing out of a grave: the back of a hand with four fingers of different lengths (each with a
// knuckle crease and a nail), a thumb angled out from the side, a stitched scar, and a torn sleeve at the wrist.
// Frame 2 curls the fingertips in, like it's grabbing at the air.
def('hand',40,(g,f)=>{const Z='#8fcf6f',CR='#5f9a4c',NAIL='#e6efc0',c=f===1;
  mound(g,20,34,13,4);
  // torn sleeve at the wrist, half buried
  g.poly([[13,25],[27,25],[28,29],[26,31],[24,29.5],[22,31],[19.5,29.5],[17,31],[14.5,29.5],[12,30]],'#4a5f8a',{L:.55});g.rect(13,25,14,1,'#6a7fae',{L:.9,fx:1});
  g.px([[16,28],[23,27]],'#33446a');
  g.cyl(15,20,10,6,Z,{bias:-.04});   // wrist
  // a finger is a tapered tube from its base to a rounded tip, shaded across its width like the cylinders
  const finger=(bx,by,tx,ty,w)=>{const p=g.next(),dx=tx-bx,dy=ty-by,l2=dx*dx+dy*dy,hb=w/2,ht=w/2-.45;
    for(let y=Math.floor(Math.min(by,ty)-hb-1);y<=Math.ceil(Math.max(by,ty)+hb+1);y++)for(let x=Math.floor(Math.min(bx,tx)-hb-1);x<=Math.ceil(Math.max(bx,tx)+hb+1);x++){
      const px=x+.5,py=y+.5,t=Math.max(0,Math.min(1,((px-bx)*dx+(py-by)*dy)/l2)),r=hb+(ht-hb)*t,qx=bx+dx*t,qy=by+dy*t,d=Math.hypot(px-qx,py-qy);if(d>r)continue;
      const side=Math.sign((px-qx)*dy-(py-qy)*dx)||1,a=Math.min(1,d/r)*-side;g.put(x,y,Z,Math.min(1,lit(a*.95,-.15,Math.sqrt(Math.max(0,1-a*a*.9)))),0,p)}
    const kx=bx+dx*.5,ky=by+dy*.5;g.px([[Math.round(kx-.5),Math.round(ky)]],CR);   // knuckle crease
    g.px([[Math.round(tx-.5),Math.round(ty)]],NAIL)};
  // fingers first, so the palm's knuckles sit over their bases
  finger(14.5,15,c?13:12,c?7.5:5.5,3.2);      // index
  finger(18.5,14,18.3,c?5.5:3,3.4);           // middle, the longest
  finger(22.5,14.5,c?23:23.8,c?6.5:4.5,3.2);  // ring
  finger(26,16,c?27.3:28.6,c?10.5:8.5,2.8);   // pinky, the shortest
  g.poly([[12.5,14],[27.5,14.5],[28.5,18],[26.5,22.5],[15,23],[12.5,19.5]],Z,{round:true,bias:.04});   // back of the hand
  g.px([[14,14],[18,13],[22,14],[26,15]],'#b9ee9a');   // knuckle highlights
  finger(14.5,21,c?9.5:8.5,c?16:14.5,3.2);    // thumb, angled out from the side
  // a stitched scar across the back of the hand
  g.px([[17,18],[18,18],[19,19],[20,19],[21,19],[22,20],[23,20]],'#4f7a3e');g.px([[18,17],[21,18]],'#d6e4bc');
  // dirt spilling over the front of the sleeve, so the arm comes up out of the ground
  g.ball(20,32,10,2.2,SOIL,{bias:-.05});g.px([[13,31],[27,31],[18,30]],'#9a7048');
  g.finish()},2);

// ================= Characters (48×48, seen from slightly above) =================
// Each character has a 4-frame idle loop (breathing and swaying), an attack pose ('atk'), and zombies
// also have a back view (key + '_b'): in a fight they stand at the bottom, facing the town.
const pose=f=>f==='atk'?{b:-1,s:0,atk:1}:{b:[0,1,1,0][f]||0,s:[0,1,0,-1][f]||0,atk:0};
const feetShadow=g=>g.shadow(24,45,12,3);
const legs=(g,pants,shoes,o={})=>{const L=o.L||[18,25],h=o.h||8;g.cyl(L[0],37+8-h-2,6,h,pants);g.cyl(L[1],37+8-h-2,6,h,pants);if(shoes){g.ball(L[0]+3,44,4.5,2,shoes);g.ball(L[1]+4,44,4.5,2,shoes)}};
const torso=(g,b,col,o={})=>{const w=o.w||0;g.poly([[14-w,24+b],[34+w,24+b],[35+w,37],[13-w,37]],col,{round:true})};
// arms hanging at the sides (sway with the idle loop); hand=false hides a hand that holds something
const armsDown=(g,p,sleeve,skin,o={})=>{const y=25+p.b;g.cyl(9-(o.w||0),y+p.s,5,10,sleeve);if(o.L!==false)g.ball(11.5-(o.w||0),y+11+p.s,3,2.6,skin);g.cyl(34+(o.w||0),y-p.s,5,10,sleeve);if(o.R!==false)g.ball(36.5+(o.w||0),y+11-p.s,3,2.6,skin)};
// zombie arms stretched forward (seen from the front they stick out to the sides); up high when striking
const armsOut=(g,p,sleeve,skin)=>{const y=24+p.b+(p.atk?-7:p.s);g.cylH(4,y,11,5,sleeve);g.ball(5,y+2.5,3.2,3,skin);g.cylH(33,y+(p.atk?0:-2*p.s),11,5,sleeve);g.ball(43,y+2.5+(p.atk?0:-2*p.s),3.2,3,skin)};
const head=(g,p,skin,o={})=>{g.ball(24,(o.y||15)+p.b,o.r||10.5,o.ry||(o.r?o.r-.8:9.8),skin)};
const backHead=(g,p,col,o={})=>{g.ball(24,(o.y||14)+p.b,o.r||9,(o.r||9)*.8,col,{bias:-.1})};
const mouthOpen=(g,x,y,w=8)=>{g.rect(x,y,w,3,'#3a1424',{fx:1});g.px([[x+1,y],[x+w-2,y]],'#ffffff')};

// ---------- Zombies ----------
function shambler(g,f,back){const p=pose(f),SK='#8fcf6f',SH='#7a5a3a',b=p.b;feetShadow(g);legs(g,'#4a5f8a','#3a2a20');torso(g,b,SH);
  g.px(back?[[20,28],[21,29],[22,30],[27,32],[28,33]]:[[17,31],[18,32],[29,30],[30,31],[16,36],[31,36]],dk(SH,.45));
  armsOut(g,p,SH,SK);head(g,p,SK);
  if(back){backHead(g,p,dk(SK,.18));g.px([[20,9+b],[21,8+b],[28,11+b],[29,12+b],[24,20+b]],dk(SK,.5))}
  else{g.px([[19,7+b],[20,6+b],[29,8+b]],'#5a9142');g.eye(17,15+b,{tall:true});g.eye(27,16+b);
    if(p.atk)mouthOpen(g,19,20+b,10);else{g.px([[19,21+b],[20,21+b],[21,22+b],[22,21+b],[23,21+b],[24,22+b],[25,21+b],[26,21+b]],INK);g.px([[22,21+b]],'#ffffff')}}
  g.finish()}
function dasher(g,f,back){const p=pose(f),SK='#9ee0c0',R='#e0402e',b=p.b,run=f==='atk'?2:(f%2);feetShadow(g);
  // running in place: the legs swap every frame; striking, it lunges forward
  const fw=run===1?[26,33]:run===2?[27,32]:[18,33],bk=run===1?[18,35]:run===2?[16,36]:[26,35];
  g.cyl(fw[0],fw[1]-6,6,7,'#c0302a');g.ball(fw[0]+3,fw[1]+2,4.5,2,'#ffffff');g.cyl(bk[0],bk[1]-6,6,6,'#c0302a');g.ball(bk[0]+3,bk[1]+1,4.5,2,'#ffffff');
  torso(g,b,R,{w:-1});if(!back)g.rect(23,24+b,2,13,'#ffffff',{L:.8});else g.rect(17,28+b,14,2,'#ffffff',{L:.8});
  const pump=p.atk?-6:(run?-2:2);g.cyl(9,25+b+pump,5,9,R);g.ball(11.5,35+b+pump,3,2.6,SK);g.cyl(34,25+b-pump,5,9,R);g.ball(36.5,35+b-pump,3,2.6,SK);
  head(g,p,SK,{r:9.5});g.rect(15,9+b,18,3,'#ffcf4a',{L:.7});
  if(back){backHead(g,p,dk(SK,.15),{r:8});g.px([[31,10+b],[32,11+b],[33,9+b],[34,10+b]],'#ffcf4a')}
  else{g.eye(18,15+b,{tall:true});g.eye(27,15+b,{tall:true});if(p.atk)mouthOpen(g,20,21+b,8);else smile(g,22,21+b);g.px([[31,9+b],[33,8+b],[35,9+b]],'#ffcf4a')}
  g.finish()}
function lugnut(g,f,back){const p=pose(f),SK='#8aa0b8',C='#5a7a4a',b=p.b;g.shadow(24,45,15,3.4);legs(g,'#4a3a2a','#2a2030',{L:[16,27]});torso(g,b,C,{w:4});
  if(!back){g.rect(18,28+b,12,9,dk(C,.2),{L:.5});g.px([[19,29+b],[28,29+b],[19,35],[28,35]],'#ffcf4a')}else g.px([[16,30+b],[17,31+b],[31,29+b],[30,30+b]],dk(C,.4));
  // huge fists: hanging low, or both raised to smash
  const fy=p.atk?-14:0;g.cyl(4,24+b+fy,7,11,C);g.ball(7.5,36+b+fy+p.s,5,4.4,SK);g.cyl(37,24+b+fy,7,11,C);g.ball(40.5,36+b+fy-p.s,5,4.4,SK);
  head(g,p,SK,{r:11.5,ry:10,y:14});g.rect(16,18+b,16,4,SK,{L:.45});
  if(back){backHead(g,p,dk(SK,.15),{r:10,y:13});g.rect(21,6+b,6,2,'#f3ecd8',{L:.8})}
  else{g.px([[16,11+b],[17,10+b],[18,10+b],[29,10+b],[30,10+b],[31,11+b]],dk(SK,.4));g.eye(18,13+b,{size:1});g.eye(29,13+b,{size:1});g.px([[19,13+b],[30,13+b]],INK);
    if(p.atk)mouthOpen(g,18,18+b,12);else{g.rect(18,19+b,12,2,'#2a1424',{fx:1});g.px([[19,18+b],[28,18+b]],'#ffffff')}
    g.rect(26,4+b,6,3,'#f3ecd8',{L:.85});g.px([[28,5+b]],'#d24a3a')}
  g.finish()}
function mossback(g,f,back){const p=pose(f),SK='#9ab08a',CO='#7a5a3a',M='#4f9a44',b=p.b;feetShadow(g);legs(g,'#4a4030','#2a2030');torso(g,b,CO,{w:2});
  armsOut(g,{b:p.b+3,s:p.s,atk:p.atk},CO,SK);head(g,p,SK,{y:17,r:9.5});
  // moss mantle over the shoulders and head (with a flower that bobs)
  g.ball(24,26+b,14,3.4,M);g.ball(24,9+b,8.5,3.6,M,{bias:.05});
  g.px([[13,25+b],[18,24+b],[28,24+b],[34,26+b],[20,7+b],[27,7+b]],'#9be886');g.px([[30,5+b+(p.s>0?1:0)],[31,4+b],[32,5+b]],'#ffcf4a');
  if(!back){g.eye(18,15+b,{closed:true});g.eye(28,15+b,{closed:true});if(p.atk)mouthOpen(g,20,20+b,8);else g.rect(20,21+b,8,1,INK,{fx:1})}
  else g.ball(24,16+b,8,4,M,{part:g.cur});
  g.finish()}
function wrapster(g,f,back){const p=pose(f),W='#efe6cf',b=p.b;feetShadow(g);legs(g,W,null);torso(g,b,W);armsOut(g,p,W,W);
  g.poly(back?[[16,26],[10,33],[8,40],[12,38],[17,30]]:[[30,30],[38,34],[40,40],[36,38],[30,33]],'#d8ccb0',{round:true});
  head(g,p,W,{r:9.5});
  for(const y of [8,12,16,20])g.line(15,y+b,33,y+b+1,dk(W,.22),{fx:1});for(const y of [27,31,35])g.line(14,y,34,y+1,dk(W,.22),{fx:1});for(const y of [39,42])g.line(18,y,30,y,dk(W,.2),{fx:1});
  if(!back){g.rect(17,13+b,14,4,'#1d1424',{fx:1});g.rect(19,14+b,3,2,f==='atk'||f===2?'#d8ff9a':'#8cff5a',{fx:1});g.px([[27,15+b]],'#3a3550')}
  g.finish()}
function nightCount(g,f,back){const p=pose(f),SK='#e6def6',b=p.b;feetShadow(g);
  // the cape: behind the body from the front; from behind it covers the whole back. Striking, it spreads wide.
  const wing=p.atk?6:0;g.poly([[12-wing,22+b],[36+wing,22+b],[40+wing,44],[8-wing,44]],'#1d1530',{round:true});
  if(!back){g.poly([[15,24+b],[33,24+b],[35,43],[13,43]],'#a01a2a',{round:true});legs(g,'#2a2240','#141020');torso(g,b,'#2a2240',{w:-2});g.poly([[21,24+b],[27,24+b],[24,31+b]],'#ffffff');g.px([[24,27+b]],'#d24a3a')}
  head(g,p,SK,{r:9.5});g.poly([[13,14+b],[16,6+b],[24,10+b],[32,6+b],[35,14+b],[24,4+b]],'#1d1530',{round:true});
  g.poly([[9-wing,22+b],[16,16+b],[18,24+b]],'#1d1530').poly([[39+wing,22+b],[32,16+b],[30,24+b]],'#1d1530');
  if(back)g.ball(24,13+b,9.5,7,'#1d1530',{part:g.cur});
  else{g.rect(18,15+b,3,2,'#e0202a',{fx:1});g.rect(27,15+b,3,2,'#e0202a',{fx:1});g.px([[17,14+b],[18,13+b],[30,13+b],[31,14+b]],'#1d1530');
    g.rect(21,20+b,6,1,INK,{fx:1});g.px([[21,21+b],[26,21+b]],'#ffffff');if(p.atk)g.px([[21,22+b],[26,22+b]],'#ffffff')}
  g.finish()}
function sporeling(g,f,back){const p=pose(f),SK='#bdbb8e',b=p.b;feetShadow(g);legs(g,'#3a2a50','#2a2030');torso(g,b,'#6a3a8a');armsOut(g,p,'#6a3a8a',SK);head(g,p,SK,{y:17,r:9.5});
  const cap=(x,y,r)=>{g.cyl(x-1,y+1,3,4,'#e8dcc4');g.ball(x,y,r,r*.6,'#e8803a')};cap(15,8+b,4);cap(25,4+b,5);cap(33,9+b,3.4);
  if(!back){g.eye(18,17+b);g.eye(27,17+b);if(p.atk){g.ball(24,23+b,3,2,'#3a1424',{fx:1})}else smile(g,22,22+b);g.px([[16,21+b],[32,20+b]],'#d8a46a')}
  else g.px([[19,15+b],[28,18+b],[22,20+b]],'#d8a46a');
  const puff=f==='atk'?[[6,8],[10,4],[40,6],[44,12],[36,2],[4,16]]:[[[5,10],[42,8],[38,2]],[[6,7],[43,11],[40,4]],[[4,12],[41,6],[37,3]],[[6,9],[44,9],[39,1]]][f]||[];
  g.px(puff,'#f3d38a',3);g.finish()}
// Bogsoak (v41): a waterlogged swamp zombie, soaked right through. Murky blue-green skin, a sodden sackcloth smock,
// pond weed hanging off its arms, a lily pad for a hat with a little frog riding on it, and a puddle at its feet.
// The drips are drawn into the frames: each one falls a little further every frame until it hits the puddle.
function bogsoak(g,f,back){const p=pose(f),SK='#7fa79a',SM='#5c6b3e',WEED='#3f7a3a',PAD='#4f9a44',FROG='#a6dc5a',WET='#8fd0ff',b=p.b,k=f==='atk'?1:f;
  g.shadow(24,45,15,3.4);g.ball(24,45,13,2.2,'#2f6378',{fx:1|2});                       // the puddle it stands in
  const rip=[[10,45],[38,45]][0];g.px([[rip[0]-(k%2),45],[38+(k%2),45],[13,46],[35,44]],'#5fa6c4',3);
  legs(g,'#4a5a48','#2e3a30');torso(g,b,SM,{w:2});
  g.px([[14,36],[17,37],[21,36],[26,37],[31,36],[34,37]],dk(SM,.35));                      // a ragged, sodden hem
  g.px(back?[[19,28+b],[20,30+b],[29,29+b],[28,32+b]]:[[17,29+b],[18,31+b],[30,28+b],[31,31+b]],dk(SM,.3));   // wet streaks
  armsOut(g,p,SM,SK);
  // pond weed hanging off both arms (it swings with them)
  const ay=24+b+(p.atk?-7:p.s),ay2=ay+(p.atk?0:-2*p.s);
  g.px([[8,ay+5],[8,ay+6],[9,ay+7],[8,ay+8],[12,ay+5],[12,ay+6],[13,ay+7]],WEED,2);
  g.px([[36,ay2+5],[37,ay2+6],[37,ay2+7],[40,ay2+5],[40,ay2+6],[39,ay2+7],[40,ay2+8]],WEED,2);
  head(g,p,SK,{y:16,r:10});
  if(back){backHead(g,p,dk(SK,.15),{y:15});g.px([[19,18+b],[20,20+b],[21,22+b],[27,19+b],[28,21+b],[24,23+b]],WEED,2)}   // weed stuck to the back of its head
  else{g.px([[16,11+b],[17,12+b],[31,12+b],[32,11+b]],WEED,2);                            // weed plastered to its brow
    g.eye(18,15+b,{tall:true});g.eye(28,16+b);g.px([[17,18+b],[28,19+b]],dk(SK,.35));    // droopy, bag-eyed
    if(p.atk)mouthOpen(g,19,20+b,10);else{g.rect(21,21+b,6,2,'#2a1424',{fx:1});g.px([[22,21+b]],'#ffffff')}}
  // the lily pad hat (with its notch) and the frog riding on it
  g.ball(24,7+b,11,2.8,PAD,{bias:.05});g.px([[24,5+b],[25,6+b],[25,7+b],[26,8+b]],dk(PAD,.45),1);
  const fy=k===2?-1:0;g.ball(30,4+b+fy,3,2.2,FROG);g.px([[29,2+b+fy],[31,2+b+fy]],'#ffffff',3);g.px([[29,3+b+fy],[31,3+b+fy]],INK,3);
  // drips: off the left hand, the right hand and the chin, each a few frames apart
  const drop=(x,y0,t)=>{const y=y0+t*4;if(y<44)g.px([[x,y],[x,y+1]],WET,3);else g.px([[x-1,44],[x+1,44]],WET,3)};
  const t=f==='atk'?0:f;drop(5,ay+5,t);drop(43,ay2+5,(t+2)%4);if(!back)drop(24,23+b,(t+1)%4);
  g.px([[20,9+b],[28,10+b],[14,30+b],[33,27+b]],'#d8f2ff',3);                                // wet shine
  g.finish()}
const zombies={shamb:shambler,sprint:dasher,brute:lugnut,moss:mossback,mummy:wrapster,vamp:nightCount,spore:sporeling,bog:bogsoak};
for(const [k,fn] of Object.entries(zombies)){def(k,48,(g,f)=>fn(g,f,false),4,48,{atk:true});def(k+'_b',48,(g,f)=>fn(g,f,true),4,48,{atk:true})}

// ---------- Townsfolk (they face you; in a fight they stand at the top) ----------
const SKIN='#f2c79a';
function farmerFn(g,f){const p=pose(f),b=p.b,DEN='#4a6fb0';feetShadow(g);legs(g,DEN,'#5a3a20');torso(g,b,'#d24a3a');g.poly([[17,28+b],[31,28+b],[31,37],[17,37]],DEN,{round:true});g.px([[19,29+b],[29,29+b]],'#ffcf4a');
  const fy=p.atk?-5:0;g.line(40,4+fy,40,40+fy,'#8a5a2b',{w:2});g.px([[37,4+fy],[38,4+fy],[39,4+fy],[40,4+fy],[41,4+fy],[42,4+fy],[43,4+fy],[37,3+fy],[37,2+fy],[37,1+fy],[40,3+fy],[40,2+fy],[40,1+fy],[43,3+fy],[43,2+fy],[43,1+fy]],'#c9cede');
  g.cylH(33,26+b,6,5,'#d24a3a');g.ball(39,28+b,3,3,SKIN);g.cyl(10,25+b+p.s,5,10,'#d24a3a');g.ball(12.5,36+b+p.s,3,2.6,SKIN);
  head(g,p,SKIN,{y:16,r:9.5});g.ball(24,10+b,15,5,'#e8c15a');g.ball(24,7+b,8,5,'#e8c15a',{bias:.05});g.rect(16,9+b,16,2,'#b53a2a',{L:.55});
  g.eye(18,16+b,{tall:true});g.eye(28,16+b,{tall:true});g.px([[21,21+b],[22,21+b],[23,21+b],[24,21+b],[25,21+b],[26,21+b]],'#8a3a2a');g.px([[17,20+b],[31,20+b]],'#e89a7a');g.finish()}
def('farmer',48,farmerFn,4,48,{atk:true});
def('farmhand',48,(g,f)=>{const p=pose(f),b=p.b,SH='#4a9a5a';feetShadow(g);legs(g,'#6a5a4a','#3a2a20');torso(g,b,SH);
  for(const x of [17,22,27,32])g.line(x,25+b,x,36,dk(SH,.3),{fx:1});armsDown(g,p,SH,'#e8b48a',{L:false,R:false});
  // a hay bale held up in front, for blocking (pushed forward when striking)
  const hy=p.atk?-5:-3;g.rect(9,26+b+hy,30,10,'#e8c15a',{L:.6});g.rect(9,23+b+hy,30,3,'#e8c15a',{L:.9});
  g.px([[11,29+b+hy],[16,28+b+hy],[22,31+b+hy],[29,28+b+hy],[35,30+b+hy],[13,33+b+hy],[27,33+b+hy]],'#b8902a');g.rect(9,30+b+hy,30,1,'#a8782a',{fx:1});
  head(g,p,'#e8b48a',{y:15,r:9.5});g.ball(24,8+b,10,5,'#e05a8a');g.poly([[32,8+b],[38,11+b],[34,12+b]],'#e05a8a',{round:true});g.px([[19,7+b],[24,6+b],[28,8+b]],'#ffffff');
  g.eye(19,15+b,{tall:true});g.eye(27,15+b,{tall:true});smile(g,22,20+b);g.finish()},4,48,{atk:true});
def('dog',48,(g,f)=>{const p=pose(f),C='#b07a4a',b=p.b,wag=f==='atk'?0:[0,2,0,-2][f];g.shadow(24,44,13,3);
  g.poly(f==='atk'?[[34,38],[42,34],[43,36],[36,40]]:[[34,38],[41+wag,34],[42+wag,36],[35,40]],C,{round:true});   // wagging tail
  g.ball(24,35,11,8,C);g.ball(18,42,4,2.6,C);g.ball(30,42,4,2.6,C);g.ball(24,20+b+(p.atk?3:0),10,9,C);
  g.poly([[13,13+b],[17,12+b],[17,26+b],[12,24+b]],'#7a4a2a',{round:true});g.poly([[35,13+b],[31,12+b],[31,26+b],[36,24+b]],'#7a4a2a',{round:true});
  g.ball(24,25+b+(p.atk?3:0),5,3.6,'#e8c8a0');g.rect(22,22+b+(p.atk?3:0),4,2,INK,{fx:1});g.eye(18,18+b+(p.atk?3:0),{tall:true});g.eye(28,18+b+(p.atk?3:0),{tall:true});
  if(p.atk)g.rect(21,27+b+3,6,3,'#3a1424',{fx:1}),g.px([[22,27+b+3],[25,27+b+3]],'#ffffff');else if(f===1||f===2)g.rect(23,27+b,2,3,'#ff7aa8',{fx:1});
  g.rect(15,28,18,3,'#d24a3a',{L:.6});g.ball(24,32,2,2,'#ffcf4a');g.finish()},4,48,{atk:true});
def('constable',48,(g,f)=>{const p=pose(f),b=p.b,B='#3a5aa0';feetShadow(g);legs(g,'#2a3a6a','#141020');torso(g,b,B);
  for(const y of [27,30,33])g.px([[24,y+b]],'#ffcf4a');g.px([[19,27+b],[20,27+b]],'#ffcf4a');
  armsDown(g,p,B,SKIN,{R:false});const by=p.atk?-12:0;g.line(37,24+b+by,42,14+b+by,'#5a3a20',{w:3});g.ball(37,35+b+by*.6,3,2.6,SKIN);
  head(g,p,SKIN,{y:16,r:9.5});g.ball(24,9+b,10,5,'#2a3a6a');g.rect(13,11+b,22,2,'#141020',{L:.4});g.rect(22,6+b,4,3,'#ffcf4a',{L:.8});
  g.eye(18,16+b,{tall:true});g.eye(28,16+b,{tall:true});g.rect(21,21+b,6,1,'#6a3a2a',{fx:1});g.finish()},4,48,{atk:true});
def('sheriff',48,(g,f)=>{const p=pose(f),b=p.b,SH='#e8d8b0',V='#8a5a3a';feetShadow(g);legs(g,'#5a4a3a','#3a2a20');torso(g,b,SH);
  g.poly([[14,24+b],[21,24+b],[20,37],[13,37]],V,{round:true});g.poly([[27,24+b],[34,24+b],[35,37],[28,37]],V,{round:true});g.poly([[30,28+b],[31,26+b],[32,28+b],[31,30+b]],'#ffcf4a',{L:.9});
  armsDown(g,p,SH,SKIN,{R:!p.atk});
  if(p.atk){g.cylH(33,22+b,9,4,SH);g.ball(43,24+b,3,2.6,SKIN);g.line(44,18+b,46,14+b,'#8a5a3a',{w:2})}   // aiming the slingshot
  head(g,p,SKIN,{y:16,r:9.5});g.ball(24,10+b,17,5,V);g.ball(24,6+b,8,5,V);g.rect(16,9+b,16,1,'#5a3a20',{fx:1});
  g.eye(18,16+b,{tall:true});g.eye(28,16+b,{tall:true});g.poly([[17,21+b],[31,21+b],[29,23+b],[19,23+b]],'#5a3a20',{fx:1});g.finish()},4,48,{atk:true});
def('guard',48,(g,f)=>{const p=pose(f),b=p.b,MAIL='#8d8aa3';feetShadow(g);legs(g,'#5a5a6a','#2a2030');torso(g,b,MAIL);g.poly([[18,24+b],[30,24+b],[31,38],[17,38]],'#b53a3a',{round:true});g.ball(24,30+b,2.4,2.4,'#ffcf4a');
  armsDown(g,p,MAIL,SKIN,{R:false});const sy=p.atk?-8:0;g.line(40,2+sy,40,42+sy,'#8a5a2b',{w:2});g.poly([[38,3+sy],[40,-2+sy],[42,3+sy]],'#d6dbe8',{L:.9});g.ball(38,30+b,3,2.6,SKIN);
  head(g,p,SKIN,{y:16,r:9.5});g.ball(24,10+b,12,7,'#b9bdd0',{bias:.05});g.rect(11,13+b,26,2,'#8d8aa3',{L:.5});
  g.eye(18,17+b,{tall:true});g.eye(28,17+b,{tall:true});g.rect(21,22+b,6,1,'#6a3a2a',{fx:1});g.finish()},4,48,{atk:true});
def('knight',48,(g,f)=>{const p=pose(f),b=p.b,M='#c9cede';feetShadow(g);legs(g,M,'#6f7690');torso(g,b,M);g.rect(18,26+b,12,2,'#8d93ab',{L:.5});
  // shield on the left arm, sword in the right (raised high to strike)
  g.poly([[4,23+b],[15,23+b],[15,34+b],[9.5,40+b],[4,34+b]],'#3a5aa0',{round:true});g.rect(9,25+b,2,12,'#ffcf4a',{L:.8});g.rect(6,29+b,8,2,'#ffcf4a',{L:.8});
  const sw=p.atk?-12:0;g.line(39,2+sw+12,39,28+sw,'#e6eaf4',{w:3});g.rect(35,28+sw,9,2,'#ffcf4a',{L:.7});g.cyl(38,30+sw,3,4,'#8a5a2b');g.cyl(34,25+b,5,9,M);
  g.ball(24,15+b,11,10,M);g.rect(15,14+b,18,3,'#1d1a2b',{fx:1});g.px([[18,15+b],[19,15+b],[28,15+b],[29,15+b]],'#5ef0ff');g.rect(23,17+b,2,6,'#8d93ab',{fx:1});
  g.poly([[22,6+b],[25,-1+b],[30,2+b],[34,0+b],[30,6+b]],'#d24a3a',{round:true});g.finish()},4,48,{atk:true});
def('wizard',48,(g,f)=>{const p=pose(f),b=p.b,R='#3a5aa0';feetShadow(g);g.poly([[13,26+b],[35,26+b],[38,45],[10,45]],R,{round:true});
  armsDown(g,p,R,SKIN,{R:false});const st=p.atk?-6:0;g.line(40,8+st,40,44,'#8a5a2b',{w:2});g.ball(40.5,6+st,3.6,3.6,(f==='atk'||f===1)?'#d6f6ff':'#8fe3ff',{bias:.1});g.ball(38,30+b,3,2.6,SKIN);
  head(g,p,SKIN,{y:17,r:9});g.poly([[18,20+b],[30,20+b],[29,31+b],[24,35+b],[19,31+b]],'#f4f2fb',{round:true});
  g.ball(24,12+b,15,4.5,'#2a4a8a');g.poly([[13,12+b],[35,12+b],[27,4+b],[22,-2+b],[19,5+b]],'#2a4a8a',{round:true});g.px([[21,6+b],[27,9+b],[17,10+b]],'#ffcf4a');
  g.eye(18,17+b,{size:1});g.eye(29,17+b,{size:1});g.px([[17,15+b],[18,15+b],[19,15+b],[28,15+b],[29,15+b],[30,15+b]],'#e8e8f4');
  g.px(f==='atk'?[[34,2],[46,4],[44,0],[36,10]]:[[[35,3],[45,6]],[[36,1],[46,3]],[[34,5],[44,2]],[[37,2],[45,8]]][f]||[],'#d6f6ff',3);g.finish()},4,48,{atk:true});
def('robot',48,(g,f)=>{const p=pose(f),M='#b9bdd0',b=p.b;g.shadow(24,45,13,3);
  g.rect(12,38,24,7,'#5b5680',{L:.45});for(let x=14;x<35;x+=4)g.rect(x,40,2,3,'#8d8aa3',{fx:1});   // treads
  g.cyl(15,22+b,18,16,M);const ay=p.atk?-6:p.s;g.cylH(4,24+b+ay,11,5,M);g.cylH(33,24+b-ay,11,5,M);
  g.px([[3,22+b+ay],[2,24+b+ay],[3,27+b+ay],[44,22+b-ay],[45,24+b-ay],[44,27+b-ay],[16,21+b],[31,21+b]],'#e8c15a',3);   // straw poking out
  g.rect(13,5+b,22,16,M,{L:.6});g.rect(13,3+b,22,2,M,{L:.92});g.cyl(23,0+b,2,4,M);g.ball(24,0+b,2,1.6,(f===1||f==='atk')?'#ff8a7a':'#e0302a');
  g.rect(15,9+b,18,5,'#141020',{fx:1});g.rect(17,10+b,5,2,'#5ef0ff',{fx:1});g.rect(26,10+b,5,2,'#5ef0ff',{fx:1});g.rect(17,16+b,14,2,'#5b5680',{fx:1});
  g.rect(19,26+b,10,8,'#5b5680',{L:.5});g.px([[21,28+b],[26,31+b]],'#7bd36b');g.finish()},4,48,{atk:true});

// ---------- Zombies rising: each one's own growing stage (40×40) ----------
const zm=g=>mound(g,20,33,14,4);
def('shamb_g',40,g=>{zm(g);g.ball(16,30,6,4,'#8fcf6f');g.px([[14,30],[18,30]],INK);g.cyl(24,15,6,14,'#8fcf6f');g.cyl(23,10,2,7,'#8fcf6f');g.cyl(26,8,2,8,'#8fcf6f');g.cyl(29,11,2,6,'#8fcf6f');g.cylH(20,18,4,4,'#8fcf6f');g.finish()});
def('sprint_g',40,g=>{zm(g);g.cyl(18,14,5,17,'#c0302a');g.ball(20,11,6,3.4,'#ffffff');g.rect(15,10,11,1,'#e0402e',{fx:1});g.px([[17,11],[20,11],[23,11]],'#c0302a');g.px([[8,24],[31,22],[29,17],[11,18]],'#8a6040');g.finish()});
def('brute_g',40,g=>{zm(g);g.ball(20,20,9,8,'#8aa0b8');g.cyl(14,25,12,8,'#5a7a4a');g.px([[15,16],[17,15],[23,15],[25,16]],'#5a6a80');g.eye(16,19,{size:1});g.eye(24,19,{size:1});
  for(const [x,y] of [[5,17],[9,10],[31,11],[34,18],[27,6]])g.ball(x,y,1.6,1.4,'#8a6040');g.finish()});
def('moss_g',40,g=>{g.shadow(20,34,15,4);g.ball(20,30,14,6,SOIL,{bias:-.1});g.ball(20,25,11,6.5,'#4f9a44');g.px([[12,22],[17,20],[25,21],[28,25],[15,27]],'#9be886');g.rect(15,25,3,2,'#ffcf4a',{fx:1});g.rect(23,25,3,2,'#ffcf4a',{fx:1});g.px([[16,25],[24,25]],INK);g.finish()});
def('mummy_g',40,g=>{zm(g);const W='#efe6cf';g.cyl(17,14,6,16,W);g.cyl(16,7,2,8,W);g.cyl(19,4,2,10,W);g.cyl(22,6,2,9,W);g.cyl(25,10,2,6,W);
  for(const y of [10,15,20,25])g.line(16,y,23,y+1,dk(W,.22),{fx:1});g.poly([[22,20],[32,25],[34,30],[23,24]],'#d8ccb0',{round:true});g.finish()});
def('vamp_g',40,g=>{g.shadow(20,35,15,4);g.ball(20,31,15,5,SOIL,{bias:-.1});g.poly([[8,32],[11,19],[29,19],[32,32]],'#5a3a2a',{L:.5});
  g.poly([[10,21],[30,15],[33,18],[13,25]],'#7a4a2a',{L:.85});g.poly([[13,24],[31,19],[32,21],[14,26]],'#141020',{fx:1});g.px([[17,24],[22,22]],'#e0202a');g.px([[19,17],[20,17],[21,16],[20,18]],'#ffcf4a');g.finish()});
def('spore_g',40,g=>{zm(g);const cap=(x,y,r)=>{g.cyl(x-1,y+1,3,31-y,'#e8dcc4');g.ball(x,y,r,r*.6,'#e8803a')};cap(11,20,4.4);cap(20,13,5.4);cap(29,22,3.6);
  g.ball(18,30,5,2.4,'#bdbb8e');g.eye(17,29,{size:1});g.px([[5,12],[34,9],[27,5],[9,7]],'#f3d38a',3);g.finish()});
// Bogsoak rising: the lily pad and frog come up first, out of a muddy puddle full of bubbles
def('bog_g',40,g=>{zm(g);g.ball(20,32,11,2.2,'#2f6378',{fx:1|2});g.ball(20,25,8,6,'#7fa79a');g.eye(16,25,{size:1});g.eye(23,26,{size:1});
  g.px([[13,22],[14,23],[26,22],[27,23]],'#3f7a3a',2);g.ball(20,19,10,2.6,'#4f9a44',{bias:.05});g.px([[20,17],[21,18],[22,19]],dk('#4f9a44',.45),1);
  g.ball(26,16,3,2.2,'#a6dc5a');g.px([[25,14],[27,14]],'#ffffff',3);g.px([[25,15],[27,15]],INK,3);
  g.px([[9,29],[8,26],[31,28],[33,24],[30,30],[11,31]],'#8fd0ff',3);g.px([[8,25],[33,23]],'#d8f2ff',3);g.finish()});

// ================= Title logo and app icon =================
// The logo in chunky pixel letters (each letter 5×7, every dot drawn 2×2): one flat color with a single solid
// 1-pixel edge under it for depth, and the outline. (v32: no highlight stripe or second shading band; they made it look fuzzy.)
const FONT={G:'.###.#...##....#.####...##...#.###.',R:'####.#...##...#####.#.#..#..#.#...#',A:'.###.#...##...#######...##...##...#',V:'#...##...##...##...##...#.#.#...#..',
  E:'######....#....####.#....#....#####',C:'.###.#...##....#....#....#...#.###.',S:'.#####....#.....###.....#....#####.'};
def('logo',64,g=>{
  const dots=(w,y,fn)=>[...w].forEach((ch,k)=>{const x0=2+k*12,m=FONT[ch];for(let i=0;i<35;i++)if(m[i]==='#')fn(x0+(i%5)*2,y+Math.floor(i/5)*2)});
  const word=(w,y,col,edge)=>{dots(w,y,(x,yy)=>g.rect(x,yy+1,2,2,edge,{fx:1}));dots(w,y,(x,yy)=>g.rect(x,yy,2,2,col,{fx:1}))};
  word('GRAVE',1,'#8ee860','#2f6a2c');word('ACRES',20,'#f2ecd9','#5a5480');g.finish({rim:false,solidLine:true})},1,39);
// The home-screen icon: a night sky, the moon, a headstone and a hand rising from a fresh grave
def('appIcon',32,g=>{['#2e2650','#2a2348','#262040','#221c38','#1e1930','#1a1528'].forEach((c,i)=>g.rect(0,i*4,32,4,c,{fx:1}));
  g.ball(24,7,4.5,4.5,'#ffe27a',{fx:1});g.ball(26,6,3.6,3.6,'#2a2348',{fx:1});g.px([[5,4],[11,2],[17,6],[29,14],[3,11]],'#ffffff');
  g.rect(0,24,32,8,'#3f6b45',{fx:1});g.px([[2,24],[7,23],[13,24],[27,23],[30,24]],'#5a8a52');
  g.rect(19,16,8,10,'#a9a6c2',{L:.58});g.poly([[19,16],[21,13],[25,13],[27,16]],'#a9a6c2',{L:.95});g.rect(21,18,4,1,'#6f6c88',{fx:1});g.rect(21,20,4,1,'#6f6c88',{fx:1});
  g.ball(12,27,8,2.6,'#7a5434',{bias:-.1});const Z='#8fcf6f';g.cyl(7,10,2,6,Z);g.cyl(10,6,2,10,Z);g.cyl(13,8,2,8,Z);g.cyl(16,12,2,4,Z);g.cyl(7,15,11,6,Z,{bias:.04});g.line(7,19,4,15,Z,{w:2,L:.7});g.cyl(9,20,7,3,Z,{bias:-.05});g.px([[7,10],[10,6],[13,8],[16,12],[4,15]],'#e6efc0');g.px([[9,15],[12,15],[15,15]],'#5f9a4c');g.rect(8,23,9,2,'#4a5f8a',{L:.5});
  g.finish({rim:false})});

// ---------- turning a sprite into images ----------
// Each frame becomes a tiny SVG image of crisp squares ONCE; every copy on screen reuses that image.
// (Putting every square straight into the page made a full graveyard tens of thousands of elements.)
const cache={},uris={};
function frames(key){const s=SP[key];if(!s)return null;
  if(!cache[key]){const list=[];const draw=f=>{const g=new Grid(s.n,s.h);s.d(g,f);if(!g.out)g.finish();return g.toSVG()};
    for(let f=0;f<s.f;f++)list.push(draw(f));if(s.atk)list.atk=draw('atk');cache[key]=list}
  return cache[key]}
const uri=(key,i,rects)=>{const k=key+'/'+i;return uris[k]||(uris[k]='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SP[key].n} ${SP[key].h}" width="${SP[key].n}" height="${SP[key].h}" shape-rendering="crispEdges">${rects}</svg>`))};
window.ART_DEFS='';
window.artSize=key=>SP[key]?[SP[key].n,SP[key].h]:[32,32];
// art(key): an <svg> with the sprite's frames. Idle frames take turns (.pf0 … .pf3); the attack pose (.pfa) shows while a fighter strikes.
window.art=(key,cls='')=>{const s=SP[key],fr=frames(key),w=s?s.n:32,h=s?s.h:32;
  let body='';if(fr){fr.forEach((r,i)=>{body+=`<image${fr.length>1||fr.atk?' class="pf'+i+'"':''} href="${uri(key,i,r)}" width="${w}" height="${h}"/>`});if(fr.atk)body+=`<image class="pfa" href="${uri(key,'a',fr.atk)}" width="${w}" height="${h}"/>`}
  return `<svg class="ic px f${fr?fr.length:1} ${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">${body}</svg>`};
// artRects(key): the first frame as plain squares, for tools that write files and for page backgrounds
window.artRects=key=>{const fr=frames(key),w=SP[key]?SP[key].n:32,h=SP[key]?SP[key].h:32;
  return `<svg class="ic px" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${fr?fr[0]:''}</svg>`};
window.ART_KEYS=Object.keys(SP);
})();
