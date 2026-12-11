import test from 'node:test';
import assert from 'node:assert/strict';
const E=await import('../dist/engine.mjs').catch(()=>({}));
test('engine loads',()=>assert.equal(typeof E.createTrainer,'function'));
test('seven bounded rays and body-relative apple bearing',()=>{
 const s=E.newGame(1); s.dir=0; const inputs=E.sense(s);
 assert.equal(inputs.length,9); assert.ok(inputs.every(x=>x>=-1&&x<=1));
 s.food={x:s.body[0].x+1,y:s.body[0].y}; assert.deepEqual(E.sense(s).slice(7),[1,0]);
});
test('eating grows the body; forced wall collision ends episode',()=>{
 const s=E.newGame(1);s.dir=0;s.body=[{x:6,y:6},{x:5,y:6},{x:4,y:6}];s.cells=new Set([84,83,82]);s.food={x:s.body[0].x+1,y:s.body[0].y}; E.advance(s,1);
 assert.equal(s.apples,1);assert.equal(s.body.length,4);
 s.body=[{x:E.SIZE-1,y:1},{x:E.SIZE-2,y:1},{x:E.SIZE-3,y:1}]; E.advance(s,1);assert.equal(s.reason,'wall');
});
test('trainers repeat exactly; fixed unseen seeds validate real policies',()=>{
 const a=E.createTrainer(2407),b=E.createTrainer(2407);
 for(let k=0;k<6;k++)assert.deepEqual(a.run(),b.run());
 assert.equal(a.generation,7);assert.notDeepEqual(a.population[8],b.baseline);
 assert.equal(a.history.length,6); assert.ok(a.history.every(p=>p.heldout>=0));
 assert.ok(a.history.every((x,i)=>!i||x.fitness>=a.history[i-1].fitness));
 assert.equal(a.history[5].heldout,E.validate(a.champion,2407));
});
test('episode cap prevents loops',()=>{
 const game=E.newGame(2); for(let n=0;n<1000&&!game.reason;n++)E.advance(game,0);
 assert.ok(game.reason); assert.ok(game.steps<=280);
});
test('default seed improves on maps excluded from fitness',()=>{
 const t=E.createTrainer();const baseline=t.run().heldout;for(let i=1;i<30;i++)t.run();assert.ok(t.last.heldout>baseline+1);
});
