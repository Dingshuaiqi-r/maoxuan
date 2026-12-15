/* 毛选研读·静心版 —— 纯静态，无网络、无 Key、无后端 */
'use strict';

const S = {
  index: null,          // data/index.json
  volume: null,         // 当前卷 data/vN.json
  article: null,        // 当前文章
  act: 1,               // 当前幕 1-7
  store: null,          // 本地存档
};

const ACTS = [
  {n:1, name:'身临其境'}, {n:2, name:'临危抉择'}, {n:3, name:'历史回响'},
  {n:4, name:'回读原文'}, {n:5, name:'导图拼图'}, {n:6, name:'掩卷试讲'}, {n:7, name:'活学活用'},
];

/* ---------- 存储 ---------- */
const KEY = 'maoxuan_web_v1';
function loadStore(){
  try{ S.store = JSON.parse(localStorage.getItem(KEY)) || {}; }
  catch(e){ S.store = {}; }
  S.store.notes   ||= {};   // 批注: id -> [{para,text}]
  S.store.lectures||= {};   // 试讲: id -> {text, covered, missed, time}
  S.store.practice||= {};   // 活学: id -> {text, time}
  S.store.progress||= {};   // 阅读进度/已读幕: id -> {acts:[], readPct}
  S.store.scores  ||= {};   // 拼图成绩: id -> {score,total,time}
  S.store.last    ||= null;
}
function saveStore(){
  try{ localStorage.setItem(KEY, JSON.stringify(S.store)); }
  catch(e){ toast('本地空间不足，存档未成功'); }
}
function markAct(n){
  const p = S.store.progress[S.article.id] ||= {acts:[], readPct:0};
  if(!p.acts.includes(n)) p.acts.push(n);
  S.store.last = {id:S.article.id, act:n};
  saveStore();
}
function toast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(t._t); t._t = setTimeout(()=>t.classList.remove('on'), 1800);
}

/* ---------- 视图切换 ---------- */
function showView(name){
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('on'));
  document.getElementById('view-'+name).classList.add('on');
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on', t.dataset.tab===name));
  window.scrollTo({top:0});
}

/* ---------- 目录 ---------- */
function renderTree(filter=''){
  const box = document.getElementById('treeList');
  const f = filter.trim();
  let html = '', total = 0;
  for(const v of S.index.meta.volumes){
    const arts = S.index.articles.filter(a=>a.v===v.n && (!f || a.t.includes(f)));
    if(!arts.length) continue;
    total += arts.length;
    html += `<div class="vol-head"><span class="vname">${v.name}</span><span class="vcount">${arts.length} 篇</span></div>`;
    html += '<div class="art-list">';
    arts.forEach(a=>{
      const done = (S.store.progress[a.id]?.acts||[]).length;
      const badge = done>=7 ? '<span class="badge done">已研读</span>' : done? `<span class="badge">${done}/7</span>`:'';
      html += `<div class="art-item" data-id="${a.id}">
        <span class="idx">${a.id.split('_')[1]}</span>
        <span class="tt">${a.t}${badge}<br><span class="meta">${a.d||a.s||''} · ${a.c} 字</span></span>
      </div>`;
    });
    html += '</div>';
  }
  box.innerHTML = total? html : '<div class="empty">没有匹配的篇目</div>';
  box.querySelectorAll('.art-item').forEach(el=>{
    el.onclick = ()=>openArticle(el.dataset.id);
  });
}

/* ---------- 打开文章 ---------- */
async function openArticle(id, act=1){
  const meta = S.index.articles.find(a=>a.id===id);
  if(!meta) return;
  if(!S.volume || S.volume.volume!==meta.v){
    const res = await fetch('data/v'+meta.v+'.json');
    S.volume = await res.json();
  }
  S.article = S.volume.articles.find(a=>a.id===id);
  S.act = act;
  document.getElementById('studyTitle').textContent = S.article.t;
  document.getElementById('studyMeta').textContent = S.article.d || S.article.s || '';
  renderActNav();
  renderAct();
  showView('study');
}

function renderActNav(){
  const done = S.store.progress[S.article.id]?.acts || [];
  document.getElementById('actNav').innerHTML = ACTS.map(a=>
    `<button class="step ${a.n===S.act?'cur':''} ${done.includes(a.n)?'done':''}" data-act="${a.n}">${a.n}·${a.name}</button>`
  ).join('');
  document.querySelectorAll('#actNav .step').forEach(b=>{
    b.onclick = ()=>{ S.act = +b.dataset.act; renderActNav(); renderAct(); };
  });
}

function renderAct(){
  const body = document.getElementById('actBody');
  const a = S.article;
  let html = '';
  html += `<div class="act-head"><div><div class="n">第 ${S.act} 幕 / 共 7 幕</div><div class="act-title">${ACTS[S.act-1].name}</div></div></div>`;
  switch(S.act){
    case 1: html += act1(a); break;
    case 2: html += act2(a); break;
    case 3: html += act3(a); break;
    case 4: html += act4(a); break;
    case 5: html += act5(a); break;
    case 6: html += act6(a); break;
    case 7: html += act7(a); break;
  }
  html += navButtons();
  body.innerHTML = html;
  bindAct();
  if(S.act===4) updateProgress();
}

function navButtons(){
  return `<div class="btn-row">
    ${S.act>1?`<button class="btn ghost" id="prevAct">‹ 上一幕</button>`:''}
    ${S.act<7?`<button class="btn" id="nextAct">下一幕 ›</button>`:`<button class="btn green" id="finishAct">完成研读</button>`}
  </div>`;
}

/* 第1幕 身临其境 */
function act1(a){
  const sc = a.study.scene;
  return `<div class="card">
      <div class="scene-grid">
        <div class="scene-block"><h4>开篇</h4><p>${esc(sc.intro)}</p></div>
        <div class="scene-block"><h4>政治背景</h4><p>${esc(sc.politics)}</p></div>
        <div class="scene-block"><h4>经济背景</h4><p>${esc(sc.economy)}</p></div>
        <div class="scene-block"><h4>文化背景</h4><p>${esc(sc.culture)}</p></div>
      </div>
    </div>`;
}

/* 第2幕 临危抉择 */
function act2(a){
  const cs = a.study.choices;
  if(!cs.length) return `<div class="card"><div class="empty">本篇抉择数据较少，可直接进入下一幕。</div></div>`;
  let h = `<div class="card"><div class="tiny muted" style="margin-bottom:10px">共 ${cs.length} 题，选出你认为正确的一项</div>`;
  cs.forEach((c,i)=>{
    h += `<div class="choice" data-i="${i}" style="margin-bottom:18px">
      <h4>${i+1}. ${esc(c.question)}</h4>`;
    c.options.forEach((o,j)=>{
      h += `<button class="opt" data-c="${i}" data-o="${j}"><span class="k">${'ABCD'[j]}</span>${esc(o)}</button>`;
    });
    h += `<div class="explain tiny muted" id="exp-${i}" style="display:none"></div></div>`;
  });
  return h+'</div>';
}

/* 第3幕 历史回响 */
function act3(a){
  return `<div class="card"><h4>作者的判断脉络</h4><p style="text-align:justify">${esc(a.study.reveal)}</p></div>`;
}

/* 第4幕 回读原文 */
function act4(a){
  const notes = S.store.notes[a.id] || [];
  let h = `<div class="card">
    <div class="article-toolbar">
      <button class="btn ghost small" id="fontDown">字小</button>
      <button class="btn ghost small" id="fontUp">字大</button>
      <span class="tiny muted">点段落可写批注 · 已读 <b id="pct">0</b>%</span>
    </div>
    <div class="progress-bar"><i id="progBar"></i></div>
    <div class="article-content" id="articleContent">`;
  a.content.forEach((p,i)=>{
    const hasNote = notes.some(n=>n.para===i);
    h += `<p data-para="${i}">${esc(p)}${hasNote?'<span class="badge">批注</span>':''}</p>`;
  });
  h += `</div></div>
  <div class="card"><h4>我的批注</h4><div id="noteList"></div></div>`;
  return h;
}

/* 第5幕 导图拼图（本地出题） */
function act5(a){
  const map = a.map;
  const branches = map.children.filter(b=>b.n);
  if(branches.length<3) return `<div class="card"><div class="empty">本篇导图分支较少，暂不出拼图题。</div></div>`;
  const qs = buildPuzzle(map);
  let h = `<div class="card"><div class="tiny muted" style="margin-bottom:10px">凭记忆作答，再做精要导图对照</div>`;
  qs.forEach((q,i)=>{
    h += `<div class="puzzle" data-i="${i}" style="margin-bottom:18px"><h4>${i+1}. ${esc(q.stem)}</h4>`;
    q.options.forEach((o,j)=>{
      h += `<button class="opt" data-p="${i}" data-o="${j}"><span class="k">${'ABCD'[j]}</span>${esc(o)}</button>`;
    });
    h += `<div class="explain tiny muted" id="pexp-${i}" style="display:none"></div></div>`;
  });
  h += `<div id="puzzleResult"></div></div>`;
  return h;
}

/* 第6幕 掩卷试讲（本地 rubric 自评） */
function act6(a){
  const rub = a.rubric;
  const rec = S.store.lectures[a.id];
  let h = `<div class="card">
    <h4>掩卷试讲</h4>
    <p class="small muted">合上原文，用你自己的话复述：这篇文章在论证什么？讲完点下方按钮，按本篇要点逐条自查。</p>
    <textarea class="answer" id="lectureText" placeholder="在这里写下你的复述…">${rec?esc(rec.text):''}</textarea>
    <div class="btn-row"><button class="btn" id="lectureCheck">对照要点自查</button></div>
    <div id="lectureResult">${rec?renderLectureResult(a, rec.covered, rec.missed):''}</div>
  </div>`;
  return h;
}

/* 第7幕 活学活用（固定场景 + 引导式自评） */
function act7(a){
  const p = a.practice;
  if(!p) return `<div class="card"><div class="empty">本篇暂无场景题。</div></div>`;
  const rec = S.store.practice[a.id];
  return `<div class="card">
      <h4>场景</h4><p class="small" style="text-align:justify">${esc(p.scenario)}</p>
      <h4 style="margin-top:14px">问题</h4><p class="small">${esc(p.question)}</p>
      <textarea class="answer" id="practiceText" placeholder="写下你的解答…" style="margin-top:10px">${rec?esc(rec.text):''}</textarea>
      <div class="btn-row">
        <button class="btn" id="practiceSelf">引导式自评</button>
        <button class="btn ghost" id="practiceRef">看参考答案</button>
      </div>
      <div id="practiceResult"></div>
    </div>`;
}

/* ---------- 事件绑定 ---------- */
function bindAct(){
  const a = S.article;
  // 翻页
  const nx = document.getElementById('nextAct');
  if(nx) nx.onclick = ()=>{ markAct(S.act); S.act++; renderActNav(); renderAct(); };
  const pv = document.getElementById('prevAct');
  if(pv) pv.onclick = ()=>{ S.act--; renderActNav(); renderAct(); };
  const fn = document.getElementById('finishAct');
  if(fn) fn.onclick = ()=>{ markAct(7); toast('研读完成，已存入感悟合集'); renderTree(); showView('notes'); renderNotes(); };

  if(S.act===2) bindChoices(a);
  if(S.act===4) bindReader(a);
  if(S.act===5) bindPuzzle(a);
  if(S.act===6) bindLecture(a);
  if(S.act===7) bindPractice(a);
}

function bindChoices(a){
  document.querySelectorAll('.opt[data-c]').forEach(btn=>{
    btn.onclick = ()=>{
      const i = +btn.dataset.c, j = +btn.dataset.o, c = a.study.choices[i];
      const box = btn.closest('.choice');
      box.querySelectorAll('.opt').forEach(b=>b.classList.remove('sel','right','wrong'));
      box.querySelector(`.opt[data-o="${c.answer}"]`).classList.add('right');
      if(j!==c.answer) btn.classList.add('wrong');
      const exp = document.getElementById('exp-'+i);
      exp.innerHTML = (j===c.answer?'✓ 正确。':'✗ 正确答案是 '+('ABCD'[c.answer])+'。')+' '+esc(c.explain);
      exp.style.display='block';
    };
  });
}

function bindReader(a){
  const box = document.getElementById('articleContent');
  const renderNotes = ()=>{
    const ns = S.store.notes[a.id]||[];
    document.getElementById('noteList').innerHTML = ns.length
      ? ns.map((n,i)=>`<div class="rec-item"><div class="rt">第 ${n.para+1} 段</div><div class="rq">${esc(n.text)}</div><div class="row-between"><span class="rd">${n.time||''}</span><button class="btn ghost small" data-del="${i}">删除</button></div></div>`).join('')
      : '<div class="empty">选中段落即可写批注</div>';
    document.querySelectorAll('#noteList [data-del]').forEach(b=>{
      b.onclick = ()=>{ S.store.notes[a.id].splice(+b.dataset.del,1); saveStore(); renderNotes(); renderActNav(); };
    });
  };
  box.querySelectorAll('p[data-para]').forEach(p=>{
    p.onclick = ()=>{
      const i = +p.dataset.para;
      const existing = (S.store.notes[a.id]||[]).find(n=>n.para===i);
      const txt = prompt('对这一段的批注：', existing?existing.text:'');
      if(txt===null) return;
      S.store.notes[a.id] ||= [];
      const arr = S.store.notes[a.id];
      const at = arr.findIndex(n=>n.para===i);
      if(txt.trim()===''){ if(at>=0) arr.splice(at,1); }
      else if(at>=0) arr[at].text = txt.trim();
      else arr.push({para:i, text:txt.trim(), time:new Date().toLocaleString('zh-CN')});
      saveStore(); renderAct(); toast('批注已存本机');
    };
  });
  document.getElementById('fontUp').onclick = ()=>adjFont(1);
  document.getElementById('fontDown').onclick = ()=>adjFont(-1);
  renderNotes();
}
function adjFont(d){
  const el = document.getElementById('articleContent');
  let s = parseFloat(el.style.fontSize)||16;
  s = Math.max(14, Math.min(24, s+d));
  el.style.fontSize = s+'px';
}
function updateProgress(){
  if(!S._scrollBound){
    window.addEventListener('scroll', ()=>{
      if(S.act!==4 || !S.article) return;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const pct = h<=0?100:Math.min(100,Math.round(window.scrollY/h*100));
      const p = S.store.progress[S.article.id] ||= {acts:[],readPct:0};
      if(pct>p.readPct){
        p.readPct = pct; saveStore();
      }
      const label=document.getElementById('pct'), bar=document.getElementById('progBar');
      if(label) label.textContent=p.readPct;
      if(bar) bar.style.width=p.readPct+'%';
    }, {passive:true});
    S._scrollBound = true;
  }
  const p = S.store.progress[S.article.id];
  const label=document.getElementById('pct'), bar=document.getElementById('progBar');
  if(label) label.textContent = p?.readPct||0;
  if(bar) bar.style.width = (p?.readPct||0)+'%';
}

/* 拼图出题：归位 + 辨伪（对齐原 PuzzleBuilder，数据来自导图，逐字不编造） */
function buildPuzzle(map){
  const branches = map.children.filter(b=>b.n);
  const leaves = [];
  branches.forEach(b=>(b.c||[]).filter(l=>l.n).forEach(l=>leaves.push({n:l.n,q:l.q||'',owner:b.n})));
  const qs = [];
  // 归位题：每个不同分支取一条
  const seen = {};
  leaves.forEach(l=>{
    if(seen[l.owner]) return;
    if(branches.length<3) return;
    seen[l.owner]=1;
    const distract = branches.filter(b=>b.n!==l.owner).slice(0,3).map(b=>b.n);
    const opts = shuffle([...distract, l.owner]);
    qs.push({stem:`「${l.n}」这一条，属于哪一支？`, options:opts, answer:opts.indexOf(l.owner), note:`它出自「${l.owner}」。`, quote:l.q, branch:l.owner, leaf:l.n, kind:'match'});
  });
  // 辨伪题：取要点较多的分支
  const rich = branches.filter(b=>(b.c||[]).filter(l=>l.n).length>=2).slice(0,2);
  rich.forEach(b=>{
    const own = (b.c||[]).filter(l=>l.n).slice(0,3).map(l=>l.n);
    const foreign = leaves.find(l=>l.owner!==b.n && !own.includes(l.n));
    if(!foreign) return;
    const opts = shuffle([...own, foreign.n]);
    qs.push({stem:`下面哪一条不属于「${b.n}」？`, options:opts, answer:opts.indexOf(foreign.n), note:`「${foreign.n}」出自「${foreign.owner}」。`, quote:foreign.q, branch:foreign.owner, leaf:foreign.n, kind:'odd'});
  });
  return qs.slice(0,7);
}
function shuffle(arr){
  const a=[...arr];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
function bindPuzzle(a){
  const qs = S._puzzle = buildPuzzle(a.map);
  document.querySelectorAll('.opt[data-p]').forEach(btn=>{
    btn.onclick = ()=>{
      const i=+btn.dataset.p, j=+btn.dataset.o, q=qs[i];
      const box=btn.closest('.puzzle');
      box.querySelectorAll('.opt').forEach(b=>b.classList.remove('sel','right','wrong'));
      box.querySelector(`.opt[data-o="${q.answer}"]`).classList.add('right');
      if(j!==q.answer) btn.classList.add('wrong');
      const exp=document.getElementById('pexp-'+i);
      exp.innerHTML=(j===q.answer?'✓ 正确。':'✗ 正确答案：'+('ABCD'[q.answer])+'。')+esc(q.note)+(q.quote?`<br>原文依据：「${esc(q.quote)}」`:'');
      exp.style.display='block';
    };
  });
  // 成绩在离开时按已答对统计（简化：显示题目数供参考）
  document.getElementById('puzzleResult').innerHTML = `<div class="tiny muted">共 ${qs.length} 题 · 凭记忆作答后再对照精要导图</div>`;
  S.store.scores[a.id] = {total:qs.length, time:new Date().toLocaleString('zh-CN')};
  saveStore();
}

/* 掩卷试讲：关键词覆盖自查（复刻 LECTURE_PROMPT 的 covered/missed，不打分） */
function bindLecture(a){
  document.getElementById('lectureCheck').onclick = ()=>{
    const text = document.getElementById('lectureText').value.trim();
    if(!text){ toast('请先写下你的复述'); return; }
    const {covered, missed} = scoreCoverage(a.rubric, text);
    S.store.lectures[a.id] = {text, covered, missed, time:new Date().toLocaleString('zh-CN')};
    saveStore();
    document.getElementById('lectureResult').innerHTML = renderLectureResult(a, covered, missed);
    toast('已按要点自查并存本机');
  };
}
function scoreCoverage(rubric, text){
  const t = text.replace(/\s/g,'');
  const covered=[], missed=[];
  rubric.forEach((r,i)=>{
    const hit = r.keywords.some(k=>t.includes(k)) || t.includes(r.branch);
    (hit?covered:missed).push(i+1);
  });
  return {covered, missed};
}
function renderLectureResult(a, covered, missed){
  let h = `<div class="result-box"><h4>圈点结果</h4>
    <div class="small muted">讲到 ${covered.length} 支，漏了 ${missed.length} 支（按分支名与要点关键词自动比对，仅供自查，不代表对错）</div>
    <div class="cover-list">`;
  a.rubric.forEach((r,i)=>{
    const hit = covered.includes(i+1);
    h += `<div class="cover-item ${hit?'hit':'miss'}"><span class="dot"></span><div><b>${i+1}. ${esc(r.branch)}</b>${hit?' <span class="tiny">· 已讲到</span>':' <span class="tiny muted">· 可再补充</span>'}<div class="tiny muted">要点：${esc(r.points.slice(0,3).join('、'))}</div></div></div>`;
  });
  h += `</div><div class="small">${covered.length>=a.rubric.length/2?'能讲到文章的骨干，不错。下一幕把漏掉的分支对照补上。':'建议回读原文或精要导图，再试一次复述。'}</div></div>`;
  return h;
}

/* 活学活用：引导式自评 + 参考答案 */
function bindPractice(a){
  const p = a.practice;
  document.getElementById('practiceSelf').onclick = ()=>{
    const text = document.getElementById('practiceText').value.trim();
    if(!text){ toast('请先写下你的解答'); return; }
    S.store.practice[a.id] = {text, time:new Date().toLocaleString('zh-CN')};
    saveStore();
    let h = `<div class="result-box"><h4>引导式自评</h4>
      <div class="small muted">对照本文分支，看看你的解答用到了哪几条：</div><div class="cover-list">`;
    p.rubric.forEach((r,i)=>{
      const kws = a.rubric[i]?.keywords || [r];
      const hit = text.includes(r) || kws.some(k=>text.includes(k));
      h += `<div class="cover-item ${hit?'hit':'miss'}"><span class="dot"></span><div>${i+1}. ${esc(r)} ${hit?'<span class="tiny">· 已涉及</span>':'<span class="tiny muted">· 可对照补充</span>'}</div></div>`;
    });
    h += `</div><div class="small">${p.levels.join('<br>')}</div></div>`;
    document.getElementById('practiceResult').innerHTML = h;
  };
  document.getElementById('practiceRef').onclick = ()=>{
    const box = document.getElementById('practiceResult');
    const shown = box.querySelector('.ref-answer');
    if(shown){ shown.remove(); return; }
    box.insertAdjacentHTML('beforeend', `<div class="result-box ref-answer"><h4>参考答案</h4><p class="small" style="text-align:justify">${esc(p.referenceAnswer)}</p><div class="tiny muted">参考答案依原文固化，只是思路示例，你的答案不必与之相同。</div></div>`);
  };
}

/* ---------- 感悟 / 活学 汇总 ---------- */
function renderNotes(){
  const box = document.getElementById('notesList');
  const entries = [];
  for(const [id, ns] of Object.entries(S.store.notes)){
    const meta = S.index.articles.find(a=>a.id===id);
    (ns||[]).forEach(n=>entries.push({id, title:meta?.t||id, type:'批注·第'+(n.para+1)+'段', text:n.text, time:n.time}));
  }
  for(const [id, l] of Object.entries(S.store.lectures)){
    const meta = S.index.articles.find(a=>a.id===id);
    entries.push({id, title:meta?.t||id, type:'试讲复述', text:l.text+(l.missed?.length?`\n（自查：漏了 ${l.missed.length} 支，编号 ${l.missed.join('、')}）`:''), time:l.time});
  }
  entries.sort((a,b)=>String(b.time).localeCompare(String(a.time)));
  if(!entries.length){ box.innerHTML='<div class="empty">还没有批注或试讲记录</div>'; return; }
  box.innerHTML = entries.map(e=>`<div class="card rec-item" data-open="${e.id}">
    <div class="row-between"><span class="rt">${esc(e.title)}</span><span class="badge">${e.type}</span></div>
    <div class="rq">${esc(e.text)}</div><div class="rd">${esc(e.time||'')}</div></div>`).join('');
  box.querySelectorAll('[data-open]').forEach(el=>el.onclick=()=>openArticle(el.dataset.open,6));
}
function renderPractices(){
  const box = document.getElementById('practiceList');
  const entries = [];
  for(const [id, p] of Object.entries(S.store.practice)){
    const meta = S.index.articles.find(a=>a.id===id);
    entries.push({id, title:meta?.t||id, text:p.text, time:p.time});
  }
  entries.sort((a,b)=>String(b.time).localeCompare(String(a.time)));
  if(!entries.length){ box.innerHTML='<div class="empty">还没有作答记录</div>'; return; }
  box.innerHTML = entries.map(e=>`<div class="card rec-item" data-open="${e.id}">
    <div class="rt">${esc(e.title)}</div><div class="rq">${esc(e.text)}</div><div class="rd">${esc(e.time||'')}</div></div>`).join('');
  box.querySelectorAll('[data-open]').forEach(el=>el.onclick=()=>openArticle(el.dataset.open,7));
}

/* ---------- 杂项 ---------- */
function esc(s){ return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

/* ---------- 启动 ---------- */
async function init(){
  loadStore();
  // 主题
  const savedTheme = localStorage.getItem('maoxuan_theme')||'light';
  document.documentElement.dataset.theme = savedTheme;
  document.getElementById('themeBtn').textContent = savedTheme==='dark'?'☀ 日间':'◐ 夜间';
  document.getElementById('themeBtn').onclick = ()=>{
    const t = document.documentElement.dataset.theme==='dark'?'light':'dark';
    document.documentElement.dataset.theme=t; localStorage.setItem('maoxuan_theme',t);
    document.getElementById('themeBtn').textContent = t==='dark'?'☀ 日间':'◐ 夜间';
  };
  // tab
  document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{
    showView(t.dataset.tab);
    if(t.dataset.tab==='notes') renderNotes();
    if(t.dataset.tab==='practice') renderPractices();
  });
  document.getElementById('backTree').onclick=()=>showView('tree');
  document.getElementById('search').oninput = e=>renderTree(e.target.value);
  // 数据
  try{
    const res = await fetch('data/index.json');
    if(!res.ok) throw new Error('index.json '+res.status);
    S.index = await res.json();
    renderTree();
  }catch(e){
    document.getElementById('treeList').innerHTML = `<div class="empty">目录载入失败：${esc(e.message)}<br>请通过本地服务器或 GitHub Pages 打开，不要直接双击 HTML 文件。</div>`;
  }
}
init();
