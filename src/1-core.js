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
