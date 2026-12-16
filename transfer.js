'use strict';
function activate(idx) {
  db.active=idx;
  person=db.people[idx];
  $('byDimension').value=$('findRecord').value=$('findCase').value='';
  $('filterStatus').value='all';
  go(byId.get(person.current));
}
function nameExists(name) { return db.people.some(p=>p.name===name); }
$('author').onclick=()=>{
  $('people').replaceChildren(...db.people.map((p,i)=>{
    const b=action('研究者 '+p.name,()=>{ $('profiles').close(); activate(i); },'caseRow'+(p===person?' chosen':''));
    b.append(el('small','',p.records.length+' 条记录 · 完成 '+Object.keys(p.done).length+' 段'));
    return b;
  }));
  $('profiles').showModal();
};
$('createProfile').onsubmit=e=>{
  e.preventDefault();
  const name=$('newName').value.trim();
  if (!name || nameExists(name)) return alert('请输入未使用的研究者代号');
  db.people.push(newProfile(name));
  $('newName').value='';
  $('profiles').close();
  activate(db.people.length-1);
};
function csvString(rows) {
  function cell(value) {
    let s=String(value??'');
    if (/^\s*[=+\-@]/.test(s)) s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  }
  return '\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
}
const metaHead=['Researcher','ResearcherId','SchemaVersion','InterventionId','QuestionId_DQ','QuestionGroupId','TutorId','Source','Domains','Title','PairedInterventionId','EarlierPreview','CompletedAt'];
const meta=c=>[person.name,person.uid,person.schema,c.id,c.questionId,c.group,c.tutor,c.source,c.domains,c.title,c.peer,c.preview,person.done[c.id]];
function recordRows() {
  const columns=['RecordId','EventId','BlockIds','ReviewStatus','Dimension','CandidateCategory','CategoryId',
    'Observation','Memo','MessageSeq','Evidence','EarlierStudentSeq','EarlierStudentText','OriginalDimension','CreatedAt','UpdatedAt','PresetUse','PresetId','PresetLabel'];
  return [[...metaHead,...columns],...person.records.map(r=>[
    ...meta(byId.get(r.sid)),r.id,r.event,blocksOf(r).join('|'),isPending(r)?r.dim:'已归类',
    isPending(r)?'':r.dim,r.category,r.categoryId,r.observation,r.memo,r.seq.join('|'),quote(r),
    r.prior||'',r.prior?quote({sid:r.sid,seq:[r.prior]}):'',
    r.oldDim||'',r.created,r.updated,...presetInfo(r)])];
}
function groupRows() {
  return [['Researcher','ResearcherId','Dimension','CandidateCategory','CategoryId','RecordCount','EventCount','SessionCount','GroupCount','InterventionIds','QuestionGroupIds','RecordIds'],
    ...clusters(accepted()).map(g=>{
      const ids=unique(g.rows.map(r=>r.sid)), groups=unique(ids.map(id=>byId.get(id).group));
      return [person.name,person.uid,g.dim,g.category,g.rows[0].categoryId,g.rows.length,unique(g.rows.map(r=>r.event)).length,
        ids.length,groups.length,ids.join('|'),groups.join('|'),g.rows.map(r=>r.id).join('|')];
    })];
}
function progressRows() {
  return [[...metaHead,'ReviewState','MessageCount','StudentBlockCount','HasDraft','PendingCount','ClassifiedCount',...dimensions],...cases.map(c=>{
    const rows=forSession(c.id);
    return [...meta(c),reviewState(c.id),c.messages.length,blockInfo(c).count,!!person.drafts[c.id],
      rows.filter(isPending).length,rows.filter(r=>!isPending(r)).length,...dimensions.map(d=>rows.filter(r=>r.dim===d).length)];
  })];
}
function logRows() {
  const state=r=>[r?.dim,r?.category,r?.categoryId,r?.observation,r?.memo,r?.seq?.join('|'),r?.prior||'',r?.event,...presetInfo(r)];
  const keys=['DimensionOrState','Category','CategoryId','Observation','Memo','StudentSeq','EarlierStudentSeq','EventId','PresetUse','PresetId','PresetLabel'];
  return [['Researcher','ResearcherId','Time','Action','Reason','InterventionId','RecordId',
    ...keys.map(k=>'Old'+k),...keys.map(k=>'New'+k)],
    ...person.log.map(l=>[person.name,person.uid,l.at,l.kind,l.reason,l.sid,l.id,...state(l.before),...state(l.after)])];
}
function download(label,data,json=false) {
  const type=json?'application/json':'text/csv';
  const url=URL.createObjectURL(new Blob([data],{type:type+';charset=utf-8'}));
  const a=el('a');
  a.href=url;
  a.download=['Development60',person.name.replace(/[^\p{L}\d_-]/gu,'_'),label,new Date().toISOString().replace(/[:.]/g,'-')].join('_')+(json?'.json':'.csv');
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('transfer').onclick=()=>{
  $('exportInfo').textContent='研究者 '+person.name+' · '+person.records.length+' 条记录 · '+Object.keys(person.drafts).length+' 份草稿。待核 '+person.records.filter(isPending).length+' 条，不计入类别汇总。草稿请用 JSON 备份。';
  $('fileNotice').textContent='';
  $('files').showModal();
};
$('csv').onclick=()=>download('records',csvString(recordRows()));
$('groupsCsv').onclick=()=>download('categories',csvString(groupRows()));
$('progressCsv').onclick=()=>download('progress',csvString(progressRows()));
$('logCsv').onclick=()=>download('changes',csvString(logRows()));
$('backup').onclick=()=>download('backup',JSON.stringify({dataset,person},null,2),true);
$('restore').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{
  const file=e.target.files[0];
  if (!file) return;
  e.target.value='';
  try {
    const backup=JSON.parse(await file.text());
    if (backup.dataset!==dataset) throw Error();
    const copy=checkProfile(backup.person);
    const name=copy.name;
    for (let i=1;nameExists(copy.name);i++) copy.name=name+'-恢复'+i;
    db.people.push(copy);
    activate(db.people.length-1);
    $('files').close();
    toast('已恢复到研究者空间 '+copy.name);
  } catch { $('fileNotice').textContent='文件无法恢复，请选择本工作台导出的完整 JSON 备份。'; }
};
