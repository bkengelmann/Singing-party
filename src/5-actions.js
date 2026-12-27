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
