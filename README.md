# 어서와 한국은 처음이지 · 서울 여행 경로 최적화

2026 알고리즘 기말 프로젝트. 2인 팀 가정. 20개 관광지의 선호도(1~10)를 입력하고 실제 도로망 기반의 이동거리·예상 시간을 이용하여 총 만족도가 높은 방문 순서를 찾습니다.

## 1. 실행 (Windows / VS Code)

1. ZIP 전체를 압축 해제하고 해당 폴더를 VS Code에서 엽니다.
2. **루트 `index.html`** 을 우클릭 → Open with Live Server (확장 설치 필요). 또는 Chrome/Edge로 직접 엽니다. 직접 열기에서 API가 차단되면 Live Server를 사용하세요.
3. 화면의 **실제 도로 API 연결**을 누릅니다. 공개 서버 OSRM Table API를 사용하여 21개 지점의 21×21 거리/시간 행렬을 요청합니다. API 키는 필요 없습니다.
4. 420개 구간이 로딩되면 **API 원본 저장**을 눌러 `osrm_routes.json`을 저장합니다. 선호도·시간·저속 비율·복귀를 설정하고 **추천 여행 경로 계산**을 누릅니다.
5. 같은 원본을 **API 응답 JSON 불러오기**로 재사용할 수 있습니다. 실제 API 실패 시 다른 서버 선택 또는 아래 Python 방식으로 수집하세요. 가상 데이터는 별도 버튼으로만 로드되고 실제 도로라고 표시하지 않습니다.

### Python으로 직접 API 수집 (브라우저 CORS 제한 등 발생 시)

Python 3가 설치되어 있다면 VS Code 터미널에서:

```powershell
python collect_routes.py
# 첫 서버가 실패하면 다른 공개 서버 선택
python collect_routes.py --server fossgis
```

성공하면 루트에 `osrm_routes.json`이 생성됩니다. 웹의 JSON 불러오기 버튼으로 해당 파일을 선택하세요. Python 표준 라이브러리만 사용합니다. `py` 명령으로 대체해도 됩니다. API 서버는 교육용 공개 서비스로 접근 가능성/응답 품질이 보장되지 않습니다. 반복 요청보다 저장·재사용을 권장합니다.

## 2. 알고리즘/자료구조 (팀원당 중복 없는 2+2)

| 담당 | 자료구조 | 알고리즘 | 메뉴/코드 |
|---|---|---|---|
| 팀원 A | 배열, 해시 테이블(Map) | 병합 정렬, 0/1 배낭 DP | 관광지 조회/선호도, DP 후보 및 점수 상한 / `mergeSort`, `relaxedDP` |
| 팀원 B | 가중치 방향 그래프, 집합(Set) | 탐욕 경로 탐색, 백트래킹 | API/여행 조건/추천 일정/탐색 비교 / `buildGraph`, `solve`, `fare` |

병합 정렬은 분할 정복으로 관광지 및 탐색 후보를 순위화합니다. DP는 각 장소로 들어가는 최소 비용/최소 시간(낙관적 값)을 써서 2차원 배낭 완화 문제를 풉니다. 실제 경로 비용이 순서에 따라 달라지므로 DP 후보는 탐욕 경로로 구성 후 제약을 다시 검사합니다. DP의 점수는 정확한 원문제 최적값이 아니라 안전한 상한입니다. 백트래킹은 방문 순서 및 조합을 탐색하며 DP·분할 체류시간 상한을 이용해 가지치기합니다. 500,000개 상태 한도에 도달하면 현재까지 발견한 최선의 결과이며 최적 보장 없음으로 표시합니다. 최대화 대상은 방문 장소 점수 합, 동점은 비용·시간 최소입니다.

## 3. 데이터 및 계산

- `data/places.csv`, `data/places.json`: 21개 지점(출발 종로 1 + 관광지 20). 좌표는 승하차 지점 근사값; 체류시간/초기 가중치는 자체 설정. 입장료는 성인 할인 없는 참고 요금, 특정 무료 구역 기준. 남산은 케이블카 왕복 및 무료 구역, 유료 전망대 제외.
- API 원본 `osrm_routes.json`: 실제 API 수집 성공 시 생성. 21×21 행렬에서 대각선 제외 420개 방향별 이동 구간. OSRM의 도로망 기반 가장 빠른 경로 거리(m) 및 모델 예상 시간(초)이며 실시간 교통/실측 기록은 아님.
- `data/test_routes.json`: 합성 테스트 입력 420개. 실제 API 데이터 아님. 내장 `data.js`의 TEST_DATA와 동일.
- 총 10만 원, 식비 3만 원/60분, 택시+관람 7만 원, 09:00 시작, 기본 480분, 한강 최대 1곳, 중복 방문 금지, 복귀 선택.
- 구간 요금 추정 = 4800 + floor(max(0,거리-1600)/131)×100 + floor(저속초/30)×100. 저속시간은 API에 없어서 이동시간×설정비율(기본 22%). 실제 택시 미터·교통 상황·야간/호출 할증과 다를 수 있음. 영업시간·휴무·대기·식당 별도 이동 미반영.

출처: OSRM API https://project-osrm.org/docs/v5.22.0/api/ ; OpenStreetMap contributors https://www.openstreetmap.org/copyright ; 서울시 https://news.seoul.go.kr/traffic/archives/1659 ; 궁능유적본부 https://royal.khs.go.kr/ROYAL/contents/R703000000.do ; 남산케이블카 https://www.cablecar.co.kr/usage.html ; 서울스카이 https://seoulsky.lotteworld.com/price/info/ticket ; 국립중앙박물관 https://www.museum.go.kr/ ; 서울 관광 https://korean.visitseoul.net/ . 관람료·좌표는 최신 전체 검증이 완료된 데이터가 아니므로 제출/방문 전 확인.

## 4. 개발 및 검증

`index.html`은 모든 JS 및 데이터가 내장된 배포용입니다. 분리 원본은 `index_source.html`, `data.js`, `algorithms.js`, `api.js`, `app.js`입니다. 원본 수정 후 `python build_web.py`를 실행해 배포용을 다시 생성하세요. Node.js 설치 시 `node test.js`로 자동 테스트를 실행합니다. 외부 패키지 의존성 없음. 브라우저 검증은 HTML 직접 로드, 모의 HTTP 응답으로 시행했습니다. 실제 외부 API 연결은 제작 환경의 DNS 제한으로 실패하여 수집된 실제 데이터는 포함되지 않았습니다. Windows 더블클릭 및 Live Server 네트워크는 이 환경에서 직접 검증하지 못했습니다.

## 5. 배포 및 제출

GitHub 저장소에 루트 `index.html` 및 분리 코드, 데이터, 문서, API 원본을 올립니다. Settings → Pages → Deploy from a branch → main / (root) → Save. 발급된 URL을 다른 기기에서 확인한 뒤 `제출_URL.txt`에 GitHub/실행 URL을 기록합니다. 실제 API 결과로 MVP 캡처 및 비교 수치를 갱신하고 팀원 실명, 개인별 Lessons Learned/PMI를 직접 작성합니다. 2026-12-11 14:00까지 팀장이 `기말-어서와 한국은 처음이지.zip` 제출, 링크는 12/20까지 유지. 현재 파일은 검토용이며 실제 데이터·배포 URL·개인 회고는 미완료입니다.
