'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs');
const {mergeSort,fare,buildGraph,solve}=require('./algorithms');const {matrixURL,fromMatrix}=require('./api');
const p=JSON.parse(fs.readFileSync(__dirname+'/data/places.json')), fixture=JSON.parse(fs.readFileSync(__dirname+'/data/test_routes.json'));
const weights=Object.fromEntries(p.slice(1).map(x=>[x.id,x.defaultWeight]));
const opt={minutes:480,returnHome:true,weights,nodeLimit:500000};
let count=0;function test(name,f){f();count++;console.log('PASS | '+name);}
function valid(s,ps,g,o){let prev=0,score=0,cost=0,time=0,park=0;const used=new Set();for(const id of s.path){assert(!used.has(id));used.add(id);const x=ps[id],e=g[prev][id];score+=o.weights[id];cost+=e.cost+x.fee;time+=e.minutes+x.dwell;park+=x.category==='한강'?1:0;prev=id;}if(o.returnHome&&s.path.length){cost+=g[prev][0].cost;time+=g[prev][0].minutes;}assert.equal(score,s.score);assert.equal(cost,s.cost);assert.equal(time,s.time);assert(cost<=70000&&time+60<=o.minutes&&park<=1);}
const g=buildGraph(fixture,p,22);
test('병합 정렬 안정성 및 원본 보존',()=>{const a=[{v:2,id:1},{v:1,id:2},{v:2,id:3}];assert.deepEqual(mergeSort(a,(a,b)=>a.v-b.v).map(x=>x.id),[2,1,3]);assert.equal(a[0].id,1);});
test('택시 요금 경계: 1600m, 1731m, 30초',()=>{assert.equal(fare(1600,0),4800);assert.equal(fare(1731,30),5000);assert.equal(fare(1730,29),4800);});
test('그래프 420개 간선 및 중복 거부',()=>{assert.equal(g.flat().filter(Boolean).length,420);const bad={...fixture,routes:[fixture.routes[1],...fixture.routes.slice(1)]};assert.throws(()=>buildGraph(bad,p,22));});
const fake={code:'Ok',distances:g.map(row=>row.map(x=>x?.distance??0)),durations:g.map(row=>row.map(x=>x?.duration??0))};
test('API 응답 파서 계약(모의 응답): 21×21, 420개 방향별 간선',()=>{const d=fromMatrix(fake,p,matrixURL(p));assert.equal(d.routes.length,420);assert.equal(d.routes[0].distance,g[0][1].distance);const broken=structuredClone(fake);broken.distances[0][1]=null;assert.throws(()=>fromMatrix(broken,p,'mock'));});
let r;test('기본 여행: 탐욕/DP 후보/백트래킹 모두 실제 제약 검증',()=>{r=solve(p,g,opt);for(const s of [r.greedy,r.dpRoute,r.best])valid(s,p,g,opt);assert(r.best.score>=r.greedy.score&&r.best.score>=r.dpRoute.score);assert(r.dp.upper>=r.best.score);});
test('식사만 가능한 60분: 빈 경로',()=>{const s=solve(p,g,{...opt,minutes:60});assert.deepEqual(s.best.path,[]);});
test('탐색 한도 도달 표시',()=>{const s=solve(p,g,{...opt,nodeLimit:1});assert.equal(s.cut,true);valid(s.best,p,g,opt);});
function brute(ps,gg,o){let best={score:-1,cost:Infinity,time:Infinity};function dfs(path,cost,time,score,park){const prev=path.at(-1)??0,e=o.returnHome&&path.length?gg[prev][0]:{cost:0,minutes:0};const a={score,cost:cost+e.cost,time:time+e.minutes};if(a.cost<=70000&&a.time+60<=o.minutes&&(a.score>best.score||a.score===best.score&&(a.cost<best.cost||a.cost===best.cost&&a.time<best.time)))best=a;for(const x of ps.slice(1)){if(path.includes(x.id)||(park&&x.category==='한강'))continue;const edge=gg[prev][x.id];if(cost+edge.cost+x.fee>70000||time+edge.minutes+x.dwell+60>o.minutes)continue;dfs([...path,x.id],cost+edge.cost+x.fee,time+edge.minutes+x.dwell,score+o.weights[x.id],park||x.category==='한강');}}dfs([],0,0,0,false);return best;}
test('소규모 7개 관광지, 한강 2개 포함, 8개 조건 전수탐색 대조',()=>{const ids=[0,1,4,5,6,7,15,16],ps=ids.map((i,id)=>({...p[i],id})),gg=ids.map(i=>ids.map(j=>g[i][j]));for(const minutes of [180,240,360,480])for(const returnHome of [true,false]){const o={minutes,returnHome,weights:Object.fromEntries(ps.slice(1).map(x=>[x.id,x.defaultWeight])),nodeLimit:500000};const rr=solve(ps,gg,o),b=brute(ps,gg,o);assert(!rr.cut);assert.deepEqual({score:rr.best.score,cost:rr.best.cost,time:rr.best.time},b);assert(rr.dp.upper>=b.score);valid(rr.best,ps,gg,o);}});
console.log('\n총 '+count+'개 테스트 통과. 실제 외부 API 응답이 아닌 시험 데이터 사용.');
console.log(JSON.stringify({greedy:r.greedy,dpRoute:r.dpRoute,best:r.best,dpUpper:r.dp.upper,dpStates:r.dp.states,dpUpdates:r.dp.updates,nodes:r.nodes,pruned:r.pruned,rejected:r.rejected,cut:r.cut},null,2));
