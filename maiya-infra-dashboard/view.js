/* ==================== 4.5 大盘结构可视化 ==================== */

let structClickMap={};
const fmtCompact=v=>v===null||v===undefined||!isFinite(v)?'—':(Math.abs(v)>=1e6?'$'+(v/1e6).toFixed(2)+'M':Math.abs(v)>=1000?'$'+(v/1000).toFixed(1)+'k':'$'+v.toFixed(0));
const rateColor=r=>r===null?'#687b9d':(r>=1?'#2dd4a0':(r>=0.9?'#4d9cff':'#ff6b81'));
function squarify(vals,x,y,w,h){
  const out=[];if(!vals.length||w<=0||h<=0)return out;
  const total=vals.reduce((a,b)=>a+b,0);if(total<=0)return out;
  const scale=(w*h)/total,v=vals.map(t=>Math.max(t*scale,0.5));
  let rx=x,ry=y,rw=w,rh=h,i=0;
  const worst=row=>{const s=row.reduce((a,b)=>a+b,0),mx=Math.max(...row),mn=Math.min(...row),sh=Math.min(rw,rh);return Math.max(sh*sh*mx/(s*s),s*s/(sh*sh*mn));};
  while(i<v.length){
    const sh=Math.min(rw,rh);let row=[v[i]],j=i+1;
    while(j<v.length&&worst([...row,v[j]])<=worst(row)){row.push(v[j]);j++;}
    const sum=row.reduce((a,b)=>a+b,0),th=sum/sh;
    if(rw>=rh){let cy=ry;row.forEach(z=>{const ch=z/th;out.push({x:rx,y:cy,w:th,h:ch});cy+=ch;});rx+=th;rw-=th;}
    else{let cx=rx;row.forEach(z=>{const cw=z/th;out.push({x:cx,y:ry,w:cw,h:th});cx+=cw;});ry+=th;rh-=th;}
    i=j;
  }
  return out;
}
function structMetrics(u){return {u,c:compute(u.groupIds,applied,applied.start,applied.end,u.person?u.person.id:null)};}
function structTree(cur){
  structClickMap={};
  const W=760,H=370,units=childUnits(currentNode);
  const nested=currentLevel<3;
  const top=units.map(structMetrics).filter(d=>d.c.totalSpend>0).sort((a,b)=>b.c.totalSpend-a.c.totalSpend);
  $('treeNote').textContent=`${currentNode.name} · ${top.length} 个${['','大部','部门','小组','组员'][currentLevel]}单元 · 合计 ${fmtCompact(cur.totalSpend)}`;
  if(!top.length){$('structTree').innerHTML='<div class="empty">当前筛选下无正消耗单元</div>';return '';}
  let svg='';
  if(nested){
    const blocks=top.map(d=>({...d,subs:childUnits(d.u).map(structMetrics).filter(x=>x.c.totalSpend>0).sort((a,b)=>b.c.totalSpend-a.c.totalSpend)}));
    const rects=squarify(blocks.map(b=>b.c.totalSpend),2,2,W-4,H-4);
    blocks.forEach((b,i)=>{
      const r=rects[i];
      b.subs.forEach(x=>structClickMap[x.u.id]=x.u);
      structClickMap[b.u.id]=b.u;
      let s=`<rect x="${r.x.toFixed(1)}" y="${r.y.toFixed(1)}" width="${Math.max(1,r.w-2).toFixed(1)}" height="${Math.max(1,r.h-2).toFixed(1)}" rx="7" fill="#0f182b" stroke="#2b3d5c" stroke-width="1" class="stRect" data-id="${b.u.id}" style="cursor:pointer"/>`;
      if(r.h>40){
        s+=`<rect x="${(r.x+1).toFixed(1)}" y="${(r.y+1).toFixed(1)}" width="${Math.max(1,r.w-3).toFixed(1)}" height="20" rx="5" fill="#162645"/>`;
        s+=`<text x="${(r.x+8).toFixed(1)}" y="${(r.y+14).toFixed(1)}" fill="#e8eefb" font-size="11.5" font-weight="600">${esc(b.u.name.length>Math.max(4,Math.floor((r.w-98)/12))?b.u.name.slice(0,Math.max(4,Math.floor((r.w-98)/12)))+'…':b.u.name)}</text>`;
        if(r.w>128)s+=`<text x="${(r.x+r.w-8).toFixed(1)}" y="${(r.y+14).toFixed(1)}" text-anchor="end" fill="#9dc4ff" font-size="10">${fmtCompact(b.c.totalSpend)} · ${fmtPct(cur.totalSpend?b.c.totalSpend/cur.totalSpend:0,1)}</text>`;
      }
      const inner=squarify(b.subs.map(x=>x.c.totalSpend),r.x+4,r.y+(r.h>40?25:4),Math.max(2,r.w-8),Math.max(2,r.h-(r.h>40?29:8)));
      b.subs.forEach((x,j)=>{
        const ir=inner[j],col=rateColor(x.c.weightedRate),share=cur.totalSpend?x.c.totalSpend/cur.totalSpend:0;
        const nm=x.u.name, lim=Math.max(3,Math.floor(ir.w/11));
        s+=`<g class="stRect" data-id="${x.u.id}" style="cursor:pointer"><rect x="${ir.x.toFixed(1)}" y="${ir.y.toFixed(1)}" width="${Math.max(1,ir.w-2).toFixed(1)}" height="${Math.max(1,ir.h-2).toFixed(1)}" rx="4" fill="${col}" fill-opacity=".26" stroke="${col}" stroke-width=".9"/><title>${esc(nm)}｜消耗 ${fmtUSD(x.c.totalSpend)}（占大盘 ${fmtPct(share)}）｜HC ${x.c.hc}｜达标率 ${fmtPct(x.c.weightedRate)}｜人均消耗/日 ${fmtUSD(x.c.hc?x.c.totalSpend/x.c.hc/x.c.days:null)}</title>`;
        if(ir.w>50&&ir.h>26)s+=`<text x="${(ir.x+6).toFixed(1)}" y="${(ir.y+13).toFixed(1)}" fill="#e8eefb" font-size="10" font-weight="600">${esc(nm.length>lim?nm.slice(0,lim)+'…':nm)}</text>`;
        if(ir.w>70&&ir.h>42)s+=`<text x="${(ir.x+6).toFixed(1)}" y="${(ir.y+28).toFixed(1)}" fill="#b9d2ff" font-size="9.5">${fmtCompact(x.c.totalSpend)} · ${fmtPct(x.c.weightedRate,0)}</text>`;
        if(ir.w>106&&ir.h>58)s+=`<text x="${(ir.x+6).toFixed(1)}" y="${(ir.y+43).toFixed(1)}" fill="#7387a8" font-size="9">HC ${x.c.hc} · ${fmtUSD(x.c.hc?x.c.totalSpend/x.c.hc/x.c.days:null,0)}/人/日</text>`;
        s+='</g>';
      });
      svg+=s;
    });
  }else{
    top.forEach(d=>structClickMap[d.u.id]=d.u);
    const rects=squarify(top.map(d=>d.c.totalSpend),2,2,W-4,H-4);
    svg=top.map((d,i)=>{
      const r=rects[i],col=rateColor(d.c.weightedRate),share=cur.totalSpend?d.c.totalSpend/cur.totalSpend:0;
      return `<g class="stRect" data-id="${d.u.id}" style="cursor:pointer"><rect x="${r.x.toFixed(1)}" y="${r.y.toFixed(1)}" width="${Math.max(1,r.w-2).toFixed(1)}" height="${Math.max(1,r.h-2).toFixed(1)}" rx="5" fill="${col}" fill-opacity=".26" stroke="${col}" stroke-width="1"/><title>${esc(d.u.name)}｜消耗 ${fmtUSD(d.c.totalSpend)}（${fmtPct(share)}）｜达标率 ${fmtPct(d.c.weightedRate)}｜个人消耗/日 ${fmtUSD(d.c.totalSpend/d.c.days)}</title>`+
        (r.w>52&&r.h>26?`<text x="${(r.x+7).toFixed(1)}" y="${(r.y+14).toFixed(1)}" fill="#e8eefb" font-size="10.5" font-weight="600">${esc(d.u.name.length>Math.floor(r.w/11)?d.u.name.slice(0,Math.floor(r.w/11))+'…':d.u.name)}</text>`:'')+
        (r.w>70&&r.h>42?`<text x="${(r.x+7).toFixed(1)}" y="${(r.y+30).toFixed(1)}" fill="#b9d2ff" font-size="10">${fmtCompact(d.c.totalSpend)} · ${fmtPct(d.c.weightedRate,0)}</text>`:'')+'</g>';
    }).join('');
  }
  $('structTree').innerHTML=`<svg viewBox="0 0 ${W} ${H}">${svg}</svg>`;
  $('structTree').querySelectorAll('.stRect').forEach(el=>el.onclick=()=>{
    const u=structClickMap[el.dataset.id];if(!u)return;
    if(currentLevel<3){currentNode=u;currentLevel=u.level;render();}
    else openDrawer('ALL',u.name+' · 个人负责系列明细');
  });
  return top;
}
function structMix(cur){
  const {total,rows}=tierRows(cur),W=520;
  const colors=['#2b6fd6','#3b82f6','#22a8e8','#22d3ee','#7c8cf8','#a78bfa','#ffbe55'];
  let html='<div class="tiny" style="margin-bottom:5px">7 档消耗占比（左闭右开，合计 $'+fmtNum(total.spend,2)+'）</div>';
  let bx=0;const barW=W-4;
  const segs=rows.map((r,i)=>{const p=total.spend?r.spend/total.spend:0,w=p*barW;const s=`<rect x="${bx.toFixed(1)}" y="0" width="${Math.max(0,w-1.5).toFixed(1)}" height="26" rx="3" fill="${colors[i]}"/>`+(w>38?`<text x="${(bx+w/2).toFixed(1)}" y="17" text-anchor="middle" fill="#081224" font-size="9.5" font-weight="700">${(p*100).toFixed(1)}%</text>`:'');bx+=w;return s;}).join('');
  html+=`<svg viewBox="0 0 ${W} 26">${segs}</svg>`;
  const colW=barW/7;
  html+=`<svg viewBox="0 0 ${W} 62">`+rows.map((r,i)=>{const x=i*colW+colW/2;return `<text x="${x.toFixed(1)}" y="14" text-anchor="middle" fill="#b9d2ff" font-size="9.5">${r.name}</text><text x="${x.toFixed(1)}" y="30" text-anchor="middle" fill="#e8eefb" font-size="10" font-weight="600">${fmtCompact(r.spend)}</text><text x="${x.toFixed(1)}" y="46" text-anchor="middle" fill="#7387a8" font-size="9">投${r.invCount}/新${r.created}</text><text x="${x.toFixed(1)}" y="59" text-anchor="middle" fill="${r.rate!==null&&r.rate>0.9?'#2dd4a0':'#ff6b81'}" font-size="9">${fmtPct(r.rate,0)}</text>`;}).join('')+'</svg>';
  const pass=cur.passSpend,waste=cur.wasteSpend,other=Math.max(0,total.spend-pass-waste);
  html+='<div class="tiny" style="margin:8px 0 5px">消耗产出分流（达标 / 有收入未达标 / 空耗）</div>';
  let px=0;const parts=[['达标(>90%)',pass,'#2dd4a0'],['有收入未达标',other,'#4d9cff'],['空耗(零收入)',waste,'#ff6b81']];
  const pSegs=parts.map(([nm,v,c])=>{const p=total.spend?v/total.spend:0,w=p*barW;const s=`<rect x="${px.toFixed(1)}" y="0" width="${Math.max(0,w-1.5).toFixed(1)}" height="24" rx="3" fill="${c}"/>`+(w>46?`<text x="${(px+w/2).toFixed(1)}" y="16" text-anchor="middle" fill="#081224" font-size="9.5" font-weight="700">${(p*100).toFixed(1)}%</text>`:'');px+=w;return s;}).join('');
  html+=`<svg viewBox="0 0 ${W} 24">${pSegs}</svg>`;
  html+=`<div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:7px;font-size:10.5px;color:#a9bee0">`+parts.map(([nm,v,c])=>`<span><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${c};margin-right:4px"></i>${nm} ${fmtCompact(v)}</span>`).join('')+'</div>';
  const cards=[['新建系列',cur.newSeries,'个'],['新建项目',cur.projects,'个'],['新建广告',cur.ads,'条'],['素材产出',cur.videos,'条']];
  html+='<div class="tiny" style="margin:10px 0 6px">本期基建总量 · 人均/日</div>';
  html+=`<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">`+cards.map(([nm,v,u])=>`<div style="background:#101b30;border:1px solid var(--line);border-radius:8px;padding:6px 8px"><div class="tiny">${nm}</div><div style="font-size:15px;font-weight:700;color:#dbe7ff">${fmtNum(v)}<span class="tiny"> ${u}</span></div><div class="tiny">${fmtNum(cur.hc?v/cur.hc/cur.days:null,2)} /人/日</div></div>`).join('')+'</div>';
  $('structMix').innerHTML=html;
}
function structAlign(units,base){
  const bSpend=(base.perSpend||0)/base.days,bNew=(base.perNewSeries||0)/base.days;
  const rows=units.map(u=>{
    const c=compute(u.groupIds,applied,applied.start,applied.end,u.person?u.person.id:null);
    const ps=c.hc?c.totalSpend/c.hc/c.days:0,pn=c.hc?c.newSeries/c.hc/c.days:0;
    const rs=bSpend?ps/bSpend:0,rn=bNew?pn/bNew:0;
    const idx=(0.5*rs+0.3*rn+0.2*(c.weightedRate||0)/(base.weightedRate||1))*100;
    const st=(rs>=1&&rn>=1)?['标杆','#2dd4a0']:(rs>=1?['可提产能','#4d9cff']:(rn>=1?['控量提效','#ffbe55']:['重点复盘','#ff6b81']));
    return {u,ps,pn,rs,rn,idx,st};
  }).sort((a,b)=>b.idx-a.idx);
  const W=760,rowH=28,top=32,H=top+rows.length*rowH+10;
  const xName=38,xS=196,wS=224,xN=466,wN=178,xTag=678;
  const maxS=Math.max(bSpend*1.8,...rows.map(r=>r.ps))*1.02,maxN=Math.max(bNew*1.8,...rows.map(r=>r.pn))*1.02;
  let s=`<text x="${xName}" y="16" fill="#93a4c4" font-size="10.5">下属单元</text>
    <text x="${xS}" y="16" fill="#93a4c4" font-size="10.5">人均消耗 / 人 / 日（基线 ${fmtUSD(bSpend,0)}）</text>
    <text x="${xN}" y="16" fill="#93a4c4" font-size="10.5">人均新建系列 / 人 / 日（基线 ${bNew.toFixed(3)}）</text>
    <text x="${xTag}" y="16" fill="#93a4c4" font-size="10.5">人效 × 基建定位</text>`;
  rows.forEach((r,i)=>{
    const y=top+i*rowH;
    s+=`<line x1="${xName}" y1="${y+rowH-1}" x2="${W-10}" y2="${y+rowH-1}" stroke="#1d2a42" stroke-width="1"/>`;
    const nm=r.u.name.length>11?r.u.name.slice(0,11)+'…':r.u.name;
    s+=`<text x="${xName}" y="${y+18}" fill="#dbe7ff" font-size="10.5" font-weight="600">${esc(nm)}</text>`;
    const bwS=Math.min(wS-56,r.ps/maxS*(wS-56)),bwN=Math.min(wN-58,r.pn/maxN*(wN-58));
    s+=`<rect x="${xS}" y="${y+7}" width="${bwS.toFixed(1)}" height="13" rx="3" fill="#4d9cff" opacity=".82"/><text x="${(xS+bwS+6).toFixed(1)}" y="${y+17}" fill="#dbe7ff" font-size="9.5">${fmtUSD(r.ps,0)} · ${r.rs.toFixed(2)}×</text>`;
    s+=`<rect x="${xN}" y="${y+7}" width="${bwN.toFixed(1)}" height="13" rx="3" fill="#a78bfa" opacity=".85"/><text x="${(xN+bwN+6).toFixed(1)}" y="${y+17}" fill="#dbe7ff" font-size="9.5">${r.pn.toFixed(3)} · ${r.rn.toFixed(2)}×</text>`;
    s+=`<text x="${xTag}" y="${y+17}" fill="${r.st[1]}" font-size="10.5" font-weight="600">${r.st[0]}</text>`;
  });
  const baseXS=xS+bSpend/maxS*(wS-56),baseXN=xN+bNew/maxN*(wN-58);
  s+=`<line x1="${baseXS.toFixed(1)}" y1="${top-4}" x2="${baseXS.toFixed(1)}" y2="${H-4}" stroke="#ffbe55" stroke-dasharray="3 3" opacity=".8"/>`;
  s+=`<line x1="${baseXN.toFixed(1)}" y1="${top-4}" x2="${baseXN.toFixed(1)}" y2="${H-4}" stroke="#ffbe55" stroke-dasharray="3 3" opacity=".8"/>`;
  $('structAlign').innerHTML=`<svg viewBox="0 0 ${W} ${H}">${s}</svg>`;
}

/* ==================== 5. 组织层级明细表 + 诊断 ==================== */
function renderSubTable(cur,base,units){
  const isPerson=currentLevel===3;
  const colHead=isPerson
    ?['组员 / 角色','负责在投系列','新建系列','消耗($)','人均消耗/日($)','达标率','空耗占比','D0收入($)','人效指数']
    :['下属单元','在岗HC','总消耗($)','人均消耗/日($)','人均新建系列/日','新建系列','在投系列','新建项目','素材产出','达标率','空耗占比','人效指数'];
  const rows=units.map(u=>{
    const c=compute(u.groupIds,applied,applied.start,applied.end,u.person?u.person.id:null);
    const idx=(0.5*(c.perSpend||0)/(base.perSpend||1)+0.3*(c.perNewSeries||0)/(base.perNewSeries||1)+0.2*(c.weightedRate||0)/(base.weightedRate||1))*100;
    return {u,c,idx,
      name:isPerson?`${u.name} <span class="tiny">${u.role||''}</span>`:u.name,
      perSpendDay:c.hc?c.totalSpend/c.hc/c.days:0,
      perNewDay:c.hc?c.newSeries/c.hc/c.days:0,
      wasteRatio:c.totalSpend?c.wasteSpend/c.totalSpend:null
    };
  }).sort((a,b)=>b.c.totalSpend-a.c.totalSpend);
  $('subTitle').textContent=isPerson?'· 组员人效与基建明细':(currentLevel===2?'· 小组对比':(currentLevel===1?'· 部门对比':'· 大部对比'));
  const html=`<thead><tr>${colHead.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>`+
    rows.map(r=>`<tr data-id="${r.u.id}">
      <td>${r.name}</td>
      ${isPerson?`<td>${fmtNum(r.c.investedCount)}</td><td>${fmtNum(r.c.newSeries)}</td><td>${fmtUSD(r.c.totalSpend)}</td><td>${fmtUSD(r.perSpendDay)}</td><td class="${r.c.weightedRate>0.9?'up':'down'}">${fmtPct(r.c.weightedRate)}</td><td>${fmtPct(r.wasteRatio)}</td><td>${fmtUSD(r.c.totalRevenue)}</td>`
      :`<td>${fmtNum(r.c.hc)}</td><td>${fmtUSD(r.c.totalSpend)}</td><td>${fmtUSD(r.perSpendDay)}</td><td>${fmtNum(r.perNewDay,2)}</td><td>${fmtNum(r.c.newSeries)}</td><td>${fmtNum(r.c.investedCount)}</td><td>${fmtNum(r.c.projects)}</td><td>${fmtNum(r.c.videos)}</td><td class="${r.c.weightedRate>0.9?'up':'down'}">${fmtPct(r.c.weightedRate)}</td><td>${fmtPct(r.wasteRatio)}</td>`}
      <td><span class="pill" style="color:${r.idx>=100?'#2dd4a0':(r.idx>=85?'#9dc4ff':'#ff8799')}">${r.idx.toFixed(0)}</span></td>
    </tr>`).join('')+'</tbody>';
  $('subTable').innerHTML=html;
  $('subTable').querySelectorAll('tbody tr').forEach(tr=>tr.onclick=()=>{
    const u=units.find(x=>x.id===tr.dataset.id);
    if(!u)return;
    if(currentLevel<3){currentNode=nodeById(u.id);currentLevel++;render();}
    else openDrawer('ALL',u.name+' · 个人负责系列明细');
  });
  // Leader 诊断
  const sorted=[...rows].sort((a,b)=>b.idx-a.idx);
  const top=sorted[0],bot=sorted[sorted.length-1];
  const highWaste=[...rows].sort((a,b)=>(b.wasteRatio||0)-(a.wasteRatio||0))[0];
  const highInfra=[...rows].sort((a,b)=>b.c.perNewSeries-a.c.perNewSeries)[0];
  const cards=[];
  if(top)cards.push({cls:'good',t:'标杆单元',s:`${top.u.name} 人效指数 ${top.idx.toFixed(0)}，人均消耗/日 ${fmtUSD(top.perSpendDay,0)}，加权达标率 ${fmtPct(top.c.weightedRate)}，可作为小组复制样板。`});
  if(highInfra)cards.push({cls:'warn',t:'基建负荷最高',s:`${highInfra.u.name} 人均新建系列/日 ${fmtNum(highInfra.perNewDay,2)}（基线 ${fmtNum(base.perNewSeries/base.days,2)}），关注新增系列的起量与承接质量。`});
  if(highWaste&&highWaste.wasteRatio>0.08)cards.push({cls:'bad',t:'空耗预警',s:`${highWaste.u.name} 空耗占比 ${fmtPct(highWaste.wasteRatio)}、空耗 ${fmtUSD(highWaste.c.wasteSpend,0)}，建议按 7 档表下钻零收入系列。`});
  else cards.push({cls:'good',t:'空耗健康',s:`当前范围内最高空耗占比 ${fmtPct(highWaste?highWaste.wasteRatio:0)}，低于 8% 预警线，无显著空耗堆积。`});
  if(bot&&top&&bot.u.id!==top.u.id)cards.push({cls:bot.idx<85?'bad':'warn',t:'重点复盘单元',s:`${bot.u.name} 人效指数 ${bot.idx.toFixed(0)}，与标杆 ${top.u.name} 相差 ${(top.idx-bot.idx).toFixed(0)} 点；建议核对 HC、新建系列与达标率拆解。`});
  $('insights').innerHTML=cards.slice(0,3).map(c=>`<div class="ins ${c.cls}"><b>${c.t}</b>${c.s}</div>`).join('');
}

/* ==================== 6. 13 列 7 档分层表 ==================== */
function tierRows(cur){
  const buckets=Array.from({length:7},()=>[]);
  cur.ss.forEach(x=>buckets[tierOf(x.spend)].push(x));
  const agg=(list)=>{
    const spend=list.reduce((a,b)=>a+b.spend,0),rev=list.reduce((a,b)=>a+b.revenue,0),users=list.reduce((a,b)=>a+b.newUsers,0);
    const inv=list.filter(x=>x.spend>0),waste=inv.filter(x=>x.revenue<=0.0001),pass=inv.filter(x=>x.revenue/x.spend>0.9);
    const ag=list.reduce((a,b)=>a+b.activeGroups,0),wg=list.reduce((a,b)=>a+b.wasteGroups,0);
    const created=list.filter(x=>x.series.createdAt>=applied.start&&x.series.createdAt<=applied.end).length;
    return {count:list.length,spend,rev,users,invCount:inv.length,wasteCount:waste.length,wasteSpend:waste.reduce((a,b)=>a+b.spend,0),
      passCount:pass.length,passUsers:pass.reduce((a,b)=>a+b.newUsers,0),activeGroups:ag,wasteGroups:wg,created,
      rate:spend?rev/spend:null,arpu:users?rev/users:null,passArpu:pass.reduce((a,b)=>a+b.newUsers,0)?pass.reduce((a,b)=>a+b.revenue,0)/pass.reduce((a,b)=>a+b.newUsers,0):null};
  };
  const total=agg(cur.ss);
  const rows=TIERS.map((name,i)=>({name,tier:i,...agg(buckets[i])}));
  return {total,rows};
}
const TIER_HEAD=['消耗分层','消耗($)','消耗占比','空耗($)','空耗占比','新建系列数','在投系列数','达标系列数','在投系列 ARPU','达标系列 ARPU','空耗广告系列占比','空耗广告组占比','达标率'];
function renderTierTable(cur){
  const {total,rows}=tierRows(cur);
  const td=(v)=>fmtUSD(v);
  const cell=(a,den,key)=>{
    if(key==='spend')return td(a.spend);
    if(key==='spendPct'){const p=den?a.spend/den:null;return p===null?'—':`<div class="barcell"><div class="barfill b-blue" style="width:${Math.min(100,p*100)}%"></div><span>${fmtPct(p)}</span></div>`;}
    if(key==='waste')return td(a.wasteSpend);
    if(key==='wastePct'){const p=a.spend?a.wasteSpend/a.spend:null;return p===null?'—':`<div class="barcell"><div class="barfill b-amber" style="width:${Math.min(100,p*100)}%"></div><span>${fmtPct(p)}</span></div>`;}
    if(key==='created')return fmtNum(a.created);
    if(key==='inv')return fmtNum(a.invCount);
    if(key==='pass')return fmtNum(a.passCount);
    if(key==='arpu')return fmtUSD(a.arpu);
    if(key==='passArpu')return fmtUSD(a.passArpu);
    if(key==='wasteSeriesRatio')return fmtPct(a.invCount?a.wasteCount/a.invCount:null);
    if(key==='wasteGroupRatio')return fmtPct(a.activeGroups?a.wasteGroups/a.activeGroups:null);
    if(key==='rate')return `<span class="${a.rate!==null&&a.rate>0.9?'up':'down'}">${fmtPct(a.rate)}</span>`;
  };
  const keys=['spend','spendPct','waste','wastePct','created','inv','pass','arpu','passArpu','wasteSeriesRatio','wasteGroupRatio','rate'];
  const tr=(label,a,den,tier)=>`<tr class="${tier==='ALL'?'total':''}" data-tier="${tier}"><td>${label}</td>${keys.map(k=>`<td>${cell(a,den,k)}</td>`).join('')}</tr>`;
  $('tierTable').innerHTML=`<thead><tr>${TIER_HEAD.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>`+
    tr('合计（底层重算）',total,total.spend,'ALL')+
    rows.map(r=>tr(r.name,r,total.spend,r.tier)).join('')+'</tbody>';
  $('tierTable').querySelectorAll('tbody tr').forEach(r=>r.onclick=()=>openDrawer(r.dataset.tier,r.dataset.tier==='ALL'?'合计 · 全部系列明细':`「${TIERS[Number(r.dataset.tier)]}」档系列明细`));
}

/* ==================== 7. 明细抽屉 ==================== */
function drawerData(tier){
  const gs=new Set(descendants(currentNode).map(g=>g.id));
  const smap=new Map();
  DAILY.filter(d=>d.date>=applied.start&&d.date<=applied.end&&gs.has(d.series.group.id)&&matchFilter(d.series,applied))
    .forEach(d=>{let x=smap.get(d.series.id);if(!x){x={s:d.series,spend:0,revenue:0,users:0,ag:0,wg:0,created:new Set()};smap.set(d.series.id,x);}x.spend+=d.spend;x.revenue+=d.revenue;x.users+=d.newUsers;x.ag+=d.activeGroups;x.wg+=d.wasteGroups;});
  let list=[...smap.values()].map(x=>({...x,rate:x.spend?x.revenue/x.spend:null,tier:tierOf(x.spend)}));
  if(tier!=='ALL')list=list.filter(x=>x.tier===Number(tier));
  const q=($('dSearch').value||'').trim().toLowerCase();
  if(q)list=list.filter(x=>[x.s.id,x.s.name,x.s.owner.name,x.s.group.parent.name,x.s.group.name,x.s.scriptId].join(' ').toLowerCase().includes(q));
  const sort=$('dSort').value;
  list.sort((a,b)=>sort==='spend_asc'?a.spend-b.spend:sort==='rate_desc'?(b.rate||-1)-(a.rate||-1):sort==='rate_asc'?(a.rate||9)-(b.rate||9):b.spend-a.spend);
  return list;
}
function openDrawer(tier,title,onlySeries=null){
  drawTier=tier;
  $('dTitle').textContent=title||'系列明细';
  $('dSub').textContent=`组织：${currentNode.name} ｜ 日期：${applied.start} ~ ${applied.end} ｜ 媒体：${applied.media} ｜ USD`;
  $('dTier').innerHTML=`<option value="ALL">全部 7 档</option>`+TIERS.map((t,i)=>`<option value="${i}">${t}</option>`).join('');
  $('dTier').value=tier;
  $('overlay').classList.add('open'); $('drawer').classList.add('open');
  renderDrawer();
}
function renderDrawer(){
  const list=drawerData(drawTier);
  const withOrg=currentLevel<=2;
  const head=['系列ID','系列名称',...(withOrg?['大部 / 部门 / 小组']:[]),'用户','端类型','创建日','广告定向','剧本编号','消耗($)','D0收入($)','新增用户','内部D0达标率','空耗组数','在投组数'];
  $('dTable').innerHTML=`<thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>`+
    list.map(x=>`<tr><td>${x.s.id}</td><td>${esc(x.s.name)}</td>${withOrg?`<td>${esc(x.s.group.parent.parent.name)} / ${esc(x.s.group.parent.name)} / ${esc(x.s.group.name)}</td>`:''}
    <td>${esc(x.s.owner.name)}</td><td>${esc(x.s.platform)}</td><td>${x.s.createdAt}</td><td>${esc(x.s.targeting)}</td><td>${x.s.scriptId}</td>
    <td>${fmtUSD(x.spend)}</td><td>${fmtUSD(x.revenue)}</td><td>${fmtNum(x.users)}</td><td class="${x.rate!==null&&x.rate>0.9?'up':'down'}">${fmtPct(x.rate)}</td><td>${x.wg?fmtNum(x.wg):'0'}</td><td>${fmtNum(x.ag)}</td></tr>`).join('')+
    `</tbody><tfoot><tr style="font-weight:700;background:#173057"><td colspan="${head.length-9}">合计（${list.length} 条系列）</td><td>${fmtUSD(list.reduce((a,b)=>a+b.spend,0))}</td><td>${fmtUSD(list.reduce((a,b)=>a+b.revenue,0))}</td><td>${fmtNum(list.reduce((a,b)=>a+b.users,0))}</td><td>—</td><td>${fmtNum(list.reduce((a,b)=>a+b.wg,0))}</td><td>${fmtNum(list.reduce((a,b)=>a+b.ag,0))}</td></tr></tfoot>`;
  $('dCount').textContent=`共 ${list.length} 条系列｜消耗 ${fmtUSD(list.reduce((a,b)=>a+b.spend,0))}`;
}
function closeOverlays(){$('overlay').classList.remove('open');$('drawer').classList.remove('open');$('specModal').classList.remove('open');$('orgModal').classList.remove('open');}

/* ==================== 8. CSV 导出 ==================== */
function csvCell(v){const s=String(v===null||v===undefined?'':v);return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}
function exportCSV(){
  const gs=new Set(descendants(currentNode).map(g=>g.id));
  const cur=compute([...gs],applied,applied.start,applied.end);
  const base=compute(ORG.groupIds,applied,applied.start,applied.end);
  const units=childUnits(currentNode);
  const {total,rows}=tierRows(cur);
  const lines=[];
  lines.push(['麦芽海外投放基建看板导出','组织',currentNode.name,'日期',applied.start+'~'+applied.end,'币种','USD','UTC+8','示例数据']);
  lines.push([]);
  lines.push(['一、组织人效与基建量摘要']);
  lines.push(['单元','HC','总消耗USD','D0收入USD','利润USD','人均消耗/日USD','人均新建系列/日','新建系列','在投系列','新建项目','素材产出','加权达标率','空耗占比']);
  units.forEach(u=>{
    const c=compute(u.groupIds,applied,applied.start,applied.end,u.person?u.person.id:null);
    lines.push([u.name,c.hc,c.totalSpend.toFixed(2),c.totalRevenue.toFixed(2),c.profit.toFixed(2),(c.totalSpend/c.hc/c.days).toFixed(2),(c.newSeries/c.hc/c.days).toFixed(2),c.newSeries,c.investedCount,c.projects,c.videos,(c.weightedRate||0).toFixed(4),(c.totalSpend?c.wasteSpend/c.totalSpend:0).toFixed(4)]);
  });
  lines.push([]);
  lines.push(['二、广告系列消耗分层（13列7档，USD）']);
  lines.push(TIER_HEAD);
  lines.push(['合计',total.spend.toFixed(2),(total.spend?1:0).toFixed(4),total.wasteSpend.toFixed(2),(total.spend?total.wasteSpend/total.spend:0).toFixed(4),total.created,total.invCount,total.passCount,(total.arpu||0).toFixed(2),(total.passArpu||0).toFixed(2),(total.invCount?total.wasteCount/total.invCount:0).toFixed(4),(total.activeGroups?total.wasteGroups/total.activeGroups:0).toFixed(4),(total.rate||0).toFixed(4)]);
  rows.forEach(r=>lines.push([r.name,r.spend.toFixed(2),(total.spend?r.spend/total.spend:0).toFixed(4),r.wasteSpend.toFixed(2),(r.spend?r.wasteSpend/r.spend:0).toFixed(4),r.created,r.invCount,r.passCount,(r.arpu||0).toFixed(2),(r.passArpu||0).toFixed(2),(r.invCount?r.wasteCount/r.invCount:0).toFixed(4),(r.activeGroups?r.wasteGroups/r.activeGroups:0).toFixed(4),(r.rate||0).toFixed(4)]));
  lines.push([]);
  lines.push(['三、系列明细']);
  lines.push(['系列ID','系列名称','大部','部门','小组','用户','端类型','创建日','广告定向','剧本编号','消耗USD','D0收入USD','新增用户','内部D0达标率','空耗组数','在投组数']);
  drawerData('ALL').forEach(x=>lines.push([x.s.id,x.s.name,x.s.group.parent.parent.name,x.s.group.parent.name,x.s.group.name,x.s.owner.name,x.s.platform,x.s.createdAt,x.s.targeting,x.s.scriptId,x.spend.toFixed(2),x.revenue.toFixed(2),x.users,(x.rate||0).toFixed(4),x.wg,x.ag]));
  const blob=new Blob(['\ufeff'+lines.map(r=>r.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=`麦芽海外投放基建看板_${currentNode.name}_${applied.start}_${applied.end}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

/* ==================== 9. 主渲染 ==================== */
function render(){
  const gs=new Set(descendants(currentNode).map(g=>g.id));
  const cur=compute([...gs],applied,applied.start,applied.end);
  const pr=prevRange(applied);
  const prev=compute([...gs],applied,pr.start,pr.end);
  const base=compute(ORG.groupIds,applied,applied.start,applied.end);
  const units=childUnits(currentNode);
  renderBanner(); renderKPIs(cur,prev,base);
  structTree(cur); structMix(cur); structAlign(units,base);
  $('chartEff').innerHTML=svgTrendEff(cur,applied);
  $('chartInfra').innerHTML=svgTrendInfra(cur,applied);
  $('chartQuad').innerHTML=svgQuad(units,base);
  $('chartRank').innerHTML=svgRank(units,base);
  renderSubTable(cur,base,units);
  renderTierTable(cur);
  $('cutoffTag').textContent='数据截止 '+END_DATE;
  $('footMeta').textContent=`当前视角：${currentNode.name} ｜ 筛选：${applied.start} ~ ${applied.end} · ${applied.media} · ${applied.platform} · ${applied.owner} ｜ 系列总数 ${SERIES.length} · 日明细 ${DAILY.length}`;
}

/* ==================== 10. 事件 ==================== */
function bind(){
  document.querySelectorAll('[data-range]').forEach(b=>b.onclick=()=>{
    const n=Number(b.dataset.range);$('fStart').value=addDays(END_DATE,-(n-1));$('fEnd').value=END_DATE;readStaged();applyFilters();
  });
  $('btnQuery').onclick=()=>{readStaged();if(staged.start>staged.end){alert('开始日期不能晚于结束日期');return;}applyFilters();};
  $('btnReset').onclick=resetFilters;
  $('btnExport').onclick=exportCSV;
  $('btnExportTop').onclick=exportCSV;
  $('btnSpec').onclick=()=>{$('specModal').classList.add('open');$('overlay').classList.add('open');};
  $('btnOrg').onclick=()=>{renderHcModal();$('orgModal').classList.add('open');$('overlay').classList.add('open');};
  $('overlay').onclick=closeOverlays;
  $('dClose').onclick=closeOverlays;
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=closeOverlays);
  $('dSearch').oninput=renderDrawer; $('dTier').onchange=()=>{drawTier=$('dTier').value;renderDrawer();};
  $('dSort').onchange=renderDrawer;
  $('dExport').onclick=()=>{
    const list=drawerData(drawTier);
    const lines=[['系列ID','系列名称','大部','部门','小组','用户','端类型','创建日','广告定向','剧本编号','消耗USD','D0收入USD','新增用户','内部D0达标率','空耗组数','在投组数']];
    list.forEach(x=>lines.push([x.s.id,x.s.name,x.s.group.parent.parent.name,x.s.group.parent.name,x.s.group.name,x.s.owner.name,x.s.platform,x.s.createdAt,x.s.targeting,x.s.scriptId,x.spend.toFixed(2),x.revenue.toFixed(2),x.users,(x.rate||0).toFixed(4),x.wg,x.ag]));
    const blob=new Blob(['\ufeff'+lines.map(r=>r.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='麦芽系列明细_'+currentNode.name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  $('btnHcSave').onclick=()=>{
    GROUPS.forEach(g=>{const v=Number($('hc_'+g.id).value);if(v>0)g.hc=v;});
    closeOverlays();render();
  };
  $('btnHcReset').onclick=()=>{GROUPS.forEach(g=>g.hc=g.defaultHc);renderHcModal();};
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeOverlays();});
  $('chartQuad').addEventListener('click',e=>{
    const g=e.target.closest('.qb');if(!g)return;
    const u=childUnits(currentNode).find(x=>x.id===g.dataset.id);
    if(u&&currentLevel<3){currentNode=nodeById(u.id);currentLevel++;render();}
  });
}
function renderHcModal(){
  $('hcGrid').innerHTML=GROUPS.map(g=>`<div class="hcrow"><span>${esc(g.parent.parent.name)} / ${esc(g.parent.name)} / ${esc(g.name)}</span><input id="hc_${g.id}" type="number" min="1" max="99" value="${g.hc}"></div>`).join('');
}

initFilters();bind();render();
