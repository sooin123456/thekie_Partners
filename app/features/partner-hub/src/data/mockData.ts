import type { AlertItem, DataModelItem, MaterialItem, Memo, NewsItem, ReferenceItem, ZebCase } from '../types/domain'

type SeedMemo = Omit<Memo, 'originalBody' | 'aiSummary' | 'versions'> & Partial<Pick<Memo, 'originalBody' | 'aiSummary' | 'versions'>>

function normalizeSeedMemo(memo: SeedMemo): Memo {
  const originalBody = memo.originalBody ?? memo.body
  const aiSummary = memo.aiSummary ?? `${memo.tags[0] ?? '고객소개'} 메모: ${memo.title}`
  return {
    ...memo,
    originalBody,
    aiSummary,
    versions: memo.versions ?? [
      {
        version: 1,
        event: 'created',
        actor: memo.partner,
        at: memo.date,
        body: originalBody,
        aiSummary,
      },
      ...(memo.shared
        ? [{
            version: 2,
            event: 'shared' as const,
            actor: memo.partner,
            at: memo.sharedAt ?? memo.changed,
            body: originalBody,
            aiSummary,
          }]
        : []),
    ],
    sharedAt: memo.sharedAt ?? (memo.shared ? memo.changed : undefined),
  }
}

const seedMemoList: SeedMemo[] = [
  {
    id: 1,
    title: 'OO공장 전기요금 절감 문의',
    body: '담당자가 월 전기요금이 높고 설비별 사용량을 알고 싶다고 함. 다음 미팅 때 EMS 설명 가능성 있음.',
    tags: ['고객소개', 'EMS', '스마트미터'],
    status: '검토중',
    shared: true,
    date: '오늘 14:20',
    partner: '그린컨설팅',
    partnerType: '영업 파트너',
    attachments: ['현장사진.jpg', '전기요금.xlsx'],
    changed: '오늘 14:48 수정',
    comments: [
      { author: 'THEKIE 운영팀', role: 'admin', time: '15분 전', body: '월별 전기요금과 설비별 계량 여부만 추가로 확인해주세요.' },
      { author: '그린컨설팅', role: 'partner', time: '5분 전', body: '고객에게 고지서 12개월 자료 요청했습니다.' },
    ],
  },
  {
    id: 2,
    title: '물류센터 냉동창고 사용량 확인',
    body: '피크전력과 냉동설비 전력 분리가 안 된다고 함. 층별보다 설비별 계측 필요해 보임.',
    tags: ['관제점', 'RTU', '추가정보 필요'],
    status: '추가정보 요청',
    shared: true,
    date: '오늘 11:05',
    partner: '에너지브릿지',
    partnerType: '전략적 파트너',
    attachments: ['분전반사진.png'],
    changed: '오늘 11:40 수정',
    comments: [{ author: 'THEKIE 기술팀', role: 'admin', time: '1시간 전', body: '냉동기 대수와 분전반 사진을 2장 더 부탁드립니다.' }],
  },
  {
    id: 3,
    title: '공공건물 ZEB 5등급 가능성',
    body: '기축 공공건물. 연면적 약 7,800㎡. BEMS 없음. 태양광 설치 공간은 있다고 들음.',
    tags: ['ZEB 검토', '공공건물', 'BEMS'],
    status: '제안 준비',
    shared: true,
    date: '어제',
    partner: '제로로드',
    partnerType: '우수 파트너',
    attachments: ['건축개요.pdf', '옥상사진.jpg', '면적표.xlsx'],
    changed: '어제 18:10 수정',
    comments: [{ author: 'THEKIE 운영팀', role: 'admin', time: '어제', body: '예상 ZEB 5등급 보완 필요로 정리했습니다. 고객 미팅용 앱 내 요약을 확인해주세요.' }],
  },
  {
    id: 4,
    title: '대학 연구동 탄소관리 리포트',
    body: 'ESG 보고용 배출량 산정에 관심. 기존 고지서 자료는 갖고 있고 계측 데이터는 확인 필요.',
    tags: ['탄소관리', 'ESG', '자료요청'],
    status: '내 메모',
    shared: false,
    date: '06.20',
    partner: '그린컨설팅',
    partnerType: '영업 파트너',
    attachments: [],
    changed: '06.20 09:30 작성',
    comments: [],
  },
  {
    id: 5,
    title: 'OO학교 ZEB 인증 상담',
    body: '리모델링 계획 중. ZEB 인증 가능 여부 확인 요청. 예산은 미정.',
    tags: ['ZEB 검토', '학교', '리모델링'],
    status: '접수됨',
    shared: true,
    date: '06.17',
    partner: '에코링크',
    partnerType: '영업 파트너',
    attachments: ['상담메모.docx'],
    changed: '06.17 13:12 공유',
    comments: [],
  },
]

export const memos: Memo[] = seedMemoList.map(normalizeSeedMemo)

export const zebCase: ZebCase = {
  title: '공공건물 ZEB 5등급 가능성',
  address: '서울시 강서구 공항대로',
  use: '공공업무시설',
  area: '7,800㎡',
  floors: '지상 6층 / 지하 1층',
  buildingType: '기축 리모델링',
  confidence: 82,
  expectedGrade: '예상 ZEB 5등급',
  status: '보완 필요',
  missing: ['BEMS 또는 원격검침 구성 자료', '최근 12개월 에너지 사용량', '태양광 설치 가능 면적', '설비별 계량 가능 여부'],
  privateCost: '관리자 참고: 약 1.8억~2.6억 범위, 자료 충족 후 재산정',
  privateFormula: '관리자 참고: 1차 에너지소요량, 자립률, 계측/BEMS 충족 여부를 내부 기준표로 검증',
}

export const news: NewsItem[] = [
  {
    id: 1,
    title: '공공건축물 ZEB 검토 시 원격검침 증빙 확인 강화',
    meta: '정책 업데이트',
    category: '정책 트렌드',
    excerpt: 'ZEB 상담 전 BEMS/원격검침 구성과 에너지 사용량 자료 보유 여부를 먼저 확인합니다.',
    body: '파트너는 고객 상담 단계에서 주소, 용도, 연면적, 층수, 최근 12개월 에너지 사용량, BEMS 또는 원격검침 구성 여부를 게시판에 남겨주세요. THEKIE는 해당 자료를 기준으로 예비 등급과 부족자료를 분리해 안내합니다.',
    pinned: true,
    updatedAt: '오늘 09:20',
    published: true,
  },
  {
    id: 2,
    title: '스마트미터 기반 에너지 데이터 수집 수요 증가',
    meta: '시장 동향',
    category: '제도 사례',
    excerpt: '전기요금 절감 상담에서 설비별 계측 가능 여부가 영업기회 판단의 핵심 단서가 되고 있습니다.',
    body: '고객이 전기요금 절감, 피크전력, 설비별 사용량을 묻는 경우 스마트미터/RTU/EMS 상담으로 전환될 가능성이 높습니다. 현장 사진, 분전반 구성, 기존 계량기 유무를 짧게 메모해도 THEKIE가 후속 검토를 이어갈 수 있습니다.',
    pinned: false,
    updatedAt: '어제',
    published: true,
  },
  {
    id: 3,
    title: '탄소관리 상담 전 필수 질문지 개정',
    meta: 'THEKIE 자료',
    category: '공지',
    excerpt: 'ESG/탄소관리 상담은 고지서, 배출원, 계측 데이터 보유 여부부터 확인합니다.',
    body: '탄소관리 상담은 업종, 사업장 수, 전기/가스/연료 사용 자료, 기존 ESG 보고 여부, 계측 데이터 보유 여부를 먼저 확인하면 검토 속도가 빨라집니다.',
    pinned: false,
    updatedAt: '06.21',
    published: true,
  },
]

export const materials: MaterialItem[] = [
  { id: 1, title: '고객 설명용 ZEB 한 장 요약', type: '고객 설명용', desc: '고객 앞에서 앱 안에서만 보여주는 쉬운 요약', published: true },
  { id: 2, title: '파트너 필요용 ZEB 인증 가이드', type: '파트너 필요용', desc: '등급, 자료, 검토 흐름을 조금 더 깊게 정리', published: true },
  { id: 3, title: 'EMS·스마트미터 제안 흐름', type: '고객 설명용', desc: '전기요금 절감 상담에서 바로 보여줄 수 있는 자료', published: true },
  { id: 4, title: 'RTU/계측 포인트 내부 체크리스트', type: '파트너 필요용', desc: '기술팀 요청 전 확인할 질문 모음', published: true },
  { id: 5, title: '입찰 전 영업 실적 공유 기준', type: '공지', desc: '금액, 종료일, 수주확률, 조달 여부를 남기는 기준', published: true },
  { id: 6, title: '공공 ZEB 예산 편성 트렌드', type: '정책 트렌드', desc: '지자체·부처별 예산 상담에서 확인할 흐름', published: true },
  { id: 7, title: '조달청/나라장터 제도 사례', type: '제도 사례', desc: '입찰 전후 구분과 담당 부처 확인 사례', published: true },
]

export const alerts: AlertItem[] = [
  { title: '추가정보 요청', body: 'OO공장 건은 월별 전기요금 자료가 필요합니다.', meta: '앱 알림 + 이메일 발송됨', action: { type: 'partnerView', view: 'board', label: '게시판 확인' } },
  { title: 'ZEB 검토 결과 업데이트', body: '공공건물 건의 검토 신뢰도가 82점으로 갱신되었습니다.', meta: '오늘 13:20', action: { type: 'partnerView', view: 'zeb', label: '검토 보기' } },
  { title: '자료실 업데이트', body: '고객 설명용 ZEB 한 장 요약 자료가 수정되었습니다.', meta: '어제', action: { type: 'partnerView', view: 'materials', label: '자료 보기' } },
]

export const openSourceRefs: ReferenceItem[] = [
  { name: 'Google Keep / Keep clone pattern', use: '빠른 메모, 카드 그리드, 태그, 보관/검색 UX 참고' },
  { name: 'react-admin / TanStack Table', use: '관리자 목록, 필터, 상태 변경, 대량 운영 패턴 참고' },
  { name: 'EnergyPlus / OpenStudio', use: '건물 에너지 시뮬레이션과 입력 검증 구조 참고' },
  { name: 'IfcOpenShell / BIM2SIM', use: 'IFC/BIM 기반 도면·건물정보 추출 방향 참고' },
  { name: 'Docling / PDF extraction stacks', use: 'PDF·표·문서 구조 추출 파이프라인 참고' },
]

export const launchChecks = [
  '승인 파트너 로그인/세션 만료 처리',
  '메모 공유 전 담당자/일정/예산/입찰상태 확인',
  '댓글 작성 시 앱 알림 + 이메일 발송',
  '파일 업로드 확장자/용량/악성파일 제한',
  'ZEB 계산식·공사비·관제점 관리자 전용 보호',
  '관리자 변경 이력과 감사로그 저장',
]

export const dataModels: DataModelItem[] = [
  { name: 'partners', fields: 'id, 회사/담당자, 파트너 구분, 승인상태, 로그인 이메일, 최근활동일' },
  { name: 'memos', fields: 'id, 작성자, 원본본문, 공유요약, 공유여부, 상태, 태그, 고객/건물/입찰 힌트' },
  { name: 'memo_versions', fields: 'memo_id, 수정 전/후, 수정자, 수정시간, 공유 후 변경 여부' },
  { name: 'comments', fields: 'memo_id, 작성자, 공개댓글/내부메모 구분, 이메일발송 여부' },
  { name: 'files', fields: 'memo/zeb_case 연결, 파일종류, 추출상태, 보안검사, 보관만료일' },
  { name: 'zeb_cases', fields: '기본정보, 업로드자료, 신뢰도점수, 간단결과, 관리자 비공개 근거' },
  { name: 'opportunities', fields: 'memo_id, 단계, 담당자, 견적상태, 완료/보류 사유' },
  { name: 'audit_logs', fields: '행위자, 대상, 변경내용, 기준표버전, IP/시간' },
]

export const statusFlows = [
  '내 메모 → THEKIE 공유 확인 → 접수됨',
  '접수됨 → 검토중 → 추가정보 요청 → 검토중',
  '검토중 → ZEB 검토 전환 → 제안 준비 → 완료',
  '검토중 → 영업기회 전환 → 상담/견적 내부관리',
  '어느 단계든 관리자 사유 입력 후 보류 가능',
]

export const securityPolicies = [
  '파트너/관리자 라우트 분리와 승인 계정만 접근',
  '파일 확장자 allowlist와 용량 제한',
  '악성파일 검사 후 다운로드 허용',
  '파트너 화면에는 계산식·공사비·관제점 근거 비노출',
  '내부 메모와 파트너 공개 댓글 분리',
  '모든 상태 변경과 기준표 수정 감사로그 저장',
]
