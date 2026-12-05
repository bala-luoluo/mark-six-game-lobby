const app = document.querySelector('#app');
const modal = document.querySelector('#modal');
const seed = {
  merchants: [
    {id:'M-1001', name:'星桥科技', contact:'ops@example.test', callback:'https://star.example.test/webhooks/lottery', active:true, key:'demo_star_1001'},
    {id:'M-1002', name:'远帆网络', contact:'api@example.test', callback:'', active:false, key:'demo_sail_1002'}
  ],
  orders: [], logs: []
};
const playerStorageKey = new URLSearchParams(location.search).get("preview")==="settlement" ? "caixu-settlement-preview-v1" : "caixu-demo-v1";
let data;
try { data = JSON.parse(localStorage.getItem(playerStorageKey)) || seed; } catch { data = seed; }
data.wallet ??= {balance:1000, records:[]};
data.playSettings ??= {};
data.user ??= {id:'U-1001',account:'caixu_demo',registeredAt:new Date().toISOString()};
if (data.user.id==='U-1001' && data.user.account==='caixu_demo') {
  data.user.platformAccount ??= 'platform_demo';
  if (!Object.hasOwn(data.user,'merchantId')) {
    data.user.merchantId = data.merchants.some(merchant=>merchant.id==='M-1001')?'M-1001':null;
  }
}
const save = () => localStorage.setItem(playerStorageKey, JSON.stringify(data));
const game = '香港六合彩';
const ballCount = 49;
const demoInterval = (7 * 3600 + 4 * 60 + 40) * 1000;
data.draws ??= [
  [35,18,22,17,40,23,13],[41,1,28,20,35,26,36],[49,32,18,12,47,45,41],[30,42,7,4,45,18,36]
].map((numbers,i)=>({issue:125-i,numbers,time:'演示历史'}));
data.current ??= {issue:126,deadline:Date.now()+demoInterval,closed:false};
data.pool ??= {balance:100000, records:[]};
const latest = () => data.draws[0];
const issueOf = order => order.issue ?? 126;
const issueLimits = {profit:1000000,stake:400000};
const ordersForIssue = issue => data.orders.filter(order=>order.game===game && issueOf(order)===issue);
const issueStake = issue => ordersForIssue(issue).reduce((sum,order)=>sum+order.points,0);
const exceedsIssueLimit = points => issueStake(data.current.issue)+points>issueLimits.stake;
const accepting = () => !data.current.closed && Date.now()<data.current.deadline;
const red = [1,2,7,8,12,13,18,19,23,24,29,30,34,35,40,45,46];
const blue = [3,4,9,10,14,15,20,25,26,31,36,37,41,42,47,48];
const color = n => red.includes(n) ? 'red' : blue.includes(n) ? 'blue' : 'green';
const num = n => String(n).padStart(2,'0');
const ball = (n, tint = color(n)) => `<span class="ball ${tint}">${num(n)}</span>`;
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button = (label, action, classes = '', attributes = '') => `<button type="button" class="btn ${classes}" data-action="${escape(action)}" ${attributes}>${escape(label)}</button>`;
const table = (headers, rows, empty = '暂无记录') => rows.length ? `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th scope="col">${escape(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<p class="empty">${escape(empty)}</p>`;
const h5 = document.body.classList.contains('h5-lobby');
function recordList(headers,rows,empty,kind) {
  if (!h5 || !rows.length) return table(headers,rows,empty);
  return `<div class="mobile-records">${rows.map(row=>{
    const field=i=>`<div><dt>${escape(headers[i])}</dt><dd>${row[i]}</dd></div>`;
    if (kind==='history') return `<article class="mobile-record"><header>${row[0]}</header>${historyMode==='开奖号码'?row[1]:`<dl>${row.slice(1).map((_,i)=>field(i+1)).join('')}</dl>`}</article>`;
    if (kind==='wallet') return `<article class="mobile-record"><header><strong>${row[1]}</strong><b>${row[2]}</b></header><small>${row[0]}</small><dl>${field(3)}${field(4)}</dl></article>`;
    return `<article class="mobile-record"><header><strong>${row[3]}</strong><span>${row[9]}</span></header><small>第 ${row[2]} 期 · ${row[0]}</small><dl>${[4,8,11,12].map(field).join('')}</dl><details><summary>注单详情</summary><dl>${[1,5,6,7,10,13,14,15].map(field).join('')}</dl></details></article>`;
  }).join('')}</div>`;
}
const stamp = () => new Date().toLocaleString('zh-CN', {hour12:false});
const status = active => `<span class="badge ${active?'':'off'}">${active?'已启用':'已停用'}</span>`;
const title = (name, note, action = '') => `<div class="heading"><div><h1>${name}</h1><p class="muted">${note}</p></div>${action}</div>`;
const section = (name, content, action = '') => `<section class="panel"><div class="section-title"><h2>${name}</h2>${action}</div>${content}</section>`;
const sidebar = (label, options, active, prefix) => `<aside class="sidebar"><h2>${label}</h2>${options.map(option=>button(option, prefix+option, option===active?'active':'')).join('')}</aside>`;

const numbers = Array.from({length:ballCount}, (_,i)=>i+1);
const labels = values => values.map(value=>({value, label:String(value)}));
const numberOptions = numbers.map(value=>({value,label:num(value),ball:true}));
const ways = options => ({options});
const zodiacCycle = [...'马蛇龙兔虎牛鼠猪狗鸡猴羊'];
const lunarYearFormat = new Intl.DateTimeFormat('en-u-ca-chinese',{timeZone:'Asia/Hong_Kong',year:'numeric'});
function currentZodiacYear() {
  return Number(lunarYearFormat.formatToParts(new Date(data.current.deadline)).find(part=>part.type==='relatedYear')?.value) || 2026;
}
const zodiacOf = (n,year = 2026) => zodiacCycle[((n-1-(year-2026))%12+12)%12];
const waveNames = {red:'红波',blue:'蓝波',green:'绿波'};
const zodiacFilters = {野兽:'鼠虎兔龙蛇猴',家禽:'牛马羊鸡狗猪',前肖:'鼠牛虎兔龙蛇',后肖:'马羊猴鸡狗猪',天肖:'牛兔龙马猴猪',地肖:'鼠虎蛇羊鸡狗'};
let zodiacFilter = '';
const animals = labels([... '鼠牛虎兔龙蛇马羊猴鸡狗猪']);
const tails = labels(Array.from({length:10},(_,i)=>i+'尾'));
const elements = labels([... '金木水火土']);
const elementGroups = {
  金:[4,5,12,13,26,27,34,35,42,43],木:[8,9,16,17,24,25,38,39,46,47],
  水:[1,14,15,22,23,30,31,44,45],火:[2,3,10,11,18,19,32,33,40,41,48,49],
  土:[6,7,20,21,28,29,36,37]
};
const elementOf = n => Object.keys(elementGroups).find(label=>elementGroups[label].includes(n));
const specialFaces = ['特小','特大','特单','特双','特尾小','特尾大','特合小','特合大','特合单','特合双','特小单','特小双','特大单','特大双','特天肖','特地肖','特前肖','特后肖','特家肖','特野肖'];
const halfWaveLabels = ['红单','红双','绿单','绿双','蓝单','蓝双','红大','红小','绿大','绿小','蓝大','蓝小'];
const doubleWaveLabels = ['红','蓝','绿'].flatMap(wave=>['大单','大双','小单','小双'].map(face=>wave+face));
const halfWaves = labels(halfWaveLabels);
const positionFaces = labels(['小','大','单','双','合单','合双','合小','合大','尾小','尾大','红波','蓝波','绿波']);
const positionNumbers = Array.from({length:6},(_,i)=>'正码'+(i+1));
const combos = (sizes, suffix, options) => Object.fromEntries(sizes.map(size=>[(size===11?'十一':'一二三四五六七八九十'[size-1])+suffix,{options,size}]));
const types = {
  '特别号': {'特别号':ways(numberOptions),'双面':ways(labels(specialFaces)),'色波':ways(labels(['红波','绿波','蓝波'])),'半波':ways(halfWaves),'半半波':ways(labels(doubleWaveLabels))},
  '头尾数': {'头数':ways(labels(Array.from({length:5},(_,i)=>i+'头'))),'尾数':ways(tails)},
  '生肖': {'特码生肖':ways(animals)},
  '合肖': {...combos([2,3,4,5,6,7,8,9,10,11],'肖',animals),...combos([1,2,3,4,5,6,7,8,9,10],'肖不中',animals)},
  '五行': {'五行':ways(elements)},
  '正码': {'正码':ways(numberOptions)},
  '正码特': Object.fromEntries(positionNumbers.flatMap(name=>[[name,ways(numberOptions)],[name+'两面',ways(positionFaces)]])),
  '正肖': {'正肖':ways(animals)},
  '一肖尾数': {'一肖':ways(animals),'尾数':ways(tails)},
  '总肖': {'总肖':ways(labels(['2肖','3肖','4肖','5肖','6肖','7肖','总和单','总和双']))},
  '七色波': {'七色波':ways(labels(['红波','绿波','蓝波','和局']))},
  '两面': {'总和':ways(labels(['总和大','总和小','总和单','总和双']))},
  '连肖连尾': {...combos([2,3,4,5,6],'连肖',animals),...combos([2,3,4,5],'连尾',tails)},
  '连码': {'三中二':{options:numberOptions,size:3},'三全中':{options:numberOptions,size:3},'二全中':{options:numberOptions,size:2},'四全中':{options:numberOptions,size:4},'特串':{options:numberOptions,size:2},'二中特':{options:numberOptions,size:2}},
  '自选不中': combos([5,6,7,8,9,10,11],'不中',numberOptions)
};
const wayMenu = [
  ['特码','特别号',['特别号']],['特码两面','特别号',['双面']],['特码头尾','头尾数'],
  ['色波半波','特别号',['色波','半波','半半波']],['特肖','生肖'],['合肖','合肖'],['五行','五行'],
  ...['正码','正码特','正肖','一肖尾数','总肖','七色波','两面','连肖连尾','连码','自选不中','两面长龙'].map(name=>[name,name])
];
const isLarge = (sum,threshold) => sum>=threshold?'大':'小';
const parity = n => n%2?'单':'双';
function drawWave(main,special) {
  const weighted = Object.keys(waveNames).map(wave=>[wave,main.filter(n=>color(n)===wave).length*2+(color(special)===wave?3:0)]);
  weighted.sort((a,b)=>b[1]-a[1]);
  if (weighted[0][1]===weighted[1][1]) return '和';
  const wave = waveNames[weighted[0][0]];
  return weighted[0][0]===color(special)?wave:wave.replace('波','半波');
}
const payoutRates = {
  '特别号':48,'特别号 · 双面':1.97,'特别号 · 色波':3.01,'特别号 · 半波':5.91,'特别号 · 半半波':11.82,
  ...Object.fromEntries(positionNumbers.flatMap(name=>[['正码特 · '+name,48.26],['正码特 · '+name+'两面',1.97]])),
  '正码':8.04,'头尾数 · 头数':4.82,'头尾数 · 尾数':9.65,'生肖 · 特码生肖':11.94,
  '五行':5,'正肖':1.95,'一肖尾数 · 一肖':2.06,'一肖尾数 · 尾数':1.77,'总肖':2.04,'七色波':3.09,
  ...Object.fromEntries(Object.keys(types['合肖']).map(name=>['合肖 · '+name,2])),
  ...Object.fromEntries(Object.keys(types['两面']).map(name=>['两面 · '+name,2])),
  ...Object.fromEntries(Object.keys(types['连肖连尾']).map(name=>['连肖连尾 · '+name,name==='二连肖'?4.80:5])),
  ...Object.fromEntries(Object.keys(types['自选不中']).map(name=>['自选不中 · '+name,name==='五不中'?2.20:3])),
  '连码 · 三中二':24,'连码 · 二全中':75,'连码 · 三全中':500,'连码 · 四全中':2000,'连码 · 特串':60,'连码 · 二中特':60
};
const oddsForOrder = (order,label) => order.selectionOdds?.[label] ?? order.odds ?? payoutRates[order.way || '特别号'];
const pointsRounded = value => Math.round((value+Number.EPSILON)*100)/100;
const keyForWay = (category,subtype) => category===subtype ? category : category+' · '+subtype;
const availableWays = Object.entries(types).flatMap(([category,items])=>Object.entries(items).map(([subtype,way])=>({category,subtype,key:keyForWay(category,subtype),way})));
const enabled = key => data.playSettings[key]?.enabled!==false;
const enabledSubtypes = category => Object.keys(types[category]).filter(subtype=>enabled(keyForWay(category,subtype)));
const ratesByLabel = (labels, rates) => Object.fromEntries(labels.map((label,i)=>[label,rates[i]]));
const defaultOptionOdds = {
  '连肖连尾 · 二连肖':{马:4.05},
  '一肖尾数 · 尾数':{'0尾':2.08},
  '总肖':{'2肖':10000,'3肖':390.45,'4肖':16.93,'5肖':3.21,'6肖':2.14,'7肖':5.69,'总和双':1.90},
  '七色波':{红波:2.71,和局:33.81},
  '两面 · 总和':{总和大:1.96,总和小:1.96,总和单:1.97,总和双:1.97},
  ...Object.fromEntries(positionNumbers.map(name=>['正码特 · '+name+'两面',{红波:2.83,蓝波:3.01,绿波:3.01}])),
  '特别号 · 双面':Object.fromEntries(specialFaces.slice(10,14).map(label=>[label,3.94])),
  '特别号 · 色波':{红波:2.83},
  '特别号 · 半波':ratesByLabel(halfWaveLabels,[5.91,5.25,5.91,6.75,5.91,5.91,6.75,4.72,5.91,6.75,5.25,6.75]),
  '特别号 · 半半波':ratesByLabel(doubleWaveLabels,[15.76,11.82,9.45,9.45,9.45,11.82,15.76,11.82,11.82,11.82,11.82,15.76]),
  '头尾数 · 头数':{'0头':5.36},'头尾数 · 尾数':{'0尾':12.06},
  '生肖 · 特码生肖':{马:9.55},'正肖':{马:1.60},'一肖尾数 · 一肖':{马:1.76},'五行':{金:4.50,木:4.50,水:5,火:3.80,土:5.60}
};
const threeOfTwo = '连码 · 三中二';
const twoSpecial = '连码 · 二中特';
const mixedHitOdds = key => data.playSettings[key]?.mixedHit ?? 120;
const threeHitOdds = key => data.playSettings[key]?.threeHit ?? 112;
const individuallyPriced = (key,way) => way.options===numberOptions || way.options===animals ||
  Boolean(numbersForOption(key,way.options[0].label)) || Object.hasOwn(defaultOptionOdds,key);
const alternateOdds = (key,label) => data.playSettings[key]?.alternateNumbers?.[label] ??
  (key===threeOfTwo?threeHitOdds(key):key===twoSpecial?mixedHitOdds(key):undefined);
const liveOdds = (key,label) => data.playSettings[key]?.numbers?.[label] ?? defaultOptionOdds[key]?.[label] ?? data.playSettings[key]?.base ?? payoutRates[key];
function numbersForOption(key,label) {
  switch (key) {
    case '头尾数 · 头数': return numbers.filter(n=>Math.floor(n/10)===Number(label[0]));
    case '头尾数 · 尾数': return numbers.filter(n=>n%10===Number(label[0]));
    case '特别号 · 色波': return numbers.filter(n=>waveNames[color(n)]===label);
    case '正肖':
    case '一肖尾数 · 一肖':
    case '生肖 · 特码生肖': return numbers.filter(n=>zodiacOf(n,currentZodiacYear())===label);
    case '五行': return elementGroups[label];
    default:
      if (key.startsWith('合肖 · ')) return numbers.filter(n=>n!==49 && zodiacOf(n,currentZodiacYear())===label);
      if (key.endsWith('连肖')) return numbers.filter(n=>zodiacOf(n,currentZodiacYear())===label);
      if (key.endsWith('连尾')) return numbers.filter(n=>n%10===Number(label[0]));
      return null;
  }
}
const formattedOdds = odds => odds.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
const rateText = formattedOdds;
function orderOddsText(order) {
  if (order.mixedHitOdds) return `两个正码 ${rateText(order.odds)} / 正码加特码 ${rateText(order.mixedHitOdds)}`;
  if (order.threeHitOdds) return `中二 ${rateText(order.odds)} / 中三 ${rateText(order.threeHitOdds)}`;
  if (!order.selectionOdds) return rateText(oddsForOrder(order));
  return Object.entries(order.selectionOdds).map(([label,rate])=>label+' × '+rate.toFixed(2)).join(' / ');
}
function calculateResult(order, numbers) {
  const [type, subtype] = (order.way || '特别号').split(' · ');
  const main = numbers.slice(0,6), special = numbers[6];
  const picks = order.numbers.trim().split(/\s+/);
  const animalOf = n => zodiacOf(n,order.zodiacYear??2026);
  const animalsDrawn = numbers.map(animalOf), tailsDrawn = numbers.map(n=>n%10+'尾');
  const total = numbers.reduce((a,b)=>a+b,0);
  const sum = Math.floor(special/10)+special%10;
  let winning = [], pushed = [];
  switch(type) {
    case '特别号':
      if (subtype==='双面') {
        if (special===49) pushed = picks.filter(pick=>/^(大|小|单|双|和[大小单双]|特(?:尾[大小]|合[大小单双]|[大小单双]))$/.test(pick));
        else winning = [sum%2?'和单':'和双',sum>=7?'和大':'和小'];
        if (special!==49) {
          const size = isLarge(special,25), side = parity(special), animal = animalOf(special);
          winning.push(side,size,'特'+size,'特'+side,'特'+size+side,
            '特尾'+isLarge(special%10,5),'特合'+isLarge(sum,7),'特合'+parity(sum),
            '牛兔龙马猴猪'.includes(animal)?'特天肖':'特地肖',
            '鼠牛虎兔龙蛇'.includes(animal)?'特前肖':'特后肖',
            '牛马羊鸡狗猪'.includes(animal)?'特家肖':'特野肖');
        }
      } else if (subtype==='半波' || subtype==='半半波') {
        const wave = waveNames[color(special)], side = parity(special), size = isLarge(special,25);
        if (special!==49) winning = subtype==='半半波'?[wave[0]+size+side]:[wave+side,wave+size,wave[0]+side,wave[0]+size];
      } else winning = [subtype==='色波'?waveNames[color(special)]:num(special)];
      break;
    case '正码特': {
      const n = main[Number(subtype.match(/[1-6]/)[0])-1];
      if (!subtype.endsWith('两面')) winning = [num(n)];
      else {
        const digits = Math.floor(n/10)+n%10;
        winning = [waveNames[color(n)]];
        if (n===49) pushed = picks.filter(pick=>/^(?:尾)?[大小]$|^[单双]$/.test(pick));
        else winning.push(parity(n),isLarge(n,25),'合'+parity(digits),'合'+isLarge(digits,7),'尾'+isLarge(n%10,5));
      }
      break;
    }
    case '正码': winning = main.map(num); break;
    case '头尾数': winning = [subtype==='头数'?Math.floor(special/10)+'头':special%10+'尾']; break;
    case '生肖': winning = [animalOf(special)]; break;
    case '五行': winning = [order.selectionOdds?elementOf(special):elements[(special-1)%5].value]; break;
    case '正肖': winning = main.map(animalOf); break;
    case '一肖尾数': winning = subtype==='一肖'?animalsDrawn:tailsDrawn; break;
    case '总肖': {
      const count = new Set(animalsDrawn).size;
      winning = [count+'肖','总和'+parity(count)];
      break;
    }
    case '七色波': {
      const wave = drawWave(main,special);
      winning = [order.selectionOdds?(wave==='和'?'和局':wave.replace('半波','波')):wave];
      break;
    }
    case '两面': {
      const value = subtype==='总和'?total:main[Number(subtype.slice(-1))-1];
      if (value!==49 || subtype==='总和') winning = [parity(value),isLarge(value,subtype==='总和'?175:25)];
      if (subtype==='总和') winning.push(...winning.map(label=>'总和'+label));
      else if (value===49) pushed = picks.filter(pick=>/^[单双大小]$/.test(pick));
      break;
    }
    case '合肖':
    case '连肖连尾':
    case '自选不中':
    case '连码': {
      const size = types[type][subtype].size;
      const valid = picks.length===size && new Set(picks).size===size;
      if (order.way===threeOfTwo) {
        const hits = valid?picks.filter(pick=>main.includes(Number(pick))):[];
        const odds = hits.length===3 ? (order.threeHitOdds??112) : oddsForOrder(order);
        return hits.length>=2 ? {hits,payout:pointsRounded(order.points*odds)} : {hits:[],payout:0};
      }
      if (type==='连码' && ['特串','二中特'].includes(subtype)) {
        const regular = picks.filter(pick=>main.includes(Number(pick))).length;
        const mixed = regular===1 && picks.includes(num(special));
        if (!valid || (!mixed && (subtype==='特串'||regular!==2))) return {hits:[],payout:0};
        const odds = mixed && subtype==='二中特' ? (order.mixedHitOdds??120) : oddsForOrder(order);
        return {hits:picks,payout:pointsRounded(order.points*odds)};
      }
      if (type==='合肖' && valid && special===49) {
        return {hits:[],payout:0,pushed:[picks.join(' ')],refund:order.points};
      }
      const hit = type==='合肖' ? (order.includedAnimals
        ? order.includedAnimals.split(' ').includes(animalOf(special))
        : subtype.endsWith('不中') ? !picks.includes(animalOf(special)) : picks.includes(animalOf(special)))
        : type==='连码' ? picks.every(pick=>main.includes(Number(pick)))
        : type==='自选不中' ? picks.every(pick=>!numbers.includes(Number(pick)))
        : picks.every(pick=>(subtype.endsWith('连肖')?animalsDrawn:tailsDrawn).includes(pick));
      return valid && hit ? {hits:[picks.join(' ')],payout:pointsRounded(order.points*oddsForOrder(order))} : {hits:[],payout:0};
    }
  }
  const hits = picks.filter(pick=>winning.includes(pick));
  const perBet = order.stake ?? order.points/(order.bets ?? picks.length);
  return {hits,pushed,refund:pointsRounded(pushed.length*perBet),payout:pointsRounded(hits.reduce((total,label)=>total+perBet*oddsForOrder(order,label),0))};
}
function settlementPlan(draw) {
  const orders = ordersForIssue(draw.issue);
  const pending = orders.filter(order=>!order.result).reverse().map(order=>({order,...calculateResult(order,draw.numbers)}));
  const alreadyPaid = orders.reduce((sum,order)=>sum+(order.result?.payout??0)+(order.result?.refund??0),0);
  const refunds = pending.reduce((sum,entry)=>sum+(entry.refund??0),0);
  let remaining = Math.max(0,pointsRounded(issueLimits.profit+issueStake(draw.issue)-alreadyPaid-refunds));
  const entries = pending.map(entry=>{
    const payout = Math.min(remaining,entry.payout);
    remaining = pointsRounded(remaining-payout);
    return {...entry,payout,capped:pointsRounded(entry.payout-payout)};
  });
  const total = pointsRounded(entries.reduce((sum,entry)=>sum+entry.payout,0));
  return {entries,total,refunds:pointsRounded(refunds),capped:pointsRounded(entries.reduce((sum,entry)=>sum+entry.capped,0))};
}
data.settlementBatches ??= [];
function settleDraw(draw, form, plan = settlementPlan(draw), kind = '补结算') {
  const {entries,total,refunds,capped} = plan;
  if (total>data.pool.balance) {
    formError(form,`本期需派彩 ${total}，奖池还差 ${pointsRounded(total-data.pool.balance)}。请补充奖池后重试。`);
    return false;
  }
  const time = stamp();
  for (const {order,hits,payout,capped,pushed = [],refund = 0} of entries) {
    order.result = {hits,payout,time,capped,pushed,refund};
    if (refund) walletChange('和局退款',refund,order.id,order.owner);
    if (!payout) continue;
    walletChange('派彩',payout,order.id,order.owner);
    data.pool.balance = pointsRounded(data.pool.balance-payout);
    data.pool.records.unshift({time,delta:-payout,balance:data.pool.balance,reason:`第 ${draw.issue} 期派彩 · ${order.id}`});
  }
  if (entries.length || kind==='开奖结算') {
    data.settlementBatches.unshift({issue:draw.issue,kind,time,count:entries.length,payout:total,refunds,capped,poolAfter:data.pool.balance});
  }
  return true;
}
let type = '特别号', menuLabel = '特码';
function menuSubtypes(item) {
  const [,category,allowed] = item;
  if (!types[category]) return [];
  return enabledSubtypes(category).filter(subtype=>(category!=='合肖' || !subtype.endsWith('不中')) && (!allowed || allowed.includes(subtype)));
}
function selectWayMenu(item) {
  const [label,category] = item;
  menuLabel = label;
  if (!types[category]) return;
  type = category;
  const items = menuSubtypes(item);
  if (!items.includes(subtypes[type])) subtypes[type] = items[0];
}
function streaks() {
  const choices = [['总和单双',draw=>parity(draw.numbers.reduce((sum,n)=>sum+n,0))],['总和大小',draw=>isLarge(draw.numbers.reduce((sum,n)=>sum+n,0),175)],
    ['特码单双',draw=>draw.numbers[6]===49?'—':parity(draw.numbers[6])],['特码大小',draw=>draw.numbers[6]===49?'—':isLarge(draw.numbers[6],25)]];
  return table(['项目','当前走势','连续期数'],choices.map(([label,result])=>{
    const value = result(latest());
    let count = 0;
    for (const draw of data.draws) {
      if (value==='—' || result(draw)!==value) break;
      count++;
    }
    return [label,value,count+' 期'];
  }));
}
const subtypes = Object.fromEntries(Object.entries(types).map(([name,items])=>[name,Object.keys(items)[0]]));
const drafts = new Map();
const activeWay = () => types[type][subtypes[type]];
const wayName = () => keyForWay(type,subtypes[type]);
function picksForWay() {
  const key = wayName();
  if(!drafts.has(key)) drafts.set(key,new Set());
  return drafts.get(key);
}
function activeSelections() {
  const selectedSubtype = subtypes[type];
  const sub = type==='正码特'?[selectedSubtype.replace('两面',''),selectedSubtype.replace('两面','')+'两面']:type==='一肖尾数'?Object.keys(types[type]):[selectedSubtype];
  return sub.map(option=>{
    const key = keyForWay(type,option), way = types[type][option];
    const selected = drafts.get(key)||new Set();
    const count = selected.size;
    return {key,way,selected,bets:enabled(key)?way.size?Number(count===way.size):count:0};
  });
}
function betCount() {
  return activeSelections().reduce((sum,selection)=>sum+selection.bets,0);
}
const validStake = () => /^\d+(?:\.\d{1,2})?$/.test(stakeText) && Number(stakeText)>=0.1 && Number(stakeText)<=999;
const stakeValue = () => Number(stakeText);
let playView = ({balance:'余额记录',orders:'注单查询'})[new URLSearchParams(location.search).get('view')] || '选号', adminView = '运营概览', portalView = '接入配置';
let orderQuery = '', orderWays = new Set(), orderStatus = 'pending';
let historyMode = '开奖号码';
data.betMode ??= 'cart';
let pendingBatch;
let cart = [];
let stakeText = '', query = '', merchantFilter = 'all';
let merchantId = sessionStorage.getItem('portalMerchant');

const pages = {};
const route = () => 'play';
function timer() {
  const node = document.querySelector('.timer');
  if (!node) return;
  const left = Math.max(0,Math.ceil((data.current.deadline-Date.now())/1000));
  const parts = [Math.floor(left/3600),Math.floor(left/60)%60,left%60].map(num);
  for (const [i,part] of [...node.querySelectorAll('b')].entries()) part.textContent = parts[i];
}
let drawStripOpen = false;
function compactBalls(numbers,year) {
  return `<div class="compact-balls">${numbers.map((n,i)=>
    (i===6?'<span class="compact-plus" aria-label="特别号">+</span>':'')+
    `<div>${ball(n)}<small>${zodiacOf(n,year)}</small></div>`).join('')}</div>`;
}
function drawStrip() {
  const draw = latest(), open = accepting();
  return `<section class="panel draw-strip" aria-label="香港六合彩开奖">
    <div class="draw-strip-main">
      <div class="draw-current"><strong>第 ${data.current.issue} 期</strong><small>${open?'封盘倒计时':'已封盘'}</small>
      ${open?'<div class="timer" role="timer"><b>00</b><span>:</span><b>00</b><span>:</span><b>00</b></div>':'<span class="draw-waiting">待开奖</span>'}</div>
      <div class="draw-latest"><small>第 ${draw.issue} 期开奖号码</small>${compactBalls(draw.numbers,draw.zodiacYear)}</div>
      ${button(drawStripOpen?'⌃':'⌄','draw-strip-toggle','draw-toggle',`aria-label="${drawStripOpen?'收起':'展开'}近期开奖记录" aria-expanded="${drawStripOpen}" aria-controls="draw-strip-history"`)}
    </div>
    <div id="draw-strip-history" class="draw-strip-history" ${drawStripOpen?'':'hidden'}>
      ${data.draws.slice(1,6).map(item=>`<div class="draw-strip-row"><strong>第 ${item.issue} 期</strong>${compactBalls(item.numbers,item.zodiacYear)}</div>`).join('')}
      ${button('查看开奖历史','play:开奖历史')}
    </div>
  </section>`;
}
function drawBalls(numbers) {
  return `<div class="balls">${numbers.map((n,i)=>(i===6?'<span class="muted">＋</span>':'')+ball(n)).join('')}</div>`;
}
const frontendRules = `<section class="play-info">
  <h3>开奖与计奖</h3>
  <p>每期开出七个号码。前六个按摇珠顺序记为正码 1–6，第七个是特码。赔率含本金，以投注确认时的赔率为准。开奖后受理的投注无效。</p>
  <details open><summary>特码</summary><p>所选号码等于第七个开奖号码即中奖。</p></details>
  <details open><summary>特码两面</summary><p>特码 01–24 为小，25–48 为大，单双按号码判断。小单、小双、大单、大双须同时符合两项。天肖为牛兔龙马猴猪，前肖为鼠牛虎兔龙蛇，家肖为牛马羊鸡狗猪，各组其余生肖分别为地肖、后肖、野肖。合数是特码十位加个位，合数达到 7 为合大，单双按合数判断。尾数 0–4 为尾小，5–9 为尾大。特码为 49 时，大小、单双、合数与尾大小均按和局处理。</p></details>
  <details open><summary>特码头尾</summary><p>取特码十位作为头数（0–4 头），个位作为尾数（0–9 尾）。例如 07 同时属于 0 头和 7 尾。</p></details>
  <details open><summary>色波半波</summary><p>分别判断色波、半波和半半波。色波只看颜色，半波同时看颜色及单双或大小，半半波同时看颜色、大小和单双。例如 35 属于红波、红单、红大和红大单。开出 49 时色波按绿波判断，半波和半半波均不中奖。</p><p></p>${table(['色波','号码'],Object.entries(waveNames).map(([tone,label])=>[label,numbers.filter(n=>color(n)===tone).map(num).join('、')]))}</details>
  <details open><summary>特肖</summary><p>按特码所属生肖判定。生肖对照随该期所属年份变化。马年 01 对应马，之后依次为蛇、龙、兔、虎、牛、鼠、猪、狗、鸡、猴、羊，再循环。</p>${table(['马年生肖','号码'],zodiacCycle.map(label=>[label,numbers.filter(n=>zodiacOf(n,2026)===label).map(num).join('、')]))}</details>
  <details open><summary>合肖</summary><p>选 2–11 个生肖组成一注。特码属于任一所选生肖即中奖。特码为 49 时按和局处理。</p></details>
  <details open><summary>五行</summary><p>按特码所在的号码组判定，选中对应五行即中奖。</p>${table(['五行','对应号码'],elements.map(({value})=>[value,numbers.filter(n=>elementOf(n)===value).map(num).join('、')]))}</details>
  <details open><summary>正码</summary><p>每个所选号码单独成注，出现在前六个开奖号码中即中奖。</p></details>
  <details open><summary>正码特</summary><p>指定位置和号码都匹配才中奖。正码位置两面的大小、单双及尾大小按该位置的号码判断，遇 49 为和局。</p></details>
  <details open><summary>正肖</summary><p>只看前六个正码。只要其中一个属于所选生肖，该生肖即中奖。</p></details>
  <details open><summary>一肖尾数</summary><p><strong>一肖</strong>　七个开奖号码中至少有一个属于所选生肖即中奖，49 也参与判断。</p><p><strong>正特尾数</strong>　七个号码中出现所选尾数即中奖。同一尾数出现多次只派彩一次。例如开奖为 11、31、42、44、35、32、21 时，中奖尾数为 1、2、4、5。</p></details>
  <details open><summary>总肖</summary><p>统计七球中不同生肖的数量，同一生肖只计一次。可选 2 肖至 7 肖，也可选「总和单」或「总和双」判断生肖数量的奇偶。例如七球共出现五种生肖，则 5 肖和总和单中奖。</p></details>
  <details open><summary>七色波</summary><p>按红、绿、蓝三色分别计分。每个正码为所属颜色加 2 分，特码加 3 分。得分最高的颜色中奖，最高分并列时「和局」中奖。</p></details>
  <details open><summary>两面</summary><p>以七球号码总和判断。总和达到 175 为大，低于 175 为小，奇数为单，偶数为双。</p></details>
  <details open><summary>连肖连尾</summary><p>可选二连肖至六连肖，或二连尾至五连尾。按子玩法选足不同生肖或尾数，七球须覆盖每个所选项目。例如选 1 尾和 5 尾，七球中须同时出现这两种尾数。49 参与判断。</p></details>
  <details open><summary>连码</summary><p><strong>二全中、三全中、四全中</strong>　组合内所有号码都须出现在前六个正码中，特码不参与判定。</p><p><strong>三中二</strong>　选择三个号码。命中两个正码按中二派彩，命中三个按中三派彩，少于两个不中奖。</p><p><strong>特串与二中特</strong>　特串要求一个正码加特码；二中特允许两个正码，或一个正码加特码，两种命中有独立赔率。这两项的初始赔率为演示值，可在后台配置。</p><p><strong>组合赔率</strong>　规则页规定连码组合按组内号码的最低赔率计。传统版另列生肖对碰、尾数对碰和肖串尾数，用于生成多组号码组合。例如二全中选蛇与马，可得到 4 × 5 = 20 个组合。三全中以龙作主肖、搭 9 尾时，去掉两组共有的 39，得到 24 个不同组合。</p></details>
  <details open><summary>自选不中</summary><p>五不中至十一不中分别选 5 至 11 个不同号码为一注。所选号码全部避开六个正码和一个特码即中奖，命中任意一个即未中奖。</p></details>
  <details open><summary>两面长龙</summary><p>展示总和单双、总和大小、特码单双、特码大小四项走势。从最近一期向前统计相同结果连续出现的期数。特码 49 中断特码单双和大小的连续统计，此栏目仅供查看。</p></details>
  <p>结算以注单保存的赔率为准，中奖金额计入余额，并受单期盈利上限约束。</p>
</section>`;
function limitsDialog() {
  const used = issueStake(data.current.issue);
  if (h5) return openDialog('单期盈利上限及投注上限',`<section class="limits-sheet">
    <div class="limits-balance"><small>${game} · 第 ${data.current.issue} 期</small>
      <div>本期可用投注额度</div><strong>${metricNumber(Math.max(0,issueLimits.stake-used))}</strong>
      <small>本期已投注 ${metricNumber(used)}</small></div>
    <section><h3>单期投注上限 <b>${metricNumber(issueLimits.stake)}</b></h3><p>同一账号在本彩种当期可累计投注的最高金额。</p></section>
    <section><h3>单期盈利上限 <b>${metricNumber(issueLimits.profit)}</b></h3><p>当期盈利为总派彩减去总投注。超过上限的部分从派彩中扣除。</p></section>
    ${button('关闭','dismiss','primary')}</section>`);
  openDialog('单期盈利上限及投注上限',`<div class="play-info">
    <h3>单期盈利上限</h3><p>同一账号在同一彩种、同一期的总派彩减去总投注，不得超过单期盈利上限。超出部分从派彩中扣除。</p>
    <h3>单期投注上限</h3><p>同一账号在同一彩种、同一期的累计投注金额上限。</p>
    ${table(['彩种','单期盈利上限','单期投注上限'],[[game,metricNumber(issueLimits.profit),metricNumber(issueLimits.stake)]])}
    <p class="muted">第 ${data.current.issue} 期已投注 ${metricNumber(used)}，可用额度 ${metricNumber(Math.max(0,issueLimits.stake-used))}。</p>
    ${button('关闭','dismiss','primary')}
  </div>`);
}
function betSettings() {
  const modes = [['cart','添加选号投注','选择号码 → 添加选号 → 核对金额 → 提交注单'],['direct','直接选号投注','选择号码 → 输入金额 → 一键投注 → 确认注单']];
  openDialog('投注设置',`<form id="bet-settings" class="form">${modes.map(([value,label,steps])=>`<label class="bet-mode"><input type="radio" name="mode" value="${value}" ${data.betMode===value?'checked':''}><span><strong>${label}</strong><small>${steps}</small></span></label>`).join('')}${dialogActions('确定')}</form>`);
}
function play() {
  if (h5 && ['开奖历史','注单查询'].includes(playView)) {
    const content=playView==='开奖历史'?playerDrawHistory():orderSearch();
    return `<section class="panel">${content}</section>`;
  }
  if (playView==='余额记录') return '<section class="panel">'+walletView()+'</section>';
  if (playView==='开奖规则') return '<article class="panel pad">'+frontendRules+'</article>';
  const way = activeWay(), selected = picksForWay(), key = wayName();
  const priceEach = individuallyPriced(key,way);
  const grouped = Boolean(numbersForOption(key,way.options[0].label));
  const currentPosition = type==='正码特'?subtypes[type].replace('两面',''):'';
  const positionLabel = position => '正'+position.slice(-1)+'特';
  const picksForDisplay = (optionWay,optionKey,values,action,showGroups = false,prefix = '') =>
    optionWay.options.map(({value,label,ball:colored},i)=>{
      if (type==='合肖' && zodiacFilter && !zodiacFilters[zodiacFilter].includes(value)) return '';
      const memberNumbers = showGroups?numbersForOption(optionKey,label):null;
      const control = `<button type="button" class="${colored?'pick':'btn choice'}" aria-pressed="${values.has(value)}" data-action="${action+i}">${colored?ball(value):escape(prefix+label)}${individuallyPriced(optionKey,optionWay)?`<small class="pick-odds">${formattedOdds(liveOdds(optionKey,label))}</small>`:''}${alternateOdds(optionKey,label)!==undefined?`<small class="pick-odds">${formattedOdds(alternateOdds(optionKey,label))}</small>`:''}</button>`;
      return memberNumbers?`<div class="pick-group" data-selected="${values.has(value)}">${control}<div class="pick-members">${memberNumbers.map(n=>ball(n)).join('')}</div></div>`:control;
    }).join('');
  const picks = picksForDisplay(way,key,selected,'pick:',grouped);
  const quick = way.options===numberOptions && !way.size ? ['单','双','大','小','红波','蓝波','绿波','全选','清空'] : ['清空'];
  const tabButton = (label,action,active) => button(label,action,active?'active':'',`aria-pressed="${active}"`);
  const menu = wayMenu.find(item=>item[0]===menuLabel);
  const sub = menuSubtypes(menu);
  const positionPicker = currentPosition?`<nav class="tabs sub-tabs" aria-label="正码特位置">${positionNumbers.filter(position=>[position,position+'两面'].some(option=>sub.includes(option))).map(position=>tabButton(positionLabel(position),'position:'+position,position===currentPosition)).join('')}</nav>
    ${[currentPosition,currentPosition+'两面'].filter(option=>sub.includes(option)).map(option=>{
      const panelKey=keyForWay(type,option), chosen=drafts.get(panelKey)||new Set();
      return `<section class="pad position-panel"><h3>${positionLabel(currentPosition)}${option.endsWith('两面')?' 两面':''}</h3>
        <div class="${option.endsWith('两面')?'option-grid':'number-grid'}">${picksForDisplay(types[type][option],panelKey,chosen,'position-pick:'+option+':',false,positionLabel(currentPosition)+' ')}</div></section>`;
    }).join('')}`:'';
  const animalTailPicker = type==='一肖尾数'?sub.map(option=>{
    const panelKey=keyForWay(type,option), chosen=drafts.get(panelKey)||new Set();
    return `<section class="pad position-panel"><h3>${option}</h3><div class="${option==='一肖'?'pick-groups':'option-grid'}">
      ${picksForDisplay(types[type][option],panelKey,chosen,'panel-pick:'+option+':',option==='一肖')}</div></section>`;
  }).join(''):'';
  const picker = `<div class="play-way-layout"><nav class="play-way-rail" aria-label="玩法">${wayMenu.filter(item=>item[0]==='两面长龙'||menuSubtypes(item).length).map(([label])=>tabButton(label,'way:'+label,menuLabel===label)).join('')}</nav>
  <div class="play-way-body">${menuLabel==='两面长龙'?section('两面长龙',streaks()):`
  ${currentPosition?positionPicker:animalTailPicker||`
  ${type!=='合肖' && sub.length>1?`<nav class="tabs sub-tabs" aria-label="子玩法">${sub.map(x=>tabButton(x,'sub:'+x,subtypes[type]===x)).join('')}</nav>`:''}
  <div class="picker" ${type==='合肖'?'style="grid-template-columns:minmax(0,1fr)"':''}><div><div class="actions"><h3>${menuLabel}</h3>${type==='合肖'?`<div class="actions" role="group" aria-label="合肖筛选">${Object.keys(zodiacFilters).map(label=>tabButton(label,'zodiac-filter:'+label,zodiacFilter===label)).join('')}${button('清除','zodiac-filter:')}</div>`:''}</div><p class="muted">${type==='合肖'?'选 2–11 个生肖，特码属于所选生肖即中奖，49 为和局。':way.size?`任选 ${way.size} 个不同选项组成一注`:'每个所选项目计一注'}${key===twoSpecial?' · 赔率从上到下为两个正码、正码加特码':key===threeOfTwo?' · 赔率从上到下为中二、中三':priceEach?'':` · 赔率 ${rateText(liveOdds(key))}`}</p><div class="${grouped?'pick-groups':way.options===numberOptions?'number-grid':'option-grid four-options'}" style="margin-top:12px">${picks}</div></div>${type==='合肖'?'':`<aside class="quick"><h3>快捷选号</h3><div class="actions">${quick.map(x=>button(x,'quick:'+x)).join('')}</div></aside>`}</div>`}
  ${h5?'':betSlip()}`}</div>${h5 && menuLabel!=='两面长龙'?betSlip():''}</div>`;
  return `<div class="stack">${drawStrip()}<section class="panel${playView==='注单查询'?' order-panel':''}">${playView==='选号'?picker:playView==='开奖历史'?playerDrawHistory():orderSearch()}</section></div>`;
}
function totals(entries) {
  return entries.reduce((sum,order)=>({bets:sum.bets+order.bets,points:pointsRounded(sum.points+order.points)}),{bets:0,points:0});
}
function previousIssueOrders() {
  return data.orders.filter(order=>order.game===game && issueOf(order)===data.current.issue-1 &&
    availableWays.some(item=>item.key===(order.way||'特别号')) && enabled(order.way||'特别号'));
}
function mobilePickRates(order) {
  return `<div class="cart-pick-rates">${order.selectionOdds
      ? Object.entries(order.selectionOdds).map(([label,rate])=>`<span class="cart-pick-rate">${escape(label)} · 赔率 ${rateText(rate)}</span>`).join('')
      : `<span>${escape(order.numbers)}　<small>组合赔率 ${escape(orderOddsText(order))}</small></span>`}</div>`;
}
function mobileCartList(entries, editable = true) {
  if (!entries.length) return '<p class="muted">选取项目并添加至注单</p>';
  const groups = new Map();
  entries.forEach((order,index)=>{
    if (!groups.has(order.way)) groups.set(order.way,[]);
    groups.get(order.way).push({order,index});
  });
  return `<ul class="cart-cards">${Array.from(groups,([way,items])=>{
    const first = items[0].order;
    if (items.every(({order})=>order.selectionOdds && order.issue===first.issue && order.stake===first.stake)) {
      const bets = items.reduce((n,item)=>n+item.order.bets,0);
      return `<li><div class="cart-card-top"><strong>${escape(way)}</strong>${editable?button('移除','remove-group:'+items.map(item=>item.index).join(',')):''}</div>
        <div class="cart-pick-rates">${items.flatMap(({order})=>Object.entries(order.selectionOdds).map(([label,rate])=>`<span class="cart-pick-rate">${escape(label)} · 赔率 ${rateText(rate)}</span>`)).join('')}</div>
        <div class="cart-card-amount"><span>${bets} 注</span><span>每注金额 <b class="${editable?'cart-stake':''}">${first.stake??'待填写'}</b></span></div></li>`;
    }
    return `<li>
    <div class="cart-card-top"><strong>${escape(way)}</strong><small>共 ${items.reduce((n,item)=>n+item.order.bets,0)} 注</small></div>
    ${items.map(({order,index})=>`<div class="grouped-slip-row">
      ${mobilePickRates(order)}
      ${order.includedAnimals?`<small>转换为「中」 ${escape(order.includedAnimals)}</small>`:''}
      <div class="cart-card-amount"><span>${order.bets} 注 · 每注金额 <b class="${editable?'cart-stake':''}">${order.stake??'待填写'}</b></span>
      ${editable?button('移除','remove-cart:'+index):''}</div></div>`).join('')}
  </li>`}).join('')}</ul>`;
}
function slipTable(entries, removable = false) {
  return table(['内容','注数','每注金额',...(removable?['操作']:[])],entries.map((order,index)=>[
    `<strong>${escape(order.way)}</strong><div class="muted slip-content">${escape(order.numbers)}${order.includedAnimals?` · 转换为「中」${escape(order.includedAnimals)}`:''} · 赔率 ${escape(orderOddsText(order))}</div>`,
    order.bets,removable?`<span class="cart-stake">${order.stake??'待填写'}</span>`:order.stake??'待填写',...(removable?[button('移除','remove-cart:'+index)]:[])
  ]),'选取项目并添加至注单');
}
function shortfall(points) {
  return Math.max(0,pointsRounded(points-data.wallet.balance));
}
function pricedCart() {
  const stake = stakeValue();
  return cart.map(order=>({...order,stake,points:pointsRounded(stake*order.bets)}));
}
function betSlip() {
  if (h5 && !cart.length && !activeSelections().some(item=>item.selected.size)) return '';
  const total = totals(validStake()?pricedCart():cart);
  if (h5) {
    const queued = data.betMode==='cart' || cart.length>0;
    return `<section class="bet-slip mobile-slip" aria-label="投注注单">
      <div class="stake-heading"><strong>${escape(wayName())}</strong><small id="bet-balance" role="status"></small></div>
      <label class="stake-entry" for="stake">每注金额<input id="stake" type="text" inputmode="decimal" maxlength="7" placeholder="输入金额" value="${escape(stakeText)}"></label>
      <div class="stake-presets" aria-label="快捷金额">${['0.1','1','10','50','500'].map(n=>button(n,'amount:'+n)).join('')}</div>
      ${accepting()?'':'<strong role="status">本期已封盘，暂不可投注</strong>'}<small id="summary" aria-live="polite"></small>
      <div class="stake-actions">${button('机选','random-pick')}${button('清除选号','clear-picks')}${data.betMode==='cart'?button('添加选号','add-cart','primary','disabled'):button('立即投注','confirm','primary','disabled')}</div>
      ${queued?`<details class="mobile-slip-list"><summary>查看注单（${total.bets} 注）</summary>${mobileCartList(validStake()?pricedCart():cart)}<div class="actions">${button('载入上期注单','previous-cart','',accepting() && previousIssueOrders().length?'':'disabled')}${button('清空注单','clear-cart','',cart.length?'':'disabled')}</div></details>`:''}
      <div class="stake-checkout" ${queued?'':'hidden'}><div><small>总下注金额</small><strong id="cart-amount">${total.points}</strong></div>${button('立即投注','submit-cart','submit-bet','disabled')}</div>
      <small id="cart-balance" class="balance-warning" role="status"></small></section>`;
  }
  return `<section class="bet-slip" aria-label="投注注单">
    <div class="slip-controls toolbar"><strong>${escape(wayName())}</strong><div class="actions">
      <div class="actions preset-amounts" aria-label="快捷金额">${['0.1','1','10','50','500'].map(amount=>button(amount,'amount:'+amount)).join('')}</div>
      <label for="stake">每注金额<input id="stake" type="text" maxlength="7" placeholder="请输入金额" value="${escape(stakeText)}"></label>
      <span id="summary" aria-live="polite"></span>
      ${button('一键清除','clear-picks')}
      ${data.betMode==='cart'?button('添加选号','add-cart','add-bet','disabled'):''}
      ${data.betMode==='direct'?button('立即投注','confirm','submit-bet','disabled'):''}
    </div><p id="bet-balance" class="bet-balance" role="status"></p></div>
    <div class="slip-body">${slipTable(validStake()?pricedCart():cart,true)}<div class="actions slip-tools">
      ${button('载入上期注单','previous-cart','',accepting() && previousIssueOrders().length?'':'disabled')}
      ${button('机选','random-pick')}
    </div></div>
    <div class="slip-footer toolbar">${button('投注详情','cart-details','',cart.length?'':'disabled')}<div class="actions">
      <div>总注数 <strong>${total.bets}</strong><br>总下注金额 <strong id="cart-amount">${total.points}</strong></div>
      ${button('清空注单','clear-cart','',cart.length?'':'disabled')}
      <span id="cart-balance" class="balance-warning" role="status"></span>
      ${data.betMode==='cart'||cart.length?button('立即投注','submit-cart','submit-bet','disabled'):''}
    </div></div>
  </section>`;
}
function makeOrder(key,numbers,stake,bets) {
  const {way} = availableWays.find(item=>item.key===key);
  const selectionOdds = individuallyPriced(key,way)
    ? Object.fromEntries(numbers.split(' ').map(label=>[label,liveOdds(key,label)]))
    : undefined;
  const odds = way.size && selectionOdds ? Math.min(...Object.values(selectionOdds)) : liveOdds(key);
  const memberBonusOdds = alternateOdds(key)!==undefined
    ? Object.fromEntries(numbers.split(' ').map(label=>[label,alternateOdds(key,label)]))
    : undefined;
  const bonusOdds = memberBonusOdds ? Math.min(...Object.values(memberBonusOdds)) : undefined;
  const sourceSelection = key.startsWith('合肖 · ') && key.endsWith('不中') ? numbers : undefined;
  const includedAnimals = sourceSelection
    ? animals.map(option=>option.label).filter(label=>!sourceSelection.split(' ').includes(label)).join(' ')
    : undefined;
  return {game,issue:data.current.issue,zodiacYear:currentZodiacYear(),way:key,numbers,sourceSelection,includedAnimals,odds,
    mixedHitOdds:key===twoSpecial?bonusOdds:undefined,threeHitOdds:key===threeOfTwo?bonusOdds:undefined,
    selectionOdds:way.size?undefined:selectionOdds,memberOdds:way.size?selectionOdds:undefined,memberBonusOdds,
    stake,bets,points:pointsRounded((stake??0)*bets)};
}
function confirmOrders(orders, fromCart) {
  if (!accepting() || orders.some(order=>order.issue!==data.current.issue)) return toast('注单期次已结束，请移除过期注单');
  if (orders.some(order=>!enabled(order.way))) return toast('注单含已停用玩法，请移除后再提交');
  const total = totals(orders);
  if (exceedsIssueLimit(total.points)) return toast('超出单期投注上限');
  if (shortfall(total.points)) return toast(`余额不足，尚差 ${metricNumber(shortfall(total.points))}。`);
  pendingBatch = {orders,fromCart};
  if (h5) {
    const entries = mobileCartList(orders,false);
    return openDialog('确认注单',`<form id="order-form" class="confirm-sheet">
      <p>${game} · 第 ${data.current.issue} 期</p><div class="confirm-items">${entries}</div>
      <div class="confirm-summary"><div><span>共 ${total.bets} 注 · 总金额</span><strong>${metricNumber(total.points)}</strong></div>
      <div><span>可用余额</span><b>${metricNumber(data.wallet.balance)}</b></div>
      <div><span>提交后余额</span><b>${metricNumber(pointsRounded(data.wallet.balance-total.points))}</b></div></div>
      <p class="form-error" role="alert"></p>${dialogActions('提交注单')}</form>`);
  }
  openDialog('确认注单',`<form id="order-form" class="form"><p>${game} · 第 ${data.current.issue} 期</p>${slipTable(orders)}<p>${total.bets} 注 · 总金额 ${total.points}</p><p>可用余额 ${metricNumber(data.wallet.balance)} · 提交后余额 ${metricNumber(pointsRounded(data.wallet.balance-total.points))}</p><p class="form-error" role="alert"></p>${dialogActions('提交注单')}</form>`);
}
const ownershipHeaders = ['用户编号','平台账号','游戏账号','所属商户'];
function accountOwner(user = data.user) {
  return {
    userId:user.id,platformAccount:user.platformAccount,gameAccount:user.account,
    merchantId:user.merchantId,merchantName:userMerchant(user)?.name
  };
}
function ownershipCells(record) {
  const owner = record.owner ?? accountOwner();
  const merchant = owner.merchantId
    ? [owner.merchantName,owner.merchantId].filter(Boolean).join(' · ')
    : '未关联';
  return [owner.userId,owner.platformAccount,owner.gameAccount,merchant].map(value=>escape(value||'—'));
}
// The capability addresses exactly one prototype member wallet. It is read-only.
const apiRoot='https://jiguang-lottery-admin-preview.immenseimpala64.chatgpt.site/api/settlement/';
const link=/^#(member|bet)=([a-f0-9]{64})$/.exec(location.hash);
const readOnly=link?.[1]==='member';
let personal=localStorage.getItem('personal-bet-session');
if(!personal){personal=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');localStorage.setItem('personal-bet-session',personal);}
const memberKey=route()==='play'?(link?.[2]||personal):null;
let initialized=Boolean(link),submitting=false;
async function betApi(path,body){
 const res=await fetch(apiRoot+path,{method:'POST',headers:{Authorization:'Bearer '+memberKey,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const value=await res.json();if(!res.ok)throw Object.assign(Error(value.error||'提交失败'),{remaining:value.remaining_stake});return value;
}
let sharedMember=null, syncingMember=false, memberError='', detailOrder='';
async function refreshMember(){
  if(!memberKey || syncingMember)return;
  syncingMember=true;
  try{
    if(!initialized){await betApi('session',{});initialized=true;}
    const url=location.pathname.startsWith('/member/')?'/api/settlement/member':'https://jiguang-lottery-admin-preview.immenseimpala64.chatgpt.site/api/settlement/member';
    const res=await fetch(url,{headers:{Authorization:'Bearer '+memberKey},cache:'no-store'});
    if(!res.ok)throw Error('无法读取联动账本');
    const snapshot=await res.json();
    const changed=snapshot.revision!==sharedMember?.revision||memberError;
    if(sharedMember&&snapshot.revision<sharedMember.revision)return;
    data.current=snapshot.current;data.wallet.balance=snapshot.balance;sharedMember=snapshot;memberError='';
    if(changed){render();if(modal.open&&detailOrder)showMemberSettlement(detailOrder);}
  }catch{if(!memberError){memberError='账本连接中断，正在重试';render();}}
  finally{syncingMember=false;}
}
let walletOrderId = '';
const settlementLabels = {review:'补派核对中', approved:'待入账', credited:'已补派', void:'已作废退本'};
const amountText = n => Number.isFinite(n) ? n.toFixed(2) : '—';
function ownRecord(record) {
  const owner=record.owner;
  return !owner || ((!owner.userId || owner.userId===data.user.id) &&
    (!owner.merchantId || owner.merchantId===data.user.merchantId));
}
function previewAccount() {
  return data.user.id==='U-1001' && !data.orders.length && !data.wallet.records.length;
}
function memberOrders() {
  if(memberKey)return sharedMember?.orders||[];
  const own=data.orders.filter(o=>o.game===game && ownRecord(o));
  return previewAccount()?frontendOrderPreview():own;
}
function reviewExamples(){
  const base={game,issue:124,stake:10,bets:1,points:10,time:'2026/11/24 19:30:00'};
  const time='2026/11/28 21:32:00';
  return [
    {...base,id:'HK-124091',way:'特别号',numbers:'36',adjustment:{stage:'review'}},
    {...base,id:'HK-124092',way:'正码',numbers:'41',adjustment:{stage:'approved'}},
    {...base,id:'HK-124093',way:'总尾 · 总尾单',numbers:'总尾单',result:{hits:['总尾单'],payout:25,time},adjustment:{stage:'credited',rate:3,source:'当期同档基准',theoryNet:20,net:15,cut:5,prior:5,credit:20,time,refund:0}},
    {...base,id:'HK-124094',way:'一肖',numbers:'马',result:{hits:[],payout:0,refund:10,time:'2026/11/28 21:30:00'},adjustment:{stage:'void',refund:10,rebateReversal:0.2,credit:9.8,time:'2026/11/28 21:30:00'}}
  ];
}
function memberLedger(){
  if(memberKey)return sharedMember?.records||[];
  if(!previewAccount()) return data.wallet.records.filter(ownRecord);
  const balance=data.wallet.balance;
  return [
    {orderId:'HK-124093',time:'2026/11/28 21:32:00',type:'异常补派',delta:20,balance,note:'历史数据缺失-按基准最高赔率补派'},
    {orderId:'HK-124094',time:'2026/11/28 21:30:00',type:'作废退本及返水冲正',delta:9.8,balance:pointsRounded(balance-20),note:'退还本金10.00，冲回会员返水0.20'}
  ];
}
function showMemberSettlement(id){
  const o=memberOrders().find(item=>item.id===id);
  if(!o?.adjustment) return;
  detailOrder=id;
  const a=o.adjustment;
  const field=(label,value)=>'<div><dt>'+label+'</dt><dd>'+escape(value)+'</dd></div>';
  const complete=['credited','void'].includes(a.stage);
  const balanceLink=memberLedger().some(row=>row.orderId===id);
  const intro={review:'结算依据正在核对，核对完成后更新本单。',approved:'补派金额已核准，余额记录将在实际入账后更新。',credited:'本次补派已计入余额。',void:'该期输赢依据无法还原，已按原单退本。'};
  const rows=[field('订单号',id),field('期号',issueOf(o)),field('投注本金',amountText(o.points))];
  if(a.stage==='credited'){
    rows.push(field('核定赔率',amountText(a.rate)),field('赔率依据',a.source),field('理论净赢',amountText(a.theoryNet)),field('封顶扣减',amountText(a.cut)),field('分配净赢',amountText(a.net)),field('累计实派（含本金）',amountText(o.result?.payout)),field('此前已派',amountText(a.prior)),field('会员返水','0.00'));
  }
  if(a.stage==='void') rows.push(field('退还本金',amountText(a.refund)),field('会员返水冲正',amountText(-a.rebateReversal)));
  if(complete)rows.push(field('入账时间',a.time));
  openDialog('结算详情','<section class="member-adjustment"><header><strong>'+escape(settlementLabels[a.stage])+'</strong><p>'+escape(intro[a.stage])+'</p></header>'+(complete?'<div class="adjust-credit">本次入账<strong>+'+amountText(a.credit)+'</strong></div>':'')+'<dl>'+rows.join('')+'</dl><div class="actions">'+(balanceLink?button('查看本单余额记录','adjust-wallet:'+id):'')+button('关闭','dismiss')+'</div></section>');
}

function orderTable(orders = data.orders, frontend = false) {
  return (frontend?recordList:table)(['订单号',...(frontend?[]:ownershipHeaders),'彩种','期号','玩法','选号内容','赔率','每注金额','注数','下注金额','状态','命中内容','派彩状态','派彩金额','和局退款','结算时间','创建时间'],
    orders.filter(o=>o.game===game).map(o=>[escape(o.id),...(frontend?[]:ownershipCells(o)),escape(o.game),issueOf(o),escape(o.way||'特别号'),escape(o.includedAnimals?`${o.numbers} → 中 ${o.includedAnimals}`:o.numbers),frontend&&o.adjustment?(o.adjustment.stage==='credited'?amountText(o.adjustment.rate):'—'):escape(orderOddsText(o)),o.stake??o.points/(o.bets??o.numbers.trim().split(/\s+/).length),o.bets??escape(o.numbers.split(' ').length),o.points,frontend&&o.adjustment?escape(settlementLabels[o.adjustment.stage]):o.result?(o.result.hits.length?'已中奖':o.result.refund?'和局':'未中奖'):data.draws.some(draw=>draw.issue===issueOf(o))?'待补结算':'待开奖',
      escape(o.result?.hits.join(' / ')||'—'),frontend&&o.adjustment?button(settlementLabels[o.adjustment.stage]+' · 详情','adjust-detail:'+o.id):o.result?(o.result.payout>0?'已派彩':o.result.refund?'已退款':'无派彩'):'待结算',o.result?.capped?`${o.result.payout}（上限扣减 ${o.result.capped}）`:o.result?.payout??'—',o.result?.refund??'—',escape(o.result?.time||'—'),escape(o.time)]),'没有匹配的注单','orders');
}
function frontendOrderPreview() {
  const issue = data.current.issue;
  const time = stamp(), settledAt = '2026/11/28 21:31:00';
  return [
    ...reviewExamples(),
    {id:`HK-${issue}0002`,game,issue,way:'连码 · 三中二',numbers:'06 17 36',stake:5,bets:1,points:5,odds:24,threeHitOdds:112,time},
    {id:`HK-${issue}0001`,game,issue,way:'特别号',numbers:'07 19',stake:10,bets:2,points:20,odds:48,time},
    {id:'HK-1250003',game,issue:125,way:'特别号',numbers:'13',stake:5,bets:1,points:5,odds:48,time:'2026/11/28 19:45:00',
      result:{hits:['13'],payout:240,time:settledAt}},
    {id:'HK-1250002',game,issue:125,way:'正码',numbers:'01 02',stake:10,bets:2,points:20,odds:8.04,time:'2026/11/28 19:30:00',
      result:{hits:[],payout:0,time:settledAt}}
  ];
}
function orderSearch() {
  const accountOrders = memberOrders();
  const orders = accountOrders.filter(o=>(orderStatus==='all'||Boolean(o.result)===(orderStatus==='settled')) && (!orderWays.size||orderWays.has((o.way||'特别号').split(' · ')[0])) &&
    (!orderQuery||[o.id,o.numbers,String(issueOf(o))].some(value=>value.toLowerCase().includes(orderQuery.toLowerCase()))));
  const potential = orders.reduce((sum,order)=>{
    if (order.result) return sum+order.result.payout;
    if(order.adjustment) return sum;
    return sum+(order.selectionOdds
      ? Object.values(order.selectionOdds).reduce((amount,odds)=>amount+odds*order.stake,0)
      : order.points*Math.max(oddsForOrder(order),order.threeHitOdds??0,order.mixedHitOdds??0));
  },0);
  const statusTabs = [['pending','未结算'],['settled','已结算'],['all','全部记录']];
  const filters = `<div class="tabs" aria-label="结算状态">${statusTabs.map(([value,label])=>button(label,'order-status:'+value,orderStatus===value?'active':'',`aria-pressed="${orderStatus===value}"`)).join('')}</div><form id="order-search" class="filters pad"><input name="query" aria-label="查询注单" placeholder="订单号、期号或选号内容" value="${escape(orderQuery)}">${button(!orderWays.size?'筛选':orderWays.size===1?[...orderWays][0]:`已选 ${orderWays.size} 项`,'order-filter',orderWays.size?'active':'','aria-haspopup="dialog" aria-label="玩法筛选"')}<button class="btn">查询</button></form>`;
  const cards = `<div class="order-scroll" ${orders.length?'tabindex="0" role="region" aria-label="可滚动的注单列表"':''}>${orderTable(orders,true)}</div>`;
  const summary = `<div class="slip-footer toolbar order-totals"><strong>投注金额 ${metricNumber(orders.reduce((sum,o)=>sum+o.points,0))}</strong><strong title="未结算注单按赔率估算上界，实际以开奖结果和当期盈利上限为准">最高可赢 ${metricNumber(pointsRounded(potential))}</strong></div>`;
  return filters+(h5?summary+cards:cards+summary);
}
function walletRecords(frontend = false, records = data.wallet.records) {
  const rows = records.map(record=>[escape(record.time),escape(record.type),...(frontend?[]:ownershipCells(record)),record.delta>0?'+'+record.delta:record.delta,record.balance,(frontend&&record.orderId?button(record.orderId,'adjust-detail:'+record.orderId)+' ':'')+escape(frontend ? String(record.note ?? '').replace(/^模拟(?=充值$|提现$)/,'') : record.note)]);
  return (frontend?recordList:table)(['时间','类型',...(frontend?[]:ownershipHeaders),'变动金额','变动后余额','说明'],rows,'暂无余额记录','wallet');
}
function walletView() {
  const records = walletOrderId?memberLedger().filter(r=>r.orderId===walletOrderId):memberKey?memberLedger():memberLedger().slice(0,2);
  return `<div class="toolbar pad"><div><h2>余额</h2><p><strong>${memberKey?(sharedMember?.balance??'—'):data.wallet.balance}</strong></p></div></div><div class="section-title"><h3>余额记录</h3></div>`+
    (walletOrderId?'<div class="pad">'+button('全部余额记录','play:余额记录')+'　'+escape(walletOrderId)+'</div>':'')+walletRecords(true,records);
}
function walletChange(type,delta,note,owner = accountOwner()) {
  data.wallet.balance = pointsRounded(data.wallet.balance+delta);
  data.wallet.records.unshift({time:stamp(),type,delta,balance:data.wallet.balance,note,owner});
}
function merchantTable() {
  const rows = data.merchants.filter(m => (merchantFilter==='all'||String(m.active)===merchantFilter) &&
    `${m.name} ${m.id} ${m.contact}`.toLowerCase().includes(query.toLowerCase()));
  return section('商户列表',`<div class="toolbar pad"><form id="search" class="filters"><input name="query" aria-label="搜索商户" placeholder="商户名称、编号或联系人" value="${escape(query)}"><select name="status" aria-label="商户状态"><option value="all">全部状态</option><option value="true" ${merchantFilter==='true'?'selected':''}>已启用</option><option value="false" ${merchantFilter==='false'?'selected':''}>已停用</option></select><button class="btn">搜索</button></form></div>`+
    table(['商户编号','商户名称','联系人','登录账号','回调配置','状态','操作'],rows.map(m=>[escape(m.id),escape(m.name),escape(m.contact),escape(m.login||'待生成'),m.callback?'已配置':'待配置',status(m.active),(m.login?'':button('生成凭据','provision:'+m.id)+' ')+button('编辑','edit:'+m.id)+' '+button(m.active?'停用':'启用','toggle:'+m.id)]),'没有匹配的商户'),button('新增商户','new','primary'));
}
function logTable(id) {
  return table(['时间','商户编号','事件','结果','说明'],data.logs.filter(log=>!id||log.id===id).map(log=>[escape(log.time),escape(log.id),escape(log.event),escape(log.result),escape(log.note)]),'暂无操作记录');
}
function playerDrawHistory() {
  const views = ['开奖号码','号码总和','特码信息'];
  const headers = {
    '开奖号码':['期号','正码与特别号'],
    '号码总和':['期号','总和','总单双','总大小','特码色波'],
    '特码信息':['期号','特码 / 生肖','单双','大小','合单双','合大小','尾大小']
  };
  const mark = (label,tone='green')=>`<span class="draw-tag ${tone}">${label}</span>`;
  const rows = data.draws.map(draw=>{
    const special = draw.numbers[6];
    const issue = `<strong>第 ${draw.issue} 期</strong><br><small>${escape(draw.time==='演示历史'?'':draw.time)}</small>`;
    if (historyMode==='开奖号码') return [issue,`<div class="history-balls">${draw.numbers.map((n,index)=>
      (index===6?'<span>＋</span>':'')+`<div>${ball(n)}<small>${zodiacOf(n,draw.zodiacYear)}</small></div>`).join('')}</div>`];
    if (historyMode==='号码总和') {
      const sum = draw.numbers.reduce((total,n)=>total+n,0);
      return [issue,sum,mark(sum%2?'单':'双',sum%2?'blue':'green'),mark(sum>=175?'大':'小',sum>=175?'blue':'green'),mark(waveNames[color(special)],color(special))];
    }
    const digits = Math.floor(special/10)+special%10;
    return [issue,`${ball(special)} <small>${zodiacOf(special,draw.zodiacYear)}</small>`,
      special===49?'—':mark(special%2?'单':'双',special%2?'blue':'green'),
      special===49?'—':mark(special>=25?'大':'小',special>=25?'blue':'green'),
      mark(digits%2?'合单':'合双',digits%2?'blue':'green'),mark(digits>=7?'合大':'合小',digits>=7?'blue':'green'),
      mark(special%10>=5?'尾大':'尾小',special%10>=5?'blue':'green')];
  });
  return `<div class="tabs" aria-label="历史开奖视图">${views.map(view=>button(view,'history:'+view,historyMode===view?'active':'',`aria-pressed="${historyMode===view}"`)).join('')}</div>`+recordList(headers[historyMode],rows,'暂无开奖记录','history');
}
let settlementIssue = '';
let pendingSettlement;
function summarizeOrders(orders) {
  const tally = {orders:0,bets:0,stake:0,pending:0,settled:0,winners:0,payout:0,refund:0,capped:0};
  for (const order of orders) {
    tally.orders++;
    tally.bets += order.bets ?? order.numbers.trim().split(/\s+/).length;
    tally.stake += order.points;
    if (!order.result) { tally.pending++; continue; }
    tally.settled++;
    if (order.result.hits.length) tally.winners++;
    tally.payout += order.result.payout;
    tally.refund += order.result.refund??0;
    tally.capped += order.result.capped??0;
  }
  return tally;
}
function settlementCenter() {
  const selected = Number(settlementIssue)||data.current.issue;
  const issues = [...new Set([data.current.issue,...data.draws.map(draw=>draw.issue),...data.orders.filter(o=>o.game===game).map(issueOf)])].sort((a,b)=>b-a);
  const orders = ordersForIssue(selected);
  const draw = data.draws.find(item=>item.issue===selected);
  const totals = summarizeOrders(orders);
  const keys = ['orders','bets','stake','pending','settled','winners','payout','refund','capped'];
  const labels = ['注单数','注数','投注额','待结算','已结算','中奖注单','派彩','和局退款','上限扣减'];
  const stats = orders.reduce((groups,order)=>{
    const way = order.way||'特别号';
    (groups[way]??=[]).push(order);
    return groups;
  },Object.create(null));
  const rows = Object.entries(stats).map(([way,items])=>{
    const sum = summarizeOrders(items);
    return [escape(way),...keys.map(key=>metricNumber(sum[key]))];
  });
  const batches = data.settlementBatches.filter(batch=>batch.issue===selected);
  const period = `<div class="toolbar pad"><label>统计期次<select id="settlement-issue">${issues.map(issue=>`<option value="${issue}" ${issue===selected?'selected':''}>第 ${issue} 期</option>`).join('')}</select></label><div class="actions">${draw&&totals.pending?button('预览补结算','settle:'+selected,'primary'):selected===data.current.issue?button('查看当前期次','admin:当前未开奖'):''}</div></div>`;
  return section('期次统计',period+table(labels,[keys.map(key=>metricNumber(totals[key]))]))+
    section('玩法统计',table(['玩法',...labels],rows,'本期暂无投注订单'))+
    section('结算批次',table(['时间','类型','处理注单','实际派彩','和局退款','上限扣减','结算后奖池'],batches.map(batch=>
      [escape(batch.time),escape(batch.kind),batch.count,...[batch.payout,batch.refunds,batch.capped,batch.poolAfter].map(metricNumber)]),'暂无结算批次'))+
    section('注单明细',orderTable(orders));
}
function planSignature(plan) {
  return JSON.stringify([data.pool.balance,...plan.entries.map(({order,hits,pushed,payout,refund,capped})=>[order.id,hits,pushed,payout,refund,capped])]);
}
function previewSettlement(draw,kind) {
  const plan = settlementPlan(draw);
  pendingSettlement = {draw,kind,signature:planSignature(plan)};
  const missing = Math.max(0,pointsRounded(plan.total-data.pool.balance));
  const rows = plan.entries.map(({order,hits,pushed,payout,refund,capped})=>[
    escape(order.id),escape(order.way||'特别号'),escape(order.numbers),escape(hits.join(' / ')||'—'),
    escape(pushed?.join(' / ')||'—'),metricNumber(payout),metricNumber(refund??0),metricNumber(capped)
  ]);
  openDialog('结算预览',`<form id="commit-settlement" class="form"><p>第 ${draw.issue} 期 · ${kind}</p>${drawBalls(draw.numbers)}
    <p>待处理 ${plan.entries.length} 张注单，预计派彩 ${metricNumber(plan.total)}，和局退款 ${metricNumber(plan.refunds)}，上限扣减 ${metricNumber(plan.capped)}。</p>
    <p>当前奖池 ${metricNumber(data.pool.balance)}。${missing?` 尚差 ${metricNumber(missing)}。`:` 结算后奖池 ${metricNumber(pointsRounded(data.pool.balance-plan.total))}。`}</p>
    ${table(['注单号','玩法','选号','命中','和局','派彩','退款','扣减'],rows,'暂无待结算注单')}
    <p class="form-error" role="alert"></p>${missing?button('关闭','dismiss'):dialogActions(kind==='开奖结算'?'确认发布并结算':'确认补结算')}</form>`);
}
function currentIssue() {
  const issue = data.current;
  const orders = data.orders.filter(o=>o.game===game && issueOf(o)===issue.issue);
  return section('当前未开奖期次',table(['彩种','期号','状态','模拟计划开奖时间','注单数','累计下注金额'],
    [[game,issue.issue,accepting()?'接受模拟下注':'已封盘 · 待开奖',escape(new Date(issue.deadline).toLocaleString('zh-CN',{hour12:false})),orders.length,orders.reduce((total,o)=>total+o.points,0)]]),
    `<div class="actions">${button('封盘','close-issue','',accepting()?'':'disabled')}${button('录入模拟开奖','draw','primary',accepting()?'disabled':'')}</div>`);
}
function poolView() {
  return section('奖池变动记录',table(['时间','变动金额','变动后余额','原因'],data.pool.records.map(record=>[escape(record.time),record.delta>0?'+'+record.delta:record.delta,record.balance,escape(record.reason)]),'暂无调整记录'),button('调整奖池','pool','primary'));
}
function formError(form,message) {
  form.querySelector('[role="alert"]').textContent = message;
}
let officialRecords = [];
let officialStatus = '';
let officialBusy = false;
let officialLoaded = false;
function adminDrawHistory() {
  const officialRows = officialRecords.map(draw=>[
    escape(draw.issue),escape(draw.date),drawBalls(draw.numbers),
    '<a href="https://bet.hkjc.com/ch/home?b=l" target="_blank" rel="noopener noreferrer">香港赛马会</a>',
    escape(new Date(draw.fetchedAt).toLocaleString('zh-CN',{hour12:false,timeZone:'Asia/Shanghai'})),
    '—','—','—','—'
  ]);
  const localRows = data.draws.map(draw=>{
    const orders = ordersForIssue(draw.issue);
    const refunds = orders.reduce((sum,order)=>sum+(order.result?.refund??0),0);
    const stakes = orders.reduce((sum,order)=>sum+order.points,0);
    const payouts = orders.reduce((sum,order)=>sum+(order.result?.payout??0),0);
    return [
      draw.issue,'—',drawBalls(draw.numbers),'后台记录',escape(draw.time),
      stakes.toLocaleString('zh-CN'),metricNumber(pointsRounded(payouts)),metricNumber(pointsRounded(refunds)),
      orders.some(order=>!order.result)?button('补结算','settle:'+draw.issue):'—'
    ];
  });
  const fileMode = location.protocol==='file:';
  const action = fileMode
    ? '<a class="btn" href="http://127.0.0.1:4174/admin.html">打开本地后台服务</a>'
    : button(officialBusy?'处理中…':'同步官网最新开奖','sync-official','primary',officialBusy?'disabled':'');
  return section('历史开奖记录',`<div class="pad"><p class="muted">香港赛马会记录按官网期号收录。投注与派彩金额按后台期号统计。</p><p role="status">${escape(fileMode?'打开本地后台服务即可读取和同步官网记录。':officialStatus)}</p></div>`+
    table(['期号','官网开奖日期','正码与特别号','来源','录入或抓取时间','总投注金额','派彩金额','和局退款','结算操作'],
      [...officialRows,...localRows],'暂无开奖记录'),action);
}
async function loadOfficial(sync = false) {
  if (officialBusy || location.protocol==='file:') return;
  officialBusy = true;
  officialLoaded = true;
  officialStatus = sync?'正在抓取官网开奖结果…':'正在读取后台记录…';
  render();
  try {
    const response = await fetch(sync?'/api/official-draws/sync':'/api/official-draws',sync?{method:'POST',headers:{'X-Caixu-Sync':'1'}}:{});
    if (!(response.headers.get('content-type')||'').includes('application/json')) {
      throw new Error('请使用 npm start 启动后台服务，再访问本地后台。');
    }
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    officialRecords = result.records;
    officialStatus = result.message ?? '';
  } catch (error) {
    officialStatus = error.message || '读取失败，请稍后重试。';
  } finally {
    officialBusy = false;
    render();
  }
}
const exampleOwner = {userId:'EX-U1001',platformAccount:'example_platform',gameAccount:'example_member',merchantId:'EX-M1001',merchantName:'示例商户'};
const exampleTime = '2026/12/01 14:00:00';
const exampleOrders = [
  {id:'EX-1001',game,issue:125,way:'特别号',numbers:'13',odds:48,stake:5,bets:1,points:5,time:exampleTime,
    result:{hits:['13'],payout:240,time:'2026/12/01 14:15:00'}},
  {id:'EX-1002',game,issue:125,way:'正码',numbers:'01 02',odds:8,stake:10,bets:2,points:20,time:exampleTime,
    result:{hits:[],payout:0,time:'2026/12/01 14:15:00'}}
];
const exampleLedger = [
  {time:'2026/12/01 14:20:00',type:'提现',delta:-100,balance:415,note:'示例提现'},
  {time:'2026/12/01 14:15:00',type:'派彩',delta:240,balance:515,note:'EX-1001'},
  {time:exampleTime,type:'下注',delta:-20,balance:275,note:'EX-1002'},
  {time:exampleTime,type:'下注',delta:-5,balance:295,note:'EX-1001'},
  {time:'2026/12/01 13:45:00',type:'充值',delta:300,balance:300,note:'示例充值'}
];
const userHeaders = ['用户编号','平台账号','游戏账号','所属商户','账户类型','当前余额','累计充值','累计提现','累计投注','累计派彩','和局退款','投注订单数','注册时间（北京时间）','最近活动','操作'];
function examples(content) {
  return section('示例数据','<p class="pad muted">仅用于展示，不计入余额或统计。</p>'+content);
}
function accountStats() {
  const orders = data.orders.filter(order=>order.game===game);
  const stats = summarizeOrders(orders);
  const cash = kind=>metricNumber(pointsRounded(data.wallet.records.filter(record=>record.type===kind).reduce((sum,record)=>sum+Math.abs(record.delta),0)));
  return {orders,stats,cash};
}
let userQuery = '';
function userMerchant(user) {
  return data.merchants.find(merchant=>merchant.id===user.merchantId);
}
function userList() {
  const user = data.user;
  const merchant = userMerchant(user);
  const matches = [user.id,user.platformAccount,user.account,user.merchantId,merchant?.name].some(value=>value?.toLowerCase().includes(userQuery.toLowerCase()));
  const registered = new Date(user.registeredAt).toLocaleString('zh-CN',{hour12:false,timeZone:'Asia/Shanghai'});
  const {stats,cash} = accountStats();
  const lastActivity = data.wallet.records[0]?.time ?? '—';
  return section('用户列表',`<form id="user-search" class="filters pad"><input name="query" aria-label="搜索用户" placeholder="用户编号、平台账号、游戏账号或商户" value="${escape(userQuery)}"><button class="btn">搜索</button></form>`+
    table(userHeaders,matches?[[
      escape(user.id),escape(user.platformAccount||'—'),escape(user.account),escape(merchant?.name||user.merchantId||'未关联'),'演示账户',metricNumber(data.wallet.balance),cash('充值'),cash('提现'),
      metricNumber(stats.stake),metricNumber(stats.payout),metricNumber(stats.refund),stats.orders,escape(registered),
      escape(lastActivity),button('查看详情','user-detail')
    ]]:[],'没有匹配的用户'));
}
function userDetail() {
  const user = data.user, merchant = userMerchant(user);
  const {orders,stats,cash} = accountStats();
  const metrics = [['可用余额',metricNumber(data.wallet.balance)],['累计充值',cash('充值')],['累计提现',cash('提现')],
    ['累计投注',metricNumber(stats.stake)],['累计派彩',metricNumber(stats.payout)],['和局退款',metricNumber(stats.refund)]];
  openDialog('用户详情',`<div class="admin-detail">${table(['用户编号','平台账号','游戏账号','所属商户','商户编号'],[
      [escape(user.id),escape(user.platformAccount||'—'),escape(user.account),escape(merchant?.name||'未关联'),escape(user.merchantId||'—')]
    ])}
    ${table(metrics.map(([label])=>label),[metrics.map(([,amount])=>amount)])}
    <h3>余额记录</h3>${walletRecords()}
    <h3>投注订单</h3>${orderTable(orders)}
    ${button('关闭','dismiss')}</div>`);
}
let configKey = availableWays[0].key;
function playConfig() {
  const {key,way} = availableWays.find(item=>item.key===configKey);
  const individual = individuallyPriced(key,way);
  const config = data.playSettings[key];
  return section('玩法与赔率',`<form id="play-config" class="form pad">
    <label>玩法<select id="config-way" name="key">${availableWays.map(item=>`<option ${item.key===key?'selected':''}>${item.key}</option>`).join('')}</select></label>
    <label>前台状态<select name="enabled"><option value="yes" ${enabled(key)?'selected':''}>启用</option><option value="no" ${enabled(key)?'':'selected'}>停用</option></select></label>
    <label>默认赔率（含本金）<input name="base" type="text" pattern="[0-9]{1,5}([.][0-9]{1,2})?" maxlength="8" required value="${liveOdds(key)}"></label>
    ${key===twoSpecial?`<label>正码加特码赔率（含本金）<input name="mixed-hit" type="text" pattern="[0-9]{1,5}([.][0-9]{1,2})?" maxlength="8" required value="${mixedHitOdds(key)}"></label>`:''}
    ${key===threeOfTwo?`<label>中三赔率（含本金）<input name="three-hit" type="text" pattern="[0-9]{1,5}([.][0-9]{1,2})?" maxlength="8" required value="${threeHitOdds(key)}"></label><p class="muted">默认赔率和下方逐号赔率用于中二，组合按所选号码的最低中二赔率计。</p>`:''}
    ${individual?`<p class="muted">留空的选项使用系统赔率表或玩法默认赔率。</p><div class="odds-config-grid">${way.options.map(({label})=>`<label>${label}<input name="number-${label}" type="text" pattern="[0-9]{1,5}([.][0-9]{1,2})?" maxlength="8" value="${config?.numbers?.[label]??''}" placeholder="默认"></label>`).join('')}</div>`:''}
    ${alternateOdds(key)!==undefined?`<p class="muted">第二档逐号赔率（留空沿用第二档默认赔率）</p><div class="odds-config-grid">${way.options.map(({label})=>`<label>${label}<input name="alternate-${label}" type="text" pattern="[0-9]{1,5}([.][0-9]{1,2})?" maxlength="8" value="${config?.alternateNumbers?.[label]??''}" placeholder="默认"></label>`).join('')}</div>`:''}
    <p class="form-error" role="alert"></p><div class="actions"><button class="btn primary">保存玩法配置</button></div>
  </form>`);
}
let flowPeriod = 'monthly';
const metricNumber = value => value.toLocaleString('zh-CN',{maximumFractionDigits:2});
function flowChart() {
  const monthly = flowPeriod==='monthly';
  const today = new Date();
  const buckets = Array.from({length:monthly?7:6},(_,index)=>{
    const date = monthly
      ? new Date(today.getFullYear(),today.getMonth(),today.getDate()-6+index)
      : new Date(today.getFullYear(),today.getMonth()-5+index,1);
    const month = String(date.getMonth()+1).padStart(2,'0'), day = String(date.getDate()).padStart(2,'0');
    return {key:`${date.getFullYear()}/${month}${monthly?'/'+day:''}`,label:monthly?`${date.getMonth()+1}/${date.getDate()}`:`${date.getMonth()+1} 月`,inflow:0,outflow:0};
  });
  for (const record of data.wallet.records) {
    const date = record.time.match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
    if (!date) continue;
    const key = `${date[1]}/${date[2].padStart(2,'0')}${monthly?'/'+date[3].padStart(2,'0'):''}`;
    const bucket = buckets.find(item=>item.key===key);
    if (!bucket) continue;
    if (record.delta>0) bucket.inflow += record.delta;
    else bucket.outflow += Math.abs(record.delta);
  }
  const top = Math.max(1,...buckets.flatMap(bucket=>[bucket.inflow,bucket.outflow]));
  const net = buckets.reduce((sum,bucket)=>sum+bucket.inflow-bucket.outflow,0);
  return `<section class="panel flow-panel"><div class="section-title"><div><h2>资金收支</h2><p class="muted">${monthly?'近 7 日':'近 6 个月'}净变动</p></div><div class="actions">${button('近 7 日','flow:monthly',monthly?'active':'')}${button('近 6 个月','flow:yearly',monthly?'':'active')}</div></div>
    <div class="pad"><strong class="flow-net">${metricNumber(net)}</strong><div class="flow-chart">${buckets.map(bucket=>`<div class="flow-column"><div class="flow-bars" tabindex="0" aria-label="${bucket.label}，流入 ${metricNumber(bucket.inflow)}，流出 ${metricNumber(bucket.outflow)}">
      <span style="--bar:${bucket.inflow/top*100}%"></span><span style="--bar:${bucket.outflow/top*100}%"></span>
      <div class="flow-tooltip">${bucket.label}<br>流入 ${metricNumber(bucket.inflow)}<br>流出 ${metricNumber(bucket.outflow)}</div></div><small>${bucket.label}</small></div>`).join('')}</div>
    <div class="flow-legend"><span>流入</span><span>流出</span></div>${top===1&&!buckets.some(bucket=>bucket.inflow||bucket.outflow)?'<p class="muted">此期间暂无余额记录</p>':''}</div></section>`;
}
function overview() {
  const orders = data.orders.filter(order=>order.game===game);
  const currentOrders = orders.filter(order=>issueOf(order)===data.current.issue);
  const poolAmount = metricNumber(data.pool.balance);
  const cards = [
    ['总奖池',poolAmount,'当前共享奖池余额',button('调整奖池','pool')],
    ['未开奖奖池',poolAmount,`第 ${data.current.issue} 期可用，共享总奖池余额`,button('查看期次','admin:当前未开奖')],
    ['投注订单',metricNumber(orders.length),`本期 ${currentOrders.length} 笔`,button('查看订单','admin:投注订单')]
  ];
  const stats = [
    ['账户余额',metricNumber(data.wallet.balance)],
    ['本期投注',metricNumber(currentOrders.reduce((sum,o)=>sum+o.points,0))],
    ['已派彩',metricNumber(orders.reduce((sum,o)=>sum+(o.result?.payout??0),0))],
    ['已启用商户',`${data.merchants.filter(m=>m.active).length} / ${data.merchants.length}`]
  ];
  const recent = data.wallet.records.slice(0,5).map(record=>[escape(record.type),escape(record.note),escape(record.time),`${record.delta>0?'+':''}${metricNumber(record.delta)}`,'<span class="activity-status"><i></i>已入账</span>']);
  return `<div class="cards overview-cards">${cards.map(([label,value,note,action])=>`<section class="panel metric"><h2>${label}</h2><p class="muted">${note}</p><strong>${value}</strong>${action}</section>`).join('')}</div>
    <div class="overview-grid">${section('账户与运营',`<div class="mini-metrics pad">${stats.map(([label,value])=>`<div><small>${label}</small><strong>${value}</strong></div>`).join('')}</div>`)}${flowChart()}</div>`+
    section('近期资金活动',table(['类型','说明','时间','金额','状态'],recent,'暂无资金活动'),button('查看余额记录','admin:余额记录'))+
    poolView()+section('近期操作日志',logTable(),button('查看日志','admin:操作日志'));
}
const adminGroups = [
  ['工作台',['运营概览']],
  ['彩票运营',['当前未开奖','历史开奖记录','玩法与赔率','投注订单','运营结算']],
  ['账户与接入',['余额记录','用户列表','商户管理']],
  ['系统设置',['权限管理','用户账号','操作日志']]
];
const permissions = adminGroups.flatMap(([,pages])=>pages);
data.roles ??= [
  {id:'administrator',name:'系统管理员',permissions:[...permissions]},
  {id:'operator',name:'运营人员',permissions:permissions.filter(page=>!['权限管理','用户账号'].includes(page))}
];
for (const role of data.roles) {
  role.permissions = role.permissions.map(page=>page==='接入日志'?'操作日志':page);
  if (role.permissions.includes('充值提现流水')) {
    role.permissions = [...new Set(role.permissions.map(page=>page==='充值提现流水'?'余额记录':page))];
  }
}
const administratorRole = data.roles.find(role=>role.id==='administrator');
if (administratorRole) administratorRole.permissions = [...permissions];
data.adminAccounts ??= [{id:'A-1001',account:'admin',name:'系统管理员',roleId:'administrator',active:true,createdAt:stamp()}];
function permissionList() {
  return section('角色列表',table(['角色名称','权限范围','关联账号数','操作'],data.roles.map(role=>[
    escape(role.name),escape(role.permissions.join('、')||'—'),
    data.adminAccounts.filter(account=>account.roleId===role.id).length,
    button('编辑权限','role:'+role.id)
  ])),button('新增角色','role:new','primary'));
}
function adminAccountList() {
  return section('后台账号',table(['账号','姓名','角色','状态','创建时间','操作'],data.adminAccounts.map(account=>[
    escape(account.account),escape(account.name),escape(data.roles.find(role=>role.id===account.roleId)?.name||'—'),
    status(account.active),escape(account.createdAt),button('编辑账号','staff:'+account.id)
  ])),button('新增账号','staff:new','primary'));
}
function editRole(id) {
  const role = data.roles.find(item=>item.id===id);
  const builtIn = id==='administrator';
  openDialog(role?'编辑角色':'新增角色',`<form id="role-form" class="form"><input type="hidden" name="record" value="${escape(role?.id)}">
    <label>角色名称<input name="name" value="${escape(role?.name)}" maxlength="40" required ${builtIn?'readonly':''}></label>
    <fieldset><legend>可访问模块</legend><div class="permission-options">${permissions.map(page=>`<label><input type="checkbox" name="permission" value="${page}" ${role?.permissions.includes(page)?'checked':''} ${builtIn?'disabled':''}>${page}</label>`).join('')}</div></fieldset>
    <p class="form-error" role="alert"></p>${builtIn?button('关闭','dismiss'):dialogActions('保存角色')}</form>`);
}
function editStaff(id) {
  const account = data.adminAccounts.find(item=>item.id===id);
  const builtIn = account?.id==='A-1001';
  openDialog(account?'编辑后台账号':'新增后台账号',`<form id="staff-form" class="form"><input type="hidden" name="record" value="${escape(account?.id)}">
    <label>登录账号<input name="account" value="${escape(account?.account)}" maxlength="40" required ${builtIn?'readonly':''}></label>
    <label>姓名<input name="name" value="${escape(account?.name)}" maxlength="40" required></label>
    <label>角色<select name="role" ${builtIn?'disabled':''}>${data.roles.map(role=>`<option value="${escape(role.id)}" ${account?.roleId===role.id?'selected':''}>${escape(role.name)}</option>`).join('')}</select></label>
    <label>状态<select name="status" ${builtIn?'disabled':''}><option value="on">已启用</option><option value="off" ${account?.active===false?'selected':''}>已停用</option></select></label>
    <p class="form-error" role="alert"></p>${dialogActions('保存账号')}</form>`);
}
function admin() {
  const group = adminGroups.find(([,views])=>views.includes(adminView))[0];
  const contents = {
    '当前未开奖':currentIssue(),
    '历史开奖记录':adminDrawHistory(),
    '余额记录':section('余额记录',walletRecords())+examples(walletRecords(false,exampleLedger.map(record=>({...record,owner:exampleOwner})))),
    '玩法与赔率':playConfig(),
    '投注订单':section('投注订单',orderTable())+examples(orderTable(exampleOrders.map(order=>({...order,owner:exampleOwner})))),
    '运营结算':settlementCenter(),
    '用户列表':userList(),
    '商户管理':merchantTable(),
    '操作日志':section('操作日志',logTable()),
    '权限管理':permissionList(),
    '用户账号':adminAccountList()
  };
  const descriptions = {'运营概览':'查看奖池、投注和账户资金动态。','权限管理':'配置角色及其可访问的后台模块。','用户账号':'管理后台人员账号、角色和启停状态。'};
  return `<div class="admin-shell">
    <aside class="admin-rail"><a class="brand" href="admin.html"><b>彩</b><span>彩序 <small>管理后台</small></span></a>
    <nav aria-label="后台导航">${adminGroups.map(([label,views])=>`<div class="admin-nav-group"><h2>${label}</h2>${views.map(view=>button(view,'admin:'+view,view===adminView?'active':'',view===adminView?'aria-current="page"':'')).join('')}</div>`).join('')}</nav></aside>
    <div class="admin-workspace"><div class="admin-top"><div>管理后台 <span> / </span> ${group} <span> / </span> <strong>${adminView}</strong></div><div class="admin-profile"><b>${escape(data.adminAccounts[0].name.slice(0,1))}</b><span>${escape(data.adminAccounts[0].name)}</span></div></div>
    <div class="admin-content stack">${title(adminView,descriptions[adminView]||'')}${adminView==='运营概览'?overview():contents[adminView]}</div></div></div>`;
}
function merchant() { return data.merchants.find(m=>m.id===merchantId && m.active); }
async function passwordDigest(password) {
  const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(password));
  return Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,'0')).join('');
}
async function provisionMerchant(record) {
  const password = crypto.randomUUID().replaceAll('-','');
  const passwordHash = await passwordDigest(password);
  Object.assign(record,{key:record.key || 'ak_'+crypto.randomUUID(),secret:'sk_'+crypto.randomUUID(),login:'merchant_'+record.id.slice(2),passwordHash});
  return password;
}
function showCredentials(m,password) {
  openDialog('商户接入与登录凭据',`<div class="form"><p>请保存初始密码，关闭后无法再次查看。</p>${[['接入 Key',m.key],['接入密钥',m.secret],['登录账号',m.login],['初始密码',password]].map(([label,value])=>`<label>${label}<input readonly value="${escape(value)}"></label>`).join('')}<a href="portal.html">打开商户后台</a>${button('关闭','dismiss')}</div>`);
}
function portal() {
  const m = merchant();
  if (!m) return section('商户登录',`<form id="portal-login" class="form pad"><label>商户账号<input name="login" autocomplete="username" required></label><label>密码<input name="password" type="password" autocomplete="current-password" required></label><p class="form-error" role="alert"></p><button class="btn primary">登录</button></form>`);
  const callback = `<form id="callback" class="form pad"><label>开奖事件回调地址<input name="callback" type="url" placeholder="https://your-domain.example/webhooks/lottery" value="${escape(m.callback)}" ${m.active?'':'disabled'}></label><div class="actions">${button('模拟回调','test','',m.active?'':'disabled')}<button class="btn primary" ${m.active?'':'disabled'}>保存配置</button></div></form>`;
  const mockEvent = {event:'draw.completed',merchant_id:m.id,data:{game:'mark_six',issue:String(latest().issue),numbers:latest().numbers.slice(0,6),special:latest().numbers[6]}};
  const docs = section('接入指南',`<div class="pad"><ol class="plain-list"><li>运营人员在商户管理创建并启用商户。</li><li>在接入配置查看商户编号，查看接入密钥并登记 HTTPS 回调地址。</li><li>执行模拟回调，在联调记录核对事件与结果。模拟回调在浏览器内生成记录。</li></ol><h3>开奖事件示例</h3><pre>${escape(JSON.stringify(mockEvent,null,2))}</pre></div>`);
  const views=['接入配置','接入文档','联调记录'];
  return title('商户工作台','配置开奖事件订阅，查看接入示例并模拟联调。',escape(m.name)+' '+button('退出登录','portal-logout'))+`<div class="layout">${sidebar('开发者中心',views,portalView,'portal:')}<div class="stack">${portalView==='接入配置'?section('商户凭证',`<div class="detail pad"><div><small>商户编号</small><div><code>${escape(m.id)}</code></div></div><div><small>接入状态</small><div>${status(m.active)}</div></div><div><small>接入 Key</small><div><code>${escape(m.key)}</code></div></div><div><small>接入密钥</small><div><code>${escape(m.secret)}</code></div></div><div class="actions">${button('轮换接入密钥','rotate','',m.active?'':'disabled')}</div></div>`)+section('回调配置',callback):portalView==='接入文档'?docs:section('联调记录',logTable(m.id))}</div></div>`;
}
function updateSummary() {
  const summary = document.querySelector('#summary');
  if (!summary) return;
  const bets = betCount(), valid = validStake();
  const amount = valid ? pointsRounded(bets*stakeValue()) : 0;
  const queued = totals(valid?pricedCart():cart);
  const directMissing = shortfall(amount);
  const checkout = cart.length ? queued : {bets,points:amount};
  const cartMissing = shortfall(checkout.points);
  const warning = document.querySelector('#bet-balance');
  warning.textContent = `可用余额 ${metricNumber(data.wallet.balance)}`+
    (data.betMode==='direct' && directMissing?` · 余额不足，尚差 ${metricNumber(directMissing)}`:'');
  for (const cell of document.querySelectorAll('.cart-stake')) cell.textContent = valid ? metricNumber(stakeValue()) : '待填写';
  document.querySelector('#cart-amount').textContent = metricNumber(checkout.points);
  document.querySelector('#cart-balance').textContent = !accepting()?'本期已封盘，请在下一期开盘后投注。':cartMissing?`余额不足，尚差 ${metricNumber(cartMissing)}`:'';
  const controls = {
    confirm: !bets || !valid || Boolean(directMissing),
    'add-cart': !bets,
    'submit-cart': !checkout.bets || !valid || Boolean(cartMissing)
  };
  for (const [action,disabled] of Object.entries(controls)) {
    const control = document.querySelector(`[data-action="${action}"]`);
    if (control) control.disabled = disabled || (action!=='add-cart' && !accepting());
  }
  summary.textContent = data.betMode==='cart'
    ? `已添加 ${queued.bets} 注 · 当前组选中 ${bets} 注`
    : `已选 ${bets} 注 · 总金额 ${metricNumber(amount)}`;
  if (stakeText && !valid) summary.textContent += ' · 每注须为 0.10–999，最多两位小数';
}
const desktopSlipSize = new ResizeObserver(([entry])=>{
  app.style.setProperty('--desktop-slip-height',entry.target.offsetHeight+'px');
});
function render() {
  const view = route();
  const headerAccount = document.querySelector('#header-account');
  if (headerAccount) {
    headerAccount.hidden = view!=='play';
    if (view==='play') headerAccount.innerHTML = `
      <div class="account-details">
        <div><span class="muted">用户账号</span><strong>${escape(data.user.account)}</strong>${button('复制','copy-account','account-mini','aria-label="复制账号"')}</div>
        <div><span class="muted">可用余额</span><strong class="account-balance">${memberKey?(sharedMember?.balance.toLocaleString('zh-CN')??'—'):data.wallet.balance.toLocaleString('zh-CN')}</strong>${button('刷新','refresh-balance','account-mini','aria-label="刷新余额"')}</div>
      </div>
      <details class="player-menu"><summary>更多</summary><div class="player-menu-panel">
        ${button('盈利投注上限','limits')}
        ${button('投注设置','bet-settings')}
      </div></details>`;
  }
  if (view==='play') {
    if (menuLabel!=='两面长龙') {
      const currentMenu = wayMenu.find(item=>item[0]===menuLabel);
      selectWayMenu(menuSubtypes(currentMenu).length?currentMenu:wayMenu.find(item=>menuSubtypes(item).length));
    }
  }
  document.querySelectorAll('header nav a').forEach(a=>{
    const target = pages[a.getAttribute('href')] || a.hash.slice(1);
    const current = target===view && (view!=='play' || playView==='选号');
    a.classList.toggle('active',current);
    if(current) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
  });
  for (const item of document.querySelectorAll('header nav button')) {
    const current = item.dataset.action==='play:'+playView;
    item.hidden = view!=='play';
    item.classList.toggle('active',current);
    item.setAttribute('aria-pressed',String(current));
  }
  const cartExpanded = h5 && app.querySelector('.mobile-slip-list')?.open;
  const railOffset = h5 ? app.querySelector('.play-way-rail')?.scrollTop : 0;
  desktopSlipSize.disconnect();
  if(readOnly && !['注单查询','余额记录'].includes(playView))playView='注单查询';
  app.innerHTML = memberKey && !sharedMember?'<p class="pad">'+(memberError||'正在读取会员账本…')+'</p>':({play,admin,portal})[view]();
  if(readOnly){
    for(const el of document.querySelectorAll('header nav a,header nav button,.mobile-nav a,.mobile-nav button,.player-menu,#lobby-link')){
      if(!['play:注单查询','play:余额记录'].includes(el.dataset.action))el.hidden=true;
    }
    if(memberError&&sharedMember)app.insertAdjacentHTML('afterbegin','<p role="status">'+memberError+'</p>');
  }
  const desktopSlip = !h5 && app.querySelector('.bet-slip');
  if (desktopSlip) desktopSlipSize.observe(desktopSlip);
  const rail = h5 && app.querySelector('.play-way-rail');
  const cartList = h5 && app.querySelector('.mobile-slip-list');
  if (cartList && cartExpanded && cart.length) cartList.open = true;
  if (rail && railOffset) rail.scrollTop = railOffset;
  timer();
  updateSummary();
  if (view==='admin' && adminView==='历史开奖记录' && !officialLoaded && location.protocol!=='file:') void loadOfficial();
}
let toastTimer;
function toast(message) {
  const node = document.querySelector('#toast');
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>node.classList.remove('show'),2800);
}
function openDialog(name, body) {
  modal.innerHTML = `<h2 id="modal-title">${escape(name)}</h2>${body}`;
  modal.setAttribute('aria-labelledby','modal-title');
  modal.showModal();
}
function dialogActions(label) {
  return `<div class="actions">${button('取消','dismiss')}<button class="btn primary">${escape(label)}</button></div>`;
}
function editMerchant(m) {
  openDialog(m?'编辑商户':'新增商户',`<form id="merchant-form" class="form"><input type="hidden" name="id" value="${escape(m?.id)}"><label>商户名称<input name="name" value="${escape(m?.name)}" maxlength="50" required></label><label>联系邮箱<input type="email" name="contact" value="${escape(m?.contact)}" required></label><label>回调地址<input type="url" name="callback" value="${escape(m?.callback)}" placeholder="https://"></label>${dialogActions('保存商户')}</form>`);
}
function log(m,event,result,note) {
  data.logs.unshift({id:m.id,time:stamp(),event,result,note});
}
function changePick(index, action = 'pick:'+index) {
  const {options,size} = activeWay();
  const selected = picksForWay(), {value} = options[index];
  if (type==='合肖') {
    const choices=menuSubtypes(wayMenu.find(item=>item[0]==='合肖'));
    const next=new Set(selected);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    const target=choices.find(name=>types[type][name].size>=next.size);
    if (!target) return toast('已达到当前可选生肖数量上限');
    drafts.delete(wayName());
    subtypes[type]=target;
    drafts.set(wayName(),next);
  } else if (selected.has(value)) selected.delete(value);
  else if (size && selected.size===size) return toast(`本玩法每注选 ${size} 个号码，请先取消一个号码`);
  else selected.add(value);
  render();
  document.querySelector(`[data-action="${action}"]`)?.focus();
}
function callbackValue(form) {
  const input = form.elements.callback;
  if (input.value && !input.value.startsWith('https://')) {
    input.setCustomValidity('请输入 HTTPS 回调地址');
    input.reportValidity();
    return null;
  }
  return input.value;
}
document.querySelector('#lobby-link')?.addEventListener('click',()=>{
  playView = '选号';
  if (route()==='play') render();
});
document.addEventListener('click', async event=>{
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const [kind,value,index] = target.dataset.action.split(':');
  target.closest('.player-menu')?.removeAttribute('open');
  const m = merchant();
  switch(kind) {
    case 'adjust-detail': return showMemberSettlement(value);
    case 'adjust-wallet': modal.close(); walletOrderId=value; playView='余额记录'; break;
    case 'play': walletOrderId=''; playView=value; break;
    case 'order-filter':
      return openDialog('筛选玩法（可多选）',`<form id="way-filter-form" class="way-filter-sheet"><div class="way-filter-options">${Object.keys(types).map(way=>`<label class="way-check"><input type="checkbox" name="way" value="${escape(way)}" ${orderWays.has(way)?'checked':''}>${escape(way)}</label>`).join('')}</div><div class="actions">${button('全部玩法','clear-way-filter')}${dialogActions('确定')}</div></form>`);
    case 'clear-way-filter':
      document.querySelectorAll('#way-filter-form input:checked').forEach(input=>input.checked=false);
      return;
    case 'order-status': orderStatus=value; break;
    case 'history': historyMode=value; break;
    case 'draw-strip-toggle':
      drawStripOpen = !drawStripOpen;
      render();
      document.querySelector('[data-action="draw-strip-toggle"]')?.focus();
      return;
    case 'limits': return limitsDialog();
    case 'bet-settings': return betSettings();
    case 'copy-account': {
      const account = data.user.account;
      const fallback = ()=>openDialog('用户账号',`<label>账号<input value="${escape(account)}" readonly></label>${button('关闭','dismiss')}`);
      if (!navigator.clipboard) return fallback();
      return void navigator.clipboard.writeText(account).then(()=>toast('账号已复制'),fallback);
    }
    case 'refresh-balance': {
      if(memberKey){await refreshMember();return;}
      try {
        const stored = JSON.parse(localStorage.getItem(playerStorageKey));
        if (stored?.wallet) data.wallet = stored.wallet;
      } catch {}
      toast('余额已刷新');
      break;
    }
    case 'user-detail': return userDetail();
    case 'role': return editRole(value);
    case 'staff': return editStaff(value);
    case 'admin':
      adminView=value;
      break;
    case 'flow': flowPeriod=value; break;
    case 'sync-official': return loadOfficial(true);
    case 'portal': portalView=value; break;
    case 'way': {
      const menu = wayMenu.find(item=>item[0]===value);
      if (menu && (value==='两面长龙'||menuSubtypes(menu).length)) selectWayMenu(menu);
      break;
    }
    case 'sub': if (enabled(keyForWay(type,value))) subtypes[type]=value; break;
    case 'position':
      subtypes['正码特'] = enabled(keyForWay('正码特',value)) ? value : value+'两面';
      break;
    case 'position-pick':
    case 'panel-pick':
      subtypes[type] = value;
      return changePick(Number(index),target.dataset.action);
    case 'pick': return changePick(+value);
    case 'zodiac-filter':
      zodiacFilter = Object.hasOwn(zodiacFilters,value)?value:'';
      break;
    case 'quick': {
      const rules = {'单':n=>n%2,'双':n=>!(n%2),'大':n=>n>=25,'小':n=>n<=24,'红波':n=>color(n)==='red','蓝波':n=>color(n)==='blue','绿波':n=>color(n)==='green','全选':()=>true,'清空':()=>false};
      drafts.set(wayName(),new Set(numbers.filter(rules[value])));
      break;
    }
    case 'close-issue':
      if (!accepting()) return;
      return openDialog('确认封盘',`<form id="close-issue-form" class="form"><p>封盘后，第 ${data.current.issue} 期停止接受模拟下注。</p>${dialogActions('确认封盘')}</form>`);
    case 'settle': {
      const draw = data.draws.find(item=>item.issue===Number(value));
      if (draw) return previewSettlement(draw,'补结算');
      return;
    }
    case 'draw':
      if (accepting()) return;
      return openDialog('录入模拟开奖',`<form id="draw-form" class="form"><input type="hidden" name="issue" value="${data.current.issue}"><p>第 ${data.current.issue} 期。先核对号码和派奖明细，再确认发布。</p><label>六个正码（用空格或逗号分隔）<input name="main" placeholder="01 02 03 04 05 06" required></label><label>特别号<input name="special" type="text" pattern="[0-9]{1,2}" maxlength="2" required></label><p class="form-error" role="alert"></p>${dialogActions('预览结算')}</form>`);
    case 'pool':
      return openDialog('调整奖池',`<form id="pool-form" class="form"><p>当前奖池 ${data.pool.balance}</p><label>调整金额（正数增加，负数扣减）<input name="delta" type="text" pattern="[+\\-]?[0-9]{1,9}" maxlength="10" required></label><label>调整原因<input name="reason" maxlength="100" required></label><p class="form-error" role="alert"></p>${dialogActions('保存调整')}</form>`);
    case 'amount': setStake(value); return;
    case 'clear-picks': activeSelections().forEach(({key})=>drafts.delete(key)); break;
    case 'random-pick': {
      const way = activeWay();
      const options = [...way.options];
      const picked = [];
      while (picked.length<(way.size||1)) picked.push(options.splice(Math.floor(Math.random()*options.length),1)[0].value);
      drafts.set(wayName(),new Set(picked));
      break;
    }
    case 'previous-cart':
      if (!accepting()) return;
      cart.push(...previousIssueOrders().map(order=>{
        const bets = order.bets ?? order.numbers.trim().split(/\s+/).length;
        return makeOrder(order.way||'特别号',order.numbers,null,bets);
      }));
      break;
    case 'remove-group': {
      const indices = new Set(value.split(',').map(Number));
      cart = cart.filter((_,index)=>!indices.has(index));
      break;
    }
    case 'remove-cart': cart = cart.filter((_,index)=>index!==Number(value)); break;
    case 'clear-cart': cart = []; break;
    case 'cart-details': {
      if (!cart.length) return;
      const entries = validStake()?pricedCart():cart;
      const total = totals(entries);
      return openDialog('投注详情',slipTable(entries)+`<div class="toolbar"><p>共 ${total.bets} 注 · ${total.points}</p>${button('关闭','dismiss')}</div>`);
    }
    case 'submit-cart':
    case 'add-cart':
    case 'confirm': {
      if (kind==='submit-cart' && cart.length) {
        if (validStake()) confirmOrders(pricedCart(),true);
        return;
      }
      const submitNow = kind!=='add-cart';
      if (submitNow && !accepting()) return toast('本期已封盘，请等待下一期');
      const selections = activeSelections().filter(item=>item.bets);
      if (!selections.length || (submitNow && !validStake())) return;
      const amount = submitNow?stakeValue():null;
      const orders = selections.map(({key,way,selected,bets})=>
        makeOrder(key,way.options.filter(option=>selected.has(option.value)).map(option=>option.label).join(' '),amount,bets));
      if (submitNow) return confirmOrders(orders,false);
      cart.push(...orders);
      orders.forEach(order=>drafts.delete(order.way));
      break;
    }
    case 'account-orders':
      orderQuery = '';
      orderWays = new Set();
      orderStatus = 'pending';
      playView = '注单查询';
      break;
    case 'wallet':
      return openDialog(value,`<form id="wallet-form" class="form"><input type="hidden" name="kind" value="${value}"><p class="muted">当前余额 ${data.wallet.balance}，金额仅用于演示。</p><label>${value}金额<input name="points" type="text" pattern="[0-9]{1,7}" maxlength="7" required></label><p class="form-error" role="alert"></p>${dialogActions('确认'+value)}</form>`);
    case 'portal-logout':
      sessionStorage.removeItem('portalMerchant');
      merchantId=null;
      break;
    case 'provision': {
      const record=data.merchants.find(item=>item.id===value);
      if (!record || record.login) return;
      const password=await provisionMerchant(record);
      log(record,'生成商户凭据','成功',record.login);
      save();
      render();
      return showCredentials(record,password);
    }
    case 'new': return editMerchant();
    case 'edit': return editMerchant(data.merchants.find(x=>x.id===value));
    case 'dismiss': return modal.close();
    case 'toggle': {
      const targetMerchant = data.merchants.find(x=>x.id===value);
      targetMerchant.active = !targetMerchant.active;
      log(targetMerchant,'商户状态变更','成功',targetMerchant.active?'启用商户':'停用商户');
      save();
      toast(targetMerchant.active?'商户已启用':'商户已停用');
      break;
    }
    case 'rotate':
      if (!m?.active) return;
      return openDialog('轮换接入密钥',`<form id="rotate-form" class="form"><p>轮换后将生成新的接入密钥。继续轮换？</p>${dialogActions('确认轮换')}</form>`);
    case 'test':
      if (!m?.active) return;
      if (!m.callback) return toast('请先保存 HTTPS 回调地址');
      log(m,'draw.completed','模拟成功',m.callback);
      save();
      portalView='联调记录';
      toast('已生成模拟回调记录');
      break;
    default: return;
  }
  render();
});
function setStake(value) {
  stakeText = value;
  document.querySelector('#stake').value = stakeText;
  updateSummary();
}
document.addEventListener('input', event=>{
  const field = event.target;
  if(field.name==='callback') field.setCustomValidity('');
  if(field.id==='stake') {
    stakeText = field.value.trim();
    updateSummary();
  }
});
document.addEventListener('change', event=>{
  if(event.target.id==='settlement-issue') { settlementIssue=event.target.value; render(); }
  if(event.target.id==='config-way') { configKey=event.target.value; render(); }
});
document.addEventListener('submit', async event=>{
  event.preventDefault();
  const form = event.target;
  const fields = new FormData(form);
  const m = merchant();
  switch(form.getAttribute('id')) {
    case 'search': query=String(fields.get('query')).trim(); merchantFilter=fields.get('status'); break;
    case 'portal-login': {
      const hash=await passwordDigest(String(fields.get('password')));
      const record=data.merchants.find(item=>item.active && item.login===String(fields.get('login')).trim() && item.passwordHash===hash);
      if (!record) return formError(form,'账号或密码错误，或商户已停用');
      merchantId=record.id;
      sessionStorage.setItem('portalMerchant',merchantId);
      portalView='接入配置';
      render();
      return;
    }
    case 'merchant-form': {
      const callback = callbackValue(form);
      if(callback===null) return;
      const name = String(fields.get('name')).trim();
      if(!name) return toast('请输入商户名称');
      const existing = data.merchants.find(x=>x.id===fields.get('id'));
      const record = {name,contact:fields.get('contact'),callback};
      if(existing) Object.assign(existing,record);
      else {
        const id = 'M-'+(1001+data.merchants.length);
        const created={...record,id,active:true};
        const password=await provisionMerchant(created);
        data.merchants.push(created);
        log(created,'新增商户','成功',name);
        save();
        modal.close();
        render();
        return showCredentials(created,password);
      }
      log(existing||data.merchants.at(-1),existing?'更新商户':'新增商户','成功',name);
      modal.close();
      toast('商户已保存');
      break;
    }
    case 'callback': {
      if(!m?.active) return;
      const callback = callbackValue(form);
      if(callback===null) return;
      m.callback = callback;
      log(m,'更新回调地址','成功',callback||'已清空回调地址');
      toast('回调配置已保存');
      break;
    }
    case 'rotate-form':
      if(!m?.active) return;
      m.secret='sk_'+crypto.randomUUID();
      log(m,'轮换接入密钥','成功','已生成新密钥');
      modal.close();
      toast('接入密钥已轮换');
      break;
    case 'play-config': {
      const selectedWay = availableWays.find(item=>item.key===fields.get('key'));
      if (!selectedWay) return;
      const {key,way} = selectedWay;
      const active = fields.get('enabled')==='yes';
      if (!active && !availableWays.some(item=>item.key!==key && enabled(item.key))) {
        return formError(form,'请至少保留一个启用的玩法。');
      }
      const base = Number(fields.get('base'));
      const validOdds = rate => Number.isFinite(rate) && rate>=1 && rate<=10000 && pointsRounded(rate)===rate;
      const individual = individuallyPriced(key,way);
      const overrides = individual ? way.options.map(({label})=>[label,fields.get('number-'+label)]).filter(([,rate])=>rate) : [];
      const threeHit = key===threeOfTwo?Number(fields.get('three-hit')):undefined;
      const mixedHit = key===twoSpecial?Number(fields.get('mixed-hit')):undefined;
      const altOverrides = alternateOdds(key)!==undefined
        ? way.options.map(({label})=>[label,fields.get('alternate-'+label)]).filter(([,rate])=>rate)
        : [];
      if (!validOdds(base) || altOverrides.some(([,rate])=>!validOdds(Number(rate))) || (mixedHit!==undefined&&!validOdds(mixedHit)) || (threeHit!==undefined&&!validOdds(threeHit)) || overrides.some(([,rate])=>!validOdds(Number(rate)))) return formError(form,'赔率须在 1–10000 之间，最多两位小数。');
      data.playSettings[key] = {enabled:active,base,threeHit,mixedHit,numbers:Object.fromEntries(overrides.map(([label,rate])=>[label,Number(rate)])),alternateNumbers:Object.fromEntries(altOverrides.map(([label,rate])=>[label,Number(rate)]))};
      toast('玩法配置已保存');
      break;
    }
    case 'role-form': {
      const id = fields.get('record'), name = String(fields.get('name')).trim();
      if (id==='administrator') return;
      if (!name || data.roles.some(role=>role.id!==id && role.name===name)) return formError(form,'请输入唯一的角色名称。');
      const role = data.roles.find(item=>item.id===id);
      const selected = fields.getAll('permission').filter(page=>permissions.includes(page));
      if (role) Object.assign(role,{name,permissions:selected});
      else data.roles.push({id:crypto.randomUUID(),name,permissions:selected});
      modal.close();
      toast('角色已保存');
      break;
    }
    case 'staff-form': {
      const id = fields.get('record'), account = String(fields.get('account')).trim(), name = String(fields.get('name')).trim();
      const current = data.adminAccounts.find(item=>item.id===id);
      if (!account || !name || data.adminAccounts.some(item=>item.id!==id && item.account.toLowerCase()===account.toLowerCase())) {
        return formError(form,'请输入姓名和唯一的登录账号。');
      }
      if (id==='A-1001') current.name = name;
      else {
        const roleId = fields.get('role');
        if (!data.roles.some(role=>role.id===roleId)) return formError(form,'请选择有效的角色。');
        const changes = {account,name,roleId,active:fields.get('status')==='on'};
        if (current) Object.assign(current,changes);
        else data.adminAccounts.push({id:'A-'+(1001+data.adminAccounts.length),createdAt:stamp(),...changes});
      }
      modal.close();
      toast('后台账号已保存');
      break;
    }
    case 'user-search': userQuery = String(fields.get('query')).trim(); break;
    case 'way-filter-form':
      orderWays=new Set(fields.getAll('way'));
      orderQuery=document.querySelector('#order-search input[name="query"]').value.trim();
      modal.close();
      break;
    case 'order-search':
      orderQuery = String(fields.get('query')).trim();
      break;
    case 'bet-settings': {
      const mode = fields.get('mode');
      if (!['cart','direct'].includes(mode)) return;
      data.betMode = mode;
      modal.close();
      toast('投注设置已保存');
      break;
    }
    case 'wallet-form': {
      const points = Number(fields.get('points')), kind = fields.get('kind');
      if (!['充值','提现'].includes(kind)) return;
      if (!Number.isInteger(points) || points<1 || points>1000000) return formError(form,'请输入 1–1,000,000 的整数金额。');
      if (kind==='提现' && points>data.wallet.balance) return toast('余额不足');
      walletChange(kind,kind==='充值'?points:-points,'模拟'+kind);
      modal.close();
      playView='余额记录';
      toast(kind+'已完成');
      break;
    }
    case 'close-issue-form':
      data.current.closed = true;
      modal.close();
      toast('本期已封盘');
      break;
    case 'draw-form': {
      if (accepting() || Number(fields.get('issue'))!==data.current.issue) return formError(form,'期次状态已变化，请关闭后重新打开。');
      const raw = String(fields.get('main')).trim().split(/[\s,，]+/);
      const result = [...raw,String(fields.get('special'))].map(Number);
      if (raw.length!==6 || raw.some(value=>!/^\d{1,2}$/.test(value)) ||
          result.some(n=>!Number.isInteger(n)||n<1||n>49) || new Set(result).size!==7) {
        return formError(form,'请输入 7 个互不重复的号码，范围为 01–49。');
      }
      const draw = {issue:data.current.issue,numbers:result,time:stamp(),zodiacYear:currentZodiacYear()};
      modal.close();
      return previewSettlement(draw,'开奖结算');
    }
    case 'commit-settlement': {
      if (!pendingSettlement) return;
      const {draw,kind,signature} = pendingSettlement;
      if (kind==='开奖结算' && (accepting()||draw.issue!==data.current.issue)) return formError(form,'期次状态已变化，请重新录入。');
      const plan = settlementPlan(draw);
      if (signature!==planSignature(plan)) {
        modal.close();
        return previewSettlement(draw,kind);
      }
      if (!settleDraw(draw,form,plan,kind)) return;
      if (kind==='开奖结算') {
        data.draws.unshift(draw);
        data.current = {issue:draw.issue+1,deadline:Date.now()+demoInterval,closed:false};
      }
      pendingSettlement = undefined;
      settlementIssue = String(draw.issue);
      adminView = '运营结算';
      modal.close();
      toast('结算已完成');
      break;
    }
    case 'pool-form': {
      const delta=Number(fields.get('delta')), reason=String(fields.get('reason')).trim();
      const balance=pointsRounded(data.pool.balance+delta);
      if (!Number.isInteger(delta)||!delta||Math.abs(delta)>100000000||!reason||balance<0) {
        return formError(form,'请输入有效的调整金额和原因，调整后余额须大于或等于 0。');
      }
      data.pool.balance = balance;
      data.pool.records.unshift({time:stamp(),delta,balance,reason});
      modal.close();
      toast('奖池余额已更新');
      break;
    }
    case 'order-form': {
      if(submitting||!pendingBatch||readOnly)return;
      submitting=true;
      const {orders,fromCart}=pendingBatch;
      const payload=JSON.stringify([data.current.issue,orders]);
      const storage='pending-bet:'+memberKey;
      try{
        const saved=JSON.parse(sessionStorage.getItem(storage)||'null');
        const id=saved?.payload===payload?saved.id:crypto.randomUUID();
        sessionStorage.setItem(storage,JSON.stringify({payload,id}));
        await betApi('bet',{id,issue:orders[0].issue,orders});
        sessionStorage.removeItem(storage);
        if(fromCart)cart=[];else orders.forEach(o=>drafts.delete(o.way));
        pendingBatch=undefined;orderQuery='';orderWays=new Set();orderStatus='pending';playView='注单查询';
        modal.close();await refreshMember();render();toast('注单已提交');
      }catch(error){formError(form,error.message||'网络中断，请重试原注单');
        if(error.remaining>0){
          const fill=document.createElement('button');fill.type='button';fill.textContent='每注填入 '+error.remaining.toFixed(2)+' 元';
          form.querySelector('[role=alert]').append(fill);
          fill.onclick=()=>{stakeText=String(error.remaining);const adjusted=orders.map(o=>({...o,stake:error.remaining,points:pointsRounded(o.bets*error.remaining)}));modal.close();confirmOrders(adjusted,fromCart);};
        }}
      finally{submitting=false;}
      return;
    }
    default: return;
  }
  save();
  render();
});
window.addEventListener('hashchange',render);
window.addEventListener('storage',event=>{
  if (event.key!=='caixu-demo-v1' || !event.newValue) return;
  try { data = JSON.parse(event.newValue); } catch { return; }
  render();
});
save();
let wasAccepting = accepting();
setInterval(()=>{
  const nowAccepting = accepting();
  if (nowAccepting!==wasAccepting && !modal.open) {
    wasAccepting = nowAccepting;
    render();
  } else timer();
},1000);
render();

if(memberKey){refreshMember();setInterval(()=>{if(!document.hidden)refreshMember();},2000);window.addEventListener('focus',refreshMember);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshMember();});modal.addEventListener('close',()=>{detailOrder='';});}
