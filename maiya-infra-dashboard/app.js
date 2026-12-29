/* ==================== 1. 状态与筛选 ==================== */
const F_DEFAULT={start:addDays(END_DATE,-6),end:END_DATE,platform:'全部',app:'全部',owner:'全部',media:'TikTok',funnel:'全部',biz:'全部',lang:'全部',target:'全部',script:''};
let applied={...F_DEFAULT};
let staged={...F_DEFAULT};
let currentNode=ORG.children[0]; // 默认 L1 大部：投放素材一部
let currentLevel=1;
let drawTier='ALL';

const $=id=>document.getElementById(id);
const fmtUSD=(v,d=2)=>v===null||v===undefined||!isFinite(v)?'—':'$'+v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const fmtNum=(v,d=0)=>v===null||v===undefined||!isFinite(v)?'—':Number(v).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const fmtPct=(v,d=2)=>v===null||v===undefined||!isFinite(v)?'—':(v*100).toFixed(d)+'%';
const fmtDelta=(v,invert=false)=>{if(v===null||!isFinite(v))return '<span class="neutral">—</span>';const good=invert?v<0:v>0;const cls=Math.abs(v)<0.0005?'neutral':(good?'up':'down');return '<span class="'+cls+'">'+(v>0?'▲ ':(v<0?'▼ ':'— '))+Math.abs(v*100).toFixed(1)+'%</span>';};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function nodeById(id){
  if(id==='ALL')return ORG;
  for(const l1 of ORG.children){if(l1.id===id)return l1;for(const l2 of l1.children){if(l2.id===id)return l2;}}
  return GROUPS.find(g=>g.id===id)||null;
}
function descendants(node){
  if(node.id==='ALL')return GROUPS;
  if(node.level===3)return [node];
  return GROUPS.filter(g=>{let p=g;while(p){if(p.id===node.id)return true;p=p.parent;}return false;});
}
function childUnits(node){
  if(node.level===0)return ORG.children;
  if(node.level===1||node.level===2)return node.children;
  return node.members.map(p=>({id:p.id,name:p.name,role:p.role,level:4,parent:node,person:p,groupIds:[node.id],members:[p]}));
}
function initFilters(){
  $('fStart').value=staged.start; $('fEnd').value=staged.end;
  const set=(id,vals,def)=>{$(id).innerHTML=vals.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('');$(id).value=def;};
  set('fPlatform',['全部','APP','H5','小程序'],F_DEFAULT.platform);
  set('fApp',['全部',...APPS],F_DEFAULT.app);
  const ownerOpts=['全部',...ORG.children.map(x=>x.name),...ORG.children.flatMap(x=>x.children.map(y=>'  └ '+y.name))];
  $('fOwner').innerHTML=ownerOpts.map(v=>`<option value="${esc(v.trim())}">${esc(v)}</option>`).join('');
  $('fOwner').value='全部';
  set('fMedia',['全部','TikTok','Meta','Google'],F_DEFAULT.media);
  set('fFunnel',['全部',...FUNNELS],F_DEFAULT.funnel);
  set('fBiz',['全部',...BIZS],F_DEFAULT.biz);
  set('fLang',['全部',...LANGS],F_DEFAULT.lang);
  set('fTarget',['全部',...TARGETS],F_DEFAULT.target);
  $('scriptList').innerHTML=[...new Set(SERIES.map(s=>s.scriptId))].sort().map(x=>`<option value="${x}">`).join('');
}
function readStaged(){
  staged={start:$('fStart').value||F_DEFAULT.start,end:$('fEnd').value||F_DEFAULT.end,
    platform:$('fPlatform').value,app:$('fApp').value,owner:$('fOwner').value,media:$('fMedia').value,
    funnel:$('fFunnel').value,biz:$('fBiz').value,lang:$('fLang').value,target:$('fTarget').value,
    script:$('fScript').value.trim().toUpperCase()};
}
function applyFilters(){applied={...staged};render();}
function resetFilters(){staged={...F_DEFAULT};initFilters();applied={...F_DEFAULT};render();}

function matchFilter(s,f){
  if(f.platform!=='全部'&&s.platform!==f.platform)return false;
  if(f.app!=='全部'&&s.appName!==f.app)return false;
  if(f.media!=='全部'&&s.media!==f.media)return false;
  if(f.funnel!=='全部'&&s.funnel!==f.funnel)return false;
  if(f.biz!=='全部'&&s.bizType!==f.biz)return false;
  if(f.lang!=='全部'&&s.lang!==f.lang)return false;
  if(f.target!=='全部'&&s.targeting!==f.target)return false;
  if(f.script&&s.scriptId.toUpperCase()!==f.script)return false;
  if(f.owner!=='全部'){
    const g=s.group;
    if(f.owner===g.name||f.owner===g.parent.name||f.owner===g.parent.parent.name)return true;
    return s.owner.name===f.owner;
  }
  return true;
}
const TIERS=['50以下','50-100','100-200','200-500','500-1000','1000-2000','2000+'];
function tierOf(v){if(v<50)return 0;if(v<100)return 1;if(v<200)return 2;if(v<500)return 3;if(v<1000)return 4;if(v<2000)return 5;return 6;}

function compute(groupIds, f, startDate, endDate, personId=null){
  const gs=new Set(groupIds);
  const recs=DAILY.filter(d=>d.date>=startDate&&d.date<=endDate&&gs.has(d.series.group.id)&&matchFilter(d.series,f)&&(!personId||d.series.owner.id===personId));
  const gDaily=GROUP_DAILY.filter(d=>d.date>=startDate&&d.date<=endDate&&gs.has(d.group.id));
  const smap=new Map();
  recs.forEach(d=>{
    let x=smap.get(d.series.id);
    if(!x){x={series:d.series,spend:0,revenue:0,newUsers:0,activeGroups:0,wasteGroups:0};smap.set(d.series.id,x);}
    x.spend+=d.spend; x.revenue+=d.revenue; x.newUsers+=d.newUsers;
    x.activeGroups+=d.activeGroups; x.wasteGroups+=d.wasteGroups;
  });
  const ss=[...smap.values()];
  const totalSpend=ss.reduce((a,b)=>a+b.spend,0);
  const totalRevenue=ss.reduce((a,b)=>a+b.revenue,0);
  const totalUsers=ss.reduce((a,b)=>a+b.newUsers,0);
  const invested=ss.filter(x=>x.spend>0);
  const wasteList=invested.filter(x=>x.revenue<=0.0001);
  const wasteSpend=wasteList.reduce((a,b)=>a+b.spend,0);
  const passList=invested.filter(x=>x.spend>0&&x.revenue/x.spend>0.90);
  const passSpend=passList.reduce((a,b)=>a+b.spend,0);
  const weightedRate=totalSpend>0?totalRevenue/totalSpend:null;
  const activeGroups=ss.reduce((a,b)=>a+b.activeGroups,0);
  const wasteGroups=ss.reduce((a,b)=>a+b.wasteGroups,0);
  const newSeries=SERIES.filter(s=>gs.has(s.group.id)&&s.createdAt>=startDate&&s.createdAt<=endDate&&matchFilter(s,f)&&(!personId||s.owner.id===personId)).length;
  const projects=gDaily.reduce((a,b)=>a+b.projects,0);
  const ads=gDaily.reduce((a,b)=>a+b.ads,0);
  const videos=gDaily.reduce((a,b)=>a+b.videos,0);
  const validVideos=gDaily.reduce((a,b)=>a+b.validVideos,0);
  const hitVideos=gDaily.reduce((a,b)=>a+b.hitVideos,0);
  const activeAccounts=Math.max(0,...gDaily.map(x=>x.activeAccounts));
  const newAccounts=gDaily.reduce((a,b)=>a+b.newAccounts,0);
  const hc = personId?1:GROUPS.filter(g=>gs.has(g.id)).reduce((a,g)=>a+(g.hc||g.defaultHc),0);
  const days=Math.max(1,dayDiff(startDate,endDate)+1);
  const profit=totalRevenue-totalSpend*1.02;
  return {ss,recs,totalSpend,totalRevenue,totalUsers,profit,investedCount:invested.length,
    wasteSpend,wasteSeriesCount:wasteList.length,passCount:passList.length,passSpend,weightedRate,
    activeGroups,wasteGroups,newSeries,projects,ads,videos,validVideos,hitVideos,activeAccounts,newAccounts,
    hc,days,
    perSpend:hc?totalSpend/hc:null,perRevenue:hc?totalRevenue/hc:null,perNewSeries:hc?newSeries/hc:null,
    perInvested:hc?invested.length/hc:null,perProjects:hc?projects/hc:null,
    wasteSeriesRatio:invested.length?wasteList.length/invested.length:null,
    wasteGroupRatio:activeGroups?wasteGroups/activeGroups:null,
    arpu:totalUsers?totalRevenue/totalUsers:null,
    passArpu:(passList.reduce((a,b)=>a+b.newUsers,0))?passList.reduce((a,b)=>a+b.revenue,0)/passList.reduce((a,b)=>a+b.newUsers,0):null,
    investArpu:totalUsers?totalRevenue/totalUsers:null
  };
}
function prevRange(f){const len=dayDiff(f.start,f.end)+1;return {start:addDays(f.start,-len),end:addDays(f.start,-1)};}

/* ==================== 2. 视角选择与横幅 ==================== */
function renderBanner(){
  const lv=currentLevel;
  const conf=[
    {d:'横看三大部人效与基建投入产出，定位资源错配与标杆部门。',f:['跨大部人效差','基建产出结构','扩编 / 控量决策']},
    {d:'穿透下属部门：谁在高效堆基建、谁在空耗堆量，决定预算与人力再分配。',f:['部门人效排行','四象限定位','达标率 / 空耗预警']},
    {d:'穿透下属小组：对比组均人效、组均基建负荷与个人产能，抓出掉队小组。',f:['小组人效分化','组均基建负荷','空耗异常排查']},
    {d:'穿透到每个组员与每条广告系列：管个人产能、系列分层与单系列健康度。',f:['个人产能','系列 7 档结构','单系列达标 / 空耗']}
  ][lv];
  $('banner').innerHTML=`<div>
    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px">
      <span class="levelbadge" id="lvBadge"></span>
      <select class="orgsel" id="orgSelect" aria-label="组织视角切换"></select>
      <button class="btn sm" id="btnUp" style="display:none">↑ 返回上级</button>
      <span class="tiny" id="crumbText"></span>
    </div>
    <div class="desc">${esc(conf.d)}</div>
  </div><div class="focus">${conf.f.map(x=>'<span>'+x+'</span>').join('')}</div>`;
  let html='<option value="ALL">全组织（总览）</option>';
  ORG.children.forEach(l1=>{
    html+=`<option value="${l1.id}">${esc(l1.name)}</option>`;
    l1.children.forEach(l2=>{
      html+=`<option value="${l2.id}">　└ ${esc(l2.name)}</option>`;
      l2.children.forEach(g=>html+=`<option value="${g.id}">　　　· ${esc(g.name)}</option>`);
    });
  });
  $('orgSelect').innerHTML=html;
  $('orgSelect').value=currentNode.id;
  $('orgSelect').onchange=e=>{
    const id=e.target.value;
    if(id==='ALL'){currentNode=ORG;currentLevel=0;}
    else{const n=nodeById(id);currentNode=n;currentLevel=n.level;}
    render();
  };
  $('lvBadge').textContent=['全组织','L1 大部','L2 部门','L3 小组'][currentLevel]+' Leader';
  $('btnUp').style.display=currentLevel>0?'inline-block':'none';
  $('btnUp').onclick=()=>{if(currentNode.parent){currentNode=currentNode.parent;currentLevel=currentNode.level;render();}};
  const path=[];let p=currentNode;while(p&&p.level>0){path.unshift(p.name);p=p.parent;}
  $('crumbText').textContent=path.length?'路径：'+path.join(' › '):'';
}

/* ==================== 3. KPI 卡片 ==================== */
function renderKPIs(cur,prev,base){
  const ds=currentLevel<=1?'人均':(currentLevel===2?'组均/人均':'人均/个人');
  const comp=(a,b,invert=false)=>prev&&prev[a]?(fmtDelta((cur[a]-prev[a])/prev[a],invert)+'<span class="tiny">环比</span>'):'<span class="neutral">—</span>';
  const ratio=(v,b)=>v!==null&&b?`<span class="pill">${(v/b).toFixed(2)}× 基线</span>`:'';
  const cards=[
    {k:'区间总消耗',v:fmtUSD(cur.totalSpend),accent:'var(--blue)',m:comp('totalSpend')+`<span class="tiny">在投 ${fmtNum(cur.investedCount)} 系列</span>`},
    {k:'在岗人数 HC',v:fmtNum(cur.hc),accent:'var(--cyan)',m:`<span class="tiny">${cur.days} 天 · ${ds}口径</span><span class="tiny">新建 ${fmtNum(cur.newSeries)} 系列</span>`},
    {k:'人均消耗 / 日',v:fmtUSD(cur.totalSpend/cur.hc/cur.days),accent:'var(--blue)',m:comp('perSpend')+ratio(cur.perSpend,base.perSpend)},
    {k:'人均新建系列 / 日',v:fmtNum(cur.newSeries/cur.hc/cur.days,2),accent:'var(--purple)',m:comp('perNewSeries')+ratio(cur.perNewSeries,base.perNewSeries)},
    {k:'人均 D0 收入 / 日',v:fmtUSD(cur.totalRevenue/cur.hc/cur.days),accent:'var(--green)',m:comp('perRevenue')+ratio(cur.perRevenue,base.perRevenue)},
    {k:'基建总量（新建系列 / 项目）',v:fmtNum(cur.newSeries)+' / '+fmtNum(cur.projects),accent:'var(--amber)',m:`<span class="tiny">新建广告 ${fmtNum(cur.ads)} · 素材 ${fmtNum(cur.videos)}</span>`},
    {k:'加权达标率（&gt;90%）',v:fmtPct(cur.weightedRate),accent:cur.weightedRate>0.9?'var(--green)':'var(--red)',m:`<span class="tiny">达标系列 ${fmtNum(cur.passCount)} / ${fmtNum(cur.investedCount)}</span>`},
    {k:'空耗占比 / 利润',v:fmtPct(cur.totalSpend?cur.wasteSpend/cur.totalSpend:null),accent:'var(--red)',m:`<span class="tiny">空耗 ${fmtUSD(cur.wasteSpend,0)}</span><span class="${cur.profit>=0?'up':'down'}">利润 ${fmtUSD(cur.profit,0)}</span>`}
  ];
  $('kpis').innerHTML=cards.map(c=>`<div class="kpi" style="--accent:${c.accent}"><div class="k">${c.k}</div><div class="v">${c.v}</div><div class="m">${c.m}</div></div>`).join('');
}

/* ==================== 4. SVG 图表 ==================== */
function svgTrendEff(cur,f){
  const days=dayDiff(f.start,f.end)+1;
  const dates=Array.from({length:days},(_,i)=>addDays(f.start,i));
  const gs=new Set(descendants(currentNode).map(g=>g.id));
  const pts=dates.map(d=>{
    const agg=compute(gs,f,d,d);
    return {d,perSpend:agg.hc?agg.totalSpend/agg.hc:0,perNew:agg.hc?agg.newSeries/agg.hc:0,rate:agg.weightedRate||0};
  });
  const W=640,H=215,pl=48,pr=44,pt=18,pb=30;
  const maxSpend=Math.max(1,...pts.map(p=>p.perSpend))*1.15;
  const maxNew=Math.max(0.5,...pts.map(p=>p.perNew))*1.3;
  const x=i=>pl+(days===1?(W-pl-pr)/2:i*(W-pl-pr)/(days-1));
  const yS=v=>H-pb-(v/maxSpend)*(H-pt-pb);
  const yN=v=>H-pb-(v/maxNew)*(H-pt-pb)*0.85;
  const yR=v=>H-pb-Math.min(1,v/1.3)*(H-pt-pb);
  const line=pts.map((p,i)=>`${i?'L':'M'}${x(i).toFixed(1)},${yS(p.perSpend).toFixed(1)}`).join(' ');
  const rateLine=pts.map((p,i)=>`${i?'L':'M'}${x(i).toFixed(1)},${yR(p.rate).toFixed(1)}`).join(' ');
  const bars=pts.map((p,i)=>{const bw=Math.max(4,Math.min(16,(W-pl-pr)/days*0.45));const y=yN(p.perNew);return `<rect x="${(x(i)-bw/2).toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${(H-pb-y).toFixed(1)}" rx="2" fill="#2dd4a0" opacity=".5"/>`;}).join('');
  const grid=[0,.25,.5,.75,1].map(t=>{const y=H-pb-t*(H-pt-pb);return `<line x1="${pl}" y1="${y}" x2="${W-pr}" y2="${y}" stroke="#22314b" stroke-dasharray="3 4"/><text x="${pl-6}" y="${y+3}" text-anchor="end" fill="#7387a8" font-size="9">$${(maxSpend*t).toFixed(0)}</text>`;}).join('');
  const xl=pts.map((p,i)=>(days<=8||i%Math.ceil(days/7)===0)?`<text x="${x(i)}" y="${H-10}" text-anchor="middle" fill="#7387a8" font-size="9">${p.d.slice(5)}</text>`:'').join('');
  const rateRef=`0.90: ${(yR(0.90)).toFixed(1)}`;
  return `<svg viewBox="0 0 ${W} ${H}">${grid}${bars}<path d="${line}" fill="none" stroke="#4d9cff" stroke-width="2.4"/><path d="${rateLine}" fill="none" stroke="#ffbe55" stroke-width="1.8" stroke-dasharray="5 3"/>${pts.map((p,i)=>`<circle cx="${x(i)}" cy="${yS(p.perSpend)}" r="3" fill="#4d9cff"/>`).join('')}<line x1="${pl}" x2="${W-pr}" y1="${yR(0.9)}" y2="${yR(0.9)}" stroke="#ffbe55" opacity=".35" stroke-dasharray="2 3"/>${xl}</svg>
  <div class="tiny" style="text-align:right">左轴：人均消耗 $/人/日（蓝线） · 绿柱：人均新建系列/人/日 · 右线：达标率（橙线，虚线=90% 阈值）</div>`;
}
function svgTrendInfra(cur,f){
  const days=dayDiff(f.start,f.end)+1;
  const dates=Array.from({length:days},(_,i)=>addDays(f.start,i));
  const gs=new Set(descendants(currentNode).map(g=>g.id));
  const pts=dates.map(d=>{
    const agg=compute(gs,f,d,d);
    return {d,newSeries:agg.newSeries,invested:agg.investedCount,projects:agg.projects,videos:agg.videos};
  });
  const W=640,H=215,pl=40,pr=12,pt=18,pb=30;
  const maxV=Math.max(1,...pts.flatMap(p=>[p.newSeries,p.invested,p.projects,p.videos]))*1.12;
  const bw=(W-pl-pr)/days;
  const x=i=>pl+i*bw+bw/2;
  const y=v=>H-pb-(v/maxV)*(H-pt-pb);
  const series=[['invested','#4d9cff'],['newSeries','#a78bfa'],['projects','#22d3ee'],['videos','#ffbe55']];
  const bars=pts.map((p,i)=>series.map(([k,c],j)=>{const w=bw*0.19;const xx=x(i)-bw*0.4+j*w;const h=H-pb-y(p[k]);return `<rect x="${xx.toFixed(1)}" y="${y(p[k]).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0,h).toFixed(1)}" rx="1.5" fill="${c}" opacity=".88"/>`;}).join('')).join('');
  const grid=[0,.25,.5,.75,1].map(t=>{const yy=H-pb-t*(H-pt-pb);return `<line x1="${pl}" y1="${yy}" x2="${W-pr}" y2="${yy}" stroke="#22314b" stroke-dasharray="3 4"/><text x="${pl-6}" y="${yy+3}" text-anchor="end" fill="#7387a8" font-size="9">${(maxV*t).toFixed(0)}</text>`;}).join('');
  const xl=pts.map((p,i)=>(days<=8||i%Math.ceil(days/7)===0)?`<text x="${x(i)}" y="${H-10}" text-anchor="middle" fill="#7387a8" font-size="9">${p.d.slice(5)}</text>`:'').join('');
  return `<svg viewBox="0 0 ${W} ${H}">${grid}${bars}${xl}</svg><div class="tiny" style="text-align:right">按日：在投系列 / 新建系列 / 新建项目 / 素材产出（当前筛选与组织）</div>`;
}
function svgQuad(units,base){
  const W=640,H=300,pl=54,pr=22,pt=22,pb=42;
  const data=units.map(u=>{
    const c=compute(u.groupIds,applied,applied.start,applied.end,u.person?u.person.id:null);
    return {u,c,x:c.hc?c.newSeries/c.hc/c.days:0,y:c.hc?c.totalSpend/c.hc/c.days:0,rate:c.weightedRate||0};
  });
  const maxX=Math.max(0.5,...data.map(d=>d.x))*1.2, maxY=Math.max(1,...data.map(d=>d.y))*1.15;
  const maxS=Math.max(1,...data.map(d=>d.c.totalSpend));
  const x=v=>pl+(v/maxX)*(W-pl-pr), y=v=>H-pb-(v/maxY)*(H-pt-pb);
  const avgX=data.length?data.reduce((a,d)=>a+d.x,0)/data.length:maxX*0.5;
  const avgY=data.length?data.reduce((a,d)=>a+d.y,0)/data.length:maxY*0.5;
  const grid=[0,.25,.5,.75,1].map(t=>{const yy=H-pb-t*(H-pt-pb);return `<line x1="${pl}" y1="${yy}" x2="${W-pr}" y2="${yy}" stroke="#22314b" stroke-dasharray="3 4"/><text x="${pl-6}" y="${yy+3}" text-anchor="end" fill="#7387a8" font-size="9">$${(maxY*t).toFixed(0)}</text>`;}).join('');
  const q=[
    `<rect x="${x(avgX)}" y="${pt}" width="${W-pr-x(avgX)}" height="${y(avgY)-pt}" fill="#2dd4a0" opacity=".06"/>`,
    `<text x="${W-pr-8}" y="${pt+14}" text-anchor="end" fill="#2dd4a0" font-size="10">高人效 · 高基建｜标杆</text>`,
    `<rect x="${pl}" y="${pt}" width="${x(avgX)-pl}" height="${y(avgY)-pt}" fill="#4d9cff" opacity=".06"/>`,
    `<text x="${pl+8}" y="${pt+14}" fill="#7fb6ff" font-size="10">高人效 · 低基建｜可提产能</text>`,
    `<rect x="${x(avgX)}" y="${y(avgY)}" width="${W-pr-x(avgX)}" height="${H-pb-y(avgY)}" fill="#ffbe55" opacity=".06"/>`,
    `<text x="${W-pr-8}" y="${H-pb-8}" text-anchor="end" fill="#ffbe55" font-size="10">低人效 · 高基建｜控量提效</text>`,
    `<rect x="${pl}" y="${y(avgY)}" width="${x(avgX)-pl}" height="${H-pb-y(avgY)}" fill="#ff6b81" opacity=".06"/>`,
    `<text x="${pl+8}" y="${H-pb-8}" fill="#ff8799" font-size="10">低人效 · 低基建｜重点复盘</text>`
  ].join('');
  const bubbles=data.map((d,i)=>{
    const r=Math.max(6,Math.min(20,6+Math.sqrt(d.c.totalSpend/maxS)*14));
    const col=d.rate>0.95?'#2dd4a0':(d.rate>0.90?'#4d9cff':'#ff6b81');
    const short=d.u.name.replace(/^投放素材一部|^海外社媒部|^投放素材二部/,'');
    return `<g class="qb" data-id="${d.u.id}" style="cursor:pointer"><circle cx="${x(d.x).toFixed(1)}" cy="${y(d.y).toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" fill-opacity=".55" stroke="${col}" stroke-width="1.5"/><text x="${x(d.x).toFixed(1)}" y="${(y(d.y)-r-3).toFixed(1)}" text-anchor="middle" fill="#dbe7ff" font-size="9">${esc(short.length>9?short.slice(0,9):short)}</text><title>${esc(d.u.name)}｜人均消耗/日 $${d.y.toFixed(1)}｜人均新建系列/日 ${d.x.toFixed(2)}｜达标率 ${fmtPct(d.rate)}｜总消耗 ${fmtUSD(d.c.totalSpend)}</title></g>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}">${grid}${q}<line x1="${x(avgX)}" y1="${pt}" x2="${x(avgX)}" y2="${H-pb}" stroke="#9fb6da" stroke-dasharray="4 4" opacity=".7"/><line x1="${pl}" y1="${y(avgY)}" x2="${W-pr}" y2="${y(avgY)}" stroke="#9fb6da" stroke-dasharray="4 4" opacity=".7"/>${bubbles}<text x="${(W+pr)/2}" y="${H-8}" text-anchor="middle" fill="#7387a8" font-size="9">人均新建系列 / 人 / 日 →</text><text x="12" y="${(H-pt-pb)/2}" transform="rotate(-90 12 ${(H-pt-pb)/2})" text-anchor="middle" fill="#7387a8" font-size="9">人均消耗 $ / 人 / 日 →</text></svg>`;
}
function svgRank(units,base){
  const data=units.map(u=>{
    const c=compute(u.groupIds,applied,applied.start,applied.end,u.person?u.person.id:null);
    const idx=(0.5*(c.perSpend||0)/(base.perSpend||1)+0.3*(c.perNewSeries||0)/(base.perNewSeries||1)+0.2*(c.weightedRate||0)/(base.weightedRate||1))*100;
    return {u,c,idx};
  }).sort((a,b)=>b.idx-a.idx).slice(0,12);
  const W=640,rowH=22,H=Math.max(120,data.length*rowH+34),pl=118,pr=58;
  const maxIdx=Math.max(120,...data.map(d=>d.idx))*1.05;
  const x=v=>pl+(v/maxIdx)*(W-pl-pr);
  const rows=data.map((d,i)=>{
    const y=22+i*rowH;
    const col=d.idx>=100?'#2dd4a0':(d.idx>=85?'#4d9cff':'#ff6b81');
    const nm=d.u.name.length>9?d.u.name.slice(0,9):d.u.name;
    return `<text x="${pl-8}" y="${y+13}" text-anchor="end" fill="#c7d5ee" font-size="10">${esc(nm)}</text>
      <rect x="${pl}" y="${y+3}" width="${(x(d.idx)-pl).toFixed(1)}" height="13" rx="3" fill="${col}" opacity=".82"/>
      <text x="${(x(d.idx)+6).toFixed(1)}" y="${y+13}" fill="#dbe7ff" font-size="10">${d.idx.toFixed(0)}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}">${rows}<line x1="${x(100)}" y1="16" x2="${x(100)}" y2="${H-12}" stroke="#ffbe55" stroke-dasharray="4 3" opacity=".8"/><text x="${x(100)+4}" y="11" fill="#ffbe55" font-size="9">基线 100</text></svg>
  <div class="tiny" style="text-align:right">人效指数 = 0.5×人均消耗比 + 0.3×人均新建系列比 + 0.2×达标率比（×100）</div>`;
}
