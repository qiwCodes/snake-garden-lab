import {writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createTrainer,episode,validationSeeds,newGame,advance,random} from '../dist/engine.mjs';
const seeds=[2407,137,2027,42,8888], gens=30;
const arg=process.argv.slice(2);
if(arg.length&&(arg.length!==2||arg[0]!=='--out'||!arg[1]))throw Error('Usage: npm run bench -- [--out results-local]');
const out=resolve(arg[1]??'results');
const mean=a=>a.reduce((a,b)=>a+b,0)/a.length;
let runs=[],history=[],sampleRows=[];
for(const seed of seeds){
 const t=createTrainer(seed);
 const tic=performance.now();
 for(let i=0;i<gens;i++)history.push({seed,...t.run()});
 const trainMs=performance.now()-tic;
 const boards=validationSeeds(seed);
 const randomPerMap=boards.map((b,i)=>{
  return mean(Array.from({length:20},(_,n)=>{
   const game=newGame(b),rng=random((seed*131+(i+1)*997+n*8137)>>>0);
   while(!game.reason)advance(game,Math.floor(rng()*3));
   return game.apples;
  }));
 });
 const before=boards.map(b=>episode(t.baseline,b).apples),after=boards.map(b=>episode(t.champion,b).apples);
 const s={seed,random:mean(randomPerMap),gen1:mean(before),gen30:mean(after),gain:mean(after)-mean(before),trainMs:Math.round(trainMs)};
 runs.push(s);boards.forEach((boardSeed,i)=>sampleRows.push([seed,i+1,boardSeed>>>0,randomPerMap[i],before[i],after[i]]));
}
const stats={generations:gens,mapsPerSeed:12,randomPoliciesPerMap:20,node:process.version,platform:process.platform,architecture:process.arch,runs,
 average:Object.fromEntries(['random','gen1','gen30','gain'].map(k=>[k,mean(runs.map(r=>r[k]))]))};
await mkdir(out,{recursive:true});
const csv=(name,header,rows)=>writeFile(resolve(out,name),[header,...rows.map(r=>r.join(','))].join('\n')+'\n');
await Promise.all([
 writeFile(resolve(out,'summary.json'),JSON.stringify(stats,null,2)+'\n'),
 csv('per-map.csv','training_seed,map_index,map_seed,random_mean,gen1,gen30',sampleRows),
 csv('learning-curves.csv','training_seed,generation,population_train_mean,champion_train_best,champion_fitness,champion_heldout_mean',history.map(r=>[r.seed,r.gen,r.mean,r.best,r.fitness,r.heldout]))
]);
const e=s=>s.toFixed(2);
const W=900,H=400;const x=g=>68+(g-1)*(W-115)/(gens-1);
const max=Math.ceil(Math.max(...history.map(r=>r.heldout))/5)*5;
const y=v=>318-v*(224/max);
const pal=['#d2ee9f','#f1b675','#77c9b7','#b8abef','#c6b998'];
let svg=['<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-labelledby="title">','<title id="title">Snake Garden Lab: measured learning curves</title>','<rect width="900" height="400" rx="18" fill="#132219"/>','<text x="44" y="49" fill="#fff2ce" font-family="system-ui,sans-serif" font-weight="700" font-size="28">How the garden learned</text>','<text x="45" y="77" fill="#c4cbb4" font-family="system-ui,sans-serif" font-size="16">Mean apples per episode · 12 held-out episodes per training seed</text>'];
for(let v=0;v<=max;v+=5){svg.push('<line x1="68" x2="853" y1="'+y(v)+'" y2="'+y(v)+'" stroke="#425a47"/>','<text x="53" y="'+(y(v)+4)+'" text-anchor="end" fill="#c4cbb4" font-family="monospace" font-size="13">'+v+'</text>')}
for(const g of [1,5,10,15,20,25,30])svg.push('<text x="'+x(g)+'" y="340" text-anchor="middle" fill="#c4cbb4" font-family="monospace" font-size="13">'+g+'</text>');
seeds.forEach((seed,i)=>{const points=history.filter(r=>r.seed===seed).map(r=>e(x(r.gen))+','+e(y(r.heldout))).join(' ');svg.push('<polyline points="'+points+'" fill="none" stroke="'+pal[i]+'" stroke-width="2.5"/>','<text x="'+(69+i*150)+'" y="376" fill="'+pal[i]+'" font-family="monospace" font-size="15">● Seed '+seed+'</text>')});
svg.push('</svg>');
await writeFile(resolve(out,'learning-curves.svg'),svg.join('\n'));
console.table(runs.map(r=>({...r,random:e(r.random),gen1:e(r.gen1),gen30:e(r.gen30),gain:e(r.gain)})));
console.log('Mean:',stats.average,'; artifacts:',out);
