"""OSRM 거리·예상 시간 행렬 수집. Python 표준 라이브러리만 사용."""
import json, urllib.request, argparse, datetime, pathlib, sys
ROOT=pathlib.Path(__file__).resolve().parent
p=argparse.ArgumentParser();p.add_argument('--server', choices=['osrm','fossgis'],default='osrm');p.add_argument('--output',default='osrm_routes.json');args=p.parse_args()
base={'osrm':'https://router.project-osrm.org','fossgis':'https://routing.openstreetmap.de/routed-car'}[args.server]
places=json.loads((ROOT/'data/places.json').read_text(encoding='utf-8'));coords=[[x['lon'],x['lat']] for x in places]
url=base+'/table/v1/driving/'+';'.join(f'{a},{b}' for a,b in coords)+'?annotations=distance,duration&generate_hints=false'
try:
    req=urllib.request.Request(url,headers={'User-Agent':'SeoulTravelAlgorithmStudentProject/1.0'})
    with urllib.request.urlopen(req,timeout=45) as res: raw=json.load(res)
    n=len(coords)
    if raw.get('code')!='Ok': raise ValueError(raw.get('message',raw.get('code')))
    for k in ['distances','durations']:
        matrix=raw[k]
        if len(matrix)!=n or any(len(row)!=n or any(not isinstance(v,(int,float)) or v<0 for v in row) for row in matrix): raise ValueError(f'{k} 행렬에 누락 또는 오류가 있습니다.')
    out=pathlib.Path(args.output);out.write_text(json.dumps({'url':url,'coordinates':coords,'collected_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'response':raw},ensure_ascii=False,indent=2),encoding='utf-8')
    print(f'{n*(n-1)}개 방향별 구간 저장: {out.resolve()}')
except Exception as e:
    print('실제 API 수집 실패. 가상 데이터로 대체하지 않습니다:',e,file=sys.stderr);sys.exit(1)
