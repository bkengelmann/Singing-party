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
