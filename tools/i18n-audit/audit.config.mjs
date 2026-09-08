// SmileToon 다국어 표기 오류 점검 설정
// ※ locale 경로(prefix)와 점검 페이지 목록은 실제 사이트 구조에 맞게 반드시 확인/수정하세요.

export const BASE_URL = 'https://smiletoon.com';

// 점검 대상 페이지 (locale prefix 뒤에 붙는 경로)
export const PATHS = [
  '/',
  '/ranking',
  '/genre',
  '/new',
  '/recents',
  '/mypage',
  '/coin',
  '/faq',
  '/terms',
  '/privacy',
];

// 기준 언어(번역 누락 비교용)
export const BASE_LOCALE = 'en';

// 문자 체계(script) 정의
export const SCRIPTS = {
  hangul: /[가-힣ᄀ-ᇿ㄰-㆏]/,
  kana: /[぀-ヿ]/,
  han: /[一-鿿㐀-䶿]/,
  cyrillic: /[Ѐ-ӿ]/,
  thai: /[฀-๿]/,
  arabic: /[؀-ۿ]/,
  devanagari: /[ऀ-ॿ]/,
  latin: /[A-Za-zÀ-ɏ]/,
};

// 언어별 허용 문자 체계 + 해당 언어가 아닌 것으로 의심되는 영어 단어 패턴
export const LOCALES = [
  { code: 'ko', prefix: '/ko', label: '한국어', allow: ['hangul', 'latin'] },
  { code: 'ja', prefix: '/ja', label: '일본어', allow: ['kana', 'han', 'latin'] },
  { code: 'zh-CN', prefix: '/zh-CN', label: '중국어(간체)', allow: ['han', 'latin'] },
  { code: 'zh-TW', prefix: '/zh-TW', label: '중국어(번체)', allow: ['han', 'latin'] },
  { code: 'es', prefix: '/es', label: '스페인어', allow: ['latin'] },
  { code: 'pt', prefix: '/pt', label: '포르투갈어', allow: ['latin'] },
  { code: 'fr', prefix: '/fr', label: '프랑스어', allow: ['latin'] },
  { code: 'de', prefix: '/de', label: '독일어', allow: ['latin'] },
  { code: 'id', prefix: '/id', label: '인도네시아어', allow: ['latin'] },
  { code: 'vi', prefix: '/vi', label: '베트남어', allow: ['latin'] },
  { code: 'th', prefix: '/th', label: '태국어', allow: ['thai', 'latin'] },
  { code: 'ru', prefix: '/ru', label: '러시아어', allow: ['cyrillic', 'latin'] },
  { code: 'ar', prefix: '/ar', label: '아랍어', allow: ['arabic', 'latin'] },
];

// 작품 제목/작가명 등 원어 표기가 정상인 영역은 제외 (오탐 방지)
export const DENY_SELECTORS = [
  '[class*="thumb"]',
  '[class*="poster"]',
  '[class*="cover"]',
  '[data-i18n-exempt]',
  'script',
  'style',
  'noscript',
];

// 브랜드/고유명사 등 언어와 무관하게 그대로 노출되는 문자열
export const ALLOWLIST = [
  'SmileToon', 'Smiletoon', 'SMILETOON', 'Google', 'Apple', 'Facebook',
  'X', 'Instagram', 'YouTube', 'Discord', 'PayPal', 'Visa', 'MasterCard',
  'ID', 'OK', 'VIP', 'PG', 'NEW', 'HOT', 'BL', 'GL', '18+',
];

// 라틴 문자 언어에서 "영어가 그대로 남아있는" 것으로 의심되는 UI 단어
export const ENGLISH_HINTS = /\b(the|and|your|you|please|search|settings?|language|login|log in|sign up|sign in|logout|download|continue|cancel|confirm|next|previous|more|all|home|ranking|genre|latest|popular|free|coin|purchase|payment|history|notice|help|about|terms|privacy|policy|account|profile|password|email|submit|comment|episode|chapter|available|coming soon|view all)\b/i;
