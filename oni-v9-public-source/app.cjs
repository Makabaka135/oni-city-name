const fs=require('fs'),crypto=require('crypto'),http=require('http')
let DB
try{DB=require('node:sqlite').DatabaseSync}catch{DB=require('better-sqlite3')}
const db=new DB('state.db')
db.exec("CREATE TABLE IF NOT EXISTS game (id INTEGER PRIMARY KEY, body TEXT);")
const ids='GM A01 A02 B01 B02 C01 C02 D01 D02 D03'.split(' ')
if(!fs.existsSync('keys.txt'))fs.writeFileSync('keys.txt',ids.map(id=>id+' '+crypto.randomBytes(16).toString('hex')).join('\n')+'\n',{mode:0o600,flag:'wx'})
const keys=new Map(fs.readFileSync('keys.txt','utf8').trim().split('\n').map(l=>l.split(' ').reverse()))
const fresh=()=>({phase:'待开始',elapsed:0,start:0,pos:{},rev:0})
let g=JSON.parse(db.prepare('SELECT body FROM game WHERE id=1').get()?.body||'null')||fresh()
// Store only a digest of the bearer URL; never expose it in state messages.
const digest=token=>crypto.createHash('sha256').update(token).digest('hex')
const devices=new Map(Object.entries(g.deviceBindings||{}).filter(([uid,d])=>ids.includes(uid)&&uid!=='GM'&&d&&/^[a-f0-9]{64}$/.test(d.hash||'')))
delete g.deviceBindings
function storeBindings(){g.deviceBindings=Object.fromEntries(devices)}
function activeDevice(uid){
 let d=devices.get(uid)
 if(d&&(!['进行中','暂停'].includes(g.phase)||g.safetyLevel>=3||paused(uid[0])||d.exp<=Date.now()||g.duty?.[uid[0]]!==uid||d.serial!==g.serial?.[uid[0]])){devices.delete(uid);return}
 return d
}
function metroMode(uid){return g.metro?.[uid]||null}
function deviceInfo(uid){
 let d=activeDevice(uid)
 if(d)return {share:d.share,hold:d.hold,last:d.last,status:d.status,exp:d.exp}
}
function deviceControl(s){
 s.on('device',(a,cb)=>{
 if(typeof cb!=='function')return
 let uid=s.uid,x=uid[0],d=activeDevice(uid)
 if(uid==='GM'||paused(x)||g.duty[x]!==uid||a?.serial!==g.serial[x]||a.rev!==g.rev||!g.start)return cb(false)
 if(a.op==='bind'){
 if(typeof a.share!=='boolean')return cb(false)
 const token=crypto.randomBytes(24).toString('hex')
 if(!a.share){let m=metroMode(uid);forget(uid);if(m)(g.metro??={})[uid]=m}
 let now=Date.now()
 devices.set(uid,{hash:digest(token),serial:a.serial,exp:now+43200000,from:now,hold:!!metroMode(uid),share:a.share,status:'等待第一条上报'})
 save();return cb('/play/tracker/'+token+'/')
 }
 if(!d)return cb(false)
 if(a.op==='resume'){if(metroMode(uid))return cb(false);d.hold=false;d.from=Date.now();d.status='等待新定位'}
 else if(a.op==='share'){d.share=a.share===true;if(!d.share){let m=metroMode(uid);forget(uid);if(m)(g.metro??={})[uid]=m;devices.set(uid,d);d.last=null;d.from=Date.now()}}
 else return cb(false)
 save();cb(true)
 })
}
function parseFix(q){
 let p=q.location&&typeof q.location==='object'?q.location:q,c=p.coords||p
 let pair=typeof q.location==='string'?q.location.split(','):[]
 let num=v=>typeof v==='number'||typeof v==='string'&&v.trim()?Number(v):NaN
 let lat=num(c.latitude??c.lat??pair[0]),lng=num(c.longitude??c.lon??c.lng??pair[1])
 let acc=num(c.accuracy??q.accuracy),t=p.timestamp??q.timestamp
 let ts=Number.isFinite(num(t))?num(t)*(num(t)<1e11?1000:1):typeof t==='string'?Date.parse(t):NaN
 if(['false','0'].includes(String(q.valid))||!Number.isFinite(lat+lng+ts)||Math.abs(lat)>90||Math.abs(lng)>180||(lat===0&&lng===0))return
 if(!Number.isFinite(acc)||acc<0)acc=null
 return {lat,lng,acc,ts}
}
async function tracker(req,res){
 function done(code=200){res.writeHead(code,{'Cache-Control':'no-store','Content-Type':'application/json'});res.end('{}')}
 try{
 let match=req.url.match(/^\/play\/tracker\/([a-f0-9]{48})\/?(?:\?.*)?$/)
 if(!match||!['GET','POST'].includes(req.method))return done(404)
 let uid=[...devices.keys()].find(id=>activeDevice(id)?.hash===digest(match[1]))
 if(!uid)return done(403)
 let d=devices.get(uid),body='',size=0
 for await(const b of req){size+=b.length;if(size>32768)return done(413);body+=b.toString()}
 update();if(activeDevice(uid)!==d)return done(403)
 if(!g.start||metroMode(uid)||d.hold||paused(uid[0])||g.safetyLevel>=3)return done()
 let q=Object.fromEntries(new URL(req.url,'http://localhost').searchParams)
 let data=body.trim().startsWith('{')||body.trim().startsWith('[')?JSON.parse(body):Object.fromEntries(new URLSearchParams(body))
 let rows=Array.isArray(data)?data:Array.isArray(data.location)?data.location:[data]
 let now=Date.now(),fix=rows.map(o=>parseFix({...q,...o})).filter(Boolean).sort((a,b)=>b.ts-a.ts)[0]
 if(!fix){d.status='未识别坐标或时间，请检查 App 格式';return done()}
 let {ts,lat,lng,acc}=fix
 if(ts<Math.max(d.from,g.start)-1000||ts<now-90000||ts>now+15000||ts<=(d.ts||0)){d.status='忽略过期或重复报点';return done()}
 if(acc!==null&&acc>200){d.status='精度超过 200 米，建议手动报站';return done()}
 if(d.last&&now-d.last<10000)return done()
 d.ts=ts;d.last=now;d.status='已接收'
 publish()
 const msg='后台 GPS · '+lat.toFixed(5)+', '+lng.toFixed(5)+(acc===null?' · 精度未知':' ±'+Math.ceil(acc)+'m')
 g.pos[uid]=pair({two:true,geo:[lat,lng,acc],msg,short:msg,at:seconds(),share:d.share,t:ts},g.pos[uid])
 save();done()
 }catch{if(!res.headersSent)done(400)}
}

const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/play/tracker/'))return tracker(req,res)
 if(req.url.startsWith('/play/tiles/'))return jsapi(req,res)
 if(req.url!='/play/'){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'geolocation=(self)'})
 res.end(fs.readFileSync(__dirname+'/index.html'))
})
const io=new(require('socket.io').Server)(server,{path:'/play/io',maxHttpBufferSize:4096,serveClient:true})
io.use((s,next)=>{s.uid=keys.get(s.handshake.auth?.key);next(s.uid?undefined:new Error('登录码无效'))})
const finishSites=new Set('望京 望京南 大望路 九龙山 双井 西局 角门西 五道口 青年路 巴沟 大钟寺 十里堡 玉泉路 万寿路 南礼士路 复兴门 东单 建国门 永安里 四惠 四惠东 高碑店 积水潭 鼓楼大街 安定门 东直门 东四十条 朝阳门 和平门 宣武门 长椿街 阜成门 车公庄 西直门 团结湖 石佛营 朝阳站 姚家园 西红门 新宫 公益西桥 马家堡 菜市口 灵境胡同 西四 平安里 新街口 动物园 魏公村 海淀黄庄 中关村 宋家庄 刘家窑 蒲黄榆 天坛东门 磁器口 灯市口 东四 张自忠路 北新桥'.split(' '))
const quiet=["天安门东", "天安门西", "人民大学", "木樨地", "军事博物馆", "前门", "亮马桥", "万安", "八宝山", "宛平城"]
const zones=[[3, 3, 3, 3, 3, 3, 3, 3], [1, 2, 4, 0, 0, 0, 0, 1, 1, 0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 2, 2, 1], [3, 3, 3, 3, 3, 3, 3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 3], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 1, 2, 1, 3], [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 1, 3], [3, 3, 3, 3, 3, 3, 3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 1, 1, 3, 3, 3], [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [3, 3, 3, 3], [1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0], [0, 0, 0, 0, 2, 1, 1, 2, 2, 1, 1, 2, 0, 0, 0, 0, 0], [3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 3], [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [3, 3, 3, 3, 3, 3, 3, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4], [3, 3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 1, 3, 3], [1, 2, 2, 2, 2, 2, 1, 2, 1, 2, 1], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 1, 1, 2, 2, 0, 0, 0, 0, 0], [3, 3, 3], [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 0, 0, 0, 0, 0, 0], [0, 0, 0, 3, 3, 3], [0, 0, 0, 4, 3, 3], [3, 3, 3, 3, 3, 3, 3, 3, 3], [0, 0, 0, 0, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3], [0, 0, 0, 0], [0, 1]],level=["可出站","仅换乘","仅通过","禁入","通行禁玩"],cross=["苹果园", "清河站", "西二旗", "霍营", "立水桥", "马连洼", "回龙观东大街", "天通苑", "天通苑东", "东坝北"]
const teams=['A','B','C','D'],lines=require('./lines.json')
function init(){g.ghost??=['A','B'];g.news??={};g.rest??={};g.period??={}}
init()
const OPEN=Date.parse('2027-01-02T10:00:00+08:00'),CLOSE=OPEN+30600000
function schedule(){
 if(g.safetyLevel>=3||!g.plan||g.phase==='已结束'||g.phase==='终局审核')return
 let now=Date.now()
 if(g.phase==='已预约'&&now>=OPEN){
 g.phase='进行中';g.start=g.plan.start;g.protectUntil=seconds()+1200;g.match.pending=[];g.rev++;log('正式开局 · 20分钟抓捕保护期开始');persist()
 }
 if(!['进行中','暂停'].includes(g.phase))return
 const t=seconds(),remaining=Math.max(0,Math.ceil((CLOSE-now)/1000))
 if(remaining<=2700){
 let f=g.finale??={name:g.plan.station,round:0}
 f.end=t+remaining;f.mid=f.end-900;for(let q of g.match.tasks)if(q.status==='执行中')q.end=Math.min(q.end,q.zone&&f.round===1?f.mid:f.end)
 if(!remaining&&(!g.start||t<=g.match.t)){stage(t);persist()}
 else if(!g.start&&remaining&&f.round!==(remaining<=900?2:1)){stage(t);persist()}
 }
}
function reinforce(t){
 if(g.ghost.length!==1||t-(g.lastCatch||0)<3600||g.match.pending.length)return
 const pool=teams.filter(x=>!paused(x)&&!g.ghost.includes(x)&&!g.match.stats[x].trip&&g.match.stats[x].split<=t&&g.match.stats[x].shield<=t&&!(g.rest[x]>t))
 if(!pool.length)return
 let min=Math.min(...pool.map(x=>g.match.stats[x].aids))
 const options=pool.filter(x=>g.match.stats[x].aids===min)
 let x=options[crypto.randomInt(options.length)]
 g.match.stats[x].aids++;g.helper=x
 rotate([...g.ghost,x])
 log(x+' 队临时加入追捕');announce(x+' 队临时加入追捕。下次抓获结算后，被抓队成为唯一鬼队。',t)
}

function seconds(){return Math.floor((g.elapsed+(g.start?(g.plan?Math.min(CLOSE,Date.now()):Date.now())-g.start:0))/1000)}
function prune(id){
 for(const bucket of Object.values(g.news))for(const [k,p] of Object.entries(bucket)){
 if(p.id===id)delete bucket[k]
 else if(p.prev?.id===id)delete p.prev
 }
}
function forget(id){if(g.metro)delete g.metro[id];devices.delete(id);delete g.traces[id];delete g.pos[id];prune(id)}
function pair(now,old){
 if(old&&now.two&&old.two){
 if(now.t===old.t&&now.id===old.id)now.prev=old.prev
 else {const {prev,...one}=old;now.prev=one}
 }
 return now
}
function hide({id,prev,...p}){return prev?{...p,prev:hide(prev)}:p}
function persist(){storeBindings();db.prepare('INSERT OR REPLACE INTO game VALUES (1,?)').run(JSON.stringify(g))}
function pace(x,y){
 let t=seconds();if(g.ghost.includes(x)===g.ghost.includes(y))return 30;let c=g.match.stats[x].chase
 let factor=t<5400?1.25:t<19800?1:t<27900?.85:.65;return Math.round((g.ghost.includes(x)?(c>=3600?240:c>=2700?360:480):1200)*factor)
}
function due(x,y){
 return (g.lastIntel?.[x+y]??0)+pace(x,y)
}
function publish(){
 if(!g.start)return
 let now=seconds(),dirty=false
 for(let to of teams)for(let from of teams){
 if(to===from||paused(to)||paused(from))continue
 let sec=pace(to,from),next=due(to,from)
 if(now<next)continue
 let cut=next+Math.floor((now-next)/sec)*sec
 g.lastIntel??={};g.lastIntel[to+from]=cut;dirty=true
 let list=Object.entries(g.pos).filter(([id,p])=>id[0]===from&&p.share&&p.at<=cut).sort((a,b)=>b[1].t-a[1].t)
 g.news[to]??={};let old=g.news[to][from];delete g.news[to][from]
 if(list.length){let [id,p]=list[0];g.news[to][from]=pair({id,two:p.two,msg:g.ghost.includes(to)?p.msg:p.short,t:p.t,rail:p.rail,geo:p.geo,at:cut},old)}
 }
 if(dirty)persist()
}
function duty(){
 g.duty??={A:'A01',B:'B01',C:'C01',D:'D01'}
 g.serial??={A:0,B:0,C:0,D:0}
}
function issue(x,text,reward,end){
 g.match.tasks.unshift({id:crypto.randomUUID(),x,text,reward,end,status:'执行中'})
}
function announce(text,t){g.match.events.unshift({text,at:t,live:true})}
function stage(t){
 let f=g.finale
 if(!f||f.closed)return
 if(t>=f.end){
 for(let q of g.match.tasks)if(q.status==="执行中")q.status="已超时"
 f.closed=true
 for(const p of g.match.pending)if(p.finalAt&&p.finalAt<=t&&!p.expired&&!paused(p.h)&&!paused(p.x))settle(p,t)
 g.match.pending=[]
 g.elapsed=f.end*1000;g.start=0;g.phase='终局审核';g.rev++
 devices.clear();g.pos={};g.metro={};g.news={};g.traces={}
 announce('计时结束，位置已清空。等待 GM 审核并结算。',t)
 return
 }
 let round=t>=f.mid?2:1
 if(f.round===round)return
 for(let q of g.match.tasks)if(q.zone&&q.status==='执行中')q.status='已超时'
 f.round=round
 let radius=round===1?3:1
 if(g.finale){
 f.name='原地答题'
 announce('本次终局无需集合，到合适的地方再答题。',t)
 for(const x of teams){issue(x,'无需移动。任选一对开放车站，写出一条'+(round===1?'换乘一次':'不换乘')+'的线路方案。',round===1?80:160,round===1?f.mid:f.end);g.match.tasks[0].zone=true}
 return
 }

}
function standings(){
 return teams.map(x=>{
 let u=g.match.stats[x],qs=g.match.tasks.filter(q=>q.x===x)
 return {x,points:Math.floor(u.score/12)/10,caught:u.caught,lost:u.lost,free:u.free,done:qs.filter(q=>q.status==='已通过').length,total:qs.length}
 }).sort((a,b)=>b.points-a.points||b.caught-a.caught||b.free-a.free)
}

function host(t){
 if(g.finale)return stage(t)
 if(!g.mode||t<g.nextTask||g.plan&&Date.now()+1500000>CLOSE-2700000)return
 let m=g.match
 const practice=g.mode==='练习'
 const pool=require('./tasks.cjs').filter(q=>q.status==='approved'&&['交通网络','区域探索','知识推理','策略挑战'].includes(q.category))
 g.taskUsed??=[]
 let available=pool.filter(q=>!g.taskUsed.includes(q.id))
 if(!available.length){g.taskUsed=[];available=pool}
 const preferred=crypto.randomInt(100);const category=preferred<45?'区域探索':preferred<75?'交通网络':preferred<88?'知识推理':'策略挑战';const subset=available.filter(q=>q.category===category);const choices=subset.length?subset:available;const chosen=choices[crypto.randomInt(choices.length)]
 if(!practice)g.taskUsed.push(chosen.id)
 let text=practice?'演练任务 · 全队确认已收到消息，回复队伍字母。':chosen.text
 g.round=(g.round||0)+1
 const special=!practice&&g.round%3===0
 if(special)announce('特别轮 · 本轮通过任务可额外获得一张加时卡。',t)
 for(const x of teams){
 const point=g.pos[g.duty[x]],recent=point&&t-point.at<=300
 let mission=text
 if(!practice){
 mission+=chosen.mode==='field'?' 仅在允许活动且安全的普通公共空间观察；可自愿拍摄无人员、无敏感设施的普通景物，照片仅供自己参考，不上传；文字提交。不得停留妨碍通行。遇限制改用公开图片或联系GM。':' 请在安全位置作答；无需到场或额外移动。现场管理要求优先。'
 }
 issue(x,mission,special?40:20,t+(practice?300:1500))
 g.match.tasks[0].bonus=special
 if(!practice)g.match.tasks[0].bankId=chosen.id
 if(paused(x)||(chosen.mode==='field'&&restricted(x)))replaceTask(g.match.tasks[0])
 }
 g.nextTask=practice?Number.MAX_SAFE_INTEGER:t+1800
 log('服务器已向四队发放任务')
}

function setup(){duty();if(g.phase==='待开始'&&!g.plan&&(!Array.isArray(g.ghost)||g.ghost.length!==2))g.ghost=['A','B'];g.protectUntil??=0;g.safety??={};g.safetyNotice??=""
 g.traces??={};
 g.match??={t:seconds(),stats:Object.fromEntries(teams.map(x=>[x,{score:0,walk:0,wait:0,block:0,shield:0,cd:0,bag:[1,1]}])),pending:[],tasks:[],events:[],history:[]}
 for(const u of Object.values(g.match.stats)){
 for(let k of ['cabs','aids','caught','lost','free','extra','chase','rides','nextCab','split','nextSplit','splits'])u[k]??=0
 }
}
setup()
function log(msg){g.match.history.unshift([seconds(),msg]);g.match.history.length=Math.min(60,g.match.history.length)}
function paused(x){return !!g.safety?.[x]}
function grant(u,i){if(u.bag[0]+u.bag[1]+u.extra>=5)return false;if(i===2){if(u.extra>=2)return false;u.extra++}else{if(u.bag[i]>=1)return false;u.bag[i]++}return true}
function update(){
 setup();schedule()
 const m=g.match,t=Math.min(seconds(),g.finale?.end??Infinity)
 if(!g.start||t<=m.t)return
 for(let x of teams){
 const u=m.stats[x],hunter=g.ghost.includes(x)
 const delta=paused(x)?0:Math.max(0,t-Math.max(m.t,u.wait))
 if(hunter){let old=u.chase;u.chase+=delta;if(old<1800&&u.chase>=1800)grant(u,1)}
 if(!hunter)u.free+=delta
 u.score+=delta*(hunter?1:2)
 if(u.trip&&u.limit&&t-u.depart>=u.limit&&!u.over){u.over=true;log(x+' 队'+u.trip+'到时，请安全结束行程')}
 }
 for(const p of m.pending){
 if(p.expired||paused(p.h)||paused(p.x)){p.expired=true;continue;} if(p.finalAt){if(t>=p.finalAt){settle(p,t);p.expired=true}continue}
 if(!p.sent){if(t-p.when>=45)p.expired=true;continue}
 if(t-p.sent>=180){p.expired=true;log(p.h+' → '+p.x+' 裁决超时，本次不计分')}
 else if(t-p.sent>=60&&!p.dispute){p.dispute=true;log('抓捕待 GM 裁决')}
 }
 m.pending=m.pending.filter(p=>!p.expired)
 for(let q of m.tasks)if(q.status==='执行中'&&!paused(q.x)&&q.end<=t)q.status='已超时'
 for(let e of m.events)if(!e.live&&e.at<=t)e.live=true
 if(!g.finale||t<g.finale.end)reinforce(t);host(t);m.t=t;persist()
}
function rotate(arr){
 const t=seconds()
 for(let x of teams)if(arr.includes(x)!==g.ghost.includes(x)){
 let u=g.match.stats[x];u.chase=u.split=u.walk=u.wait=u.block=0
 }
 g.ghost=arr;g.news={};g.period={}
 g.lastIntel={}
 for(let a of teams)for(let b of teams)g.lastIntel[a+b]=t
}
function settle(p,t){
 const m=g.match
 if(p.settled||p.expired||t<(g.protectUntil||0)||paused(p.h)||paused(p.x)||!g.ghost.includes(p.h)||g.ghost.includes(p.x))return false
 p.settled=true
 rotate([...g.ghost.filter(x=>x!==p.h),p.x]);g.lastCatch=t;g.helper=null;for(let other of m.pending)if(other!==p)other.expired=true
 let v=m.stats[p.x];v.wait=t+900;v.block=t+2700;v.last=p.h
 m.stats[p.h].caught++;v.lost++;m.stats[p.h].score+=6000;v.score-=4800
 log(p.h+' 队抓获 '+p.x+' 队 · +50 / −40；抓捕方与被抓方交换身份，另一支鬼队继续追捕')
}
const holidaySites='故宫 景山 中山公园 劳动人民文化宫 天坛 正阳门 鼓楼 颐和园 圆明园 北海公园 北京动物园 玉渊潭 陶然亭 龙潭公园 地坛 奥林匹克森林公园 紫竹院 国家植物园 雍和宫 白云观 广济寺 法源寺 大钟寺 潭柘寺 八大处 琉璃厂 大观园 南锣鼓巷 什刹海 烟袋斜街 大栅栏 王府井 隆福寺 鸟巢 水立方 国家体育馆 五棵松 首都体育馆 工人体育场 国家会议中心 国家大剧院 北京音乐厅 国家网球中心 中央歌剧院 民族文化宫 首钢园 蓝色港湾 三里屯 798艺术区 西单 国贸 西红门荟聚 湾里 北京展览馆 首都博物馆 十里河 五道口 崇文门 公主坟 大郊亭 马连道 香山 朝阳公园 温榆河 石景山游乐园 模式口 老山 石景山雕塑公园 永定河公园 城市绿心 大运河 朝外UIC 中国非物质文化遗产馆 北京欢乐谷 环球度假区 中国国际展览中心 中国美术馆 中国科学技术馆 国家图书馆 合生汇 SKP 华熙LIVE 潘家园 新发地 南海子 园博园 北京站 北京西站 北京南站 北京北站 北京朝阳站 北京丰台站 清河站 北京东站 首都机场 大兴机场'.split(" ");
const avoidWords=[...holidaySites,...quiet,...'天安门 四通桥 木樨地 亮马河 亮马桥 府右街 南长街 新华门 中南海 长安街 人民大会堂 国家博物馆 正阳门 金水桥 人民英雄纪念碑 毛主席纪念堂 端门 午门 富强胡同 民主墙 北大红楼 北大校内 清华校内 中山公园 劳动人民文化宫 卢沟桥 中国共产党历史展览馆 三一八烈士墓 一二九运动 清华园车站 蒙藏学校 京报馆 故居 公墓 陵园 烈士 纪念 中华世纪坛 北京警察博物馆 北京市规划展览馆'.split(' ')]
function restricted(team){
 const p=g.pos[g.duty[team]]
 if(!p?.rail||seconds()-p.at>180)return false
 const name=lines[p.rail[0]][2][p.rail[1]][0]
 return quiet.includes(name)||g.match.closedSites?.includes(name)
}
function replaceTask(q){
 q.version=(q.version||0)+1;
 if(q.started&&q.started===g.rest[q.x])delete g.rest[q.x]
 q.hold=0;delete q.started;delete q.answer
 const options=require('./tasks.cjs').filter(v=>v.status==='approved'&&['假日备用','应急原地'].includes(v.category));const chosen=options[crypto.randomInt(options.length)];q.text='避让替代题 · '+chosen.text;q.bankId=chosen.id
 q.status='执行中';q.remote=true
}
function interrupt(){
 const m=g.match
 m.pending=m.pending.filter(p=>!restricted(p.h)&&!restricted(p.x))
 for(const q of m.tasks)if(q.hold&&q.status==='执行中'&&restricted(q.x))replaceTask(q)
}
function standingRank(side){return 1+teams.filter(x=>g.match.stats[x].score>g.match.stats[side].score).length}
function auditGM(op,team,reason){
 const m=g.match;m.audit??=[];m.audit.unshift({at:seconds(),op,team:team||null,reason:typeof reason==='string'?reason.slice(0,200):undefined});m.audit.length=Math.min(500,m.audit.length)
}
function playerTask(q){return Object.fromEntries(['id','x','text','reward','end','status','answer','version','submission','hold','started','extended','remote','bonus','zone'].filter(k=>Object.hasOwn(q,k)).map(k=>[k,q[k]]))}
function snapshot(side,gm){
 let m=g.match
 return {protectRemaining:Math.max(0,(g.protectUntil||0)-seconds()), safetyLevel:g.safetyLevel||1,safety:gm?g.safety:{[side]:g.safety[side]},safetyNotice:g.safetyNotice,rank:gm||g.finale?null:standingRank(side),closedSites:m.closedSites||[],quietHere:!gm&&restricted(side),center:gm?g.plan?.station:undefined,helper:g.helper,aidAt:(g.lastCatch||0)+3600,zoneList:g.plan?.list||[],scheduled:!!g.plan,results:g.phase==='已结束'||gm?g.results:undefined,finale:g.finale,next:gm?{}:Object.fromEntries(teams.filter(x=>x!==side).map(x=>[x,due(side,x)])),points:teams.map(x=>gm||x===side&&!g.finale?Math.floor(m.stats[x].score/12)/10:null),stats:gm?m.stats:{[side]:m.stats[side]},
 adjustments:gm?(m.adjustments||[]).slice(0,100):undefined,history:gm?m.history.slice(0,60):[],audit:gm?(m.audit||[]).slice(0,100):undefined,tasks:m.tasks.filter(q=>gm||q.x===side).map(q=>gm?{...q,criteria:require('./tasks.cjs').find(b=>b.id===q.bankId)?.criteria}:playerTask(q)),events:m.events.filter(e=>e.live),
 pending:m.pending.filter(p=>gm||p.h===side||p.sent&&p.x===side)}
}
// Exact, conservative positive-only grading; ambiguous answers remain in GM queue.
function autoGrade(q){
 if(!q.bankId||q.hold)return false
 const b=require('./tasks.cjs').find(b=>b.id===q.bankId&&b.status==='approved');
 if(!b)return false
 const norm=v=>v.normalize('NFKC').toUpperCase().replace(/[\s\p{P}]/gu,'');
 const answer=q.answer.trim().normalize('NFKC');
 if(b.kind==='文化推理'&&!b.criteria.startsWith('合理'))return norm(answer)===norm(b.criteria);
 if(b.kind==='应急'){
 const expected=b.criteria.match(/-?\d+/g),actual=answer.match(/-?\d+/g);
 return !!actual&&actual.join(',')===expected.join(',')&&/^[\d\s,，、;；:：\[\]（）()。总和为等于=项第]+$/u.test(answer);
 }
 if(b.kind==='备用'){
 const expected=b.criteria.match(/冗余(-?\d+)分钟/);if(!expected)return false;
 const n=Number(expected[1]);const m=answer.match(/^(?:剩余)?(冗余|超时)?\s*[:：=]?\s*(-?\d+)\s*(?:分钟)?[。]?$/);
 return !!m&&(m[1]==='超时'?-Number(m[2]):Number(m[2]))===n&&!(m[1]==='超时'&&Number(m[2])<0);
 }
 if(b.kind.startsWith('线路解谜')){
 const clean=v=>v.normalize('NFKC').replace(/\s/g,'').replace(/(?:→|->|—|－|[，,、；;：:。])/g,'|').replace(/\|+/g,'|').replace(/\|$/,'');
 const a=clean(answer),e=clean(b.criteria);
 if(a===e)return true;
 const strip=v=>v.replace(/正确中间顺序|反向为|反向顺序|正确顺序|区间数为|区间数|个区间/g,'');
 return strip(a)===strip(e);
 }
 if(b.kind==='虚拟资源取舍'){
 // Require an explicit exhaustive-enumeration justification, not just a guessed result.
 const m=answer.match(/^(?:最高(?:收益)?)[：:= ]*(\d+)[；;,， ]+(?:选择)?组合[：:= ]*([A-D](?:[、,+ ]?[A-D]){0,3})[；;,， ]+(?:理由[：:]?)?枚举(?:全部)?16种组合[，,；; ]*(?:筛选|排除超预算后比较|比较)(?:预算内组合|可行组合|收益)?[。]?$/i);
 if(!m)return false;
 const budget=Number(b.text.match(/预算(\d+)/)?.[1]);const items=[...b.text.matchAll(/([A-D])\((\d+),(\d+)\)/g)];if(items.length!==4||!Number.isFinite(budget))return false;
 let best=-1,valid=[];for(let mask=0;mask<16;mask++){let cost=0,value=0,combo='';for(let i=0;i<4;i++)if(mask&(1<<i)){combo+=items[i][1];cost+=Number(items[i][2]);value+=Number(items[i][3])}if(cost>budget)continue;if(value>best){best=value;valid=[]}if(value===best)valid.push(combo)}
 return Number(m[1])===best&&valid.includes([...m[2].toUpperCase().replace(/[^A-D]/g,'')].sort().join(''));
 }
 // Strategy requires justification; never auto-award on result alone.
 return false
}
function awardTask(q,auto=false){
 const u=g.match.stats[q.x];q.status='已通过';u.score+=120*q.reward;q.award={points:120*q.reward,auto,bonus:false};if(q.bonus)q.award.bonus=!!grant(u,2)
}
function actions(s){
 s.on('act',(a,cb)=>{
 if(!a||typeof a!=='object'||typeof cb!=='function')return
 update()
 const reply=cb;const key=typeof a.requestId==='string'&&/^[a-zA-Z0-9-]{16,80}$/.test(a.requestId)?s.uid+':'+a.rev+':'+a.requestId:null;const ledger=g.match.requests??=[];const prior=key&&ledger.find(r=>r.key===key);const fingerprint=crypto.createHash('sha256').update(JSON.stringify(a)).digest('hex');if(prior)return prior.fingerprint&&prior.fingerprint!==fingerprint?reply('请求编号冲突'):reply(null,prior.id);
 cb=(err,id)=>{if(!err&&key){ledger.unshift({key,id,fingerprint});ledger.length=Math.min(ledger.length,2000);persist()}reply(err,id)}
 let m=g.match,t=seconds(),gm=s.uid==='GM',h=s.uid[0],x=a.x,u=m.stats[h],p=m.pending.find(p=>p.id===a.id),q=m.tasks.find(q=>q.id===a.id)
 const no=(msg='当前状态不允许此操作')=>cb(msg),id=crypto.randomUUID(),team=teams.includes(x),hunt=g.ghost.includes(h)
  if(t<(g.protectUntil||0)&&['card','cancel','witness','send','dispute','accept','reject'].includes(a.op))return no('开局保护期内禁止抓捕及抓捕确认，剩余 '+Math.ceil(g.protectUntil-t)+' 秒')
 if(!gm&&!teams.includes(h))return no('无效队伍');
 if(!gm&&['card','cancel','witness','send','dispute','accept','reject'].includes(a.op))return no('抓捕已改为微信报备，请直接联系 GM；玩家端不再受理线上抓捕申请');
 if(!gm&&g.safetyLevel>=3)return no("全场安全暂停，请停止竞争");
 if(!gm&&paused(h))return no('安全暂停中，请联系 GM 恢复');
 if((!g.start&&!(gm&&g.phase==='终局审核'&&['pass','fail','bonus','undoReview','undoBonus'].includes(a.op)))||a.rev!==g.rev)return no('请在进行中的对局操作')
 if(!gm&&u.split>t&&u.scout===s.uid&&['card','use','submit','bike','hold','railride','taxi','arrive'].includes(a.op))return no('侦察员暂不能执行该操作')
 if(!gm&&['card','hold','witness','send','use'].includes(a.op)&&restricted(h))return no('当前报站处于避让区，请停止游戏，正常离开')
 if(a.op==='card'&&team&&restricted(x))return no('当前不能亮牌，请听从现场安排')
 if(gm&&['card','cancel','witness','send','dispute','taxi','join','submit'].includes(a.op))return no('仅玩家可操作');
 switch(a.op){
 case 'closeSite':case 'openSite':{
 if(!gm||typeof a.site!=='string'||!lines.some((line,i)=>line[2].some(([n],j)=>n===a.site&&zones[i][j]!==3)))return no()
 const name=a.site; m.closedSites??=[]
 if(a.op==='closeSite'){
 if(m.closedSites.includes(name))return no()
 m.closedSites.push(name)
 if(g.finale?.name===name){g.finale.name='原地答题';for(const task of m.tasks)if(task.zone&&task.status==='执行中')replaceTask(task)}
 for(const task of m.tasks)if(task.status==='执行中'&&task.text.includes(name))replaceTask(task)
 interrupt()
 }else m.closedSites=m.closedSites.filter(n=>n!==name)
 log(name+(a.op==='closeSite'?' · 临时停止游戏':' · 恢复原规则'));break
 }
 case 'replace':
 if(!gm||!q||!['执行中','待审核'].includes(q.status)||q.end<=t||q.remote)return no('仅能替换未截止的原题')
 replaceTask(q);log(q.x+' 队已换等分题');break
 case 'finale':{
 if(!gm||g.plan||g.finale||m.pending.length||!Number.isInteger(a.l)||!Number.isInteger(a.j))return no('请先处理抓捕或选择车站')
 let station=lines[a.l]?.[2]?.[a.j]
 if(!gm||!station||m.closedSites?.includes(station[0])||!finishSites.has(station[0])||zones[a.l][a.j]!==0)return no('请选择 GM 列表中的候选站')
 let duration=g.mode==='练习'?180:2700
 g.finale={name:station[0],mid:t+Math.floor(duration*2/3),end:t+duration,round:0}
 for(let task of m.tasks)if(task.status==='执行中')task.end=Math.min(task.end,g.finale.end)
 stage(t);break
 }
 case 'extend':
 if(gm||!q||q.x!==h||q.status!=='执行中'||q.extended||!u.extra||u.wait>t||g.finale||u.scout===s.uid&&u.split>t)return no()
 q.extended=true;q.end+=300;u.extra--;break
 case 'split':return no('所有队伍共同移动，不设专属分队权限');
 case 'join':if(h!=='A'||u.split<=t)return no();u.split=0;break
 case 'hold':
 if(gm||!q||q.x!==h||!q.hold||q.started||q.status!=='执行中'||u.trip||g.rest[h]>t||t+q.hold>q.end)return no('请先安全下车并预留足够任务时间')
 q.started=t+q.hold;g.rest[h]=q.started;break
 case 'bike':
 if(gm||u.trip||u.wait>t||g.rest[h]>t||m.pending.some(z=>z.x===h||z.h===h))return no()
 u.trip='共享单车';u.limit=900;u.depart=t;u.over=false;break
 case 'railride':
 if(gm||m.pending.some(z=>z.x===h||z.h===h)||u.trip||u.wait>t||!hunt&&u.rides>=3||g.rest[h]>t)return no()
 if(!hunt)u.rides++
 u.limit=0;u.over=false;u.trip='市郊铁路';u.depart=t;break
 case 'taxi':
 if(!hunt||m.pending.some(z=>z.h===h)||u.wait>t||u.trip||u.cabs>=3||g.rest[h]>t)return no()
 u.cabs++;u.limit=1200;u.over=false;u.trip='出租车';u.depart=t;break
 case 'arrive':
 if(gm||!u.trip)return no()
 u.limit=0;u.over=false;
 u.trip='';break

 case 'card':
 if(!team||a.car||a.safe!==true||paused(x))return no('仅允许安全开放空间内的非接触确认');
 if(u?.trip||m.stats[x]?.trip)return no('登记乘车中，双方安全下车后再亮牌')
 if(!team||!hunt||g.ghost.includes(x)||u.wait>t||u.block>t&&u.last===x||m.stats[x].shield>t)return no('身份、等待期或保护期不允许抓捕')
 if(m.pending.some(z=>z.finalAt||z.x===x||z.h===h))return no('已有亮牌流程，等待处理')
 m.pending.push({h,x,id,when:t,by:s.uid,car:a.car===true});break
 case 'cancel':
 if(!p||p.sent||p.by!==s.uid)return no()
 m.pending=m.pending.filter(z=>z!==p);break
 case 'witness':
 if(!p||p.h!==h||p.by===s.uid||p.sent||p.witness||!hunt||u.trip||a.present!==true)return no()
 p.witness=s.uid;break
 case 'send':
 if(!p?.witness)return no('还需要另一名同队在场成员确认')
 if(!p||p.by!==s.uid||p.sent||t-p.when<2||m.stats[p.x].shield>t)return no()
 p.sent=t;break
 case 'dispute':
 if(!p?.sent||p.finalAt||p.x!==h)return no()
 p.dispute=true;break
 case 'gmCatch':{
 if(!gm)return no('仅 GM 可登记线下抓捕')
 const hunter=a.h,caught=a.x
 if(!teams.includes(hunter)||!teams.includes(caught)||hunter===caught)return no('请选择两支不同的有效队伍')
 if(t<(g.protectUntil||0))return no('开局保护期内禁止抓捕，剩余 '+Math.ceil(g.protectUntil-t)+' 秒')
 if(g.safetyLevel>=3||paused(hunter)||paused(caught))return no('安全暂停期间不能结算抓捕')
 if(g.ghost.length!==2)return no('当前鬼队配置不是两队，请先检查角色设置')
 if(!g.ghost.includes(hunter)||g.ghost.includes(caught))return no('队伍身份已变化，请刷新后重新选择')
 if(m.pending.some(z=>!z.expired))return no('仍有旧版线上抓捕申请，请先在 GM 面板撤销或处理')
 const record={id:crypto.randomUUID(),h:hunter,x:caught,when:t,by:'GM 微信报备',sent:t,witness:'GM线下核实',settled:false,expired:false}
 settle(record,t);if(!record.settled)return no('抓捕结算未通过服务器校验')
 log('GM 根据微信报备登记抓捕：'+hunter+' 队 → '+caught+' 队')
 auditGM('gm.catch',hunter+'→'+caught,'微信报备；GM已线下核实；立即结算')
 break
 }
 case 'accept':case 'reject':
 if(!p||(!gm&&(!p.sent||p.x!==h||p.dispute||a.op==='reject')))return no()
 if(a.op==='accept'){
 if(!p.sent||!p.witness||p.finalAt||p.expired||!g.ghost.includes(p.h)||g.ghost.includes(p.x)||paused(p.h)||paused(p.x))return no()
 if(g.finale&&t+30>g.finale.end)return no('剩余时间不足以完成确认')
 if(m.pending.some(z=>z.finalAt))return no('另一项抓捕已确认，等待结算')
 p.finalAt=t+30
 log(p.h+' → '+p.x+' 已确认，30 秒内 GM 可撤销')
 }else{m.pending=m.pending.filter(z=>z!==p);log('GM 撤销一项抓捕申请')}
 break
 case 'give':if(!gm||!team||![0,1,2].includes(a.item)||!grant(m.stats[x],a.item))return no('道具容量已满');break
 case 'use':
 if(gm||u.cd>t||u.wait>t)return no()
 if(a.item===0&&!hunt&&u.shield<=t&&u.bag[0]&&!m.pending.some(z=>z.x===h&&z.sent)){u.shield=t+480;m.pending=m.pending.filter(z=>z.x!==h)}
 else if(a.item===1&&hunt&&u.bag[1]&&team&&!g.ghost.includes(x)){
 let b=Object.entries(g.pos).filter(([k,v])=>k[0]===x&&v.share).sort((a,b)=>b[1].t-a[1].t)[0]
 if(paused(x)||!b||t-b[1].at>=300)return no('没有 5 分钟内的授权报点，未扣道具')
 let [k,v]=b;g.news[h]??={};g.news[h][x]=pair({id:k,two:v.two,msg:v.msg,t:v.t,rail:v.rail,geo:v.geo,at:t},g.news[h][x])
 }else return no()
 u.bag[a.item]--;u.cd=t+600;break
 case 'task':case 'event':
 if(g.finale&&t+a.min*60>g.finale.end)return no('时间超出终局结束时刻')
 if(!gm||typeof a.text!=='string'||!a.text.trim()||a.text.length>300||!Number.isInteger(a.min)||a.min<0||a.min>600)return no('请检查分钟数及内容')
 if(a.op==='task'&&[...avoidWords,...(m.closedSites||[])].some(n=>a.text.normalize('NFKC').replace(/[\s\p{P}]/gu,'').includes(n)))return no('地点需避让，请改为异地查图题')
 if(a.op==='task'&&a.hold&&team&&restricted(x))return no('该队目前不能安排停留')
 if(a.op==='task'&&/举白纸|横幅|标语|政治|模仿集会|演讲|陌生人|桥上|执勤|安保|拍摄|天安门|四通桥|人民大学|中南海|长安街|前门|人民大会堂|军事|军区|军营|部队|政府|机关|使馆|驻地|警卫|岗哨|安检|纪念|故宫|景区|馆内|购票|门票|预约|翻墙|拍照|合影|录像|跟拍|摄像|录音|举牌|喊口号|校园|入校|游行|示威|广场集结|八一大楼|钓鱼台|玉泉山|新华社|新华门|木樨地/.test(a.text.normalize('NFKC').replace(/[\s\p{P}]/gu,'')))return no('触发活动避让词，请换成无需到场的普通任务')
 if(a.op==='event')m.events.unshift({text:a.text,at:t+a.min*60,live:!a.min})
 else if(team&&a.min&&[0,300,600].includes(a.hold??0)&&(a.hold??0)<a.min*60&&(!g.finale||t+a.min*60<=g.finale.end)&&[20,40,60].includes(a.reward))m.tasks.unshift({x,id,hold:a.hold||0,text:a.text,reward:a.reward,end:t+a.min*60,status:'执行中'})
 else return no()
 break
 case 'submit':
 if(q&&(a.version??0)!==(q.version||0))return no('任务已更新，请刷新后提交');
 if(q?.hold&&(!q.started||t<q.started))return no('需完成任务停留')
 if(!q||q.x!==h||q.status!=='执行中'||typeof a.text!=='string'||!a.text.trim()||a.text.length>200)return no()
 if(t>=q.end)return no('任务已截止');q.answer=a.text;q.submission=(q.submission||0)+1;q.status='待审核';if(autoGrade(q))awardTask(q,true);break
 case 'pass':case 'fail':
 if(q&&(a.version??0)!==(q.version||0))return no('任务已更新，请重新审核');
 if(q&&(a.submission??0)!==(q.submission||0))return no('回复已更新，请重新审核');
 if(!gm||q?.status!=='待审核'||paused(q.x)&&g.phase!=='终局审核')return no()
 if(a.op==='pass'){awardTask(q)}
 else q.status=g.phase==='终局审核'?'未通过':q.end>t?'执行中':'已超时'
 break
 case 'undoReview':
 if(!gm||!q||q.status!=='已通过'||!q.award||q.award.bonus||typeof a.reason!=='string'||!a.reason.trim()||(a.submission??0)!==(q.submission||0)||(a.version??0)!==(q.version||0))return no('仅可撤销未发放额外道具的本版审核');
 m.stats[q.x].score-=q.award.points;delete q.award;q.status='待审核';break
 case 'undoBonus':{
 const entry=(m.adjustments||[]).find(e=>e.id===a.id);
 if(!gm||!entry||entry.undone||typeof a.reason!=='string'||!a.reason.trim())return no('不可撤销该调分');
 m.stats[entry.x].score-=entry.n*120;entry.undone=true;x=entry.x;break
 }
 case 'bonus':
 if(!gm||typeof a.reason!=='string'||!a.reason.trim()||!team||!Number.isInteger(a.n)||!a.n||Math.abs(a.n)>500)return no()
 m.stats[x].score+=a.n*120;(m.adjustments??=[]).unshift({id,x,n:a.n,reason:a.reason.slice(0,120)});m.adjustments.length=Math.min(500,m.adjustments.length);log(x+' 队调分 '+a.n+' · '+a.reason.slice(0,120));break
 default:return no()
 }
 if(gm&&a.op!=='gmCatch')auditGM(a.op,team?x:q?.x||p?.x||null,a.reason)
 if(key){ledger.unshift({key,id,fingerprint});ledger.length=Math.min(ledger.length,2000)}
 save();reply(null,id)
 })
}
function tick(){
 update()
 let count=devices.size;for(const uid of devices.keys())activeDevice(uid);if(count!==devices.size)persist()
 publish()
 const online=[...new Set([...io.sockets.sockets.values()].map(s=>s.uid))]
 for(const s of io.sockets.sockets.values()){
 const see=id=>s.uid==='GM'||s.uid[0]===id[0]
 const side=s.uid[0],gm=s.uid==='GM'
 const news=Object.fromEntries(Object.entries(g.news[side]||{}).map(([k,p])=>[k,hide(p)]))
 s.emit('state',{metro:metroMode(s.uid),metroDiagnostics:Object.fromEntries(Object.entries(g.duty).filter(([x])=>gm||x===side).map(([x,id])=>[x,metroMode(id)])),device:deviceInfo(s.uid),deviceDiagnostics:Object.fromEntries(Object.entries(g.duty).filter(([x])=>gm||x===side).map(([x,id])=>[x,deviceInfo(id)||null])),mode:g.mode||'手动',leaders:gm?g.duty:{[side]:g.duty[side]},serial:g.serial[side],match:snapshot(side,gm),me:s.uid,ghost:g.ghost,news,rest:gm?g.rest:{[side]:g.rest[side]}, phase:g.phase,rev:g.rev,seconds:seconds(),online:online.filter(see),pos:Object.fromEntries(Object.entries(g.pos).filter(([id])=>see(id)))})
 }}
function save(){persist();tick()}
const https=require('https'),quota=new Map()
function web(path,args,key){
 return new Promise((ok,no)=>{
 let req=https.get('https://restapi.amap.com/v3/'+path+'?'+new URLSearchParams({...args,key}),{signal:AbortSignal.timeout(8000)},res=>{
 let chunks=[],size=0
 res.on('error',no).on('data',x=>{if((size+=x.length)>3000000)res.destroy(Error());else chunks.push(x)}).on('end',()=>{
 try{
 let b=Buffer.concat(chunks)
 if(path==='staticmap'&&/^image\/(png|jpeg)/.test(res.headers['content-type']))return ok(b)
 let data=JSON.parse(b)
 if(data.status==='1'&&data.locations)return ok(data.locations)
 let err=Error();if(/^\d{5}$/.test(data.infocode))err.codeMap=data.infocode;no(err)
 }catch(e){no(e)}
 })
 });req.on('error',no)
 })
}

async function amapJson(path,args,key){
 return new Promise((ok,no)=>{
  const req=https.get('https://restapi.amap.com/v3/'+path+'?'+new URLSearchParams({...args,key}),{signal:AbortSignal.timeout(12000)},res=>{
   let chunks=[],size=0
   res.on('error',no).on('data',b=>{if((size+=b.length)>2000000)res.destroy(Error('高德响应过大'));else chunks.push(b)}).on('end',()=>{
    try{const data=JSON.parse(Buffer.concat(chunks));if(data.status==='1')ok(data);else{const e=Error('高德服务错误 '+(data.infocode||'未知'));e.codeMap=data.infocode;no(e)}}catch(e){no(e)}
   })
  })
  req.on('error',no)
 })
}
async function geocodeStart(address,key){
 const data=await amapJson('geocode/geo',{address,city:'北京',output:'JSON'},key)
 const item=data.geocodes?.[0]
 if(!item?.location)throw Error('无法识别起点：'+address)
 const xy=item.location.split(',').map(Number)
 if(xy.length!==2||!xy.every(Number.isFinite))throw Error('起点坐标异常：'+address)
 return {address,formatted:item.formatted_address||address,location:xy.join(',')}
}
async function transitSeconds(origin,destination,key){
 const data=await amapJson('direction/transit/integrated',{origin,destination,city:'北京',strategy:0,nightflag:0,extensions:'base',output:'JSON'},key)
 const durations=(data.route?.transits||[]).map(r=>Number(r.duration)).filter(n=>Number.isFinite(n)&&n>0)
 if(!durations.length)throw Error('没有可用公共交通路线')
 return Math.min(...durations)
}
async function validateTeamStarts(starts,key){
 const teamNames=['A','B','C','D'],resolved={}
 for(const x of teamNames)resolved[x]=await geocodeStart(starts[x],key)
 if(new Set(teamNames.map(x=>resolved[x].location)).size!==4)throw Error('四队起点不能是同一地理坐标')
 const pairs=[]
 const jobs=[]
 for(let i=0;i<teamNames.length;i++)for(let j=i+1;j<teamNames.length;j++){
  const a=teamNames[i],b=teamNames[j]
  jobs.push((async()=>{
   const [abResult,baResult]=await Promise.allSettled([
    transitSeconds(resolved[a].location,resolved[b].location,key),
    transitSeconds(resolved[b].location,resolved[a].location,key)
   ])
   const ab=abResult.status==='fulfilled'?abResult.value:null
   const ba=baResult.status==='fulfilled'?baResult.value:null
   const minimum=ab!==null&&ba!==null?Math.min(ab,ba):null
   pairs.push({
    pair:a+'—'+b,
    ab:ab===null?null:Math.ceil(ab/60),
    ba:ba===null?null:Math.ceil(ba/60),
    minimum:minimum===null?null:Math.ceil(minimum/60),
    secondsAB:ab,secondsBA:ba,
    ok:minimum!==null&&minimum>=600,
    error:ab===null||ba===null?'至少一个方向没有可用路线':undefined
   })
  })())
 }
 await Promise.all(jobs)
 pairs.sort((a,b)=>a.pair.localeCompare(b.pair))
 const ghostOptions=[]
 for(let i=0;i<teamNames.length;i++)for(let j=i+1;j<teamNames.length;j++){
  const ghosts=[teamNames[i],teamNames[j]]
  const humans=teamNames.filter(x=>!ghosts.includes(x))
  const crossPairs=pairs.filter(p=>{
   const [a,b]=p.pair.split('—')
   return (ghosts.includes(a)&&humans.includes(b))||(ghosts.includes(b)&&humans.includes(a))
  })
  const mins=crossPairs.map(p=>p.secondsAB!==null&&p.secondsBA!==null?Math.min(p.secondsAB,p.secondsBA):null)
  const minSeconds=crossPairs.length===4&&mins.length===4&&mins.every(v=>v!==null)?Math.min(...mins):null
  const minMinutes=minSeconds===null?null:minSeconds/60
  const tier=minSeconds===null?'路线不完整':minSeconds>=1200?'优先档':minSeconds>=900?'可接受档':minSeconds>=600?'次级档':'不建议档'
  const baseWeight=minSeconds===null||minSeconds<600?0:minSeconds>=1200?4:minSeconds>=900?3:1
  ghostOptions.push({ghosts,humans,minMinutes,tier,baseWeight,weight:baseWeight,probability:0})
 }
 return {resolved,pairs,ghostOptions}
}

function weightedGhostOptions(options,counts={}){
 const teams=['A','B','C','D']
 const total=teams.reduce((n,x)=>n+(Number(counts[x])||0),0)
 const mean=total/4
 const weighted=options.map(o=>{
  const balance=o.ghosts.reduce((v,x)=>v*Math.max(0.5,Math.min(2,Math.exp((mean-(Number(counts[x])||0))*0.25))),1)
  return {...o,weight:o.baseWeight*balance}
 })
 const sum=weighted.reduce((n,o)=>n+o.weight,0)
 for(const o of weighted)o.probability=sum?o.weight/sum*100:0
 return weighted
}

function amap(s){
 s.on('amap',async cb=>{
 if(typeof cb!=='function')return
 let key
 try{key=fs.readFileSync('amap.key','utf8').trim()}catch{}
 if(!key)return cb({error:'尚未配置 Web 服务 Key，可点下方单个位置打开高德。'})
 let uid=s.uid,side=uid[0],gm=uid==='GM'
 const visible=()=>Object.entries({...Object.fromEntries(Object.entries(g.pos).filter(([id])=>gm||id[0]===side)),...(gm?{}:g.news[side])}).filter(([,p])=>p.geo||p.rail)
 let pts=visible(),now=Date.now()
 if(!pts.length)return cb({error:'暂无 GPS 或地铁站报点'})
 if(now-(quota.get(uid)||0)<10000)return cb({error:'每人每 10 秒可刷新一次'})
 quota.set(uid,now)
 try{
 let raw=pts.filter(([,p])=>p.geo).map(([,p])=>[p.geo[1],p.geo[0]].map(n=>n.toFixed(6)).join(','))
 let converted=raw.length?(await web('assistant/coordinate/convert',{locations:raw.join('|'),coordsys:'gps'},key)).split(';'):[]
 if(converted.length!==raw.length)throw Error()
 let coords=pts.map(([,p])=>p.geo?converted.shift().split(',').map(Number):lines[p.rail[0]][2][p.rail[1]].slice(1)).map(pair=>{
 if(pair.length!==2||!pair.every(Number.isFinite))throw Error()
 return pair.map(n=>n.toFixed(6)).join(',')
 })
 let markers=coords.map((xy,i)=>'mid,0x'+['CF3C42','245BD3','16854A','A46100'][teams.indexOf(pts[i][0][0])]+','+(i+1)+':'+xy).join('|')
 let img=await web('staticmap',{markers,size:'680*560',...(new Set(coords).size===1?{zoom:15,location:coords[0]}:{})},key)
 if(!s.connected||g.phase==='已结束'||pts.some(([id,p])=>!visible().some(([k,q])=>k===id&&(q.t===p.t||q.prev?.t===p.t))))return cb({error:'可见范围已变，请刷新'})
 cb({img,at:now,legend:pts.map(([id,p])=>[id,p.t])})
 }catch(e){cb({error:e.codeMap?'高德返回错误 '+e.codeMap+'，请检查 Key 类型、白名单和额度':'高德请求失败，请检查服务器网络或点单个位置查看'})}
 })
}

function configJS(){
 try{let [key,secret]=fs.readFileSync('amap.jskeys','utf8').trim().split(' ');if([key,secret].every(x=>/^[a-zA-Z0-9]{32}$/.test(x)))return {key,secret}}catch{}
}
const tokens=new Map()
function jsapi(req,res){
 const fail=()=>{res.writeHead(403);res.end()}
 const m=req.url.match(/^\/play\/tiles\/([a-f0-9]{40})\/_AMapService(\/[^?]*)(\?.*)?$/)
 if(!m||req.method!=='GET')return fail()
 let user=tokens.get(m[1]),cfg=configJS()
 if(!user||!cfg||!['/v3/assistant/coordinate/convert','/v4/map/styles','/v3/log/init','/v4/map/styles/'].includes(m[2]))return fail()
 if(Date.now()-user.start>60000){user.start=Date.now();user.n=0}
 if(++user.n>90)return fail()
 const params=new URLSearchParams(m[3]||'')
 for(let k of [...params.keys()])if(['key','jscode'].includes(k.toLowerCase()))params.delete(k)
 params.set('key',cfg.key);params.set('jscode',cfg.secret)
 const host=m[2].startsWith('/v4/')?'webapi.amap.com':'restapi.amap.com'
 https.get('https://'+host+m[2]+'?'+params,{signal:AbortSignal.timeout(9000)},up=>{
 res.writeHead(up.statusCode||502,{'content-type':up.headers['content-type']||'application/json','cache-control':'no-store'})
 up.on('error',()=>res.destroy());up.pipe(res)
 }).on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end()})
}
function setupJS(s){
 const token=crypto.randomBytes(20).toString('hex')
 s.on('jsconfig',cb=>{
 if(typeof cb!=='function')return
 let cfg=configJS();if(!cfg)return cb(null)
 if(!tokens.has(token))tokens.set(token,{start:Date.now(),n:0})
 cb({key:cfg.key,token})
 })
 s.on('disconnect',()=>tokens.delete(token))
}

io.on('connection',s=>{amap(s);setupJS(s);deviceControl(s);
 actions(s);s.on('safety',(a,cb)=>{
 if(typeof cb!=='function')return;update();let gm=s.uid==='GM',x=gm?a?.team:s.uid[0];
 if(gm&&['editTask','cancelTask','level'].includes(a?.op)){
 const reason=String(a.reason||'').trim().slice(0,200);if(!reason)return cb('必须填写安全管理理由');
 if(g.phase==='已结束')return cb('比赛已结束');
 if(a.op==='level'){
 const level=Number(a.level);if(![1,2,3,4].includes(level))return cb('无效等级');
 g.safetyLevel=level;g.safetyNotice='安全等级 '+level+' · '+reason;
 if(level>=3){if(g.start)g.elapsed+=(g.plan?Math.min(Date.now(),CLOSE):Date.now())-g.start;g.start=0;g.phase=level===4?'已结束':'暂停';g.match.pending=[];devices.clear();g.pos={};g.metro={};g.news={};g.traces={};g.rev++;if(level===4){for(const q of g.match.tasks)if(['执行中','待审核'].includes(q.status))q.status='安全取消';g.results=standings();}}
 log('GM 安全等级 '+level+' · '+reason);auditGM('safety.level',null,level+' · '+reason);save();return cb(null);
 }
 const q=g.match.tasks.find(q=>q.id===a.id);if(!q||!['执行中','待审核'].includes(q.status))return cb('仅可修改未结算任务');
 if(a.op==='cancelTask'){q.status='安全取消';delete q.answer;if(q.started===g.rest[q.x])delete g.rest[q.x];delete q.started;}
 else {const text=String(a.text||'').trim();if(!text||text.length>300||avoidWords.some(n=>text.normalize('NFKC').replace(/[\s\p{P}]/gu,'').includes(n))||/拍照|录像|追逐|围堵|翻墙|安检|陌生人|冰面|购票|预约|集结/.test(text))return cb('请使用安全的原地线上任务');replaceTask(q);delete q.bankId;q.text='安全替代 · 无需移动。'+text;q.end=Math.min(seconds()+Math.max(60,Math.min(3600,Number(a.min)||300)),g.finale?.end??Infinity);}
 log('GM '+a.op+' '+q.x+' · '+reason);auditGM('safety.'+a.op,q.x,reason);save();return cb(null);
 }
 if(a?.op==='notice'&&gm){g.safetyNotice=String(a.text||'').slice(0,300);auditGM('safety.notice',null,g.safetyNotice);save();return cb(null)}
 if(!teams.includes(x)||!['进行中','暂停'].includes(g.phase))return cb('当前不可操作');
 if(a?.op==='stop'){if(paused(x))return cb('已暂停');g.safety[x]={at:seconds(),reason:String(a.reason||'安全原因').slice(0,120)};g.match.pending=g.match.pending.filter(p=>p.h!==x&&p.x!==x);for(let id of ids)if(id[0]===x)forget(id);delete g.news[x];for(let q of g.match.tasks)if(q.x===x&&q.status==='执行中')replaceTask(q);log(x+' 队安全暂停');}
 else if(a?.op==='resume'&&gm&&paused(x)){let dt=seconds()-g.safety[x].at;for(let q of g.match.tasks)if(q.x===x&&q.status==='执行中')q.end=Math.min(q.end+dt,g.finale?.end??Infinity);delete g.safety[x];log(x+' 队安全恢复');}else return cb('仅 GM 可恢复');if(gm)auditGM('safety.'+a.op,x,a.reason);save();cb(null)
 });tick();s.on('disconnect',tick)
 s.on('plan',async (a,cb)=>{
  if(typeof cb!=='function'||s.uid!=='GM')return
  update()
  if(g.phase==='已预约'&&a?.cancel){delete g.plan;delete g.protectUntil;g.phase='待开始';delete g.mode;g.rev++;auditGM('plan.cancel',null);save();return cb(null,'预约已取消')}
  if(g.phase!=='待开始'||Date.now()>=CLOSE)return cb('不在可预约时间内')
  const name=lines[a?.l]?.[2]?.[a?.j]?.[0]
  if(!finishSites.has(name)||zones[a?.l]?.[a?.j]!==0)return cb('请选择 GM 列表中的候选终局中心站')
  const teams=['A','B','C','D']
  const combinations=[]
  for(let i=0;i<teams.length;i++)for(let j=i+1;j<teams.length;j++){
   combinations.push({ghosts:[teams[i],teams[j]],baseWeight:1,minMinutes:null,tier:'等权随机'})
  }
  g.ghostDrawCounts??={A:0,B:0,C:0,D:0}
  const options=weightedGhostOptions(combinations,g.ghostDrawCounts)
  const totalWeight=options.reduce((n,o)=>n+o.weight,0)
  if(!totalWeight)return cb('抽签权重计算失败，请联系技术支持')
  let draw=crypto.randomInt(1000000)/1000000*totalWeight
  const selected=options.find(o=>(draw-=o.weight)<=0)||options.filter(o=>o.weight>0).at(-1)
  const initialGhosts=selected.ghosts
  for(const x of initialGhosts)g.ghostDrawCounts[x]=(g.ghostDrawCounts[x]||0)+1
  g.plan={station:name,list:[],start:Math.max(OPEN,Date.now()),ghostOptions:options,ghostDrawCounts:{...g.ghostDrawCounts}}
  g.ghost=initialGhosts;g.phase='已预约';g.mode='正式';g.nextTask=900;g.protectUntil=0;g.rev++
  auditGM('plan.create',initialGhosts.join(','),'不采集或核验初始地点；从六种双鬼组合中按历史抽取次数公平性加权随机抽取')
  log('正式局预约完成 · 初始鬼队随机抽取为 '+initialGhosts.join('、')+' 队')
  save()
  cb(null,{
   message:'预约成功。初始鬼队随机抽取为 '+initialGhosts.join('、')+' 队；本次按历史鬼队次数进行公平性加权。比赛当天按赛前公布的起点集合，不再核验公共交通时间。',
   ghosts:initialGhosts,
   ghostOptions:options.map(o=>({ghosts:o.ghosts,weight:o.weight,probability:o.probability}))
  })
 })
 s.on('control',cmd=>{
 if(s.uid!=='GM')return;update()
 if(cmd==='start'&&g.safetyLevel>=3)return;
 if(cmd==='end'&&g.phase==='终局审核'&&g.match.tasks.some(q=>q.status==='待审核'))return save()
 if(cmd==='reset'&&g.phase==='已结束'){devices.clear();let rev=g.rev;g=fresh();init();g.rev=rev}
 else if(cmd==='official')return
 else if(cmd==='start'&&['待开始','暂停'].includes(g.phase)){for(const d of devices.values()){d.from=Date.now();d.status='等待新定位'}if(g.phase==='待开始'){g.mode='练习';g.nextTask=60}g.phase='进行中';g.start=Date.now()}
 else if((cmd==='pause'&&g.start)||(cmd==='end'&&['进行中','暂停','终局审核'].includes(g.phase))){
 if(g.start)g.elapsed+=(g.plan?Math.min(Date.now(),CLOSE):Date.now())-g.start;g.start=0;if(cmd==='end')for(const p of g.match.pending)if(p.finalAt&&p.finalAt<=seconds()&&!p.expired&&!paused(p.h)&&!paused(p.x))settle(p,seconds());g.phase=cmd==='end'?'已结束':'暂停';if(cmd==='end'){g.results=standings();devices.clear();g.traces={};g.match.pending=[];g.match.tasks=[];g.match.events=[];g.pos={};g.metro={};g.news={}}
 }else return
 setup();auditGM('control.'+cmd,null);g.rev++;save()
 })
 s.on('trace',cb=>{if(typeof cb==='function')cb({})})
 s.on('wipe',()=>{delete g.traces[s.uid];save()})
 s.on('clear',()=>{forget(s.uid);save()})
 s.on('roles',arr=>{
 if(s.uid!=='GM'||g.plan||!Array.isArray(arr)||arr.length!==2||new Set(arr).size!==2||!arr.every(x=>teams.includes(x)))return
 update();if(g.match.pending.length||['终局审核','已结束'].includes(g.phase))return
 rotate(arr);g.helper=null;g.lastCatch=seconds();log('GM 设置鬼队 '+arr.join('、'));auditGM('roles',arr.join(','));save()})
 s.on('take',(a,cb)=>{
 if(typeof cb!=='function')return
 let x=s.uid[0],u=g.match.stats[x]
 if(!u||paused(x)||!g.start||a?.rev!==g.rev||a?.serial!==g.serial[x]||g.duty[x]===s.uid||u.scout===s.uid&&u.split>seconds())return cb(false)
 for(let id of ids)if(id[0]===x)forget(id)
 g.duty[x]=s.uid;g.serial[x]++;log(x+' 队已交接报点');save();cb(true)
 })
 s.on('report',(r,ack)=>{update()
 if(typeof ack!=='function'||s.uid==='GM'||paused(s.uid[0])||!g.start||r?.rev!==g.rev||g.duty[s.uid[0]]!==s.uid||r.serial!==g.serial[s.uid[0]])return typeof ack==='function'&&ack(false)
 let msg,short,rail
 const uid=s.uid, current=metroMode(uid)
 if(r.exitMetro===true){
 if(!current||![0,4].includes(zones[current.l]?.[current.j]))return ack(false)
 delete g.metro[uid];const d=activeDevice(uid);if(d){d.hold=false;d.from=Date.now()+1000;d.status='等待出站新定位'}
 save();return ack(true)
 }
 if(current&&!Array.isArray(r.rail))return ack(false)
 if(Array.isArray(r.rail)){
 let [l,j,d]=r.rail
 if(zones[l]?.[j]===3)return ack(false)
 if(l>=lines.length-2&&g.match.stats[s.uid[0]].trip!=='市郊铁路')return ack(false)
 if(![l,j,d].every(Number.isInteger)||!lines[l]?.[2][j]||![1,-1].includes(d))return ack(false)
 let [name,ring,st]=lines[l],next=st[ring?(j+d+st.length)%st.length:j+d]
 if(next&&zones[l][st.indexOf(next)]===3)next=null
 short=name+' · '+st[j][0]+' · '+level[zones[l][j]];msg=short+(next?' → '+next[0]:' · 区段终点');rail=[l,j]
 }else if(typeof r.station==='string'&&r.station.trim()&&r.station.length<=80)msg='自由文字（未核验） · '+r.station.trim()
 else if([r.lat,r.lng,r.acc].every(Number.isFinite)&&Math.abs(r.lat)<=90&&Math.abs(r.lng)<=180&&r.acc>=0)msg=r.lat.toFixed(5)+', '+r.lng.toFixed(5)+'  ±'+Math.ceil(r.acc)+'m'
 else return ack(false)
 publish()
 const device=activeDevice(s.uid)
 if(device){
 if(!rail&&typeof r.station!=='string')return ack(false)
 device.hold=true;r.share=device.share
 }
 if(rail)(g.metro??={})[uid]={l:r.rail[0],j:r.rail[1],d:r.rail[2]}
 if(!r.share)prune(s.uid)
 const geo=(!rail&&typeof r.station!=='string')?[r.lat,r.lng,r.acc]:undefined
 g.pos[s.uid]=pair({two:r.two===true,geo,msg,short:short||(rail?msg:typeof r.station==='string'?'手动报点（详情隐藏）':msg),rail,at:seconds(),share:r.share===true,t:Date.now()},g.pos[s.uid]);interrupt();save();ack(true)
 })
})
setInterval(tick,5000)
server.listen(3172,'127.0.0.1')
