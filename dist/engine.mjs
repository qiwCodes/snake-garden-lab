export const SIZE=13, POP=64, SHAPE=[9,12,3];
const dirs=[[1,0],[0,1],[-1,0],[0,-1]], rays=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]];
const weights=120 + 39;
export function random(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296}}
const hash=(a,b)=>Math.imul(a^0x9e3779b9,2654435761)^Math.imul(b+1,1597334677);
const inside=(x,y)=>x>=0&&y>=0&&x<SIZE&&y<SIZE;
const key=(x,y)=>y*SIZE+x;
function food(s){let i=Math.floor(s.rng()*(SIZE*SIZE-s.body.length));for(let j=0;j<SIZE*SIZE;j++)if(!s.cells.has(j)&&i--===0)return {x:j%SIZE,y:Math.floor(j/SIZE)};return null}
export function newGame(seed){
 const rng=random(seed),dir=Math.floor(rng()*4),[dx,dy]=dirs[dir],m=SIZE>>1;
 const body=[0,1,2].map(i=>({x:m-i*dx,y:m-i*dy})); const s={rng,dir,body,cells:new Set(body.map(p=>key(p.x,p.y))),food:null,apples:0,steps:0,hunger:0,reason:'',progress:0,bestDist:0};
 s.food=food(s);s.bestDist=distance(s);return s;
}
const distance=s=>s.food?Math.abs(s.body[0].x-s.food.x)+Math.abs(s.body[0].y-s.food.y):0;
export function beam(s){const [fx,fy]=dirs[s.dir],h=s.body[0];return rays.map(([f,r])=>{const dx=f*fx-r*fy,dy=f*fy+r*fx;let n=1;while(inside(h.x+n*dx,h.y+n*dy)&&!s.cells.has(key(h.x+n*dx,h.y+n*dy)))n++;return {dx,dy,n}})}
export function sense(s){const h=s.body[0],[x,y]=dirs[s.dir],ax=(s.food?.x??h.x)-h.x,ay=(s.food?.y??h.y)-h.y,d=Math.max(1,Math.abs(ax)+Math.abs(ay));return [...beam(s).map(r=>(r.n-1)/(SIZE-1)),(ax*x+ay*y)/d,(-ax*y+ay*x)/d]}
export function think(w,input,detail=false){
 let hidden=[];let i=0;
 for(let h=0;h<12;h++){let v=w[i++]; for(let j=0;j<9;j++)v+=input[j]*w[i++];hidden.push(Math.tanh(v));}
 let output=[]; // 12 weights and one bias for each action
 for(let k=0;k<3;k++){let v=w[i++];for(let j=0;j<12;j++)v+=hidden[j]*w[i++];output.push(v)}
 let action=0;for(let k=1;k<3;k++)if(output[k]>output[action])action=k;
 return detail?{hidden,output,action}:action;
}
export function advance(s,action){
 if(s.reason)return;
 s.dir=(s.dir+action+3)%4;const [dx,dy]=dirs[s.dir],h=s.body[0],x=h.x+dx,y=h.y+dy,t=s.body.at(-1),k=key(x,y),eats=s.food&&x===s.food.x&&y===s.food.y;
 s.steps++;
 if(!inside(x,y)){s.reason='wall';return}
 if(s.cells.has(k)&&(eats||x!==t.x||y!==t.y)){s.reason='body';return}
 if(!eats){const tail=s.body.pop();s.cells.delete(key(tail.x,tail.y))}
 s.body.unshift({x,y});s.cells.add(k);
 if(eats){s.apples++;s.hunger=0;s.food=food(s);s.bestDist=distance(s);if(!s.food)s.reason='full'}
 else{const d=distance(s);if(d<s.bestDist){s.progress+=s.bestDist-d;s.bestDist=d}if(++s.hunger>=52)s.reason='timeout'}
 if(s.steps>=280&&!s.reason)s.reason='limit';
}
export function episode(w,seed){const g=newGame(seed);while(!g.reason)advance(g,think(w,sense(g)));return g}
const trainSeeds=seed=>[0,1,2,3,4].map(i=>hash(seed,i+110));
export const validationSeeds=seed=>Array.from({length:12},(_,i)=>hash(seed,i+1660));
export const validate=(w,seed)=>validationSeeds(seed).reduce((a,k)=>a+episode(w,k).apples,0)/12;
function scored(w,seeds){let f=0, apples=0,best=0;for(const k of seeds){const g=episode(w,k);apples+=g.apples;best=Math.max(best,g.apples);f+=25*g.apples+0.08*g.progress;}return {fitness:f/seeds.length,mean:apples/seeds.length,best}}
export function createTrainer(seed=2407){
 const rng=random(seed);const init=()=>Array.from({length:weights},()=>2*rng()-1);
 const t={seed,generation:1,population:Array.from({length:POP},init),history:[],baseline:null,champion:null,last:null};
 const normal=()=>Math.sqrt(-2*Math.log(Math.max(1e-9,rng())))*Math.cos(2*Math.PI*rng());
 t.run=()=>{
  const pool=t.population.map(w=>({w,...scored(w,trainSeeds(seed))})).sort((a,b)=>b.fitness-a.fitness), top=pool[0];
  if(!t.baseline)t.baseline=top.w.slice();t.champion=top.w.slice();
  const row={gen:t.generation,mean:pool.reduce((a,b)=>a+b.mean,0)/POP,best:top.best,fitness:top.fitness,heldout:validate(top.w,seed)};
  t.history.push(row);t.last=row;
  const elite=pool.slice(0,8).map(p=>p.w.slice());
  t.population=[...elite, ...Array.from({length:POP-elite.length},(_,i)=>{
   if(i>=50)return init();
   const a=elite[Math.floor(rng()*elite.length)],b=elite[Math.floor(rng()*elite.length)],sigma=i%4===0?0.52:0.24;
   return a.map((v,j)=>Math.max(-6,Math.min(6,(i%3===0&&rng()<0.25?b[j]:v)+(rng()<0.20?sigma*normal():0))));
  })];
  t.generation++;return row;
 };
 return t;
}
