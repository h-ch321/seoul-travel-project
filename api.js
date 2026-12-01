'use strict';
const ENDPOINTS=['https://router.project-osrm.org','https://routing.openstreetmap.de/routed-car'];
function matrixURL(places,base=ENDPOINTS[0]){return base+'/table/v1/driving/'+places.map(p=>p.lon+','+p.lat).join(';')+'?annotations=distance,duration&generate_hints=false';}
function fromMatrix(raw,places,url){
 const n=places.length;if(raw.code!=='Ok'||!Array.isArray(raw.distances)||!Array.isArray(raw.durations)||raw.distances.length!==n||raw.durations.length!==n)throw Error('API가 거리와 시간 행렬을 반환하지 않았습니다: '+(raw.message||raw.code||'응답 형식 오류'));
 const routes=[];for(let a=0;a<n;a++){if(raw.distances[a]?.length!==n||raw.durations[a]?.length!==n)throw Error('행렬 크기 오류');for(let b=0;b<n;b++){if(a===b)continue;const distance=raw.distances[a][b],duration=raw.durations[a][b];if(!Number.isFinite(distance)||!Number.isFinite(duration)||distance<0||duration<0)throw Error('API 경로 없음: '+places[a].name+' → '+places[b].name);routes.push({a,b,distance,duration});}}
 return {mode:'osrm',source:'OSRM / OpenStreetMap 도로망 (실시간 교통 아님)',url,collected_at:new Date().toISOString(),coordinates:places.map(p=>[p.lon,p.lat]),routes};
}
async function fetchMatrix(places,base){const url=matrixURL(places,base),controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);try{const res=await fetch(url,{signal:controller.signal});if(!res.ok)throw Error('HTTP '+res.status);return fromMatrix(await res.json(),places,url);}finally{clearTimeout(timer);}}
if(typeof module!=='undefined')module.exports={matrixURL,fromMatrix};
