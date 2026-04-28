[개발자 전달용 패키지]

1) 프로젝트 실행
- Node.js 20+ 권장
- npm install
- 개발 실행: npm run dev -- -p 3010
- 운영 실행: npm run build && npm run start -- -p 3010

2) 주요 반영 사항
- 유통사 정산 관리자 페이지: 월별/일별 상세 UX 개선(탭 구조, 즉시 반영)
- 일별 탭 기본기간: 최근월(전월) 1일~말일 기본 세팅
- 월별 탭 클릭 시 검색 버튼 없이 즉시 적용
- 좌/우 상세 통계 패널 정렬 및 중앙 구분선 추가
- 외부사 정산 페이지(/external): 좌측 정산 리스트 + 우측 작품 상세 split UI 적용
- 검색 영역 정렬 보정(한 줄 배치), 컬럼명 수정(상세보기/작품상세)

3) 참고 URL
- 관리자: http://localhost:3010/
- 외부사 샘플: http://localhost:3010/external?distributorId=d1

4) 유의사항
- node_modules, .next, .git, 로그 파일은 전달 패키지에서 제외됨
