'use strict';
const fields=['observation','category','memo'];
let anchor=null;
function progress() {
  const n=Object.keys(person.done).length, done=!!person.done[current.id];
  $('meter').value=n;
  $('progress').textContent='已完成 '+n+' / '+cases.length;
  $('done').setAttribute('aria-pressed',done);
  $('done').querySelector('span').textContent=done?'已完成':'标记完成';
  const pending=unique(person.records.filter(isPending).map(r=>r.sid)).length;
  $('pendingLink').hidden=!pending;
  $('pendingLink').textContent=pending+' 段含待核记录 · 查看目录';
  $('who').textContent='研究者 '+person.name;
}
function toggleEvidence(n,range=false) {
  if (!studentSeq(current.id,n)) return;
  const selected=new Set(draft.seq);
  if (range && anchor!==null) {
    for (const m of current.messages) if (m.role==='S' && m.seq>=Math.min(n,anchor) && m.seq<=Math.max(n,anchor)) selected.add(m.seq);
  } else if (selected.has(n)) selected.delete(n);
  else selected.add(n);
  anchor=n;
  draft.seq=[...selected].sort((a,b)=>a-b);
  invalidateEvidence();
  updateDraft();
  drawEvidence();
}
function drawEvidence() {
  const count=draft.seq.length;
  $('selectedCount').textContent=count?'已选 '+count+' 条':'';
  $('toEditor').textContent=count?'归纳所选 '+count+' 条消息':'查看归纳记录';
  $('clearEvidence').hidden=!count;
  const box=$('evidence');
  box.replaceChildren();
  box.classList.toggle('blank',!count);
  if (!count) box.append(icon('select'),el('span','','点击学生消息选取证据'));
  current.messages.forEach((m,i)=>{
    if (m.role!=='S') return;
    const selected=draft.seq.includes(m.seq);
    $('thread').children[i].firstChild.setAttribute('aria-pressed',selected);
    if (selected) {
      const row=el('div','excerpt '+m.role), remove=action('',()=>toggleEvidence(m.seq),'icon');
      remove.setAttribute('aria-label','移除 '+tag(m));
      remove.append(icon('close'));
      row.append(el('b','number',tag(m)),el('span','original',m.text),remove);
      box.append(row);
    }
  });
  box.scrollTop=box.scrollHeight;
  drawFeedback();
}
function drawDimensions() {
  $('dimensions').replaceChildren(...dimensions.map((name,i)=>{
    const b=action(name,()=>{
      chooseDim(name);
      $('dimensions').children[i].focus();
    },'dim d'+i);
    b.setAttribute('aria-pressed',draft.dim===name);
    return b;
  }));
  $('dimensionHelp').classList.toggle('feedbackHint',draft.dim==='反馈');
  $('dimensionHelp').textContent=prompts[draft.dim]||'';
  $('outside').setAttribute('aria-pressed',draft.dim===pendingStates[0]);
  $('unclear').setAttribute('aria-pressed',draft.dim===pendingStates[1]);
  drawFeedback();
  drawPresets();
  const labels=unique(person.records.filter(r=>r.dim===draft.dim && r.category).map(r=>r.category));
  $('suggestions').replaceChildren(...labels.map(v=>new Option(v,v)));
}
function drawForm() {
  anchor=null;
  $('feedback').open=false;
  $('eventNote').hidden=!draft.event;
  $('eventNote').textContent=draft.event?'关联事件 · '+draft.event.slice(0,8)+(draft.after?' · 请选择 S'+pad(draft.after)+' 之后的表现':''):'';
  drawEvidence();
  drawDimensions();
  fields.forEach(k=>$(k).value=draft[k]);
  $('save').querySelector('span').textContent=draft.editId?'保存修改':'添加记录';
  $('reset').textContent=draft.editId?'取消编辑':'重置';
}
function setDraft(value) {
  draft=value;
  updateDraft();
  drawForm();
  $('editing').scrollTop=0;
}
function discard() {
  return !hasContent(draft) || confirm('放弃当前未提交的草稿？');
}
function showWork(compare=false) {
  $('work').hidden=compare;
  $('comparison').hidden=!compare;
  $('workTab').setAttribute('aria-pressed',!compare);
  $('compareTab').setAttribute('aria-pressed',compare);
  if (compare) drawComparison();
}
function go(c) {
  current=c;
  person.current=c.id;
  draft=person.drafts[c.id]||emptyDraft();
  showWork();
  $('work').classList.remove('editing');
  $('editing').scrollTop=0;
  drawReading();
  drawForm();
  drawRecords();
  persist();
}
function locate(r) {
  go(byId.get(r.sid));
  if (!r.seq.length) return;
  const target=$('thread').children[current.messages.findIndex(m=>m.seq===r.seq[0])];
  $('reading').scrollTop=target.getBoundingClientRect().top-$('reading').getBoundingClientRect().top-45;
  current.messages.forEach((m,i)=>{
    if (r.seq.includes(m.seq) || r.prior===m.seq) $('thread').children[i].classList.add('located');
  });
}
function begin(r,reuse,follow=false) {
  if (!discard()) return;
  const d=emptyDraft();
  d.event=r.event;
  if (follow) {
    d.dim='反馈';
    d.prior=r.prior;
    d.after=Math.max(...r.seq);
  } else {
    d.seq=[...r.seq];
    if (!reuse) {
      d.editId=r.id;
      Object.assign(d,{dim:r.dim,prior:r.prior,after:r.after,preset:r.preset});
      fields.forEach(k=>d[k]=r[k]);
    }
  }
  setDraft(d);
  if (follow) {
    $('work').classList.remove('editing');
    toast('请选择同一事件中更晚的学生表现');
  }
}
function removeRecord(r) {
  if (!confirm('删除这条记录和关联的编辑草稿？')) return;
  auditChange('删除',r,null);
  delete person.done[current.id];
  person.records=person.records.filter(t=>t.id!==r.id);
  if (draft.editId===r.id) setDraft(emptyDraft());
  else { persist(); drawDimensions(); }
  drawRecords();
}
function card(r,compare) {
  const node=el('article'), head=el('div','cardHead'), foot=el('div','cardFoot');
  const c=byId.get(r.sid);
  if (compare) head.append(el('b','',c.title+' #'+c.id),el('small','','教师 '+c.tutor));
  else head.append(el('span','dim d'+dimensions.indexOf(r.dim),r.dim),el('strong','',r.category||'暂未命名'));
  node.append(head);
  const [source,presetId]=presetInfo(r);
  const context=[presetId?source+' '+presetId:'','事件 '+r.event.slice(0,8),blocksOf(r).join(' · '),r.oldDim?'原维度 '+r.oldDim:''];
  node.append(el('small','context',context.filter(Boolean).join(' · ')),el('p','',r.observation));
  if (r.prior) node.append(el('small','context','此前 · '+quote({sid:r.sid,seq:[r.prior]})));
  node.append(el('blockquote','',quote(r)||'旧版无学生证据，请回到会话核对'));
  if (r.memo) node.append(el('p','muted','备忘 · '+r.memo));
  foot.append(action('回看原文',()=>locate(r)));
  if (!compare && r.dim==='反馈') foot.append(action('关联后续',()=>begin(r,false,true)));
  if (!compare) foot.append(action('复用证据',()=>begin(r,true)),action('编辑',()=>begin(r,false)),action('删除',()=>removeRecord(r),'link muted'));
  else foot.append(action('打开记录',()=>{go(c);$('work').classList.add('editing');$('editing').scrollTop=$('records').offsetTop;}));
  node.append(foot);
  return node;
}
function drawRecords() {
  progress();
  const rows=forSession(current.id).reverse();
  $('recordCount').textContent=rows.length;
  $('records').replaceChildren(...rows.map(r=>card(r,false)));
  if (!rows.length) $('records').append(el('div','empty','本段还没有归纳记录'));
}
function renameGroup(group) {
  const all=person.records.filter(r=>r.dim===group.dim && r.category===group.category);
  const name=prompt('为该维度下全部 '+all.length+' 条记录命名。输入已有名称可合并类别。',group.category)?.trim();
  if (!name || name===group.category) return;
  const target=person.records.find(r=>r.dim===group.dim && r.category===name);
  if (target && !confirm('将 '+all.length+' 条记录合并到「'+name+'」？')) return;
  if (Object.values(person.drafts).some(d=>all.some(r=>r.id===d.editId))) return alert('有记录正在编辑，请先保存或取消编辑。');
  const reason=prompt('请记录本次'+(target?'合并':'改名')+'的理由，便于复核')?.trim();
  if (!reason) return;
  const id=target?.categoryId||all[0].categoryId;
  person.categories[JSON.stringify([group.dim,name])]=id;
  delete person.categories[JSON.stringify([group.dim,group.category])];
  all.forEach(r=>{
    const old={...r};
    Object.assign(r,{category:name,categoryId:id,updated:new Date().toISOString()});
    auditChange(target?'合并':'改名',old,r,reason);
  });
  $('findRecord').value='';
  persist();
  drawComparison();
  drawDimensions();
  drawRecords();
}
function drawComparison() {
  const q=$('findRecord').value.trim().toLowerCase(), dim=$('byDimension').value;
  const rows=person.records.filter(r=>(!dim || r.dim===dim) &&
    [r.sid,byId.get(r.sid).title,r.category,r.observation,r.memo,quote(r)].join(' ').toLowerCase().includes(q));
  $('summary').textContent=rows.length+' 条记录 · '+unique(rows.map(r=>r.sid)).length+' 段会话';
  $('clusters').replaceChildren(...clusters(rows).map(group=>{
    const section=el('section','cluster'), header=el('div','cardHead'), grid=el('div','cards');
    header.append(el('span','dim d'+dimensions.indexOf(group.dim),group.dim),
      el('h3','',group.category||'暂未命名'),el('small','',group.rows.length+' 条 · '+unique(group.rows.map(r=>r.sid)).length+' 段'));
    if (group.category && dimensions.includes(group.dim)) header.append(action('改名或合并',()=>renameGroup(group)));
    grid.append(...group.rows.map(r=>card(r,true)));
    section.append(header,grid);
    return section;
  }));
  if (!rows.length) $('clusters').append(el('div','empty',person.records.length?'没有匹配的记录':'添加归纳记录后，可在这里按维度和类别比较不同会话的证据。'));
}
fields.forEach(k=>$(k).oninput=()=>{
  draft[k]=$(k).value;
  if (k==='category') {
    if (!draft.category.trim() || draft.preset===undefined) draft.preset='';
    refreshPresetNote();
  }
  updateDraft();
});
$('clearEvidence').onclick=()=>{draft.seq=[];anchor=null;invalidateEvidence();updateDraft();drawEvidence();};
$('reset').onclick=()=>{ if (discard()) setDraft(emptyDraft()); };
$('entry').onsubmit=e=>{
  e.preventDefault();
  if (!draft.seq.length || !draft.seq.every(n=>studentSeq(current.id,n))) return toast('请先点选学生原文证据');
  if (!draft.dim || draft.dim==='旧版待核') return toast('请选择维度，或选择暂不归类的原因');
  if (draft.after && draft.seq[0]<=draft.after) return toast('请选取 S'+pad(draft.after)+' 之后的学生表现');
  if (!draft.observation.trim()) return toast('请填写行为描述');
  const now=new Date().toISOString();
  let r=person.records.find(r=>r.id===draft.editId);
  const before=r?{...r}:null;
  if (!r) {
    r={id:crypto.randomUUID(),sid:current.id,created:now};
    person.records.push(r);
  }
  delete r.oldDim;
  Object.assign(r,{dim:draft.dim,seq:[...draft.seq],event:draft.event||r.id,updated:now,
    prior:draft.prior,after:draft.after,preset:draft.preset});
  delete r.stage;
  delete r.verified;
  fields.forEach(k=>r[k]=draft[k].trim());
  r.categoryId=categoryId(person,r.dim,r.category);
  auditChange(before?'修订':'新增',before,r);
  delete person.done[current.id];
  toast(draft.editId?'已修改记录':'已添加记录');
  setDraft(emptyDraft());
  drawRecords();
};
$('done').onclick=()=>{
  if (person.done[current.id]) delete person.done[current.id];
  else {
    if (hasContent(draft)) return toast('请先提交或重置草稿');
    if (hasPending(current.id)) return toast('本段仍有待核记录，请先复核');
    if (!forSession(current.id).length && !confirm('确认已审阅全段，未发现相关学生证据？')) return;
    person.done[current.id]=new Date().toISOString();
  }
  persist();
  progress();
};
bindReview();
$('byDimension').append(new Option('全部记录',''),...[...dimensions,...pendingStates].map(d=>new Option(d,d)));
$('byDimension').onchange=$('findRecord').oninput=drawComparison;
$('backWork').onclick=$('workTab').onclick=()=>showWork();
$('compareTab').onclick=()=>showWork(true);
$('prev').onclick=()=>go(cases[cases.indexOf(current)-1]);
$('next').onclick=()=>go(cases[cases.indexOf(current)+1]);
$('paired').onclick=()=>go(byId.get(current.peer));
$('toEditor').onclick=()=>$('work').classList.add('editing');
$('toReader').onclick=()=>$('work').classList.remove('editing');
$('findCase').oninput=$('filterStatus').onchange=drawDirectory;
$('openList').onclick=()=>{drawDirectory();$('directory').showModal();$('findCase').focus();};
$('help').onclick=()=>$('guide').showModal();
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
go(current);
