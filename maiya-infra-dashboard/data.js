
/* ==================== 0. 固定种子示例数据 ==================== */
const SEED = 20261229;
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
let rnd = mulberry32(SEED);
const rint=(a,b)=>Math.floor(rnd()*(b-a+1))+a;
const rfloat=(a,b)=>a+rnd()*(b-a);
const pick=a=>a[Math.floor(rnd()*a.length)];

const END_DATE = '2026-12-28'; // 数据截止 = 运行日(2026-12-29) - 1
function addDays(ds,n){const d=new Date(ds+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function dayDiff(a,b){return Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000);}
const START_DATE = addDays(END_DATE,-59);
const ALL_DATES = Array.from({length:60},(_,i)=>addDays(START_DATE,i));

const ORG_DEF = [
  {id:'L1-1',name:'投放素材一部',children:[
    {id:'L2-1-1',name:'投放一部',kind:'投放',groups:['投放一部一组','投放一部二组','投放一部三组','投放一部四组','投放一部五组','投放一部六组']},
    {id:'L2-1-2',name:'投放三部',kind:'投放',groups:['投放三部一组','投放三部二组','投放三部三组','投放三部四组']},
    {id:'L2-1-3',name:'素材一部',kind:'素材',groups:['素材一部一组','素材一部二组','素材一部三组']},
    {id:'L2-1-4',name:'海外素材二部',kind:'素材',groups:['海外素材二部一组','海外素材二部二组','海外素材二部三组']},
    {id:'L2-1-5',name:'素材三部',kind:'素材',groups:['素材三部一组','素材三部二组']},
    {id:'L2-1-6',name:'海外素材五部',kind:'素材',groups:['海外素材五部一组','海外素材五部二组']}
  ]},
  {id:'L1-2',name:'海外社媒部',children:[
    {id:'L2-2-1',name:'投放二部',kind:'投放',groups:['投放二部一组','投放二部二组','投放二部三组','投放二部四组','投放二部五组']},
    {id:'L2-2-2',name:'九部',kind:'投放',groups:['九部一组','九部二组','九部三组']},
    {id:'L2-2-3',name:'社媒运营部',kind:'社媒',groups:['社媒运营一组','社媒运营二组']}
  ]},
  {id:'L1-3',name:'投放素材二部',children:[
    {id:'L2-3-1',name:'投放四部',kind:'投放',groups:['投放四部一组','投放四部二组','投放四部三组']},
    {id:'L2-3-2',name:'投放五部',kind:'投放',groups:['投放五部一组','投放五部二组','投放五部三组','投放五部四组']},
    {id:'L2-3-3',name:'剪辑一部',kind:'剪辑',groups:['剪辑一部一组','剪辑一部二组','剪辑一部三组']},
    {id:'L2-3-4',name:'剪辑二部',kind:'剪辑',groups:['剪辑二部一组','剪辑二部二组','剪辑二部三组']}
  ]}
];

const SURNAMES=['陈','林','张','王','李','黄','刘','吴','周','郑','徐','孙','胡','朱','高','何','郭','罗','梁','宋','谢','唐','韩','冯','邓','曹','彭','曾','肖','田','董','袁','潘','于','蒋','蔡','余','杜','叶','程'];
const GIVEN=['明轩','嘉怡','子豪','欣怡','浩然','雨桐','思远','若曦','宇航','佳宁','梓涵','俊杰','诗涵','晨曦','泽宇','可欣','文博','心妍','一鸣','雅琳','天佑','梦琪','博文','晓彤','昱辰','静怡','睿哲','安然','昊天','语嫣','启航','婧琪','致远','美玲','弘毅','雪莹','承泽','思琪','锦程','婉清'];
const NAMES=[];for(let i=0;i<400;i++)NAMES.push(SURNAMES[i%SURNAMES.length]+GIVEN[(i*7+Math.floor(i/SURNAMES.length))%GIVEN.length]+(i>=SURNAMES.length*GIVEN.length?i:''));
function personName(i){return SURNAMES[i%SURNAMES.length]+GIVEN[(i*7+Math.floor(i/SURNAMES.length))%GIVEN.length];}

const ORG = {id:'ALL',name:'全组织',level:0,children:[]};
let GROUPS=[], PERSONS=[], SERIES=[], DAILY=[], GROUP_DAILY=[];
let pidSeq=0, sidSeq=0;

ORG_DEF.forEach(l1=>{
  const n1={id:l1.id,name:l1.name,level:1,parent:ORG,children:[],groupIds:[],members:[]};
  ORG.children.push(n1);
  l1.children.forEach(l2=>{
    const n2={id:l2.id,name:l2.name,kind:l2.kind,level:2,parent:n1,children:[],groupIds:[],members:[]};
    n1.children.push(n2);
    l2.groups.forEach((gname,gi)=>{
      const hc = (l2.kind==='剪辑'||l2.kind==='素材')?rint(3,6):rint(3,7);
      const g={id:'G'+(GROUPS.length+1),name:gname,level:3,kind:l2.kind,parent:n2,hc,defaultHc:hc,groupIds:[],members:[]};
      n2.children.push(g); n2.groupIds.push(g.id); n1.groupIds.push(g.id);
      for(let m=0;m<hc;m++){
        const p={id:'P'+(++pidSeq),name:personName(pidSeq+gi*3),role:l2.kind==='剪辑'?'剪辑师':(l2.kind==='素材'?'素材运营':(m===0?'组长':'投放优化师')),group:g};
        g.members.push(p); GROUPS.push(g);
        g.members.forEach(x=>{if(!GROUPS.includes(x.group))GROUPS.push(x.group);});
      }
      // 去重 GROUPS（上面循环可能重复）
      GROUPS=[...new Set(GROUPS)];
      g.groupIds=[g.id];
      g.members.forEach(p=>{n2.members.push(p);n1.members.push(p);PERSONS.push(p);});
    });
  });
});
ORG.groupIds=GROUPS.map(g=>g.id); ORG.members=PERSONS;

// 系列与日明细
const MEDIAS=['TikTok','TikTok','TikTok','TikTok','Meta','Google'];
const PLATFORMS=['APP','APP','APP','H5','小程序'];
const APPS=['麦芽短剧 App','麦芽海外 Lite','MaltDrama'];
const FUNNELS=['标准投放','全域推广','搜索承接'];
const BIZS=['闭环IAP','闭环IAA'];
const LANGS=['英语','印尼语','泰语','西语','葡语','阿语','越南语'];
const TARGETS=['仅安卓','仅IOS','通投','通投'];

// 7 档目标累计 7 日消耗区间，保证默认近7日 TikTok 七档均有系列
const TIER_TARGETS=[[12,46],[56,96],[110,192],[220,480],[520,960],[1080,1950],[2100,4800]];

GROUPS.forEach((g,gidx)=>{
  const n = (g.kind==='投放'||g.kind==='社媒')?rint(4,6):rint(3,5);
  for(let j=0;j<n;j++){
    const tierIdx = (gidx*3+j)%7;
    const [lo,hi]=TIER_TARGETS[tierIdx];
    const base7 = rfloat(lo,hi) * (g.kind==='剪辑'||g.kind==='素材'?0.55:1);
    const media = pick(MEDIAS);
    const createdAt = rnd()<0.60 ? addDays(END_DATE,-rint(0,6)) : addDays(END_DATE,-rint(7,58));
    const s={
      id:'S'+String(++sidSeq).padStart(4,'0'),
      name:media+'_'+pick(['爆款','逆袭','重生','甜宠','悬疑','复仇','豪门','穿越'])+'_'+pick(LANGS)+'_'+String(j+1).padStart(2,'0'),
      group:g, owner:pick(g.members),
      media, platform:pick(PLATFORMS), appName:pick(APPS), funnel:pick(FUNNELS),
      bizType:pick(BIZS), lang:pick(LANGS), targeting:pick(TARGETS),
      scriptId:'SC'+String(rint(1,480)).padStart(4,'0'),
      createdAt,
      dailyBase: base7/7,
      d0Rate: Math.min(1.85, Math.max(0.32, 0.74 + tierIdx*0.038 + rfloat(-0.24,0.34))),
      waste: rnd()<0.105,
      activeGroupsBase: Math.max(1,Math.round(1.4+Math.log10(base7+1)*3.4)),
      wasteGroupsBase: rnd()<0.16?rint(1,3):0
    };
    SERIES.push(s);
  }
});

ALL_DATES.forEach((date,di)=>{
  const dow=new Date(date+'T00:00:00Z').getUTCDay();
  const season=(dow===0||dow===6)?1.13:0.96;
  const trend=0.86+di/60*0.28; // 温和增长
  SERIES.forEach(s=>{
    const active = date>=s.createdAt;
    if(!active) return;
    const spend = s.dailyBase * season * trend * rfloat(0.72,1.28);
    if(spend<0.2) return;
    const revenue = s.waste?0:spend*s.d0Rate*rfloat(0.88,1.12);
    const newUsers = revenue>0?revenue/rfloat(1.6,3.9):0;
    DAILY.push({date,series:s,spend,revenue,newUsers,
      activeGroups:Math.max(1,Math.round(s.activeGroupsBase*rfloat(0.85,1.15))),
      wasteGroups:s.waste?Math.max(1,Math.round(s.wasteGroupsBase*rfloat(0.8,1.2))):0});
  });
  GROUPS.forEach(g=>{
    const k = g.kind==='剪辑'?1.9:(g.kind==='素材'?1.35:1);
    GROUP_DAILY.push({date,group:g,
      projects:Math.round(rfloat(0.7,3.6)*k*g.hc/4),
      ads:Math.round(rfloat(1.2,6.2)*k*g.hc/4),
      activeAccounts:Math.max(1,Math.round(rfloat(1.2,4.0)*g.hc/4)),
      newAccounts:rnd()<0.22?rint(0,2):0,
      videos:Math.round(rfloat(1.5,7.0)*k*g.hc/4),
      validVideos:Math.round(rfloat(0.9,4.4)*k*g.hc/4),
      hitVideos:rnd()<0.4?1:0
    });
  });
});
