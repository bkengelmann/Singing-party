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
