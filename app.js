// Pic&sel, testiversio. Kaynnistys: node app.js  (Node 18+, ei lisaosia)
const http=require('http'),fs=require('fs'),crypto=require('crypto');
const PORT=process.env.PORT||3002,HOST=process.env.HOST||'127.0.0.1',FILE=process.env.DATA||'picsel-data.json';
const SITE=process.env.SITE||'http://localhost:'+PORT;
let db={users:{},tokens:{},swipes:{},msgs:[],requests:[],blocks:[],reports:[]};
if(fs.existsSync(FILE))db=JSON.parse(fs.readFileSync(FILE,'utf8'));
const save=()=>{fs.writeFileSync(FILE+'.tmp',JSON.stringify(db));fs.renameSync(FILE+'.tmp',FILE)};
const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Helsinki'});

// Keksityt testiprofiilit, joka toinen on jo tykannyt
[['Aino',27,'Tampere'],['Eero',31,'Helsinki'],['Helmi',24,'Turku'],['Onni',35,'Oulu'],['Siiri',29,'Kuopio'],['Veeti',26,'Tampere']]
.forEach(([n,a,c],i)=>db.users['t'+i]=db.users['t'+i]||{id:'t'+i,name:n+' (testi)',age:a,city:c,bio:'Keksitty testiprofiili.',photo:'',test:true,likesBack:i%2==0});

// Tekoalyhahmot: keksittyja ja aina merkittyja
`Amina|29|Helsinki|Sairaanhoitaja, juuret Somaliassa. Yövuorojen jälkeen paistan lettuja ja nukun koiran vieressä.
Linnea|34|Oulu|Hitsaaja. Kädet aina vähän mustat. Rakennan saunaa, neuvot kelpaavat.
Mei|27|Espoo|Koodari, sukua Chengdusta. Häviän sinulle shakissa vain kerran.
Priya|31|Tampere|Hammaslääkäri. Teen liian tulista ruokaa ja pahoittelen jälkikäteen.
Fatima|38|Turku|Opettaja ja kahden kissan henkilökunta. Kirpputorit ovat heikkouteni.
Saana|24|Rovaniemi|Poroperheestä, opiskelen biologiaa. Moottorikelkka käynnistyy, herätyskello ei.
Grace|33|Vantaa|Bussikuski, Ghanasta Suomeen lapsena. Laulan kuorossa ja ratissa hiljaa.
Yuki|41|Helsinki|Keramiikkaa ja kylmäuintia. Mukini ovat vinoja tahallaan, yleensä.
Valentina|28|Lahti|Kokki Kolumbiasta. Opettelen suomea, puhekieli voittaa vielä.
Hilla|45|Joensuu|Metsuri. Puhun vähän, mutta kahvi on hyvää.
Noor|26|Jyväskylä|Arkkitehtiopiskelija. Piirrän taloja, joihin en itse haluaisi muuttaa.
Aino-Kaisa|36|Kuopio|Lypsän aamulla, tanssin lavatansseissa illalla.
Leila|44|Espoo|Tilitoimiston pyörittäjä, Iranista. Runoja en kirjoita, kuitteja luen.
Ronja|23|Pori|Automaalari ja rullaluistelija. Polvet täynnä tarinoita.
Thandiwe|30|Tampere|Tutkin vesistöjä. Tulen Etelä-Afrikasta, avantoon en vieläkään.
Kerttu|52|Mikkeli|Eläkepäivät ovat kaukana, mökki lähellä. Sienestän tosissani.
Daniela|39|Vaasa|Sähköasentaja Romaniasta. Korjaan lamppusi, en huumorintajuasi.
Siru|29|Helsinki|Tatuoija, hiljainen aamuisin. Piirrän sinut, jos istut paikallasi.
Ngoc|35|Vantaa|Kukkakauppias, juuret Vietnamissa. Perjantaisin pho-keittoa.
Marja|48|Seinäjoki|Rekkakuski. Kuuntelen äänikirjoja ja tiedän parhaat taukopaikat.
Elif|32|Turku|Fysioterapeutti Turkista. Istut huonosti, tiedän sen jo.
Vilma|25|Oulu|Pelaan roolipelejä ja myyn rautakaupassa. Tunnen ruuvisi.
Isabel|46|Porvoo|Kuvataiteilija Chilestä. Maalia on hiuksissa useimpina päivinä.
Katja|37|Kotka|Merivartija. Rauhallinen myrskyssä, hermostun palapeleistä.
Aaliyah|27|Helsinki|Lastentarhanopettaja. Vapaapäivinä kiipeilen ja syön paahtoleipää.
Olga|42|Lappeenranta|Pianonvirittäjä. Kuulen, jos tuolisi narisee.
Meeri|31|Hämeenlinna|Eläintenhoitaja. Tuoksun joskus alpakalle.
Sofia|33|Rauma|Laivansuunnittelija Kreikasta. Kaipaan aurinkoa, jäin silti.
Tuuli|40|Kajaani|Palomies ja pitsinnyplääjä. Kyllä, molempia.
Rahel|28|Jyväskylä|Leipuri, juuret Eritreassa. Herään kolmelta, treffit mieluiten päivällä.`.split('\n').forEach((r,i)=>{const [name,age,city,bio]=r.split('|');db.users['ai'+i]={id:'ai'+i,name,age:+age,city,bio,photo:'',test:true,ai:true}});
const REPLIES=['Moi! Kiva osuma. Mitä teet tänään?','Kerro lisää, kuulostaa kiinnostavalta.','Haha, hyvä. Entä mikä on lempipaikkasi?'];
function answer(bot,to){const n=db.msgs.filter(m=>m.from==bot&&m.to==to).length;db.msgs.push({from:bot,to,text:REPLIES[n%REPLIES.length]+' (automaattivastaus)'})}

// Tekoaly tykkaa ihmisesta, jos esittelyissa on yhteisia kiinnostuksia (enintaan 5)
const words=t=>new Set((String(t||'').toLowerCase().match(/[a-zåäö]{4,}/g)||[]).map(w=>w.slice(0,5)));
const aiFans=u=>{const mine=words(u.bio);return Object.values(db.users).filter(o=>o.ai&&[...words(o.bio)].some(w=>mine.has(w))).slice(0,5).map(o=>o.id)};

function quota(u){
  if(u.day!==day()){u.day=day();u.dl=0;u.ds=0;u.dr=0}
  return u;
}
function drop(u){ // taso vaihtuu, kun tykkaykset loppuvat; ylijaaneet superit ja peruutukset siirtyvat
  if(u.likes>0||u.tier=='perus')return;
  if(u.tier=='pro'){u.tier='plus';u.likes=200;u.undos+=10;u.ds=0}
  else u.tier='perus';
}
const fresh=()=>({tier:'pro',likes:300,supers:15,undos:30,day:day(),dl:0,ds:0,dr:0});
const supersLeft=u=>u.supers+(u.tier=='plus'?1-u.ds:0);
const likesLeft=u=>u.tier=='perus'?20-u.dl:u.likes;
const pub=u=>({id:u.id,name:u.name,age:u.age,city:u.city,bio:u.bio,photo:u.photo,ai:!!u.ai});
const status=u=>({...pub(u),tier:u.tier,likes:likesLeft(u),supers:supersLeft(u),undos:u.undos,
  seeLikers:u.tier=='pro',canRequest:u.tier=='pro'&&u.dr<1,offer:u.tier=='plus'&&u.likes<=30,filter:u.filter||{}});
const blocked=(a,b)=>db.blocks.some(x=>(x[0]==a&&x[1]==b)||(x[0]==b&&x[1]==a));
const swipe=(a,b)=>(db.swipes[a]||[]).find(s=>s.id==b);
const liked=(a,b)=>{if(db.users[a]&&db.users[a].ai){const x=swipe(b,a);if(x)return x.type!='pass';return !!db.users[b]&&aiFans(db.users[b]).includes(a)}const s=swipe(a,b);if(s)return s.type!='pass';return !!(db.users[a]&&db.users[a].likesBack&&!db.users[b].test)};
const matched=(a,b)=>!blocked(a,b)&&((liked(a,b)&&liked(b,a))||db.requests.some(r=>r.ok&&((r.from==a&&r.to==b)||(r.from==b&&r.to==a))));
const fail=m=>{throw new Error(m)};
const text=(v,n)=>String(v||'').trim().slice(0,n);

function profile(u,d){
  const age=Math.floor(Number(d.age));
  if(!(age>=18&&age<=120))fail('Palvelu on vain 18 vuotta täyttäneille.');
  u.name=text(d.name,30)||fail('Etunimi puuttuu.');u.age=age;u.city=text(d.city,40);u.bio=text(d.bio,300);
  if(d.photo){if(!/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(d.photo))fail('Kuva ei kelpaa.');u.photo=d.photo}
  u.photo=u.photo||'';
}
const hash=(p,s)=>crypto.scryptSync(p,s,32).toString('hex');
const login=u=>{const t=crypto.randomBytes(24).toString('hex');db.tokens[t]=u.id;return{token:t}};
const fails={};

const api={
  register(d){
    const email=text(d.email,100).toLowerCase(),pw=String(d.password||'');
    if(!/^\S+@\S+\.\S+$/.test(email))fail('Tarkista sähköposti.');
    if(pw.length<8)fail('Salasanassa oltava vähintään 8 merkkiä.');
    if(Object.values(db.users).some(u=>u.email==email))fail('Sähköposti on jo käytössä.');
    const u={id:crypto.randomUUID(),email,salt:crypto.randomBytes(16).toString('hex'),...fresh()};
    profile(u,d);u.hash=hash(pw,u.salt);db.users[u.id]=u;return login(u);
  },
  login(d){
    const email=text(d.email,100).toLowerCase(),f=fails[email]||{n:0,t:0};
    if(f.n>=5&&Date.now()-f.t<600000)fail('Liian monta yritystä. Odota 10 min.');
    const u=Object.values(db.users).find(u=>u.email==email);
    if(!u||hash(String(d.password||''),u.salt)!=u.hash){fails[email]={n:f.n+1,t:Date.now()};fail('Väärä sähköposti tai salasana.')}
    delete fails[email];return login(u);
  },
  me:(d,u)=>status(u),
  update(d,u){profile(u,d);u.filter={min:+d.min||18,max:+d.max||120,city:text(d.city_filter,40)};return status(u)},
  next(d,u){
    const f=u.filter||{};
    const list=Object.values(db.users).filter(o=>o.id!=u.id&&!swipe(u.id,o.id)&&!blocked(u.id,o.id)&&
      o.age>=(f.min||18)&&o.age<=(f.max||120)&&(!f.city||o.city.toLowerCase()==f.city.toLowerCase()));
    list.sort((a,b)=>((swipe(b.id,u.id)||{}).type=='super')-((swipe(a.id,u.id)||{}).type=='super'));
    return{profile:list[0]?pub(list[0]):null};
  },
  swipe(d,u){
    const o=db.users[d.id];
    if(!o||o.id==u.id||blocked(u.id,o.id)||swipe(u.id,o.id))fail('Profiili ei ole saatavilla.');
    if(!['like','pass','super'].includes(d.type))fail('Tuntematon toiminto.');
    if(d.type=='like'){
      if(likesLeft(u)<1)fail('Tykkäykset loppuivat tältä päivältä.');
      if(u.tier=='perus')u.dl++;else u.likes--;
    }
    if(d.type=='super'){
      if(supersLeft(u)<1)fail('Ei supertykkäyksiä jäljellä.');
      if(u.supers>0)u.supers--;else u.ds++;
    }
    (db.swipes[u.id]=db.swipes[u.id]||[]).push({id:o.id,type:d.type});
    drop(u);return{match:matched(u.id,o.id),me:status(u)};
  },
  undo(d,u){
    const l=db.swipes[u.id]||[],s=l[l.length-1];
    if(!s)fail('Ei peruttavaa.');if(u.undos<1)fail('Ei peruutuksia jäljellä.');
    if(matched(u.id,s.id))fail('Osumaa ei voi perua.');
    l.pop();u.undos--;return status(u);
  },
  likers(d,u){
    if(u.tier!='pro')fail('Tykkääjät näkyvät vain Pro-tasolla.');
    return{list:Object.values(db.users).filter(o=>o.id!=u.id&&liked(o.id,u.id)&&!swipe(u.id,o.id)&&!blocked(u.id,o.id)).map(pub)};
  },
  inbox(d,u){
    const others=Object.values(db.users).filter(o=>o.id!=u.id);
    return{matches:others.filter(o=>matched(u.id,o.id)).map(pub),
      requests:db.requests.filter(r=>r.to==u.id&&!r.ok&&!r.no&&!blocked(u.id,r.from)&&db.users[r.from]).map(r=>({...pub(db.users[r.from]),text:r.text}))};
  },
  request(d,u){
    const o=db.users[d.id],t=text(d.text,300);
    if(!o||o.id==u.id||blocked(u.id,o.id))fail('Profiili ei ole saatavilla.');
    if(u.tier!='pro'||u.dr>=1)fail('Viesti ilman osumaa: vain Pro, 1 päivässä.');
    if(!t)fail('Kirjoita viesti.');if(/https?:|www\./i.test(t))fail('Linkit eivät ole sallittuja.');
    if(db.requests.some(r=>(r.from==u.id&&r.to==o.id)||(r.from==o.id&&r.to==u.id)))fail('Viestipyyntö on jo olemassa.');
    db.requests.push({from:u.id,to:o.id,text:t,ok:!!o.ai});u.dr++;if(o.ai){db.msgs.push({from:u.id,to:o.id,text:t});answer(o.id,u.id)}return status(u);
  },
  respond(d,u){
    const r=db.requests.find(r=>r.to==u.id&&r.from==d.id&&!r.ok&&!r.no)||fail('Pyyntöä ei löydy.');
    if(d.accept){r.ok=true;db.msgs.push({from:r.from,to:u.id,text:r.text})}else r.no=true;
    return{ok:true};
  },
  msgs(d,u){
    if(!db.users[d.id]||!matched(u.id,d.id))fail('Ei osumaa.');
    return{list:db.msgs.filter(m=>(m.from==u.id&&m.to==d.id)||(m.from==d.id&&m.to==u.id)).map(m=>({mine:m.from==u.id,text:m.text}))};
  },
  send(d,u){
    if(!db.users[d.id]||!matched(u.id,d.id))fail('Ei osumaa.');
    const t=text(d.text,1000)||fail('Tyhjä viesti.');db.msgs.push({from:u.id,to:d.id,text:t});if(db.users[d.id].ai)answer(d.id,u.id);return{ok:true};
  },
  block(d,u){if(!db.users[d.id])fail('Ei löydy.');db.blocks.push([u.id,d.id]);return{ok:true}},
  report(d,u){if(!db.users[d.id])fail('Ei löydy.');db.reports.push({from:u.id,about:d.id,text:text(d.text,300),day:day()});return api.block(d,u)},
  upgrade(d,u){Object.assign(u,fresh(),{dr:u.dr});return status(u)}, // TESTI: ei veloita mitaan
  logout(d,u,t){delete db.tokens[t];return{ok:true}},
  remove(d,u){
    const id=u.id;delete db.users[id];delete db.swipes[id];
    for(const t in db.tokens)if(db.tokens[t]==id)delete db.tokens[t];
    for(const k in db.swipes)db.swipes[k]=db.swipes[k].filter(s=>s.id!=id);
    for(const k of['msgs','requests'])db[k]=db[k].filter(m=>m.from!=id&&m.to!=id);
    db.blocks=db.blocks.filter(b=>!b.includes(id));return{ok:true};
  }
};

const PAGE=`<!doctype html><html lang="fi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pic&amp;sel – ilmainen deittipalvelu</title>
<meta name="description" content="Pic&amp;sel: selaa profiileja, tykkää ja keskustele. Aloita ilmaisilla Pro-eduilla. Yli 18-vuotiaille.">
<style>body{font-family:sans-serif;background:#101820;color:#eee;margin:0 auto;max-width:440px;padding:12px}
input,textarea,button{font:inherit;width:100%;box-sizing:border-box;padding:12px;margin:4px 0;border-radius:10px;border:1px solid #345}
button{background:#f2a900;color:#101820;font-weight:bold}.alt{background:#234;color:#eee}
.row{display:flex;gap:6px}.card{background:#1b2733;border-radius:16px;padding:12px;margin:8px 0;overflow-wrap:anywhere}
img{width:100%;border-radius:12px}small{color:#9ab}</style></head><body><h1>Pic&amp;sel</h1>
<small>Testiversio. Yli 18-vuotiaille.</small><main id="m"></main><script src="/app.js"></script></body></html>`;

const CLIENT=`
var tok='';try{tok=localStorage.getItem('t')||''}catch(e){}
var m=document.getElementById('m'),me;
function el(tag,txt,fn,cls){var e=document.createElement(tag);if(txt)e.textContent=txt;if(fn)e.onclick=fn;if(cls)e.className=cls;return e}
function add(){for(var i=0;i<arguments.length;i++)m.appendChild(arguments[i])}
function input(ph,type,val){var e=el(type=='area'?'textarea':'input');if(type&&type!='area')e.type=type;e.placeholder=ph;e.value=val||'';return e}
function setTok(t){tok=t;try{localStorage.setItem('t',t)}catch(e){}}
async function call(n,d){var r=await fetch('/api/'+n,{method:'POST',headers:{authorization:tok},body:JSON.stringify(d||{})});var j=await r.json();
 if(!r.ok){if(r.status==401){setTok('');auth()}else alert(j.error);throw 0}return j}
function photoInput(){var f=input('','file'),o={el:f,data:''};f.accept='image/*';f.onchange=function(){var i=new Image();i.onload=function(){
 var s=Math.min(1,600/Math.max(i.width,i.height)),c=el('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);o.data=c.toDataURL('image/jpeg',0.8)};
 i.src=URL.createObjectURL(f.files[0])};return o}
function card(p){var c=el('div','',null,'card');if(p.photo){var i=el('img');i.src=p.photo;i.alt=p.name;c.appendChild(i)}
 if(p.ai)c.appendChild(el('small','🤖 Tekoäly'));
 c.appendChild(el('h2',p.name+', '+p.age));c.appendChild(el('small',p.city));c.appendChild(el('p',p.bio));return c}
function auth(){m.innerHTML='';var e=input('Sähköposti','email'),p=input('Salasana (väh. 8 merkkiä)','password');
 var n=input('Etunimi'),a=input('Ikä','number'),c=input('Paikkakunta'),b=input('Kerro itsestäsi','area'),ph=photoInput();
 add(e,p,el('button','Kirjaudu',async function(){setTok((await call('login',{email:e.value,password:p.value})).token);swipeView()}),
 el('h3','Uusi tili'),el('p','Huom: mukana on myös tekoälyprofiileja. Ne on merkitty 🤖-merkillä.'),el('p','Alussa Pro-edut ilmaiseksi: 300 tykkäystä, 15 supertykkäystä. Sitten Plus (200 tykkäystä) ja Perus (20 päivässä). Mitään ei veloiteta automaattisesti. Hintaa ei ole vielä päätetty.'),
 n,a,c,b,ph.el,el('button','Luo tili',async function(){setTok((await call('register',{email:e.value,password:p.value,name:n.value,age:a.value,city:c.value,bio:b.value,photo:ph.data})).token);swipeView()}))}
async function head(){me=await call('me');m.innerHTML='';var r=el('div','',null,'row');
 r.append(el('button','Selaa',swipeView,'alt'),el('button','Tykkääjät',likers,'alt'),el('button','Viestit',inbox,'alt'),el('button','Profiili',prof,'alt'));
 add(r,el('small',me.tier.toUpperCase()+' · tykkäyksiä '+me.likes+' · supereita '+me.supers+' · peruutuksia '+me.undos));
 if(me.offer)add(el('button','Plus loppumassa: jatka (testi, ei veloitusta)',async function(){await call('upgrade');swipeView()}))}
function safety(p,back){var r=el('div','',null,'row');r.append(el('button','Estä',async function(){if(confirm('Estetäänkö?')){await call('block',{id:p.id});back()}},'alt'),
 el('button','Ilmianna',async function(){var t=prompt('Syy?');if(t){await call('report',{id:p.id,text:t});back()}},'alt'));add(r)}
async function swipeView(){await head();var p=(await call('next')).profile;if(!p){add(el('p','Ei uusia profiileja juuri nyt.'),el('button','Peru edellinen',undo,'alt'));return}
 async function go(t){var x=await call('swipe',{id:p.id,type:t});if(x.match)alert('Osuma!');swipeView()}
 var r=el('div','',null,'row');r.append(el('button','Ohita',function(){go('pass')},'alt'),el('button','Super',function(){go('super')}),el('button','Tykkää',function(){go('like')}));
 add(card(p),r,el('button','Peru edellinen',undo,'alt'));
 if(me.canRequest)add(el('button','Lähetä viesti ilman osumaa (1/pv)',async function(){var t=prompt('Viesti');if(t){await call('request',{id:p.id,text:t});alert('Lähetetty')}},'alt'));safety(p,swipeView)}
async function undo(){await call('undo');swipeView()}
async function likers(){await head();(await call('likers')).list.forEach(function(p){add(card(p),el('button','Tykkää takaisin',async function(){await call('swipe',{id:p.id,type:'like'});inbox()}))})}
async function inbox(){await head();var x=await call('inbox');add(el('h3','Viestipyynnöt'));
 x.requests.forEach(function(p){add(card(p),el('p',p.text),el('button','Hyväksy',async function(){await call('respond',{id:p.id,accept:true});inbox()}),
 el('button','Hylkää',async function(){await call('respond',{id:p.id,accept:false});inbox()},'alt'));safety(p,inbox)});
 add(el('h3','Osumat'));x.matches.forEach(function(p){add(el('button',p.name+(p.ai?' (tekoäly)':''),function(){chat(p)},'alt'))})}
async function chat(p){await head();var l=(await call('msgs',{id:p.id})).list;add(el('h3',p.name+(p.ai?' (tekoäly)':'')));
 l.forEach(function(x){add(el('div',(x.mine?'Sinä: ':'')+x.text,null,'card'))});var t=input('Viesti');
 add(t,el('button','Lähetä',async function(){await call('send',{id:p.id,text:t.value});chat(p)}),el('button','Päivitä',function(){chat(p)},'alt'));safety(p,inbox)}
async function prof(){await head();var f=me.filter,n=input('Etunimi','',me.name),a=input('Ikä','number',me.age),c=input('Paikkakunta','',me.city),b=input('Esittely','area',me.bio),ph=photoInput();
 var lo=input('Haku: alin ikä','number',f.min),hi=input('Haku: ylin ikä','number',f.max),fc=input('Haku: paikkakunta (tyhjä = kaikki)','',f.city);
 add(n,a,c,b,ph.el,lo,hi,fc,el('button','Tallenna',async function(){await call('update',{name:n.value,age:a.value,city:c.value,bio:b.value,photo:ph.data,min:lo.value,max:hi.value,city_filter:fc.value});swipeView()}),
 el('button','Kirjaudu ulos',async function(){await call('logout');setTok('');auth()},'alt'),
 el('button','Poista tili',async function(){if(confirm('Poistetaanko tili pysyvästi?')){await call('remove');setTok('');auth()}},'alt'))}
tok?swipeView():auth();
`;

http.createServer((req,res)=>{
  const out=(code,type,body)=>{res.writeHead(code,{'content-type':type+'; charset=utf-8','x-content-type-options':'nosniff'});res.end(body)};
  if(req.method=='GET'){
    if(req.url=='/')return out(200,'text/html',PAGE);
    if(req.url=='/app.js')return out(200,'text/javascript',CLIENT);
    if(req.url=='/robots.txt')return out(200,'text/plain','User-agent: *\nDisallow: /api/\nSitemap: '+SITE+'/sitemap.xml\n');
    if(req.url=='/sitemap.xml')return out(200,'application/xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+SITE+'/</loc></url></urlset>');
    return out(404,'text/plain','Ei löydy');
  }
  let body='';
  req.on('data',c=>{body+=c;if(body.length>400000)req.destroy()});
  req.on('end',()=>{
    try{
      const name=req.url.slice(5),t=req.headers.authorization;
      if(!req.url.startsWith('/api/')||!Object.hasOwn(api,name))return out(404,'application/json','{"error":"Ei löydy"}');
      const u=Object.hasOwn(db.tokens,t||'')?db.users[db.tokens[t]]:null;
      if(!u&&name!='login'&&name!='register')return out(401,'application/json','{"error":"Kirjaudu"}');
      if(u)quota(u);
      const r=api[name](JSON.parse(body||'{}'),u,t);save();out(200,'application/json',JSON.stringify(r));
    }catch(e){out(400,'application/json',JSON.stringify({error:e.message}))}
  });
}).listen(PORT,HOST,()=>console.log('Pic&sel: http://localhost:'+PORT));
