'use strict';
// A: 자료구조 1 배열, 자료구조 2 해시 테이블(Map), 알고리즘 1 병합 정렬, 알고리즘 2 0/1 배낭 DP
// B: 자료구조 3 가중치 방향 그래프, 자료구조 4 집합(Set), 알고리즘 3 탐욕, 알고리즘 4 백트래킹
const FOOD=30000, BUDGET=70000, MEAL=60;
function mergeSort(a,cmp){ // 분할 정복: 추천 후보 순위 및 상한 계산 순서
 if(a.length<2)return a.slice(); const m=a.length>>1,l=mergeSort(a.slice(0,m),cmp),r=mergeSort(a.slice(m),cmp),out=[];
 let i=0,j=0;while(i<l.length&&j<r.length)out.push(cmp(l[i],r[j])<=0?l[i++]:r[j++]);return out.concat(l.slice(i),r.slice(j));
}
// 요청한 단순 합산 모델. OSRM에는 실제 저속시간이 없으므로 저속 비율을 별도 설정.
function fare(d,slow){return 4800+100*Math.floor(Math.max(0,d-1600)/131)+100*Math.floor(slow/30);}
function buildGraph(data,places,slowPct){ // 가중치 방향 그래프: 인접 행렬
 if(!['osrm','test'].includes(data.mode)||!Array.isArray(data.routes)||data.routes.length!==places.length*(places.length-1))throw Error('방향별 경로 개수가 잘못되었습니다.');
 if(!Number.isFinite(slowPct)||slowPct<0||slowPct>100)throw Error('저속 비율은 0~100%입니다.');
 const n=places.length,g=Array.from({length:n},()=>Array(n).fill(null));
 for(const r of data.routes){const {a,b,distance,duration}=r;if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=n||b>=n||a===b||g[a][b]||!Number.isFinite(distance)||!Number.isFinite(duration)||distance<0||duration<0)throw Error('경로 누락·중복 또는 잘못된 거리/시간');
  const slow=duration*slowPct/100;g[a][b]={distance,duration,slow,minutes:Math.ceil(duration/60),cost:fare(distance,slow)};
 }return g;
}
function relaxedDP(items,graph,weights,minutes,budget){ // 0/1 배낭 DP (비용·시간 2차원, 각 장소 최대 한 번)
 // 각 장소의 최소 진입 택시비 및 최소 진입 시간: 실제 경로보다 낙관적인 하한.
 // 복귀·한강 제약은 완화하므로 최댓값은 실제 최적 점수의 안전한 상한.
 const n=graph.length,C=Math.floor(budget/100),T=minutes,W=T+1,S=(C+1)*W;
 const bounds=items.map(p=>{let cost=Infinity,time=Infinity;for(let i=0;i<n;i++)if(i!==p.id){cost=Math.min(cost,graph[i][p.id].cost);time=Math.min(time,graph[i][p.id].minutes);}return {p,c:Math.floor((cost+p.fee)/100),t:time+p.dwell};});
 const layers=[new Uint16Array(S)];let updates=0;
 for(const {p,c,t} of bounds){const prev=layers.at(-1),cur=prev.slice();for(let b=c;b<=C;b++){const off=b*W,src=(b-c)*W;for(let m=t;m<=T;m++){const v=prev[src+m-t]+weights[p.id];if(v>cur[off+m]){cur[off+m]=v;updates++;}}}layers.push(cur);}
 let b=C,m=T;const ids=[];for(let i=bounds.length;i>0;i--){const {p,c,t}=bounds[i-1];if(layers[i][b*W+m]>layers[i-1][b*W+m]){ids.push(p.id);b-=c;m-=t;}}
 return {upper:layers.at(-1)[C*W+T],ids:ids.reverse(),updates,states:(items.length+1)*S};
}
function solve(places,g,opt){
 const limit=opt.minutes-MEAL,budget=BUDGET, weights=opt.weights;
 if(!Number.isInteger(opt.minutes)||limit<0||opt.minutes>720||places.slice(1).some(p=>!Number.isInteger(weights[p.id])||weights[p.id]<1||weights[p.id]>10))throw Error('여행 시간 또는 선호도 입력 오류');
 if(!Number.isInteger(opt.nodeLimit)||opt.nodeLimit<1)throw Error('탐색 한도 오류');
 const index=new Map(places.map(p=>[p.id,p])); // 해시 테이블: 후보 ID -> 관광지
 const items=places.slice(1),empty=()=>({path:[],score:0,cost:0,taxi:0,ticket:0,time:0,travel:0,dwell:0,distance:0,park:0});
 const valid=s=>s.cost<=budget&&s.time<=limit;
 const better=(a,b)=>a.score>b.score||a.score===b.score&&(a.cost<b.cost||a.cost===b.cost&&a.time<b.time);
 function append(s,p){if(s.park&&p.category==='한강')return null;const e=g[s.path.at(-1)??0][p.id];const t={path:[...s.path,p.id],score:s.score+weights[p.id],cost:s.cost+e.cost+p.fee,taxi:s.taxi+e.cost,ticket:s.ticket+p.fee,time:s.time+e.minutes+p.dwell,travel:s.travel+e.minutes,dwell:s.dwell+p.dwell,distance:s.distance+e.distance,park:s.park+(p.category==='한강'?1:0)};return valid(t)?t:null;}
 function finish(s){if(!opt.returnHome||!s.path.length)return s;const e=g[s.path.at(-1)][0];return {...s,cost:s.cost+e.cost,taxi:s.taxi+e.cost,time:s.time+e.minutes,travel:s.travel+e.minutes,distance:s.distance+e.distance};}
 // 병합 정렬: 추가 비용 대비 점수 내림차순. 매 위치에서 다시 순위를 계산한다.
 function rank(s,ps){const from=s.path.at(-1)??0;return mergeSort(ps,(a,b)=>weights[b.id]/(g[from][b.id].cost+b.fee)-weights[a.id]/(g[from][a.id].cost+a.fee)||a.id-b.id);}
 function greedy(ps){ // 탐욕법: 즉시 가장 좋은 후보 선택, 이후 선택은 번복하지 않는다.
  const start=performance.now(),used=new Set();let s=empty(),checks=0;
  while(true){let next=null;for(const p of rank(s,ps.filter(p=>!used.has(p.id)))){checks++;const t=append(s,p);if(t&&valid(finish(t))){next=t;break;}}if(!next)break;s=next;used.add(s.path.at(-1));}
  return {result:finish(s),ms:performance.now()-start,checks};
 }
 const greedyRun=greedy(items),t0=performance.now(),dp=relaxedDP(items,g,weights,limit,budget),dpMs=performance.now()-t0;
 // DP 완화 조합을 실제 경로로 재검증하고 탐욕 순서로 구성하여 초기 해 개선.
 const dpRun=greedy(dp.ids.map(id=>index.get(id)));
 let best=better(dpRun.result,greedyRun.result)?dpRun.result:greedyRun.result;
 const start=performance.now(),visited=new Set();let nodes=0,cut=false,pruned=0,rejected=0;
 const density=mergeSort(items,(a,b)=>weights[b.id]/b.dwell-weights[a.id]/a.dwell||a.id-b.id);
 function upper(s){let time=limit-s.time,score=s.score;for(const p of density){if(visited.has(p.id))continue;if(time<=0)break;const use=Math.min(time,p.dwell);score+=weights[p.id]*use/p.dwell;time-=use;}return Math.min(dp.upper,score);}
 function dfs(s){ // 백트래킹 + 분기 한정: 모든 방문 순서와 부분집합, 안전한 점수 상한
  if(nodes>=opt.nodeLimit){cut=true;return;}nodes++;const f=finish(s);if(valid(f)&&better(f,best))best=f;
  const ub=upper(s);if(ub+1e-8<best.score||(ub<=best.score&&s.cost>=best.cost&&s.score<best.score)){pruned++;return;}
  for(const p of rank(s,items.filter(p=>!visited.has(p.id)))){const t=append(s,p);if(!t){rejected++;continue;}visited.add(p.id);dfs(t);visited.delete(p.id);if(cut)return;}
 }
 dfs(empty());return {greedy:greedyRun.result,greedyMs:greedyRun.ms,greedyChecks:greedyRun.checks,dp,dpRoute:dpRun.result,dpMs:dpMs+dpRun.ms,best,searchMs:performance.now()-start,nodes,pruned,rejected,cut};
}
if(typeof module!=='undefined')module.exports={mergeSort,fare,buildGraph,relaxedDP,solve};
