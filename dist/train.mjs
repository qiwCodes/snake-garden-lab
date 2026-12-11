import {createTrainer} from './engine.mjs';
let trainer;
self.onmessage=({data})=>{
 if(data.type==='reset'){trainer=createTrainer(data.seed);return;}
 if(data.type==='run'){const row=trainer.run();self.postMessage({run:data.run,row,baseline:row.gen===1?trainer.baseline:null,champion:trainer.champion});}
};
