import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
assert.equal((html.match(/<script>/g)||[]).length,1);
assert.ok(!/<script\b[^>]*\bsrc\s*=|<link\b[^>]*\brel\s*=\s*["']stylesheet|<(?:img|iframe|audio|video)\b[^>]*\bsrc\s*=|@import\s|\bfetch\s*\(/i.test(html),'self-contained, no external runtime resources');
const dates=[...html.matchAll(/<article class="milestone" data-date="([^"]+)"/g)].map(m=>m[1]);
assert.equal(dates.length,27);
assert.match(html,/\.milestone \.note\{font-style:italic/);
assert.match(html,/\.overview \.qualification\{font-style:italic/);
assert.match(html,/<text id="nowLabel"[^>]*>Now<\/text>/);
assert.ok(html.indexOf('Four years of progress in 27 milestones.')<html.indexOf('id="timeline"'));
assert.ok(html.includes('four separate mathematical problems, each carrying a US$1 million prize'));
assert.ok(html.indexOf('id="timeline"')<html.indexOf('<details class="method">'));
assert.equal(dates.filter(d=>d.startsWith("2026")).length,18);
assert.equal(dates.filter(d=>d.startsWith("2026-12")).length,10);
assert.ok(!html.includes("FunSearch"));
assert.ok(html.includes("18 of these 27 milestones")&&html.includes("nine selected milestones"));
assert.deepEqual(dates.slice(2,6),["2024-01-17","2024-03-04","2024-07-25","2024-09-12"]);
assert.equal(dates.filter(d=>d==="2026-12-18").length,2);
assert.equal(dates.at(-1),"2026-12-21");
assert.deepEqual(dates,dates.slice().sort());
const script=html.split('<script>')[1].split('</script>')[0].replace(/measure\(\);\s*\}\)\(\);\s*$/, 'measure(); globalThis.test={pack,stateAt,angleIntensity,focusAt,densityAt,samples,peak,get layout(){return layout},measure,paint};})();');
for(const scenario of [
 {name:'desktop',width:1100,height:936,axis:106,left:240,heights:[335,355,325,365,280,350,290,295,230,260,245,360,360,320,315,230,235,230,270,330,290,325,465,330,310,350,310]},
 {name:'phone',width:375,height:820,axis:54,left:97,heights:[490,530,465,530,370,510,380,425,290,380,340,470,550,430,445,320,340,320,360,525,385,460,615,460,475,490,415]},
 {name:'short phone',width:320,height:430,axis:48,left:85,heights:[620,650,610,680,480,660,510,570,330,480,445,605,740,580,590,410,430,410,450,700,500,620,820,660,690,600,620]}
]){
 let scroll=0;const listeners={},pending=[];
 const make=(tag='div',data={})=>({tag,data,children:[],attrs:{},style:{setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]}},dataset:data,classList:{add(){}},
  append(c){this.children.push(c)},remove(){},replaceChildren(){this.children=[]},querySelectorAll(){return this.children},
  setAttribute(k,v){this.attrs[k]=String(v)},getAttribute(k){return this.attrs[k]},addEventListener(){},
  get offsetLeft(){return this.tag==='span'?scenario.axis:scenario.left},get offsetHeight(){return this.tag==='span'&&this.style.cssText?.includes('100svh')?scenario.height:scenario.heights[data.index]||0},
  getBoundingClientRect(){return {top:-scroll,bottom:-scroll+scenario.height+(testLayout?.total||0)}}});
 let testLayout;
 const ids=Object.fromEntries(['stage','timeline','entries','ticks','yearLabels','axis','focusTick','connectors','dots','calendarLayer','densityEnvelope','focusDot','focusCore','secondaryDot','secondaryCore','previewBefore','previewAfter','nowLabel'].map(id=>[id,make()]));
 ids.entries.children=dates.map((date,index)=>make('article',{date,index}));
 ids.stage.clientWidth=scenario.width;ids.stage.clientHeight=scenario.height;
 const document={getElementById:id=>ids[id],createElement:make,createElementNS:(ns,tag)=>make(tag),querySelector:()=>null,documentElement:make()};
 const window={innerHeight:scenario.height,scrollY:0,addEventListener(k,v){listeners[k]=v},scrollTo(x,y){scroll=typeof x==="object"?x.top:y;this.scrollY=scroll}};
 const context=vm.createContext({document,window,matchMedia:()=>({matches:false}),ResizeObserver:class{observe(){}},requestAnimationFrame:fn=>{pending.push(fn);return pending.length},console});
 vm.runInContext(script,context);
 testLayout=context.test.layout;
 const l=testLayout,n=dates.length,lead=l.textX-10-l.axis;
 const intensity=deg=>context.test.angleIntensity(Math.tan(deg*Math.PI/180)*lead,lead);
 assert.equal(intensity(0),1);
 for(const deg of [0,15,30,45,50,60,74,75,76])assert.ok(Math.abs(intensity(deg)-(deg>=75?0:Math.cos(Math.PI*deg/150)))<1e-12);
 for(const deg of [15,30,45,60,74]){assert.ok(intensity(deg)>0);assert.ok(Math.abs(intensity(deg)-intensity(-deg))<1e-12);assert.ok(intensity(deg)>intensity(deg+1));}
 assert.ok(intensity(75)<1e-12);
 assert.equal(intensity(76),0);
 assert.equal(l.heights.length,n);
 assert.ok(l.heights.every(h=>h>0));
 const same=dates.indexOf("2026-12-18");
 assert.equal(l.points[same],l.points[same+1],"same date uses exact same calendar point");
 assert.ok(l.scrolls[same+1]>l.scrolls[same],"same-day annotations have distinct scroll anchors");
 const densityPath=ids.densityEnvelope.attrs.d;
 const nums=densityPath.match(/-?[\d.]+/g).map(Number);
 const count=context.test.samples.length;
 assert.equal(nums.length,count*4);
 assert.equal(context.test.peak,Math.max(...context.test.samples.map(p=>p.value)));
 for(let j=0;j<count;j++){
  const k=2*(2*count-1-j);
  assert.ok(Math.abs(nums[2*j]+nums[k]-2*l.axis)<.0021,'symmetric envelope');
  assert.equal(nums[2*j+1],nums[k+1]);
  assert.ok(Math.abs(nums[2*j+1]-context.test.samples[j].day*l.scale)<.001,'date-proportional density');
 }
 const independent=day=>dates.reduce((sum,d)=>sum+Math.exp(-Math.pow((day-(Date.parse(d)-Date.parse(dates[0]))/86400000)/22,2)/2),0);
 for(const d of [0,22,300,...dates.slice(2,4).map(date=>(Date.parse(date)-Date.parse(dates[0]))/86400000),1000,1460])assert.ok(Math.abs(context.test.densityAt(d)-independent(d))<1e-10);
 assert.equal(ids.dots.children.length,n);
 if(l.small){
  assert.ok(l.halfWidth>=29,'mobile envelope has meaningful width');
  assert.ok(l.axis-l.halfWidth>=8 && l.axis+l.halfWidth<=l.textX-8);
 }
 const setScroll=y=>{scroll=y;window.scrollY=y;listeners.scroll();pending.splice(0).forEach(fn=>fn())};
 const shiftY=()=>Number(ids.calendarLayer.attrs.transform.match(/translate\(0 (.+)\)/)[1]);
 const dotY=i=>Number(ids.dots.children[i].getAttribute('cy'))+shiftY();
 const cardTop=i=>Number(ids.entries.children[i].style.transform.match(/\((-?[\d.]+)px\)/)[1]);
 const logicalTop=i=>context.test.stateAt(scroll,l).centres[i]+l.h/2-context.test.stateAt(scroll,l).clock-l.heights[i]/2;
 function verify(){
  assert.equal(ids.densityEnvelope.attrs.d,densityPath,'density unchanged during scrolling');
  const shift=shiftY();
  const state=context.test.stateAt(scroll,l);
  const nowY=(Date.parse("2026-12-25")-Date.parse(dates[0]))/86400000*l.scale;
  assert.ok(Math.abs(Number(ids.axis.attrs.y2)-nowY)<.001,'axis ends at review date');
  assert.ok(Math.abs(Number(ids.nowLabel.attrs.y)-nowY-4)<.001,'Now label at end');
  const previews=[ids.previewBefore,ids.previewAfter];
  const primary=Number(ids.focusDot.attrs.opacity);
  if(primary>=.3501)assert.ok(previews.every(p=>Number(p.attrs.opacity)===0),'preview yields to full focus');
  for(let q=0;q<2;q++){
   const opacity=Number(previews[q].attrs.opacity);
   assert.ok(opacity>=0&&opacity<=.78);
   if(opacity>0)assert.ok(Math.abs(Number(previews[q].attrs.cy)-dotY(state.k+q))<.002,'preview stays on exact event date');
  }
  if(l.points[state.k]===l.points[state.k+1])assert.equal(Number(previews[1].attrs.opacity),0,'same-day preview rings not duplicated');
  if(primary<.05&&dotY(state.k)>=0&&dotY(state.k+1)<=l.h)assert.ok(previews.some(p=>Number(p.attrs.opacity)>.3),'weak-focus gap has clearly visible marker cue');
  const yearDates=[dates[0],...['2023','2024','2025','2026'].map(y=>y+'-01-01')];
  const yearYs=yearDates.map(d=>(Date.parse(d)-Date.parse(dates[0]))/86400000*l.scale+shift+4);
  const yr=ids.yearLabels.children;
  assert.equal(yr.length,5);
  // DOM order is 2023–26, then the initial 2022 label.
  const ordered=[yr.at(-1),...yr.slice(0,-1)];
  for(let i=0;i<ordered.length;i++){
    const expected=Math.min(Math.max(yearYs[i],17),(yearYs[i+1]??Infinity)-20);
    assert.ok(Math.abs(Number(ordered[i].attrs.y)-expected)<.0021,'sticky year preserves natural boundary and push-off');
    assert.equal(ordered[i].attrs.visibility,expected < -4 || expected > l.h+16?'hidden':'visible');
    if(i>0)assert.ok(Number(ordered[i].attrs.y)-Number(ordered[i-1].attrs.y)>=19.999,'year labels cannot overlap');
  }

  for(let i=0;i<n;i++){
    assert.ok(Math.abs(dotY(i)-l.points[i]-shift)<.0001,'envelope and milestones share calendar translation');
    assert.equal(ids.dots.children[i].tag,'circle');
    assert.equal(Number(ids.dots.children[i].attrs.cx),l.axis);
    assert.equal(Number(ids.dots.children[i].attrs.r),l.small?2.8:3.2);
    const expected=logicalTop(i);
    if(expected<l.h+120&&expected+l.heights[i]>-120){assert.ok(Math.abs(cardTop(i)-expected)<.001,'near cards positioned exactly');}
    else assert.ok(cardTop(i)>l.h||cardTop(i)+l.heights[i]<0,'far cards safely parked');
    if(Number(ids.entries.children[i].style['--emphasis'])>0){
      assert.ok(Math.atan2(Math.abs(cardTop(i)+l.heights[i]/2-dotY(i)),lead)<=75*Math.PI/180+.0001,'focus within 75 degrees');
    }
  }
  const active=ids.entries.children.map((a,i)=>({i,e:Number(a.style['--emphasis'])})).filter(a=>a.e>0).sort((a,b)=>b.e-a.e);
  assert.ok(active.length<=2,'one primary and at most one crossfade');
  if(active.length===2){assert.equal(Math.abs(active[0].i-active[1].i),1,'consecutive handoff');assert.ok(active[1].e<=.5,'secondary remains subdued');if(l.points[active[0].i]===l.points[active[1].i])assert.equal(Number(ids.secondaryDot.attrs.opacity),0,'same-day ring not duplicated');else assert.ok(Math.abs(Number(ids.secondaryDot.attrs.opacity)-active[1].e)<.00015,'secondary ring matches handoff');}
  if(active.length){const {i,e}=active.find(a=>Math.abs(Number(ids.focusDot.attrs.cy)-dotY(a.i))<.002&&Number(ids.focusDot.attrs.opacity)===a.e)||active[0];
   assert.equal(e,active[0].e,'dominant ring has greatest intensity');
   assert.ok(Math.abs(Number(ids.focusDot.attrs.cy)-dotY(i))<.002,'ring belongs to active event');
   assert.equal(Number(ids.focusDot.attrs.opacity),e);
   assert.ok(Math.abs(Number(ids.focusDot.attrs.r)-((l.small?2.8:3.2)+((l.small?7:8.5)-(l.small?2.8:3.2))*e))<.002,'smooth radius');
   assert.ok(Math.abs(Number(ids.connectors.children[i].attrs['stroke-width'])-(.75+.65*e))<.002,'connector emphasis follows ring');
  }
  if(l.small){
   for(const label of ids.yearLabels.children.filter(e=>e.tag==='text'&&e.attrs.class==='axis-year')){
    assert.equal(Number(label.attrs.x),5,'year has left margin');
    assert.ok(Number(label.attrs.x)+36<=l.axis-7,'year fits before tick (conservative four-digit width)');
   }
   if(Number(ids.focusDot.attrs.opacity)>0){
    assert.ok(ids.entries.children.some((a,i)=>Math.abs(dotY(i)-Number(ids.focusDot.attrs.cy))<.002&&Math.atan2(Math.abs(cardTop(i)+l.heights[i]/2-dotY(i)),lead)<=75*Math.PI/180+.0001),'focused marker within angular range');
   }
  }
  for(let i=1;i<n;i++){
   assert.ok(Math.abs(dotY(i)-dotY(i-1)-(l.points[i]-l.points[i-1]))<.0001,'calendar points fixed');
   assert.ok(logicalTop(i)-logicalTop(i-1)-l.heights[i-1]>=l.gap-.003,'descriptions do not collide');
  }
 }
 for(let i=1;i<n-1;i++){
   const u=l.scrolls[i],eps=.001;
   const a=context.test.stateAt(u-eps,l),b=context.test.stateAt(u,l),c=context.test.stateAt(u+eps,l);
   assert.ok(Math.abs((b.clock-a.clock)/eps-(c.clock-b.clock)/eps)<.001,'calendar C1 continuity');
   for(let j=0;j<n;j++)assert.ok(Math.abs((b.centres[j]-a.centres[j])/eps-(c.centres[j]-b.centres[j])/eps)<.001,'card C1 continuity');
 }
 for(let i=0;i<n;i++){
  setScroll(l.scrolls[i]);verify();assert.ok(Math.abs(dotY(i)-scenario.height/2)<.001);
  assert.ok(Math.abs(Number(ids.focusDot.attrs.cy)-dotY(i))<.001,'focused marker matches event');
  assert.equal(Number(ids.focusDot.attrs.opacity),1);
  assert.equal(Number(ids.previewBefore.attrs.opacity),0);assert.equal(Number(ids.previewAfter.attrs.opacity),0);
  assert.ok(Math.abs(Number(ids.focusCore.attrs.cy)-dotY(i))<.001);
  assert.equal(Number(ids.focusCore.attrs.opacity),1);
  assert.ok(Number(ids.focusCore.attrs.r)>Number(ids.dots.children[i].attrs.r));
  assert.ok(Number(ids.focusDot.attrs.r)>2*Number(ids.dots.children[i].attrs.r));
  assert.ok(Math.abs(cardTop(i)+l.heights[i]/2-scenario.height/2)<.001,'anchor centered');
  const numbers=ids.connectors.children[i].getAttribute('d').match(/-?[\d.]+/g).map(Number);
  assert.ok(Math.abs(numbers[1]-numbers[4])<.001,'anchor connector horizontal');
 }
 let widened=0,crossfades=0,decemberCrossfades=0;for(let i=0;i<n-1;i++)for(const f of Array.from({length:99},(_,j)=>(j+1)/100)){setScroll(l.scrolls[i]*(1-f)+l.scrolls[i+1]*f);verify();const highlighted=ids.entries.children.filter(a=>Number(a.style['--emphasis'])>.001);if(highlighted.length===2){crossfades++;if(i>=16)decemberCrossfades++}for(let j=0;j<n;j++)if(Number(ids.entries.children[j].style['--emphasis'])>.05&&Math.atan2(Math.abs(cardTop(j)+l.heights[j]/2-dotY(j)),lead)>50*Math.PI/180)widened++}
 assert.ok(widened>0,'focus visibly extends beyond old 50 degree gate');
 console.log(scenario.name+': '+widened+' intermediate frames with visible focus beyond the old 50 degree gate; '+crossfades+' crossfade frames ('+decemberCrossfades+' in December).');
 setScroll(l.scrolls[15]);const path=ids.connectors.children[15].getAttribute('d');setScroll(l.scrolls[15]+(l.scrolls[16]-l.scrolls[15])*.5);assert.notEqual(ids.connectors.children[15].getAttribute('d'),path);
 setScroll(0);assert.ok(cardTop(0)>=-.01);setScroll(l.total);assert.ok(cardTop(n-1)+l.heights[n-1]<=scenario.height+.01);
 if(l.small){
   // Reproduce the screenshot: a fixed small-viewport reference while the
   // visual viewport grows by 100 CSS pixels when browser chrome collapses.
   const index=3,anchor=l.scrolls[index],oldAnchors=[...l.scrolls],oldTotal=l.total;
   setScroll(anchor);
   for(const extra of [35,100,62,0]){
     const h=scenario.height+extra;
     window.visualViewport={height:h,offsetTop:0,scale:1};
     ids.stage.clientHeight=h;
     context.test.measure();
     assert.equal(context.test.layout,l,'height-only resize retains packed calendar geometry');
     assert.equal(l.h,h);
     assert.equal(ids.stage.style['--visible-height'],h+'px');
     assert.deepEqual([...l.scrolls],oldAnchors);
     assert.equal(l.total,oldTotal);
     assert.equal(scroll,anchor,'toolbar resize does not interrupt scroll');
     assert.equal(ids.timeline.style.height,oldTotal+h+'px');
     assert.ok(Math.abs(dotY(index)-h/2)<.001);
     assert.ok(Math.abs(cardTop(index)+l.heights[index]/2-h/2)<.001);
     assert.equal(Number(ids.focusDot.attrs.opacity),1);
     verify();
   }
   // Restricted browser mode: CSS dynamic height fallback without VV.
   delete window.visualViewport;ids.stage.clientHeight=scenario.height+80;
   context.test.measure();
   assert.equal(ids.stage.style['--visible-height'],undefined);
   assert.equal(l.h,scenario.height+80);
   assert.equal(scroll,anchor);
   assert.equal(Number(ids.focusDot.attrs.opacity),1);
   ids.stage.clientHeight=scenario.height;context.test.measure();
   console.log(scenario.name+': visual viewport expansion, collapse and CSS fallback preserve centre and anchor.');
 }
 console.log(scenario.name+': '+n+' centered horizontal connectors, '+((n-1)*99)+' intermediate scroll frames, calendar proportionality, collision avoidance and endpoints passed.');
}
console.log('All standalone source and layout checks passed.');
