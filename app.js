'use strict';
/* Singing Party v1.5.1 — standalone song writing game.
   Files: index.html (look), app.js (built from src/*.js by build.sh). */
const VERSION='1.5.1';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-5);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const D='#2B1D16';

/* ---------- saved state ---------- */
const KEY='singingParty.v1';
function defaults(){ return {stars:0,badges:[],songs:[],albums:[],cur:null,sound:true,beatsUsed:[],guide:true,cam:false,voice:'rap',singer:'star'}; }
function load(){ try{ const s=JSON.parse(localStorage.getItem(KEY)); if(s&&Array.isArray(s.songs)) return Object.assign(defaults(),s); }catch(e){} return defaults(); }
let S=load();
/* two sample songs, added once */
function sampleSongs(){ const mk=(title,beat,tempo,parts,order)=>{ const ps=parts.map(([type,text])=>({id:uid(),type,lines:text.split('/').map(l=>l.trim().split(/\s+/))}));
    return {id:uid(),title,beat,tempo,parts:ps,order:order.map(i=>ps[i].id),created:Date.now(),updated:Date.now()-1,sung:false,recorded:false,sample:true}; };
  return [mk('Pancake Saturday','hiphop',1,[
      ['verse',"wake up early it's Saturday / the kitchen smells like syrup hooray / dad flips pancakes way up high / one lands on the ceiling oh my"],
      ['chorus',"pancake pancake stack them tall / butter on top and that's not all / syrup drippin' down the side / open up your mouth real wide"],
      ['verse',"the dog is waiting by my chair / a pancake falls he doesn't care / he eats it up in just one bite / now he wants pancakes every night"]],[0,1,2,1]),
    mk('Rocket to the Moon','pop',1,[
      ['verse',"I built a rocket out of a box / with a helmet made of old gray socks / three two one we blast off soon / next stop is the big bright moon"],
      ['chorus',"zoom zoom up we go / wave to the people way down below / zoom zoom past the stars / say hello to Mars"],
      ['bridge',"the moon is made of cheese they say / I took a bite and flew away"],
      ['outro',"back home in time for bed / with moon dust on my head"]],[0,1,2,1,3])]; }
if(!S.samplesAdded){ S.songs.push(...sampleSongs()); S.samplesAdded=true; try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }
function newPart(type){ return {id:uid(),type,lines:[[]]}; }
function blankSong(title){ const v=newPart('verse'), c=newPart('chorus');
  return {id:uid(),title:title||'My Song',beat:'hiphop',tempo:1,parts:[v,c],order:[v.id,c.id],created:Date.now(),updated:Date.now(),sung:false,recorded:false}; }
function song(){ return S.songs.find(s=>s.id===S.cur)||null; }
function partById(sg,id){ return sg.parts.find(p=>p.id===id); }
const PART_NAMES={intro:'Intro',verse:'Verse',chorus:'Chorus',bridge:'Bridge',outro:'Outro'};
function orderLabels(sg){ const nums={}; let n=0;
  return sg.order.map(id=>{ const p=partById(sg,id); if(!p) return '?'; if(p.type==='verse'){ if(!nums[id]) nums[id]=++n; return 'Verse '+nums[id]; } return PART_NAMES[p.type]; }); }
function wordCount(sg){ return sg.parts.reduce((a,p)=>a+p.lines.reduce((b,l)=>b+l.length,0),0); }
function lineCount(sg){ return sg.parts.reduce((a,p)=>a+p.lines.filter(l=>l.length).length,0); }
function touch(sg){ sg.updated=Date.now(); save(); }

/* ---------- little svg helpers ---------- */
function starPath(cx,cy,r,fill,cls){ let d=''; for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, rr=i%2?r*.45:r; d+=(i?'L':'M')+(cx+Math.cos(a)*rr).toFixed(1)+' '+(cy+Math.sin(a)*rr).toFixed(1); }
  return `<path d="${d}Z" fill="${fill}" stroke="${D}" stroke-width="${Math.max(1.5,r*.14).toFixed(1)}" stroke-linejoin="round" ${cls?`class="${cls}"`:''}/>`; }
function heartPath(cx,cy,r,fill){ return `<path d="M${cx} ${cy+r*.9} C${cx-r*1.7} ${cy-r*.2} ${cx-r*.7} ${cy-r*1.5} ${cx} ${cy-r*.45} C${cx+r*.7} ${cy-r*1.5} ${cx+r*1.7} ${cy-r*.2} ${cx} ${cy+r*.9}Z" fill="${fill}" stroke="${D}" stroke-width="${(r*.15).toFixed(1)}" stroke-linejoin="round"/>`; }
const ICONS={
  home:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>`,
  sound:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 010 7M18.6 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  mute:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  star:`<svg viewBox="-14 -14 28 28">${starPath(0,0,12,'#EF4B2F')}</svg>`,
  mic:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M6 11a6 6 0 0012 0M12 17v4M9 21h6"/></svg>`,
  play:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>`,
  stop:`<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>`,
  note:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 17.5V5l11-2v12.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><circle cx="6.5" cy="17.5" r="3"/><circle cx="17.5" cy="15.5" r="3"/></svg>`,
  pencil:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M13.5 6.5l4 4"/></svg>`,
  book:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5M8 7h7"/></svg>`,
  disc:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/></svg>`,
  trophy:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 01-10 0z"/><path d="M7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4M12 14v4M8 21h8M9 18h6"/></svg>`,
  plus:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
  back:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6l-6 6 6 6M4 12h16"/></svg>`,
  share:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v8h14v-8"/></svg>`,
  cam:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><rect x="3" y="7" width="13" height="11" rx="2"/><path d="M16 11l5-3v9l-5-3"/></svg>`,
  tape:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="11" r="2"/><circle cx="16" cy="11" r="2"/><path d="M6 19l2-4h8l2 4"/></svg>`,
  lock:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6"><rect x="5" y="10" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>`
};

/* ---------- logo: smiling cassette with a mic ---------- */
function cassette(x,y,s,o){ o=o||{}; const spin=o.spin?'spin':'';
  const reel=(cx)=>`<g transform="translate(${cx} 0)"><g class="${spin}"><circle r="15" fill="#FFF4DE" stroke="${D}" stroke-width="3.5"/>${[0,60,120,180,240,300].map(a=>`<rect x="-2.6" y="-15" width="5.2" height="7" rx="1.5" fill="${D}" transform="rotate(${a})"/>`).join('')}<circle r="4.5" fill="${D}"/></g></g>`;
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-90" y="-56" width="180" height="112" rx="14" fill="#2B1D16"/>
    <rect x="-84" y="-50" width="168" height="100" rx="10" fill="#FFF4DE"/>
    <rect x="-84" y="-50" width="168" height="16" rx="0" fill="#EF4B2F"/><rect x="-84" y="-34" width="168" height="10" fill="#F7892B"/><rect x="-84" y="-24" width="168" height="8" fill="#FCC23A"/>
    <rect x="-84" y="-50" width="168" height="100" rx="10" fill="none" stroke="${D}" stroke-width="4"/>
    <rect x="-58" y="-10" width="116" height="38" rx="19" fill="#11888A" stroke="${D}" stroke-width="4"/>
    <rect x="-24" y="-4" width="48" height="26" rx="4" fill="#0C2731"/>
    <path d="M-30 9 H30" stroke="#5A3A28" stroke-width="7"/>
    ${reel(-34)}${reel(34)}
    <path d="M-12 36 Q0 46 12 36" fill="none" stroke="${D}" stroke-width="4" stroke-linecap="round"/>
    <path d="M-64 56 L-52 38 H52 L64 56" fill="#E6D8BE" stroke="${D}" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="-34" cy="47" r="3.5" fill="${D}"/><circle cx="34" cy="47" r="3.5" fill="${D}"/>
    ${o.mic?`<g transform="translate(78 -52) rotate(28)"><rect x="-7" y="0" width="14" height="46" rx="6" fill="#2B1D16"/><circle cy="-6" r="17" fill="#C9D3DD" stroke="${D}" stroke-width="4"/><path d="M-12 -12 H12 M-15 -4 H15 M-12 4 H12" stroke="#8A97A6" stroke-width="2.4"/></g>`:''}
  </g>`; }
function logoSvg(){ return `<svg viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">${cassette(140,104,1.1,{mic:true,spin:true})}</svg>`; }

/* ---------- word banks ---------- */
const BANKS=[
  ['Start',['I','you','we','my','your','the','a','and','so','but','oh','yeah','hey','let\'s','it\'s','is','are','am','can','got','gonna','all','in','on','with','to','up','down','now','tonight','every','never','always','when','like','just','me','do','go','no']],
  ['People',['mom','dad','baby','sister','brother','grandma','grandpa','family','friend','friends','teacher','puppy','kitty','monster','robot','pirate','princess','superstar','everybody','nobody','him','her','them','boss','queen','king','cowboy','ninja']],
  ['Feel',['happy','sad','silly','crazy','cool','brave','sleepy','hungry','loud','wild','sweet','proud','mad','lucky','funny','shy','glad','free','bright','strong','scared','excited','fancy','tiny','huge','fast','slow','awesome']],
  ['Do',['sing','dance','jump','run','play','shake','clap','spin','fly','rock','roll','bounce','shout','laugh','dream','eat','sleep','wake','climb','swim','ride','go','stop','wave','hop','win','love','smile','drive','cook']],
  ['Things',['star','moon','sun','cake','pizza','ice cream','candy','guitar','drum','car','truck','rocket','ball','shoes','hat','heart','rainbow','cookie','banana','dinosaur','unicorn','dragon','phone','taco','pancake','donut','tractor','boots','money','song']],
  ['Places',['home','school','house','sky','sea','beach','park','town','stage','street','space','jungle','farm','kitchen','bed','party','world','zoo','mountain','road','city','backyard','garage','castle','Mars','Walmart']],
  ['Colors',['red','blue','green','gold','pink','purple','orange','yellow','black','white','silver','one','two','three','four','five','ten','hundred','million','day','night','morning','summer','winter','Friday','birthday']],
  ['Sounds',['la','na','oh','ooh','whoa','yeah','hey','ho','boom','bam','pop','zip','zoom','beep','woo','uh huh','cha cha','la la','yo','ha','skrrt','meow','woof','moo','bling','wow']]
];
/* extra words only used for offline rhyme finding */
const RHYME_EXTRA=('far are jar bar car guitar superstar day play way okay hooray stay say may grey bay away today night light bright right kite tight fight might sight white bite delight go show glow slow know snow grow toe flow below fun sun run everyone one done won ton cake shake make wake bake pancake lake snake take moon tune soon balloon spoon June noon raccoon cartoon me see free tree three bee sea we he she knee key tea fly sky my high pie why try cry bye eye hi goodbye fall ball all call tall small wall hall mall cat hat bat sat flat that fat rat dog log frog jog fog hog bed red head said fed sled bread ted ring sing king bring thing swing wing spring cool school pool rule fool drool mule tool feet sweet street beat treat neat meet seat eat heat toes nose goes rose knows shows clothes hop pop top stop drop mop shop flop chop rock sock clock block knock dock box fox socks rocks jump bump pump lump dumpster house mouse cheese please knees trees bees breeze sneeze love above dove glove shove dance chance pants ants hands band land sand stand grand hand fan pan van man can plan ran tan heart part start art smart cart dart chart time rhyme climb lime dime mime chime bunny funny money honey sunny').split(' ');
const ALLWORDS=[...new Set([...BANKS.flatMap(b=>b[1]),...RHYME_EXTRA])];

/* ---------- rhymes ---------- */
function vowelGroups(w){ return (w.match(/[aeiouy]+/g)||[]).length; }
function rhymeTail(word){ let w=String(word||'').toLowerCase().replace(/[^a-z ]/g,'').trim(); if(!w) return ''; w=w.split(' ').pop();
  const rules=[[/(ight|ite|yte)$/,'ITE'],[/(ake|ache)$/,'AKE'],[/(ay|eigh)$/,'AY'],[/(oon|une)$/,'OON'],[/(ue|ew|oo|ou)$/,'OO'],[/(ow|oe|ough)$/,'OH'],[/(ee|ea)$/,'EE'],[/(ing)$/,'ING'],[/(ar|are)$/,'AR'],[/(all|aul|awl)$/,'ALL'],[/(ore|oor|our|ar)$/,'ORE']];
  if(/^(they|grey|hey|obey|okay)$/.test(w)) return 'AY'; if(/ey$/.test(w)) return 'EE';
  if(/ie$/.test(w)) return w.length<=3?'EYE':'EE';
  if(/[^aeiou]y$/.test(w)) return vowelGroups(w.slice(0,-1))===0||w.length<=3?'EYE':'EE';
  if(/^[^aeiou]{0,2}e$/.test(w)) return 'EE';
  if(/^[^aeiou]{0,2}o$/.test(w)) return 'OH';
  for(const [re,k] of rules) if(re.test(w)) return k;
  let m=w.match(/[aeiou][^aeiouy]+e$/); if(m) return m[0];
  m=w.match(/[aeiouy]+[^aeiouy]*$/); return m?m[0]:w; }
function rhymes(a,b){ if(!a||!b) return false; const A=String(a).toLowerCase(), B=String(b).toLowerCase(); if(A===B) return false; const t=rhymeTail(A); return !!t&&t===rhymeTail(B)&&t.length>1; }
const BAD=new Set(('ass arse bitch bastard crap cock cunt damn dick dyke fag fuck hell hoe homo jizz kike nazi nigga nigger piss porn prick pussy rape retard sex sexy shit slut spic tit tits twat whore wank boob boobs butt kill killed murder drug drugs gun guns weed beer booze vodka whiskey cocaine heroin meth strip stripper naked nude bong').split(' '));
function badWord(w){ return String(w).toLowerCase().split(/[ \-']/).some(x=>BAD.has(x)); }
const rhymeCache={};
function localRhymes(w){ return ALLWORDS.filter(x=>rhymes(w,x)).slice(0,24); }
async function fetchRhymes(word){ const w=String(word).toLowerCase().trim(); if(rhymeCache[w]) return rhymeCache[w];
  const local=localRhymes(w); let out={rhy:local,near:[],online:false};
  try{ const ctl=new AbortController(); const to=setTimeout(()=>ctl.abort(),4500);
    const get=rel=>fetch(`https://api.datamuse.com/words?${rel}=${encodeURIComponent(w)}&md=f&max=90`,{signal:ctl.signal}).then(r=>r.ok?r.json():[]);
    const [a,b]=await Promise.all([get('rel_rhy'),get('rel_nry')]); clearTimeout(to);
    const freq=x=>{ const t=(x.tags||[]).find(t=>t.startsWith('f:')); return t?parseFloat(t.slice(2)):0; };
    const clean=list=>list.filter(x=>/^[a-z][a-z' -]*$/.test(x.word)&&!badWord(x.word)&&x.word.length<=14).map(x=>({w:x.word,f:freq(x)})).filter(x=>x.f>=0.6).sort((p,q)=>q.f-p.f).map(x=>x.w);
    const rhy=[...new Set([...clean(a),...local])].slice(0,28);
    const near=clean(b).filter(x=>!rhy.includes(x)).slice(0,16);
    out={rhy,near,online:true};
  }catch(e){ /* offline: local list only */ }
  rhymeCache[w]=out; return out; }
/* ---------- audio engine (all sounds are synthesized here, nothing sampled) ---------- */
let AC=null, comp, master, beatBus, leadBus, analyser, noiseBuf, distCurve, recDest=null;
function audio(){
  if(!AC){ const C=window.AudioContext||window.webkitAudioContext; if(!C) return null; AC=new C();
    comp=AC.createDynamicsCompressor(); comp.threshold.value=-14; comp.ratio.value=4; comp.attack.value=.004; comp.release.value=.2;
    master=AC.createGain(); master.gain.value=S.sound?.9:0; comp.connect(master); master.connect(AC.destination);
    beatBus=AC.createGain(); beatBus.gain.value=.8; beatBus.connect(comp);
    leadBus=AC.createGain(); leadBus.gain.value=.55; leadBus.connect(comp);
    analyser=AC.createAnalyser(); analyser.fftSize=128; analyser.smoothingTimeConstant=.75; beatBus.connect(analyser);
    noiseBuf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate); const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    distCurve=new Float32Array(1024); for(let i=0;i<1024;i++){ const x=i/512-1; distCurve[i]=Math.tanh(x*6); }
    /* if iPhone pauses the sound (for example when the voice talks), start it again */
    AC.onstatechange=()=>{ if((PB.on||PB.plan||REC.on)&&AC.state!=='running'&&AC.state!=='closed') AC.resume().catch(()=>{}); };
  }
  if(AC.state==='suspended') AC.resume();
  return AC;
}
function setSound(on){ if(master) master.gain.setTargetAtTime(on?.9:0,AC.currentTime,.02); }
const mtof=m=>440*Math.pow(2,(m-69)/12);
function vca(t,peak,a,d,dest){ const g=AC.createGain(); g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+a); g.gain.exponentialRampToValueAtTime(.0001,t+a+d); g.connect(dest||beatBus); return g; }
function oscAt(type,f,t,end,dest,detune){ const o=AC.createOscillator(); o.type=type; o.frequency.setValueAtTime(f,t); if(detune) o.detune.value=detune; o.connect(dest); o.start(t); o.stop(end+.05); return o; }
function lp(f,q,dest){ const b=AC.createBiquadFilter(); b.type='lowpass'; b.frequency.value=f; b.Q.value=q||.7; b.connect(dest); return b; }
function noise(t,dur,v,type,freq,q,dest){ const s=AC.createBufferSource(); s.buffer=noiseBuf; const f=AC.createBiquadFilter(); f.type=type; f.frequency.value=freq; f.Q.value=q||.7;
  const g=AC.createGain(); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.0001,t+dur); s.connect(f).connect(g).connect(dest||beatBus); s.start(t,Math.random()*1.5); s.stop(t+dur+.05); }

/* drums */
const DRUM={
  kick(t,v){ const o=AC.createOscillator(), g=AC.createGain(); o.frequency.setValueAtTime(155,t); o.frequency.exponentialRampToValueAtTime(44,t+.13);
    g.gain.setValueAtTime(.95*v,t); g.gain.exponentialRampToValueAtTime(.0001,t+.38); o.connect(g).connect(beatBus); o.start(t); o.stop(t+.42); noise(t,.012,.25*v,'lowpass',2500); },
  snare(t,v){ noise(t,.2,.5*v,'bandpass',1900,.7); const g=vca(t,.25*v,.002,.09); oscAt('triangle',190,t,t+.12,g); },
  clap(t,v){ [0,.011,.022].forEach((o,i)=>noise(t+o,i===2?.16:.02,.45*v,'bandpass',1500,1.1)); },
  hat(t,v){ noise(t,.045,.17*v,'highpass',7500); },
  ohat(t,v){ noise(t,.28,.13*v,'highpass',6800); },
  rim(t,v){ const g=vca(t,.2*v,.001,.04); oscAt('square',1750,t,t+.06,lp(3000,1,g)); noise(t,.02,.15*v,'bandpass',3200,2); },
  shaker(t,v){ noise(t,.07,.07*v,'highpass',5200); },
  brush(t,v){ noise(t,.13,.11*v,'bandpass',3400,.6); },
  tom(t,v){ const o=AC.createOscillator(), g=AC.createGain(); o.frequency.setValueAtTime(190,t); o.frequency.exponentialRampToValueAtTime(95,t+.25);
    g.gain.setValueAtTime(.5*v,t); g.gain.exponentialRampToValueAtTime(.0001,t+.3); o.connect(g).connect(beatBus); o.start(t); o.stop(t+.32); },
  crash(t,v){ noise(t,1.4,.2*v,'highpass',4200); noise(t,.6,.1*v,'bandpass',8000,.5); },
  snap(t,v){ noise(t,.03,.35*v,'bandpass',2600,3); }
};
/* pitched instruments: m = midi note, d = seconds */
const INST={
  ep(t,m,d,v){ const g=vca(t,.16*v,.006,Math.max(.3,d*1.3)); const f=lp(2200,.5,g); oscAt('sine',mtof(m),t,t+d*1.5,f); const g2=vca(t,.05*v,.003,.25,g); oscAt('triangle',mtof(m)*2,t,t+.4,g2); },
  pluck(t,m,d,v){ const g=vca(t,.12*v,.004,Math.min(.35,d)); const f=AC.createBiquadFilter(); f.type='lowpass'; f.Q.value=4; f.frequency.setValueAtTime(3800,t); f.frequency.exponentialRampToValueAtTime(500,t+.25); f.connect(g); oscAt('square',mtof(m),t,t+.45,f); },
  stab(t,m,d,v){ const g=vca(t,.09*v,.004,Math.max(.12,d*.7)); const f=lp(2400,1.5,g); oscAt('sawtooth',mtof(m),t,t+d+.1,f,-7); oscAt('sawtooth',mtof(m),t,t+d+.1,f,7); },
  pad(t,m,d,v){ const g=AC.createGain(); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(.05*v,t+.25); g.gain.setValueAtTime(.05*v,t+Math.max(.26,d-.2)); g.gain.linearRampToValueAtTime(.0001,t+d+.4); g.connect(beatBus);
    const f=lp(1300,.6,g); oscAt('sawtooth',mtof(m),t,t+d+.45,f,-9); oscAt('sawtooth',mtof(m),t,t+d+.45,f,9); },
  power(t,m,d,v){ const g=vca(t,.11*v,.003,Math.max(.08,d*.85)); const f=lp(2600,1,g); const ws=AC.createWaveShaper(); ws.curve=distCurve; ws.connect(f); const pre=AC.createGain(); pre.gain.value=.5; pre.connect(ws);
    [0,7,12].forEach(k=>oscAt('sawtooth',mtof(m+k),t,t+d+.1,pre,k?4:-4)); },
  strum(t,m,d,v){ const g=vca(t,.07*v,.004,Math.max(.25,d)); const f=AC.createBiquadFilter(); f.type='lowpass'; f.frequency.setValueAtTime(3000,t); f.frequency.exponentialRampToValueAtTime(900,t+.3); f.connect(g); oscAt('sawtooth',mtof(m),t,t+d+.3,f); oscAt('triangle',mtof(m+12),t,t+d+.3,f); },
  organ(t,m,d,v){ const g=AC.createGain(); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(.05*v,t+.03); g.gain.setValueAtTime(.05*v,t+Math.max(.04,d-.05)); g.gain.linearRampToValueAtTime(.0001,t+d+.08); g.connect(beatBus);
    const trem=AC.createGain(); trem.gain.value=1; trem.connect(g); const lfo=AC.createOscillator(); lfo.frequency.value=5.5; const lg=AC.createGain(); lg.gain.value=.25; lfo.connect(lg).connect(trem.gain); lfo.start(t); lfo.stop(t+d+.1);
    [[0,1],[12,.6],[19,.35]].forEach(([k,a])=>{ const gg=AC.createGain(); gg.gain.value=a; gg.connect(trem); oscAt('sine',mtof(m+k),t,t+d+.1,gg); }); },
  skank(t,m,d,v){ const g=vca(t,.07*v,.002,.09); const f=AC.createBiquadFilter(); f.type='bandpass'; f.frequency.value=1500; f.Q.value=.8; f.connect(g); oscAt('square',mtof(m),t,t+.15,f); },
  box(t,m,d,v){ const g=vca(t,.1*v,.002,1.1); oscAt('sine',mtof(m),t,t+1.2,g); const g2=vca(t,.03*v,.001,.35,g); oscAt('sine',mtof(m)*4.02,t,t+.4,g2); },
  bell(t,m,d,v){ const g=vca(t,.08*v,.002,2.2); oscAt('sine',mtof(m),t,t+2.3,g); const g2=vca(t,.05*v,.002,1.2,g); oscAt('sine',mtof(m)*2.76,t,t+1.3,g2); },
  strings(t,m,d,v){ const g=AC.createGain(); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(.045*v,t+.06); g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(.2,d)+.15); g.connect(beatBus);
    const f=lp(3200,.5,g); oscAt('sawtooth',mtof(m),t,t+d+.3,f,-6); oscAt('sawtooth',mtof(m),t,t+d+.3,f,6); },
  /* bass */
  b808(t,m,d,v){ const o=AC.createOscillator(), g=AC.createGain(); o.type='sine'; o.frequency.setValueAtTime(mtof(m+12),t); o.frequency.exponentialRampToValueAtTime(mtof(m),t+.06);
    g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.55*v,t+.01); g.gain.setValueAtTime(.5*v,t+Math.max(.02,d*.8)); g.gain.exponentialRampToValueAtTime(.0001,t+d+.08);
    const ws=AC.createWaveShaper(); ws.curve=distCurve; const pre=AC.createGain(); pre.gain.value=.35; o.connect(pre).connect(ws).connect(g); g.connect(beatBus); o.start(t); o.stop(t+d+.1); },
  bass(t,m,d,v){ const g=vca(t,.28*v,.005,Math.max(.1,d*.9)); const f=AC.createBiquadFilter(); f.type='lowpass'; f.Q.value=3; f.frequency.setValueAtTime(900,t); f.frequency.exponentialRampToValueAtTime(220,t+.2); f.connect(g); oscAt('sawtooth',mtof(m),t,t+d+.1,f); oscAt('sine',mtof(m),t,t+d+.1,g); },
  round(t,m,d,v){ const g=vca(t,.34*v,.01,Math.max(.12,d)); oscAt('sine',mtof(m),t,t+d+.2,g); const g2=vca(t,.08*v,.005,.1,g); oscAt('triangle',mtof(m)*2,t,t+.2,g2); },
  soft(t,m,d,v){ const g=vca(t,.22*v,.03,Math.max(.3,d)); oscAt('sine',mtof(m),t,t+d+.4,g); }
};
const QUAL={M:[0,4,7],m:[0,3,7],'7':[0,4,7,10],m7:[0,3,7,10],M7:[0,4,7,11],'5':[0,7],sus:[0,5,7],dim:[0,3,6]};
function chordNotes(key,ch,oct){ return QUAL[ch[1]].map(k=>key+ch[0]+k+(oct||0)); }

/* ---------- the beats: 8 original backing tracks ----------
   drums: one char per 16th step, x = hit, o = soft. bass/chords hits: [step, chord-tone (0 root, 1, 2, 3; 'h' octave up), length in steps] */
const BEATS={
  hiphop:{name:'Boom Bap',style:'Hip hop',bpm:90,steps:16,swing:.2,key:57,col:'#F7892B',
    prog:[[0,'m7'],[-4,'M7'],[-7,'m7'],[-5,'m7']],
    drums:{kick:'x.......x.x.....',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.xo',rim:'...........o....'},
    bass:{inst:'b808',oct:-24,hits:[[0,0,6],[8,0,2],[10,0,5]]}, chords:{inst:'ep',oct:0,hits:[[0,0,5],[11,0,4]]}, lead:'voice'},
  pop:{name:'Bubblegum',style:'Pop',bpm:116,steps:16,key:60,col:'#F55D9E',
    prog:[[0,'M'],[7,'M'],[9,'m'],[5,'M']],
    drums:{kick:'x.....x.x.......',clap:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',ohat:'..............x.'},
    bass:{inst:'bass',oct:-24,hits:[[0,0,2],[2,0,2],[4,0,2],[6,0,2],[8,0,2],[10,0,2],[12,0,2],[14,'h',2]]}, chords:{inst:'pluck',oct:0,hits:[[2,0,1],[6,0,1],[10,0,1],[14,0,1]]},
    arp:{inst:'box',oct:12,every:2}, lead:'voice'},
  rock:{name:'Garage',style:'Rock',bpm:132,steps:16,key:40,col:'#EF4B2F',
    prog:[[0,'5'],[8,'5'],[3,'5'],[10,'5']],
    drums:{kick:'x.....x.x.x.....',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.'},
    bass:{inst:'bass',oct:-12,hits:[[0,0,2],[2,0,2],[4,0,2],[6,0,2],[8,0,2],[10,0,2],[12,0,2],[14,0,2]]}, chords:{inst:'power',oct:12,hits:[[0,0,1.5],[2,0,1.5],[4,0,1.5],[6,0,3],[10,0,1.5],[12,0,1.5],[14,0,1.5]]}, lead:'voice'},
  country:{name:'Dirt Road',style:'Country',bpm:112,steps:16,key:55,col:'#C98B3C',
    prog:[[0,'M'],[5,'M'],[7,'M'],[0,'M']],
    drums:{kick:'x.......x.......',brush:'oxoxoxoxoxoxoxox',snare:'....x.......x...'},
    bass:{inst:'round',oct:-24,hits:[[0,0,3],[4,2,3],[8,0,3],[12,2,3]]}, chords:{inst:'strum',oct:0,hits:[[2,0,1.5],[6,0,1.5],[10,0,1.5],[14,0,1.5]]}, lead:'voice'},
  lullaby:{name:'Moonbeam',style:'Lullaby',bpm:76,steps:12,key:65,col:'#8E7CC3',
    prog:[[0,'M'],[-3,'m'],[-7,'M'],[-5,'M']],
    drums:{shaker:'o...o...o...'},
    bass:{inst:'soft',oct:-24,hits:[[0,0,10]]}, chords:{inst:'pad',oct:-12,hits:[[0,0,12]]}, arp:{inst:'box',oct:12,every:2,pattern:[0,1,2,'h',2,1]}, lead:'voice'},
  spooky:{name:'Haunted',style:'Spooky',bpm:100,steps:16,key:50,col:'#5B4A8A',
    prog:[[0,'m'],[-4,'M'],[-7,'m'],[-5,'M']],
    drums:{kick:'x.....x.........',tom:'....x.......x..o',snap:'..o...o...o...o.'},
    bass:{inst:'bass',oct:-24,hits:[[0,0,2],[3,0,2],[6,0,2],[10,1,2],[12,2,3]]}, chords:{inst:'organ',oct:0,hits:[[0,0,16]]}, bell:true, lead:'voice'},
  disco:{name:'Roller Rink',style:'Disco',bpm:120,steps:16,key:57,col:'#E8B10F',unlock:6,
    prog:[[0,'m7'],[5,'7'],[-2,'M'],[3,'M']],
    drums:{kick:'x...x...x...x...',clap:'....x.......x...',ohat:'..x...x...x...x.',hat:'oxo.oxo.oxo.oxo.'},
    bass:{inst:'bass',oct:-24,hits:[[0,0,1],[2,'h',1],[4,0,1],[6,'h',1],[8,0,1],[10,'h',1],[12,0,1],[14,'h',1]]}, chords:{inst:'strings',oct:0,hits:[[0,0,3],[7,0,2]]}, lead:'voice'},
  reggae:{name:'Island',style:'Reggae',bpm:80,steps:16,swing:.12,key:55,col:'#2E9E5B',unlock:12,
    prog:[[0,'M'],[5,'M'],[7,'M'],[5,'M']],
    drums:{kick:'........x.......',rim:'........x.......',hat:'x.x.x.x.x.x.x.x.'},
    bass:{inst:'round',oct:-24,hits:[[0,0,3],[3,2,1],[4,'h',2],[8,1,2],[11,0,1],[12,2,3]]}, chords:{inst:'skank',oct:12,hits:[[4,0,1],[12,0,1]]}, organ2:true, lead:'voice'}
};
const BEAT_ORDER=['hiphop','pop','rock','country','lullaby','spooky','disco','reggae'];
function beatLocked(id){ const b=BEATS[id]; return !!(b.unlock&&S.stars<b.unlock); }
function toneOf(key,ch,idx,oct){ const notes=chordNotes(key,ch,oct); if(idx==='h') return notes[0]+12; return notes[Math.min(idx,notes.length-1)]; }

function playStep(tr,step,bar,t,sd){
  const ch=tr.prog[bar%tr.prog.length], v=1;
  for(const [k,pat] of Object.entries(tr.drums)){ const c=pat[step]; if(c==='x') DRUM[k](t,v); else if(c==='o') DRUM[k](t,.45); }
  for(const [s,idx,len] of tr.bass.hits) if(s===step) INST[tr.bass.inst](t,toneOf(tr.key,ch,idx,tr.bass.oct),len*sd,1);
  for(const [s,idx,len] of tr.chords.hits) if(s===step) chordNotes(tr.key,ch,tr.chords.oct).forEach((m,i)=>INST[tr.chords.inst](t+(tr.chords.inst==='strum'?i*.012:0),m,len*sd,1));
  if(tr.arp&&step%tr.arp.every===0){ const pat=tr.arp.pattern||[0,1,2,1]; const idx=pat[(step/tr.arp.every)%pat.length]; INST[tr.arp.inst](t,toneOf(tr.key,ch,idx,tr.arp.oct),sd*2,tr.id==='pop'?.5:1); }
  if(tr.bell&&step===0&&bar%2===0) INST.bell(t,tr.key+24+(bar%4===0?0:3),sd*16,1);
  if(tr.bell&&step===8&&bar%4===3){ /* theremin-ish wobble */ const g=AC.createGain(); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(.05,t+.2); g.gain.linearRampToValueAtTime(.0001,t+sd*8); g.connect(beatBus);
    const o=AC.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(mtof(tr.key+19),t); o.frequency.linearRampToValueAtTime(mtof(tr.key+26),t+sd*4); o.frequency.linearRampToValueAtTime(mtof(tr.key+14),t+sd*8);
    const l=AC.createOscillator(); l.frequency.value=6; const lg=AC.createGain(); lg.gain.value=9; l.connect(lg).connect(o.frequency); o.connect(g); o.start(t); l.start(t); o.stop(t+sd*8+.1); l.stop(t+sd*8+.1); }
  if(tr.organ2&&(step===4||step===12)) chordNotes(tr.key,ch,0).forEach(m=>INST.skank(t+.005,m,sd,.6));
}
for(const id in BEATS) BEATS[id].id=id;

/* ---------- player: loops a beat, or plays a whole song with the words on the beat ---------- */
const PB={on:false,timer:null,tr:null,tempo:1,step:0,bar:0,next:0,plan:null,leadIdx:0,timeouts:[],onEnd:null,endAt:0};
function stepDur(tr,tempo){ return 60/(tr.bpm*tempo)/4; }
function stopAll(keepVoice){ if(!keepVoice) TTS.job++; PB.on=false; clearInterval(PB.timer); PB.timer=null; PB.timeouts.forEach(clearTimeout); PB.timeouts=[]; PB.plan=null; PB.onEnd=null; try{ speechSynthesis.cancel(); }catch(e){} }
function startLoop(id,tempo){ if(!audio()) return; stopAll(); PB.tr=BEATS[id]; PB.tempo=tempo||1; PB.step=0; PB.bar=0; PB.next=AC.currentTime+.08; PB.on=true; PB.timer=setInterval(sched,25); sched(); }
function sched(){
  if(!PB.on) return; const tr=PB.tr;
  // the voice reads each line when the audio clock reaches it, so if the phone pauses the beat the words wait for it
  const pl=PB.plan;
  if(pl&&pl.vbufs){ while(pl.vIdx<pl.words.length&&pl.words[pl.vIdx].t<AC.currentTime+.15){ const k=pl.vIdx++, b=pl.vbufs[k]; if(b&&pl.words[k].t>AC.currentTime-.05){ const t=pl.words[k].t; playVoiceBuf(b,t,pl.voice);
      if(b.offs){ const ln=pl.lines[pl.words[k].li]; b.offs.forEach((o,i)=>{ const w=pl.words[k+i]; if(w&&w.li===pl.words[k].li){ w.t=t+o/b.rate; ln.wt[i]=w.t; } });
        // the tune follows the voice too
        b.offs.forEach((o,i)=>{ const n=pl.notes[k+i]; if(!n) return; const nt=i<b.offs.length-1?t+b.offs[i+1]/b.rate:t+b.buf.duration/b.rate; n.t=t+o/b.rate; n.d=Math.max(.08,(nt-n.t)*.9); }); } } } }
  else if(pl&&pl.voice&&pl.voice!=='me'){ while(pl.spk<pl.lines.length&&AC.currentTime>=pl.lines[pl.spk].t-.12){ const ln=pl.lines[pl.spk++];
      if(AC.currentTime>ln.t+ln.dur*.6) continue; const v=pl.voice, need=ln.words.length/(ln.dur*.9);
      speak(ln.words.join(' '),v==='sing'?clamp(need/2.4,.6,1.5):clamp(need/2.6,.75,1.8),v==='robot'?.2:v==='sing'?1.35:1); } }
  while(PB.next<AC.currentTime+.15){
    const sd=stepDur(tr,PB.tempo);
    if(PB.plan&&PB.bar>=PB.plan.totalBars){ // song is over: one last hit, then stop
      DRUM.crash(PB.next,1); DRUM.kick(PB.next,1); INST.pad(PB.next,tr.key,sd*8,.8);
      const endIn=(PB.next-AC.currentTime)*1000+900, cb=PB.onEnd; clearInterval(PB.timer); PB.on=false;
      PB.timeouts.push(setTimeout(()=>{ PB.plan=null; cb&&cb(); },endIn)); return; }
    const sw=(PB.step%2===1&&tr.swing)?tr.swing*sd:0;
    playStep(tr,PB.step,PB.bar,PB.next+sw,sd);
    PB.next+=sd; PB.step++; if(PB.step>=tr.steps){ PB.step=0; PB.bar++; }
  }
  if(PB.plan){ const L=PB.plan.notes; while(PB.leadIdx<L.length&&L[PB.leadIdx].t<AC.currentTime+.15){ playLead(L[PB.leadIdx]); PB.leadIdx++; } }
}
/* lay every line on the beat. Bar 0 is the intro bar. Up to 8 words fit a bar (on 8th notes); longer lines take more bars. */
function buildPlan(sg,t0){
  const tr=BEATS[sg.beat]||BEATS.hiphop, sd=stepDur(tr,sg.tempo), spb=tr.steps, slots=spb/2, labels=orderLabels(sg);
  const lines=[], words=[], notes=[]; let bar=1;
  sg.order.forEach((id,oi)=>{ const p=partById(sg,id); if(!p) return;
    p.lines.forEach((l,pli)=>{ if(!l.length) return; const n=l.length, bars=Math.max(1,Math.ceil(n/slots)), S2=bars*slots;
      const li=lines.length, ln={oi,pli,part:labels[oi],type:p.type,words:l,bar,bars,t:t0+bar*spb*sd,dur:bars*spb*sd,wt:[]};
      for(let i=0;i<n;i++){ const pos=Math.round(i*S2/n), nextPos=i<n-1?Math.round((i+1)*S2/n):S2; const t=t0+(bar*spb+pos*2)*sd, d=(nextPos-pos)*2*sd;
        ln.wt.push(t); words.push({t,d,li,wi:i,w:l[i],bar:bar+Math.floor(pos*2/spb)}); }
      lines.push(ln); bar+=bars; }); });
  // melody: one note per word, picked from the chord of that bar, walking up and down
  let prev=null;
  words.forEach((w,k)=>{ const ch=tr.prog[w.bar%tr.prog.length]; const pool=[]; const base=tr.key>=60?tr.key-12:tr.key; for(const o of [12,24]) chordNotes(base,ch,o).forEach(m=>pool.push(m));
    pool.sort((a,b)=>a-b); let h=0; for(const c of w.w+k) h=(h*31+c.charCodeAt(0))>>>0;
    let m; const last=k===words.length-1||words[k+1].li!==w.li;
    if(prev==null) m=pool[2]; else { const near=pool.filter(x=>Math.abs(x-prev)<=5&&x!==prev); m=near.length?near[h%near.length]:pool[h%pool.length]; }
    if(last) m=pool.reduce((b,x)=>Math.abs(x-m)<Math.abs(b-m)&&(x-base)%12===(ch[0]+120)%12?x:b,pool.find(x=>(x-base)%12===(ch[0]+120)%12)||m);
    prev=m; notes.push({t:w.t,d:Math.min(w.d,sd*8)*.88,m}); });
  return {tr,sd,lines,words,notes,t0,totalBars:bar+1,end:t0+(bar+1)*spb*sd};
}
function playLead(n){ const v=S.voice||'rap';
  if(v==='robot'){ const g=vca(n.t,.06,.004,Math.max(.06,Math.min(.18,n.d)),leadBus); oscAt('square',mtof(n.m-12),n.t,n.t+.2,lp(1800,6,g)); return; }
  if(v==='rap') return;                      // rap: no tune, just the beat and the words
  if(v==='me'&&!S.guide) return;
  // "ooh" singing synth: saw through two vowel filters, with a little vibrato
  const end=n.t+n.d, g=AC.createGain(); const peak=v==='me'?.05:.08;
  g.gain.setValueAtTime(.0001,n.t); g.gain.linearRampToValueAtTime(peak,n.t+.04); g.gain.setValueAtTime(peak,Math.max(n.t+.05,end-.06)); g.gain.linearRampToValueAtTime(.0001,end); g.connect(leadBus);
  const f1=AC.createBiquadFilter(); f1.type='bandpass'; f1.frequency.value=420; f1.Q.value=5; f1.connect(g);
  const f2=AC.createBiquadFilter(); f2.type='bandpass'; f2.frequency.value=880; f2.Q.value=7; const g2=AC.createGain(); g2.gain.value=.6; f2.connect(g2).connect(g);
  const o=AC.createOscillator(); o.type='sawtooth'; o.frequency.setValueAtTime(mtof(n.m),n.t); o.connect(f1); o.connect(f2);
  const l=AC.createOscillator(); l.frequency.value=5.2; const lg=AC.createGain(); lg.gain.setValueAtTime(0,n.t); lg.gain.linearRampToValueAtTime(mtof(n.m)*.012,n.t+.2); l.connect(lg).connect(o.frequency);
  o.start(n.t); l.start(n.t); o.stop(end+.05); l.stop(end+.05); }

/* talking voice: the phone's built in speech, one line at a time, sped up to fit the bar */
let voicePick=null;
function pickVoice(){ if(voicePick!==null) return voicePick; try{ const vs=speechSynthesis.getVoices(); if(!vs.length) return null;
  voicePick=vs.find(v=>/en-US/i.test(v.lang)&&/Samantha|Aaron|Nicky|Google US/i.test(v.name))||vs.find(v=>/^en[-_]US/i.test(v.lang))||vs.find(v=>/^en/i.test(v.lang))||vs[0]; }catch(e){ voicePick=null; } return voicePick; }
try{ speechSynthesis.onvoiceschanged=()=>{ voicePick=null; pickVoice(); }; }catch(e){}
function speak(text,rate,pitch){ if(!S.sound||!window.speechSynthesis) return;
  const say=()=>{ try{ const u=new SpeechSynthesisUtterance(text); const vp=pickVoice(); if(vp) u.voice=vp; u.lang=(vp&&vp.lang)||'en-US'; u.rate=rate||1; u.pitch=pitch||1; u.volume=1; const wake=()=>{ if(AC&&AC.state!=='running'&&AC.state!=='closed') AC.resume().catch(()=>{}); }; u.onstart=wake; u.onend=wake; speechSynthesis.speak(u); }catch(e){} };
  try{ if(speechSynthesis.speaking||speechSynthesis.pending){ speechSynthesis.cancel(); setTimeout(say,60); } else say(); }catch(e){} }
/* iPhone only lets a page talk after it has spoken once inside a tap, so every Play/Listen tap says a silent word first */
function unlockSpeech(){ if(!window.speechSynthesis) return; try{ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance('ready'); u.volume=0; u.rate=2; const vp=pickVoice(); if(vp) u.voice=vp; speechSynthesis.speak(u); if(speechSynthesis.paused) speechSynthesis.resume(); }catch(e){} }
/* call at the start of a tap: wakes speech, then waits for the audio clock to really be running */
async function readyAudio(phoneVoice){ if(!audio()) return false; if(phoneVoice) unlockSpeech(); try{ if(navigator.audioSession&&!REC.on) navigator.audioSession.type=phoneVoice?'ambient':'playback'; }catch(e){}
  if(AC.state!=='running'){ try{ await AC.resume(); }catch(e){} } for(let i=0;i<20&&AC.state!=='running';i++) await new Promise(r=>setTimeout(r,25)); return true; }
function sayShort(text){ speak(text,1,1.15); }

function playSong(sg,opts){ opts=opts||{}; if(!audio()) return null; stopAll(true);
  const tr=BEATS[sg.beat]||BEATS.hiphop; const t0=AC.currentTime+.25; const plan=buildPlan(sg,t0);
  PB.tr=tr; PB.tempo=sg.tempo; PB.step=0; PB.bar=0; PB.next=t0; PB.plan=plan; PB.leadIdx=0; PB.on=true; PB.onEnd=opts.onEnd||null;
  const v=opts.voice||S.voice;
  plan.voice=v; plan.spk=0; plan.vIdx=0; if(opts.bufs&&opts.bufs.length===plan.words.length) plan.vbufs=opts.bufs;
  PB.timer=setInterval(sched,25); sched(); return plan; }

/* ---------- the game's own voice ----------
   iPhone pauses web sound whenever its built-in speech talks, so the words are made here instead
   (voice.js: eSpeak, GPL) and played as sound clips on each word's beat, through the same speakers as the beat. */
const TTS={p:null,cache:new Map(),bus:null,robot:null,url:null,calls:0,job:0};
/* eSpeak wears out after a few dozen calls, so it is started fresh every 28 calls. Each call makes a whole line, so that is rare */
function loadTTS(){ if(TTS.p) return TTS.p; TTS.p=(async()=>{ try{
    if(!TTS.url){ const r=await fetch('voice.js?v=1'); if(!r.ok) throw 0; TTS.url=URL.createObjectURL(new Blob([await r.text()],{type:'text/javascript'})); }
    window.SPVoice=null; TTS.calls=0;
    // the engine hooks page unload, which would keep every old copy in memory, so that one hook is skipped
    const addEv=window.addEventListener; window.addEventListener=function(t,...a){ if(t==='unload') return; return addEv.call(this,t,...a); };
    return await new Promise(res=>{ const s=document.createElement('script'); s.src=TTS.url; const done=ok=>{ clearTimeout(to); window.addEventListener=addEv; s.remove(); res(ok); }; const to=setTimeout(()=>done(false),20000);
      s.onload=()=>done(!!window.SPVoice); s.onerror=()=>done(false); document.head.appendChild(s); });
  }catch(e){ return false; } })().then(ok=>{ if(!ok) TTS.p=null; return ok; }); return TTS.p; }
async function freshTTS(){ TTS.p=null; return loadTTS(); }
async function synth(word,opts){ if(TTS.calls>=28) await freshTTS();
  for(let k=0;k<2;k++){ try{ TTS.calls++; const ab=window.SPVoice.speak(word,opts); if(ab&&ab.byteLength>100) return ab; }catch(e){} await freshTTS(); }
  throw new Error('voice failed'); }
function voiceBus(){ if(!TTS.bus){ TTS.bus=AC.createGain(); TTS.bus.gain.value=1.25; TTS.bus.connect(comp);
    // robot voice: the words go through a buzzing ring modulator
    const rm=AC.createGain(); rm.gain.value=0; const o=AC.createOscillator(); o.type='sine'; o.frequency.value=55; o.connect(rm.gain); o.start(); const out=AC.createGain(); out.gain.value=1.6; rm.connect(out).connect(TTS.bus); TTS.robot=rm; }
  return TTS.bus; }
function decode(ab){ return new Promise((res,rej)=>{ try{ const r=AC.decodeAudioData(ab,res,rej); if(r&&r.then) r.then(res,rej); }catch(e){ rej(e); } }); }
function trimBuf(b){ const d=b.getChannelData(0); let a=0, z=d.length-1; while(a<z&&Math.abs(d[a])<.015) a++; while(z>a&&Math.abs(d[z])<.015) z--; a=Math.max(0,a-40); z=Math.min(d.length-1,z+200);
  const n=Math.max(1,z-a+1), out=AC.createBuffer(1,n,b.sampleRate); out.getChannelData(0).set(d.subarray(a,a+n)); return out; }
/* singers: each one is an eSpeak voice with its own pitch, and a speed-up or slow-down of the clip */
const SINGERS=[{id:'star',n:'Star',variant:'m3',pitch:45,rate:1},{id:'deep',n:'Deep',variant:'m1',pitch:8,rate:.86},{id:'high',n:'High',variant:'f2',pitch:72,rate:1},
  {id:'kid',n:'Kid',variant:'f5',pitch:92,rate:1.14},{id:'chipmunk',n:'Chipmunk',variant:'m3',pitch:70,rate:1.65},{id:'monster',n:'Monster',variant:'m7',pitch:0,rate:.74},
  {id:'croaky',n:'Croaky',variant:'croak',pitch:60,rate:1},{id:'whisper',n:'Whisper',variant:'whisper',pitch:50,rate:1}];
function singer(){ return SINGERS.find(x=>x.id===S.singer)||SINGERS[0]; }
function voiceOpts(v,m,ch){ ch=ch||singer(); const o={variant:ch.variant,amplitude:ch.id==='whisper'?190:150};
  if(v==='sing') return Object.assign(o,{pitch:clamp(ch.pitch-45+Math.round((m-52)*3.2),0,99),speed:135});
  if(v==='robot') return Object.assign(o,{pitch:clamp(ch.pitch-20,0,99),speed:165}); return Object.assign(o,{pitch:ch.pitch,speed:180}); }
/* one eSpeak call per line, said as one smooth phrase and fitted to the line's bars.
   Tiny gaps between words let the game find where each word starts, so the words still light up as they are said. */
const clean=w=>String(w).replace(/[^a-z0-9' -]/gi,'')||'la';
function wordStarts(b,gap){ const d=b.getChannelData(0), sr=b.sampleRate, win=Math.round(sr*.01), en=[];
  for(let i=0;i<d.length;i+=win){ let m=0; const e=Math.min(d.length,i+win); for(let j=i;j<e;j++){ const x=d[j]<0?-d[j]:d[j]; if(x>m) m=x; } en.push(m>.02); }
  const st=[]; let on=false, q=gap; for(let k=0;k<en.length;k++){ if(en[k]){ if(!on&&q>=gap) st.push(k*win/sr); on=true; q=0; } else { q++; if(q>=gap) on=false; } } return st; }
async function lineClips(words,v,ch,slots,notes,lineDur){ const mean=notes.reduce((a,b)=>a+b,0)/notes.length, o=voiceOpts(v,mean,ch), text=words.map(clean).join(' ');
  const key=[text.toLowerCase(),v,ch.id,o.pitch,Math.round(lineDur*20)].join('|'); if(TTS.cache.has(key)) return TTS.cache.get(key);
  const target=lineDur*(v==='sing'?.92:.86);
  const mk=async speed=>trimBuf(await decode(await synth(text,Object.assign({},o,{speed,wordgap:5,rawdata:'arraybuffer'}))));
  let speed=o.speed, b=await mk(speed), pl=b.duration/ch.rate;
  if(pl>target&&speed<370){ speed=Math.min(370,Math.round(speed*pl/target)); b=await mk(speed); }
  else if(pl<target*.5&&speed>135){ speed=Math.max(130,Math.round(speed*pl/(target*.6))); b=await mk(speed); }
  pl=b.duration/ch.rate; const rate=ch.rate*(pl>target?Math.min(1.35,pl/target):1);
  let offs=null; for(const gap of [5,4,6,3,7]){ const st=wordStarts(b,gap); if(st.length===words.length){ offs=st.map((x,i)=>i?x:0); break; } }
  if(!offs){ // couldn't hear every gap: spread the start times by word length instead
    const wts=words.map(w=>clean(w).length+2), sum=wts.reduce((a,b)=>a+b,0); let acc=0; offs=wts.map(x=>{ const o=acc/sum*b.duration; acc+=x; return o; }); }
  const out=[{buf:b,rate,offs},...words.slice(1).map(()=>null)]; TTS.cache.set(key,out); while(TTS.cache.size>150) TTS.cache.delete(TTS.cache.keys().next().value); return out; }
/* say a short line right now, to hear a singer */
async function previewSinger(){ if(!audio()||!(await loadTTS())) { toast('The voice could not load'); return; } await readyAudio(false);
  const sg=song(); const first=sg&&sg.parts.flatMap(p=>p.lines).find(l=>l.length); const words=(first?first.slice(0,6):['let\'s','sing','a','song']);
  const v=S.voice==='me'?'rap':S.voice, sd=.36, clips=await lineClips(words,v,singer(),words.map(()=>sd),words.map((_,i)=>[64,67,69,67,64,62][i%6]),sd*words.length);
  if(clips[0]) playVoiceBuf(clips[0],AC.currentTime+.06,v); }
/* makes the clips for the song, one call per line. It waits only for the first lines, then keeps making the rest
   while the song plays (always well ahead of the singing). Returns null if the voice can't load (then the phone's voice is used). */
async function prepVoice(sg,v){ if(v==='me') return null; if(!(await loadTTS())) return null; const plan=buildPlan(sg,0), out=new Array(plan.words.length).fill(null), ch=singer(), job=++TTS.job;
  let firstDone; const first=new Promise(r=>firstDone=r); let ok=true;
  (async()=>{ let start=0; for(let li=0;li<plan.lines.length;li++){ const ln=plan.lines[li], n=ln.words.length, idx=Array.from({length:n},(_,k)=>start+k); start+=n;
      if(job!==TTS.job) return; try{ const c=await lineClips(ln.words,v,ch,idx.map(i=>plan.words[i].d),idx.map(i=>plan.notes[i].m),ln.dur); c.forEach((x,k)=>{ out[idx[k]]=x; }); }
      catch(e){ console.warn('voice prep failed',e&&e.message||e); if(li<3){ ok=false; firstDone(); return; } }
      if(li===Math.min(3,plan.lines.length-1)) firstDone(); await new Promise(r=>setTimeout(r,0)); } firstDone(); })();
  await first; return ok?out:null; }
function playVoiceBuf(clip,t,v){ const s=AC.createBufferSource(); s.buffer=clip.buf; s.playbackRate.value=clip.rate; const g=AC.createGain(); g.gain.value=1; s.connect(g);
  const bus=voiceBus(); if(v==='robot'){ g.connect(TTS.robot); const dry=AC.createGain(); dry.gain.value=.35; g.connect(dry).connect(bus); } else g.connect(bus);
  if(REC.on&&REC.mix) g.connect(REC.mix); s.start(t); }

/* ---------- karaoke screen (also the picture in the saved video) ---------- */
const KV={canvas:null,raf:0,tall:false,video:null,camStream:null,eq:new Uint8Array(64)};
function karaFont(px,disp){ return `${disp?'400':'800'} ${px}px ${disp?'Bungee':'"Baloo 2"'}, system-ui, sans-serif`; }
function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function wrapWords(c,words,maxW){ const rows=[[]]; let w=0; const sp=c.measureText(' ').width;
  words.forEach((wd,i)=>{ const ww=c.measureText(wd).width; if(rows[rows.length-1].length&&w+sp+ww>maxW){ rows.push([]); w=0; } const row=rows[rows.length-1]; row.push({wd,i,ww}); w+=(row.length>1?sp:0)+ww; }); return rows; }
function drawKara(){
  const cv=KV.canvas; if(!cv||!cv.isConnected){ cancelAnimationFrame(KV.raf); KV.raf=0; return; }
  KV.raf=requestAnimationFrame(drawKara);
  const c=cv.getContext('2d'), W=cv.width, H=cv.height, u=Math.min(W,H*.75)/100; const sg=song(); if(!sg) return;
  const tr=BEATS[sg.beat]||BEATS.hiphop; const now=AC?AC.currentTime:0, plan=PB.plan;
  // background: deep teal with the beat's colour glowing, and 70s stripes
  const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#0C2731'); g.addColorStop(1,'#16505C'); c.fillStyle=g; c.fillRect(0,0,W,H);
  const pulse=plan&&now>=plan.t0?1-((now-plan.t0)/(plan.sd*4)%1):0;
  const rg=c.createRadialGradient(W/2,H*.45,0,W/2,H*.45,Math.max(W,H)*.7); rg.addColorStop(0,tr.col+(pulse>0?'88':'55')); rg.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=rg; c.fillRect(0,0,W,H);
  const sh=Math.max(6,u*1.6); ['#EF4B2F','#F7892B','#FCC23A'].forEach((col,i)=>{ c.fillStyle=col; c.fillRect(0,H-sh*(3-i),W,sh); });
  // equalizer bars
  if(analyser&&(PB.on||REC.on)){ analyser.getByteFrequencyData(KV.eq); } else KV.eq.fill(0);
  const nb=24, bw=W/nb; for(let i=0;i<nb;i++){ const v=KV.eq[Math.floor(i*1.6)+1]/255; const h=v*H*.16; c.fillStyle=['#EF4B2F','#F7892B','#FCC23A','#9EE0D4'][i%4]; c.globalAlpha=.55; rr(c,i*bw+bw*.18,H-sh*3-h-2,bw*.64,h,Math.min(6,bw*.3)); c.fill(); }
  c.globalAlpha=1;
  // title
  c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#FFF4DE';
  let ts=Math.min(u*7,W*.07); c.font=karaFont(ts,true); while(c.measureText(sg.title).width>W*.86&&ts>10){ ts-=1; c.font=karaFont(ts,true); }
  c.fillText(sg.title,W/2,H*.08);
  c.font=karaFont(Math.max(11,u*3.6)); c.fillStyle='#9EE0D4'; c.fillText(`${tr.name} · ${tr.style}`,W/2,H*.08+ts*.95);
  // selfie
  if(KV.video&&KV.video.readyState>=2){ const r=Math.min(W,H)*.15, cx=W-r-u*4, cy=H*.2+r*.2; c.save(); c.beginPath(); c.arc(cx,cy,r,0,Math.PI*2); c.clip();
    const vw=KV.video.videoWidth, vh=KV.video.videoHeight, s=Math.max(2*r/vw,2*r/vh); c.translate(cx,cy); c.scale(-1,1); c.drawImage(KV.video,-vw*s/2,-vh*s/2,vw*s,vh*s); c.restore();
    c.lineWidth=Math.max(3,u); c.strokeStyle='#FCC23A'; c.beginPath(); c.arc(cx,cy,r,0,Math.PI*2); c.stroke(); }
  // which line is up
  let li=-1, ln=null, state='idle';
  if(plan){ if(now<plan.lines[0].t) state='intro'; else { state='sing'; for(let i=0;i<plan.lines.length;i++) if(now>=plan.lines[i].t-.05) li=i; ln=plan.lines[li]; if(now>plan.lines[plan.lines.length-1].t+plan.lines[plan.lines.length-1].dur) state='outro'; } }
  const midY=H*.47, maxW=W*.86;
  if(state==='idle'||!plan){ const all=[]; sg.order.forEach(id=>{ const p=partById(sg,id); if(p) p.lines.forEach(l=>{ if(l.length) all.push(l); }); });
    c.font=karaFont(Math.min(u*9,48),true); c.fillStyle='#FCC23A'; c.fillText(all.length?'Ready to sing!':'No words yet',W/2,midY-u*12);
    c.font=karaFont(Math.min(u*5.4,30)); c.fillStyle='#FFF4DE'; c.globalAlpha=.85;
    all.slice(0,3).forEach((l,i)=>{ let t=l.join(' '); while(c.measureText(t).width>maxW&&t.length>4) t=t.slice(0,-2); c.fillText(t,W/2,midY+u*1+i*u*8); }); c.globalAlpha=1; return; }
  if(state==='intro'){ const left=plan.lines[0].t-now, beat=plan.sd*(plan.tr.steps/4); const n=Math.ceil(left/beat);
    c.font=karaFont(Math.min(u*7,40),true); c.fillStyle='#FFF4DE'; c.fillText('Get ready…',W/2,midY-u*14);
    if(n<=4&&n>=1){ c.font=karaFont(Math.min(u*26,150),true); c.fillStyle='#FCC23A'; c.fillText(String(n),W/2,midY+u*6); }
    drawLine(c,plan.lines[0],-1,W/2,midY+u*28,maxW,u*.72,.6,now); return; }
  if(state==='outro'){ c.font=karaFont(Math.min(u*11,64),true); c.fillStyle='#FCC23A'; c.fillText('The end!',W/2,midY); c.font=karaFont(Math.min(u*5,28)); c.fillStyle='#FFF4DE'; c.fillText('Take a bow',W/2,midY+u*10); return; }
  // part label pill
  c.font=karaFont(Math.max(12,u*3.8)); const lab=ln.part.toUpperCase(); const lw=c.measureText(lab).width+u*6; const pc={verse:'#FFE1C2',chorus:'#BDEBE3',bridge:'#FFD3CC'}[ln.type]||'#EAE0FF';
  c.fillStyle=pc; rr(c,W/2-lw/2,midY-u*24,lw,u*6.5,u*3.2); c.fill(); c.lineWidth=Math.max(2,u*.6); c.strokeStyle=D; c.stroke(); c.fillStyle=D; c.fillText(lab,W/2,midY-u*20.6);
  drawLine(c,ln,li,W/2,midY,maxW,u,1,now);
  const nx=plan.lines[li+1]; if(nx) drawLine(c,nx,-1,W/2,midY+u*26,maxW,u*.62,.55,now);
}
function drawLine(c,ln,li,cx,cy,maxW,u,alpha,now){
  let fs=Math.min(u*9.5,64); c.font=karaFont(fs); let rows=wrapWords(c,ln.words,maxW); while(rows.length>3&&fs>12){ fs-=2; c.font=karaFont(fs); rows=wrapWords(c,ln.words,maxW); }
  const lh=fs*1.18, top=cy-(rows.length-1)*lh/2, sp=c.measureText(' ').width; c.textAlign='left'; c.globalAlpha=alpha;
  rows.forEach((row,ri)=>{ const tw=row.reduce((a,x)=>a+x.ww,0)+sp*(row.length-1); let x=cx-tw/2; const y=top+ri*lh;
    row.forEach(it=>{ const t=ln.wt[it.i], nextT=it.i<ln.wt.length-1?ln.wt[it.i+1]:ln.t+ln.dur; const lit=li>=0&&now>=t-.03, curW=lit&&now<nextT;
      if(curW){ c.fillStyle='#FCC23A'; c.save(); const pad=fs*.12; rr(c,x-pad,y-fs*.58,it.ww+pad*2,fs*1.08,fs*.25); c.fill(); c.restore(); c.fillStyle=D; }
      else c.fillStyle=lit?'#FCC23A':'#FFF4DE';
      c.fillText(it.wd,x,y); x+=it.ww+sp; }); });
  c.globalAlpha=1; c.textAlign='center'; }
function sizeKara(){ const cv=KV.canvas; if(!cv) return; if(KV.tall){ cv.width=720; cv.height=1280; cv.classList.add('tall'); return; }
  cv.classList.remove('tall'); const r=cv.getBoundingClientRect(), dpr=Math.min(2,window.devicePixelRatio||1); cv.width=Math.max(200,Math.round(r.width*dpr)); cv.height=Math.max(200,Math.round(r.height*dpr)); }

/* ---------- recording: your voice + the beat, saved as a video with the words ---------- */
const REC={on:false,rec:null,chunks:[],stream:null,mic:null,micGain:null,mime:''};
function pickMime(){ const c=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm']; for(const m of c){ try{ if(MediaRecorder.isTypeSupported(m)) return m; }catch(e){} } return ''; }
async function startRecording(){
  const sg=song(); if(!sg||!lineCount(sg)){ toast('Write some words first'); return; }
  if(!window.MediaRecorder||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!HTMLCanvasElement.prototype.captureStream){ modal(`<h2>No recording here</h2><p>This browser can't record. On iPhone, open the game in Safari.</p><button class="btn go" data-act="closeModal">OK</button>`); return; }
  if(!audio()) return; stopAll();
  try{ if(navigator.audioSession) navigator.audioSession.type='play-and-record'; }catch(e){}
  let stream; try{ stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:true},video:S.cam?{facingMode:'user',width:{ideal:640},height:{ideal:640}}:false}); }
  catch(e){ try{ if(navigator.audioSession) navigator.audioSession.type='auto'; }catch(_){} modal(`<h2>Microphone is off</h2><p>To record, allow the microphone${S.cam?' and camera':''}. On iPhone: Settings, Safari, Microphone, Allow.</p><button class="btn go" data-act="closeModal">OK</button>`); return; }
  if(AC.state!=='running') await AC.resume();
  REC.stream=stream; if(!recDest){ recDest=AC.createMediaStreamDestination(); REC.mix=AC.createDynamicsCompressor(); REC.mix.threshold.value=-10; REC.mix.ratio.value=6; REC.mix.connect(recDest); beatBus.connect(REC.mix); }
  REC.mic=AC.createMediaStreamSource(stream); REC.micGain=AC.createGain(); REC.micGain.gain.value=1.2; REC.mic.connect(REC.micGain); REC.micGain.connect(REC.mix); REC.micGain.connect(analyser);
  if(S.cam&&stream.getVideoTracks().length){ const v=document.createElement('video'); v.muted=true; v.playsInline=true; v.setAttribute('playsinline',''); v.srcObject=stream; try{ await v.play(); }catch(e){} KV.video=v; }
  KV.tall=true; sizeKara(); if(!KV.raf) drawKara();
  const vs=KV.canvas.captureStream(30); const ms=new MediaStream([...vs.getVideoTracks(),...recDest.stream.getAudioTracks()]);
  REC.mime=pickMime(); try{ REC.rec=REC.mime?new MediaRecorder(ms,{mimeType:REC.mime,videoBitsPerSecond:2500000}):new MediaRecorder(ms); }catch(e){ REC.rec=new MediaRecorder(ms); }
  REC.chunks=[]; REC.rec.ondataavailable=e=>{ if(e.data&&e.data.size) REC.chunks.push(e.data); }; REC.rec.onstop=finishRecording;
  REC.rec.start(1000); REC.on=true; render();
  const prevVoice=S.voice; S.voice='me';
  playSong(sg,{voice:'me',onEnd:()=>{ S.voice=prevVoice; stopRecording(); }}); PB.prevVoice=prevVoice;
}
function stopRecording(){ if(!REC.on) return; REC.on=false; if(PB.prevVoice){ S.voice=PB.prevVoice; PB.prevVoice=null; } stopAll();
  setTimeout(()=>{ try{ if(REC.rec&&REC.rec.state!=='inactive') REC.rec.stop(); else finishRecording(); }catch(e){ finishRecording(); } },300); }
async function finishRecording(){
  if(REC.stream){ REC.stream.getTracks().forEach(t=>t.stop()); REC.stream=null; } try{ REC.mic&&REC.mic.disconnect(); REC.micGain&&REC.micGain.disconnect(); }catch(e){}
  KV.video=null; KV.tall=false; try{ if(navigator.audioSession) navigator.audioSession.type='auto'; }catch(e){}
  const chunks=REC.chunks; REC.chunks=[]; const type=(REC.rec&&REC.rec.mimeType)||(chunks[0]&&chunks[0].type)||'video/mp4'; REC.rec=null;
  render(); if(!chunks.length){ toast('Nothing was recorded'); return; }
  const blob=new Blob(chunks,{type}); const sg=song(); const vid={id:uid(),songId:sg?sg.id:null,title:sg?sg.title:'My song',created:Date.now(),type,blob};
  try{ await idbPut(vid); }catch(e){}
  if(sg&&!sg.recorded){ sg.recorded=true; touch(sg); addStars(1,'Recorded!'); } award('record');
  showVideo(vid); }
function showVideo(vid){ const url=URL.createObjectURL(vid.blob); KV.lastUrl&&URL.revokeObjectURL(KV.lastUrl); KV.lastUrl=url; KV.lastVid=vid;
  modal(`<h2>${esc(vid.title)}</h2><video src="${url}" controls playsinline></video>
    <button class="btn go big" data-act="saveVid">${ICONS.share}Save to phone</button>
    <p class="hint">Tap <b>Save to phone</b>, then <b>Save Video</b> to put it in Photos.</p>
    <button class="btn" data-act="closeModal">Done</button>`); }
async function saveVideo(vid){ const ext=/mp4/.test(vid.type)?'mp4':'webm'; const name=(vid.title||'song').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').slice(0,40)||'song';
  const file=new File([vid.blob],`${name}.${ext}`,{type:vid.type.split(';')[0]});
  if(navigator.canShare&&navigator.canShare({files:[file]})){ try{ await navigator.share({files:[file],title:vid.title}); return; }catch(e){ if(e&&e.name==='AbortError') return; } }
  const a=document.createElement('a'); a.href=URL.createObjectURL(file); a.download=file.name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },2000); }

/* videos live in the phone's own storage (IndexedDB) */
function idb(){ return new Promise((res,rej)=>{ const r=indexedDB.open('singingParty',1); r.onupgradeneeded=()=>{ const db=r.result; if(!db.objectStoreNames.contains('videos')){ const s=db.createObjectStore('videos',{keyPath:'id'}); s.createIndex('song','songId'); } }; r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); }
async function idbPut(v){ const db=await idb(); return new Promise((res,rej)=>{ const tx=db.transaction('videos','readwrite'); tx.objectStore('videos').put(v); tx.oncomplete=()=>res(); tx.onerror=()=>rej(tx.error); }); }
async function idbAll(){ const db=await idb(); return new Promise((res,rej)=>{ const tx=db.transaction('videos','readonly'); const r=tx.objectStore('videos').getAll(); r.onsuccess=()=>res(r.result||[]); r.onerror=()=>rej(r.error); }); }
async function idbDel(id){ const db=await idb(); return new Promise((res,rej)=>{ const tx=db.transaction('videos','readwrite'); tx.objectStore('videos').delete(id); tx.oncomplete=()=>res(); tx.onerror=()=>rej(tx.error); }); }
/* ---------- screens ---------- */
const stage=$('#stage'), panel=$('#panel');
let screen='home', ed={sel:0,line:0,tab:'Start',rhyme:null,ret:'write'}, playQueue=[];
const TITLES={home:['Write. Sing. Record.','Singing Party'],write:['Write a song',null],beats:['Pick a beat','Beats'],sing:['Sing along',null],book:['Your songs','Songbook'],albums:['Your records','Albums'],stars:['Your stars','Gold records']};
function go(name,opts){ opts=opts||{}; if(REC.on) return; if(name!==screen&&(PB.on||PB.plan)) stopAll(); if(screen==='sing'&&name!=='sing') playQueue=[];
  screen=name; Object.assign(ed,opts); closeModal(); render(); }
function render(){
  const t=TITLES[screen]||TITLES.home, sg=song();
  $('#sub').textContent=t[0]; $('#ttl').textContent=t[1]||(sg?sg.title:'Singing Party');
  $('#homeBtn').style.visibility=screen==='home'?'hidden':'visible';
  $('#starN').textContent=S.stars;
  panel.className='panel'; panel.style.maxHeight=''; stage.hidden=false;
  (R[screen]||R.home)();
}
const R={};

R.home=function(){
  let s=`<svg class="scene" viewBox="0 0 400 420" preserveAspectRatio="xMidYMid meet">`;
  for(let i=0;i<7;i++) s+=`<g class="floaty" style="animation-delay:${i*.45}s"><g transform="translate(${60+i*48} ${300-(i%3)*30})">${i%2?`<path d="M0 0 V-26 L16 -30 V-6" fill="none" stroke="#FCC23A" stroke-width="4"/><circle cx="-4" cy="0" r="6" fill="#FCC23A"/><circle cx="12" cy="-4" r="6" fill="#FCC23A"/>`:`<path d="M0 0 V-28 Q10 -24 14 -16" fill="none" stroke="#9EE0D4" stroke-width="4"/><circle cx="-5" cy="0" r="7" fill="#9EE0D4"/>`}</g></g>`;
  s+=`<g class="bob">${cassette(200,205,1.55,{mic:true,spin:true})}</g>`;
  s+=`<text x="200" y="60" text-anchor="middle" font-family="Bungee,sans-serif" font-size="40" fill="#FCC23A" stroke="#2B1D16" stroke-width="7" paint-order="stroke">SINGING</text>`;
  s+=`<text x="200" y="102" text-anchor="middle" font-family="Bungee,sans-serif" font-size="40" fill="#EF4B2F" stroke="#2B1D16" stroke-width="7" paint-order="stroke">PARTY</text>`;
  s+=`<text x="200" y="400" text-anchor="middle" font-family="'Baloo 2',sans-serif" font-weight="800" font-size="19" fill="#FFF4DE">${S.songs.length?`${S.songs.length} song${S.songs.length>1?'s':''} · ${S.albums.length} album${S.albums.length===1?'':'s'}`:'Write your first song!'}</text></svg>`;
  stage.innerHTML=s;
  const sg=song();
  panel.innerHTML=`<button class="btn big go" data-act="newSong">${ICONS.plus}New song</button>
    ${sg?`<button class="btn big sun" data-act="goto" data-v="write">${ICONS.pencil}Keep writing: ${esc(sg.title.length>16?sg.title.slice(0,15)+'…':sg.title)}</button>`:''}
    <div class="grid">
      <button class="btn" data-act="goto" data-v="book">${ICONS.book}Songs</button>
      <button class="btn" data-act="goto" data-v="albums">${ICONS.disc}Albums</button>
      <button class="btn" data-act="goto" data-v="stars">${ICONS.trophy}Stars</button>
    </div><p class="ver">v${VERSION}</p>`;
};

/* --- write --- */
function curPart(sg){ ed.sel=clamp(ed.sel,0,sg.order.length-1); return partById(sg,sg.order[ed.sel]); }
function curLine(p){ ed.line=clamp(ed.line,0,p.lines.length-1); return p.lines[ed.line]; }
function rhymeTarget(p){ if(ed.rhyme) return ed.rhyme; for(let i=ed.line-1;i>=0;i--) if(p.lines[i].length) return p.lines[i][p.lines[i].length-1];
  // first line of a part: rhyme with the end of the part before it
  const sg=song(); for(let k=ed.sel-1;k>=0;k--){ const q=partById(sg,sg.order[k]); if(q&&q.id!==p.id){ for(let i=q.lines.length-1;i>=0;i--) if(q.lines[i].length) return q.lines[i][q.lines[i].length-1]; } }
  return null; }
R.write=function(){
  const sg=song(); if(!sg){ go('home'); return; }
  const labels=orderLabels(sg), p=curPart(sg), listening=!!PB.plan; curLine(p);
  const chips=sg.order.map((id,i)=>{ const q=partById(sg,id); const rep=q.type==='chorus'&&sg.order.indexOf(id)!==i; return `<button class="chip ${q.type} ${i===ed.sel?'sel':''}" data-act="selPart" data-v="${i}">${labels[i]}${rep?'<span class="rep">again</span>':''}</button>`; }).join('');
  const lines=p.lines.map((l,li)=>`<div class="line ${li===ed.line?'cur':''}" data-act="selLine" data-v="${li}">${l.length?l.map((w,wi)=>`<button class="w" data-act="wordPop" data-l="${li}" data-w="${wi}">${esc(w)}</button>`).join(''):`<span class="ph">${li===ed.line?'Tap words below…':''}</span>`}</div>`).join('');
  stage.innerHTML=`<div class="strip">${chips}<button class="chip add" data-act="addPartMenu">${ICONS.plus.replace('<svg','<svg width="18" height="18"')}Part</button></div>
    <div class="sheet"><div class="head"><span class="pill ${p.type}">${labels[ed.sel]}</span><button class="title" data-act="rename">${esc(sg.title)}</button><button class="beatbtn" data-act="goto" data-v="beats" data-ret="write">${ICONS.note}${esc(BEATS[sg.beat].name)}</button><button class="dots" data-act="partMenu" aria-label="Part options">⋯</button></div>
    <div class="lines" id="lines">${lines}</div></div>`;
  const tabs=['Type','Rhymes',...BANKS.map(b=>b[0])];
  panel.className='panel write';
  panel.innerHTML=`<div class="tabs" id="tabs">${tabs.map(t=>`<button class="btn ${ed.tab===t?'on':''}" data-act="tab" data-v="${t}">${t==='Rhymes'?'Rhymes ★':t==='Type'?'⌨ Type':t}</button>`).join('')}</div>
    <div class="wordarea" id="wordarea"></div>
    <div class="actions"><button class="btn" data-act="erase">Erase</button><button class="btn" data-act="newLine">New line</button>
    <button class="btn ${listening?'':'sun'}" data-act="listen" id="listenBtn">${listening?ICONS.stop+'Stop':ICONS.play+'Listen'}</button><button class="btn go" data-act="goto" data-v="sing">${ICONS.mic}Sing it!</button></div>`;
  if(listening&&!FOLLOW.raf) followWords();
  renderWords();
  const L=$('#lines'), cur=L&&L.querySelector('.line.cur'); if(cur) cur.scrollIntoView({block:'nearest'});
  const tb=$('#tabs .on'); if(tb) tb.scrollIntoView({inline:'nearest',block:'nearest'});
};
function renderWords(){
  const wa=$('#wordarea'); if(!wa) return; const sg=song(), p=curPart(sg), tgt=rhymeTarget(p);
  if(ed.tab==='Type'){ wa.innerHTML=`<p class="hint">Type any word, or a whole line.</p><div class="typebox"><input id="typeIn" type="text" enterkeyhint="done" autocomplete="off" autocorrect="on" autocapitalize="none" spellcheck="true" maxlength="80" placeholder="Type here"><button class="btn go" data-act="typeAdd">Add</button></div>`;
    const inp=$('#typeIn'); inp.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); ACT.typeAdd(); } }); return; }
  if(ed.tab==='Rhymes'){
    wa.innerHTML=`<div class="typebox"><input id="rhymeIn" type="text" enterkeyhint="search" autocomplete="off" autocapitalize="none" maxlength="30" placeholder="Rhyme with…" value="${esc(tgt||'')}"><button class="btn sun" data-act="rhymeFind">Find</button></div><div id="rhymeOut"><p class="hint">${tgt?'Finding rhymes…':'Write a line, then I\'ll find words that rhyme with it.'}</p></div>`;
    $('#rhymeIn').addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); ACT.rhymeFind(); } });
    if(tgt) showRhymes(tgt); return; }
  const bank=BANKS.find(b=>b[0]===ed.tab)||BANKS[0];
  wa.innerHTML=`${tgt&&bank[1].some(w=>rhymes(w,tgt))?`<p class="hint">Yellow words rhyme with "<b>${esc(tgt)}</b>"</p>`:''}<div class="words">${bank[1].map(w=>`<button class="btn word ${tgt&&rhymes(w,tgt)?'rh':''}" data-act="add" data-v="${esc(w)}">${esc(w)}</button>`).join('')}</div>`;
}
async function showRhymes(w){ const out=$('#rhymeOut'); if(!out) return; const r=await fetchRhymes(w); const o2=$('#rhymeOut'); if(!o2||ed.tab!=='Rhymes') return;
  const btns=list=>`<div class="words">${list.map(x=>`<button class="btn word rh" data-act="add" data-v="${esc(x)}" data-rh="1">${esc(x)}</button>`).join('')}</div>`;
  o2.innerHTML=r.rhy.length||r.near.length?`<p class="hint">Rhymes with "<b>${esc(w)}</b>"</p>${btns(r.rhy)}${r.near.length?`<p class="hint">Almost rhymes</p>${btns(r.near).replace(/ rh"/g,'"')}`:''}${r.online?'':'<p class="hint">Offline: showing the rhymes I know.</p>'}`
    :`<p class="hint">I couldn't find rhymes for "<b>${esc(w)}</b>". Try another word.</p>`; }
function addWords(list,fromRhyme){ const sg=song(), p=curPart(sg); let L=curLine(p);
  list.forEach(w=>{ if(L.length>=12){ p.lines.splice(ed.line+1,0,[]); ed.line++; L=p.lines[ed.line]; } L.push(w); });
  ed.rhyme=null; touch(sg); SFX.pop(); render();
  award('firstword'); if(p.type==='chorus') award('chorus'); if(fromRhyme) award('rhyme'); }

/* listen while writing: the sheet follows the words as they are read */
const FOLLOW={raf:0,key:''};
function followWords(){ FOLLOW.raf=0; const plan=PB.plan; if(screen!=='write'||!plan||!AC){ document.querySelectorAll('.w.lit').forEach(x=>x.classList.remove('lit')); FOLLOW.key=''; return; }
  FOLLOW.raf=requestAnimationFrame(followWords); const now=AC.currentTime; let w=null; for(const x of plan.words){ if(x.t-.03<=now) w=x; else break; }
  if(!w) return; const ln=plan.lines[w.li]; if(now>ln.t+ln.dur) { document.querySelectorAll('.w.lit').forEach(x=>x.classList.remove('lit')); return; }
  if(ln.oi!==ed.sel||ln.pli!==ed.line){ ed.sel=ln.oi; ed.line=ln.pli; ed.rhyme=null; cancelAnimationFrame(FOLLOW.raf); FOLLOW.raf=0; render(); return; }
  const key=w.li+':'+w.wi; if(key===FOLLOW.key) return; FOLLOW.key=key;
  document.querySelectorAll('.w.lit').forEach(x=>x.classList.remove('lit')); const el=document.querySelector(`.w[data-l="${ln.pli}"][data-w="${w.wi}"]`); if(el){ el.classList.add('lit'); el.scrollIntoView({block:'nearest'}); } }

/* --- beats --- */
function tapeIcon(col){ return `<svg class="tape" viewBox="0 0 56 30"><rect x="1" y="1" width="54" height="28" rx="4" fill="${col}" stroke="${D}" stroke-width="2"/><rect x="12" y="9" width="32" height="12" rx="6" fill="#FFF4DE" stroke="${D}" stroke-width="2"/><circle cx="20" cy="15" r="3" fill="${D}"/><circle cx="36" cy="15" r="3" fill="${D}"/></svg>`; }
R.beats=function(){ const sg=song(); if(!sg){ go('home'); return; } const tr=BEATS[sg.beat];
  let s=`<svg class="scene" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet"><g class="${PB.on?'bob':''}">${cassette(200,140,1.25,{spin:PB.on})}</g>
    <text x="200" y="262" text-anchor="middle" font-family="Bungee,sans-serif" font-size="24" fill="${tr.col}" stroke="#2B1D16" stroke-width="5" paint-order="stroke">${esc(tr.name.toUpperCase())}</text>
    <text x="200" y="288" text-anchor="middle" font-family="'Baloo 2',sans-serif" font-weight="800" font-size="16" fill="#FFF4DE">${esc(tr.style)} · ${Math.round(tr.bpm*sg.tempo)} beats a minute</text></svg>`;
  stage.innerHTML=s; panel.className='panel'; panel.style.maxHeight='60%';
  panel.innerHTML=`<div class="beats">${BEAT_ORDER.map(id=>{ const b=BEATS[id], lk=beatLocked(id); return `<button class="btn beat ${id===sg.beat?'cur':''}" data-act="pickBeat" data-v="${id}"><span class="bn">${esc(b.name)}</span><span class="bs">${esc(b.style)}</span>${tapeIcon(b.col)}${lk?`<span class="lk">${ICONS.lock} ${b.unlock} stars</span>`:''}</button>`; }).join('')}</div>
    <div class="slider"><span>Slower</span><input type="range" id="tempo" min="0.7" max="1.4" step="0.05" value="${sg.tempo}" aria-label="Speed"><span>Faster</span></div>
    <div class="grid two"><button class="btn big ${PB.on?'':'sun'}" data-act="preview">${PB.on?ICONS.stop+'Stop':ICONS.play+'Listen'}</button><button class="btn big go" data-act="useBeat">Use it</button></div>`;
  $('#tempo').addEventListener('input',e=>{ sg.tempo=+e.target.value; PB.tempo=sg.tempo; touch(sg); const t=stage.querySelectorAll('text')[1]; if(t) t.textContent=`${tr.style} · ${Math.round(tr.bpm*sg.tempo)} beats a minute`; });
};

/* --- sing --- */
const VOICES=[['rap','Rap'],['sing','Sing'],['robot','Robot'],['me','Just me']];
R.sing=function(){ const sg=song(); if(!sg){ go('home'); return; }
  if(!KV.canvas){ KV.canvas=document.createElement('canvas'); KV.canvas.className='kara'; } if(KV.canvas.parentNode!==stage){ stage.innerHTML=''; stage.appendChild(KV.canvas); } if(!REC.on) sizeKara(); if(!KV.raf) drawKara();
  const playing=PB.on||!!PB.plan, has=lineCount(sg)>0, tr=BEATS[sg.beat];
  panel.className='panel'; panel.style.maxHeight='56%';
  if(REC.on){ panel.innerHTML=`<button class="btn big go recording" data-act="recStop"><span class="recdot"></span>Stop recording</button><p class="small">Sing along! The beat and your voice are going into the video.</p>`; return; }
  panel.innerHTML=has?`<div class="grid two"><button class="btn big ${playing?'':'go'}" data-act="playSong">${playing?ICONS.stop+'Stop':ICONS.play+'Play'}</button><button class="btn big" data-act="recStart" ${playing?'disabled':''}><span class="recdot"></span>Record</button></div>
    <div class="seg">${VOICES.map(([k,n])=>`<button class="btn ${S.voice===k?'on':''}" data-act="voice" data-v="${k}">${n}</button>`).join('')}</div>
    <div class="tabs singers">${SINGERS.map(x=>`<button class="btn ${singer().id===x.id?'on':''}" data-act="singer" data-v="${x.id}" ${S.voice==='me'?'disabled':''}>${x.n}</button>`).join('')}</div>
    <div class="slider"><span>Slower</span><input type="range" id="tempo2" min="0.7" max="1.4" step="0.05" value="${sg.tempo}" aria-label="Speed" ${playing?'disabled':''}><span>Faster</span></div>
    <div class="togs"><button class="btn teal" data-act="goto" data-v="beats" data-ret="sing">${ICONS.note}${esc(tr.name)}</button><button class="btn ${S.guide?'on':''}" data-act="guide">Tune: ${S.guide?'on':'off'}</button><button class="btn ${S.cam?'on':''}" data-act="cam">${ICONS.cam}${S.cam?'On':'Off'}</button></div>
    <button class="btn" data-act="goto" data-v="write">${ICONS.pencil}Change words</button>`
    :`<p class="small">This song has no words yet.</p><button class="btn big go" data-act="goto" data-v="write">${ICONS.pencil}Write words</button>`;
  const t2=$('#tempo2'); if(t2) t2.addEventListener('input',e=>{ sg.tempo=+e.target.value; touch(sg); });
};

/* --- songbook --- */
R.book=function(){ stage.hidden=true; panel.className='panel page';
  const list=[...S.songs].sort((a,b)=>b.updated-a.updated);
  panel.innerHTML=`<button class="btn big go" data-act="newSong">${ICONS.plus}New song</button><div class="list">${list.length?list.map(sg=>`<div class="songcard"><div class="t">${esc(sg.title)}</div>
    <div class="m">${sg.sample?'Sample · ':''}${esc(BEATS[sg.beat].name)} · ${sg.order.length} part${sg.order.length>1?'s':''} · ${lineCount(sg)} line${lineCount(sg)===1?'':'s'}${sg.sung?' · ★ sung':''}</div>
    <div class="b"><button class="btn" data-act="openSong" data-v="${sg.id}" data-to="write">${ICONS.pencil}Write</button><button class="btn go" data-act="openSong" data-v="${sg.id}" data-to="sing">${ICONS.mic}Sing</button><button class="btn" data-act="songMenu" data-v="${sg.id}" aria-label="More">⋯</button></div></div>`).join(''):`<div class="empty">No songs yet. Tap New song to start one.</div>`}</div>`;
};

/* --- albums --- */
const COVER_COLS=['#EF4B2F','#F7892B','#FCC23A','#11888A','#8E7CC3','#F55D9E','#2B1D16','#2E9E5B'];
const ARTS=[{n:'Star',u:0},{n:'Heart',u:0},{n:'Rainbow',u:0},{n:'Tape',u:0},{n:'Disco ball',u:5},{n:'Lightning',u:9},{n:'Crown',u:14},{n:'Flame',u:20}];
const PATTERNS=['Plain','Stripes','Dots','Sunburst'];
function artSvg(k){ const s='#FFF4DE';
  return [()=>starPath(50,46,26,'#FCC23A'),()=>heartPath(50,48,20,'#EF4B2F'),
    ()=>['#EF4B2F','#F7892B','#FCC23A','#11888A'].map((c,i)=>`<path d="M${18+i*7} 66 A${32-i*7} ${32-i*7} 0 0 1 ${82-i*7} 66" fill="none" stroke="${c}" stroke-width="7"/>`).join(''),
    ()=>cassette(50,48,.38),
    ()=>`<path d="M50 6 V18" stroke="${D}" stroke-width="3"/><circle cx="50" cy="44" r="25" fill="#C9D3DD" stroke="${D}" stroke-width="3"/>${[-16,-8,0,8,16].map(y=>`<path d="M${50-Math.sqrt(625-y*y)} ${44+y} H${50+Math.sqrt(625-y*y)}" stroke="#8A97A6" stroke-width="2"/>`).join('')}${[-14,-4,6,16].map(x=>`<path d="M${50+x} ${44-Math.sqrt(625-x*x)} V${44+Math.sqrt(625-x*x)}" stroke="#8A97A6" stroke-width="2"/>`).join('')}`,
    ()=>`<path d="M56 10 L28 52 H48 L40 86 L74 40 H54 Z" fill="#FCC23A" stroke="${D}" stroke-width="3.5" stroke-linejoin="round"/>`,
    ()=>`<path d="M22 66 L18 28 L36 44 L50 20 L64 44 L82 28 L78 66 Z" fill="#FCC23A" stroke="${D}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="50" cy="52" r="5" fill="#EF4B2F" stroke="${D}" stroke-width="2"/>`,
    ()=>`<path d="M50 84 C26 84 22 60 34 46 C34 58 42 60 42 60 C38 42 48 26 56 14 C58 30 76 40 74 62 C74 76 64 84 50 84Z" fill="#F7892B" stroke="${D}" stroke-width="3.5" stroke-linejoin="round"/><path d="M50 82 C40 80 40 66 48 58 C50 66 56 66 56 66 C60 72 58 80 50 82Z" fill="#FCC23A"/>`][k%8](); }
function coverSvg(a,o){ o=o||{}; const c=COVER_COLS[a.col%COVER_COLS.length]; let pat='';
  if(a.pat===1) pat=[0,1,2].map(i=>`<rect x="0" y="${70+i*6}" width="100" height="6" fill="${['#EF4B2F','#F7892B','#FCC23A'][i]}" opacity=".95"/>`).join('');
  if(a.pat===2) for(let i=0;i<30;i++) pat+=`<circle cx="${(i*37)%100}" cy="${(i*23)%100}" r="3" fill="#fff" opacity=".35"/>`;
  if(a.pat===3) for(let i=0;i<12;i++){ const an=i/12*Math.PI*2; pat+=`<path d="M50 46 L${50+Math.cos(an)*80} ${46+Math.sin(an)*80} L${50+Math.cos(an+.22)*80} ${46+Math.sin(an+.22)*80}Z" fill="#fff" opacity=".18"/>`; }
  const nm=String(a.name||'My Album'); const fs=nm.length>16?7:nm.length>11?8.5:10;
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><clipPath id="cl${o.id||''}"><rect width="100" height="100" rx="6"/></clipPath><g clip-path="url(#cl${o.id||''})"><rect width="100" height="100" fill="${c}"/>${pat}${artSvg(a.art)}</g>
    <rect x="1.5" y="1.5" width="97" height="97" rx="6" fill="none" stroke="${D}" stroke-width="3"/>
    <text x="50" y="92" text-anchor="middle" font-family="Bungee,sans-serif" font-size="${fs}" fill="#FFF4DE" stroke="${D}" stroke-width="2.6" paint-order="stroke">${esc(nm.length>22?nm.slice(0,21)+'…':nm)}</text></svg>`; }
R.albums=function(){ stage.hidden=true; panel.className='panel page';
  panel.innerHTML=`<button class="btn big go" data-act="albumNew" ${S.songs.some(s=>lineCount(s))?'':'disabled'}>${ICONS.plus}Make an album</button>
    ${S.songs.some(s=>lineCount(s))?'':'<p class="small">Write a song first, then put it on an album.</p>'}
    <div class="shelf">${S.albums.map((a,i)=>`<button data-act="albumOpen" data-v="${a.id}">${coverSvg(a,{id:i})}<span>${a.songIds.length} song${a.songIds.length===1?'':'s'}</span></button>`).join('')}</div>
    ${S.albums.length?'':'<div class="empty">No albums yet.</div>'}`;
};

/* --- stars / rewards --- */
const BADGES=[
  {id:'firstword',n:'First word',d:'Add a word to a song',s:1},{id:'type',n:'Wordsmith',d:'Type your own word',s:1},{id:'rhyme',n:'Rhyme time',d:'Use a word from Rhymes',s:1},
  {id:'chorus',n:'Hook writer',d:'Write a chorus',s:1},{id:'parts4',n:'Big song',d:'Make a song with 4 parts',s:1},{id:'sing',n:'Sing along',d:'Sing a whole song',s:1},
  {id:'beats3',n:'Beat hopper',d:'Try 3 different beats',s:1},{id:'record',n:'In the studio',d:'Record a video',s:2},{id:'album',n:'Record deal',d:'Make an album',s:2},{id:'songs3',n:'Songbook',d:'Write 3 songs',s:2}];
function badgeIcon(on){ return `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="${on?'#FCC23A':'#ddd'}" stroke="${D}" stroke-width="3"/><circle cx="24" cy="24" r="13" fill="#2B1D16"/><circle cx="24" cy="24" r="4" fill="${on?'#EF4B2F':'#999'}"/></svg>`; }
R.stars=function(){ stage.hidden=true; panel.className='panel page';
  const unl=[...BEAT_ORDER.filter(id=>BEATS[id].unlock).map(id=>({n:`${BEATS[id].name} beat`,u:BEATS[id].unlock,ic:tapeIcon(BEATS[id].col).replace('class="tape"','')})),...ARTS.filter(a=>a.u).map((a,i)=>({n:`${a.n} cover`,u:a.u,ic:`<svg viewBox="0 0 100 100">${artSvg(ARTS.indexOf(a))}</svg>`}))].sort((a,b)=>a.u-b.u);
  panel.innerHTML=`<div class="bigstar">${ICONS.star}${S.stars}</div><p class="small">Earn stars by writing, singing and recording.</p>
    <h2>Unlocks</h2><div class="unl">${unl.map(x=>`<div class="${S.stars>=x.u?'':'off'}">${x.ic}<span style="flex:1">${esc(x.n)}</span><span>${S.stars>=x.u?'Unlocked':ICONS.lock+' '+x.u}</span></div>`).join('')}</div>
    <h2>Gold records</h2><div class="badges">${BADGES.map(b=>{ const on=S.badges.includes(b.id); return `<div class="badge ${on?'':'off'}">${badgeIcon(on)}<div><div class="bt">${esc(b.n)}</div><div class="bd">${esc(b.d)} · ${b.s}★</div></div></div>`; }).join('')}</div>`;
};

/* ---------- feedback: sounds, toast, confetti, stars ---------- */
function blip(f,d,type,v,delay){ if(!audio()||!S.sound) return; const t=AC.currentTime+(delay||0); const g=vca(t,v||.12,.004,d||.12,comp); oscAt(type||'triangle',f,t,t+(d||.12)+.05,g); }
const SFX={ pop(){ blip(660,.08,'triangle',.12); blip(990,.06,'sine',.06,.03); }, tap(){ blip(440,.06,'triangle',.08); },
  chime(){ [784,988,1175].forEach((f,i)=>blip(f,.3,'sine',.09,i*.07)); }, fanfare(){ [523,659,784,1047].forEach((f,i)=>blip(f,.35,'triangle',.1,i*.1)); } };
function toast(t,star){ const d=document.createElement('div'); d.className='toast'; d.innerHTML=(star?ICONS.star:'')+esc(t); document.body.appendChild(d); setTimeout(()=>d.remove(),2500); }
function modal(html){ $('#modalHost').innerHTML=`<div class="modal" id="modal"><div class="card">${html}</div></div>`;
  /* Go/Enter on the keyboard presses the dialog's main button (song and album names) */
  $('#modalHost').querySelectorAll('input[type=text]').forEach(i=>i.setAttribute('enterkeyhint','done'));
}
$('#modalHost').addEventListener('keydown',e=>{ if(e.key!=='Enter'||!e.target.matches('#titleIn,#albumIn')) return; const b=$('#modalHost .btn.go'); if(b){ e.preventDefault(); e.target.blur(); b.click(); } });
function closeModal(){ $('#modalHost').innerHTML=''; }
function addStars(n,msg){ S.stars+=n; save(); const b=$('#starBtn'); $('#starN').textContent=S.stars; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
  toast(`${msg} +${n}`,true); SFX.chime(); confetti(60);
  [...BEAT_ORDER.filter(id=>BEATS[id].unlock).map(id=>[BEATS[id].unlock,`${BEATS[id].name} beat unlocked!`]),...ARTS.filter(a=>a.u).map(a=>[a.u,`${a.n} cover unlocked!`])].forEach(([u,m])=>{ if(S.stars>=u&&S.stars-n<u) setTimeout(()=>toast(m),2600); }); }
function award(id){ if(S.badges.includes(id)) return; const b=BADGES.find(x=>x.id===id); if(!b) return; S.badges.push(id); save(); addStars(b.s,b.n+'!'); }
const fx=$('#fx'), fxc=fx.getContext('2d'); let parts=[], fxRun=false;
function sizeFx(){ const r=window.devicePixelRatio||1; fx.width=innerWidth*r; fx.height=innerHeight*r; fxc.setTransform(r,0,0,r,0,0); }
sizeFx();
const CONF=['#EF4B2F','#F7892B','#FCC23A','#11888A','#9EE0D4','#F55D9E'];
function confetti(n,x,y){ x=x==null?innerWidth/2:x; y=y==null?innerHeight*.35:y;
  for(let i=0;i<(n||60);i++){ const a=Math.random()*Math.PI*2, sp=3+Math.random()*7; parts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-5,r:4+Math.random()*5,c:CONF[i%CONF.length],rot:Math.random()*6,vr:(Math.random()-.5)*.3,life:80+Math.random()*50,n:Math.random()<.3}); }
  if(!fxRun){ fxRun=true; requestAnimationFrame(tick); } }
function tick(){ fxc.clearRect(0,0,innerWidth,innerHeight); parts=parts.filter(p=>p.life>0);
  parts.forEach(p=>{ p.vy+=.22; p.vx*=.99; p.x+=p.vx; p.y+=p.vy; p.rot+=p.vr; p.life--; fxc.globalAlpha=Math.min(1,p.life/30); fxc.fillStyle=p.c; fxc.save(); fxc.translate(p.x,p.y); fxc.rotate(p.rot);
    if(p.n){ fxc.beginPath(); fxc.arc(0,0,p.r*.7,0,Math.PI*2); fxc.fill(); fxc.fillRect(p.r*.5,-p.r*2,2.4,p.r*2); } else fxc.fillRect(-p.r,-p.r/2,p.r*2,p.r); fxc.restore(); });
  fxc.globalAlpha=1; if(parts.length) requestAnimationFrame(tick); else { fxRun=false; fxc.clearRect(0,0,innerWidth,innerHeight); } }
/* ---------- actions ---------- */
const SONG_NAMES=['Pancake Party','Moon Dance','Silly Socks','Dino Disco','Backyard Rocket','Taco Tuesday','Sleepy Puppy','Superstar Me','Pizza in Space','Grandma Rocks'];
const ALBUM_NAMES=['Greatest Hits','Party Time','Family Jams','Live at Home','Kitchen Sessions','Big Star Energy'];
function titleModal(cur,act){ const picks=[...SONG_NAMES].sort(()=>Math.random()-.5).slice(0,4);
  modal(`<h2>${cur?'Rename your song':'Name your song'}</h2><input type="text" id="titleIn" maxlength="40" autocomplete="off" placeholder="Song name" value="${esc(cur||'')}">
    <div class="picks">${picks.map(n=>`<button class="btn" data-act="pickTitle" data-v="${esc(n)}">${esc(n)}</button>`).join('')}</div>
    <button class="btn big go" data-act="${act}">${cur?'Save':'Let\'s write!'}</button><button class="btn" data-act="closeModal">Cancel</button>`); }
function partMenuHtml(sg){ const labels=orderLabels(sg), p=curPart(sg), many=sg.order.length>1;
  return `<h2>${labels[ed.sel]}</h2>
    <div class="grid two"><button class="btn" data-act="movePart" data-v="-1" ${ed.sel>0?'':'disabled'}>${ICONS.back}Move left</button><button class="btn" data-act="movePart" data-v="1" ${ed.sel<sg.order.length-1?'':'disabled'}>Move right <span style="transform:scaleX(-1);display:flex">${ICONS.back}</span></button></div>
    <button class="btn teal" data-act="editText">Edit as text</button>
    <button class="btn" data-act="clearPart">Clear the words</button>
    <button class="btn go" data-act="removePart" ${many?'':'disabled'}>Remove this part</button>
    ${p.type==='chorus'?'<p class="hint">The chorus repeats. Change it once and every chorus changes.</p>':''}
    <button class="btn" data-act="closeModal">Close</button>`; }
function albumModal(){ const a=ed.album; const songs=S.songs.filter(s=>lineCount(s));
  modal(`<h2>${a.id?'Edit album':'Make an album'}</h2><div style="width:150px;margin:0 auto">${coverSvg(a,{id:'m'})}</div>
    <input type="text" id="albumIn" maxlength="30" autocomplete="off" placeholder="Album name" value="${esc(a.name)}">
    <div class="picks">${ALBUM_NAMES.map(n=>`<button class="btn" data-act="albumName" data-v="${esc(n)}">${esc(n)}</button>`).join('')}</div>
    <p class="hint">Picture</p><div class="picks">${ARTS.map((x,i)=>{ const lk=S.stars<x.u; return `<button class="artpick ${a.art===i?'on':''}" data-act="albumArt" data-v="${i}" aria-label="${x.n}"><svg viewBox="0 0 100 100">${artSvg(i)}</svg>${lk?`<span class="lk">${x.u}★</span>`:''}</button>`; }).join('')}</div>
    <p class="hint">Colour</p><div class="picks">${COVER_COLS.map((c,i)=>`<button class="swatch ${a.col===i?'on':''}" style="background:${c}" data-act="albumCol" data-v="${i}" aria-label="Colour ${i+1}"></button>`).join('')}</div>
    <p class="hint">Pattern</p><div class="picks">${PATTERNS.map((n,i)=>`<button class="btn ${a.pat===i?'on':''}" data-act="albumPat" data-v="${i}">${n}</button>`).join('')}</div>
    <p class="hint">Songs on it</p>${songs.map(s=>`<button class="check ${a.songIds.includes(s.id)?'on':''}" data-act="albumSong" data-v="${s.id}"><span class="bx">${a.songIds.includes(s.id)?'✓':''}</span>${esc(s.title)}</button>`).join('')}
    <button class="btn big go" data-act="albumSave">Save album</button><button class="btn" data-act="closeModal">Cancel</button>`);
  const inp=$('#albumIn'); inp.addEventListener('input',()=>{ a.name=inp.value; }); }
function playNextInQueue(){ const id=playQueue.shift(); if(!id){ return; } const sg=S.songs.find(s=>s.id===id); if(!sg||!lineCount(sg)){ playNextInQueue(); return; } S.cur=sg.id; save(); render(); setTimeout(()=>{ if(screen==='sing') ACT.playSong(); },900); }

const ACT={
  home(){ go('home'); },
  goto(el,d){ if(d.v==='beats') ed.ret=d.ret||'write'; go(d.v); },
  closeModal(){ closeModal(); },
  newSong(){ titleModal('','createSong'); setTimeout(()=>{ const i=$('#titleIn'); i&&i.focus(); },50); },
  pickTitle(el,d){ $('#titleIn').value=d.v; SFX.tap(); },
  createSong(){ const t=($('#titleIn').value||'').trim()||SONG_NAMES[Math.floor(Math.random()*SONG_NAMES.length)];
    const sg=blankSong(t); S.songs.push(sg); S.cur=sg.id; save(); ed.sel=0; ed.line=0; ed.tab='Start'; ed.rhyme=null; SFX.chime(); go('write');
    if(S.songs.filter(s=>!s.sample).length>=3) award('songs3'); },
  rename(){ titleModal(song().title,'saveTitle'); },
  saveTitle(){ const sg=song(), t=($('#titleIn').value||'').trim(); if(t){ sg.title=t; touch(sg); } closeModal(); render(); },
  selPart(el,d){ const i=+d.v; if(i===ed.sel){ ACT.partMenu(); return; } ed.sel=i; ed.line=0; const p=curPart(song()); ed.line=Math.max(0,p.lines.length-1); ed.rhyme=null; SFX.tap(); render(); },
  selLine(el,d){ if(+d.v===ed.line) return; ed.line=+d.v; ed.rhyme=null; SFX.tap(); render(); },
  partMenu(){ modal(partMenuHtml(song())); },
  addPartMenu(){ const sg=song(), hasCh=sg.parts.some(p=>p.type==='chorus');
    modal(`<h2>Add a part</h2><div class="grid two"><button class="btn" data-act="addPart" data-v="verse">Verse</button><button class="btn" data-act="addPart" data-v="chorus">${hasCh?'Chorus again':'Chorus'}</button>
      <button class="btn" data-act="addPart" data-v="bridge">Bridge</button><button class="btn" data-act="addPart" data-v="intro">Intro</button><button class="btn" data-act="addPart" data-v="outro">Outro</button>${hasCh?'<button class="btn" data-act="addPart" data-v="newchorus">New chorus</button>':''}</div>
      <p class="hint">A chorus added again repeats the same words, so there's no retyping.</p><button class="btn" data-act="closeModal">Cancel</button>`); },
  addPart(el,d){ const sg=song(); let id;
    if(d.v==='chorus'){ const ch=[...sg.order].reverse().map(i=>partById(sg,i)).find(p=>p&&p.type==='chorus'); if(ch) id=ch.id; }
    if(!id){ const p=newPart(d.v==='newchorus'?'chorus':d.v); sg.parts.push(p); id=p.id; }
    const at=d.v==='intro'?0:sg.order.length; sg.order.splice(at,0,id); ed.sel=at; const p=partById(sg,id); ed.line=Math.max(0,p.lines.length-1); ed.rhyme=null;
    touch(sg); closeModal(); SFX.pop(); render(); if(sg.order.length>=4) award('parts4'); },
  movePart(el,d){ const sg=song(), j=ed.sel+(+d.v); if(j<0||j>=sg.order.length) return; const o=sg.order; [o[ed.sel],o[j]]=[o[j],o[ed.sel]]; ed.sel=j; touch(sg); modal(partMenuHtml(sg)); render(); },
  clearPart(){ const sg=song(), p=curPart(sg); p.lines=[[]]; ed.line=0; touch(sg); closeModal(); render(); },
  removePart(){ const sg=song(); if(sg.order.length<2) return; const id=sg.order[ed.sel]; sg.order.splice(ed.sel,1); if(!sg.order.includes(id)) sg.parts=sg.parts.filter(p=>p.id!==id);
    ed.sel=Math.min(ed.sel,sg.order.length-1); ed.line=0; touch(sg); closeModal(); render(); },
  tab(el,d){ ed.tab=d.v; SFX.tap(); renderWords(); document.querySelectorAll('#tabs .btn').forEach(b=>b.classList.toggle('on',b.dataset.v===d.v)); if(d.v==='Type') setTimeout(()=>{ const i=$('#typeIn'); i&&i.focus(); },30); },
  add(el,d){ addWords([d.v],!!d.rh); if(!S.sound) return; },
  typeAdd(){ const i=$('#typeIn'); if(!i) return; const words=i.value.trim().split(/\s+/).filter(Boolean).map(w=>w.slice(0,24)); if(!words.length){ i.focus(); return; }
    addWords(words); award('type'); ed.tab='Type'; renderWords(); setTimeout(()=>{ const j=$('#typeIn'); j&&j.focus(); },30); },
  rhymeFind(){ const i=$('#rhymeIn'); const w=(i&&i.value||'').trim().split(/\s+/).pop(); if(!w) return; ed.rhyme=w; $('#rhymeOut').innerHTML='<p class="hint">Finding rhymes…</p>'; showRhymes(w); },
  erase(){ const sg=song(), p=curPart(sg), L=curLine(p); if(L.length) L.pop(); else if(p.lines.length>1){ p.lines.splice(ed.line,1); ed.line=Math.max(0,ed.line-1); } SFX.tap(); touch(sg); render(); },
  newLine(){ const sg=song(), p=curPart(sg), L=curLine(p); if(!L.length&&ed.line===p.lines.length-1){ SFX.tap(); return; } p.lines.splice(ed.line+1,0,[]); ed.line++; ed.rhyme=null; touch(sg); SFX.tap(); render(); },
  wordPop(el,d,ev){ ev.stopPropagation(); const li=+d.l, wi=+d.w; ed.line=li; const sg=song(), w=curPart(sg).lines[li][wi]; ed.pop={li,wi};
    modal(`<h2>"${esc(w)}"</h2><div class="grid two"><button class="btn" data-act="wordMove" data-v="-1">${ICONS.back}Move</button><button class="btn" data-act="wordMove" data-v="1">Move <span style="transform:scaleX(-1);display:flex">${ICONS.back}</span></button></div>
      <div class="grid two"><button class="btn" data-act="wordSplit" ${wi>0?'':'disabled'}>New line from here</button><button class="btn" data-act="lineJoin" ${li>0?'':'disabled'}>Join to line above</button></div>
      <div class="grid two"><button class="btn sun" data-act="wordRhyme">Find rhymes</button><button class="btn teal" data-act="editText">Edit as text</button></div>
      <div class="grid two"><button class="btn go" data-act="wordDel">Remove word</button><button class="btn" data-act="closeModal">Close</button></div>`); },
  wordSplit(){ const sg=song(), p=curPart(sg), {li,wi}=ed.pop, L=p.lines[li]; if(!L||wi<1) return; const rest=L.splice(wi); p.lines.splice(li+1,0,rest); ed.line=li+1; ed.rhyme=null; touch(sg); closeModal(); SFX.pop(); render(); },
  lineJoin(){ const sg=song(), p=curPart(sg), {li}=ed.pop; if(li<1) return; p.lines[li-1].push(...p.lines[li]); p.lines.splice(li,1); ed.line=li-1; ed.rhyme=null; touch(sg); closeModal(); SFX.pop(); render(); },
  editText(){ const sg=song(), p=curPart(sg), labels=orderLabels(sg);
    modal(`<h2>Edit ${esc(labels[ed.sel])}</h2><p class="hint">One line per row. Tap <b>return</b> to start a new line.</p>
      <textarea id="partText" rows="9" autocapitalize="none" spellcheck="true">${esc(p.lines.filter(l=>l.length).map(l=>l.join(' ')).join('\n'))}</textarea>
      <button class="btn big go" data-act="saveText">Save</button><button class="btn" data-act="closeModal">Cancel</button>`);
    setTimeout(()=>{ const t=$('#partText'); if(t){ t.focus(); t.setSelectionRange(t.value.length,t.value.length); } },60); },
  saveText(){ const sg=song(), p=curPart(sg), t=$('#partText'); if(!t) return;
    const lines=t.value.split(/\r?\n/).map(r=>r.trim().split(/\s+/).filter(Boolean).map(w=>w.slice(0,24))).filter(l=>l.length);
    p.lines=lines.length?lines:[[]]; ed.line=p.lines.length-1; ed.rhyme=null; touch(sg); closeModal(); SFX.chime(); render(); if(lines.length) award('type'); },
  wordMove(el,d){ const sg=song(), L=curPart(sg).lines[ed.pop.li], i=ed.pop.wi, j=i+(+d.v); if(j<0||j>=L.length) return; [L[i],L[j]]=[L[j],L[i]]; ed.pop.wi=j; touch(sg); render(); SFX.tap(); },
  wordDel(){ const sg=song(), L=curPart(sg).lines[ed.pop.li]; L.splice(ed.pop.wi,1); touch(sg); closeModal(); render(); },
  wordRhyme(){ const sg=song(); ed.rhyme=curPart(sg).lines[ed.pop.li][ed.pop.wi]; ed.tab='Rhymes'; closeModal(); render(); },
  pickBeat(el,d){ const sg=song(); if(beatLocked(d.v)){ toast(`Earn ${BEATS[d.v].unlock} stars to unlock`); return; } sg.beat=d.v; touch(sg);
    if(!S.beatsUsed.includes(d.v)){ S.beatsUsed.push(d.v); save(); if(S.beatsUsed.length>=3) award('beats3'); }
    startLoop(d.v,sg.tempo); render(); },
  preview(){ const sg=song(); if(PB.on){ stopAll(); render(); return; } startLoop(sg.beat,sg.tempo); render(); },
  useBeat(){ stopAll(); go(ed.ret||'write'); },
  voice(el,d){ S.voice=d.v; save(); SFX.tap(); render(); },
  singer(el,d){ if(PB.on||PB.plan) return; S.singer=d.v; save(); render(); const t=$('.singers .on'); if(t) t.scrollIntoView({inline:'nearest',block:'nearest'}); previewSinger(); },
  guide(){ S.guide=!S.guide; save(); render(); },
  cam(){ S.cam=!S.cam; save(); render(); toast(S.cam?'Your face goes in the video':'No camera in the video'); },
  async listen(){ const sg=song(); if(PB.on||PB.plan){ stopAll(); render(); return; } if(!lineCount(sg)){ toast('Tap some words first'); return; }
    const v=S.voice==='me'?'rap':S.voice, b=$('#listenBtn'); if(b){ b.disabled=true; b.textContent='Loading…'; }
    audio(); const bufs=await prepVoice(sg,v); await readyAudio(!bufs); if(screen!=='write') return;
    playSong(sg,{voice:v,bufs,onEnd:()=>{ SFX.chime(); render(); }}); render(); },
  async playSong(){ const sg=song(); if(PB.on||PB.plan){ stopAll(); playQueue=[]; render(); return; }
    const pb=$('[data-act=playSong]'); if(pb){ pb.disabled=true; pb.textContent='Loading…'; }
    audio(); const bufs=await prepVoice(sg,S.voice); await readyAudio(S.voice!=='me'&&!bufs); if(screen!=='sing') return;
    playSong(sg,{bufs,onEnd:()=>{ SFX.fanfare(); confetti(120); if(!sg.sung){ sg.sung=true; touch(sg); addStars(1,'Song sung!'); } award('sing'); render(); if(playQueue.length) playNextInQueue(); }}); render(); },
  recStart(){ startRecording(); },
  recStop(){ stopRecording(); },
  saveVid(){ if(KV.lastVid) saveVideo(KV.lastVid); },
  openSong(el,d){ S.cur=d.v; save(); ed.sel=0; ed.line=0; ed.rhyme=null; go(d.to); },
  songMenu(el,d){ const sg=S.songs.find(s=>s.id===d.v); if(!sg) return; ed.menuId=sg.id;
    modal(`<h2>${esc(sg.title)}</h2><button class="btn" data-act="songVideos">${ICONS.cam}Videos</button><button class="btn" data-act="songCopy">Make a copy</button><button class="btn go" data-act="songDelAsk">Delete song</button><button class="btn" data-act="closeModal">Close</button>`); },
  songCopy(){ const sg=S.songs.find(s=>s.id===ed.menuId); const c=JSON.parse(JSON.stringify(sg)); const map={}; c.parts.forEach(p=>{ map[p.id]=p.id=uid(); }); c.order=c.order.map(i=>map[i]); c.id=uid(); c.title=sg.title+' (copy)'; c.updated=Date.now(); c.sung=false; c.recorded=false; S.songs.push(c); save(); closeModal(); render(); toast('Copied'); },
  songDelAsk(){ const sg=S.songs.find(s=>s.id===ed.menuId); modal(`<h2>Delete "${esc(sg.title)}"?</h2><p>This can't be undone.</p><button class="btn go" data-act="songDel">Delete it</button><button class="btn" data-act="closeModal">Keep it</button>`); },
  songDel(){ const id=ed.menuId; S.songs=S.songs.filter(s=>s.id!==id); S.albums.forEach(a=>{ a.songIds=a.songIds.filter(x=>x!==id); }); if(S.cur===id) S.cur=S.songs[0]?S.songs[0].id:null; save(); closeModal(); render(); },
  async songVideos(){ let vids=[]; try{ vids=(await idbAll()).filter(v=>v.songId===ed.menuId).sort((a,b)=>b.created-a.created); }catch(e){}
    modal(`<h2>Videos</h2>${vids.length?vids.map(v=>`<div class="track"><span>${new Date(v.created).toLocaleDateString(undefined,{month:'short',day:'numeric'})} ${new Date(v.created).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}</span><button class="btn sun" data-act="vidPlay" data-v="${v.id}">Watch</button><button class="btn" data-act="vidDel" data-v="${v.id}">Delete</button></div>`).join(''):'<p>No videos yet. Record one from the Sing screen.</p>'}<button class="btn" data-act="closeModal">Close</button>`); },
  async vidPlay(el,d){ const v=(await idbAll()).find(x=>x.id===d.v); if(v) showVideo(v); },
  async vidDel(el,d){ await idbDel(d.v); ACT.songVideos(); },
  albumNew(){ ed.album={name:'',art:0,col:0,pat:1,songIds:S.cur&&lineCount(song()||{parts:[]})?[S.cur]:[]}; albumModal(); },
  albumName(el,d){ ed.album.name=d.v; albumModal(); },
  albumArt(el,d){ const i=+d.v; if(S.stars<ARTS[i].u){ toast(`Earn ${ARTS[i].u} stars to unlock`); return; } ed.album.art=i; albumModal(); },
  albumCol(el,d){ ed.album.col=+d.v; albumModal(); },
  albumPat(el,d){ ed.album.pat=+d.v; albumModal(); },
  albumSong(el,d){ const a=ed.album, i=a.songIds.indexOf(d.v); if(i<0) a.songIds.push(d.v); else a.songIds.splice(i,1); albumModal(); },
  albumSave(){ const a=ed.album; a.name=($('#albumIn').value||'').trim()||'Greatest Hits'; if(!a.songIds.length){ toast('Pick at least one song'); return; }
    if(a.id){ const i=S.albums.findIndex(x=>x.id===a.id); S.albums[i]=a; } else { a.id=uid(); S.albums.push(a); }
    save(); closeModal(); SFX.fanfare(); confetti(140); render(); award('album'); },
  albumOpen(el,d){ const a=S.albums.find(x=>x.id===d.v); if(!a) return; ed.albumId=a.id; const songs=a.songIds.map(id=>S.songs.find(s=>s.id===id)).filter(Boolean);
    modal(`<div style="width:170px;margin:0 auto">${coverSvg(a,{id:'o'})}</div><h2>${esc(a.name)}</h2>
      ${songs.map((s,i)=>`<div class="track"><span>${i+1}. ${esc(s.title)}</span><button class="btn go" data-act="openSong" data-v="${s.id}" data-to="sing">Sing</button></div>`).join('')||'<p>No songs on it.</p>'}
      ${songs.length>1?`<button class="btn big sun" data-act="albumPlay">${ICONS.play}Play the whole album</button>`:''}
      <div class="grid two"><button class="btn" data-act="albumEdit">Edit</button><button class="btn" data-act="albumDel">Delete</button></div><button class="btn" data-act="closeModal">Close</button>`); },
  albumPlay(){ const a=S.albums.find(x=>x.id===ed.albumId); playQueue=a.songIds.filter(id=>S.songs.some(s=>s.id===id)); closeModal(); screen='sing'; playNextInQueue(); },
  albumEdit(){ const a=S.albums.find(x=>x.id===ed.albumId); ed.album=JSON.parse(JSON.stringify(a)); albumModal(); },
  albumDel(){ S.albums=S.albums.filter(x=>x.id!==ed.albumId); save(); closeModal(); render(); }
};

/* ---------- wiring ---------- */
document.addEventListener('click',e=>{ const el=e.target.closest('[data-act]'); if(!el||el.disabled) return; const f=ACT[el.dataset.act]; if(!f) return; audio(); f(el,el.dataset,e); });
document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
document.addEventListener('gesturestart',e=>e.preventDefault());
$('#homeBtn').innerHTML=ICONS.home; $('#starIcon').innerHTML=ICONS.star;
function soundIcon(){ $('#soundBtn').innerHTML=S.sound?ICONS.sound:ICONS.mute; }
$('#soundBtn').addEventListener('click',()=>{ S.sound=!S.sound; save(); soundIcon(); audio(); setSound(S.sound); if(!S.sound) try{ speechSynthesis.cancel(); }catch(e){} });
soundIcon();
addEventListener('resize',()=>{ sizeFx(); if(screen==='sing'&&!REC.on) sizeKara(); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&!REC.on&&(PB.on||PB.plan)){ stopAll(); if(screen==='sing'||screen==='beats') render(); } });
if(document.fonts&&document.fonts.load){ Promise.all([document.fonts.load('400 20px Bungee'),document.fonts.load('800 20px "Baloo 2"')]).then(()=>render()).catch(()=>{}); }
render();
if('serviceWorker' in navigator&&location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(()=>{});
