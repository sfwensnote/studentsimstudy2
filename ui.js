'use strict';
const $ = id => document.getElementById(id);
function el(type,cls='',text='') {
  const n=document.createElement(type);
  n.className=cls;
  n.textContent=text;
  return n;
}
function action(text,fn,cls='link') {
  const button=el('button',cls,text);
  button.type='button';
  button.onclick=fn;
  return button;
}
const paths={
  layers:'M2 8l10-5 10 5-10 5z M2 12l10 5 10-5 M2 16l10 5 10-5',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.01',
  user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2c0-6 16-6 16 0v2',
  download:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5', upload:'M12 15V3m-5 5 5-5 5 5M3 15v5h18v-5',
  list:'M3 5h.2M3 12h.2M3 19h.2M8 5h13M8 12h13M8 19h13',
  back:'M15 6l-6 6 6 6',next:'M9 6l6 6-6 6',down:'M6 9l6 6 6-6',
  switch:'M3 7h17l-4-4M21 17H4l4 4',
  paper:'M5 2h10l4 4v16H5z M14 2v5h5 M9 11h6M9 15h4',
  pen:'M13 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7 M9 15l1-4 9-9 3 3-9 9z',
  check:'M4 12l5 5L20 6',plus:'M5 12h14M12 5v14',close:'M6 6l12 12M18 6 6 18',
  select:'M8 3H4v4m12-4h4v4M4 16v4h4m4-10 9 4-4 2-2 5z'
};
function icon(name) {
  const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(ns,'path');
  path.setAttribute('d',paths[name]);
  svg.append(path);
  return svg;
}
document.querySelectorAll('[data-icon]').forEach(n=>n.append(icon(n.dataset.icon)));
let timer;
function toast(message) {
  clearTimeout(timer);
  $('toast').textContent=message;
  $('toast').hidden=false;
  timer=setTimeout(()=>$('toast').hidden=true,2600);
}
const symbols={times:'×',div:'÷',ldots:'…',geq:'≥',leq:'≤',equiv:'≡',square:'□',degree:'°',pi:'π',quad:' ',bigstar:'★',hline:''};
const parens = s => /[+×÷\-]/.test(s) ? '('+s+')' : s;
function math(s) {
  return s.replace(/\\begin\{(?:array|tabular)\}\{[^}]+\}|\\end\{\w+\}|\\color\{\w+\}/g,'')
    .replace(/\\[(\[]\s*|\s*\\[)\]]/g,'').replace(/\\\$/g,'$').replace(/\\\\/g,' ')
    .replace(/\^\{\\circ\}/g,'°').replace(/\^\{(\d+)\}/g,(_,n)=>[...n].map(x=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[x]).join(''))
    .replace(/\\(?:text|mathrm|mathbf)\s*\{([^{}]*)\}/g,'$1').replace(/~/g,' ')
    .replace(/\\sqrt\{([^{}]+)\}/g,(_,n)=>'√'+parens(n))
    .replace(/\\([{}%])/g,'$1')
    .replace(/\\([a-z]+)/g,(m,k)=>symbols[k]??m)
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g,(_,n,d)=>parens(n)+'/'+parens(d))
    .replace(/[ \t]+/g,' ').replace(/\n+/g,'\n').trim();
}
function stemNode(s) {
  if (!s.includes('multicolumn')) return el('div','',math(s));
  const table=el('table');
  for (const row of [['Temperature °C','1 pm','1 am'],...s.split('\\hline').filter(x=>x.includes('Monday') || (x.includes('&') && !x.includes('multicolumn'))).map(x=>x.split('&').map(math))]) {
    const tr=el('tr');
    row.forEach(v=>tr.append(el('td','',v)));
    table.append(tr);
  }
  return table;
}
const domains={'Number':'数与运算','Geometry and Measure':'几何与测量','Algebra':'代数','Data and Statistics':'数据与统计'};
const domain = c => c.domains.split('|').map(k=>domains[k]).join(' / ');
function drawReading() {
  const c=current,i=cases.indexOf(c);
  $('title').textContent=c.title;
  $('position').textContent=pad(i+1)+' / '+cases.length;
  $('prev').disabled=i===0;
  $('next').disabled=i===cases.length-1;
  $('caseNumber').textContent='#'+c.id;
  $('paired').hidden=!c.peer;
  $('caseMeta').textContent=[domain(c),'教师 '+c.tutor,c.group,c.preview?'前期展示':''].filter(Boolean).join('  ·  ');
  $('questionId').textContent='Q'+c.questionId;
  $('prompt').replaceChildren(...c.stem.map(stemNode));
  if (c.id==='9896') $('prompt').append(el('div','muted','原题文本未显示题干所说的方框，保留原式。'));
  $('options').classList.toggle('long',c.options.some(s=>math(s).length>10));
  $('options').replaceChildren(...c.options.map((opt,i)=>{
    const li=el('li');
    li.append(el('b','', 'ABCD'[i]),el('span','',math(opt)));
    return li;
  }));
  $('total').textContent=c.messages.length+' 条 · '+blockInfo(c).count+' 个学生块';
  $('thread').replaceChildren(...c.messages.map(m=>{
    const row=el('li'), button=m.role==='S' ? action('',e=>toggleEvidence(m.seq,e.shiftKey),'message S') : el('div','message T');
    const text=el('span','original',m.text);
    text.lang='en';
    const box=el('span','box');
    box.append(icon('check'));
    const number=el('span','number',tag(m));
    if (m.role==='S') number.append(el('small','block',blockInfo(c).map.get(m.seq)));
    button.append(el('span','speaker',m.role==='T'?'教师':'学生'),number,text);
    if (m.role==='S') button.append(box);
    row.append(button);
    return row;
  }));
  $('reading').scrollTop=0;
}
function drawDirectory() {
  const q=$('findCase').value.toLowerCase().trim(), filter=$('filterStatus').value;
  const entries=[];
  cases.forEach((c,i)=>{
    const done=person.done[c.id], unfinished=person.drafts[c.id];
    const state=reviewState(c.id);
    if (!({all:true,todo:!done,done,pending:hasPending(c.id),none:state==='已审无证据',pair:c.peer,preview:c.preview,draft:unfinished})[filter]) return;
    if (q && ![c.id,c.title,c.group,c.tutor,domain(c),...c.stem,...c.options,...c.messages.map(m=>m.text)]
      .join(' ').toLowerCase().includes(q)) return;
    const row=action('',()=>{ $('directory').close(); go(c); },'caseRow'+(current===c?' chosen':''));
    const desc=el('span');
    desc.append(el('strong','',c.title+'  #'+c.id),el('small','',['教师 '+c.tutor,c.messages.length+' 条消息',c.peer?'对照 #'+c.peer:'',c.preview?'前期展示':''].filter(Boolean).join(' · ')));
    row.append(el('b','number',pad(i+1)),desc,el('small','', (done?'✓ ':'')+state+(unfinished?' · 草稿':'')));
    entries.push(row);
  });
  $('found').textContent=entries.length+' / '+cases.length;
  $('caseList').replaceChildren(...entries.length?entries:[el('p','empty','没有符合条件的会话')]);
}
