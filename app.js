/* 이지스윔 릴스 스튜디오 — 9:16 릴스 자막·컷편집 (아이폰 사파리 최적화) */
(() => {
'use strict';

/* ---------------- 기본 유틸 ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 9);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DESIGN_W = 1080, DESIGN_H = 1920;

window.__studioErrors = [];
window.addEventListener('error', e => window.__studioErrors.push(String(e.message || e)));
window.addEventListener('unhandledrejection', e => window.__studioErrors.push('promise: ' + String(e.reason)));

function fmt(t) {
  t = Math.max(0, t || 0);
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}
let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg; el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 2100);
}

/* ---------------- 상태 ---------------- */
const DEFAULT_STYLE = {
  font: '"Pretendard Variable", Pretendard, sans-serif',
  fontLabel: '프리텐다드',
  size: 68, weight: 800, color: '#FFFFFF',
  stroke: true, strokeColor: '#2B2A3D', strokeWidth: 7,
  glow: false, glowColor: '#8E7CFF',
  box: false, boxColor: '#2B2A3D', boxRadius: 18, boxPadX: 30, boxPadY: 18,
  lineHeight: 1.22, letterSpacing: 0
};

const S = {
  clips: [], subs: [], stickers: [], audios: [],
  style: { ...DEFAULT_STYLE },
  sel: { type: null, id: null },
  playhead: 0,
  pps: 46,
  addSubMode: false,
  customFonts: []
};

const FONTS = [
  { id: 'pretendard', label: '프리텐다드', css: '"Pretendard Variable", Pretendard, sans-serif' },
  /* 눈누 인기 릴스 폰트 */
  { id: 'aggro', label: '어그로체', css: '"SBAggro", sans-serif' },
  { id: 'jalnan', label: '여기어때 잘난체', css: '"Jalnan", sans-serif' },
  { id: 'bagel', label: '베이글팻원', css: '"Bagel Fat One", cursive' },
  { id: 'surround', label: '카페24 써라운드', css: '"Cafe24Ssurround", sans-serif' },
  { id: 'euljiro', label: '배민 을지로체', css: '"BMEuljiro", sans-serif' },
  { id: 'coredream', label: '에스코어드림', css: '"SCoreDream", sans-serif' },
  { id: 'nexonlv2', label: '넥슨 Lv2 고딕', css: '"NEXONLv2", sans-serif' },
  { id: 'moirai', label: '모이라이원', css: '"Moirai One", cursive' },
  { id: 'gasoek', label: '가석원', css: '"Gasoek One", sans-serif' },
  { id: 'binggrae', label: '빙그레체', css: '"Binggrae", sans-serif' },
  { id: 'choco', label: '가나초콜릿체', css: '"Ghanachoco", sans-serif' },
  { id: 'kotra', label: '코트라희망체', css: '"KOTRAHOPE", sans-serif' },
  { id: 'gangwon', label: '강원교육모두', css: '"GangwonEdu", sans-serif' },
  { id: 'mapo', label: '마포꽃섬', css: '"MapoFlowerIsland", cursive' },
  { id: 'gyeonggi', label: '경기천년제목', css: '"GyeonggiTitle", sans-serif' },
  { id: 'brush', label: '나눔 붓글씨', css: '"Nanum Brush Script", cursive' },
  /* 구글 폰트 */
  { id: 'noto', label: '노토 산스', css: '"Noto Sans KR", sans-serif' },
  { id: 'black', label: '블랙 한산스', css: '"Black Han Sans", sans-serif' },
  { id: 'dohyeon', label: '도현체', css: '"Do Hyeon", sans-serif' },
  { id: 'jua', label: '주아체', css: '"Jua", sans-serif' },
  { id: 'gowun', label: '고운 바탕', css: '"Gowun Batang", serif' },
  { id: 'pen', label: '나눔 손글씨 펜', css: '"Nanum Pen Script", cursive' },
  { id: 'myeongjo', label: '나눔 명조', css: '"Nanum Myeongjo", serif' },
  { id: 'gugi', label: '구기체', css: '"Gugi", sans-serif' },
  { id: 'yeonsung', label: '연성체', css: '"Yeon Sung", sans-serif' },
  { id: 'poor', label: '푸어 스토리', css: '"Poor Story", sans-serif' },
  { id: 'songmyung', label: '송명체', css: '"Song Myung", serif' },
  { id: 'gaegu', label: '개구체', css: '"Gaegu", cursive' },
  { id: 'melody', label: '하이멜로디', css: '"Hi Melody", cursive' },
  { id: 'nanumgothic', label: '나눔 고딕', css: '"Nanum Gothic", sans-serif' }
];

const PRESETS = [
  { name: '이중획', style: { stroke: true, strokeColor: '#1E1B2E', strokeWidth: 9, color: '#FFFFFF', box: false, glow: false, weight: 800 } },
  { name: '글로우', style: { stroke: false, glow: true, glowColor: '#7C6BFF', color: '#FFFFFF', box: false, weight: 700 } },
  { name: '직각박스', style: { box: true, boxRadius: 0, boxColor: '#2B2A3D', color: '#FFFFFF', stroke: false, glow: false, weight: 800 } },
  { name: '라일락', style: { color: '#8E7CFF', stroke: true, strokeColor: '#FFFFFF', strokeWidth: 8, box: false, glow: false, weight: 900 } },
  { name: '오션', style: { color: '#2FB6C9', stroke: true, strokeColor: '#0C3B44', strokeWidth: 6, box: false, glow: false, weight: 900 } },
  { name: '크림박스', style: { box: true, boxRadius: 22, boxColor: '#FFF3D6', color: '#6B4A12', stroke: false, glow: false, weight: 800 } },
  { name: '형광', style: { box: true, boxRadius: 4, boxColor: '#FFE066', color: '#2B2A3D', stroke: false, glow: false, weight: 900 } },
  { name: '손글씨', style: { stroke: false, glow: false, box: false, color: '#FFFFFF', weight: 400 } }
];

const PALETTE = ['#FFFFFF', '#2B2A3D', '#8E7CFF', '#2FB6C9', '#FFC9DC', '#FFD166', '#FF6B6B', '#4ADE80'];
const STROKE_PAL = ['#1E1B2E', '#FFFFFF', '#6C5CE7', '#0C3B44', '#C0392B'];
const BOX_PAL = ['#2B2A3D', '#8E7CFF', '#2FB6C9', '#FFFFFF', '#FFE066', '#FFC9DC'];

const BUILTIN_STICKERS = ['⭐️', '❤️', '✨', '💫', '🌊', '🐬', '🏊‍♀️', '💦', '🔥', '😎', '🐶', '🍀', '🎵', '💬', '👏'];

/* 자체 제작 SVG 스티커 20종 — 외부 파일·저작권 걱정 없이 바로 얹고 MP4에 구워져요 */
const SVG_STICKERS = [
  { id: 'goggles', label: '수경', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><path d="M72 192L34 158M440 192l38-34" stroke="#2B2A3D" stroke-width="20" stroke-linecap="round"/><rect x="56" y="176" width="172" height="128" rx="52" fill="#2FB6C9" stroke="#2B2A3D" stroke-width="20"/><rect x="284" y="176" width="172" height="128" rx="52" fill="#2FB6C9" stroke="#2B2A3D" stroke-width="20"/><rect x="220" y="216" width="72" height="34" rx="17" fill="#2B2A3D"/><path d="M96 208l56 54M324 208l56 54" stroke="#fff" stroke-opacity=".6" stroke-width="16" stroke-linecap="round"/></svg>` },
  { id: 'cap', label: '수모', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><path d="M104 330c0-84 68-152 152-152s152 68 152 152z" fill="#FFC9DC" stroke="#2B2A3D" stroke-width="20" stroke-linejoin="round"/><path d="M104 330h304" stroke="#2B2A3D" stroke-width="20" stroke-linecap="round"/><path d="M156 214c16-30 46-50 80-54" stroke="#fff" stroke-opacity=".75" stroke-width="18" stroke-linecap="round"/></svg>` },
  { id: 'palm', label: '야자수', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><path d="M258 464c-14-98 0-180 26-242" stroke="#2B2A3D" stroke-width="26" stroke-linecap="round" fill="none"/><path d="M288 214c26-58 86-80 150-58-46 14-94 48-150 58z" fill="#34C77B" stroke="#2B2A3D" stroke-width="14" stroke-linejoin="round"/><path d="M288 214c68-24 134-4 172 54-58-26-118-38-172-54z" fill="#34C77B" stroke="#2B2A3D" stroke-width="14" stroke-linejoin="round"/><path d="M288 214c-60-42-122-38-174 6 58-10 116 0 174-6z" fill="#34C77B" stroke="#2B2A3D" stroke-width="14" stroke-linejoin="round"/><path d="M288 214c-22-66-4-120 46-154-16 54-26 106-46 154z" fill="#34C77B" stroke="#2B2A3D" stroke-width="14" stroke-linejoin="round"/><circle cx="302" cy="240" r="18" fill="#FFD166" stroke="#2B2A3D" stroke-width="10"/></svg>` },
  { id: 'wave', label: '파도', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><circle cx="256" cy="256" r="198" fill="#2FB6C9"/><path d="M76 226c34-34 68-34 102 0s68 34 102 0 68-34 102 0 40 34 52 22M76 318c34-34 68-34 102 0s68 34 102 0 68-34 102 0 40 34 52 22" fill="none" stroke="#fff" stroke-width="28" stroke-linecap="round"/></svg>` },
  { id: 'sunglass', label: '선글라스', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><path d="M56 210L18 178M456 210l38-32" stroke="#2B2A3D" stroke-width="22" stroke-linecap="round"/><rect x="52" y="186" width="176" height="122" rx="46" fill="#2B2A3D"/><rect x="284" y="186" width="176" height="122" rx="46" fill="#2B2A3D"/><rect x="228" y="222" width="56" height="26" rx="13" fill="#2B2A3D"/><path d="M84 216l58 56M316 216l58 56" stroke="#fff" stroke-opacity=".45" stroke-width="16" stroke-linecap="round"/></svg>` },
  { id: 'plane', label: '비행기', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><path d="M52 252L462 118 316 428 250 296z" fill="#FFF6EA" stroke="#2B2A3D" stroke-width="20" stroke-linejoin="round"/><path d="M250 296l-4 96 58-76z" fill="#8E7CFF" stroke="#2B2A3D" stroke-width="16" stroke-linejoin="round"/><path d="M250 296L462 118" stroke="#2B2A3D" stroke-width="16" stroke-linecap="round"/></svg>` },
  { id: 'passport', label: '여권', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect x="140" y="86" width="232" height="340" rx="30" fill="#8E7CFF" stroke="#2B2A3D" stroke-width="20"/><circle cx="256" cy="214" r="58" fill="none" stroke="#FFF6EA" stroke-width="15"/><path d="M198 214h116M256 156v116" stroke="#FFF6EA" stroke-width="9" opacity=".75"/><circle cx="256" cy="214" r="16" fill="#FFF6EA"/><path d="M198 330h116" stroke="#FFF6EA" stroke-width="18" stroke-linecap="round"/></svg>` },
  { id: 'cocktail', label: '칵테일', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><path d="M126 152h260L256 312z" fill="#FFC9DC" stroke="#2B2A3D" stroke-width="20" stroke-linejoin="round"/><path d="M256 312v130M186 446h140" stroke="#2B2A3D" stroke-width="22" stroke-linecap="round"/><circle cx="334" cy="130" r="30" fill="#FFD166" stroke="#2B2A3D" stroke-width="15"/><path d="M306 152l-44 62" stroke="#2B2A3D" stroke-width="14" stroke-linecap="round"/></svg>` },
  { id: 'star', label: '별', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><path d="M256 58l48 132 138 5-108 87 37 133-115-77-115 77 37-133-108-87 138-5z" fill="#FFD166" stroke="#2B2A3D" stroke-width="20" stroke-linejoin="round"/></svg>` },
  { id: 'sparkle', label: '반짝이', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><path d="M226 70c14 60 34 80 94 94-60 14-80 34-94 94-14-60-34-80-94-94 60-14 80-34 94-94z" fill="#8E7CFF"/><path d="M372 232c9 38 22 51 60 60-38 9-51 22-60 60-9-38-22-51-60-60 38-9 51-22 60-60z" fill="#FFC9DC"/><path d="M172 330c7 30 17 40 47 47-30 7-40 17-47 47-7-30-17-40-47-47 40-7 40-17 47-47z" fill="#2FB6C9"/></svg>` },
  { id: 'arrow', label: '화살표', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><path d="M70 372C112 226 246 148 400 176" fill="none" stroke="#8E7CFF" stroke-width="34" stroke-linecap="round"/><path d="M404 176l-84-62 14 124z" fill="#8E7CFF" stroke="#8E7CFF" stroke-width="10" stroke-linejoin="round"/></svg>` },
  { id: 'bubble', label: '말풍선', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect x="64" y="104" width="384" height="238" rx="54" fill="#FFF6EA" stroke="#2B2A3D" stroke-width="22"/><path d="M176 332l-14 104 106-104z" fill="#FFF6EA" stroke="#2B2A3D" stroke-width="22" stroke-linejoin="round"/><path d="M182 344h84" stroke="#FFF6EA" stroke-width="26"/><path d="M150 186h212M150 244h150" stroke="#C9BBFF" stroke-width="20" stroke-linecap="round"/></svg>` },
  { id: 'marker', label: '형광펜', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><path d="M46 300c96-52 214-70 420-46l-8 106c-206-22-316-6-412 42z" fill="#FFE066"/><path d="M46 300c96-52 214-70 420-46" fill="none" stroke="#F2C63C" stroke-width="10"/></svg>` },
  { id: 'check', label: '체크', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><circle cx="256" cy="256" r="196" fill="#4ADE80"/><path d="M146 266l74 78 146-172" fill="none" stroke="#fff" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/></svg>` },
  { id: 'b100', label: '100%', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect x="40" y="166" width="432" height="180" rx="90" fill="#2B2A3D"/><text x="256" y="294" text-anchor="middle" font-family="'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif" font-size="112" font-weight="900" fill="#FFD166">100%</text></svg>` },
  { id: 'tip', label: '꿀팁', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect x="54" y="182" width="404" height="148" rx="74" fill="#8E7CFF"/><text x="256" y="292" text-anchor="middle" font-family="'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif" font-size="104" font-weight="900" fill="#FFFFFF">꿀팁</text><path d="M430 120c6 24 14 32 38 38-24 6-32 14-38 38-6-24-14-32-38-38 24-6 32-14 38-38z" fill="#FFD166"/></svg>` },
  { id: 'pick', label: '강추', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect x="46" y="184" width="420" height="146" rx="73" fill="#FF6B6B"/><text x="256" y="292" text-anchor="middle" font-family="'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif" font-size="102" font-weight="900" fill="#FFFFFF">강추!</text></svg>` },
  { id: 'maldives', label: '몰디브', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect x="36" y="168" width="440" height="176" rx="88" fill="#2FB6C9"/><text x="256" y="258" text-anchor="middle" font-family="'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif" font-size="92" font-weight="900" fill="#FFFFFF">몰디브</text><path d="M118 300c26-20 52-20 78 0s52 20 78 0 52-20 78 0" fill="none" stroke="#FFFFFF" stroke-opacity=".85" stroke-width="14" stroke-linecap="round"/></svg>` },
  { id: 'swim', label: '수영', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect x="58" y="180" width="396" height="152" rx="76" fill="#FFF6EA" stroke="#2B2A3D" stroke-width="18"/><text x="256" y="288" text-anchor="middle" font-family="'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif" font-size="104" font-weight="900" fill="#2B2A3D">수영</text></svg>` },
  { id: 'easy', label: '이지', svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><circle cx="256" cy="268" r="176" fill="#FFFFFF" stroke="#8E7CFF" stroke-width="30"/><circle cx="196" cy="244" r="20" fill="#4A4560"/><circle cx="316" cy="244" r="20" fill="#4A4560"/><path d="M212 316q44 32 88 0" stroke="#4A4560" stroke-width="18" fill="none" stroke-linecap="round"/><ellipse cx="142" cy="300" rx="30" ry="20" fill="#FFC9DC"/><ellipse cx="370" cy="300" rx="30" ry="20" fill="#FFC9DC"/></svg>` }
];

function svgDataUri(svg) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
const EASY_ICON = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="21" r="14" fill="#fff" stroke="#8E7CFF" stroke-width="3"/><circle cx="15" cy="19" r="1.9" fill="#4A4560"/><circle cx="25" cy="19" r="1.9" fill="#4A4560"/><path d="M16.5 25 Q20 27.5 23.5 25" stroke="#4A4560" stroke-width="1.8" fill="none" stroke-linecap="round"/><ellipse cx="10.8" cy="23.5" rx="2.4" ry="1.6" fill="#FFC9DC"/><ellipse cx="29.2" cy="23.5" rx="2.4" ry="1.6" fill="#FFC9DC"/></svg>`);

/* ---------------- DOM ---------------- */
const stage = $('#stage'), ovLayer = $('#ovLayer'), preview = $('#preview');
const pctx = preview.getContext('2d');
const tlInner = $('#tlInner'), tlScroll = $('#tlScroll');
const trClip = $('#trClip'), trSub = $('#trSub'), trAudio = $('#trAudio');
const playheadEl = $('#playhead'), ruler = $('#ruler');
const playBtn = $('#playBtn');
const measureCtx = document.createElement('canvas').getContext('2d');
let pvW = 200, pvH = 356;

/* ---------------- 오디오 엔진 ---------------- */
let AC = null, master = null, exportDest = null, exportGain = null;
const SFX = {};
const SFX_LIST = [
  { id: 'pop', label: '뿅', dur: 0.2 },
  { id: 'whoosh', label: '쉭', dur: 0.5 },
  { id: 'dingdong', label: '딩동', dur: 0.9 },
  { id: 'tada', label: '짠', dur: 1.1 },
  { id: 'beep', label: '삐', dur: 0.42 },
  { id: 'boom', label: '두둥', dur: 1.0 },
  { id: 'tick', label: '틱', dur: 0.1 },
  { id: 'thud', label: '쿵', dur: 0.42 },
  { id: 'camera', label: '찰칵', dur: 0.18 },
  { id: 'splash', label: '퐁당', dur: 0.75 },
  { id: 'drop', label: '물방울', dur: 0.3 },
  { id: 'sparkle', label: '반짝', dur: 0.55 },
  { id: 'type', label: '타자', dur: 0.5 },
  { id: 'whistle', label: '휘파람', dur: 0.8 },
  { id: 'bell', label: '알림벨', dur: 1.0 },
  { id: 'clap', label: '박수', dur: 0.75 },
  { id: 'levelup', label: '레벨업', dur: 1.0 },
  { id: 'drumroll', label: '드럼롤', dur: 1.4 }
];

function ensureAudio() {
  if (!AC) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    AC = new C();
    master = AC.createGain();
    master.gain.value = 1;
    master.connect(AC.destination);
    buildSfx();
  }
  if (AC.state === 'suspended') AC.resume().catch(() => {});
  return AC;
}

function renderSfx(kind, sr, dur) {
  const n = Math.max(1, Math.floor(sr * dur));
  const buf = AC.createBuffer(1, n, sr);
  const d = buf.getChannelData(0);
  let ph = 0, lp = 0;
  const noise = () => Math.random() * 2 - 1;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    let v = 0;
    if (kind === 'pop') {
      const f = 250 + 780 * Math.exp(-t * 24);
      ph += 2 * Math.PI * f / sr;
      v = Math.sin(ph) * Math.exp(-t * 26) * (1 - Math.exp(-t * 700)) * 0.95;
    } else if (kind === 'whoosh') {
      const env = Math.pow(Math.sin(Math.PI * Math.min(1, t / dur)), 2.2);
      lp += 0.14 * (noise() - lp);
      v = (lp * 1.6 + noise() * 0.12) * env * 0.75;
    } else if (kind === 'dingdong') {
      const env1 = Math.exp(-t * 5.4), env2 = t > 0.33 ? Math.exp(-(t - 0.33) * 5.0) : 0;
      ph += 2 * Math.PI * 1046.5 / sr;
      const p2 = ph * (784 / 1046.5);
      v = Math.sin(ph) * env1 * 0.55 + Math.sin(p2) * env2 * 0.5;
    } else if (kind === 'tada') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, k) => {
        const st = k * 0.1;
        if (t >= st) {
          const u = t - st;
          v += (Math.sin(2 * Math.PI * f * u) * 0.7 + Math.sin(4 * Math.PI * f * u) * 0.3) * Math.exp(-u * 4.2) * 0.28;
        }
      });
    } else if (kind === 'beep') {
      const on = (t < 0.08) || (t > 0.15 && t < 0.24);
      const f = 1040;
      ph += 2 * Math.PI * f / sr;
      v = on ? Math.sign(Math.sin(ph)) * 0.22 * (1 - Math.exp(-(t % 0.5) * 900)) : 0;
    } else if (kind === 'boom') {
      const f = 42 + 70 * Math.exp(-t * 5);
      ph += 2 * Math.PI * f / sr;
      v = Math.sin(ph) * Math.exp(-t * 3.4) * 0.95 + noise() * Math.exp(-t * 14) * 0.18;
    } else if (kind === 'tick') {
      const f = 2300;
      v = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 90) * 0.5 + noise() * Math.exp(-t * 300) * 0.3;
    } else if (kind === 'thud') {
      const f = 50 + 110 * Math.exp(-t * 9);
      ph += 2 * Math.PI * f / sr;
      lp += 0.05 * (noise() - lp);
      v = Math.sin(ph) * Math.exp(-t * 8) * 0.9 + lp * Math.exp(-t * 16) * 1.2;
    } else if (kind === 'camera') {
      // 찰칵 — 짧은 셔터 클릭 두 번 + 금속성 톤
      lp += 0.55 * (noise() - lp);
      const hit = (t < 0.008 || (t > 0.055 && t < 0.063)) ? 1 : 0;
      v = (hit ? (noise() * 0.42 + lp * 0.7) * 0.95 : 0) + Math.sin(2 * Math.PI * 1750 * t) * Math.exp(-t * 110) * 0.22;
    } else if (kind === 'splash') {
      // 퐁당 — 물이 퍼지는 소리
      const env = Math.exp(-t * 5.2) * (1 - Math.exp(-t * 300));
      lp += (0.055 + 0.26 * Math.exp(-t * 5)) * (noise() - lp);
      const f = 62 + 190 * Math.exp(-t * 3.2);
      ph += 2 * Math.PI * f / sr;
      v = lp * 2.15 * env + Math.sin(ph) * Math.exp(-t * 6.5) * 0.34;
    } else if (kind === 'drop') {
      // 물방울 — 위로 솟는 짧은 톤
      const f = 430 + 1500 * (1 - Math.exp(-t * 13));
      ph += 2 * Math.PI * f / sr;
      v = Math.sin(ph) * Math.exp(-t * 17) * (1 - Math.exp(-t * 420)) * 0.8;
    } else if (kind === 'sparkle') {
      // 반짝 — 높은 종소리 아르페지오
      const notes = [2093, 2637, 3136, 4186];
      notes.forEach((f, k) => {
        const st = k * 0.055;
        if (t >= st) {
          const u = t - st;
          v += Math.sin(2 * Math.PI * f * u) * Math.exp(-u * 11) * 0.17;
        }
      });
    } else if (kind === 'type') {
      // 타자 — 빠른 키보드 클릭
      const gap = 0.072, idx = Math.floor(t / gap), u = t - idx * gap;
      if (idx < 6) { lp += 0.72 * (noise() - lp); v = (noise() * 0.4 + lp * 0.55) * Math.exp(-u * 240) * 0.9; }
    } else if (kind === 'whistle') {
      // 휘파람 — 살짝 비브라토
      const f = 900 + 760 * Math.min(1, t / 0.24) + 42 * Math.sin(2 * Math.PI * 7 * t);
      ph += 2 * Math.PI * f / sr;
      const env = Math.min(1, t / 0.05) * clamp(1 - (t - 0.5) / 0.3, 0, 1);
      v = (Math.sin(ph) * 0.34 + Math.sin(2 * ph) * 0.07) * env;
    } else if (kind === 'bell') {
      // 알림벨 — 두 음 + 긴 여운
      v = (Math.sin(2 * Math.PI * 880 * t) * 0.46 + Math.sin(2 * Math.PI * 1320 * t) * 0.22 + Math.sin(2 * Math.PI * 2640 * t) * 0.08);
      v *= Math.exp(-t * 3.4) * (1 - Math.exp(-t * 700));
      if (t > 0.28) {
        const u = t - 0.28;
        v += (Math.sin(2 * Math.PI * 1046.5 * u) * 0.4 + Math.sin(2 * Math.PI * 1568 * u) * 0.16) * Math.exp(-u * 3.8);
      }
    } else if (kind === 'clap') {
      // 박수 — 여러 사람 손뼉
      const hits = [0, 0.11, 0.22, 0.31, 0.4, 0.47];
      hits.forEach((h, k) => {
        if (t >= h) {
          const u = t - h;
          lp += 0.32 * (noise() - lp);
          v += (noise() * 0.3 + lp * 0.85) * Math.exp(-u * 60) * (k === hits.length - 1 ? 1.15 : 0.8);
        }
      });
    } else if (kind === 'levelup') {
      // 레벨업 — 올라가는 5음
      const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
      notes.forEach((f, k) => {
        const st = k * 0.082;
        if (t >= st) {
          const u = t - st;
          v += (Math.sin(2 * Math.PI * f * u) * 0.46 + Math.sin(4 * Math.PI * f * u) * 0.14) * Math.exp(-u * 5.6) * 0.34;
        }
      });
    } else if (kind === 'drumroll') {
      // 드럼롤 — 점점 빨라지는 드럼
      const rate = 20 + 62 * Math.min(1, t / dur);
      const idx = Math.floor(t * rate), u = t - idx / rate;
      const f = 88 + 70 * Math.exp(-u * 26);
      lp += 0.42 * (noise() - lp);
      const accent = (idx % 4 === 0) ? 1.25 : 0.85;
      v = (Math.sin(2 * Math.PI * f * u) * 0.3 + lp * 0.85) * Math.exp(-u * rate * 2.4) * 0.6 * accent;
    }
    d[i] = clamp(v, -1, 1);
  }
  return buf;
}

function buildSfx() {
  const sr = AC.sampleRate;
  SFX_LIST.forEach(({ id, dur }) => { SFX[id] = renderSfx(id, sr, dur); });
}

function playBuffer(buf, vol = 1) {
  const ac = ensureAudio(); if (!ac || !buf) return;
  const src = ac.createBufferSource(); src.buffer = buf;
  const g = ac.createGain(); g.gain.value = vol;
  src.connect(g); g.connect(master);
  src.start();
  src.onended = () => { try { g.disconnect(); } catch (e) {} };
}

function routeClipAudio(clip) {
  if (!AC || !clip || clip.kind !== 'video' || clip._routed) return;
  try {
    const src = AC.createMediaElementSource(clip.el);
    src.connect(master);
    clip._routed = true;
  } catch (e) { /* 이미 연결됐거나 미지원 */ }
}

function unmuteClips() {
  if (!AC || AC.state !== 'running') return;
  S.clips.forEach(c => {
    if (c.kind === 'video') {
      routeClipAudio(c);
      if (c.audioOn !== false) { c.el.muted = false; c.el.volume = 1; }
    }
  });
}

/* ---------------- 클립 ---------------- */
function clipLen(c) {
  if (!c) return 0;
  return Math.max(0.08, (c.out - c.in) / c.speed);
}
function clipStart(i) {
  let s = 0;
  for (let k = 0; k < i; k++) s += clipLen(S.clips[k]);
  return s;
}
function clipTotal() { return S.clips.reduce((a, c) => a + clipLen(c), 0); }
function timelineDur() {
  let d = clipTotal();
  S.subs.forEach(s => { d = Math.max(d, s.end); });
  S.audios.forEach(a => { d = Math.max(d, a.start + (a.buffer ? a.buffer.duration : 0)); });
  return Math.max(d, 1);
}
function clipIndexAt(t) {
  let acc = 0;
  for (let i = 0; i < S.clips.length; i++) {
    const len = clipLen(S.clips[i]);
    if (t < acc + len - 0.0001) return i;
    acc += len;
  }
  return S.clips.length ? S.clips.length - 1 : -1;
}

async function addVideoFile(file) {
  const isImg = (file.type || '').startsWith('image/');
  const url = URL.createObjectURL(file);
  if (isImg) {
    const img = new Image();
    img.decoding = 'sync';
    img.src = url;
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; setTimeout(res, 4000); });
    const clip = { id: uid(), kind: 'image', name: file.name || '사진', url, img, duration: 3, in: 0, out: 3, speed: 1, audioOn: false, thumb: url };
    S.clips.push(clip);
    return clip;
  }
  const v = document.createElement('video');
  v.src = url;
  v.muted = true; v.defaultMuted = true;
  v.playsInline = true;
  v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
  v.setAttribute('disablepictureinpicture', '');
  v.preload = 'auto';
  v.style.cssText = 'position:fixed;left:-4px;top:-4px;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1';
  document.body.appendChild(v);
  await new Promise((res, rej) => {
    let done = false;
    const ok = () => { if (!done) { done = true; res(); } };
    v.addEventListener('loadedmetadata', ok, { once: true });
    v.addEventListener('error', () => { if (!done) { done = true; rej(new Error('video')); } }, { once: true });
    v.load();
    setTimeout(ok, 12000);
  }).catch(() => { toast('이 영상은 브라우저에서 열 수 없어요: ' + file.name); });
  let dur = v.duration;
  if (!isFinite(dur) || !dur) {
    v.currentTime = 1e6;
    await new Promise(res => {
      const h = () => { if (isFinite(v.duration)) { v.removeEventListener('timeupdate', h); res(); } };
      v.addEventListener('timeupdate', h);
      setTimeout(res, 1500);
    });
    dur = isFinite(v.duration) ? v.duration : 0;
    try { v.currentTime = 0; } catch (e) {}
  }
  dur = Math.max(0.4, dur || 5);
  const clip = { id: uid(), kind: 'video', name: file.name || '영상', url, el: v, duration: dur, in: 0, out: dur, speed: 1, audioOn: true };
  v.addEventListener('seeked', () => { if (!P.playing) renderFrame(); });
  v.addEventListener('loadeddata', () => { if (!P.playing) renderFrame(); });
  // 첫 프레임
  try { v.currentTime = Math.min(0.05, dur); } catch (e) {}
  clip.thumb = await grabThumb(v, dur);
  S.clips.push(clip);
  if (AC) routeClipAudio(clip);
  return clip;
}

function grabThumb(src, dur) {
  return new Promise(res => {
    const done = () => {
      try {
        const c = document.createElement('canvas');
        c.width = 120; c.height = 120;
        const x = c.getContext('2d');
        const sw = src.videoWidth || src.naturalWidth, sh = src.videoHeight || src.naturalHeight;
        if (!sw || !sh) return res('');
        const sc = Math.max(120 / sw, 120 / sh);
        const w = sw * sc, h = sh * sc;
        x.drawImage(src, (120 - w) / 2, (120 - h) / 2, w, h);
        res(c.toDataURL('image/jpeg', 0.6));
      } catch (e) { res(''); }
    };
    if (src.tagName === 'VIDEO') {
      if (src.readyState >= 2) done();
      else src.addEventListener('loadeddata', done, { once: true });
      setTimeout(done, 2500);
    } else done();
  });
}

async function handleVideoFiles(files) {
  if (!files || !files.length) return;
  const firstStart = clipTotal();
  toast('사진첩에서 불러오는 중…');
  for (const f of files) {
    try { await addVideoFile(f); } catch (e) { toast('불러오지 못했어요: ' + (f.name || '')); }
  }
  hideEmpty();
  S.sel = { type: 'clip', id: S.clips[S.clips.length - 1].id };
  S.playhead = Math.min(firstStart, Math.max(0, clipTotal() - 0.1));
  renderAll();
  toast('클립을 추가했어요');
}

/* ---------------- 재생 ---------------- */
const P = { playing: false, wall: 0, t: 0, raf: 0, active: -1 };

function pauseAllVideos() {
  S.clips.forEach(c => { if (c.kind === 'video') { try { c.el.pause(); } catch (e) {} } });
}

function syncActiveClip(t, play) {
  const idx = clipIndexAt(t);
  if (idx !== P.active) {
    const old = S.clips[P.active];
    if (old && old.kind === 'video') { try { old.el.pause(); } catch (e) {} }
    P.active = idx;
    const c = S.clips[idx];
    if (c && c.kind === 'video') {
      const want = c.in + Math.max(0, t - clipStart(idx)) * c.speed;
      try { if (Math.abs(c.el.currentTime - want) > 0.05) c.el.currentTime = clamp(want, 0, c.duration); } catch (e) {}
      try { c.el.playbackRate = clamp(c.speed, 0.25, 4); } catch (e) {}
      if (play) { const pr = c.el.play(); if (pr && pr.catch) pr.catch(() => {}); }
    }
  } else {
    const c = S.clips[idx];
    if (c && c.kind === 'video') {
      const want = c.in + Math.max(0, t - clipStart(idx)) * c.speed;
      if (play && c.el.paused) { const pr = c.el.play(); if (pr && pr.catch) pr.catch(() => {}); }
      else if (Math.abs(c.el.currentTime - want) > 0.3) { try { c.el.currentTime = clamp(want, 0, c.duration); } catch (e) {} }
    }
  }
}

function startPlayback() {
  if (!S.clips.length) { toast('영상을 먼저 추가해 주세요'); return; }
  ensureAudio(); unmuteClips();
  const dur = timelineDur();
  if (S.playhead >= dur - 0.06) S.playhead = 0;
  P.playing = true; P.wall = performance.now(); P.t = S.playhead; P.active = -1;
  playBtn.textContent = '❚❚'; playBtn.classList.add('playing');
  syncActiveClip(S.playhead, true);
  startPreviewAudio(S.playhead);
  P.raf = requestAnimationFrame(loopPlay);
}
function loopPlay() {
  if (!P.playing) return;
  const now = performance.now();
  P.t += (now - P.wall) / 1000; P.wall = now;
  const dur = timelineDur();
  if (P.t >= dur) {
    S.playhead = dur;
    stopPlayback(true);
    renderFrame(); updatePlayhead(); updateTimes();
    return;
  }
  S.playhead = P.t;
  syncActiveClip(S.playhead, true);
  renderFrame();
  P.raf = requestAnimationFrame(loopPlay);
}
function stopPlayback(keep) {
  P.playing = false;
  cancelAnimationFrame(P.raf);
  pauseAllVideos();
  playBtn.textContent = '▶'; playBtn.classList.remove('playing');
  stopPreviewAudio();
  if (!keep) { updatePlayhead(); updateTimes(); }
}
function togglePlay() { P.playing ? stopPlayback() : startPlayback(); }

/* 미리듣기 오디오 */
let previewSources = [];
function startPreviewAudio(from) {
  stopPreviewAudio();
  const ac = ensureAudio(); if (!ac) return;
  S.audios.forEach(a => {
    if (!a.buffer) return;
    const end = a.start + a.buffer.duration;
    if (end <= from) return;
    const src = ac.createBufferSource(); src.buffer = a.buffer;
    const g = ac.createGain(); g.gain.value = a.vol;
    src.connect(g); g.connect(master);
    const offset = Math.max(0, from - a.start);
    try { src.start(ac.currentTime + 0.01, offset); } catch (e) {}
    previewSources.push({ src, g });
  });
}
function stopPreviewAudio() {
  previewSources.forEach(({ src, g }) => { try { src.stop(); } catch (e) {} try { g.disconnect(); } catch (e) {} });
  previewSources = [];
}

/* ---------------- 그리기 ---------------- */
function sizePreview() {
  const r = stage.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  pvW = Math.max(120, Math.round(r.width * dpr));
  pvH = Math.max(200, Math.round(r.height * dpr));
  preview.width = pvW; preview.height = pvH;
  syncOverlayDom();
  renderFrame();
}

function drawCover(ctx, src, W, H) {
  const sw = src.videoWidth || src.naturalWidth || 0;
  const sh = src.videoHeight || src.naturalHeight || 0;
  if (!sw || !sh) return;
  const sc = Math.max(W / sw, H / sh);
  const w = sw * sc, h = sh * sc;
  try { ctx.drawImage(src, (W - w) / 2, (H - h) / 2, w, h); } catch (e) {}
}

function drawVideo(ctx, W, H, t) {
  ctx.fillStyle = '#0E0C14';
  ctx.fillRect(0, 0, W, H);
  const idx = clipIndexAt(t);
  const c = S.clips[idx];
  if (c) {
    if (c.kind === 'image') drawCover(ctx, c.img, W, H);
    else if (c.el && c.el.readyState >= 2) drawCover(ctx, c.el, W, H);
    else if (c.thumb) {
      const im = new Image(); im.src = c.thumb;
      if (im.complete) drawCover(ctx, im, W, H);
    }
  } else {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#FFF6EA'); g.addColorStop(0.55, '#F1ECFF'); g.addColorStop(1, '#E6FAFD');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
}

function renderFrame() {
  drawVideo(pctx, pvW, pvH, S.playhead);
  updateOverlay(S.playhead);
  updateStageTag();
}

/* 텍스트 줄바꿈 (DOM·캔버스 동일 기준) — 프레임마다 재계산하지 않도록 캐시 */
const wrapCache = new Map();
function wrapLines(text, st, key) {
  const ck = key ? key + '|' + text + '|' + st.weight + '|' + st.size + '|' + st.font + '|' + st.letterSpacing : null;
  if (ck && wrapCache.has(ck)) return wrapCache.get(ck);
  measureCtx.font = `${st.weight} ${st.size}px ${st.font}`;
  const maxW = DESIGN_W * 0.86;
  const out = [];
  String(text || '').split('\n').forEach(par => {
    if (!par) { out.push(''); return; }
    let cur = '';
    for (const ch of par) {
      const test = cur + ch;
      if (measureCtx.measureText(test).width > maxW && cur) {
        const sp = cur.lastIndexOf(' ');
        if (sp > 0 && cur.length - sp < 14) { out.push(cur.slice(0, sp)); cur = cur.slice(sp + 1) + ch; }
        else { out.push(cur); cur = ch; }
      } else cur = test;
    }
    out.push(cur);
  });
  if (ck) { if (wrapCache.size > 400) wrapCache.clear(); wrapCache.set(ck, out); }
  return out;
}

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSubtitle(ctx, W, H, sub) {
  if (!sub.text) return;
  const st = sub.style, k = W / DESIGN_W;
  const size = st.size * k;
  const lines = wrapLines(sub.text, st, sub.id);
  const lineH = size * st.lineHeight;
  const cx = sub.x * W, cy = sub.y * H;
  ctx.save();
  ctx.font = `${st.weight} ${size}px ${st.font}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  try { ctx.letterSpacing = (st.letterSpacing * k) + 'px'; } catch (e) {}
  if (st.box) {
    let maxW = 0;
    lines.forEach(l => { maxW = Math.max(maxW, ctx.measureText(l).width); });
    const pw = st.boxPadX * k, ph = st.boxPadY * k;
    roundRect(ctx, cx - maxW / 2 - pw, cy - (lines.length * lineH) / 2 - ph, maxW + pw * 2, lines.length * lineH + ph * 2, st.boxRadius * k);
    ctx.fillStyle = st.boxColor; ctx.fill();
  }
  let y0 = cy - ((lines.length - 1) * lineH) / 2;
  ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  if (st.glow) { ctx.shadowColor = st.glowColor; ctx.shadowBlur = 26 * k; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; }
  lines.forEach((l, i) => {
    const y = y0 + i * lineH;
    if (st.stroke) { ctx.lineWidth = st.strokeWidth * k; ctx.strokeStyle = st.strokeColor; ctx.strokeText(l, cx, y); }
    ctx.fillStyle = st.color; ctx.fillText(l, cx, y);
  });
  ctx.restore();
}

function drawSticker(ctx, W, H, st) {
  const k = W / DESIGN_W;
  const size = st.size * k;
  ctx.save();
  ctx.translate(st.x * W, st.y * H);
  ctx.rotate((st.rot || 0) * Math.PI / 180);
  if (st.kind === 'image' && st.img) {
    try { ctx.drawImage(st.img, -size / 2, -size / 2, size, size); } catch (e) {}
  } else if (st.kind === 'easy' || st.kind === 'svg') {
    if (st.img) { try { ctx.drawImage(st.img, -size / 2, -size / 2, size, size); } catch (e) {} }
  } else {
    ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(st.glyph || '⭐️', 0, size * 0.04);
  }
  ctx.restore();
}

function drawComposite(ctx, W, H, t) {
  drawVideo(ctx, W, H, t);
  S.subs.forEach(s => { if (t >= s.start && t < s.end) drawSubtitle(ctx, W, H, s); });
  S.stickers.forEach(s => { if (t >= s.start && t < s.end) drawSticker(ctx, W, H, s); });
}

/* ---------------- 오버레이(DOM) ---------------- */
const ovEls = new Map();

function stageScale() {
  const r = stage.getBoundingClientRect();
  return (r.width || 200) / DESIGN_W;
}

function makeOvItem(id, kind) {
  const el = document.createElement('div');
  el.className = 'ov-item ' + kind;
  el.dataset.id = id;
  const inner = document.createElement('div');
  el.appendChild(inner);
  const handle = document.createElement('div');
  handle.className = 'scale'; handle.textContent = '⤡';
  el.appendChild(handle);
  ovLayer.appendChild(el);
  ovEls.set(id, el);
  attachOvDrag(el, id);
  return el;
}

function paintSubEl(s) {
  const el = ovEls.get(s.id); if (!el) return;
  const k = stageScale(), st = s.style;
  el.style.left = (s.x * 100) + '%';
  el.style.top = (s.y * 100) + '%';
  el.style.transform = `translate(-50%,-50%) rotate(${s.rot || 0}deg)`;
  el.dataset.type = 'sub';
  const stack = el.firstChild;
  stack.style.padding = st.box ? `${st.boxPadY * k}px ${st.boxPadX * k}px` : '0px';
  stack.style.background = st.box ? st.boxColor : 'transparent';
  stack.style.borderRadius = (st.box ? st.boxRadius * k : 0) + 'px';
  stack.style.display = 'grid';
  stack.style.placeItems = 'center';
  let strokeEl = stack.querySelector('.t.stroke');
  let fillEl = stack.querySelector('.t.fill');
  if (!strokeEl) { strokeEl = document.createElement('div'); strokeEl.className = 't stroke'; }
  if (!fillEl) { fillEl = document.createElement('div'); fillEl.className = 't fill'; }
  if (!strokeEl.parentNode) stack.appendChild(strokeEl);
  if (!fillEl.parentNode) stack.appendChild(fillEl);
  const lines = wrapLines(s.text || '', st, s.id).join('\n');
  [strokeEl, fillEl].forEach(t => {
    t.textContent = lines;
    t.style.fontFamily = st.font;
    t.style.fontSize = (st.size * k) + 'px';
    t.style.fontWeight = st.weight;
    t.style.lineHeight = st.lineHeight;
    t.style.letterSpacing = (st.letterSpacing * k) + 'px';
  });
  strokeEl.style.display = st.stroke ? '' : 'none';
  strokeEl.style.webkitTextStroke = `${st.strokeWidth * k}px ${st.strokeColor}`;
  strokeEl.style.color = 'transparent';
  fillEl.style.color = st.color;
  fillEl.style.textShadow = st.glow ? `0 0 ${18 * k}px ${st.glowColor}, 0 0 ${34 * k}px ${st.glowColor}` : 'none';
  strokeEl.style.textShadow = st.glow ? `0 0 ${18 * k}px ${st.glowColor}` : 'none';
}

function paintStickerEl(s) {
  const el = ovEls.get(s.id); if (!el) return;
  const k = stageScale();
  el.style.left = (s.x * 100) + '%';
  el.style.top = (s.y * 100) + '%';
  el.style.transform = `translate(-50%,-50%) rotate(${s.rot || 0}deg)`;
  el.dataset.type = 'sticker';
  const inner = el.firstChild;
  inner.innerHTML = '';
  inner.className = 'glyph';
  if (s.kind === 'image' || s.kind === 'easy' || s.kind === 'svg') {
    const img = document.createElement('img');
    img.src = s.url || EASY_ICON;
    img.style.width = (s.size * k) + 'px';
    img.style.height = (s.size * k) + 'px';
    img.style.objectFit = 'contain';
    inner.appendChild(img);
  } else {
    inner.style.fontSize = (s.size * k) + 'px';
    inner.textContent = s.glyph || '⭐️';
  }
}

function syncOverlayDom() {
  const ids = new Set();
  S.subs.forEach(s => {
    ids.add(s.id);
    if (!ovEls.has(s.id)) makeOvItem(s.id, 'sub');
    paintSubEl(s);
  });
  S.stickers.forEach(s => {
    ids.add(s.id);
    if (!ovEls.has(s.id)) makeOvItem(s.id, 'sticker');
    paintStickerEl(s);
  });
  for (const [id, el] of [...ovEls]) {
    if (!ids.has(id)) { el.remove(); ovEls.delete(id); }
  }
  markSelection();
}

function updateOverlay(t) {
  S.subs.forEach(s => {
    const el = ovEls.get(s.id); if (!el) return;
    el.style.display = (t >= s.start && t < s.end) ? '' : 'none';
  });
  S.stickers.forEach(s => {
    const el = ovEls.get(s.id); if (!el) return;
    el.style.display = (t >= s.start && t < s.end) ? '' : 'none';
  });
}

function markSelection() {
  ovEls.forEach((el, id) => {
    el.classList.toggle('sel', S.sel.id === id);
  });
}

/* 드래그 / 크기조절 */
function realSub(id) { return S.subs.find(x => x.id === id); }
function realSticker(id) { return S.stickers.find(x => x.id === id); }

function attachOvDrag(el, id) {
  el.addEventListener('pointerdown', e => {
    e.stopPropagation();
    const sub = realSub(id), stk = realSticker(id);
    const item = sub || stk;
    if (!item) return;
    const type = sub ? 'sub' : 'sticker';
    selectLite(type, id);
    const isHandle = e.target.classList.contains('scale');
    const r = stage.getBoundingClientRect();
    const startX = e.clientX, startY = e.clientY;
    const ox = item.x, oy = item.y;
    const osize = type === 'sub' ? item.style.size : item.size;
    const k = (r.width || 200) / DESIGN_W;
    let moved = false;
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    const move = ev => {
      if (Math.abs(ev.clientX - startX) + Math.abs(ev.clientY - startY) > 3) moved = true;
      if (isHandle) {
        const d = (ev.clientX - startX) + (ev.clientY - startY);
        if (type === 'sub') { item.style.size = clamp(Math.round(osize + d / k * 0.7), 20, 200); paintSubEl(item); }
        else { item.size = clamp(Math.round(osize + d / k * 1.1), 30, 980); paintStickerEl(item); }
      } else {
        item.x = clamp(ox + (ev.clientX - startX) / (r.width || 200), 0.02, 0.98);
        item.y = clamp(oy + (ev.clientY - startY) / (r.height || 356), 0.02, 0.98);
        if (type === 'sub') paintSubEl(item); else paintStickerEl(item);
      }
    };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      if (moved) {
        if (type === 'sub') { renderClipPane(); renderStyleUI(); }
        else renderStickerProps();
        autosave();
      }
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  });
}

/* ---------------- 자막 ---------------- */
function newSubtitle(start, end, text) {
  const sub = {
    id: uid(), text: text || '자막을 입력하세요',
    start: Math.max(0, start), end: Math.max(start + 0.4, end),
    x: 0.5, y: 0.8, rot: 0, style: { ...currentStyle() }
  };
  S.subs.push(sub);
  S.subs.sort((a, b) => a.start - b.start);
  return sub;
}

function currentStyle() {
  const sel = selectedSub();
  return sel ? sel.style : S.style;
}
function selectedSub() {
  return S.sel.type === 'sub' ? S.subs.find(s => s.id === S.sel.id) : null;
}
function selectedClip() {
  return S.sel.type === 'clip' ? S.clips.find(c => c.id === S.sel.id) : null;
}
function selectedSticker() {
  return S.sel.type === 'sticker' ? S.stickers.find(s => s.id === S.sel.id) : null;
}
function selectedAudio() {
  return S.sel.type === 'audio' ? S.audios.find(a => a.id === S.sel.id) : null;
}

function selectItem(type, id) {
  S.sel = { type, id };
  syncOverlayDom();
  markSelection();
  renderTimeline();
  renderPanel();
}

/* 드래그 중에는 타임라인을 다시 그리지 않는 선택 (포인터 캡처 유지) */
function selectLite(type, id) {
  S.sel = { type, id };
  markSelection();
  markTimelineSelection();
  renderPanel();
}
function markTimelineSelection() {
  trClip.querySelectorAll('.clip-seg').forEach(s => s.classList.toggle('sel', S.sel.type === 'clip' && s.dataset.id === S.sel.id));
  trSub.querySelectorAll('.sub-block').forEach(b => b.classList.toggle('sel', S.sel.type === 'sub' && b.dataset.id === S.sel.id));
  trAudio.querySelectorAll('.aud-block').forEach(b => b.classList.toggle('sel', S.sel.type === 'audio' && b.dataset.id === S.sel.id));
}

/* ---------------- 스티커 ---------------- */
function addStickerEmoji(glyph) {
  const dur = timelineDur();
  const st = {
    id: uid(), kind: 'emoji', glyph,
    x: 0.5, y: 0.42, size: 210, rot: 0,
    start: clamp(S.playhead, 0, dur), end: Math.min(dur, clamp(S.playhead, 0, dur) + 2.5)
  };
  if (st.end - st.start < 0.6) { st.start = 0; st.end = Math.min(dur, 2.5); }
  S.stickers.push(st);
  selectItem('sticker', st.id);
  toast('스티커를 넣었어요');
}

function addStickerImage(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const dur = timelineDur();
    const st = { id: uid(), kind: 'image', url, img, x: 0.5, y: 0.42, size: 240, rot: 0, name: file.name, start: 0, end: Math.min(dur, 2.5) };
    S.stickers.push(st);
    syncOverlayDom();
    selectItem('sticker', st.id);
    toast('스티커를 넣었어요');
  };
  img.src = url;
}

/* 자체 제작 SVG 스티커 — 데이터 URI라 서버·저작권 걱정 없이 캔버스에 바로 그려져요 */
function addSvgSticker(def) {
  if (!def) return;
  const url = svgDataUri(def.svg);
  const img = new Image();
  const dur = timelineDur();
  let start = clamp(S.playhead, 0, dur);
  let end = Math.min(dur, start + 3);
  if (end - start < 0.6) { start = 0; end = Math.min(dur, 3); }
  const st = { id: uid(), kind: 'svg', svgId: def.id, name: def.label, url, img, x: 0.5, y: 0.42, size: 240, rot: 0, start, end };
  img.onload = () => {
    const el = ovEls.get(st.id);
    if (el) paintStickerEl(st);
    renderFrame();
  };
  img.src = url;
  S.stickers.push(st);
  selectItem('sticker', st.id);
  toast(def.label + ' 스티커를 넣었어요');
}

/* ---------------- 소리 ---------------- */
function addSfx(id) {
  const buf = SFX[id]; if (!buf) { ensureAudio(); }
  const ac = ensureAudio();
  const b = SFX[id];
  if (!b) return;
  const item = { id: uid(), kind: 'sfx', sfx: id, name: (SFX_LIST.find(s => s.id === id) || {}).label || id, buffer: b, start: clamp(S.playhead, 0, timelineDur()), vol: 0.85 };
  S.audios.push(item);
  playBuffer(b, item.vol);
  selectItem('audio', item.id);
  toast(item.name + ' 효과음을 넣었어요');
}

async function addAudioFile(file) {
  const ac = ensureAudio();
  if (!ac) { toast('이 브라우저는 소리를 지원하지 않아요'); return; }
  try {
    const ab = await file.arrayBuffer();
    const buf = await ac.decodeAudioData(ab);
    const item = { id: uid(), kind: 'file', name: file.name || 'BGM', buffer: buf, start: clamp(S.playhead, 0, timelineDur()), vol: 0.7 };
    S.audios.push(item);
    selectItem('audio', item.id);
    toast('소리를 넣었어요 · ' + buf.duration.toFixed(1) + '초');
  } catch (e) { toast('이 소리 파일은 열 수 없어요'); }
}

/* ---------------- 타임라인 ---------------- */
function updateTimes() {
  $('#tCur').textContent = fmt(S.playhead);
  $('#tTot').textContent = fmt(timelineDur());
}

function updatePlayhead() {
  const x = 6 + S.playhead * S.pps;
  playheadEl.style.left = x + 'px';
}

function renderTimeline() {
  const dur = Math.max(2, timelineDur());
  const avail = Math.max(240, tlScroll.clientWidth - 16);
  S.pps = clamp(avail / dur, 26, 120);
  const width = Math.max(avail, dur * S.pps + 12);
  tlInner.style.width = width + 'px';

  // 눈금
  ruler.innerHTML = '';
  const step = S.pps >= 60 ? 1 : S.pps >= 34 ? 2 : 5;
  ruler.style.setProperty('--tickw', (S.pps * (S.pps < 34 ? 5 : 1)) + 'px');
  for (let t = 0; t <= dur + 0.001; t += step) {
    const sp = document.createElement('span');
    sp.style.left = (6 + t * S.pps) + 'px';
    sp.textContent = t === 0 ? '0' : (t % 60 === 0 ? Math.round(t / 60) + 'm' : Math.round(t) + '');
    ruler.appendChild(sp);
  }

  // 클립 트랙
  trClip.innerHTML = '';
  let acc = 0;
  S.clips.forEach((c, i) => {
    const len = clipLen(c);
    const seg = document.createElement('div');
    seg.className = 'clip-seg' + (S.sel.type === 'clip' && S.sel.id === c.id ? ' sel' : '');
    seg.dataset.id = c.id;
    seg.style.left = (acc * S.pps) + 'px';
    seg.style.width = Math.max(8, len * S.pps - 1.5) + 'px';
    if (c.thumb) { const im = document.createElement('img'); im.src = c.thumb; seg.appendChild(im); }
    const lbl = document.createElement('div'); lbl.className = 'lbl';
    lbl.textContent = (c.kind === 'image' ? '📷 ' : '') + (c.name || '클립');
    seg.appendChild(lbl);
    if (c.speed !== 1) { const b = document.createElement('div'); b.className = 'spd'; b.textContent = c.speed + 'x'; seg.appendChild(b); }
    seg.addEventListener('pointerdown', e => { e.stopPropagation(); stopPlayback(); selectItem('clip', c.id); });
    trClip.appendChild(seg);
    acc += len;
  });

  // 자막 트랙
  trSub.innerHTML = '';
  S.subs.forEach(s => {
    const b = document.createElement('div');
    b.className = 'sub-block' + (S.sel.type === 'sub' && S.sel.id === s.id ? ' sel' : '');
    b.dataset.id = s.id;
    b.style.left = (s.start * S.pps) + 'px';
    b.style.width = Math.max(10, (s.end - s.start) * S.pps) + 'px';
    const hl = document.createElement('i'); hl.className = 'l'; b.appendChild(hl);
    const hr = document.createElement('i'); hr.className = 'r'; b.appendChild(hr);
    const tx = document.createElement('span');
    tx.textContent = s.text ? s.text.replace(/\n/g, ' ') : '자막';
    tx.style.pointerEvents = 'none';
    b.appendChild(tx);
    attachSubDrag(b, s, tx);
    trSub.appendChild(b);
  });

  // 오디오 트랙
  trAudio.innerHTML = '';
  S.audios.forEach(a => {
    const b = document.createElement('div');
    b.className = 'aud-block' + (S.sel.type === 'audio' && S.sel.id === a.id ? ' sel' : '');
    b.dataset.id = a.id;
    b.style.left = (a.start * S.pps) + 'px';
    b.style.width = Math.max(14, (a.buffer ? a.buffer.duration : 1) * S.pps) + 'px';
    b.textContent = (a.kind === 'sfx' ? '♪ ' : '🎵 ') + a.name;
    b.addEventListener('pointerdown', e => {
      e.stopPropagation(); stopPlayback();
      selectLite('audio', a.id);
      startAudDrag(e, b, a);
    });
    trAudio.appendChild(b);
  });

  tlInner.style.height = 'auto';
  updatePlayhead();
  updateTimes();
}

function startAudDrag(e, el, a) {
  const r0 = el.getBoundingClientRect();
  const startX = e.clientX;
  const orig = a.start;
  let moved = false;
  el.setPointerCapture(e.pointerId);
  const move = ev => {
    const d = (ev.clientX - startX) / S.pps;
    if (Math.abs(ev.clientX - startX) > 3) moved = true;
    a.start = Math.max(0, orig + d);
    el.style.left = (a.start * S.pps) + 'px';
    if (moved) updateTimes();
  };
  const up = () => {
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', up);
    if (moved) { renderTimeline(); renderPanel(); }
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
}

function attachSubDrag(el, sub, labelEl) {
  el.addEventListener('pointerdown', e => {
    e.stopPropagation();
    stopPlayback();
    selectLite('sub', sub.id);
    const isL = e.target.classList.contains('l');
    const isR = e.target.classList.contains('r');
    const startX = e.clientX, os = sub.start, oe = sub.end;
    let moved = false;
    el.setPointerCapture(e.pointerId);
    const move = ev => {
      const d = (ev.clientX - startX) / S.pps;
      if (Math.abs(ev.clientX - startX) > 2) moved = true;
      if (isL) sub.start = clamp(os + d, 0, oe - 0.3);
      else if (isR) sub.end = Math.max(os + 0.3, oe + d);
      else { const len = oe - os; sub.start = Math.max(0, os + d); sub.end = sub.start + len; }
      el.style.left = (sub.start * S.pps) + 'px';
      el.style.width = Math.max(10, (sub.end - sub.start) * S.pps) + 'px';
    };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      if (moved) { renderTimeline(); renderPanel(); renderFrame(); }
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  });
}

/* 타임라인 빈 곳: 자막 드래그 생성 + 스크럽 */
function tlTimeAt(clientX) {
  const r = tlInner.getBoundingClientRect();
  return Math.max(0, (clientX - r.left - 6) / S.pps);
}

ruler.addEventListener('pointerdown', e => {
  stopPlayback();
  seekTo(tlTimeAt(e.clientX));
  ruler.setPointerCapture(e.pointerId);
  const move = ev => seekTo(tlTimeAt(ev.clientX));
  const up = () => {
    ruler.removeEventListener('pointermove', move);
    ruler.removeEventListener('pointerup', up);
    ruler.removeEventListener('pointercancel', up);
  };
  ruler.addEventListener('pointermove', move);
  ruler.addEventListener('pointerup', up);
  ruler.addEventListener('pointercancel', up);
});

trSub.addEventListener('pointerdown', e => {
  if (e.target !== trSub) return;
  const t0 = tlTimeAt(e.clientX);
  if (!S.addSubMode) { stopPlayback(); seekTo(t0); return; }
  stopPlayback();
  const ghost = document.createElement('div');
  ghost.className = 'ghost-block';
  ghost.style.left = (t0 * S.pps) + 'px';
  ghost.style.width = '6px';
  trSub.appendChild(ghost);
  const move = ev => {
    const t1 = tlTimeAt(ev.clientX);
    const a = Math.min(t0, t1), b = Math.max(t0, t1);
    ghost.style.left = (a * S.pps) + 'px';
    ghost.style.width = Math.max(6, (b - a) * S.pps) + 'px';
  };
  const up = ev => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    const t1 = tlTimeAt(ev.clientX);
    let a = Math.min(t0, t1), b = Math.max(t0, t1);
    if (b - a < 0.3) { a = t0; b = t0 + 2; }
    ghost.remove();
    const sub = newSubtitle(a, b, '');
    selectItem('sub', sub.id);
    renderAll();
    setTimeout(() => { const ta = $('#spText'); if (ta) { ta.focus(); ta.select(); } }, 60);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
});

function seekTo(t) {
  S.playhead = clamp(t, 0, Math.max(0, timelineDur()));
  syncActiveClip(S.playhead, false);
  renderFrame(); updatePlayhead(); updateTimes();
}

/* ---------------- MP4 저장 ---------------- */
const EX = { busy: false, cancel: false, nodes: [] };

function isSafariUA(ua) {
  ua = ua || navigator.userAgent || '';
  return /Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|SamsungBrowser/.test(ua);
}
/* 아이폰·아이패드(아이패드OS는 Macintosh로 보임) 판별 */
function isIOS(ua) {
  ua = ua || navigator.userAgent || '';
  if (/iPhone|iPad|iPod/.test(ua)) return true;
  return /Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1;
}
/* 아이폰·사파리는 인앱 브라우저(WKWebView)·iOS 크롬(CriOS)까지 무조건 MP4 후보를 먼저 */
function mimeCandidates(ua) {
  if (!window.MediaRecorder) return [];
  const mp4 = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4'
  ];
  const webm = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm'
  ];
  // iOS(사파리·WKWebView·크롬) = MP4(H.264/AAC)가 먼저, 그 외 크롬류 = WebM 먼저 (MP4에 VP9로 담기는 것 방지)
  const preferMp4 = isIOS(ua) || isSafariUA(ua);
  const list = preferMp4 ? [...mp4, ...webm] : [...webm, ...mp4];
  const out = [];
  for (const m of list) {
    try { if (MediaRecorder.isTypeSupported(m)) out.push(m); } catch (e) {}
  }
  if (!out.length) out.push(''); // 브라우저 기본 형식으로 마지막 시도
  return out;
}
function pickMime() { return mimeCandidates()[0] || ''; }

/** 한 번 녹화. 반환: {blob, err} */
async function recordAttempt(mime, dur) {
  const W = 1080, H = 1920;
  const cvs = document.createElement('canvas'); cvs.width = W; cvs.height = H;
  const ctx = cvs.getContext('2d', { alpha: false });
  drawComposite(ctx, W, H, 0);

  const stream = cvs.captureStream(30);
  const ac = ensureAudio(); await ac.resume();
  const dest = ac.createMediaStreamDestination();
  const gain = ac.createGain(); gain.gain.value = 1;
  master.connect(gain); gain.connect(dest);
  dest.stream.getAudioTracks().forEach(tr => stream.addTrack(tr));

  let rec;
  try {
    const opts = { videoBitsPerSecond: 9000000, audioBitsPerSecond: 128000 };
    if (mime) opts.mimeType = mime;
    rec = new MediaRecorder(stream, opts);
  } catch (e) { try { master.disconnect(gain); } catch (_) {} return { blob: null, err: 'ctor:' + e.name }; }
  const actual = (rec.mimeType || mime || 'video/mp4');

  const chunks = []; let recErr = null;
  rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  rec.onerror = e => { recErr = String((e && e.error && e.error.name) || 'error'); };
  const stopped = new Promise(res => { rec.onstop = res; });

  S.playhead = 0; P.active = -1;
  unmuteClips();
  S.clips.forEach(c => { if (c.kind === 'video') { try { c.el.playbackRate = c.speed; c.el.currentTime = c.in; } catch (e) {} } });
  await sleep(130);
  syncActiveClip(0, true);

  const waitFrom = performance.now();
  while (performance.now() - waitFrom < 1600) {
    const c0 = S.clips[0];
    if (!c0 || c0.kind !== 'video' || c0.el.currentTime > c0.in + 0.04) break;
    await sleep(30);
  }
  const first = S.clips[0];
  const startOffset = (first && first.kind === 'video') ? Math.max(0, (first.el.currentTime - first.in) / first.speed) : 0;

  rec.start(150);
  await sleep(60);
  const t0 = performance.now();
  const audioAt = ac.currentTime + 0.02;
  const nodes = [];
  S.audios.forEach(a => {
    if (!a.buffer) return;
    if (a.start + a.buffer.duration <= startOffset) return;
    let delay = a.start - startOffset;
    let bufOff = 0;
    if (delay < 0) { bufOff = -delay; delay = 0; }
    const src = ac.createBufferSource(); src.buffer = a.buffer;
    const g = ac.createGain(); g.gain.value = a.vol;
    src.connect(g); g.connect(gain);
    try { src.start(audioAt + delay, bufOff); nodes.push({ src, g }); } catch (e) {}
  });

  await new Promise(resolve => {
    function frame() {
      const t = startOffset + (performance.now() - t0) / 1000;
      if (EX.cancel || t >= dur || recErr) { resolve(); return; }
      drawComposite(ctx, W, H, Math.min(t, dur));
      syncActiveClip(t, true);
      $('#expBar').style.width = Math.round((t / dur) * 100) + '%';
      $('#expNote').textContent = Math.round((t / dur) * 100) + '% · 남은 시간 ' + Math.ceil(dur - t) + '초';
      requestAnimationFrame(frame);
    }
    frame();
  });

  pauseAllVideos();
  try { rec.stop(); } catch (e) {}
  await stopped;
  nodes.forEach(({ src, g }) => { try { src.stop(); } catch (e) {} try { g.disconnect(); } catch (e) {} });
  try { master.disconnect(gain); } catch (e) {}
  try { gain.disconnect(); } catch (e) {}
  try { stream.getTracks().forEach(t => t.stop()); } catch (e) {}
  return { blob: new Blob(chunks, { type: actual.split(';')[0] }), err: recErr, actual };
}

async function exportVideo() {
  if (EX.busy) return;
  if (!S.clips.length) { toast('영상 클립을 먼저 추가해 주세요'); return; }
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
    toast('이 브라우저는 영상 저장을 지원하지 않아요. 사파리 최신 버전에서 열어 주세요'); return;
  }
  const cands = mimeCandidates();
  if (!cands.length) { toast('영상 저장 형식을 찾지 못했어요'); return; }

  EX.busy = true; EX.cancel = false;
  stopPlayback();
  const dur = timelineDur();
  openSheet('exportSheet');
  $('#expTitle').textContent = '영상을 만드는 중…';
  $('#expNote').textContent = '화면을 켜 둔 채로 기다려 주세요. (약 ' + Math.ceil(dur) + '초)';
  $('#expBar').style.width = '0%';
  $('#expDone').classList.add('hidden');
  $('#expCancel').classList.remove('hidden');

  try {
    const usedFonts = new Set([S.style.font, ...S.subs.map(s => s.style.font)]);
    await Promise.all([...usedFonts].map(css => document.fonts.load(`800 40px ${css}`).catch(() => {})));
  } catch (e) {}

  let blob = null, used = '', lastErr = '', tries = 0;
  const maxTries = cands.length;
  for (let i = 0; i < maxTries; i++) {
    if (EX.cancel) break;
    tries = i + 1;
    if (i > 0) $('#expNote').textContent = '다른 형식으로 다시 시도하는 중…';
    $('#expBar').style.width = '0%';
    const r = await recordAttempt(cands[i], dur);
    lastErr = r.err || '';
    if (r.blob && r.blob.size > 12000 && !r.err) { blob = r.blob; used = r.actual || cands[i]; break; }
    if (r.err) lastErr = r.err;
  }

  EX.busy = false;
  pauseAllVideos();
  window.__lastExport = { size: blob ? blob.size : 0, mime: used, err: lastErr, tries };

  if (EX.cancel) { closeSheet(); toast('저장을 취소했어요'); return; }
  if (!blob || blob.size < 12000) {
    $('#expTitle').textContent = '영상을 만들지 못했어요';
    $('#expNote').textContent = '이 브라우저에서는 영상 인코딩이 막혀 있어요. 아이폰 사파리에서 열면 저장돼요. (' + (lastErr || 'no data') + ')';
    $('#expCancel').classList.add('hidden');
    toast('영상 데이터가 비었어요. 다시 시도해 주세요');
    return;
  }

  const type = used.split(';')[0];
  const ext = type === 'video/mp4' ? 'mp4' : 'webm';
  const name = '이지스윔_릴스_' + new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '') + '.' + ext;
  const url = URL.createObjectURL(blob);
  const a = $('#expDownload');
  a.href = url; a.download = name; a.textContent = '⬇︎ ' + name + ' (' + (blob.size / 1048576).toFixed(1) + 'MB)';
  lastExportFile = makeFile(blob, name, type);
  const canShare = canShareFile(lastExportFile);
  $('#expShare').classList.toggle('hidden', !canShare);
  $('#expTitle').textContent = '저장 준비 완료!';
  $('#expNote').textContent = type === 'video/mp4'
    ? 'MP4로 만들었어요. ' + (canShare ? '📤 버튼을 누르면 사진 앱에 바로 저장할 수 있어요.' : "'파일' 앱 → 공유 → 사진 앱 저장")
    : '이 브라우저는 WebM으로 저장돼요. (아이폰 사파리에서 열면 MP4로 저장돼요)';
  $('#expDone').classList.remove('hidden');
  $('#expCancel').classList.add('hidden');
  // 공유 저장이 되는 아이폰에서는 자동 다운로드 대신 공유 버튼으로 유도(사진 앱에 바로 넣기)
  if (!(canShare && isIOS())) { try { a.click(); } catch (e) {} }
  toast(type === 'video/mp4' ? 'MP4로 저장했어요' : '영상을 저장했어요');
}

/* ---------------- 사진 앱·공유로 저장 (아이폰) ---------------- */
let lastExportFile = null;

function makeFile(blob, name, type) {
  try { return new File([blob], name, { type: type || blob.type || 'video/mp4' }); }
  catch (e) {
    const f = blob;
    try { f.name = name; } catch (_) {}
    return f;
  }
}

function canShareFile(file) {
  try {
    if (!navigator.share || !navigator.canShare) return false;
    if (file) return !!navigator.canShare({ files: [file] });
    const probe = new File(['x'], 'probe.mp4', { type: 'video/mp4' });
    return !!navigator.canShare({ files: [probe] });
  } catch (e) { return false; }
}

async function shareExport() {
  if (!lastExportFile) { toast('먼저 영상을 만들어 주세요'); return; }
  if (!canShareFile(lastExportFile)) { toast("이 브라우저는 공유 저장을 지원하지 않아요. '파일로 다시 저장'을 눌러 주세요"); return; }
  try {
    await navigator.share({ files: [lastExportFile], title: '이지스윔 릴스' });
    toast("공유 시트에서 '사진 앱에 저장'을 고르면 끝나요");
  } catch (e) {
    if (e && e.name === 'AbortError') return;
    toast("공유를 열지 못했어요. '파일로 다시 저장'을 눌러 주세요");
  }
}

function cleanupExport() {
  EX.busy = false;
  pauseAllVideos();
}

/* ---------------- 패널 UI ---------------- */
let activeTab = 'clip';

function renderAll() {
  syncOverlayDom();
  renderTimeline();
  renderPanel();
  renderFrame();
  updateTimes();
  $('#stageEmpty').style.display = (S.clips.length || S.subs.length || S.stickers.length) ? 'none' : '';
  autosaveSoon();
}
let saveTimer;
function autosaveSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { autosave(); }, 400);
}

function renderPanel() {
  if (activeTab === 'clip') renderClipPane();
  if (activeTab === 'sticker') renderStickerPane();
  if (activeTab === 'font') renderFontPane();
  if (activeTab === 'media') renderMediaPane();
}

function renderClipPane() {
  // 클립 스트립
  const strip = $('#clipStrip');
  strip.innerHTML = '';
  if (!S.clips.length) strip.innerHTML = '<span class="empty-note">아직 클립이 없어요 · 위 버튼으로 사진첩에서 골라 주세요</span>';
  S.clips.forEach((c, i) => {
    const d = document.createElement('div');
    d.className = 'thumb' + (S.sel.type === 'clip' && S.sel.id === c.id ? ' on' : '');
    if (c.thumb) { const im = document.createElement('img'); im.src = c.thumb; d.appendChild(im); }
    else d.style.background = 'linear-gradient(135deg,#C9BBFF,#8E7CFF)';
    const p = document.createElement('div'); p.className = 'play'; p.textContent = '▶'; d.appendChild(p);
    const s = document.createElement('span'); s.textContent = (i + 1) + ' · ' + clipLen(c).toFixed(1) + 's';
    d.appendChild(s);
    d.addEventListener('click', () => { stopPlayback(); selectItem('clip', c.id); });
    strip.appendChild(d);
  });

  // 클립 속성
  const cp = $('#clipProps'), c = selectedClip();
  if (c) {
    cp.classList.remove('hidden');
    $('#cpName').textContent = c.name || '클립';
    $('#cpLen').textContent = clipLen(c).toFixed(1) + '초';
    $('#cpIn').textContent = c.in.toFixed(1);
    $('#cpOut').textContent = c.out.toFixed(1);
    const sp = $('#cpSpeed'); sp.innerHTML = '';
    [0.5, 0.75, 1, 1.25, 1.5, 2].forEach(v => {
      const b = document.createElement('button');
      b.className = 'chip' + (Math.abs(c.speed - v) < 0.001 ? ' on' : '');
      b.textContent = v + 'x';
      b.onclick = () => { c.speed = v; if (c.kind === 'video') { try { c.el.playbackRate = v; } catch (e) {} } renderAll(); };
      sp.appendChild(b);
    });
    const ab = $('#cpAudio');
    ab.innerHTML = '원본 소리 <b>' + (c.audioOn === false ? '꺼짐' : '켜짐') + '</b>';
    ab.onclick = () => {
      if (c.kind !== 'video') { toast('영상 클립에만 원본 소리가 있어요'); return; }
      c.audioOn = c.audioOn === false;
      c.el.muted = c.audioOn === false;
      renderClipPane();
    };
  } else cp.classList.add('hidden');

  // 자막 속성
  const sp = $('#subProps'), s = selectedSub();
  if (s) {
    sp.classList.remove('hidden');
    if (document.activeElement !== $('#spText')) $('#spText').value = s.text;
    $('#spTime').textContent = s.start.toFixed(1) + '–' + s.end.toFixed(1) + '초';
    $('#spStart').textContent = s.start.toFixed(1);
    $('#spEnd').textContent = s.end.toFixed(1);
  } else sp.classList.add('hidden');

  // 자막 목록
  const list = $('#subList'); list.innerHTML = '';
  S.subs.forEach(s2 => {
    const row = document.createElement('div');
    row.className = 'sub-row' + (S.sel.type === 'sub' && S.sel.id === s2.id ? ' on' : '');
    const tm = document.createElement('div'); tm.className = 'tm'; tm.textContent = s2.start.toFixed(1) + 's';
    const tx = document.createElement('div'); tx.className = 'tx'; tx.textContent = s2.text || '(빈 자막)';
    const del = document.createElement('button'); del.className = 'del'; del.textContent = '✕';
    del.onclick = e => { e.stopPropagation(); deleteSub(s2.id); };
    row.append(tm, tx, del);
    row.onclick = () => { stopPlayback(); seekTo(s2.start); selectItem('sub', s2.id); };
    list.appendChild(row);
  });
}

function deleteSub(id) {
  const i = S.subs.findIndex(s => s.id === id);
  if (i >= 0) S.subs.splice(i, 1);
  if (S.sel.type === 'sub' && S.sel.id === id) S.sel = { type: null, id: null };
  renderAll();
}

function renderStickerPane() {
  // 자체 제작 SVG 스티커
  const sgrid = $('#svgStickerGrid');
  if (sgrid && !sgrid.dataset.built) {
    SVG_STICKERS.forEach(def => {
      const b = document.createElement('button');
      b.title = def.label;
      const im = document.createElement('img');
      im.src = svgDataUri(def.svg);
      im.alt = def.label;
      im.loading = 'lazy';
      b.appendChild(im);
      b.onclick = () => addSvgSticker(def);
      sgrid.appendChild(b);
    });
    sgrid.dataset.built = '1';
    const cnt = $('#svgCount');
    if (cnt) cnt.textContent = SVG_STICKERS.length + '종';
  }

  const grid = $('#stickerGrid');
  if (!grid.dataset.built) {
    const easy = document.createElement('button');
    easy.innerHTML = `<img src="${EASY_ICON}" alt="이지">`;
    easy.title = '이지 아이콘';
    easy.onclick = () => {
      const dur = timelineDur();
      const st = { id: uid(), kind: 'easy', url: EASY_ICON, img: new Image(), x: 0.5, y: 0.35, size: 200, rot: 0, start: clamp(S.playhead, 0, dur), end: Math.min(dur, clamp(S.playhead, 0, dur) + 3) };
      st.img.src = EASY_ICON;
      S.stickers.push(st);
      syncOverlayDom(); selectItem('sticker', st.id); toast('이지 스티커를 넣었어요');
    };
    grid.appendChild(easy);
    BUILTIN_STICKERS.forEach(g => {
      const b = document.createElement('button');
      b.textContent = g;
      b.onclick = () => addStickerEmoji(g);
      grid.appendChild(b);
    });
    grid.dataset.built = '1';
  }
  renderStickerProps();
}

function renderStickerProps() {
  const box = $('#stickerProps'), st = selectedSticker();
  if (!st) { box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  $('#stName').textContent = st.kind === 'emoji' ? ('스티커 ' + st.glyph) : (st.name || '이미지 스티커');
  $('#stSize').value = st.size;
  $('#stSizeV').textContent = Math.round(st.size) + 'px';
  $('#stRot').value = st.rot || 0;
  $('#stRotV').textContent = (st.rot || 0) + '°';
  $('#stStart').textContent = st.start.toFixed(1);
  $('#stEnd').textContent = st.end.toFixed(1);
}

function renderFontPane() {
  const grid = $('#fontGrid');
  grid.innerHTML = '';
  const all = FONTS.concat(S.customFonts);
  all.forEach(f => {
    const b = document.createElement('button');
    const cur = currentStyle();
    if (cur.font === f.css) b.classList.add('on');
    const fn = document.createElement('div'); fn.className = 'fn'; fn.textContent = '가나다 ABC';
    fn.style.fontFamily = f.css;
    const lb = document.createElement('div'); lb.className = 'lb'; lb.textContent = f.label;
    b.append(fn, lb);
    b.onclick = () => { const st = currentStyle(); st.font = f.css; st.fontLabel = f.label; afterStyleChange(); };
    grid.appendChild(b);
  });

  const pr = $('#presetRow');
  pr.innerHTML = '';
  PRESETS.forEach(p => {
    const b = document.createElement('button');
    b.className = 'preset';
    const style = { ...DEFAULT_STYLE, ...p.style };
    const span = document.createElement('span');
    Object.assign(span.style, {
      fontFamily: style.font, fontSize: '17px', fontWeight: style.weight,
      color: style.color, lineHeight: 1.1, padding: '4px 7px',
      borderRadius: (style.box ? Math.min(style.boxRadius, 8) : 0) + 'px',
      background: style.box ? style.boxColor : 'transparent',
      WebkitTextStroke: style.stroke ? `${Math.max(1, style.strokeWidth * 0.14)}px ${style.strokeColor}` : 'none',
      textShadow: style.glow ? `0 0 8px ${style.glowColor}` : 'none',
      whiteSpace: 'nowrap'
    });
    span.textContent = p.name;
    b.appendChild(span);
    b.onclick = () => { Object.assign(currentStyle(), p.style); afterStyleChange(true); toast(p.name + ' 레시피를 적용했어요'); };
    pr.appendChild(b);
  });

  renderStyleUI();
  renderStyleTemplates();
}

function styleToCss(st, k) {
  const css = {
    fontFamily: st.font, fontSize: (st.size * k) + 'px', fontWeight: st.weight,
    lineHeight: st.lineHeight, color: st.color, letterSpacing: (st.letterSpacing * k) + 'px'
  };
  if (st.stroke) { css.webkitTextStroke = `${st.strokeWidth * k}px ${st.strokeColor}`; }
  if (st.glow) { css.textShadow = `0 0 ${12 * k}px ${st.glowColor}`; }
  if (st.box) { css.background = st.boxColor; css.borderRadius = (st.boxRadius * k) + 'px'; css.padding = `${st.boxPadY * k * 0.4}px ${st.boxPadX * k * 0.4}px`; }
  return css;
}

let colorMode = 'color';
function renderStyleUI() {
  const st = currentStyle();
  $('#fontTarget').textContent = selectedSub() ? '선택한 자막 스타일' : '새 자막 기본 스타일';
  $('#sizeRange').value = st.size;
  $('#sizeV').textContent = Math.round(st.size) + 'px';

  const cr = $('#colorRow'); cr.innerHTML = '';
  PALETTE.forEach(c => {
    const b = document.createElement('button');
    b.style.background = c;
    if (st.color.toLowerCase() === c.toLowerCase()) b.classList.add('on');
    b.onclick = () => { currentStyle().color = c; afterStyleChange(); };
    cr.appendChild(b);
  });
  const scr = $('#strokeColorRow'); scr.innerHTML = '';
  STROKE_PAL.forEach(c => {
    const b = document.createElement('button');
    b.style.background = c;
    if (st.strokeColor.toLowerCase() === c.toLowerCase()) b.classList.add('on');
    b.onclick = () => { currentStyle().strokeColor = c; afterStyleChange(); };
    scr.appendChild(b);
  });
  const bcr = $('#boxColorRow'); bcr.innerHTML = '';
  BOX_PAL.forEach(c => {
    const b = document.createElement('button');
    b.style.background = c;
    if (st.boxColor.toLowerCase() === c.toLowerCase()) b.classList.add('on');
    b.onclick = () => { currentStyle().boxColor = c; afterStyleChange(); };
    bcr.appendChild(b);
  });

  const wr = $('#weightRow'); wr.innerHTML = '';
  [[400, '얇게'], [700, '굵게'], [800, '더 굵게'], [900, '블랙']].forEach(([w, l]) => {
    const b = document.createElement('button');
    b.className = 'chip' + (st.weight === w ? ' on' : '');
    b.textContent = l;
    b.onclick = () => { currentStyle().weight = w; afterStyleChange(); };
    wr.appendChild(b);
  });

  $$('.opt').forEach(o => {
    const k = o.dataset.opt;
    o.classList.toggle('on', !!st[k]);
  });
  $('#strokeRow').classList.toggle('hidden', !st.stroke);
  $('#boxRow').classList.toggle('hidden', !st.box);
}

function afterStyleChange(rerenderPane) {
  const s = selectedSub();
  if (s) { paintSubEl(s); }
  else { S.style = { ...S.style }; }
  renderStyleUI();
  if (rerenderPane) renderFontPane();
  else renderStyleUI();
  syncOverlayDom();
  renderFrame();
  autosave();
}

function renderStyleTemplates() {
  const wrap = $('#styleTemplates'); wrap.innerHTML = '';
  const tpls = loadTemplates();
  if (!tpls.length) { wrap.innerHTML = '<span class="hint">저장한 스타일이 아직 없어요</span>'; return; }
  tpls.forEach((t, i) => {
    const b = document.createElement('button');
    b.className = 'chip'; b.textContent = '🎨 ' + t.name;
    b.onclick = () => { Object.assign(currentStyle(), t.style); afterStyleChange(true); toast(t.name + ' 스타일을 적용했어요'); };
    b.oncontextmenu = e => { e.preventDefault(); };
    const x = document.createElement('button');
    x.className = 'chip'; x.textContent = '✕';
    x.onclick = () => { const arr = loadTemplates(); arr.splice(i, 1); localStorage.setItem('esw_tpl', JSON.stringify(arr)); renderStyleTemplates(); };
    wrap.appendChild(b);
    wrap.appendChild(x);
  });
}

function loadTemplates() {
  try { return JSON.parse(localStorage.getItem('esw_tpl') || '[]'); } catch (e) { return []; }
}

function renderMediaPane() {
  const grid = $('#sfxGrid');
  if (!grid.dataset.built) {
    SFX_LIST.forEach(({ id, label }) => {
      const b = document.createElement('button');
      b.className = 'sfx';
      b.innerHTML = `<b>${label}</b><span>효과음</span><i>＋</i>`;
      b.onclick = () => { ensureAudio(); addSfx(id); };
      grid.appendChild(b);
    });
    grid.dataset.built = '1';
  }
  const list = $('#audioList'); list.innerHTML = '';
  if (!S.audios.length) list.innerHTML = '<span class="hint">아직 넣은 소리가 없어요</span>';
  S.audios.forEach(a => {
    const row = document.createElement('div');
    row.className = 'audio-row' + (S.sel.type === 'audio' && S.sel.id === a.id ? ' on' : '');
    const nm = document.createElement('div'); nm.className = 'an'; nm.textContent = (a.kind === 'sfx' ? '♪ ' : '🎵 ') + a.name;
    const tm = document.createElement('div'); tm.className = 'dim'; tm.style.fontSize = '9.5px'; tm.textContent = a.start.toFixed(1) + 's';
    const pv = document.createElement('button'); pv.className = 'mini'; pv.textContent = '▶';
    pv.onclick = e => { e.stopPropagation(); playBuffer(a.buffer, a.vol); };
    row.append(nm, tm, pv);
    row.onclick = () => selectItem('audio', a.id);
    list.appendChild(row);
  });
  const box = $('#audioProps'), a = selectedAudio();
  if (a) {
    box.classList.remove('hidden');
    $('#auName').textContent = a.name;
    $('#auVol').value = Math.round(a.vol * 100);
    $('#auVolV').textContent = Math.round(a.vol * 100) + '%';
    $('#auStart').value = a.start;
    $('#auStart').max = Math.max(1, timelineDur());
  } else box.classList.add('hidden');
}

/* ---------------- 대본 한 번에 넣기 ---------------- */
function parseTimecode(str) {
  const parts = String(str).trim().split(':');
  if (!parts.length || parts.some(p => p === '' || isNaN(Number(p)))) return null;
  if (parts.length === 1) return Number(parts[0]);
  if (parts.length === 2) return Number(parts[0]) * 60 + Number(parts[1]);
  return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
}

function parseScript(text) {
  const lines = String(text).replace(/\r/g, '').split('\n');
  const out = [];
  let cursor = 0;
  const re = /^\s*[\[\(]?\s*([0-9:]{1,8}(?:\.[0-9]{1,2})?)\s*(?:-|~|–|—|부터|to)\s*([0-9:]{1,8}(?:\.[0-9]{1,2})?)\s*[\]\)]?\s*[:：]?\s*(.*)$/;
  lines.forEach(raw => {
    const line = raw.trim();
    if (!line) return;
    const m = line.match(re);
    if (m) {
      let a = parseTimecode(m[1]), b = parseTimecode(m[2]);
      let txt = (m[3] || '').trim();
      if (a == null || b == null || b <= a) { txt = line; a = null; }
      if (a != null) {
        out.push({ start: a, end: b, text: txt });
        cursor = b;
        return;
      }
    }
    // 시간 없는 줄 → 앞 자막 끝(또는 0)부터 3초
    out.push({ start: cursor, end: cursor + 3, text: line });
    cursor += 3;
  });
  return out;
}

function applyScript() {
  const text = $('#scriptText').value;
  const rows = parseScript(text);
  if (!rows.length) { toast('넣을 자막이 없어요'); return; }
  const made = [];
  rows.forEach(r => {
    const sub = {
      id: uid(), text: r.text || '자막',
      start: r.start, end: r.end, x: 0.5, y: 0.8, rot: 0,
      style: { ...S.style }
    };
    S.subs.push(sub); made.push(sub);
  });
  S.subs.sort((a, b) => a.start - b.start);
  closeSheets();
  S.playhead = made[0].start;
  S.sel = { type: 'sub', id: made[0].id };
  renderAll();
  seekTo(made[0].start);
  toast(rows.length + '개 자막을 한 번에 넣었어요');
}

/* ---------------- 시트 ---------------- */
function openSheet(id) {
  closeSheets();
  $('#sheetBg').classList.add('on');
  $('#' + id).classList.add('on');
}
function closeSheets() {
  $('#sheetBg').classList.remove('on');
  $$('.sheet').forEach(s => s.classList.remove('on'));
}
$('#sheetBg').addEventListener('click', closeSheets);

/* ---------------- 저장/불러오기 ---------------- */
function serializeProject() {
  return {
    app: 'easy-swim-reels-studio', v: 1, savedAt: new Date().toISOString(),
    style: S.style,
    subs: S.subs,
    stickers: S.stickers.map(s => ({ id: s.id, kind: s.kind, glyph: s.glyph, svgId: s.svgId, name: s.name, url: s.kind === 'easy' ? 'easy' : '', x: s.x, y: s.y, size: s.size, rot: s.rot, start: s.start, end: s.end })),
    audios: S.audios.map(a => ({ name: a.name, kind: a.kind, sfx: a.sfx, start: a.start, vol: a.vol }))
  };
}

function autosave() {
  try {
    const data = serializeProject();
    data.stickers = data.stickers.filter(s => s.kind === 'emoji' || s.kind === 'easy' || s.kind === 'svg');
    localStorage.setItem('esw_project', JSON.stringify(data));
  } catch (e) {}
}

/* 저장된 스티커를 화면·캔버스에 다시 그릴 수 있는 형태로 되살림 */
function rehydrateSticker(s) {
  if (!s) return null;
  if (s.kind === 'easy') return { ...s, url: EASY_ICON, img: Object.assign(new Image(), { src: EASY_ICON }) };
  if (s.kind === 'svg') {
    const def = SVG_STICKERS.find(d => d.id === s.svgId);
    if (!def) return null;
    const url = svgDataUri(def.svg);
    return { ...s, svgId: def.id, name: s.name || def.label, url, img: Object.assign(new Image(), { src: url }) };
  }
  return s;
}

function loadSaved() {
  try {
    const raw = localStorage.getItem('esw_project');
    if (!raw) return;
    const d = JSON.parse(raw);
    if (!d || d.app !== 'easy-swim-reels-studio') return;
    if (d.style) S.style = { ...DEFAULT_STYLE, ...d.style };
    if (Array.isArray(d.subs)) S.subs = d.subs.map(s => ({ ...s, style: { ...DEFAULT_STYLE, ...(s.style || {}) } }));
    if (Array.isArray(d.stickers)) S.stickers = d.stickers.filter(s => s.kind === 'emoji' || s.kind === 'easy' || s.kind === 'svg').map(rehydrateSticker).filter(Boolean);
    S.audios = []; // 소리는 파일이라 다시 넣어야 함
  } catch (e) {}
}

/* ---------------- 이벤트 연결 ---------------- */
function bind() {
  $('#videoInput').addEventListener('change', e => { handleVideoFiles([...e.target.files]); e.target.value = ''; });
  $('#videoInputEmpty').addEventListener('change', e => { handleVideoFiles([...e.target.files]); e.target.value = ''; });
  $('#stickerInput').addEventListener('change', e => {
    [...e.target.files].forEach(addStickerImage); e.target.value = '';
  });
  $('#fontInput').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    const name = 'MyFont_' + Date.now();
    try {
      const buf = await f.arrayBuffer();
      const ff = new FontFace(name, buf);
      await ff.load();
      document.fonts.add(ff);
      S.customFonts.push({ id: name, label: f.name.replace(/\.[^.]+$/, ''), css: `"${name}", sans-serif` });
      const st = currentStyle(); st.font = `"${name}", sans-serif`; st.fontLabel = f.name;
      renderFontPane(); afterStyleChange();
      toast('내 폰트를 추가했어요');
    } catch (err) { toast('폰트 파일을 읽지 못했어요 (.ttf/.otf/.woff2)'); }
    e.target.value = '';
  });
  $('#audioInput').addEventListener('change', e => {
    [...e.target.files].forEach(addAudioFile); e.target.value = '';
  });

  playBtn.onclick = togglePlay;
  $('#splitBtn').onclick = () => {
    if (!S.clips.length) { toast('클립이 없어요'); return; }
    const idx = clipIndexAt(S.playhead);
    const c = S.clips[idx];
    if (!c) return;
    const local = S.playhead - clipStart(idx);
    const srcCut = c.in + local * c.speed;
    if (srcCut - c.in < 0.15 || c.out - srcCut < 0.15) { toast('재생 위치가 너무 끝이라 나눌 수 없어요'); return; }
    const second = { ...c, id: uid() };
    second.in = srcCut;
    c.out = srcCut;
    S.clips.splice(idx + 1, 0, second);
    selectItem('clip', second.id);
    toast('✂️ 여기서 나눴어요');
  };
  $('#saveBtn').onclick = exportVideo;
  $('#addSubBtn').onclick = () => {
    const t = S.playhead;
    const sub = newSubtitle(t, t + 2, '');
    selectItem('sub', sub.id);
    renderAll();
    setTimeout(() => { const ta = $('#spText'); if (ta) { ta.focus(); ta.select(); } }, 60);
  };
  $('#dragAddBtn').onclick = e => {
    S.addSubMode = !S.addSubMode;
    e.currentTarget.classList.toggle('on', S.addSubMode);
    $('#tlHint').textContent = S.addSubMode ? '자막 트랙 빈 곳을 끌어 새 자막 만들기' : '타임라인을 끌어 재생 위치를 옮겨요';
    toast(S.addSubMode ? '자막 트랙 빈 곳을 드래그해 보세요' : '드래그 추가를 껐어요');
  };
  $('#scriptBtn').onclick = () => { openSheet('scriptSheet'); setTimeout(() => $('#scriptText').focus(), 250); };
  $('#scriptApply').onclick = applyScript;
  $('#scriptSample').onclick = () => {
    $('#scriptText').value = '0:00-0:03 오늘은 옥정 수영장에 왔어요\n0:03-0:06 물 온도 딱 좋다 🌊\n0:06-0:09 25미터 10바퀴 도전!\n0:09-0:12 내일도 올 거예요';
    $('#scriptText').dispatchEvent(new Event('input'));
  };
  $('#scriptText').addEventListener('input', e => {
    const n = parseScript(e.target.value).length;
    $('#scriptCount').textContent = n + '줄';
  });

  // 자막 텍스트
  $('#spText').addEventListener('input', e => {
    const s = selectedSub(); if (!s) return;
    s.text = e.target.value;
    paintSubEl(s);
    const blk = trSub.querySelector(`[data-id="${s.id}"] span`);
    if (blk) blk.textContent = s.text.replace(/\n/g, ' ') || '자막';
    autosave();
  });
  $('#spDel').onclick = () => { const s = selectedSub(); if (s) deleteSub(s.id); };
  $$('[data-subtime]').forEach(b => {
    b.onclick = () => {
      const s = selectedSub(); if (!s) return;
      const k = b.dataset.subtime, step = 0.1;
      if (k === 'start-') s.start = Math.max(0, s.start - step);
      if (k === 'start+') s.start = Math.min(s.end - 0.3, s.start + step);
      if (k === 'end-') s.end = Math.max(s.start + 0.3, s.end - step);
      if (k === 'end+') s.end = s.end + step;
      renderAll();
    };
  });

  // 클립 속성
  $$('[data-trim]').forEach(b => {
    b.onclick = () => {
      const c = selectedClip(); if (!c) return;
      const k = b.dataset.trim, step = 0.1;
      if (k === 'in-') c.in = Math.max(0, c.in - step);
      if (k === 'in+') c.in = Math.min(c.out - 0.2, c.in + step);
      if (k === 'out-') c.out = Math.max(c.in + 0.2, c.out - step);
      if (k === 'out+') c.out = Math.min(c.duration, c.out + step);
      renderAll();
    };
  });
  $('#cpLeft').onclick = () => moveClip(-1);
  $('#cpRight').onclick = () => moveClip(1);
  $('#cpDel').onclick = () => {
    const c = selectedClip(); if (!c) return;
    S.clips = S.clips.filter(x => x.id !== c.id);
    try { c.el && c.el.pause(); } catch (e) {}
    S.sel = { type: null, id: null };
    renderAll();
    toast('클립을 삭제했어요');
  };

  // 스티커
  $('#stDel').onclick = () => {
    const st = selectedSticker(); if (!st) return;
    S.stickers = S.stickers.filter(x => x.id !== st.id);
    S.sel = { type: null, id: null };
    renderAll();
  };
  $('#stSize').oninput = e => {
    const st = selectedSticker(); if (!st) return;
    st.size = Number(e.target.value);
    $('#stSizeV').textContent = Math.round(st.size) + 'px';
    paintStickerEl(st);
  };
  $('#stRot').oninput = e => {
    const st = selectedSticker(); if (!st) return;
    st.rot = Number(e.target.value);
    $('#stRotV').textContent = st.rot + '°';
    paintStickerEl(st);
  };
  $$('[data-sttime]').forEach(b => {
    b.onclick = () => {
      const st = selectedSticker(); if (!st) return;
      const k = b.dataset.sttime, step = 0.1;
      if (k === 'start-') st.start = Math.max(0, st.start - step);
      if (k === 'start+') st.start = Math.min(st.end - 0.2, st.start + step);
      if (k === 'end-') st.end = Math.max(st.start + 0.2, st.end - step);
      if (k === 'end+') st.end = st.end + step;
      renderStickerProps(); renderTimeline(); renderFrame();
    };
  });

  // 스타일
  $('#sizeRange').oninput = e => {
    currentStyle().size = Number(e.target.value);
    $('#sizeV').textContent = e.target.value + 'px';
    const s = selectedSub(); if (s) paintSubEl(s);
    renderFrame();
  };
  $$('.opt').forEach(o => {
    o.onclick = () => {
      const st = currentStyle(); const k = o.dataset.opt;
      st[k] = !st[k];
      afterStyleChange();
    };
  });
  $$('[data-radius]').forEach(b => {
    b.onclick = () => { currentStyle().boxRadius = Number(b.dataset.radius); afterStyleChange(); };
  });
  $('#applyAllBtn').onclick = () => {
    const src = currentStyle();
    S.subs.forEach(s => {
      const keep = { x: s.x, y: s.y, rot: s.rot };
      s.style = { ...src };
      s.x = keep.x; s.y = keep.y; s.rot = keep.rot;
    });
    syncOverlayDom(); renderFrame(); autosave();
    toast('모든 자막에 지금 스타일을 넣었어요');
  };
  $('#saveStyleBtn').onclick = () => {
    const name = prompt('스타일 이름', '내 자막 ' + (loadTemplates().length + 1));
    if (!name) return;
    const arr = loadTemplates();
    arr.push({ name, style: { ...currentStyle() } });
    localStorage.setItem('esw_tpl', JSON.stringify(arr));
    renderStyleTemplates();
    toast('내 스타일로 저장했어요');
  };

  // 소리
  $('#auVol').oninput = e => {
    const a = selectedAudio(); if (!a) return;
    a.vol = Number(e.target.value) / 100;
    $('#auVolV').textContent = e.target.value + '%';
  };
  $('#auStart').oninput = e => {
    const a = selectedAudio(); if (!a) return;
    a.start = Number(e.target.value);
    renderTimeline();
  };
  $('#auPreview').onclick = () => { const a = selectedAudio(); if (a) playBuffer(a.buffer, a.vol); };
  $('#auDel').onclick = () => {
    const a = selectedAudio(); if (!a) return;
    S.audios = S.audios.filter(x => x.id !== a.id);
    S.sel = { type: null, id: null };
    renderAll();
  };

  // 메뉴
  $('#menuBtn').onclick = () => openSheet('menuSheet');
  $('#backupSave').onclick = () => {
    const blob = new Blob([JSON.stringify(serializeProject(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '이지스윔_릴스_프로젝트.json';
    a.click();
    closeSheets();
    toast('프로젝트를 백업했어요');
  };
  $('#backupInput').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!d || d.app !== 'easy-swim-reels-studio') throw 0;
      S.style = { ...DEFAULT_STYLE, ...(d.style || {}) };
      S.subs = (d.subs || []).map(s => ({ ...s, style: { ...DEFAULT_STYLE, ...(s.style || {}) } }));
      S.stickers = (d.stickers || []).map(rehydrateSticker).filter(Boolean);
      closeSheets(); renderAll();
      toast('백업을 불러왔어요 (영상·소리는 다시 올려 주세요)');
    } catch (err) { toast('이 파일은 이지스윔 백업이 아니에요'); }
    e.target.value = '';
  });
  $('#helpItem').onclick = () => openSheet('helpSheet');
  $('#helpClose').onclick = closeSheets;
  $('#resetItem').onclick = () => {
    if (!confirm('자막·스티커·소리와 클립을 모두 지울까요?')) return;
    S.clips.forEach(c => { try { c.el && c.el.pause(); } catch (e) {} });
    S.clips = []; S.subs = []; S.stickers = []; S.audios = [];
    S.sel = { type: null, id: null }; S.playhead = 0;
    localStorage.removeItem('esw_project');
    closeSheets(); renderAll(); showEmpty();
  };

  $('#expClose').onclick = closeSheets;
  $('#expShare').onclick = shareExport;
  $('#expCancel').onclick = () => { EX.cancel = true; };

  // 탭
  $$('#tabs button').forEach(b => {
    b.onclick = () => {
      activeTab = b.dataset.tab;
      $$('#tabs button').forEach(x => x.classList.toggle('on', x === b));
      $$('.pane').forEach(p => p.classList.toggle('on', p.dataset.pane === activeTab));
      renderPanel();
      $('#panel').scrollTop = 0;
    };
  });

  // 확대
  $('#expandBtn').onclick = () => {
    document.body.classList.toggle('zoom');
    setTimeout(sizePreview, 60);
  };
  stage.addEventListener('click', () => {
    if (document.body.classList.contains('zoom')) { document.body.classList.remove('zoom'); setTimeout(sizePreview, 60); }
  });

  window.addEventListener('resize', () => setTimeout(sizePreview, 80));
  window.addEventListener('orientationchange', () => setTimeout(sizePreview, 250));
  document.addEventListener('gesturestart', e => e.preventDefault());
  $('#tlScroll').addEventListener('scroll', () => { playheadEl.style.left = (6 + S.playhead * S.pps) + 'px'; });
}

function moveClip(dir) {
  const c = selectedClip(); if (!c) return;
  const i = S.clips.findIndex(x => x.id === c.id);
  const j = i + dir;
  if (j < 0 || j >= S.clips.length) return;
  [S.clips[i], S.clips[j]] = [S.clips[j], S.clips[i]];
  renderAll();
}

function showEmpty() { $('#stageEmpty').style.display = ''; }
function hideEmpty() { $('#stageEmpty').style.display = 'none'; }

function updateStageTag() {
  const c = S.clips[clipIndexAt(S.playhead)];
  const tag = $('#stageTag');
  if (c) {
    tag.textContent = (c.speed !== 1 ? c.speed + 'x · ' : '') + (c.kind === 'image' ? '사진' : '9:16');
    tag.classList.add('on');
  } else tag.classList.remove('on');
}

/* 스크럽 등에서 쓰는 실객체 드래그 보정: findItem 결과를 실객체로 교체 */

/* ---------------- 시작 ---------------- */
function init() {
  loadSaved();
  bind();
  renderAll();
  sizePreview();
  if (S.clips.length) hideEmpty();
  const mime = pickMime();
  if (!mime || !mime.includes('mp4')) $('#saveBtn').textContent = '영상 저장';
  // 폰트는 지금 쓰는 것만 미리 내려받아요(모바일 데이터 절약)
  if (document.fonts && document.fonts.load) {
    const used = new Set([S.style.font, ...S.subs.map(s => s.style.font)]);
    used.forEach(css => document.fonts.load(`700 20px ${css}`).catch(() => {}));
  }
  updateTimes();
}

window.__ESW = S;
window.__ESW_API = {
  exportVideo, pickMime, addSfx, parseScript,
  isIOS, isSafariUA, mimeCandidates,
  fonts: () => FONTS, sfxList: () => SFX_LIST, svgStickers: () => SVG_STICKERS,
  shareExport, canShareFile
};

init();
})();
