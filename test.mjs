import { handle } from './src/core.js'; import assert from 'assert';
const M=new Map(),c=v=>v===undefined?v:structuredClone(v),db={get:async k=>c(M.get(k)),put:async(k,v)=>{M.set(k,c(v))},del:async k=>M.delete(k),list:async p=>new Map([...M].filter(([k])=>k.startsWith(p)))};
const T=Date.parse('2027-02-02T18:00:00Z'); // martes
const r=(a,b,now=T,pin='9')=>handle(db,a,{pin,...b},{pin:'9',ip:'i',now}); const no=(p,re)=>assert.rejects(p,re);
const sell=async(tok,amount,barber,now)=>{const s=await r('a.sale',{amount,barber},now);return r('claim',{token:tok,claim:s.claim},now)};
const a=await r('join',{name:'Ana Paz',phone:'+506 8888-1111',bday:'02-20',ok:true}); assert.equal(a.card.hearts,10);
await no(r('join',{name:'X Y',phone:'88881112'}),/aceptar/);
let x=await sell(a.token,20000); assert.equal(x.got.hearts,40); assert(x.got.double); // cumple
x=await sell(a.token,20000); assert.equal(x.got.hearts,20); assert.equal(x.card.hearts,70);
const s=await r('a.sale',{amount:5000}); await r('claim',{token:a.token,claim:s.claim}); await no(r('claim',{token:a.token,claim:s.claim}),/ya se usó/); // 75
const s2=await r('a.sale',{amount:5000}); await no(r('claim',{token:a.token,claim:s2.claim},T+21*6e4),/venció/);
// referida
const b=await r('join',{name:'Bea Soto',phone:'88882222',ok:true,ref:a.card.invite}); x=await sell(b.token,9000); assert.equal(x.got.gift,0); x=await sell(b.token,10000); assert.equal(x.got.gift,40); assert.equal((await r('card',{token:a.token})).card.hearts,115);
x=await sell(b.token,10000); assert.equal(x.got.gift,0);
// existente no recibe token
const e=await r('join',{name:'Otra',phone:'88881111',ok:true}); assert(e.exists&&!e.token);
// canje
let k=(await r('redeem',{token:a.token,prize:100})).card.code.code; await no(r('redeem',{token:a.token,prize:200}),/faltan/); assert.equal((await r('a.code',{code:k})).name,'Ana Paz'); await r('a.use',{code:k}); await no(r('a.use',{code:k}),/incorrecto/); assert.equal((await r('card',{token:a.token})).card.hearts,15);
// anular
x=await sell(b.token,30000); let h=x.card.hearts; await r('a.undo',{id:x.got.id,mov:x.got.mov}); assert.equal((await r('card',{token:b.token})).card.hearts,h-30); await no(r('a.undo',{id:x.got.id,mov:x.got.mov}),/anular/);
// barberia
for(let i=0;i<9;i++)x=await sell(b.token,7000,true); assert.equal(x.card.cuts,9); k=(await r('redeem',{token:b.token,prize:'cut'})).card.code.code; await r('a.use',{code:k}); assert.equal((await r('card',{token:b.token})).card.cuts,0);
// oferta doble solo miércoles
await r('a.offer',{title:'o',from:'2027-02-01',to:'2027-02-28',double:true,days:[3]}); assert.equal((await sell(b.token,10000)).got.hearts,10); assert.equal((await sell(b.token,10000,false,T+864e5)).got.hearts,20);
// rifa
await r('a.raffle',{title:'R',prize:'P',from:'2027-02-01',to:'2027-02-14',per:10000}); await no(r('a.raffle',{title:'R',prize:'P',from:'2027-02-10',to:'2027-02-20',per:10000}),/Ya hay/);
assert.equal((await sell(a.token,15000)).got.nums,1); assert.equal((await sell(a.token,5000)).got.nums,1); assert.equal((await sell(b.token,10000)).got.nums,1);
const id=(await r('a.home')).raffles[0].id; assert.equal((await r('a.home')).raffles[0].nums,3); await no(r('a.draw',{id}),/desde el 14/); const w=await r('a.draw',{id},Date.parse('2027-02-14T18:00:00Z')); assert.equal(w.winner.total,3); await no(r('a.draw',{id},Date.parse('2027-02-15T18:00:00Z')),/ya tiene/);
// vencimiento
assert.equal((await r('card',{token:a.token},T+400*864e5)).card.hearts,0);
await r('a.delete',{id:x.got.id}); await no(r('card',{token:b.token}),/tarjeta/);
for(let i=0;i<8;i++)await no(r('a.home',{},T,'0'),/PIN/); await no(r('a.home',{},T),/Demasiados/);
console.log('todo bien');
