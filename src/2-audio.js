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
