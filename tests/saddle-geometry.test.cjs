'use strict';
// Run with: node --test tests/saddle-geometry.test.cjs (no external dependencies).
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][1][1];
const elements = new Map();
const element = id => {
  if (!elements.has(id)) elements.set(id, {innerHTML:'',textContent:'',value:'',querySelectorAll:()=>[]});
  return elements.get(id);
};
const context = vm.createContext({
  document: {getElementById:element,body:{}},
  getComputedStyle:()=>({getPropertyValue:()=> '#888888'}),
  localStorage: {getItem:()=>null},
});
// Load production equations, validation, report, SVG and solver functions, without starting the UI.
vm.runInContext(script.slice(0, script.indexOf("$('editA').onclick=")) +
  '\nglobalThis.api={geo,saddleGeometry,cleanBike,cleanState,a0,b0,state,groups,solveFixed,searchMatch,renderBike,renderReport,renderMatch};', context);
const api = context.api;
const bike = overrides => ({...api.a0,...overrides});
const close = (actual, expected, tolerance=1e-8) => assert.ok(Math.abs(actual-expected)<=tolerance, `${actual} != ${expected}`);
const pointClose = (a,b) => {close(a.x,b.x);close(a.y,b.y);};

test('default contact coordinates and pedal distance preserve the existing measurements', () => {
  const g=api.geo(bike());
  close(g.sit.x,-205);
  close(g.sit.y,716.2401831787993);
  close(g.clamp.x,-200.31146809318957);
  close(g.seatPostExtension,215.28396380135064);
  close(g.pedalDist,904.7702804850542);
});

test('signed setback reconstructs polar coordinates, independent of the frame axis', () => {
  for (const theta of [70,73.5,80,90,95]) {
    const r=800,t=theta*Math.PI/180;
    const g=api.geo(bike({saddleH:r,setback:r*Math.cos(t)}));
    close(g.sit.x,-r*Math.cos(t));
    close(g.sit.y,r*Math.sin(t));
    close(g.seatAngle,theta);
  }
});

test('seatpost shaft remains on the seat-tube axis, with positive and forward clamp offsets', () => {
  for (const sta of [68,73.5,80]) for (const postSetback of [-50,0,25,60]) {
    const p=bike({sta,postSetback}),g=api.geo(p);
    close(g.seatTop.x*g.axisAtClamp.y-g.seatTop.y*g.axisAtClamp.x,0,1e-7);
    close(g.clamp.y,g.axisAtClamp.y);
    close(g.axisAtClamp.x-g.clamp.x,postSetback);
    close(g.seatPostExtension,Math.hypot(g.axisAtClamp.x,g.axisAtClamp.y)-p.seatTube);
  }
});

test('frame angle, seat-tube length, clamp drop and offset do not relocate measured rider contact', () => {
  const base=api.geo(bike());
  for (const change of [{sta:68},{sta:80},{seatTube:620},{postSetback:25},{postSetback:-20},{sitDrop:80}]) {
    const g=api.geo(bike(change));
    pointClose(g.sit,base.sit);
    pointClose(g.hood,base.hood);
    close(g.pedalDist,base.pedalDist);
  }
});

test('positive seatpost setback moves only the clamp rearward; it is not added to saddle setback twice', () => {
  const zero=api.geo(bike()),offset=api.geo(bike({postSetback:25}));
  close(offset.clamp.x-zero.clamp.x,-25);
  close(offset.clampToSaddleX-zero.clampToSaddleX,25);
  close(offset.seatPostExtension,zero.seatPostExtension);
  close(offset.sit.x,zero.sit.x);
});

test('keeping straight-line saddle height while increasing setback reduces vertical height', () => {
  const a=api.geo(bike()),b=api.geo(bike({setback:250}));
  close(Math.hypot(a.sit.x,a.sit.y),745);
  close(Math.hypot(b.sit.x,b.sit.y),745);
  assert.ok(b.sit.y<a.sit.y);
  close(b.clamp.y-a.clamp.y,b.sit.y-a.sit.y);
});

test('lowest pedal is at six oclock; its distance is not the maximum over the crank circle', () => {
  const p=bike(),g=api.geo(p);
  close(g.pedalDist**2,p.saddleH**2+p.crank**2+2*p.crank*g.sit.y,1e-7);
  assert.ok(g.pedalDist<p.saddleH+p.crank);
  const forward=api.geo(bike({setback:-100})),rearward=api.geo(bike({setback:100}));
  close(forward.pedalDist,rearward.pedalDist);
});

test('legacy local projects and garage entries receive defaults without changing contact points', () => {
  const old=bike(); delete old.postSetback;
  const oldest={...old};delete oldest.sitDrop;
  for(const source of [old,oldest]) {
    const p=api.cleanState({A:source,B:source,garage:[source]});
    for(const b of [p.A,p.B,...p.garage]) {
      assert.equal(b.postSetback,0);assert.equal(b.sitDrop,40);
      pointClose(api.geo(b).sit,api.geo(bike()).sit);
    }
  }
});

test('new project round trip preserves all saddle measurements, forward offsets and garage', () => {
  const p=bike({setback:-50,postSetback:25,sitDrop:55});
  const state=api.cleanState(JSON.parse(JSON.stringify({version:1,A:p,B:p,garage:[p]})));
  for(const b of [state.A,state.B,...state.garage]) for(const k of ['saddleH','setback','postSetback','sitDrop','seatTube'])assert.equal(b[k],p[k]);
});

test('invalid combined coordinates and explicit invalid new fields fail instead of producing NaN', () => {
  for(const overrides of [{saddleH:205},{saddleH:200},{sitDrop:800},{sta:0},{saddleH:NaN}])assert.throws(()=>api.saddleGeometry(bike(overrides)));
  for(const postSetback of [null,'25',Infinity,61,-51])assert.throws(()=>api.cleanBike(bike({postSetback})));
});

test('supported saddle parameter boundaries remain finite, including impossible exposed lengths', () => {
  let count=0;
  for(const saddleH of [500,745,950]) for(const setback of [-100,0,40,205,350]) for(const sitDrop of [10,40,80]) for(const postSetback of [-50,0,25,60]) for(const sta of [68,73.5,80]) for(const seatTube of [360,490,620]) {
    const p=api.cleanBike(bike({saddleH,setback,sitDrop,postSetback,sta,seatTube})),g=api.geo(p);
    close(Math.hypot(g.sit.x,g.sit.y),saddleH);
    close(g.sit.y-g.clamp.y,sitDrop);
    for(const [,rows] of api.groups)for(const [, ,fn] of rows)assert.ok(Number.isFinite(fn(p,g)));
    count++;
  }
  assert.equal(count,1620);
});

test('SVG marks the exact sit point on its saddle path and shows the shaft and offset separately', () => {
  for(const p of [bike(),bike({postSetback:25,setback:-100}),bike({saddleH:500,setback:350,seatTube:620})]) {
    const g=api.geo(p);api.renderBike(p,p,g,g);
    const svg=element('bikeSvg').innerHTML;
    assert.ok(!/NaN|Infinity/.test(svg));
    const d=svg.match(/data-part="saddle" d="([^"]+)"/)[1];
    const contact=d.match(/Q[-\d.]+ [-\d.]+ ([-\d.]+) ([-\d.]+) L/);
    assert.ok(contact);
    assert.ok(svg.includes(`cx="${Number(contact[1])}" cy="${Number(contact[2])}"`) ||
      [...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="4.5"/g)].some(m=>Math.abs(+m[1]-contact[1])<.01&&Math.abs(+m[2]-contact[2])<.01));
    assert.ok(svg.includes('data-part="seatpost-head"'));
    assert.ok(svg.includes('虚线不是坐垫导轨'));
    if(g.seatPostExtension<0)assert.match(svg,/夹头低于立管顶/);
  }
});

test('impossible clamp height warns; large horizontal difference alone does not invent a rail limit', () => {
  const p=bike({saddleH:500,setback:350,seatTube:620}),g=api.geo(p);
  api.renderReport(p,p,g,g);
  assert.match(element('warnings').textContent,/夹头高度不高于立管顶/);
  assert.ok(!element('warnings').textContent.includes('80 mm'));
});

test('cockpit identity solver remains correct and does not move the saddle', () => {
  const p=bike({postSetback:25});
  for(const target of ['bar','hood','drop']) {
    const exact=api.solveFixed(p,p,target);
    close(exact.stem,p.stem);close(exact.spacer,p.spacer);
    const found=api.searchMatch(p,p,target,[-6],70,150,10,30)[0];
    close(found.error,0);assert.equal(found.stem,p.stem);assert.equal(found.spacer,p.spacer);
  }
});

test('match warns when only BB-relative grip coordinates match and contact positions differ', () => {
  for(const [id,value] of Object.entries({target:'hood',mode:'fixed',maxSpacer:30,minStem:70,maxStem:150,lengthStep:10})){
    element(id).value=String(value);element(id).valueAsNumber=Number(value);
  }
  api.state.A=bike();api.state.B=bike({setback:250});api.renderMatch();
  assert.match(element('matchResults').innerHTML,/两车着坐点不同/);
  api.state.B=bike({postSetback:25});api.renderMatch();
  assert.ok(!element('matchResults').innerHTML.includes('两车着坐点不同'));
});
