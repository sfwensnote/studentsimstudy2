'use strict';
const fields=['observation','category','memo'];
let anchor=null;
function progress() {
  const n=Object.keys(person.done).length, done=!!person.done[current.id];
  $('meter').value=n;
  $('progress').textContent='已完成 '+n+' / '+cases.length;
  $('done').setAttribute('aria-pressed',done);
  $('done').querySelector('span').textContent=done?'已完成':'标记完成';
  $('who').textContent='研究者 '+person.name;
}
function toggleEvidence(n,range=false) {
  const selected=new Set(draft.seq);
  if (range && anchor!==null) {
    for (const m of current.messages) if (m.seq>=Math.min(n,anchor) && m.seq<=Math.max(n,anchor)) selected.add(m.seq);
  } else if (selected.has(n)) selected.delete(n);
  else selected.add(n);
  anchor=n;
  draft.seq=[...selected].sort((a,b)=>a-b);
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
  if (!count) box.append(icon('select'),el('span','','点击对话中的消息，选取原文'));
  current.messages.forEach((m,i)=>{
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
}
function drawDimensions() {
  $('dimensions').replaceChildren(...dimensions.map((name,i)=>{
    const b=action(name,()=>{
      draft.dim=draft.dim===name?'':name;
      updateDraft();
      drawDimensions();
      $('dimensions').children[i].focus();
    },'dim d'+i);
    b.setAttribute('aria-pressed',draft.dim===name);
    return b;
  }));
  const labels=unique(person.records.filter(r=>r.dim===draft.dim && r.category).map(r=>r.category));
  $('suggestions').replaceChildren(...labels.map(v=>new Option(v,v)));
}
function drawForm() {
  anchor=null;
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
  progress();
  drawReading();
  drawForm();
  drawRecords();
  persist();
}
function locate(r) {
  go(byId.get(r.sid));
  const target=$('thread').children[current.messages.findIndex(m=>m.seq===r.seq[0])];
  $('reading').scrollTop=target.getBoundingClientRect().top-$('reading').getBoundingClientRect().top-45;
  current.messages.forEach((m,i)=>{
    if (r.seq.includes(m.seq)) $('thread').children[i].classList.add('located');
  });
}
function begin(r,reuse) {
  if (!discard()) return;
  const d=emptyDraft();
  d.seq=[...r.seq];
  if (!reuse) {
    d.editId=r.id;
    d.dim=r.dim;
    fields.forEach(k=>d[k]=r[k]);
  }
  setDraft(d);
}
function removeRecord(r) {
  if (!confirm('删除这条记录和关联的编辑草稿？')) return;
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
  node.append(head,el('p','',r.observation),el('blockquote','',quote(r)));
  if (r.memo) node.append(el('p','muted','备忘 · '+r.memo));
  foot.append(action('回看原文',()=>locate(r)));
  if (!compare) foot.append(action('复用证据',()=>begin(r,true)),action('编辑',()=>begin(r,false)),action('删除',()=>removeRecord(r),'link muted'));
  else foot.append(action('打开记录',()=>{go(c);$('work').classList.add('editing');$('editing').scrollTop=$('records').offsetTop;}));
  node.append(foot);
  return node;
}
function drawRecords() {
  const rows=forSession(current.id).reverse();
  $('recordCount').textContent=rows.length;
  $('records').replaceChildren(...rows.map(r=>card(r,false)));
  if (!rows.length) $('records').append(el('div','empty','本段还没有归纳记录'));
}
function renameGroup(group) {
  const all=person.records.filter(r=>r.dim===group.dim && r.category===group.category);
  const name=prompt('为该维度下全部 '+all.length+' 条记录命名。输入已有名称可合并类别。',group.category)?.trim();
  if (!name || name===group.category) return;
  if (person.records.some(r=>r.dim===group.dim && r.category===name) &&
      !confirm('将 '+all.length+' 条记录合并到「'+name+'」？')) return;
  if (Object.values(person.drafts).some(d=>all.some(r=>r.id===d.editId))) return alert('有记录正在编辑，请先保存或取消编辑。');
  all.forEach(r=>{ r.category=name; r.updated=new Date().toISOString(); });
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
    if (group.category) header.append(action('改名或合并',()=>renameGroup(group)));
    grid.append(...group.rows.map(r=>card(r,true)));
    section.append(header,grid);
    return section;
  }));
  if (!rows.length) $('clusters').append(el('div','empty',person.records.length?'没有匹配的记录':'添加归纳记录后，可在这里按维度和类别比较不同会话的证据。'));
}
fields.forEach(k=>$(k).oninput=()=>{ draft[k]=$(k).value; updateDraft(); });
$('clearEvidence').onclick=()=>{draft.seq=[];anchor=null;updateDraft();drawEvidence();};
$('reset').onclick=()=>{ if (discard()) setDraft(emptyDraft()); };
$('entry').onsubmit=e=>{
  e.preventDefault();
  if (!draft.seq.length) return toast('请先点选原文证据');
  if (!draft.dim) return toast('请选择一个理论维度');
  if (!draft.observation.trim()) return toast('请填写行为描述');
  const now=new Date().toISOString();
  let r=person.records.find(r=>r.id===draft.editId);
  if (!r) {
    r={id:crypto.randomUUID(),sid:current.id,created:now};
    person.records.push(r);
  }
  Object.assign(r,{dim:draft.dim,seq:[...draft.seq],updated:now});
  fields.forEach(k=>r[k]=draft[k].trim());
  toast(draft.editId?'已修改记录':'已添加记录');
  setDraft(emptyDraft());
  drawRecords();
};
$('done').onclick=()=>{
  if (person.done[current.id]) delete person.done[current.id];
  else {
    if (hasContent(draft) && !confirm('有未提交的草稿。保留草稿并标记完成？')) return;
    person.done[current.id]=new Date().toISOString();
  }
  persist();
  progress();
};
$('byDimension').append(new Option('全部维度',''),...dimensions.map(d=>new Option(d,d)));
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
