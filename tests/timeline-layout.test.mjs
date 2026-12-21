import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
const script=html.split('<script>')[1].split('</script>')[0];
for (const scenario of [
 {name:'desktop',width:1440,height:900,heights:[240,280,260,250,260,320,285,310,290],axis:83,left:211},
 {name:'mobile',width:390,height:844,heights:[390,470,400,400,425,520,490,495,470],axis:38,left:69},
 {name:'short mobile',width:320,height:500,heights:[570,620,550,550,580,700,650,665,610],axis:33,left:57}
]){
 let scroll=0, stageTop=0, listeners={},pending=[];
 const el=(tag='div')=>({tag,id:'',children:[],attrs:{},style:{setProperty(k,v){this[k]=v}},dataset:{},classList:{toggle(){}},appendChild(c){this.children.push(c)},setAttribute(k,v){this.attrs[k]=String(v)},getAttribute(k){return this.attrs[k]},addEventListener(k,v){this[k]=v},get offsetLeft(){return scenario.left},get offsetHeight(){return scenario.heights[Number(this.dataset.index)]||0},getBoundingClientRect(){return {top:stageTop,bottom:stageTop+scenario.height}}});
 const ids=Object.fromEntries(['stage','timeline','cards','ticks','axis','focusGuide','connectors','dots','sources'].map(id=>[id,el()]));
 ids.stage.clientWidth=scenario.width;ids.stage.clientHeight=scenario.height;
 const doc={getElementById:id=>ids[id],createElement:el,createElementNS:(ns,tag)=>el(tag),documentElement:el()};
 const win={innerHeight:scenario.height,scrollY:0,addEventListener(k,v){listeners[k]=v},scrollTo(x,y){scroll=y;stageTop=-y;this.scrollY=y}};
 const context=vm.createContext({document:doc,window:win,ResizeObserver:class{observe(){}},getComputedStyle:()=>({getPropertyValue:()=>scenario.axis+'px'}),requestAnimationFrame:fn=>{pending.push(fn);return pending.length},console});
 vm.runInContext(script,context);
 const layout=vm.runInContext('layout',context);
 assert.equal(ids.cards.children.length,9);
 assert.equal(layout.scrolls.length,9);
 assert.ok(layout.total>=layout.scrolls.at(-1));
 const setScroll=y=>{scroll=y;stageTop=-y;win.scrollY=y;listeners.scroll();pending.splice(0).forEach(fn=>fn())};
 const getY=i=>Number(ids.dots.children[i].getAttribute('cy'));
 const cardTop=i=>Number(ids.cards.children[i].style.transform.match(/\((-?[\d.]+)px\)/)[1]);
 const verify=()=>{for(let i=1;i<9;i++){assert.ok(Math.abs(getY(i)-getY(i-1)-(layout.points[i]-layout.points[i-1]))<.0001);assert.ok(cardTop(i)-cardTop(i-1)-layout.heights[i-1]>=layout.gap-.003)}};
 for(let i=0;i<9;i++){setScroll(layout.scrolls[i]);verify();assert.ok(Math.abs(getY(i)-scenario.height/2)<.001);assert.ok(Math.abs(cardTop(i)+layout.heights[i]/2-scenario.height/2)<.001);assert.ok(ids.connectors.children[i].getAttribute('d').includes('L '))}
 for(let i=0;i<8;i++)for(const f of [.05,.15,.25,.5,.75,.85,.95]){setScroll(layout.scrolls[i]*(1-f)+layout.scrolls[i+1]*f);verify()}
 setScroll(layout.scrolls[6]);const before=ids.connectors.children[7].getAttribute('d');setScroll(layout.scrolls[6]+25);assert.notEqual(ids.connectors.children[7].getAttribute('d'),before);
 setScroll(0);assert.ok(cardTop(0)>=0);
 setScroll(layout.total);assert.ok(cardTop(8)+layout.heights[8]<=scenario.height+.01);
 console.log(scenario.name+': 9/9 centre alignments, 56 interpolated scroll frames, fixed calendar spacing, non-overlap, re-angling, and endpoint readability passed (simulated layout)');
}
