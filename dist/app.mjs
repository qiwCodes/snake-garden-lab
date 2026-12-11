import {newGame,SIZE,beam,sense,think,advance,validationSeeds} from './engine.mjs';
const $=id=>document.getElementById(id), board=$('board'),ctx=board.getContext('2d'), ns='http://www.w3.org/2000/svg';
const C=16,O=16, colors={wall:'ชนกำแพง',body:'ชนลำตัว',timeout:'นานเกินไปโดยไม่เจอแอปเปิล',limit:'ครบจำนวนก้าว',full:'เต็มสวนแล้ว'};
let worker, run=0, seed=2407, rows=[], baseline=null, champion=null, game, replayIndex=0, playing=false, pending=false, left=0, paused=false,last=0,closed=0, showGen=0;
const fmt=n=>n==null?'–':n.toFixed(2), pos=i=>O+i*C;
function rect(x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
const land=document.createElement('canvas');land.width=land.height=240;
(function terrain(){
 const x=land.getContext('2d');const r=(a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(a,b,w,h)};
 r(0,0,240,240,'#293c28');
 for(let y=0;y<SIZE;y++)for(let z=0;z<SIZE;z++){
 const b=pos(z),c=pos(y),j=(z*19+y*13+z*y*5)%29;
 r(b,c,C,C,['#607144','#627547','#68784a','#64784a'][j%4]);
 r(b+(j%9)+3,c+((j*7)%10)+2,2,1,j%3?'#778650':'#4d663e');
 if(j%5===0)r(b+10,c+11,1,3,'#809157');
 }
 for(let n=0;n<15;n++)for(const [a,b] of [[n*16,0],[n*16,224],[0,n*16],[224,n*16]]){
 r(a+1,b+1,14,14,'#384b30');r(a+2,b+3,12,9,'#526444');r(a+2,b+3,12,2,'#6d7e51');r(a+5,b+12,8,2,'#273b29');
 if(n%3===0){r(a+10,b+5,3,2,'#c6b976');r(a+11,b+4,1,4,'#e0cb82')}
 }
})();
function render(){
 ctx.drawImage(land,0,0);
 if(!game)return; const h=game.body[0];
 if($('rays').checked&&playing&&!game.reason){
  ctx.save();ctx.beginPath();ctx.rect(O,O,SIZE*C,SIZE*C);ctx.clip();
  ctx.strokeStyle='#e0f4a990';ctx.lineWidth=1;ctx.setLineDash([3,4]);for(const {dx,dy,n} of beam(game)){const x=pos(h.x)+8,y=pos(h.y)+8;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx*C*n,y+dy*C*n);ctx.stroke()}ctx.restore();
 }
 if(game.food){const x=pos(game.food.x),y=pos(game.food.y);rect(x+4,y+5,9,8,'#663b37');rect(x+3,y+6,9,5,'#e47458');rect(x+4,y+5,7,6,'#ed8764');rect(x+5,y+6,2,2,'#ffb288');rect(x+8,y+3,1,3,'#63452a');rect(x+9,y+3,3,2,'#bad58a');}
 game.body.slice().reverse().forEach((p,i)=>{const x=pos(p.x),y=pos(p.y),head=i===game.body.length-1;
 rect(x+1,y+5,14,11,'#294935');rect(x+1,y+2,14,12,head?'#b3db79':'#87b668');
 rect(x+3,y+2,10,2,head?'#def09c':'#acd281');rect(x+4,y+9,7,2,'#6e9d59');
 if(head){const eyes=[[[10,4],[10,8]],[[4,9],[10,9]],[[4,4],[4,8]],[[4,5],[10,5]]][game.dir];for(const [ex,ey] of eyes)rect(x+ex,y+ey,2,2,'#244331');}
 });
}
function chart(){
 const svg=$('chart');svg.replaceChildren();const add=(tag,attr,txt)=>{const e=document.createElementNS(ns,tag);for(const k in attr)e.setAttribute(k,attr[k]);if(txt!=null)e.textContent=txt;svg.append(e)};
 const highest=Math.max(4,...rows.map(r=>r.heldout)),max=Math.ceil(highest/4)*4;
 const x=i=>29+i*(314/Math.max(1,rows.length-1)),y=v=>91-v*72/max;
 for(let i=0;i<=2;i++){const v=max*i/2;add('line',{x1:29,x2:343,y1:y(v),y2:y(v),stroke:'#425845'});add('text',{x:0,y:y(v)+4,fill:'#b8c0a5','font-size':11},v);}
 if(rows.length===0){add('text',{x:100,y:53,fill:'#b8c0a5','font-size':13},'เริ่มฝึกเพื่อดูคะแนนจริง');return;}
 add('polyline',{points:rows.map((r,i)=>x(i)+','+y(r.heldout)).join(' '),fill:'none',stroke:'#bce793','stroke-width':2.5});
 const row=rows.at(-1);add('circle',{cx:x(rows.length-1),cy:y(row.heldout),r:4,fill:'#edb66f'});add('text',{x:29,y:110,fill:'#b8c0a5','font-size':11},'GEN 1');
 if(row.gen>1)add('text',{x:343,y:110,'text-anchor':'end',fill:'#b8c0a5','font-size':11},'GEN '+row.gen);
}
function hud(){
 const r=rows.at(-1);$('gen').textContent=r?.gen??0;$('best').textContent=r?.best??'–';$('hold').textContent=fmt(r?.heldout);$('base').textContent=fmt(rows[0]?.heldout);$('latest').textContent=fmt(r?.heldout);
 $('pause').disabled=!left;$('pause').textContent=paused?'ฝึกต่อ':'พักการฝึก';$('train').disabled=left>0;$('replay').disabled=!r;
 $('state').textContent=paused?'พักอยู่':left?'กำลังฝึก':r?'จบรอบการฝึก':'พร้อมเริ่ม';chart();
}
function freshReplay(next=false){
 if(!champion)return;
 if(next)replayIndex=(replayIndex+1)%12;
 game=newGame(validationSeeds(seed)[replayIndex]);playing=true;closed=0;last=0;
 showGen=$('mode').value==='base'?1:rows.at(-1).gen;
 $('arenaLabel').textContent='รุ่น '+showGen+' · สนาม '+(replayIndex+1)+'/12';$('playCount').textContent='แอปเปิลรอบนี้ 0';render();
}
function request(){if(left&&!pending&&!paused){pending=true;worker.postMessage({type:'run',run});}}
function start(){
 if(left)return;
 $('startcard').hidden=true;left=30;paused=false;hud();request();
}
function reset(){
 run++;worker?.terminate();worker=new Worker(new URL('./train.mjs', import.meta.url),{type:'module'});
 seed=Math.min(4294967295,Math.max(0,Math.floor(Number($('seed').value)||0)));$('seed').value=seed;
 rows=[];baseline=null;champion=null;replayIndex=0;game=newGame(seed);playing=false;pending=false;paused=false;left=0;showGen=0;
 $('mode').value='champ';$('startcard').hidden=false;$('arenaLabel').textContent='ยังไม่ได้เริ่มฝึก';$('playCount').textContent='แอปเปิลรอบนี้ 0';
 worker.postMessage({type:'reset',seed}); worker.onmessage=({data})=>{
  if(data.run!==run)return;pending=false;left--;rows.push(data.row);baseline??=data.baseline;champion=data.champion;
  if(!playing||left===0)freshReplay();hud();request();
 };
 worker.onerror=()=>{pending=false;left=0;paused=false;hud();$('startcard').hidden=false;$('state').textContent='โหลดการฝึกไม่สำเร็จ ให้รีเฟรช'};
 hud();render();
}
let activeW=null;function frame(ts){
 if(playing&&game){
  const desired=$('mode').value==='base'?baseline:champion;
  if(!last){activeW=desired;last=ts;}
  if(!game.reason&&ts-last>115){
   last=ts;advance(game,think(activeW,sense(game)));$('playCount').textContent='แอปเปิลรอบนี้ '+game.apples;
   if(game.reason){closed=ts;$('arenaLabel').textContent='รุ่น '+showGen+' · '+colors[game.reason];}render();
  }
  if(game.reason&&closed&&ts-closed>950)freshReplay(true);
 }
 requestAnimationFrame(frame)
}
$('start').addEventListener('click',start);$('train').addEventListener('click',start);$('reset').addEventListener('click',reset);
$('pause').addEventListener('click',()=>{if(left){paused=!paused;hud();request();}});
$('replay').addEventListener('click',()=>freshReplay());$('mode').addEventListener('change',()=>{replayIndex=0;freshReplay()});$('rays').addEventListener('change',render);
reset();requestAnimationFrame(frame);
