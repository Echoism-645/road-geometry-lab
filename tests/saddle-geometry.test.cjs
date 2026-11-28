'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][1][1];
const nodes=new Map(),el=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',value:'',querySelectorAll:()=>[]});return nodes.get(id)};
const ctx=vm.createContext({document:{getElementById:el,body:{}},getComputedStyle:()=>({getPropertyValue:()=> '#888'}),localStorage:{getItem:()=>null}});
vm.runInContext(script.slice(0,script.indexOf("$('editA').onclick="))+'\nglobalThis.api={saddleGeometry,saddleAtLength,adjustedBike,geo,cleanBike,cleanState,a0,fields,groups,renderBike,renderReport,solveFixed};',ctx);
const a=ctx.api,bike=o=>({...a.a0,...o}),close=(x,y,t=1e-8)=>assert.ok(Math.abs(x-y)<t,`${x} != ${y}`),point=(x,y)=>{close(x.x,y.x);close(x.y,y.y)};
test('known default and independent 3-4-5 triangle',()=>{
 const g=a.geo(bike());close(g.sit.x,-205);close(g.sit.y,716.2401831787993);
 const p=bike({sta:Math.atan2(4,3)*180/Math.PI,sitDrop:40,postSetback:20,saddleOffset:20,saddleH:Math.hypot(450,640)}),h=a.geo(p);
 close(h.postLength,750);point(h.sit,{x:-450,y:640});
});
test('raising saddle moves the whole assembly along the same seat axis',()=>{
 const p=bike(),g=a.geo(p),q=a.adjustedBike(p,'saddleH',765),h=a.geo(q);
 close(Math.hypot(h.sit.x,h.sit.y),765);assert.ok(h.setback>g.setback);
 const dx=h.sit.x-g.sit.x,dy=h.sit.y-g.sit.y;
 close(dx*Math.sin(p.sta*Math.PI/180)+dy*Math.cos(p.sta*Math.PI/180),0);
 point({x:h.clamp.x-g.clamp.x,y:h.clamp.y-g.clamp.y},{x:dx,y:dy});
 close(h.clampToSaddleX,g.clampToSaddleX);
});
test('sliding forward retains seatpost and vertical height, updating height and setback',()=>{
 const p=bike(),g=a.geo(p),q=a.adjustedBike(p,'saddleOffset',p.saddleOffset+20),h=a.geo(q);
 point(h.clamp,g.clamp);close(h.sit.x-g.sit.x,20);close(h.sit.y,g.sit.y);close(h.setback-g.setback,-20);
 close(h.postLength,g.postLength);assert.ok(q.saddleH<p.saddleH);
});
test('changing setback head moves clamp and saddle together with fixed shaft',()=>{
 const p=bike(),g=a.geo(p),h=a.geo(a.adjustedBike(p,'postSetback',25));
 point(h.axisAtClamp,g.axisAtClamp);close(h.clamp.x-g.clamp.x,-25);close(h.sit.x-g.sit.x,-25);close(h.sit.y,g.sit.y);
});
test('changing saddle stack raises shell without moving clamp',()=>{
 const p=bike(),g=a.geo(p),h=a.geo(a.adjustedBike(p,'sitDrop',55));
 point(g.clamp,h.clamp);close(h.sit.y-g.sit.y,15);close(h.sit.x,g.sit.x);
});
test('STA change rotates shaft with fixed axial extension and retains mounting offsets',()=>{
 const p=bike(),g=a.geo(p),h=a.geo(a.adjustedBike(p,'sta',75));
 close(h.postLength,g.postLength);close(h.seatPostExtension,g.seatPostExtension);
 close(h.clampToSaddleX,g.clampToSaddleX);close(h.clampToSaddleY,g.clampToSaddleY);assert.ok(h.sit.x>g.sit.x);
});
test('legacy project and garage preserve sit and clamp coordinates exactly',()=>{
 for(const setback of [-100,0,205,350])for(const postSetback of [-50,0,60]){
  const p=bike();delete p.saddleModel;delete p.saddleOffset;p.setback=setback;p.postSetback=postSetback;
  const y=Math.sqrt(p.saddleH**2-setback**2),state=a.cleanState({A:p,B:p,garage:[p]});
  for(const q of [state.A,state.B,...state.garage]){const g=a.geo(q);point(g.sit,{x:-setback,y});point(g.clamp,{x:-(y-p.sitDrop)/Math.tan(p.sta*Math.PI/180)-postSetback,y:y-p.sitDrop});}
 }
 const oldest=bike();delete oldest.saddleModel;delete oldest.saddleOffset;delete oldest.sitDrop;delete oldest.postSetback;oldest.setback=205;
 close(a.geo(a.cleanBike(oldest)).sit.x,-205);
});
test('new projects round trip without treating derived setback as an input',()=>{
 const p=a.adjustedBike(bike(),'saddleOffset',25),q=a.cleanBike(JSON.parse(JSON.stringify({...p,setback:999})));
 point(a.geo(p).sit,a.geo(q).sit);assert.equal(q.saddleModel,2);assert.equal(q.setback,undefined);
});
test('crank belongs to drivetrain and cannot change saddle coordinates',()=>{
 assert.ok(!a.fields.saddle.some(f=>f[0]==='crank'));assert.ok(a.fields.drivetrain.some(f=>f[0]==='crank'));
 const p=bike(),g=a.geo(p),h=a.geo(a.adjustedBike(p,'crank',170));point(g.sit,h.sit);assert.ok(h.pedalDist>g.pedalDist);
 close(g.pedalDist**2,p.saddleH**2+p.crank**2+2*p.crank*g.sit.y,1e-7);
});
test('boundary combinations reconstruct saddle height with consistent axis and mount',()=>{
 let count=0;
 for(const saddleH of [500,745,950])for(const saddleOffset of [-80,0,50])for(const postSetback of [-50,0,60])for(const sitDrop of [10,40,80])for(const sta of [68,73.5,80]){
  const p=bike({saddleH,saddleOffset,postSetback,sitDrop,sta}),g=a.geo(a.cleanBike(p));
  close(Math.hypot(g.sit.x,g.sit.y),saddleH);close(g.sit.x-g.clamp.x,saddleOffset);close(g.axisAtClamp.x-g.clamp.x,postSetback);
  close(g.seatTop.x*g.axisAtClamp.y-g.seatTop.y*g.axisAtClamp.x,0,1e-7);
  for(const [,rows] of a.groups)for(const [,,fn] of rows)assert.ok(Number.isFinite(fn(p,g)));count++;
 }assert.equal(count,243);
});
test('invalid changes reject atomically and malformed or future projects fail explicitly',()=>{
 const p=bike(),original=JSON.stringify(p);assert.throws(()=>a.adjustedBike(p,'saddleH',10));assert.equal(JSON.stringify(p),original);
 for(const o of [{saddleOffset:NaN},{saddleOffset:601},{saddleModel:3},{sitDrop:null}])assert.throws(()=>a.cleanBike(bike(o)));
});
test('drawing joins shell, rails and clamp; excessive positions warn',()=>{
 for(const offset of [-50,0,25]){const p=bike({saddleOffset:offset}),g=a.geo(p);a.renderBike(p,p,g,g);
 const svg=el('bikeSvg').innerHTML;assert.ok(!/NaN|Infinity|saddle-guide/.test(svg));assert.match(svg,/data-part="saddle-rails"/);
 const d=svg.match(/data-part="saddle-rails" d="([^"]+)"/)[1],m=d.match(/L([\d.]+) ([\d.]+) H([\d.]+)/);
 const rects=[...svg.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="7"/g)];
 for(const r of rects){const cx=+r[1]+3.5,cy=+r[2]+3.5;assert.ok(cx>=+m[1]&&cx<=+m[3]);close(cy,+m[2]);}
 }
 const p=bike({saddleOffset:150}),g=a.geo(p);a.renderReport(p,p,g,g);assert.match(el('warnings').textContent,/超出图中示意导轨/);
});
test('cockpit identity solutions remain unchanged',()=>{for(const target of ['bar','hood','drop']){const p=bike(),r=a.solveFixed(p,p,target);close(r.stem,p.stem);close(r.spacer,p.spacer)}});
