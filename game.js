// Grave Acres — game logic
'use strict';

// ================= Data =================
const SEEDS = [
  {id:'radish', type:'crop', name:'Ghost Carrot', cost:5,  time:20,  sell:12,  xp:2,  lvl:1},
  {id:'corn',   type:'crop', name:'Moon Corn',    cost:12, time:45,  sell:30,  xp:4,  lvl:1},
  {id:'pump',   type:'crop', name:'Grin Gourd',   cost:25, time:90,  sell:65,  xp:7,  lvl:3},
  {id:'egg',    type:'crop', name:'Gloom Plum',   cost:45, time:180, sell:125, xp:12, lvl:5},
  {id:'mush',   type:'crop', name:'Spook Cap',    cost:80, time:300, sell:230, xp:20, lvl:7},
  {id:'shamb',  type:'zom', name:'Shambler',    cost:20,  time:40,  atk:3,  hp:13, xp:5,  lvl:1, sell:8,  ab:null,          abName:'Steady', abTxt:'Cheap and reliable'},
  {id:'sprint', type:'zom', name:'Dasher',      cost:45,  time:75,  atk:5,  hp:9,  xp:8,  lvl:2, sell:18, ab:{quick:.35},   abName:'Quick',  abTxt:'35% chance to strike twice'},
  {id:'brute',  type:'zom', name:'Lugnut',      cost:90,  time:150, atk:5,  hp:30, xp:14, lvl:4, sell:35, ab:{armor:2},     abName:'Tough',  abTxt:'Takes 2 less damage from every hit'},
  {id:'mummy',  type:'zom', name:'Wrapster',    cost:140, time:220, atk:7,  hp:24, xp:20, lvl:6, sell:55, ab:{stun:.3},     abName:'Wrap',   abTxt:'30% chance to wrap up its target so it loses a turn'},
  {id:'vamp',   type:'zom', name:'Night Count', cost:220, time:320, atk:11, hp:28, xp:30, lvl:8, sell:90, ab:{drain:.5},    abName:'Drain',  abTxt:'Heals half the damage it deals'},
];
const FOES = {
  farmer:   {name:'Farmer',        ab:{rally:1},             abName:'Rally',        abTxt:'When knocked down, the other townsfolk get +1 attack'},
  farmhand: {name:'Farmhand',      ab:{shield:1},            abName:'Hay Bale',     abTxt:'Blocks the first hit it takes'},
  dog:      {name:'Guard Dog',     ab:{quick:.35},           abName:'Quick',        abTxt:'35% chance to bite twice'},
  constable:{name:'Constable',     ab:{backup:1},            abName:'Whistle',      abTxt:'Calls in a Guard Dog the first time it drops below half health'},
  sheriff:  {name:'Sheriff',       ab:{crit:.3},             abName:'Sharpshooter', abTxt:'30% chance of a double-damage hit'},
  guard:    {name:'Town Guard',    ab:{taunt:.45,armor:1},   abName:'Bodyguard',    abTxt:'Often steps in to take hits meant for others; light armor'},
  knight:   {name:'Knight',        ab:{armor:3},             abName:'Heavy Armor',  abTxt:'Takes 3 less damage from every hit'},
  wizard:   {name:'Hedge Wizard',  ab:{heal:8},              abName:'Healer',       abTxt:'Heals badly hurt allies instead of attacking'},
  robot:    {name:'Scarecrow-Bot', ab:{armor:3,cleave:1},    abName:'Sweep',        abTxt:'Armored, and every swing hits two zombies'},
};
const TOWNS = [
  {name:'Pickleton',   lvl:1, foes:[['farmer',2,11],['farmer',2,11]], coins:40, bones:1, xp:15},
  {name:'Hayford',     lvl:2, foes:[['farmer',3,12],['farmhand',3,14],['dog',3,10]], coins:85, bones:2, xp:28},
  {name:'Mudbury',     lvl:3, foes:[['constable',4,14],['farmhand',3,12],['farmer',3,12],['dog',3,7]], coins:150, bones:3, xp:45},
  {name:'Cobble Creek',lvl:5, foes:[['constable',5,16],['constable',4,16],['sheriff',6,20],['dog',4,12],['farmhand',4,12]], coins:240, bones:4, xp:70},
  {name:'Fort Turnip', lvl:6, foes:[['guard',6,26],['guard',6,26],['sheriff',7,22],['constable',5,20],['dog',5,12]], coins:350, bones:6, xp:100},
  {name:'Castle Kale', lvl:8, foes:[['knight',9,46],['guard',7,32],['guard',7,32],['wizard',8,26],['sheriff',9,28],['farmer',5,16]], coins:560, bones:10, xp:150},
  {name:'The Capital', lvl:10,foes:[['robot',12,58],['knight',9,40],['knight',9,40],['wizard',9,26],['guard',8,30],['guard',8,30]], coins:1000, bones:20, xp:260},
];
const GOALS = [
  {txt:'Plant 3 crops',                 have:()=>S.stats.planted,  need:3,  coins:20},
  {txt:'Raise your first zombie',       have:()=>S.stats.raised,   need:1,  coins:25},
  {txt:'Overrun Pickleton',             have:()=>wins(0),          need:1,  coins:40},
  {txt:'Reach level 3',                 have:()=>S.level,          need:3,  coins:50},
  {txt:'Raise 8 zombies',               have:()=>S.stats.raised,   need:8,  coins:60},
  {txt:'Fight off a torch mob',         have:()=>S.stats.mobWins,  need:1,  coins:80, bones:2},
  {txt:'Overrun Mudbury',               have:()=>wins(2),          need:1,  coins:100},
  {txt:'Get a mutant zombie',           have:()=>S.stats.mutants,  need:1,  bones:3},
  {txt:'Reach level 6',                 have:()=>S.level,          need:6,  coins:150},
  {txt:'Overrun Fort Turnip',           have:()=>wins(4),          need:1,  coins:200},
  {txt:'Harvest 150 crops',             have:()=>S.stats.harvests, need:150, coins:250},
  {txt:'Overrun Castle Kale',           have:()=>wins(5),          need:1,  coins:350, bones:5},
  {txt:'Overrun The Capital',           have:()=>wins(6),          need:1,  coins:800, bones:10},
  {txt:'Overrun The Capital 3 times',   have:()=>wins(6),          need:3,  coins:1500, bones:20},
];
const xpNeed = l => 40 + (l-1)*50 + (l-1)*(l-1)*10;
const hordeCap = () => 6 + S.level;
const squadCap = () => 3 + Math.floor(S.level/2);
const PLOT_COST = [0,0,0,0,0,0,0,0, 60,90,130,180, 250,330,420,520, 650,800,1000,1250];
const WATER = 1.35;        // growth speed once watered
const CRAWL_HOME = 0.2;    // chance a fallen zombie survives
const MUTANT = 0.1;        // chance a harvested zombie is a mutant
const SERUM_COST = 6;
const witherWindow = s => Math.max(300, s.time*4);   // seconds a ripe crop lasts before it withers
// Soil feeds: one per grave per planting, on top of water. Each one does a different job, like the real thing.
// Unlocked by level; paid in coins (or a bone, for bone meal). `id` doubles as the art key. Keep ids stable: saves store them.
const FEEDS = [
  {id:'worm',     name:'Worm Castings', lvl:2, coins:8,  tip:'Rich, crumbly soil that holds water', fx:'Ripe crops last 3× as long before they wither. Zombies rise with +10% health.'},
  {id:'blood',    name:'Blood Meal',    lvl:3, coins:15, tip:'A fast hit of nitrogen',               fx:'Grows 60% faster, on top of water.'},
  {id:'bonemeal', name:'Bone Meal',     lvl:4, bones:1,  tip:'Phosphorus for roots and fruit',       fx:'Crops sell for 50% more. Zombies rise with +10% attack.'},
  {id:'guano',    name:'Bat Guano',     lvl:6, coins:40, tip:'The strong stuff',                     fx:'Crops have a 1 in 3 chance of a double harvest. Zombie seeds are 3× as likely to rise as mutants.'},
];
const feed = id => FEEDS.find(f=>f.id===id);
const BLOOD_SPEED=1.6, WORM_KEEP=3, BONE_SELL=1.5, GUANO_DOUBLE=1/3, GUANO_MUTANT=.3, FED_BOOST=1.1;

// ================= State =================
const KEY='graveacres.v1';
function fresh(){return {coins:50,bones:0,level:1,xp:0,plots:Array.from({length:20},(_,i)=>i<8?{}:null),horde:[],beaten:{},zid:1,goal:0,sound:true,musicVol:.6,sfxVol:.8,fast:false,
  stats:{harvests:0,raised:0,raids:0,wins:0,planted:0,mutants:0,mobWins:0,mobLosses:0,withered:0,fed:0,doubles:0}}}
let S; try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!Array.isArray(S.plots))S=fresh();
(function migrate(){
  const f=fresh();
  for(const k of Object.keys(f)) if(S[k]===undefined) S[k]=f[k];
  for(const k of Object.keys(f.stats)) if(S.stats[k]===undefined) S.stats[k]=0;
  while(S.plots.length<20)S.plots.push(null);
  S.plots=S.plots.map(p=>p&&p.seed&&!SEEDS.some(s=>s.id===p.seed)?{}:p);
  S.horde=(S.horde||[]).filter(z=>SEEDS.some(s=>s.id===z.s));
  for(const k in S.beaten) S.beaten[k]=+S.beaten[k]||1;   // old saves stored true/1
  if(S.goal===undefined) S.goal=0;
})();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
const seed = id => SEEDS.find(s=>s.id===id);
const wins = i => S.beaten[i]||0;
const $ = id => document.getElementById(id);
const mi = k => '<span class="mi">'+art(k)+'</span>';
const fmtN = n => n>=100000?Math.round(n/1000)+'k':n>=10000?(n/1000).toFixed(1)+'k':String(n);
const buzz = ms => {try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
const shuffle = a => {for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick = a => a[Math.floor(Math.random()*a.length)];
document.querySelectorAll('[data-art]').forEach(el=>el.innerHTML=art(el.dataset.art));
$('logo').innerHTML=art('hand');

// ================= Sound =================
// Everything is made by the phone's own sound chip (Web Audio), so there are no sound files to download.
// Two volume knobs: MG for music, SG for sound effects. S.sound is the master on/off switch.
let AC,MG,SG,NOISE,PIPE,PIPE2;
function audio(){
  if(AC)return AC;
  // iPhones mute web sound when the ring/silent switch is on, unless the page says it plays media like a video or song would
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  try{AC=new (window.AudioContext||window.webkitAudioContext)();MG=AC.createGain();SG=AC.createGain();
    // Everything passes through a filter that removes rumble too deep for phone speakers (it makes them buzz),
    // then a limiter that stops loud moments from crackling.
    const cut=AC.createBiquadFilter(),lim=AC.createDynamicsCompressor();cut.type='highpass';cut.frequency.value=85;cut.Q.value=.5;
    lim.threshold.value=-6;lim.knee.value=6;lim.ratio.value=12;lim.attack.value=.004;lim.release.value=.25;
    MG.connect(cut);SG.connect(cut);cut.connect(lim);lim.connect(AC.destination);
    // The organ pipe sound as one ready-made wave shape, so each note needs only one sound source (many at once made phones stutter)
    PIPE=AC.createPeriodicWave(new Float32Array(6),new Float32Array([0,1,.5,.22,.16,.05]));
    PIPE2=AC.createPeriodicWave(new Float32Array(8),new Float32Array([0,1,.5,.3,.16,.1,.03,.05]));
    NOISE=AC.createBuffer(1,AC.sampleRate*.2,AC.sampleRate);const d=NOISE.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;applyVol()}catch(e){AC=null}
  return AC;
}
function applyVol(){if(!AC)return;const t=AC.currentTime;MG.gain.cancelScheduledValues(t);SG.gain.cancelScheduledValues(t);MG.gain.setTargetAtTime(S.sound?S.musicVol:0,t,.03);SG.gain.setTargetAtTime(S.sound?S.sfxVol*1.25:0,t,.03)}   // glide to the new volume so sliders don't crackle
function tone(f,d=.09,type='square',v=.035,delay=0){
  if(!S.sound||!S.sfxVol||!audio())return;
  try{const t=AC.currentTime+delay;const o=AC.createOscillator(),g=AC.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+d+.006);g.gain.linearRampToValueAtTime(0,t+d+.02);o.connect(g);g.connect(SG);o.start(t);o.stop(t+d+.03)}catch(e){}   // fades in and out over a few thousandths of a second, so there is no click
}
// ---- Background music: "Midnight at Grave Acres", an original slow, ominous pipe-organ piece in D minor ----
// Written in the style of old organ music: a deep pedal note held under each bar, a held chord in the middle,
// and a tune on top with quick "mordent" flicks, a long diminished run and a tense ending that pulls back to the start.
// Notes are piano key numbers (69 = the A above middle C). Each bar is 16 steps.
const SONG={
  bpm:72,
  chords:[[38,[50,53,57]],[37,[52,55,57]],[34,[50,53,58]],[33,[49,52,57]],[31,[50,55,58]],[37,[52,55,58]],[33,[50,53,57]],[33,[49,52,55]]],   // [pedal note, held chord]
  lead:[   // [step, note, length in steps]
    [[0,81,1],[1,79,1],[2,81,6],[8,77,2],[10,76,2],[12,74,4]],
    [[0,76,1],[1,74,1],[2,76,6],[8,73,2],[10,76,2],[12,79,4]],
    [[0,77,6],[6,74,2],[8,70,4],[12,74,2],[14,77,2]],
    [[0,76,4],[4,73,4],[8,69,8]],
    [[0,79,1],[1,77,1],[2,79,6],[8,74,2],[10,70,2],[12,67,4]],
    [[0,82,2],[2,79,2],[4,76,2],[6,73,2],[8,70,2],[10,67,2],[12,64,2],[14,61,2]],
    [[0,62,4],[4,65,4],[8,69,4],[12,74,4]],
    [[0,73,6],[6,76,2],[8,79,4],[12,76,2],[14,73,2]],
  ],
};
const music={on:false,step:0,next:0,timer:0};
const hz = m => 440*Math.pow(2,(m-69)/12);
// One organ pipe sound: several pure tones stacked an octave or so apart (like pulling out organ stops),
// swelling in and dying away slowly. "bite" adds a thin buzzy edge so it still sounds like an arcade machine.
function organ(m,t,d,v,bite){
  const o=AC.createOscillator(),g=AC.createGain();o.setPeriodicWave(bite?PIPE2:PIPE);o.frequency.setValueAtTime(hz(m),t);
  g.gain.setValueAtTime(0,t);v*=.7;g.gain.linearRampToValueAtTime(v,t+.05);g.gain.setValueAtTime(v,Math.max(t+.06,t+d-.06));g.gain.linearRampToValueAtTime(0,t+d+.16);
  o.connect(g);g.connect(MG);o.start(t);o.stop(t+d+.2);
}
// A soft, deep thump, used as a slow heartbeat
function mThump(t,v){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(70,t+.16);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.24);g.gain.linearRampToValueAtTime(0,t+.26);o.connect(g);g.connect(MG);o.start(t);o.stop(t+.28)}
function musicStep(n,t){
  const st=60/SONG.bpm/4,bar=Math.floor(n/16)%8,i=n%16,[pedal,chord]=SONG.chords[bar];
  if(i===0){organ(pedal+12,t,st*15.5,.085);organ(pedal,t,st*15.5,.03);   // the bass sits an octave up where phone speakers can play it cleanly; the deep note underneath is kept quiet
    chord.forEach(m=>organ(m,t,st*15.5,.024))}                 // pedal note and chord held for the whole bar
  for(const [s,m,len] of SONG.lead[bar]) if(s===i){organ(m,t,st*len*.92,.042,1);organ(m,t+st*3,st*len*.8,.011);organ(m,t+st*6,st*len*.7,.005)}   // tune, with echoes like a big stone hall
  if(i===0)mThump(t,.07);if(i===3)mThump(t,.04);                                                    // heartbeat: lub-dub
}
function musicTick(){
  if(!music.on||!AC)return;
  if(!S.sound||!S.musicVol||document.hidden){music.next=0;return}                // silent: don't waste battery
  if(music.next<AC.currentTime+.03)music.next=AC.currentTime+.1;   // never start a note late: a late note starts with a click
  while(music.next<AC.currentTime+.45){musicStep(music.step++,music.next);music.next+=60/SONG.bpm/4}
}
// Phones only allow sound after a tap, so the music starts from the Play button on the title screen
function startMusic(){if(!audio())return;if(AC.state!=='running')AC.resume().catch(()=>{});if(music.on)return;music.on=true;music.step=0;music.timer=setInterval(musicTick,70)}
document.addEventListener('visibilitychange',()=>{if(!AC)return;if(document.hidden)AC.suspend();else if(music.on)AC.resume()});
// Phones can pause the sound on their own (a call, turning the screen, switching apps). iPhones call that
// "interrupted", not "suspended". Any tap wakes it back up, since phones only allow starting sound from a tap.
function wakeAudio(){if(AC&&AC.state!=='running'&&AC.state!=='closed'&&!document.hidden&&(music.on||S.sound))AC.resume().catch(()=>{})}
['pointerdown','touchend','keydown'].forEach(ev=>document.addEventListener(ev,wakeAudio,{passive:true}));
addEventListener('orientationchange',()=>setTimeout(wakeAudio,300));
// The sound controls, used on the title screen and in the menu
function soundUI(){const row=(label,k)=>'<label class="vol"><span>'+label+'</span><input type="range" min="0" max="100" step="5" data-vol="'+k+'" value="'+Math.round(S[k]*100)+'" aria-label="'+label+' volume"><output>'+Math.round(S[k]*100)+'%</output></label>';
  return '<div class="snd">'+row('Music','musicVol')+row('Sound effects','sfxVol')+'<button class="sndMute" style="width:100%"></button></div>'}
function bindSound(root){
  const mute=root.querySelector('.sndMute'),label=()=>{mute.textContent=S.sound?'All sound: On (tap to mute)':'All sound: Off (tap to turn on)';root.querySelector('.snd').classList.toggle('muted',!S.sound)};label();
  mute.onclick=()=>{S.sound=!S.sound;applyVol();save();label();sfx.plant()};
  root.querySelectorAll('input[data-vol]').forEach(inp=>{
    inp.oninput=()=>{S[inp.dataset.vol]=inp.value/100;inp.nextElementSibling.textContent=inp.value+'%';applyVol()};
    inp.onchange=()=>{save();if(inp.dataset.vol==='sfxVol')sfx.coin()};
  });
}
const sfx = {
  plant:()=>tone(420,.07,'triangle',.05),
  water:()=>{tone(900,.05,'sine',.04);tone(700,.06,'sine',.04,.05)},
  coin:()=>{tone(880,.06,'square',.03);tone(1320,.09,'square',.03,.06)},
  raise:()=>{tone(160,.12,'sawtooth',.04);tone(120,.16,'sawtooth',.04,.1)},
  hit:()=>tone(140+Math.random()*60,.05,'square',.025),
  win:()=>[523,659,784,1046].forEach((f,i)=>tone(f,.12,'square',.035,i*.1)),
  lose:()=>[392,330,262,196].forEach((f,i)=>tone(f,.14,'triangle',.05,i*.12)),
  bad:()=>tone(110,.25,'sawtooth',.05),
};

// ================= UI helpers =================
let tt; function toast(t){const el=$('toast');el.textContent=t;el.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('show'),2200)}
function floatAt(el,html){const r=el.getBoundingClientRect();const f=document.createElement('div');f.className='float';f.innerHTML=html;f.style.left=(r.left+r.width/2-24)+'px';f.style.top=(r.top)+'px';document.body.appendChild(f);setTimeout(()=>f.remove(),900)}
function fmt(s){s=Math.max(0,Math.ceil(s));return s>=60?Math.floor(s/60)+'m '+(s%60)+'s':s+'s'}
const clock = s => {s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
// --- 3D effects. Each one is skipped if the phone asks for reduced motion or can't animate this way.
const motionOK = () => !!document.body.animate && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function bump(el){if(!el)return;el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}
// A picture leaps off the spot toward the player, spins, and flies to a target (coins to the purse, zombies to the Horde tab)
function flyArt(key,from,to,o={}){
  if(!motionOK()||!from||!to)return o.done&&o.done();
  const a=from.getBoundingClientRect(),b=to.getBoundingClientRect(),sz=o.size||Math.min(a.width,a.height)*.7;
  const el=document.createElement('div');el.className='fly';el.innerHTML=art(key);
  el.style.cssText='width:'+sz+'px;height:'+sz+'px;left:'+(a.left+a.width/2-sz/2)+'px;top:'+(a.top+a.height/2-sz/2)+'px';
  document.body.appendChild(el);
  const dx=b.left+b.width/2-(a.left+a.width/2),dy=b.top+b.height/2-(a.top+a.height/2),spin=o.spin===undefined?360:o.spin,P='perspective(480px) ';
  el.animate([
    {transform:P+'translate3d(0,0,0) rotateY(0deg) scale(1)',opacity:1},
    {transform:P+'translate3d('+(o.dx||0)+'px,-44px,130px) rotateY('+spin+'deg) scale(1.1)',opacity:1,offset:.38,easing:'ease-in'},
    {transform:P+'translate3d('+dx+'px,'+dy+'px,0) rotateY('+spin*2+'deg) scale('+(o.end||.35)+')',opacity:.85}
  ],{duration:o.dur||680,delay:o.delay||0,easing:'ease-out',fill:'both'}).onfinish=()=>{el.remove();o.done&&o.done()};
}
// A harvested crop jumps up out of its bed toward the player and fades
function popArt(key,from){
  if(!motionOK()||!from)return;
  const a=from.getBoundingClientRect(),sz=Math.min(a.width,a.height)*.8;
  const el=document.createElement('div');el.className='fly';el.innerHTML=art(key);
  el.style.cssText='width:'+sz+'px;height:'+sz+'px;left:'+(a.left+a.width/2-sz/2)+'px;top:'+(a.top+a.height/2-sz/2)+'px';
  document.body.appendChild(el);
  el.animate([{transform:'perspective(480px) translate3d(0,0,0) rotateY(0deg)',opacity:1},{transform:'perspective(480px) translate3d(0,-64px,170px) rotateY(200deg)',opacity:0}],{duration:520,easing:'cubic-bezier(.2,.7,.4,1)',fill:'both'}).onfinish=()=>el.remove();
}
function coinsFrom(el,n){for(let i=0;i<n;i++)flyArt('coin',el,$('coins').parentNode,{size:24,delay:i*70,dx:(i-(n-1)/2)*26,end:.7,done:i===n-1?()=>bump($('coins').parentNode):null})}
let lvlT; function levelCard(lines){const el=$('lvlUp');el.innerHTML='<div class="card"><div class="st">'+art('star')+'</div><div><b>Level '+S.level+'!</b>'+lines.join('<br>')+'</div></div>';clearTimeout(lvlT);lvlT=setTimeout(()=>{el.innerHTML=''},3300)}
let sheetLock=false,sheetAt=0;
const TAP_GUARD=500;   // a pop-up ignores taps for this many thousandths of a second after it opens, so a fast double-tap can't press a button that just appeared under the finger
function openSheet(html,lock=false){$('sheetBody').innerHTML=html;if(!$('sheet').classList.contains('show'))sheetAt=performance.now();$('sheet').classList.add('show');sheetLock=lock}
function closeSheet(){$('sheet').classList.remove('show');sheetLock=false}
$('sheet').addEventListener('click',e=>{if(performance.now()-sheetAt<TAP_GUARD){e.stopImmediatePropagation();e.preventDefault()}},true);
$('sheet').onclick=e=>{if(e.target.id==='sheet'&&!sheetLock)closeSheet()};

function gainXP(n){
  S.xp+=n;
  while(S.xp>=xpNeed(S.level)){S.xp-=xpNeed(S.level);S.level++;const bonus=25*S.level;S.coins+=bonus;
    const un=SEEDS.filter(s=>s.lvl===S.level).map(s=>s.name);const towns=TOWNS.filter(t=>t.lvl===S.level).map(t=>t.name),feeds=FEEDS.filter(f=>f.lvl===S.level).map(f=>f.name);
    levelCard(['+'+bonus+' coins · squad size '+squadCap()].concat(un.length?['New seed: '+un.join(', ')]:[],feeds.length?['New soil feed: '+feeds.join(', ')+' (tap a watered grave)']:[],towns.length?['New town: '+towns.join(', ')]:[]));
    sfx.win();buzz([30,40,30]);}
}
function hud(){
  $('lvl').textContent=S.level;$('coins').textContent=fmtN(S.coins);$('bones').textContent=fmtN(S.bones);
  $('xp').style.width=(100*S.xp/xpNeed(S.level))+'%';
  [['coins',S.coins],['bones',S.bones],['lvl',S.level]].forEach(([id,v])=>{if(hudSeen[id]!==undefined&&hudSeen[id]!==v)bump($(id).parentNode);hudSeen[id]=v});
}
const hudSeen={};

// ================= Farm =================
const rate = p => (p.w?WATER:1)*(p.f==='blood'?BLOOD_SPEED:1);
const keepFor = p => witherWindow(seed(p.seed))*(p.f==='worm'?WORM_KEEP:1);   // how long a ripe crop in this grave lasts
const elapsed = p => (Date.now()-p.t)/1000*rate(p);
const readyAt = p => p.t + seed(p.seed).time/rate(p)*1000;
function plotState(p){
  if(!p||!p.seed)return 'empty';
  const s=seed(p.seed);
  if(elapsed(p)<s.time)return 'grow';
  if(s.type==='crop'&&Date.now()>readyAt(p)+keepFor(p)*1000)return 'withered';
  return 'ready';
}
const progress = p => Math.min(1,elapsed(p)/seed(p.seed).time);
const remaining = p => (seed(p.seed).time-elapsed(p))/rate(p);
const witherLeft = p => (readyAt(p)+keepFor(p)*1000-Date.now())/1000;
// Change how fast a grave grows without losing the progress it has made
function regrow(p,change){const done=elapsed(p);change();p.t=Date.now()-done/rate(p)*1000}
const nextLockedIndex = () => S.plots.findIndex(p=>p===null);

// The fence picture is handed to the CSS as a background (the back fence and the title screen use it)
document.documentElement.style.setProperty('--fence','url("data:image/svg+xml,'+encodeURIComponent(art('fence').replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"'))+'")');
// Which headstone each grave keeps: carved stone, weathered wood, and three gargoyles. No crosses.
const HEADSTONES=['stone0','wood2','stone2','garg0','wood0','stone0','wood2','stone2','stone2','wood0','garg1','stone0','wood0','stone2','stone0','wood2','stone0','garg0','wood2','stone2'];
function headstone(i){
  const k=HEADSTONES[i%HEADSTONES.length],a=art(k),wood=k.startsWith('wood');
  return '<span class="hs'+(wood?' wood':'')+'"'+(wood?' style="--d:-'+((i*1.7)%6.5).toFixed(1)+'s"':'')+'><i>'+a+'</i><i>'+a+'</i>'+a+'</span>';
}
function renderField(){
  const f=$('field');
  if(f.children.length!==20){f.innerHTML='';for(let i=0;i<20;i++){const d=document.createElement('button');d.className='plot';d.onclick=()=>tapPlot(i,d);f.appendChild(d)}}
  const nl=nextLockedIndex();
  S.plots.forEach((p,i)=>{
    const d=f.children[i];let key,html,cls='plot',label,grow=null;
    const hs=headstone(i);   // every grave keeps its own headstone
    if(p===null){
      cls='plot locked';const wd='<span class="wd">'+art('weeds')+'</span><span class="wd b">'+art('weeds')+'</span>';
      if(i===nl){key='lock';html='<div class="art">'+art('lock')+'</div>'+mi('coin')+' '+PLOT_COST[i];label='Overgrown plot, costs '+PLOT_COST[i]+' coins to clear';}
      else{key='lock2';html=wd;label='Overgrown plot';}
    }else{
      const st=plotState(p);
      if(st==='empty'){cls='plot empty';key='empty';html=hs+'<span class="plus" aria-hidden="true">+</span>';label='Open grave, tap to plant';}
      else{
        const s=seed(p.seed);
        if(st==='withered'){cls='plot wither';key='wilt';html=hs+'<div class="art">'+art('wilt')+'</div>';label='Withered '+s.name+', tap to clear';}
        else if(st==='ready'){
          const warn=s.type==='crop'&&witherLeft(p)<keepFor(p)*.25;
          cls='plot '+(warn?'warn':'ready');key=cls+s.id;html=hs+'<div class="art">'+art(s.id)+'</div>';label=s.name+' ready to harvest'+(warn?', about to wither':'');}
        else{
          const pr=progress(p);const stage=s.type==='zom'?(pr<.5?'dirt':'hand'):(pr<.5?'sprout':'sprout2');
          const fd=feed(p.f);key='g-'+s.id+'-'+stage+'-'+(p.w?1:0)+(fd?fd.id:'');grow=[pr,clock(remaining(p))];
          if(d.dataset.k==='empty')cls='plot fresh';   // just planted: the headstone thumps down
          html=hs+'<div class="art">'+art(stage)+'</div><span class="wet'+(p.w?'':' dry')+'">'+art('drop')+'</span>'+(fd?'<span class="feed">'+art(fd.id)+'</span>':'')+'<span class="tm"></span><div class="bar"><div style="width:'+(pr*100)+'%"></div></div>';
          label=s.name+' growing, '+fmt(remaining(p))+' left'+(fd?', fed with '+fd.name:'')+(p.w?(S.level>=FEEDS[0].lvl?', tap to feed':''):', tap to water');
        }
      }
    }
    // Only rebuild a plot when what's in it changes; the bar and countdown are updated in place
    if(d.dataset.k!==key){d.dataset.k=key;d.className=cls;d.innerHTML=html}
    if(grow){d.querySelector('.bar>div').style.width=(grow[0]*100)+'%';const tm=d.querySelector('.tm');if(tm.textContent!==grow[1])tm.textContent=grow[1]}
    if(d.getAttribute('aria-label')!==label)d.setAttribute('aria-label',label);
  });
  const readyN=S.plots.filter(p=>plotState(p)==='ready').length, wiltN=S.plots.filter(p=>plotState(p)==='withered').length;
  const hb=$('harvestAll');hb.disabled=!readyN&&!wiltN;
  hb.textContent=readyN?'Harvest all ('+readyN+')':wiltN?'Clear withered ('+wiltN+')':'Harvest all';
  const nb=$('nbFarm');nb.hidden=!readyN;nb.textContent=readyN;
}

// ================= Zoom: pinch, drag, the magnifier buttons, or ctrl + mouse wheel =================
// Zooming re-draws the graveyard bigger (CSS zoom on #zoom), so crops stay sharp and the 3D look is unchanged.
// #fieldWrap keeps its normal size on the page and becomes a window you drag around in.
// "Local" points are spots on the normal-size graveyard, measured from the top of the space above it (where the fence and tree stand).
const ZMAX=3,Z={s:1},zWrap=$('fieldWrap'),zEl=$('zoom');
const zTop=()=>parseFloat(getComputedStyle(zWrap).marginTop)||0;
const zOn=()=>zWrap.classList.contains('zoomed');
function zFrame(){const r=zWrap.getBoundingClientRect();return zOn()?{l:r.left,t:r.top}:{l:r.left,t:r.top-zTop()}}
function zLocal(fx,fy){const f=zFrame();return [(fx-f.l+zWrap.scrollLeft)/Z.s,(fy-f.t+zWrap.scrollTop)/Z.s]}
// Turn #fieldWrap into a window: fold the space above the yard (where the fence and tree stand) into it, pin the yard to its normal width, and clip
function zWindow(on){
  if(on===zOn())return;
  if(on){
    const M=zTop(),H=zWrap.offsetHeight,top0=zWrap.getBoundingClientRect().top-M;
    zWrap.style.marginTop='0px';zWrap.style.height=(M+H)+'px';zEl.style.width=zWrap.offsetWidth+'px';zEl.style.marginTop=M+'px';zWrap.classList.add('zoomed');
    const shift=zWrap.getBoundingClientRect().top-top0;if(Math.abs(shift)>.5)zWrap.style.marginTop=(-shift)+'px';   // upright, the goal box's bottom margin stops overlapping ours, so take it back out
  }else{zEl.style.zoom=zEl.style.width=zEl.style.marginTop=zWrap.style.marginTop=zWrap.style.height='';zWrap.classList.remove('zoomed');zWrap.scrollLeft=zWrap.scrollTop=0}
}
// Show the graveyard at scale s with local spot (ux,uy) under screen point (fx,fy)
function zoomAt(s,ux,uy,fx,fy){
  s=Math.min(ZMAX,Math.max(1,s));if(s<1.01)s=1;
  const f=zFrame();Z.s=s;
  if(s===1)zWindow(false);
  else{zWindow(true);zEl.style.zoom=s;zWrap.scrollLeft=ux*s-(fx-f.l);zWrap.scrollTop=uy*s-(fy-f.t)}   // the window can't slide past the edges
  $('zoomOut').disabled=s===1;$('zoomIn').disabled=s>=ZMAX;
}
function zoomTo(s,fx,fy){const [ux,uy]=zLocal(fx,fy);zoomAt(s,ux,uy,fx,fy)}
const zMid=()=>{const f=zFrame();return [f.l+zWrap.offsetWidth/2,f.t+(zOn()?zWrap.offsetHeight:zWrap.offsetHeight+zTop())/2]};
$('zoomIn').onclick=()=>zoomTo(Z.s*1.6,...zMid());
$('zoomOut').onclick=()=>{const s=Z.s/1.6;zoomTo(s<1.15?1:s,...zMid())};
// Fingers: two pinch, one drags once zoomed in. A drag or pinch never counts as a tap on a grave.
// While the fingers move, the picture is only stretched (quick for the phone); it is redrawn sharp at the new size when they let go.
const zPts=new Map();let zG=null,zNoClick=false,zRaf=0,zJob=null;
const zLater=fn=>{zJob=fn;if(!zRaf)zRaf=requestAnimationFrame(()=>{zRaf=0;const j=zJob;zJob=null;j&&j()})};   // at most one update per screen frame
function zCommit(){   // fingers lifted from a pinch: swap the stretched picture for a sharp one at the same size and spot
  const g=zG;zJob=null;
  if(g.k!==1)zEl.style.transform='scale('+g.k.toFixed(4)+')';   // in case the last stretch hadn't been drawn yet
  // the sharp redraw can land a few pixels off the stretched picture, so line it up again on the grave nearest the fingers
  const c=e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};
  const ref=[...$('field').children].map(e=>[e,c(e)]).sort((x,y)=>Math.hypot(x[1][0]-g.m[0],x[1][1]-g.m[1])-Math.hypot(y[1][0]-g.m[0],y[1][1]-g.m[1]))[0];
  zEl.style.transform=zEl.style.transformOrigin=zEl.style.willChange='';
  let s=g.s*g.k;if(s<1.08)s=1;   // let go almost all the way out: snap back to normal
  zoomAt(s,g.u[0],g.u[1],g.m[0],g.m[1]);
  if(s>1&&ref){const now=c(ref[0]);zWrap.scrollLeft+=now[0]-ref[1][0];zWrap.scrollTop+=now[1]-ref[1][1]}
}
function zBegin(){   // (re)start the gesture from where the fingers are right now
  if(zG&&zG.pinch&&zPts.size<2){zCommit();zG=null}
  const p=[...zPts.values()];
  if(p.length>=2){
    if(zG&&zG.pinch)return;   // a third finger doesn't restart the pinch
    const [a,b]=p,mx=(a.x+b.x)/2,my=(a.y+b.y)/2,u=zLocal(mx,my);zWindow(true);
    const r=zEl.getBoundingClientRect();
    zEl.style.willChange='transform';zEl.style.transformOrigin=(100*(mx-r.left)/r.width).toFixed(3)+'% '+(100*(my-r.top)/r.height).toFixed(3)+'%';
    zG={pinch:true,d:Math.hypot(a.x-b.x,a.y-b.y)||1,s:Z.s,u,m:[mx,my],k:1};zNoClick=true;
  }else zG=p.length?{pinch:false,px:p[0].x,py:p[0].y,sl:zWrap.scrollLeft,st:zWrap.scrollTop,moved:false}:null;
}
zWrap.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  if(!zPts.size)zNoClick=false;
  zPts.set(e.pointerId,{x:e.clientX,y:e.clientY});zBegin();
});
addEventListener('pointermove',e=>{
  const pt=zPts.get(e.pointerId);if(!pt||!zG)return;pt.x=e.clientX;pt.y=e.clientY;
  if(zG.pinch){
    const [a,b]=[...zPts.values()],g=zG;if(!b)return;
    g.k=Math.min(ZMAX,Math.max(1,g.s*Math.hypot(a.x-b.x,a.y-b.y)/g.d))/g.s;
    zLater(()=>{if(zG===g)zEl.style.transform='scale('+g.k.toFixed(4)+')'});
  }else if(Z.s>1){
    const dx=pt.x-zG.px,dy=pt.y-zG.py;
    if(!zG.moved&&Math.hypot(dx,dy)>8){zG.moved=true;zNoClick=true}
    if(zG.moved){zWrap.scrollLeft=zG.sl-dx;zWrap.scrollTop=zG.st-dy}
  }
});
const zEnd=e=>{if(zPts.delete(e.pointerId))zBegin()};
addEventListener('pointerup',zEnd);addEventListener('pointercancel',zEnd);
zWrap.addEventListener('click',e=>{if(zNoClick){e.stopPropagation();e.preventDefault();zNoClick=false}},true);
zWrap.addEventListener('wheel',e=>{
  if(e.ctrlKey){e.preventDefault();const s=Z.s*Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*.01),x=e.clientX,y=e.clientY;zLater(()=>zoomTo(s,x,y))}   // trackpad pinch, or ctrl + wheel
  else if(Z.s>1){e.preventDefault();zWrap.scrollLeft+=e.deltaX;zWrap.scrollTop+=e.deltaY}
},{passive:false});
['gesturestart','gesturechange'].forEach(ev=>zWrap.addEventListener(ev,e=>e.preventDefault()));   // iPhones: pinching the graveyard zooms the graveyard, not the whole page
// Turning the phone changes the layout, so start again from normal. (The address bar sliding away also counts as a resize; that one is ignored.)
addEventListener('resize',()=>{if(zOn()&&Math.abs(zWrap.offsetWidth-parseFloat(zEl.style.width))>1){if(zG&&zG.pinch){zEl.style.transform=zEl.style.transformOrigin=zEl.style.willChange='';zG=null;zPts.clear()}zoomAt(1,0,0,0,0)}});
zoomAt(1,0,0,0,0);

function tapPlot(i,el){
  const p=S.plots[i];
  if(p===null){
    if(i!==nextLockedIndex())return toast('Clear the plot with the lock first');
    const c=PLOT_COST[i];
    if(S.coins<c)return toast('You need '+c+' coins to clear this plot ('+(c-S.coins)+' more)');
    S.coins-=c;S.plots[i]={};floatAt(el,'-'+c+mi('coin'));sfx.plant();buzz(15);save();return refresh();
  }
  const st=plotState(p);
  if(st==='empty'){if(justDug.i===i&&performance.now()-justDug.t<350)return;return seedPicker(i)}   // a second quick tap on a grave you just harvested does nothing
  if(st==='withered'){S.plots[i]={};toast('Cleared the withered '+seed(p.seed).name);sfx.plant();save();return refresh()}
  if(st==='grow'){
    if(justDug.i===i&&performance.now()-justDug.t<350)return;   // a quick double-tap waters once and stops there
    if(p.w){if(S.level>=FEEDS[0].lvl)return tendSheet(i);return toast(seed(p.seed).name+': '+fmt(remaining(p))+' left')}
    regrow(p,()=>{p.w=1});justDug={i,t:performance.now()};
    floatAt(el,mi('drop'));sfx.water();buzz(10);save();return refresh();
  }
  harvest(i,el,false);save();refresh();
}

function harvest(i,el,quiet){
  const p=S.plots[i];const s=seed(p.seed);
  if(s.type==='crop'){
    const dbl=p.f==='guano'&&Math.random()<GUANO_DOUBLE,n=dbl?2:1,coins=Math.round(s.sell*(p.f==='bonemeal'?BONE_SELL:1))*n;
    S.coins+=coins;gainXP(s.xp*n);S.stats.harvests++;if(dbl)S.stats.doubles++;
    if(el){floatAt(el,(dbl?'×2 ':'')+'+'+coins+mi('coin'));popArt(s.id,el);coinsFrom(el,quiet?1:Math.min(5,n+Math.floor(coins/60)))}
    if(!quiet){sfx.coin();if(dbl)toast('Double harvest! The bat guano paid off: +'+coins+' coins')}
  }
  else{
    if(S.horde.length>=hordeCap()){if(!quiet){toast('Your horde is full ('+hordeCap()+'). Raid a town or release a zombie.');sfx.bad()}return false}
    const mut=Math.random()<(p.f==='guano'?GUANO_MUTANT:MUTANT);   // worm- and bone-fed zombies keep their boost (f) in the horde
    S.horde.push(Object.assign({id:S.zid++,s:s.id,mut},p.f==='worm'||p.f==='bonemeal'?{f:p.f}:{}));gainXP(s.xp);S.stats.raised++;if(mut)S.stats.mutants++;
    if(el){floatAt(el,mut?mi('sparkle')+'Mutant!':'+1 '+mi(s.id));const tab=document.querySelector('nav button[data-v=horde]');flyArt(s.id,el,tab,{spin:180,dur:780,done:()=>bump(tab)})}
    if(!quiet){sfx.raise();if(mut)toast('A mutant '+s.name+' rose from the dirt! +50% stats')}
  }
  S.plots[i]={};buzz(12);if(!quiet)justDug={i,t:performance.now()};return true;
}
let justDug={i:-1,t:0};

// ---- Tending a growing grave: water and soil feeds ----
const feedCost = f => f.bones?mi('bone')+' '+f.bones:mi('coin')+' '+f.coins;
const canPay = f => f.bones?S.bones>=f.bones:S.coins>=f.coins;
function tendSheet(i){
  const p=S.plots[i];if(!p||plotState(p)!=='grow')return;
  const s=seed(p.seed),fd=feed(p.f);
  const row=(icon,name,body,btn)=>'<div class="row'+(btn.lock?' lock':'')+'"><div class="em">'+art(icon)+'</div><div class="info"><b>'+name+'</b>'+body+'</div>'+btn.html+'</div>';
  openSheet('<h3>'+mi(s.id)+'Tend this '+s.name+'</h3>'+
    '<p style="margin:0 0 8px">Ready in <b style="color:var(--ink)">'+fmt(remaining(p))+'</b>. Each grave takes water once and one soil feed per planting.</p>'+
    row('drop','Water','Grows 35% faster. Free.',{html:'<button disabled>'+(p.w?'Watered':'Water')+'</button>'})+
    '<h4>Soil feeds'+(fd?' · this grave has '+fd.name:'')+'</h4>'+
    FEEDS.map(f=>{const lock=S.level<f.lvl,mine=fd&&fd.id===f.id;
      return row(f.id,f.name,(lock?'Unlocks at level '+f.lvl:f.tip+'. '+f.fx),{lock,
        html:'<button class="'+(mine?'':'gold')+'" '+(lock||fd||!canPay(f)?'disabled':'')+' onclick="feedGrave('+i+',\''+f.id+'\')">'+(mine?'Fed':feedCost(f))+'</button>'})}).join('')+
    '<button style="width:100%;margin-top:4px" onclick="closeSheet()">Done</button>');
}
function feedGrave(i,id){
  const p=S.plots[i],f=feed(id);if(!p||!f||p.f||S.level<f.lvl||!canPay(f)||plotState(p)!=='grow')return;
  if(f.bones)S.bones-=f.bones;else S.coins-=f.coins;
  regrow(p,()=>{p.f=id});S.stats.fed++;
  closeSheet();const el=$('field').children[i];if(el)floatAt(el,mi(id));sfx.plant();buzz(10);toast(f.name+' worked into the soil');save();refresh();
}
$('harvestAll').onclick=()=>{
  let n=0,blocked=0,cleared=0;const f=$('field');
  S.plots.forEach((p,i)=>{const st=plotState(p);if(st==='ready'){if(harvest(i,f.children[i],true))n++;else blocked++}else if(st==='withered'){S.plots[i]={};cleared++}});
  if(n)sfx.coin();
  const parts=[];if(n)parts.push('Harvested '+n);if(cleared)parts.push('cleared '+cleared+' withered');if(blocked)parts.push(blocked+' zombie'+(blocked>1?'s':'')+' left in the ground (horde full)');
  if(parts.length)toast(parts.join(' · '));
  save();refresh();
};

function seedPicker(i){
  const empties=S.plots.filter(p=>p&&!p.seed).length;
  const rows=['crop','zom'].map(t=>'<h4>'+(t==='crop'?'Crops — sell for coins (harvest before they wither)':'Zombie seeds — grow your horde')+'</h4>'+
    SEEDS.filter(s=>s.type===t).map(s=>{
      const lock=S.level<s.lvl;const afford=S.coins>=s.cost;
      return '<div class="row'+(lock?' lock':'')+'"><div class="em">'+art(s.id)+'</div><div class="info"><b>'+s.name+'</b>'+
        (lock?'Unlocks at level '+s.lvl:fmt(s.time)+(s.type==='crop'?' · sells for '+s.sell+' · profit +'+(s.sell-s.cost)+'<br>Withers '+fmt(witherWindow(s))+' after ripening':' · attack '+s.atk+' · health '+s.hp+'<br><span class="ab">'+s.abName+'</span> '+s.abTxt))+
        (!lock&&empties>1&&S.coins>=s.cost*2?'<br><button class="mini" onclick="plantAll(\''+s.id+'\')">Plant '+Math.min(empties,Math.floor(S.coins/s.cost))+' at once · '+Math.min(empties,Math.floor(S.coins/s.cost))*s.cost+' coins</button>':'')+
        '</div><button '+(lock||!afford?'disabled':'')+' onclick="plant('+i+',\''+s.id+'\')">'+mi('coin')+' '+s.cost+'</button></div>'}).join('')).join('');
  openSheet('<h3>'+mi('sprout')+'Plant in this grave</h3>'+rows);
}
function plant(i,id){
  const s=seed(id);if(S.coins<s.cost)return;
  S.coins-=s.cost;S.plots[i]={seed:id,t:Date.now()};S.stats.planted++;closeSheet();sfx.plant();buzz(10);save();refresh();
}
function plantAll(id){
  const s=seed(id);let n=0;
  S.plots.forEach((p,i)=>{if(p&&!p.seed&&S.coins>=s.cost){S.coins-=s.cost;S.plots[i]={seed:id,t:Date.now()};n++}});
  S.stats.planted+=n;closeSheet();sfx.plant();toast('Planted '+n+' '+s.name+(n>1?'s':''));save();refresh();
}

// ================= Goals =================
function renderGoal(){
  const g=GOALS[S.goal];const el=$('goal');
  if(!g){el.innerHTML='<div class="em">'+art('trophy')+'</div><div><b>All goals complete!</b>Every repeat raid makes towns tougher — how far can you push?</div>';return}
  const have=Math.min(g.have(),g.need);const done=have>=g.need;
  const reward=[g.coins?g.coins+' coins':'',g.bones?g.bones+' bones':''].filter(Boolean).join(' + ');
  el.innerHTML='<div class="em">'+art('trophy')+'</div><div style="flex:1"><b>Goal '+(S.goal+1)+': '+g.txt+'</b>Reward: '+reward+(g.need>1?' · '+have+' / '+g.need:'')+
    '<div class="gbar"><div style="width:'+(100*have/g.need)+'%"></div></div></div>'+(done?'<button class="gold" onclick="claimGoal()">Claim</button>':'');
}
function claimGoal(){
  const g=GOALS[S.goal];if(!g||g.have()<g.need)return;
  S.coins+=g.coins||0;S.bones+=g.bones||0;S.goal++;sfx.win();buzz([20,30,20]);
  toast('Goal complete! +'+[g.coins?g.coins+' coins':'',g.bones?g.bones+' bones':''].filter(Boolean).join(' + '));save();refresh();
}

// ================= Horde =================
const n1 = n => String(Math.round(n*10)/10);   // 5.5, but 6 rather than 6.0
// Bone meal's +10% attack stays exact: rounding 5.5 up to 6 would make it +20%
function zStats(z){const s=seed(z.s);const m=z.mut?1.5:1;return{atk:Math.round(s.atk*m)*(z.f==='bonemeal'?FED_BOOST:1),hp:Math.round(s.hp*m*(z.f==='worm'?FED_BOOST:1)),name:s.name,ab:s.ab,abName:s.abName}}
function unitPower(atk,hp,ab){ab=ab||{};return atk*2*(1+(ab.quick||0))*(1+(ab.crit||0))*(ab.cleave?1.6:1)+hp/2*(1+(ab.armor||0)*.18)+(ab.drain?atk*.6:0)+(ab.stun?atk*.8:0)+(ab.heal?ab.heal*1.2:0)+(ab.rally?3:0)+(ab.shield?atk*.8+2:0)+(ab.backup?12:0)+(ab.taunt?4:0)}
const zPower = z => {const s=zStats(z);return unitPower(s.atk,s.hp,s.ab)};
const power = list => list.reduce((a,z)=>a+zPower(z),0);
const strongest = n => [...S.horde].sort((a,b)=>zPower(b)-zPower(a)).slice(0,n);
function renderHorde(){
  $('hordeInfo').innerHTML='Horde: <b style="color:var(--ink)">'+S.horde.length+' / '+hordeCap()+'</b> · Raid squad: up to <b style="color:var(--ink)">'+squadCap()+'</b><br>Tap a zombie to see what it does, or to release it for coins. Glowing ones are mutants.';
  const sorted=[...S.horde].sort((a,b)=>zPower(b)-zPower(a));
  $('hordeList').innerHTML=sorted.length?sorted.map(z=>{const st=zStats(z);
    return '<div class="zcard'+(z.mut?' mut':'')+'" onclick="releaseZ('+z.id+')">'+(z.mut?'<span class="badge">'+art('sparkle')+'</span>':'')+'<div class="e">'+art(z.s)+'</div>'+st.name+'<br><small style="color:var(--muted)">atk '+n1(st.atk)+' · hp '+st.hp+'</small>'+(st.ab?'<br><span class="ab">'+st.abName+'</span>':'')+'</div>'}).join('')
    :'<div class="hint" style="grid-column:1/-1">No zombies yet. Plant a Shambler on the Harvest tab!</div>';
  const plain=S.horde.filter(z=>!z.mut);
  $('serumWrap').innerHTML='<div class="row" style="margin-top:12px"><div class="em">'+art('flask')+'</div><div class="info"><b>Mutation Serum</b>Turns a random regular zombie into a mutant (+50% stats). Earn bones from raids and mobs.</div><button class="gold" '+(S.bones<SERUM_COST||!plain.length?'disabled':'')+' onclick="serum()">'+mi('bone')+' '+SERUM_COST+'</button></div>';
}
function releaseZ(id){
  const z=S.horde.find(z=>z.id===id);if(!z)return;const st=zStats(z);const val=seed(z.s).sell*(z.mut?2:1);
  const sd=seed(z.s);
  openSheet('<h3>'+mi(z.s)+st.name+(z.mut?' (mutant)':'')+'</h3>'+
    '<div class="stats"><div><b>'+n1(st.atk)+'</b>attack</div><div><b>'+st.hp+'</b>health</div></div>'+
    '<p style="margin:6px 0"><span class="ab">'+sd.abName+'</span> '+sd.abTxt+(z.mut?'<br>'+mi('sparkle')+' Mutant: +50% attack and health.':'')+(z.f==='bonemeal'?'<br>'+mi('bonemeal')+' Raised on bone meal: +10% attack.':z.f==='worm'?'<br>'+mi('worm')+' Raised in worm castings: +10% health.':'')+'</p>'+
    '<p style="margin:6px 0">You can release this zombie back into the soil for '+val+' coins.</p>'+
    '<div class="toolbar"><button onclick="closeSheet()">Keep</button><button class="gold" onclick="doRelease('+id+','+val+')">Release</button></div>');
}
function doRelease(id,val){S.horde=S.horde.filter(z=>z.id!==id);S.coins+=val;closeSheet();sfx.coin();save();refresh()}
function serum(){const plain=S.horde.filter(z=>!z.mut);if(S.bones<SERUM_COST||!plain.length)return;const z=pick(plain);z.mut=true;S.bones-=SERUM_COST;S.stats.mutants++;toast('Your '+seed(z.s).name+' mutated!');sfx.win();buzz([20,30,20]);save();refresh()}

// ================= Battle engine =================
const alive = u => u.hp>0;
function makeZ(z,i){const s=zStats(z);return{side:'m',idx:i,k:z.s,atk:s.atk,hp:s.hp,max:s.hp,zid:z.id,name:s.name,ab:s.ab||{},mut:z.mut}}
function makeFoe(f,i,mult=1){const d=FOES[f[0]];const hp=Math.round(f[2]*mult);return{side:'f',idx:i,k:f[0],atk:Math.round(f[1]*mult),hp,max:hp,name:d.name,ab:d.ab||{},scale:mult}}
function simulate(mine,foes){
  const steps=[];const snap=()=>[mine.map(u=>u.hp),foes.map(u=>u.hp)];
  const rec=(actor,target,text,kind)=>steps.push({a:actor&&[actor.side,actor.idx],t:target&&[target.side,target.idx],text,kind,hp:snap()});
  let rounds=0;
  while(mine.some(alive)&&foes.some(alive)&&rounds++<200){
    const order=shuffle([...mine.filter(alive),...foes.filter(alive)]);
    for(const a of order){
      if(!alive(a))continue;
      const us=a.side==='m'?mine:foes, them=a.side==='m'?foes:mine;
      if(!them.some(alive))break;
      if(a.stunned){a.stunned=false;rec(a,null,a.name+' is wrapped up and loses a turn','stun');continue}
      const ab=a.ab;
      if(ab.heal){const hurt=us.filter(u=>alive(u)&&u.hp<u.max*.6).sort((x,y)=>x.hp/x.max-y.hp/y.max)[0];
        if(hurt&&Math.random()<.6){const h=Math.min(ab.heal,hurt.max-hurt.hp);hurt.hp+=h;rec(a,hurt,a.name+' heals '+hurt.name+' for '+h,'heal');continue}}
      const swings=1+(ab.quick&&Math.random()<ab.quick?1:0);
      for(let s=0;s<swings;s++){
        const live=them.filter(alive);if(!live.length)break;
        let targets=ab.cleave?shuffle(live).slice(0,2):[pick(live)];
        if(!ab.cleave){const tank=live.find(u=>u.ab.taunt&&u!==targets[0]&&Math.random()<u.ab.taunt);if(tank){targets=[tank];rec(tank,null,tank.name+' steps in front to take the hit','info')}}
        for(const t of targets){
          if(t.ab.shield&&!t.blocked){t.blocked=true;rec(a,t,a.name+' swings at '+t.name+' — blocked by a hay bale!','block');continue}
          const crit=Math.random()<(ab.crit||.08);
          let dmg=Math.max(1,Math.round(a.atk*(.75+Math.random()*.5))*(crit?2:1)-(t.ab.armor||0));
          const wasAbove=t.hp>t.max/2;
          t.hp-=dmg;
          let txt=a.name+(s?' strikes again —':' hits')+' '+t.name+' for '+dmg+(crit?' (critical!)':'');
          if(ab.drain){const h=Math.min(Math.ceil(dmg*ab.drain),a.max-a.hp);if(h>0){a.hp+=h;txt+=', drains '+h}}
          if(ab.stun&&t.hp>0&&Math.random()<ab.stun){t.stunned=true;txt+=' and wraps them up'}
          if(t.hp<=0)txt+=' — down!';
          rec(a,t,txt,'hit');
          const tside=t.side==='m'?mine:foes;
          if(t.hp<=0&&t.ab.rally){tside.filter(alive).forEach(u=>u.atk+=t.ab.rally);if(tside.some(alive))rec(t,null,'The '+t.name+"'s rallying cry gives the others +"+t.ab.rally+' attack!','info')}
          if(t.hp>0&&wasAbove&&t.hp<=t.max/2&&t.ab.backup&&!t.called){t.called=true;
            const m=t.scale||1;const hp=Math.round(8*m);
            const d={side:t.side,idx:tside.length,k:'dog',atk:Math.round(2*m),hp,max:hp,name:'Guard Dog',ab:FOES.dog.ab,summoned:true};tside.push(d);
            rec(t,d,t.name+' blows a whistle — a Guard Dog joins the fight!','info')}
        }
      }
    }
  }
  return {win:!foes.some(alive)&&mine.some(alive),steps};
}
function settleLosses(mine){
  const fallen=mine.filter(u=>!alive(u));let crawled=0;
  const lost=fallen.filter(()=>{if(Math.random()<CRAWL_HOME){crawled++;return false}return true}).map(u=>u.zid);
  S.horde=S.horde.filter(z=>!lost.includes(z.id));
  return {lost:lost.length,crawled};
}

// ================= Raids =================
let fighting=false,battleOpen=false;   // battleOpen: the battlefield (or its result card) is on screen and stays until the player leaves it
const townMult = i => 1+.2*Math.min(wins(i),10);
const foePower = (t,i) => t.foes.reduce((a,f)=>a+unitPower(f[1]*townMult(i),f[2]*townMult(i),FOES[f[0]].ab),0);
const loot = (t,i) => wins(i)?{coins:Math.round(t.coins*.6*(1+.1*wins(i))),bones:Math.ceil(t.bones/2),xp:Math.round(t.xp*.5)}:{coins:t.coins,bones:t.bones,xp:t.xp};
function odds(r){return r>=1.5?['Easy','#7bd36b','#132']:r>=1.15?['Fair','#c9e86b','#132']:r>=.9?['Risky','#ffcf4a','#321']:['Deadly','#ff6b6b','#300']}
function renderRaid(){
  if(fighting||battleOpen)return;
  $('raidPick').style.display='';$('battle').style.display='none';
  const best=power(strongest(squadCap()));
  $('raidPick').innerHTML='<div class="hint">Best squad power: <b style="color:var(--ink)">'+Math.round(best)+'</b> · Squad size: <b style="color:var(--ink)">'+squadCap()+'</b><br>'+(S.horde.length?'Fallen zombies are usually lost. Towns rebuild stronger every time you overrun them.':'<b style="color:var(--gold)">You have no zombies yet.</b> Plant a zombie seed on the Harvest tab, dig it up when it is ready, then come back to raid.')+'</div>'+
    mobRow()+
    TOWNS.map((t,i)=>{
      const lock=S.level<t.lvl||(i>0&&!wins(i-1));const fp=foePower(t,i);const o=odds(best/fp);const L=loot(t,i);
      return '<div class="row'+(lock?' lock':'')+'"><div class="em">'+art(wins(i)?'ruin':'house')+'</div><div class="info"><b>'+t.name+(wins(i)?' <small style="color:var(--muted)">· rebuilt ×'+wins(i)+'</small>':'')+'</b>'+
        (lock?(S.level<t.lvl?'Reach level '+t.lvl:'Overrun '+TOWNS[i-1].name+' first'):
          'Defense '+Math.round(fp)+' · '+t.foes.map(f=>FOES[f[0]].name).filter((v,j,a)=>a.indexOf(v)===j).join(', ')+'<br>Loot '+L.coins+' coins, '+L.bones+' bones, '+L.xp+' XP'+
          (S.horde.length?'<br><span class="odds" style="background:'+o[1]+';color:'+o[2]+'">'+o[0]+'</span>':''))+
        '</div><button '+(lock||!S.horde.length?'disabled':'')+' onclick="pickSquad('+i+')">Raid</button></div>'}).join('');
}
let squadSel=[];
function pickSquad(ti){
  squadSel=strongest(squadCap()).map(z=>z.id);drawSquad(ti);
}
function drawSquad(ti){
  const t=TOWNS[ti];const sel=S.horde.filter(z=>squadSel.includes(z.id));const p=power(sel),fp=foePower(t,ti);const o=odds(p/fp);
  const sorted=[...S.horde].sort((a,b)=>zPower(b)-zPower(a));
  openSheet('<h3>'+mi('swords')+'Raid '+t.name+'</h3>'+
    '<p style="margin:0">Pick up to <b style="color:var(--ink)">'+squadCap()+'</b> zombies. Squad power <b style="color:var(--ink)">'+Math.round(p)+'</b> vs defense <b style="color:var(--ink)">'+Math.round(fp)+'</b> <span class="odds" style="background:'+o[1]+';color:'+o[2]+'">'+o[0]+'</span></p>'+
    '<div class="sumrow">'+t.foes.map(f=>'<div class="s" title="'+FOES[f[0]].name+'">'+art(f[0])+'</div>').join('')+'</div>'+
    '<div style="font-size:12px;color:var(--muted);line-height:1.5">'+[...new Set(t.foes.map(f=>f[0]))].map(k=>'<b style="color:var(--ink)">'+FOES[k].name+'</b> <span class="ab">'+FOES[k].abName+'</span> '+FOES[k].abTxt).join('<br>')+'</div>'+
    '<div class="grid4">'+sorted.map(z=>{const st=zStats(z);const on=squadSel.includes(z.id);
      return '<div class="zcard '+(on?'sel':'off')+(z.mut?' mut':'')+'" onclick="toggleSquad('+ti+','+z.id+')">'+(z.mut?'<span class="badge">'+art('sparkle')+'</span>':'')+'<div class="e" style="width:40px;height:40px">'+art(z.s)+'</div>'+st.name+'<br><small style="color:var(--muted)">'+n1(st.atk)+' / '+st.hp+'</small></div>'}).join('')+'</div>'+
    '<div class="toolbar"><button onclick="closeSheet()">Cancel</button><button class="gold" '+(sel.length?'':'disabled')+' onclick="raid('+ti+')">Attack with '+sel.length+'</button></div>');
}
function toggleSquad(ti,id){
  if(squadSel.includes(id))squadSel=squadSel.filter(x=>x!==id);
  else if(squadSel.length<squadCap())squadSel.push(id);
  else return toast('Your squad is full ('+squadCap()+'). Tap a selected zombie to swap it out.');
  drawSquad(ti);
}

// Each fighter is a small upright picture standing on the tilted battlefield, with a health bar over its head.
function unitHTML(u,i,side){return '<div class="u'+(side==='f'?' foe':'')+(u.mut?' mut':'')+'" id="'+side+i+'"><div class="b"><div class="hp"><div></div></div><div class="a">'+art(u.k)+'</div></div><div class="fx"></div></div>'}
const stepTime = () => S.fast?250:520;
let battleSkip=null;
function playBattle(title,mine,foes,result,onDone,atHome){
  fighting=true;battleOpen=true;$('battleDone').textContent=atHome?'Back to the graveyard':'Back to the towns';
  $('raidPick').style.display='none';$('battle').style.display='';$('battleDone').style.display='none';$('skipBtn').style.display='';$('speedBtn').style.display='';
  $('speedBtn').textContent='Speed ×'+(S.fast?2:1);
  $('vsTxt').textContent=title;$('log').innerHTML='';$('result').className='';$('result').innerHTML='';$('mine').innerHTML='';$('foes').innerHTML='';
  const anim=motionOK(),LEAN=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lean'))||50;
  // Raids are fought at the edge of town; torch mobs are fought at your own graveyard gate
  $('skyline').className='skyline'+(atHome?' yard':'');
  $('skyline').innerHTML=(atHome?['garg0','stone0','gate','stone2','wood0']:['house','house','house','house','house']).map(k=>'<span>'+art(k)+'</span>').join('');
  const els={m:[],f:[]},shown={m:[],f:[]},list=side=>side==='m'?mine:foes;
  const add=(u,i,side,drop)=>{
    const box=$(side==='m'?'mine':'foes');box.insertAdjacentHTML('beforeend',unitHTML(u,i,side));
    const el=box.lastChild;els[side][i]=el;shown[side][i]=u.max;
    if(drop&&anim)el.animate([{transform:'translate3d(0,0,150px)',opacity:0},{transform:'translate3d(0,0,0)',opacity:1,offset:.7},{transform:'translate3d(0,0,14px)',offset:.85},{transform:'translate3d(0,0,0)'}],{duration:420,easing:'ease-in'});
  };
  mine.forEach((u,i)=>add(u,i,'m'));foes.forEach((u,i)=>{if(!u.summoned)add(u,i,'f')});
  // A number or word pops up over a fighter's head
  const pop=(el,text,cls)=>{
    const sp=document.createElement('span');sp.className='dmg '+(cls||'');sp.textContent=text;el.querySelector('.fx').appendChild(sp);
    if(anim)sp.animate([{transform:'translate(-50%,8px) scale(.4)',opacity:0},{transform:'translate(-50%,-16px) scale(1.3)',opacity:1,offset:.22},{transform:'translate(-50%,-22px) scale(1)',opacity:1,offset:.6},{transform:'translate(-50%,-44px) scale(.9)',opacity:0}],{duration:850,easing:'ease-out'}).onfinish=()=>sp.remove();
    else setTimeout(()=>sp.remove(),800);
  };
  // The attacker jumps across the field at its target and lands back in place
  const lunge=(A,T,dur)=>{if(!anim)return;const dx=(T.offsetLeft-A.offsetLeft)*.74,dy=(T.offsetTop-A.offsetTop)*.74;
    A.animate([{transform:'translate3d(0,0,0)'},{transform:'translate3d('+dx*.55+'px,'+dy*.55+'px,46px)',offset:.3},{transform:'translate3d('+dx+'px,'+dy+'px,8px)',offset:.5},{transform:'translate3d('+dx*.4+'px,'+dy*.4+'px,26px)',offset:.75},{transform:'translate3d(0,0,0)'}],{duration:dur,easing:'ease-in-out'})};
  const hop=A=>{if(anim)A.animate([{transform:'translate3d(0,0,0)'},{transform:'translate3d(0,0,26px)'},{transform:'translate3d(0,0,0)'}],{duration:300,easing:'ease-out'})};
  // A fighter that takes a hit rocks back, away from whoever hit it, and flashes
  const recoil=(el,side)=>{if(anim)el.querySelector('.b').animate([{transform:'rotateX(-'+LEAN+'deg)'},{transform:'rotateX(-'+(side==='m'?LEAN+30:LEAN-26)+'deg)',filter:'brightness(2.4)',offset:.3},{transform:'rotateX(-'+LEAN+'deg)'}],{duration:280,easing:'ease-out'})};
  const shake=()=>{const st=$('stage');st.classList.remove('shake');void st.offsetWidth;st.classList.add('shake')};
  // Bring every health bar up to date. Anyone whose health changed gets a number; anyone at zero tips over.
  const apply=(hp,crit,quiet)=>[['m',hp[0]],['f',hp[1]]].forEach(([side,arr])=>arr.forEach((v,i)=>{
    const u=list(side)[i];if(!els[side][i])add(u,i,side,!quiet);
    const el=els[side][i],was=shown[side][i];shown[side][i]=v;
    el.querySelector('.hp>div').style.width=Math.max(0,100*v/u.max)+'%';
    if(v<=0)el.classList.add('dead');
    if(quiet||v===was)return;
    if(v<was&&anim){const r=document.createElement('span');r.className='ring'+(crit?' crit':'');el.appendChild(r);setTimeout(()=>r.remove(),480);   // a shockwave spreads across the ground
      if(v<=0)el.animate([{transform:'translate3d(0,0,0)'},{transform:'translate3d(0,'+(side==='m'?10:-10)+'px,38px)',offset:.35},{transform:'translate3d(0,0,0)'}],{duration:420,easing:'ease-in'})}
    if(v<was){pop(el,String(v-was),crit?'crit':'');if(v>0)recoil(el,side)}else pop(el,'+'+(v-was),'heal');
  }));
  const lines=[];let k=0,timer=0,over=false;
  const showLog=()=>{const l=$('log');l.innerHTML=lines.slice(-30).join('<br>');l.scrollTop=1e9};
  function finish(){
    if(over)return;over=true;clearTimeout(timer);battleSkip=null;
    while(k<result.steps.length)lines.push(result.steps[k++].text);
    const last=result.steps[result.steps.length-1];if(last)apply(last.hp,false,true);
    showLog();fighting=false;
    els[result.win?'m':'f'].forEach(el=>{if(el&&!el.classList.contains('dead'))el.classList.add('cheer')});
    onDone(m=>{lines.push(m);showLog()},(html,win)=>{const r=$('result');r.innerHTML='<div class="card '+(win?'win':'lose')+'">'+html+'</div>';r.className='show'});
    $('battleDone').style.display='';$('skipBtn').style.display='none';$('speedBtn').style.display='none';
  }
  function step(){
    if(over)return;
    if(k>=result.steps.length)return finish();
    const st=result.steps[k++],d=stepTime();lines.push(st.text);showLog();
    const A=st.a&&els[st.a[0]][st.a[1]],T=st.t&&els[st.t[0]][st.t[1]],crit=/critical/.test(st.text);
    if((st.kind==='hit'||st.kind==='block')&&A&&T){
      lunge(A,T,d*.85);
      timer=setTimeout(()=>{if(over)return;apply(st.hp,crit);if(st.kind==='block')pop(T,'Blocked!','txt');sfx.hit();if(crit&&anim)shake();timer=setTimeout(step,d*.6)},d*.4);
    }else{
      if(A)hop(A);if(st.kind==='stun'&&A)pop(A,'Wrapped!','txt');
      apply(st.hp,false);timer=setTimeout(step,d*.8);
    }
  }
  battleSkip=finish;
  timer=setTimeout(step,anim?650:80);   // a beat to take in the line-up before the first swing
}
function raid(ti){
  const t=TOWNS[ti];const squad=S.horde.filter(z=>squadSel.includes(z.id));if(!squad.length)return;
  closeSheet();S.stats.raids++;
  view='raid';setView();
  const mine=squad.map(makeZ),foes=t.foes.map((f,i)=>makeFoe(f,i,townMult(ti)));
  const res=simulate(mine,foes);
  playBattle('Raiding '+t.name,mine,foes,res,(log,banner)=>{
    const {lost,crawled}=settleLosses(mine);let card;
    if(res.win){const L=loot(t,ti);S.coins+=L.coins;S.bones+=L.bones;gainXP(L.xp);S.beaten[ti]=wins(ti)+1;S.stats.wins++;
      log('<b style="color:var(--green)">Victory! +'+L.coins+' coins, +'+L.bones+' bones, +'+L.xp+' XP</b>');log(t.name+' will rebuild stronger.');toast(t.name+' has been overrun!');sfx.win();buzz([30,50,30]);
      card='<h2>Victory!</h2><div class="loot"><span class="chip">'+mi('coin')+'+'+L.coins+'</span><span class="chip">'+mi('bone')+'+'+L.bones+'</span><span class="chip">'+mi('star')+'+'+L.xp+' XP</span></div>'}
    else{log('<b style="color:var(--red)">The townsfolk held them off…</b>');sfx.lose();
      card='<h2>Driven off</h2><p>The townsfolk held the line. Raise a stronger squad and try again.</p>'}
    if(lost)log(lost+' zombie'+(lost>1?'s':'')+' fell for good.');
    if(crawled)log(crawled+' fallen zombie'+(crawled>1?'s':'')+' crawled back home.');
    const tail=[lost?lost+' zombie'+(lost>1?'s':'')+' fell for good':'',crawled?crawled+' crawled back home':''].filter(Boolean).join(' · ');
    banner(card+(tail?'<p>'+tail+'</p>':''),res.win);
    if(res.win)coinsFrom($('result'),4);
    save();hud();
  });
}
$('skipBtn').onclick=()=>{battleSkip&&battleSkip()};
$('speedBtn').onclick=e=>{S.fast=!S.fast;save();e.currentTarget.textContent='Speed ×'+(S.fast?2:1)};
function closeBattle(){battleOpen=false;const go=afterBattle;afterBattle=null;return go}
$('battleDone').onclick=()=>{const go=closeBattle();if(go){view=go;setView()}refresh()};

// ================= Torch mobs (towns fight back) =================
const mobUnlocked = () => Object.keys(S.beaten).length>0;
function scheduleMob(from=Date.now()){S.nextMob=from+(7+Math.random()*5)*60000;mobWaited=false;save()}
function mobForce(){
  const L=S.level,n=Math.min(2+Math.floor(L/2.5),6);
  const pool=['farmer','farmhand','dog'].concat(L>=4?['constable']:[],L>=6?['guard','sheriff']:[],L>=9?['knight']:[]);
  const base={farmer:[2,11],farmhand:[3,13],dog:[3,10],constable:[4,18],guard:[6,26],sheriff:[6,22],knight:[9,40]};
  const m=1+L*.06+Object.values(S.beaten).reduce((a,b)=>a+b,0)*.025;
  return Array.from({length:n},()=>{const k=pick(pool);return [k,base[k][0],base[k][1],m]});
}
function mobRow(){
  if(!mobUnlocked())return '';
  if(!S.nextMob)scheduleMob();
  const left=(S.nextMob-Date.now())/1000;
  return '<div class="row" style="background:#4a1f2466"><div class="em">'+art('torch')+'</div><div class="info"><b>Torch mob</b>The towns you raid will send angry mobs to your farm. Your strongest '+squadCap()+' zombies defend. Lose, and the mob tramples crops and steals coins.<br>Next mob in about <b style="color:var(--ink)">'+fmt(left)+'</b></div></div>';
}
function mobTick(){
  if(!mobUnlocked()){$('mobBanner').style.display='none';$('nbRaid').hidden=true;return}
  if(!S.nextMob)scheduleMob();
  const left=(S.nextMob-Date.now())/1000;
  const soon=left<180;
  $('mobBanner').style.display=soon?'flex':'none';$('nbRaid').hidden=!soon;
  if(soon)$('mobTxt').innerHTML='<b style="color:#fff">A torch mob is coming in '+clock(left)+'!</b><span class="more"><br>Your strongest '+squadCap()+' zombies will defend. Defenders: power '+Math.round(power(strongest(squadCap())))+'.</span>';
  if(left>0||!started)return;
  // The mob waits while a battle, a result card or a pop-up is on screen. If it turned up while you were
  // playing and had to wait, it is still fought on screen, not handed over as an "away" report.
  if(fighting||battleOpen||$('sheet').classList.contains('show')){if(left>-10)mobWaited=true;return}
  const away=left<-10&&!mobWaited;mobWaited=false;resolveMob(away);
}
let mobWaited=false;
// When a mob arrives while you're playing, you watch your defenders fight it at the gate.
// If it came while the game was closed, you just get the report.
let afterBattle=null;
function resolveMob(away){
  const force=mobForce();
  const def=strongest(squadCap());
  const mine=def.map(makeZ),foes=force.map((f,i)=>makeFoe(f,i,f[3]));
  const res=def.length?simulate(mine,foes):{win:false,steps:[]};
  const settle=()=>{
    const {lost,crawled}=settleLosses(mine);const o={win:res.win,lost,crawled,any:def.length>0};
    if(res.win){o.bones=1+Math.floor(S.level/3);o.coins=10*S.level;S.bones+=o.bones;S.coins+=o.coins;S.stats.mobWins++;gainXP(5*S.level);sfx.win()}
    else{
      const victims=shuffle(S.plots.map((p,i)=>p&&p.seed?i:-1).filter(i=>i>=0)).slice(0,2);
      victims.forEach(i=>S.plots[i]={});o.trampled=victims.length;
      o.stolen=Math.round(S.coins*.15);S.coins-=o.stolen;S.stats.mobLosses++;sfx.lose();
    }
    scheduleMob();save();buzz([60,40,60]);return o;
  };
  const story=o=>(o.win?'<p><b style="color:var(--green)">Your horde drove the mob off!</b> You scavenged '+o.coins+' coins and '+o.bones+' bones.</p>'
      :'<p><b style="color:var(--red)">'+(o.any?'The mob broke through!':'No zombies were home to stop the mob!')+'</b> They trampled '+o.trampled+' grave'+(o.trampled===1?'':'s')+' and made off with '+o.stolen+' coins.</p>')+
    (o.lost?'<p>'+o.lost+' defender'+(o.lost>1?'s':'')+' fell for good'+(o.crawled?', and '+o.crawled+' crawled back':'')+'.</p>':o.crawled?'<p>'+o.crawled+' fallen defender'+(o.crawled>1?'s':'')+' crawled back home.</p>':'');
  if(away||!def.length){
    const o=settle();refresh();
    return openSheet('<h3>'+mi('torch')+(away?'A mob came while you were away':'The torch mob is here!')+'</h3><div class="sumrow">'+foes.map(f=>'<div class="s">'+art(f.k)+'</div>').join('')+'</div>'+story(o)+
      '<p style="font-size:12px">Tip: keep a strong horde at home, and use mutants and tough zombies to hold the line.</p><button class="gold" style="width:100%" onclick="closeSheet()">OK</button>',true);
  }
  afterBattle=view;view='raid';setView();toast('A torch mob is at the gate!');
  playBattle('Torch mob at the gate!',mine,foes,res,(log,banner)=>{
    const o=settle();
    log(o.win?'<b style="color:var(--green)">The mob ran for it! +'+o.coins+' coins, +'+o.bones+' bones</b>':'<b style="color:var(--red)">The mob broke through…</b>');
    banner((o.win?'<h2>Mob driven off!</h2><div class="loot"><span class="chip">'+mi('coin')+'+'+o.coins+'</span><span class="chip">'+mi('bone')+'+'+o.bones+'</span></div>':'<h2>The mob broke through</h2>')+story(o).replace(/^<p>.*?<\/b>/,'<p>'),o.win);
    if(o.win)coinsFrom($('result'),3);
    hud();$('battleDone').textContent='Back to the graveyard';
  },true);
}

// ================= Menu, backup =================
$('menuBtn').onclick=()=>{
  const st=S.stats;
  openSheet('<h3>'+mi('gear')+'Menu</h3>'+
    '<div class="stats"><div><b>'+st.harvests+'</b>crops harvested</div><div><b>'+st.raised+'</b>zombies raised</div><div><b>'+st.wins+' / '+st.raids+'</b>raids won</div><div><b>'+st.mobWins+' / '+(st.mobWins+st.mobLosses)+'</b>mobs repelled</div></div>'+
    '<h4>Sound</h4>'+soundUI()+
    '<h4>Move your farm to another device</h4><p style="margin:4px 0">Copy your save code, then paste it into the game on your other phone.</p>'+
    '<div class="toolbar" style="margin-top:4px"><button id="exportBtn">Copy save code</button><button id="importBtn">Load a save code</button></div><div id="saveArea"></div>'+
    '<h4>Install on your phone</h4><p><b style="color:var(--ink)">iPhone:</b> open in Safari → Share → Add to Home Screen.<br><b style="color:var(--ink)">Android:</b> open in Chrome → ⋮ menu → Install app.</p>'+
    '<button style="width:100%;margin-bottom:8px" id="titleBtn">Back to the title screen</button>'+
    '<button class="danger" style="width:100%" id="resetBtn">Start a new farm</button>'+
    '<button style="width:100%;margin-top:8px" onclick="closeSheet()">Close</button>');
  bindSound($('sheetBody'));
  $('titleBtn').onclick=()=>{closeSheet();showTitle()};
  $('exportBtn').onclick=()=>{
    const code='GA1:'+btoa(unescape(encodeURIComponent(JSON.stringify(S))));
    $('saveArea').innerHTML='<textarea readonly id="saveCode">'+code+'</textarea>';
    const ta=$('saveCode');ta.select();
    try{navigator.clipboard.writeText(code).then(()=>toast('Save code copied'),()=>toast('Select the code and copy it'))}catch(e){toast('Select the code and copy it')}
  };
  $('importBtn').onclick=()=>{
    $('saveArea').innerHTML='<textarea id="loadCode" placeholder="Paste your save code here"></textarea><button class="gold" style="width:100%;margin-top:6px" id="loadGo">Load this farm (replaces this one)</button>';
    $('loadGo').onclick=()=>{
      try{const raw=$('loadCode').value.trim();if(!raw.startsWith('GA1:'))throw 0;
        const d=JSON.parse(decodeURIComponent(escape(atob(raw.slice(4)))));if(!d||!Array.isArray(d.plots)||typeof d.coins!=='number')throw 0;
        localStorage.setItem(KEY,JSON.stringify(d));location.reload();
      }catch(e){toast("That save code didn't work. Check that you copied all of it.")}
    };
  };
  $('resetBtn').onclick=e=>{const b=e.currentTarget;if(b.dataset.sure){S=fresh();S.seen=1;S.lastDay=today();save();closeSheet();refresh();toast('A fresh plot of land awaits.')}else{b.dataset.sure=1;b.textContent='Tap again to erase everything'}};
};

// ================= Nav / loop =================
let view='farm';
function setView(){document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('on',x.dataset.v===view));document.querySelectorAll('.view').forEach(v=>v.classList.toggle('show',v.id==='v-'+view))}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{if(fighting)return toast('Battle in progress!');closeBattle();view=b.dataset.v;setView();refresh()});
function refresh(){hud();if(view==='farm'){renderGoal();renderField()}if(view==='horde')renderHorde();if(view==='raid')renderRaid();mobTick()}
setInterval(()=>{if(document.hidden)return;if(view==='farm'){renderField();renderGoal()}mobTick()},500);
setInterval(()=>{if(!document.hidden&&view==='raid'&&!fighting&&!battleOpen&&!$('sheet').classList.contains('show'))renderRaid()},5000);

// ================= Title screen, welcome, daily bonus, away summary =================
const HOWTO='<p>Grow spooky crops to earn coins — but harvest them before they wither. Plant zombie seeds to raise a horde, pick your best squad, and raid nearby towns for coins, bones and XP.</p><p>Careful: towns you raid will send torch mobs back at your graveyard. Keep a strong horde at home!</p>';
function today(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
let started=false,greeted=false;
// The title screen shows every time the game opens. Tapping Play is also what lets the phone start the music.
// The title screen is held upright; the game itself is played sideways. Where the phone allows it
// (the installed app on Android), the screen turns for you. Elsewhere this quietly does nothing.
function lockOrientation(o){try{const so=screen.orientation;if(so&&so.lock)so.lock(o).catch(()=>{})}catch(e){}}
// Sideways, the logo and scene are shrunk until the whole title screen fits the height, so Play is never off screen
function fitTitle(){
  const t=$('title'),top=t.querySelector('.t-top');t.style.removeProperty('--tz');
  if(t.hidden||!(window.matchMedia&&matchMedia('(orientation:landscape) and (max-height:600px)').matches))return;
  const need=top.offsetHeight,room=t.clientHeight-28;   // 28: the screen's top and bottom padding, plus a hair
  if(need>room)t.style.setProperty('--tz',Math.max(.4,room/need).toFixed(3));
}
addEventListener('resize',fitTitle);
function showTitle(){
  started=false;lockOrientation('portrait');
  $('titleInfo').innerHTML=S.seen?'Level '+S.level+' · '+S.horde.length+' zombie'+(S.horde.length===1?'':'s')+' · '+fmtN(S.coins)+' coins':'Grow crops. Raise the dead. Raid the neighbors.';
  $('playBtn').textContent=S.seen?'Continue':'Play';$('titlePanel').innerHTML='';$('title').classList.remove('gone');$('title').hidden=false;fitTitle();
}
function titlePanel(kind){
  const el=$('titlePanel');if(el.dataset.k===kind&&el.innerHTML){el.innerHTML='';return}
  el.dataset.k=kind;el.innerHTML=kind==='sound'?soundUI():HOWTO;if(kind==='sound')bindSound(el);
}
$('tSound').onclick=()=>{startMusic();titlePanel('sound')};
$('tHow').onclick=()=>titlePanel('how');
$('playBtn').onclick=()=>{
  startMusic();sfx.coin();started=true;
  lockOrientation('landscape');   // after the sound has started, so turning the screen can't get in its way
  const t=$('title');t.classList.add('gone');setTimeout(()=>{t.hidden=true},motionOK()?450:0);
  refresh();if(!greeted){greeted=true;greet()}
};
function greet(){
  const readyN=S.plots.filter(p=>plotState(p)==='ready').length, wiltN=S.plots.filter(p=>plotState(p)==='withered').length;
  if(!S.seen){
    S.seen=1;S.lastDay=today();save();
    setTimeout(()=>openSheet('<h3>'+mi('hand')+'Welcome to Grave Acres</h3>'+HOWTO+'<p>Follow the goals at the top of the Harvest screen to get started.</p><button class="gold" style="width:100%" onclick="closeSheet()">Start farming</button>'),300);
  }else if(S.lastDay!==today()){
    const bonus=20+5*S.level;S.coins+=bonus;S.lastDay=today();save();hud();
    setTimeout(()=>openSheet('<h3>'+mi('gift')+'Daily bonus</h3><p>Welcome back! The crows left you <b style="color:var(--gold)">'+bonus+' coins</b>.'+(readyN?' '+readyN+' plot'+(readyN>1?'s are':' is')+' ready to harvest.':'')+(wiltN?' '+wiltN+' crop'+(wiltN>1?'s':'')+' withered while you were gone.':'')+'</p><button class="gold" style="width:100%" onclick="closeSheet()">Thanks!</button>'),300);
  }else if(readyN||wiltN){setTimeout(()=>toast((readyN?readyN+' ready to harvest':'')+(readyN&&wiltN?' · ':'')+(wiltN?wiltN+' withered':'')),400)}
}
refresh();showTitle();

if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js').catch(()=>{})}
