// 멍뭉고치 게임 데이터 (서버와 브라우저가 함께 사용)

export const STAGES = [
  { id: 0, key: 'baby', name: '아기', minLevel: 1, minDays: 0 },
  { id: 1, key: 'kid', name: '꼬마', minLevel: 5, minDays: 3 },
  { id: 2, key: 'adult', name: '늠름한 강아지', minLevel: 12, minDays: 7 },
];

// ---------- 레벨 ----------
// 경험치가 쌓이면 레벨이 올라요 (끝없이). 다음 레벨까지 필요한 경험치는 조금씩 늘어나요.
// Lv 5 ≈ 경험치 150 (꼬마), Lv 12 ≈ 경험치 500 (늠름한 강아지)
export const LEVEL = {
  needBase: 20,
  needPerLevel: 2,
  needCurveFrom: 11, // 이 레벨부터는 조금 더 가파르게
  needCurve: 0.5,
  coinsBase: 10, // 레벨업 보상 코인 = coinsBase + 레벨
  ticketEvery: 3, // 3레벨마다 무료 캡슐 뽑기권
  frameEvery: 10, // 10레벨마다 이름표 테두리가 바뀌어요
  // 레벨업 선물: 셋 중 하나를 골라요 (이모트·칭호·테두리·모래시계는 따로 저절로 받아요)
  gifts: {
    coins: { emoji: '🦴', name: '뼈다귀 코인', extra: 10 }, // coinsBase + 레벨 + extra
    ticket: { emoji: '🎟️', name: '캡슐 뽑기권', n: 1 },
    hearts: { emoji: '💗', name: '행복 하트', n: 2 },
  },
};

// 레벨로 배우는 놀이터 몸짓 (기본: 멍!/점프/인사/빙글)
export const EMOTES = {
  bark: { name: '멍!', level: 1 },
  jump: { name: '점프', level: 1 },
  wave: { name: '인사', level: 1 },
  spin: { name: '빙글', level: 1 },
  roll: { name: '데굴', level: 5 },
  dance: { name: '춤', level: 10 },
  bang: { name: '빵야', level: 15 },
  sing: { name: '노래', level: 20 },
};

// ---------- 재능 능력치 ----------
// 싸우는 힘이 아니라 "우리 강아지는 이런 걸 잘해!" 하는 개성이에요. 절대 줄어들지 않아요.
export const TALENTS = {
  strong: { name: '튼튼', color: '#ff8a5c', desc: '멍뭉런, 축구, 술래잡기, 산책 수업을 하면 자라요.', icon: 'paw' },
  smart: { name: '똑똑', color: '#5b8cff', desc: '훈련과 학교 수업을 하면 자라요.', icon: 'star' },
  kind: { name: '다정', color: '#ff6f91', desc: '친구와 놀기, 협동 게임, 쓰다듬기로 자라요.', icon: 'heart' },
  charm: { name: '멋짐', color: '#b07cff', desc: '꾸미기, 빗질, 매너 수업으로 자라요.', icon: 'sparkle' },
  curious: { name: '호기심', color: '#3fb58a', desc: '보물찾기, 간식 받기 놀이, 캡슐 뽑기로 자라요.', icon: 'clover' },
};
// 단계(1~10)마다 필요한 누적 점수
export const TALENT_STEPS = [0, 8, 20, 36, 56, 80, 110, 146, 188, 236];
export const TALENT_DAILY_CAP = 20; // 재능 하나당 하루에 오를 수 있는 점수
export const TALENT_PERSONALITY = { hyper: 'strong', smart: 'smart', shy: 'kind', sweet: 'charm', sleepy: 'charm', foodie: 'curious' };
export const TALENT_PERSONALITY_BONUS = 1.2;
// 단계별 효과 (혼자 하는 놀이에만. 겨루는 놀이에는 효과가 없어요)
export const TALENT_PERKS = {
  strong: [{ stage: 5, text: '멍뭉런 체력 +25' }, { stage: 10, text: '멍뭉런 체력 +25 더!' }],
  smart: [{ stage: 5, text: '개인기를 2번만 성공해도 배워요' }],
  kind: [{ stage: 5, text: '친구와 친밀도가 조금 더 빨리 올라요' }],
  charm: [{ stage: 3, text: '포토부스 천사 링·진주·새싹 소품' }, { stage: 6, text: '포토부스 해적·곰돌이 모자·목도리 소품' }],
  curious: [{ stage: 5, text: '보물 "따뜻해요" 힌트 범위가 넓어져요' }, { stage: 10, text: '힌트 범위가 더 넓어져요' }],
};
// 활동별 재능 점수
export const TALENT_GAINS = {
  feed: {}, brush: { charm: 2 }, pet: { kind: 1 },
  school: { snack: { smart: 3, curious: 1 }, walk: { strong: 4 }, play: { strong: 3, kind: 1 }, manner: { smart: 3, charm: 2 } },
  equip: { charm: 1 },
  gacha: { curious: 2 },
  visit: { kind: 2 },
  coop: { kind: 4 },
  soccer: { strong: 4 },
  tag: { strong: 3 },
  treasure: { curious: 4 },
  fashion: { charm: 4 },
};
// 여럿이 하는 놀이의 경험치
export const PLAY_EXP = { coop: 12, soccer: 9, tag: 6, treasure: 6, party: 6, fashion: 9 };

// 칭호: 레벨이나 재능으로 얻고, 강아지 카드에서 골라 달아요. 놀이터에서는 레벨 대신 칭호가 보여요.
export const TITLES = {
  sprout: { name: '새싹 멍뭉이', level: 1 },
  brave: { name: '씩씩한 꼬마', level: 5 },
  walker: { name: '산책 대장', level: 10 },
  star: { name: '놀이터 스타', level: 20 },
  doctor: { name: '멍뭉 박사', level: 30 },
  super: { name: '반짝반짝 슈퍼스타', level: 40 },
  legend: { name: '전설의 멍뭉이', level: 50 },
  runner: { name: '달리기 선수', talent: 'strong', stage: 7 },
  genius: { name: '척척박사', talent: 'smart', stage: 7 },
  bestie: { name: '다정한 단짝', talent: 'kind', stage: 7 },
  fashion: { name: '패션 리더', talent: 'charm', stage: 7 },
  explorer: { name: '보물 탐험가', talent: 'curious', stage: 7 },
  sp_mungchi: { name: '구름 뭉치', special: 'mungchi' },
  sp_bbosik: { name: '다정한 거인', special: 'bbosik' },
  sp_kiriku: { name: '모험가 키리쿠', special: 'kiriku' },
  sp_gun: { name: '씩씩한 대장 건', special: 'gun' },
  sp_pichu: { name: '애교 막내 피츄', special: 'pichu' },
  sp_kiki: { name: '말랑 젤리 키키', special: 'kiki' },
  parent: { name: '다정한 엄마아빠 멍', parent: true },
  tr_command: { name: '명령 훈련 마스터', cert: 'command' },
  tr_agility: { name: '어질리티 마스터', cert: 'agility' },
  tr_nose: { name: '노즈워크 명탐정', cert: 'nose' },
  tr_walk: { name: '런웨이 스타', cert: 'walk' },
  tr_bond: { name: '마음 통역사', cert: 'bond' },
};

// 견종: 색상과 생김새 파라미터는 sprites.js에서 픽셀 아트로 그려집니다.
export const BREEDS = {
  bichon: {
    name: '비숑 프리제',
    desc: '구름 솜사탕처럼 몽실몽실한 하얀 털뭉치예요.',
    fur: '#fbf7ef', furShade: '#e3d9c9', furLight: '#ffffff', accent: null,
    ear: 'hidden', coat: 'curly', tail: 'plume', legs: 'normal', snout: 'short', headFluff: 2,
  },
  pomeranian: {
    name: '포메라니안',
    desc: '여우 같은 얼굴에 사자 갈기처럼 풍성한 털을 가졌어요.',
    fur: '#f2a444', furShade: '#d27f25', furLight: '#ffc877', accent: '#ffe2b0',
    ear: 'pointySmall', coat: 'fluffy', tail: 'curl', legs: 'normal', snout: 'tiny', headFluff: 1,
  },
  poodle: {
    name: '토이 푸들',
    desc: '곱슬곱슬 초코 푸딩 색 털과 긴 귀가 매력이에요.',
    fur: '#b87a4b', furShade: '#8f5a33', furLight: '#d49a6a', accent: null,
    ear: 'longCurly', coat: 'curly', tail: 'pompom', legs: 'long', snout: 'normal', headFluff: 1,
  },
  maltese: {
    name: '말티즈',
    desc: '새하얀 비단결 털과 까만 콩 같은 눈이 반짝여요.',
    fur: '#ffffff', furShade: '#e6e1ea', furLight: '#ffffff', accent: null,
    ear: 'longSilky', coat: 'silky', tail: 'plume', legs: 'normal', snout: 'short', headFluff: 0,
  },
  corgi: {
    name: '웰시코기',
    desc: '짧은 다리로 뽈뽈뽈! 식빵 같은 엉덩이가 자랑이에요.',
    fur: '#e8923a', furShade: '#c06f22', furLight: '#f7b366', accent: '#fff6e8',
    ear: 'pointyBig', coat: 'smooth', tail: 'stub', legs: 'short', snout: 'long', headFluff: 0,
  },
  shiba: {
    name: '시바견',
    desc: '돌돌 말린 꼬리와 웃는 얼굴의 씩씩한 친구예요.',
    fur: '#d9803c', furShade: '#b3622a', furLight: '#eba062', accent: '#fff1dc',
    ear: 'pointy', coat: 'smooth', tail: 'curl', legs: 'normal', snout: 'normal', headFluff: 0,
  },
  jindo: {
    name: '진돗개 백구',
    desc: '눈처럼 하얀 우리나라 토종개! 쫑긋 귀와 말린 꼬리, 한번 맺은 정은 절대 잊지 않아요.',
    fur: '#f7f2e6', furShade: '#ddd2bd', furLight: '#ffffff', accent: null,
    ear: 'pointy', earScale: 1.15, coat: 'smooth', tail: 'curl', legs: 'long', snout: 'normal', headFluff: 0,
  },
  jindo_hwang: {
    name: '진돗개 황구',
    desc: '누런 황금빛 털의 우리나라 토종개! 똑똑하고 용감한 든든한 단짝이에요.',
    fur: '#dca560', furShade: '#b98240', furLight: '#efc488', accent: '#fbecd2',
    ear: 'pointy', earScale: 1.15, coat: 'smooth', tail: 'curl', legs: 'long', snout: 'normal', headFluff: 0,
  },
  chihuahua: {
    name: '치와와',
    desc: '몸보다 큰 귀를 쫑긋! 세상에서 제일 작지만 용기는 누구보다 커요.',
    fur: '#eec48d', furShade: '#cf9f62', furLight: '#fbdcb0', accent: '#fff3e0',
    ear: 'pointyBig', earScale: 1.55, coat: 'smooth', tail: 'whip', legs: 'normal', snout: 'tiny', headFluff: 0, geo: 'small',
  },
  samoyed: {
    name: '사모예드',
    desc: '하얀 구름 털에 입꼬리가 쏙 올라간 "사모 스마일"! 늘 웃고 있어요.',
    fur: '#fdfbf6', furShade: '#e4ddd0', furLight: '#ffffff', accent: null,
    ear: 'pointy', coat: 'fluffy', tail: 'curl', legs: 'normal', snout: 'normal', headFluff: 1, smile: true,
  },
  dachshund: {
    name: '닥스훈트',
    desc: '길쭉한 소시지 몸에 짧은 다리! 굴 파기 대장이에요.',
    fur: '#b0602c', furShade: '#8a4620', furLight: '#cd7f45', accent: null,
    ear: 'drop', coat: 'smooth', tail: 'whip', legs: 'short', snout: 'long', headFluff: 0, bodyLong: true,
  },
  husky: {
    name: '시베리안 허스키',
    desc: '파란 눈과 늑대 같은 얼굴 무늬! 눈밭을 달리는 걸 제일 좋아해요.',
    fur: '#7f8a9c', furShade: '#626c7d', furLight: '#a3adbd', accent: '#ffffff',
    ear: 'pointy', coat: 'smooth', tail: 'plume', legs: 'long', snout: 'normal', headFluff: 0,
    pattern: 'husky', eyeColor: '#3b9bff', socks: true,
  },
  pug: {
    name: '퍼그',
    desc: '까만 얼굴에 꼬깃꼬깃 주름, 돌돌 꼬리! 코를 골며 자는 모습도 귀여워요.',
    fur: '#e6c792', furShade: '#c9a46a', furLight: '#f5dcb0', accent: null,
    ear: 'drop', earLen: 3, coat: 'smooth', tail: 'curl', legs: 'normal', snout: 'tiny', headFluff: 0,
    pattern: 'mask', maskColor: '#3d3431', earColor: '#3d3431',
  },
  dalmatian: {
    name: '달마시안',
    desc: '하얀 털에 까만 점이 콕콕! 점무늬는 세상에 하나뿐이래요.',
    fur: '#ffffff', furShade: '#e3e0e6', furLight: '#ffffff', accent: null,
    ear: 'drop', coat: 'smooth', tail: 'whip', legs: 'long', snout: 'normal', headFluff: 0,
    pattern: 'spots', spotColor: '#2d2a2e', earColor: '#3a3538',
  },
  beagle: {
    name: '비글',
    desc: '갈색·까망·하양 세 가지 색! 킁킁 냄새 탐정이자 장난꾸러기예요.',
    fur: '#d68d47', furShade: '#b36f31', furLight: '#eaa865', accent: '#ffffff',
    ear: 'drop', earLen: 6, coat: 'smooth', tail: 'whip', legs: 'normal', snout: 'normal', headFluff: 0,
    pattern: 'saddle', saddleColor: '#3a2c25', socks: true, tailTip: true,
  },
  border_collie: {
    name: '보더콜리',
    desc: '까만 망토에 하얀 목도리! 세상에서 제일 똑똑한 양치기 강아지예요.',
    fur: '#45404a', furShade: '#302c34', furLight: '#625c68', accent: '#ffffff',
    ear: 'pointySmall', coat: 'smooth', tail: 'plume', legs: 'long', snout: 'normal', headFluff: 0,
    pattern: 'collie', socks: true, tailTip: true,
  },
  // ---------- 스페셜 캐릭터 (특별한 이름을 지어 주면 나타나요) ----------
  mini_bichon: {
    name: '미니비숑', special: true,
    desc: '다 자라도 아기만 한, 세상에서 제일 작은 구름 뭉치예요.',
    fur: '#fffdf8', furShade: '#eae1d3', furLight: '#ffffff', accent: null,
    ear: 'hidden', coat: 'curly', tail: 'plume', legs: 'normal', snout: 'short', headFluff: 3, geo: 'mini', fluffBase: 1,
  },
  big_maltese: {
    name: '빅말티', special: true,
    desc: '보통 말티즈보다 훨씬 큰, 바닥까지 찰랑이는 털의 순둥한 거인이에요.',
    fur: '#ffffff', furShade: '#e4dfe9', furLight: '#ffffff', accent: null,
    ear: 'longSilky', coat: 'silky', tail: 'plume', legs: 'long', snout: 'short', headFluff: 1, geo: 'big',
  },
  yorkie_kiriku: {
    name: '요크셔테리어', special: true,
    desc: '은빛 푸른 털과 황금빛 얼굴의 모험가 요키. 초록 리본이 트레이드마크!',
    fur: '#6d7a8e', furShade: '#566276', furLight: '#8e9bb0', accent: '#d9a05f',
    ear: 'pointy', coat: 'silky', tail: 'short', legs: 'normal', snout: 'normal', headFluff: 0, tanHead: true, topknot: '#3fb58a',
  },
  yorkie_gun: {
    name: '요크셔테리어', special: true,
    desc: '은빛 푸른 털과 황금빛 얼굴의 씩씩한 대장 요키. 파란 리본이 트레이드마크!',
    fur: '#667387', furShade: '#505c70', furLight: '#8794a9', accent: '#d39a58',
    ear: 'pointy', coat: 'silky', tail: 'short', legs: 'normal', snout: 'normal', headFluff: 0, tanHead: true, topknot: '#4f86ff',
  },
  yorkie_pichu: {
    name: '요크셔테리어', special: true,
    desc: '은빛 푸른 털과 황금빛 얼굴의 애교 막내 요키. 분홍 리본이 트레이드마크!',
    fur: '#717e92', furShade: '#5a6679', furLight: '#93a0b4', accent: '#e0a868',
    ear: 'pointySmall', coat: 'silky', tail: 'short', legs: 'normal', snout: 'short', headFluff: 0, tanHead: true, topknot: '#ff6f9c', geo: 'small',
  },
  bipoo_kiki: {
    name: '비숑 푸들', special: true,
    desc: '비숑의 몽실한 얼굴에 푸들의 곱슬 귀! 말랑한 젤리 발바닥이 매력이에요.',
    fur: '#fcf9f2', furShade: '#e8decd', furLight: '#ffffff', accent: null, earColor: '#f7f1e6',
    ear: 'longCurly', earLen: 4.5, coat: 'curly', tail: 'plume', legs: 'normal', snout: 'short', headFluff: 2,
  },
};

// 성격: decay는 시간당 수치 감소 배율, favorite은 좋아하는 돌봄(애정도 보너스)
export const PERSONALITIES = {
  sleepy: {
    name: '잠꾸러기', emoji: '💤',
    desc: '틈만 나면 꾸벅꾸벅~ 푹신한 침대를 제일 좋아해요.',
    decay: { fullness: 0.8, cleanliness: 0.8, affection: 0.8 }, favorite: 'pet', speed: 0.7, napChance: 0.35,
  },
  hyper: {
    name: '천방지축', emoji: '⚡',
    desc: '온 방을 뛰어다니는 에너자이저! 금방 꼬질꼬질해져요.',
    decay: { fullness: 1.1, cleanliness: 1.4, affection: 1.0 }, favorite: 'brush', speed: 1.6, napChance: 0.05,
  },
  foodie: {
    name: '먹보', emoji: '🍖',
    desc: '밥그릇 소리만 들려도 꼬리가 프로펠러가 돼요.',
    decay: { fullness: 1.4, cleanliness: 1.0, affection: 0.9 }, favorite: 'feed', speed: 1.0, napChance: 0.15,
  },
  sweet: {
    name: '애교쟁이', emoji: '💕',
    desc: '졸졸 따라다니며 쓰다듬어 달라고 해요.',
    decay: { fullness: 1.0, cleanliness: 1.0, affection: 1.3 }, favorite: 'pet', speed: 1.1, napChance: 0.1,
  },
  shy: {
    name: '수줍음쟁이', emoji: '🌸',
    desc: '처음엔 부끄러워하지만 친해지면 누구보다 다정해요.',
    decay: { fullness: 0.9, cleanliness: 0.9, affection: 1.1 }, favorite: 'brush', speed: 0.8, napChance: 0.2,
  },
  smart: {
    name: '똑똑이', emoji: '🎓',
    desc: '한 번 배운 건 절대 안 잊어요. 학교를 제일 좋아해요!',
    decay: { fullness: 1.0, cleanliness: 1.0, affection: 1.0 }, favorite: 'feed', speed: 1.0, napChance: 0.1,
  },
};

// 도입부 심리테스트: 각 선택지가 성격/견종 점수를 더합니다.
// 참을성이 바닥났을 때 성격마다 다르게 거절해요. act: turn(홱 돌아서기) run(도망) nap(자는 척) hide(침대로 숨기) beg(간식 조르기)
export const REFUSALS = {
  sleepy: [
    { act: 'nap', text: '쿨쿨… (자는 척)' }, { act: 'turn', text: '하암~ 졸려요…' }, { act: 'hide', text: '이불 속으로 쏙!' },
  ],
  hyper: [
    { act: 'run', text: '잡아 봐라~!' }, { act: 'run', text: '우다다다!' }, { act: 'turn', text: '나 지금 바빠!' },
  ],
  foodie: [
    { act: 'beg', text: '간식 주면 생각해 볼게…' }, { act: 'turn', text: '배고파서 기운 없어~' }, { act: 'beg', text: '쓰다듬 말고 간식!' },
  ],
  sweet: [
    { act: 'turn', text: '헤헤, 오늘은 충분해~ 💕' }, { act: 'run', text: '이따 또 해 줘!' }, { act: 'nap', text: '행복해서 졸려…' },
  ],
  shy: [
    { act: 'hide', text: '부, 부끄러워…!' }, { act: 'turn', text: '(얼굴 빨개짐)' }, { act: 'hide', text: '잠깐만 숨을래…' },
  ],
  smart: [
    { act: 'turn', text: '흠흠, 쓰다듬기는 하루 적당히!' }, { act: 'run', text: '나 공부하러 갈게 📚' }, { act: 'turn', text: '털이 다 눕잖아~' },
  ],
};

export const QUIZ = [
  {
    q: '주말 아침! 눈을 떴을 때 가장 하고 싶은 일은?',
    options: [
      { text: '이불 속에서 5분만 더… 쿨쿨', p: { sleepy: 3 }, b: { bichon: 2, maltese: 1, pug: 2 } },
      { text: '벌떡 일어나서 밖으로 뛰어나가기!', p: { hyper: 3 }, b: { corgi: 2, shiba: 1, husky: 2, dalmatian: 1 } },
      { text: '맛있는 아침밥 먹기', p: { foodie: 3 }, b: { corgi: 1, pomeranian: 1, beagle: 2 } },
      { text: '재미있는 책 읽기', p: { smart: 3 }, b: { poodle: 2, border_collie: 2 } },
    ],
  },
  {
    q: '친구들과 놀 때 나는 어떤 친구일까?',
    options: [
      { text: '먼저 다가가서 꼭 안아주는 친구', p: { sweet: 3 }, b: { maltese: 3, bichon: 1, samoyed: 2 } },
      { text: '새로운 놀이를 만드는 친구', p: { smart: 2, hyper: 1 }, b: { poodle: 1, shiba: 1, border_collie: 2, dalmatian: 1 } },
      { text: '조용히 옆에서 웃어주는 친구', p: { shy: 3 }, b: { maltese: 1, dachshund: 1, chihuahua: 1 } },
      { text: '간식을 나눠주는 친구', p: { foodie: 2, sweet: 1 }, b: { pomeranian: 2, beagle: 1, pug: 1 } },
    ],
  },
  {
    q: '마법 구름을 탈 수 있다면 어디로 갈까?',
    options: [
      { text: '솜사탕 구름 나라', p: { sweet: 1, sleepy: 1 }, b: { bichon: 3, samoyed: 1 } },
      { text: '끝없는 초록 들판', p: { hyper: 2 }, b: { corgi: 3, jindo: 2, border_collie: 1, husky: 1 } },
      { text: '반짝이는 별빛 도서관', p: { smart: 2 }, b: { poodle: 3, chihuahua: 1 } },
      { text: '단풍잎이 춤추는 숲', p: { shy: 1, hyper: 1 }, b: { shiba: 3, jindo_hwang: 2 } },
    ],
  },
  {
    q: '가장 좋아하는 간식은?',
    options: [
      { text: '폭신폭신 딸기 케이크', p: { sweet: 2 }, b: { maltese: 2, chihuahua: 1, dalmatian: 1 } },
      { text: '바삭바삭 고구마 칩', p: { foodie: 2 }, b: { shiba: 2, jindo_hwang: 3 } },
      { text: '말랑말랑 마시멜로', p: { sleepy: 2 }, b: { bichon: 2, samoyed: 2 } },
      { text: '새콤달콤 귤', p: { hyper: 1, smart: 1 }, b: { pomeranian: 3, dachshund: 1, beagle: 1 } },
    ],
  },
  {
    q: '비가 오는 날, 창밖을 보며 드는 생각은?',
    options: [
      { text: '빗소리 들으며 낮잠 자고 싶다~', p: { sleepy: 3 }, b: { maltese: 1, pug: 2 } },
      { text: '장화 신고 웅덩이에서 첨벙첨벙!', p: { hyper: 2 }, b: { corgi: 1, pomeranian: 1, dachshund: 2, dalmatian: 1 } },
      { text: '누가 우산을 같이 써줬으면…', p: { shy: 2, sweet: 1 }, b: { poodle: 1, chihuahua: 2 } },
      { text: '비는 왜 내릴까? 궁금해!', p: { smart: 3 }, b: { poodle: 1, shiba: 1, border_collie: 2 } },
    ],
  },
  {
    q: '펑펑 눈 오는 날, 제일 하고 싶은 건?',
    options: [
      { text: '눈썰매 타고 쌩쌩 달리기!', p: { hyper: 2 }, b: { husky: 3, jindo: 1 } },
      { text: '친구랑 커다란 눈사람 만들기', p: { sweet: 2 }, b: { samoyed: 3, jindo: 2 } },
      { text: '따뜻한 코코아 마시며 창밖 구경', p: { sleepy: 2, shy: 1 }, b: { pug: 3, maltese: 1 } },
      { text: '눈 위 발자국 따라 탐험하기', p: { smart: 2, hyper: 1 }, b: { beagle: 3, husky: 1 } },
    ],
  },
  {
    q: '나만의 비밀 아지트를 만든다면?',
    options: [
      { text: '땅속 굴 아지트 (쏙 들어가면 아늑해!)', p: { shy: 2, sleepy: 1 }, b: { dachshund: 3, corgi: 1 } },
      { text: '점박이 무늬 서커스 텐트', p: { hyper: 1, sweet: 1 }, b: { dalmatian: 3, pomeranian: 1 } },
      { text: '할머니댁 시골 마당', p: { sweet: 2, foodie: 1 }, b: { jindo: 3, jindo_hwang: 3 } },
      { text: '좋아하는 노래가 흐르는 작은 음악실', p: { shy: 1, smart: 1 }, b: { chihuahua: 3, husky: 1 } },
    ],
  },
];

export const TRICKS = {
  sit: { name: '앉아', stage: 0, desc: '얌전히 엉덩이를 붙여요.' },
  paw: { name: '손!', stage: 0, desc: '작은 앞발을 쏙 내밀어요.' },
  spin: { name: '빙글빙글', stage: 0, desc: '제자리에서 한 바퀴 뱅그르르~' },
  jump: { name: '점프', stage: 1, desc: '높이높이 폴짝!' },
  bow: { name: '인사', stage: 1, desc: '꾸벅~ 공손하게 인사해요.' },
  roll: { name: '데굴데굴', stage: 1, desc: '바닥을 데굴데굴 굴러요.' },
  dance: { name: '춤추기', stage: 2, desc: '두 발로 서서 신나게 춤춰요.' },
  bang: { name: '빵야!', stage: 2, desc: '빵야! 하면 쓰러지는 연기 천재.' },
  sing: { name: '노래하기', stage: 2, desc: '아우~ 멋진 노래를 불러요.' },
};

// 성장할 때 선물로 배우는 개인기
export const STAGE_GIFT_TRICK = { 1: 'jump', 2: 'dance' };
export const STARTING_TRICKS = ['sit'];

// 꾸미기 아이템: 강아지 액세서리(head/neck/face/body)와 방 가구(wallpaper/floor/deco/rug/bed/furni/toy)
// rarity: common(일반) / rare(레어) / epic(전설). shop: false면 뽑기에서만 나와요.
export const ITEMS = {
  // 강아지 액세서리 - 머리
  ribbon: { name: '분홍 리본', slot: 'head', stage: 0, price: 30, rarity: 'common' },
  sprout: { name: '새싹 핀', slot: 'head', stage: 0, price: 25, rarity: 'common' },
  strawberry: { name: '딸기 모자', slot: 'head', stage: 0, price: 50, rarity: 'common' },
  bear_hat: { name: '곰돌이 모자', slot: 'head', stage: 0, price: 60, rarity: 'common' },
  cat_ears: { name: '고양이 귀 머리띠', slot: 'head', stage: 0, price: null, rarity: 'rare', shop: false },
  bunny_ears: { name: '토끼 귀 머리띠', slot: 'head', stage: 0, price: null, rarity: 'rare', shop: false },
  flower: { name: '꽃 화관', slot: 'head', stage: 1, price: 80, rarity: 'rare' },
  straw_hat: { name: '밀짚모자', slot: 'head', stage: 1, price: 70, rarity: 'common' },
  santa: { name: '산타 모자', slot: 'head', stage: 1, price: null, rarity: 'rare', shop: false },
  wizard: { name: '마법사 모자', slot: 'head', stage: 2, price: 120, rarity: 'rare' },
  crown: { name: '왕관', slot: 'head', stage: 2, price: 150, rarity: 'epic' },
  pirate: { name: '해적 선장 모자', slot: 'head', stage: 0, price: null, rarity: 'epic', shop: false },
  halo: { name: '천사 링', slot: 'head', stage: 0, price: null, rarity: 'epic', shop: false },
  // 목
  bib: { name: '아기 턱받이', slot: 'neck', stage: 0, price: 20, rarity: 'common' },
  bell: { name: '방울 목걸이', slot: 'neck', stage: 0, price: 35, rarity: 'common' },
  scarf: { name: '파랑 목도리', slot: 'neck', stage: 0, price: 45, rarity: 'common' },
  bandana: { name: '빨간 반다나', slot: 'neck', stage: 1, price: 40, rarity: 'common' },
  pearl: { name: '진주 목걸이', slot: 'neck', stage: 0, price: null, rarity: 'rare', shop: false },
  bowtie: { name: '나비넥타이', slot: 'neck', stage: 2, price: 60, rarity: 'rare' },
  medal: { name: '금메달', slot: 'neck', stage: 0, price: null, rarity: 'epic', shop: false },
  // 얼굴
  // 옷 (몸)
  body_stripe: { name: '줄무늬 티셔츠', slot: 'body', stage: 0, price: 40, rarity: 'common' },
  body_hoodie: { name: '딸기우유 후드티', slot: 'body', stage: 0, price: 55, rarity: 'common' },
  body_raincoat: { name: '노란 우비', slot: 'body', stage: 0, price: 50, rarity: 'common' },
  body_overall: { name: '청 멜빵바지', slot: 'body', stage: 0, price: 60, rarity: 'common' },
  body_sweater: { name: '눈꽃 스웨터', slot: 'body', stage: 0, price: 65, rarity: 'common' },
  body_dress: { name: '꽃무늬 원피스', slot: 'body', stage: 0, price: 70, rarity: 'rare' },
  body_tutu: { name: '발레 튜튜', slot: 'body', stage: 0, price: 80, rarity: 'rare' },
  body_hanbok: { name: '색동 한복', slot: 'body', stage: 0, price: 100, rarity: 'rare' },
  body_tuxedo: { name: '멋쟁이 턱시도', slot: 'body', stage: 1, price: 110, rarity: 'rare' },
  body_princess: { name: '공주님 드레스', slot: 'body', stage: 1, price: 150, rarity: 'epic' },
  // 코스튬 (몸)
  body_bee: { name: '꿀벌 코스튬', slot: 'body', stage: 0, price: 90, rarity: 'rare' },
  body_dino: { name: '공룡 코스튬', slot: 'body', stage: 0, price: 120, rarity: 'rare' },
  body_ladybug: { name: '무당벌레 코스튬', slot: 'body', stage: 0, price: null, rarity: 'rare', shop: false },
  body_shark: { name: '아기 상어 코스튬', slot: 'body', stage: 0, price: null, rarity: 'rare', shop: false },
  body_hero: { name: '슈퍼히어로 망토', slot: 'body', stage: 0, price: null, rarity: 'epic', shop: false },
  body_angel: { name: '천사 날개 옷', slot: 'body', stage: 0, price: null, rarity: 'epic', shop: false },
  body_santa: { name: '산타 옷', slot: 'body', stage: 0, price: null, rarity: 'rare', shop: false },
  body_witch: { name: '꼬마 마녀 망토', slot: 'body', stage: 0, price: null, rarity: 'epic', shop: false },
  // 🎃 할로윈 한정 (할로윈 기간에만 상점에 나와요. 산 옷은 계속 가져요)
  hw_pumpkin_hat: { name: '호박 모자', slot: 'head', stage: 0, price: 50, rarity: 'rare', gacha: false, season: 'halloween', theme: 'halloween' },
  hw_witch_hat: { name: '마녀 모자', slot: 'head', stage: 0, price: 70, rarity: 'rare', gacha: false, season: 'halloween', theme: 'halloween' },
  hw_bat_bow: { name: '박쥐 나비넥타이', slot: 'neck', stage: 0, price: 40, rarity: 'common', gacha: false, season: 'halloween', theme: 'halloween' },
  hw_ghost: { name: '꼬마 유령 옷', slot: 'body', stage: 0, price: 80, rarity: 'rare', gacha: false, season: 'halloween', theme: 'halloween' },
  hw_pumpkin_suit: { name: '호박 옷', slot: 'body', stage: 0, price: 90, rarity: 'rare', gacha: false, season: 'halloween', theme: 'halloween' },
  hw_vampire: { name: '드라큘라 망토', slot: 'body', stage: 0, price: 110, rarity: 'epic', gacha: false, season: 'halloween', theme: 'halloween' },
  hw_skeleton: { name: '뼈다귀 해골 옷', slot: 'body', stage: 0, price: 90, rarity: 'rare', gacha: false, season: 'halloween', theme: 'halloween' },
  hw_bat: { name: '박쥐 옷', slot: 'body', stage: 0, price: 100, rarity: 'epic', gacha: false, season: 'halloween', theme: 'halloween' },
  // 🎄 크리스마스 한정 (12월에만 상점에 나와요. 산 옷은 계속 가져요)
  xm_santa_hat: { name: '산타 모자', slot: 'head', stage: 0, price: 50, rarity: 'rare', gacha: false, season: 'christmas', theme: 'christmas' },
  xm_antlers: { name: '루돌프 뿔 머리띠', slot: 'head', stage: 0, price: 60, rarity: 'rare', gacha: false, season: 'christmas', theme: 'christmas' },
  xm_holly: { name: '호랑가시 목걸이', slot: 'neck', stage: 0, price: 40, rarity: 'common', gacha: false, season: 'christmas', theme: 'christmas' },
  xm_bell: { name: '징글벨 목걸이', slot: 'neck', stage: 0, price: 45, rarity: 'common', gacha: false, season: 'christmas', theme: 'christmas' },
  xm_elf: { name: '꼬마 요정 옷', slot: 'body', stage: 0, price: 90, rarity: 'rare', gacha: false, season: 'christmas', theme: 'christmas' },
  xm_tree: { name: '크리스마스트리 옷', slot: 'body', stage: 0, price: 110, rarity: 'epic', gacha: false, season: 'christmas', theme: 'christmas' },
  xm_rudolph: { name: '루돌프 옷', slot: 'body', stage: 0, price: 100, rarity: 'epic', gacha: false, season: 'christmas', theme: 'christmas' },
  xm_snowman: { name: '눈사람 옷', slot: 'body', stage: 0, price: 80, rarity: 'rare', gacha: false, season: 'christmas', theme: 'christmas' },
  xm_sweater: { name: '크리스마스 스웨터', slot: 'body', stage: 0, price: 70, rarity: 'common', gacha: false, season: 'christmas', theme: 'christmas' },
  // 방 가구 - 벽지
  wall_wood: { name: '포근한 나무 벽', slot: 'wallpaper', stage: 0, price: 0, rarity: 'common', shop: false, gacha: false },
  wall_pink: { name: '딸기우유 벽지', slot: 'wallpaper', stage: 0, price: 60, rarity: 'common' },
  wall_mint: { name: '민트 줄무늬 벽지', slot: 'wallpaper', stage: 0, price: 60, rarity: 'common' },
  wall_candy: { name: '사탕 줄무늬 벽지', slot: 'wallpaper', stage: 0, price: 70, rarity: 'common' },
  wall_night: { name: '별밤 벽지', slot: 'wallpaper', stage: 0, price: 100, rarity: 'rare' },
  wall_sky: { name: '구름 하늘 벽지', slot: 'wallpaper', stage: 0, price: null, rarity: 'rare', shop: false },
  wall_forest: { name: '숲속 오두막 벽지', slot: 'wallpaper', stage: 0, price: null, rarity: 'epic', shop: false },
  wall_brick: { name: '빨간 벽돌 벽', slot: 'wallpaper', stage: 0, price: 70, rarity: 'common' },
  wall_lemon: { name: '레몬 도트 벽지', slot: 'wallpaper', stage: 0, price: 60, rarity: 'common' },
  wall_ocean: { name: '바닷속 벽지', slot: 'wallpaper', stage: 0, price: 110, rarity: 'rare' },
  wall_heart: { name: '하트 뿅뿅 벽지', slot: 'wallpaper', stage: 0, price: null, rarity: 'rare', shop: false },
  // 바닥
  floor_wood: { name: '나무 마루', slot: 'floor', stage: 0, price: 0, rarity: 'common', shop: false, gacha: false },
  floor_tile: { name: '파스텔 체크 타일', slot: 'floor', stage: 0, price: 50, rarity: 'common' },
  floor_pink: { name: '폭신 분홍 카펫', slot: 'floor', stage: 0, price: 60, rarity: 'common' },
  floor_marble: { name: '반짝 대리석', slot: 'floor', stage: 0, price: 90, rarity: 'rare' },
  floor_grass: { name: '잔디 마당', slot: 'floor', stage: 0, price: 70, rarity: 'common' },
  floor_candy: { name: '사탕 줄무늬 바닥', slot: 'floor', stage: 0, price: 80, rarity: 'rare' },
  floor_star: { name: '별빛 바닥', slot: 'floor', stage: 0, price: null, rarity: 'rare', shop: false },
  floor_cloud: { name: '구름 바닥', slot: 'floor', stage: 0, price: null, rarity: 'epic', shop: false },
  // 벽 장식
  deco_frame: { name: '발바닥 액자', slot: 'deco', stage: 0, price: 0, rarity: 'common', shop: false, gacha: false },
  deco_bunting: { name: '알록달록 가랜드', slot: 'deco', stage: 0, price: 35, rarity: 'common' },
  deco_clock: { name: '뻐꾸기 시계', slot: 'deco', stage: 0, price: 50, rarity: 'common' },
  deco_poster: { name: '멍뭉 포스터', slot: 'deco', stage: 0, price: 40, rarity: 'common' },
  deco_lights: { name: '반짝 꼬마전구', slot: 'deco', stage: 0, price: 70, rarity: 'rare' },
  deco_neon: { name: '하트 네온사인', slot: 'deco', stage: 0, price: null, rarity: 'rare', shop: false },
  deco_medals: { name: '트로피 선반', slot: 'deco', stage: 0, price: null, rarity: 'epic', shop: false },
  // 러그
  rug_round: { name: '분홍 동그라미 러그', slot: 'rug', stage: 0, price: 40, rarity: 'common' },
  rug_check: { name: '체크무늬 러그', slot: 'rug', stage: 0, price: 45, rarity: 'common' },
  rug_grass: { name: '잔디 매트', slot: 'rug', stage: 0, price: 50, rarity: 'common' },
  rug_rainbow: { name: '무지개 러그', slot: 'rug', stage: 0, price: 90, rarity: 'rare' },
  rug_star: { name: '별님 러그', slot: 'rug', stage: 0, price: null, rarity: 'rare', shop: false },
  rug_heart: { name: '하트 러그', slot: 'rug', stage: 0, price: 55, rarity: 'common' },
  rug_paw: { name: '발바닥 러그', slot: 'rug', stage: 0, price: 50, rarity: 'common' },
  rug_ocean: { name: '파도 러그', slot: 'rug', stage: 0, price: null, rarity: 'rare', shop: false },
  // 침대
  bed_basket: { name: '바구니 침대', slot: 'bed', stage: 0, price: 0, rarity: 'common', shop: false, gacha: false },
  bed_cloud: { name: '구름 침대', slot: 'bed', stage: 0, price: 80, rarity: 'rare' },
  bed_house: { name: '빨간 지붕 집', slot: 'bed', stage: 0, price: 120, rarity: 'rare' },
  bed_tent: { name: '캠핑 텐트', slot: 'bed', stage: 0, price: null, rarity: 'rare', shop: false },
  bed_castle: { name: '공주님 성 침대', slot: 'bed', stage: 0, price: null, rarity: 'epic', shop: false },
  bed_cushion: { name: '동글 방석', slot: 'bed', stage: 0, price: 45, rarity: 'common' },
  bed_car: { name: '자동차 침대', slot: 'bed', stage: 0, price: 110, rarity: 'rare' },
  bed_shell: { name: '조개 침대', slot: 'bed', stage: 0, price: null, rarity: 'epic', shop: false },
  // 큰 가구 (벽 앞)
  furni_sofa: { name: '말랑 소파', slot: 'furni', stage: 0, price: 80, rarity: 'common' },
  furni_bookcase: { name: '책장', slot: 'furni', stage: 0, price: 70, rarity: 'common' },
  furni_lamp: { name: '스탠드 조명', slot: 'furni', stage: 0, price: 50, rarity: 'common' },
  furni_plant: { name: '커다란 화분', slot: 'furni', stage: 0, price: 45, rarity: 'common' },
  furni_piano: { name: '장난감 피아노', slot: 'furni', stage: 0, price: 120, rarity: 'rare' },
  furni_fishtank: { name: '물고기 어항', slot: 'furni', stage: 0, price: 100, rarity: 'rare' },
  furni_wardrobe: { name: '공주님 옷장', slot: 'furni', stage: 0, price: null, rarity: 'rare', shop: false },
  furni_arcade: { name: '멍뭉 오락기', slot: 'furni', stage: 0, price: null, rarity: 'epic', shop: false },
  // 장난감
  toy_ball: { name: '통통 공', slot: 'toy', stage: 0, price: 20, rarity: 'common' },
  toy_bone: { name: '뼈다귀 인형', slot: 'toy', stage: 0, price: 30, rarity: 'common' },
  toy_duck: { name: '꽥꽥 오리', slot: 'toy', stage: 0, price: 35, rarity: 'common' },
  toy_bear: { name: '곰돌이 인형', slot: 'toy', stage: 0, price: 60, rarity: 'rare' },
  toy_cactus: { name: '선인장 화분', slot: 'toy', stage: 0, price: null, rarity: 'common', shop: false },
  clover: { name: '네잎클로버 핀', slot: 'head', stage: 0, price: null, rarity: 'rare', shop: false, gacha: false, reward: true },
  toy_rocket: { name: '우주 로켓', slot: 'toy', stage: 0, price: null, rarity: 'epic', shop: false },
  toy_blocks: { name: '쌓기 블록', slot: 'toy', stage: 0, price: 30, rarity: 'common' },
  toy_yarn: { name: '털실 공', slot: 'toy', stage: 0, price: 25, rarity: 'common' },
  toy_dino: { name: '공룡 인형', slot: 'toy', stage: 0, price: 55, rarity: 'rare' },
  toy_robot: { name: '꼬마 로봇', slot: 'toy', stage: 0, price: null, rarity: 'rare', shop: false },
  // 훈련 마스터 자격증 선물 (상점·뽑기·거래 없음)
  tr_grad_cap: { name: '졸업 학사모', slot: 'head', stage: 0, price: null, rarity: 'epic', shop: false, gacha: false, reward: true },
  tr_headband: { name: '챔피언 머리띠', slot: 'head', stage: 0, price: null, rarity: 'epic', shop: false, gacha: false, reward: true },
  tr_detective_hat: { name: '명탐정 모자', slot: 'head', stage: 0, price: null, rarity: 'epic', shop: false, gacha: false, reward: true },
  tr_star_crown: { name: '런웨이 별 왕관', slot: 'head', stage: 0, price: null, rarity: 'epic', shop: false, gacha: false, reward: true },
  tr_heart_scarf: { name: '마음 하트 스카프', slot: 'neck', stage: 0, price: null, rarity: 'epic', shop: false, gacha: false, reward: true },
  tr_rainbow_medal: { name: '무지개 만능 메달', slot: 'neck', stage: 0, price: null, rarity: 'epic', shop: false, gacha: false, reward: true },
  bd_party_hat: { name: '생일 고깔모자', slot: 'head', stage: 0, price: null, rarity: 'epic', shop: false, gacha: false, reward: true },
  // 스페셜 친구 전용 소품 (스페셜이 되면 선물로 받아요, 상점·뽑기·거래 없음)
  sp_cloud_pin: { name: '뭉치의 구름 머리핀', slot: 'head', stage: 0, price: null, rarity: 'epic', shop: false, gacha: false, reward: true, special: 'mungchi' },
  sp_heart_locket: { name: '뽀식이의 왕하트 목걸이', slot: 'neck', stage: 0, price: null, rarity: 'epic', shop: false, gacha: false, reward: true, special: 'bbosik' },
  sp_explorer_hat: { name: '키리쿠의 탐험가 모자', slot: 'head', stage: 0, price: null, rarity: 'epic', shop: false, gacha: false, reward: true, special: 'kiriku' },
  sp_captain_cap: { name: '건의 대장 모자', slot: 'head', stage: 0, price: null, rarity: 'epic', shop: false, gacha: false, reward: true, special: 'gun' },
  sp_propeller_hat: { name: '피츄의 프로펠러 모자', slot: 'head', stage: 0, price: null, rarity: 'epic', shop: false, gacha: false, reward: true, special: 'pichu' },
  sp_jelly_pin: { name: '키키의 젤리 발바닥 머리핀', slot: 'head', stage: 0, price: null, rarity: 'epic', shop: false, gacha: false, reward: true, special: 'kiki' },
};

export const RARITY = {
  common: { name: '일반', weight: 70, refund: 5, color: '#8fb0c8' },
  rare: { name: '레어', weight: 25, refund: 15, color: '#b07cff' },
  epic: { name: '전설', weight: 5, refund: 40, color: '#ffb000' },
};

// 캡슐 뽑기 (현금 결제 없이 게임 코인으로만)
export const GACHA = {
  price: 30,
  freePerDay: 1,
  // 천장: 이만큼 뽑는 동안 안 나오면 꼭 나와요 (10번째에 레어 이상, 30번째에 전설)
  pity: { rare: 10, epic: 30 },
  // 이미 가진 아이템은 나오지 않아요 (모두 모으면 뽑기 기계가 쉬어요)
  seriesGift: { coins: 100, hearts: 3 }, // 이달의 시리즈를 다 모으면
};

// 🙅 그만 쓰는 아이템: 갖고 있던 친구에게는 우편으로 대신 선물을 보내요 (server/db.js retireItems)
// 안경은 강아지 그림(옆·3/4 모습)에 자연스럽게 씌우기 어려워서 1.0에서 뺐어요
export const RETIRED_ITEMS = {
  round_glasses: { name: '동그란 안경', coins: 40 },
  heart_glasses: { name: '하트 안경', coins: 80 },
  star_glasses: { name: '별 안경', coins: 60 },
  sunglasses: { name: '선글라스', coins: 80 },
  tr_star_shades: { name: '런웨이 별 선글라스', item: 'tr_star_crown' },
};

// 🎁 이달의 시리즈 뽑기 기계: 테마 하나만 모아요 (기본 기계에는 모든 아이템이 그대로 있어요)
export const GACHA_SERIES = {
  night: { name: '별밤·구름', emoji: '🌙', items: ['halo', 'wall_night', 'wall_sky', 'floor_star', 'floor_cloud', 'rug_star', 'rug_rainbow', 'deco_lights', 'bed_cloud', 'toy_rocket', 'body_angel'] },
  royal: { name: '공주·왕자', emoji: '👑', items: ['crown', 'body_princess', 'bed_castle', 'furni_wardrobe', 'body_tuxedo', 'bowtie', 'body_tutu', 'floor_marble', 'deco_neon', 'wall_heart', 'rug_heart', 'floor_pink', 'rug_round', 'furni_piano', 'body_hanbok'] },
  flower: { name: '꽃·과일', emoji: '🌸', items: ['ribbon', 'sprout', 'strawberry', 'flower', 'straw_hat', 'body_hoodie', 'body_dress', 'wall_pink', 'wall_lemon', 'floor_grass', 'rug_grass', 'furni_plant', 'toy_cactus', 'body_bee', 'body_ladybug', 'wall_forest'] },
  costume: { name: '코스튬 놀이', emoji: '🦖', items: ['cat_ears', 'bunny_ears', 'wizard', 'body_dino', 'body_hero', 'body_witch', 'toy_dino', 'toy_robot', 'furni_arcade', 'bed_car', 'deco_poster', 'wall_candy', 'floor_candy', 'body_overall', 'deco_bunting'] },
  ocean: { name: '바닷속', emoji: '🌊', items: ['pirate', 'pearl', 'body_shark', 'body_raincoat', 'wall_ocean', 'rug_ocean', 'bed_shell', 'furni_fishtank', 'toy_duck', 'bandana', 'body_stripe'] },
  cozy: { name: '포근한 겨울집', emoji: '🏡', items: ['bear_hat', 'bib', 'bell', 'santa', 'body_santa', 'body_sweater', 'scarf', 'rug_check', 'rug_paw', 'floor_tile', 'furni_sofa', 'furni_bookcase', 'furni_lamp', 'deco_clock', 'bed_cushion', 'bed_house', 'bed_tent', 'toy_ball', 'toy_bone', 'toy_bear', 'toy_blocks', 'toy_yarn', 'wall_brick', 'wall_mint', 'deco_medals', 'medal'] },
};
// 달마다 바뀌는 시리즈 (한국 시간 기준 1월~12월)
export const GACHA_SERIES_MONTHS = ['night', 'royal', 'flower', 'costume', 'ocean', 'cozy', 'ocean', 'night', 'royal', 'costume', 'flower', 'cozy'];

export const DOG_SLOTS = ['head', 'neck', 'face', 'body'];
export const ROOM_SLOTS = ['wallpaper', 'floor', 'deco', 'rug', 'bed', 'furni', 'toy'];
export const REQUIRED_ROOM_SLOTS = ['wallpaper', 'floor', 'bed']; // 꼭 하나는 있어야 해요
export const DEFAULT_OWNED = ['wall_wood', 'bed_basket', 'floor_wood', 'deco_frame'];
export const DEFAULT_ROOM = { wallpaper: 'wall_wood', floor: 'floor_wood', deco: 'deco_frame', rug: null, bed: 'bed_basket', furni: null, toy: null };

// 멍뭉 학교 코스 (minutes: 실제 시간 기준)
export const SCHOOL_COURSES = {
  snack: { name: '간식 수업', minutes: 10, coins: 5, exp: 8, trickChance: 0.2, desc: '잠깐 다녀오는 짧은 수업! 간식 예절을 배워요.' },
  walk: { name: '산책 수업', minutes: 30, coins: 15, exp: 20, trickChance: 0.5, desc: '동네 한 바퀴! 친구들과 함께 걸어요.' },
  play: { name: '놀이 수업', minutes: 60, coins: 30, exp: 40, trickChance: 0.8, desc: '공놀이, 숨바꼭질! 신나게 놀아요.' },
  manner: { name: '예절 수업', minutes: 180, coins: 80, exp: 100, trickChance: 1.0, desc: '선생님께 새로운 개인기를 꼭 배워와요.' },
};

export const REPORT_SUBJECTS = ['친구 사귀기', '집중력', '달리기', '간식 예절'];

// 알림장 선생님 한마디 (성격별)
export const TEACHER_COMMENTS = {
  sleepy: [
    '오늘은 낮잠 시간에 제일 먼저 잠들었어요. 코 고는 소리가 너무 귀여웠답니다!',
    '수업 중에 살짝 졸았지만, 깨어나서는 누구보다 열심히 했어요.',
    '햇살 드는 창가 자리를 찜했어요. 다음엔 조금만 덜 졸기로 약속했답니다.',
  ],
  hyper: [
    '운동장을 스무 바퀴나 뛰었어요! 에너지가 넘치는 하루였답니다.',
    '친구들에게 달리기 시합을 신청했어요. 모두 신났어요!',
    '신나게 놀다가 흙탕물에 퐁당! 그래도 웃는 얼굴이 최고였어요.',
  ],
  foodie: [
    '간식 시간에 제일 반짝이는 눈이었어요. 예절도 잘 지켰답니다!',
    '점심을 싹싹 비웠어요. 친구에게 간식을 나눠주기도 했어요.',
    '간식 냄새를 맡고 제일 먼저 달려왔어요. 코가 정말 좋아요!',
  ],
  sweet: [
    '선생님 무릎에 쏙 올라와서 애교를 부렸어요. 모두의 인기 스타!',
    '새로 온 친구에게 먼저 꼬리를 흔들어 줬어요. 정말 다정해요.',
    '오늘 받은 쓰다듬기가 백 번은 넘을 거예요!',
  ],
  shy: [
    '처음엔 구석에 숨어 있었지만, 금방 친구와 함께 놀았어요. 용기 최고!',
    '작은 목소리로 "멍" 하고 대답했어요. 한 걸음 성장했어요.',
    '조용히 친구 옆을 지켜주는 멋진 모습을 보여줬어요.',
  ],
  smart: [
    '새로운 개인기를 한 번에 따라 했어요! 선생님도 깜짝 놀랐답니다.',
    '친구들에게 앉아! 를 가르쳐 주는 꼬마 선생님이었어요.',
    '퍼즐 장난감을 제일 먼저 풀었어요. 반짝반짝 똑똑이!',
  ],
};

// 함께 등교 (훈련 수업): 선생님 명령에 맞춰 버튼을 눌러 강아지를 훈련해요.
export const TRAINING = {
  rounds: 10,
  targetRounds: 3, // 한 번 수업에서 배울 개인기가 나오는 횟수
  learnHits: 3, // 배울 개인기를 이만큼 성공하면 바로 배워요 (여러 번에 나눠도 돼요)
  minSeconds: 10,
  dailyLimit: 15,
  coinsPerCorrect: 1,
  expPerCorrect: 3,
};

// ---------- 훈련 수업 5과목 (재능 하나씩) ----------
// 과목 Lv은 수업을 할수록 올라요 (만점이면 조금 더). Lv 3·5에 자격증 시험이 열려요.
export const TRAIN_COURSES = {
  command: {
    name: '명령 훈련', talent: 'smart', emoji: '🎓', rounds: 10,
    desc: '선생님 말에 맞는 개인기를 톡! 새 개인기도 여기서 배워요.',
    teacher: { name: '푸들 선생님', breed: 'poodle', equip: { head: 'tr_grad_cap', neck: 'bowtie' } },
    master: { item: 'tr_grad_cap', title: 'tr_command' },
  },
  agility: {
    name: '어질리티 코스', talent: 'strong', emoji: '🏃', rounds: 10,
    desc: '허들은 점프, 터널은 엎드려, 지그재그 막대는 요리조리! 장애물에 맞는 버튼을 눌러요.',
    teacher: { name: '시바 코치', breed: 'shiba', equip: { neck: 'bandana' } },
    master: { item: 'tr_headband', title: 'tr_agility' },
  },
  nose: {
    name: '노즈워크', talent: 'curious', emoji: '👃', rounds: 6,
    desc: '컵 속에 숨은 간식을 잘 보고, 컵이 섞인 다음 찾아요. 킁킁!',
    teacher: { name: '코기 탐정', breed: 'corgi', equip: { head: 'tr_detective_hat' } },
    master: { item: 'tr_detective_hat', title: 'tr_nose' },
  },
  walk: {
    name: '워킹 & 포즈', talent: 'charm', emoji: '💃', rounds: 12,
    desc: '음악에 맞춰 발자국이 동그라미에 닿을 때 톡! 멋진 런웨이 워킹을 해요.',
    teacher: { name: '포메 디자이너', breed: 'pomeranian', equip: { head: 'flower' } },
    master: { item: 'tr_star_crown', title: 'tr_walk' },
  },
  bond: {
    name: '교감 수업', talent: 'kind', emoji: '💗', rounds: 8,
    desc: '강아지가 좋아하는 곳을 찾아 쓰다듬고, "기다려… 먹어!"를 연습해요.',
    teacher: { name: '말티 선생님', breed: 'maltese', equip: { head: 'ribbon' } },
    master: { item: 'tr_heart_scarf', title: 'tr_bond' },
  },
};
export const TRAIN_LEVEL = {
  xp: [0, 3, 8, 15, 25], // 과목 Lv 1~5에 필요한 누적 수업 점수 (수업 1번 = 1, 만점 +1)
  exams: { 3: 'basic', 5: 'master' }, // 이 Lv이 되면 시험이 열려요
  pass: 0.8, // 시험 통과: 80% 이상
  recommendBoost: 1.5, // 오늘의 추천 과목
  perfectCoins: 5, // 만점 보너스
  allMasterItem: 'tr_rainbow_medal', // 다섯 과목 모두 마스터
};
export const CERTS = { basic: { name: '초급 자격증', emoji: '🥉' }, master: { name: '마스터 자격증', emoji: '🏆' } };

// ---------- 🏫 새 멍뭉 학교 (새 앱): 오늘의 시간표 + 과목마다 30~45초 미니게임 ----------
// 예전 "학교 보내기"(시간 동안 집을 비움)와 훈련 5과목을 하나로 합쳤어요.
// - 아무 과목이나 언제든 들을 수 있어요 (하루 수업 횟수는 예전 훈련과 합쳐서 dailyLimit)
// - 오늘의 시간표 과목은 보상 1.5배, 시간표 4교시를 다 들으면 하교 보너스와 알림장
// - 점수(0~100) → 도장: 참 잘했어요 / 잘했어요 / 힘내요
export const SCHOOL = {
  periods: 4,
  dailyLimit: 15,
  minSeconds: 12, // 이보다 짧은 수업은 점수를 인정하지 않아요
  fullSeconds: 30, // 100점은 적어도 이만큼 놀아야 나와요 (점수 상한 = 논 시간 비율)
  stamps: [
    { min: 0, id: 'try', name: '힘내요' },
    { min: 60, id: 'good', name: '잘했어요' },
    { min: 85, id: 'great', name: '참 잘했어요' },
  ],
  coinsPer10: 1,
  expPer10: 3,
  timetableBoost: 1.5,
  greatCoins: 5, // 참 잘했어요 보너스
  dayCoins: 20, // 시간표 4교시를 다 들으면
  learnCap: 3, // 수업 한 번에 오르는 개인기 배우기 진행 (최대)
  xp: [0, 3, 8, 15, 25], // 과목 Lv 1~5 (수업 1번 = 1, 참 잘했어요 +1)
};
// open: 지금 들을 수 있는 과목 (하나씩 열어요). talent: 수업을 하면 자라는 재능
export const SCHOOL_SUBJECTS = {
  music: {
    name: '음악', emoji: '🎵', talent: 'charm', game: '개인기 댄스 리듬', open: true,
    desc: '음악에 맞춰 내려오는 개인기 음표를 톡! 금색 음표를 맞히면 새 개인기를 배워요.',
    teacher: { name: '푸들 선생님', breed: 'poodle' },
  },
  lunch: {
    name: '급식', emoji: '🥪', talent: 'kind', game: '기다려… 먹어!', open: false,
    desc: '"먹어!" 할 때까지 꾹 참았다가 빨리 톡! 속임수에 넘어가면 안 돼요.',
    teacher: { name: '말티 선생님', breed: 'maltese' },
  },
  math: {
    name: '수학', emoji: '🔢', talent: 'smart', game: '간식 많은 쪽!', open: false,
    desc: '간식이 더 많은 그릇을 빨리 골라요. 갈수록 세기·더하기도 나와요.',
    teacher: { name: '보더콜리 선생님', breed: 'border_collie' },
  },
  pe: {
    name: '체육', emoji: '🏃', talent: 'strong', game: '피구 피하기', open: false,
    desc: '날아오는 공을 좌우로 쓱 피해요. 공이 점점 많아져요!',
    teacher: { name: '시바 코치', breed: 'shiba' },
  },
  science: {
    name: '과학', emoji: '🔬', talent: 'curious', game: '뜰까? 가라앉을까?', open: false,
    desc: '물건을 물 위(뜬다)나 아래(가라앉는다)로 밀어요.',
    teacher: { name: '코기 박사님', breed: 'corgi' },
  },
  clean: {
    name: '청소 시간', emoji: '🧹', talent: 'kind', game: '반짝반짝 닦기', open: false,
    desc: '교실 얼룩을 문질러 지우고 장난감을 상자에 넣어요.',
    teacher: { name: '포메 선생님', breed: 'pomeranian' },
  },
};

// 조퇴했을 때 선생님 한마디
export const EARLY_COMMENTS = [
  '오늘은 보호자님이 일찍 데리러 오셨어요. 다음엔 끝까지 함께해요!',
  '수업 중간에 집에 갔어요. 친구들이 벌써 보고 싶어 했답니다.',
  '짧았지만 즐거운 시간이었어요. 또 만나요!',
];

// 강아지끼리 친밀도 단계 (같은 방에서 놀수록 올라가요)
export const BOND_LEVELS = [
  { min: 0, name: '처음 만난 사이' },
  { min: 10, name: '아는 사이' },
  { min: 30, name: '친한 친구' },
  { min: 60, name: '단짝' },
  { min: 100, name: '영혼의 단짝' },
];

export const BOND_RULES = {
  together: 1, // 같은 방에 1분 함께 있을 때
  pet: 1, // 친구 강아지를 쓰다듬을 때
  play: 2, // 같이 놀기
  petGapMs: 10_000,
  playGapMs: 20_000,
  help: 3, // 디펜스에서 친구 강아지를 불러서 이겼을 때
  dailyCap: 30,
};

// 친구와 실시간 미니게임: 간식 파티 (같은 방에서 30초 동안 간식 먼저 먹기)
export const PARTY = {
  seconds: 30,
  spawnMs: 600,
  treatLifeMs: 6000,
  grabRadius: 0.16, // 바닥 크기를 1로 봤을 때 간식을 먹을 수 있는 거리
  maxCoins: 10,
  winnerBonus: 5,
  dailyCoinCap: 60,
};

// 멍뭉 놀이터 (공개 광장)
export const PLAZA = {
  cap: 20, // 한 놀이터(채널)에 들어갈 수 있는 강아지 수
  worldW: 480,
  worldH: 360,
  speed: 62, // 초당 이동 거리 (월드 픽셀)
  posHz: 10,
  reportBanThreshold: 3, // 서로 다른 친구 3명에게 신고받으면
  banHours: 24, // 하루 동안 놀이터에 못 들어와요
};

// 놀이터 곳곳의 놀이 장소
export const PLAZA_SPOTS = {
  fountain: { name: '분수대', x: 240, y: 176 },
  tag: { name: '술래잡기 마당', x: 392, y: 76, w: 120, h: 96 },
  ribbon: { name: '대왕 선물 상자', x: 104, y: 250, game: 'ribbon' },
  jumprope: { name: '줄넘기 터', x: 150, y: 298, game: 'jumprope' },
  cushion: { name: '쿠션 탑 놀이터', x: 318, y: 212, game: 'cushion' },
  bakery: { name: '멍뭉 간식 공장', x: 420, y: 212, game: 'bakery' },
  tidy: { name: '장난감 방', x: 184, y: 104, game: 'tidy' },
  sand: { name: '보물 모래밭', x: 91, y: 119, w: 68, h: 38 },
  soccer: { name: '멍멍 축구장', x: 380, y: 280, w: 160, h: 88 },
  stage: { name: '멍뭉 패션쇼 무대', x: 290, y: 96, w: 64, h: 40 },
};

// 멍뭉 패션쇼: 주제에 맞춰 꾸미고 무대에 올라요. 보는 친구들은 정해진 응원(하트·별·반짝)만 보내요.
export const FASHION = {
  minPlayers: 2,
  maxPlayers: 6,
  countdownMs: 8000,
  dressMs: 45000, // 옷 갈아입는 시간
  walkMs: 7000, // 한 명이 무대에 서 있는 시간
  votesPerWalk: 3, // 한 친구에게 보낼 수 있는 응원 수
  coins: { join: 6, star: 12 },
  dailyCoins: 45,
  reactions: { heart: '하트', star: '별', sparkle: '반짝' },
  themes: [
    { key: 'picnic', name: '소풍 가는 날 🧺' }, { key: 'party', name: '반짝반짝 파티 🎉' },
    { key: 'winter', name: '겨울 눈사람 ⛄' }, { key: 'sea', name: '바다 여행 🏖️' },
    { key: 'royal', name: '왕자님·공주님 👑' }, { key: 'school', name: '학교 가는 날 🎒' },
    { key: 'flower', name: '꽃밭 산책 🌸' }, { key: 'space', name: '우주 탐험 🚀' },
    { key: 'rain', name: '비 오는 날 ☔' }, { key: 'sports', name: '운동회 날 🏅' },
    { key: 'chef', name: '꼬마 요리사 🍳' }, { key: 'pirate', name: '해적 모험 🏴‍☠️' },
    { key: 'idol', name: '반짝 아이돌 무대 🎤' }, { key: 'jungle', name: '정글 탐험 🌴' },
    { key: 'halloween', name: '할로윈 파티 🎃', season: 'halloween' }, // 할로윈 기간에만 나와요
    { key: 'christmas', name: '메리 크리스마스 🎄', season: 'christmas' }, // 12월에만 나와요
  ],
  noRepeat: 6, // 최근에 나온 주제는 한동안 다시 안 나와요
  seasonChance: 0.4, // 계절 주제가 열려 있으면 이 확률로 먼저 나와요
  themeBonus: 1, // 주제에 맞는 무대 의상 하나마다 응원 +1
  themeBonusMax: 2,
};

// 패션쇼 의상실: 무대에서만 빌려 입는 옷·소품 (가질 수 없고, 쇼가 끝나면 원래 옷으로 돌아와요)
export const SHOW_WARDROBE = {
  sw_picnic_hat: { name: '체크무늬 벙거지', slot: 'head', theme: 'picnic' },
  sw_party_hat: { name: '고깔 파티 모자', slot: 'head', theme: 'party' },
  sw_party_mask: { name: '반짝 파티 가면', slot: 'face', theme: 'party' },
  sw_pompom: { name: '방울 털모자', slot: 'head', theme: 'winter' },
  sw_muffler: { name: '줄무늬 긴 목도리', slot: 'neck', theme: 'winter' },
  sw_sailor: { name: '세일러 모자', slot: 'head', theme: 'sea' },
  sw_lei: { name: '하와이 꽃목걸이', slot: 'neck', theme: 'sea' },
  sw_goggles: { name: '물안경', slot: 'face', theme: 'sea' },
  sw_tiara: { name: '보석 티아라', slot: 'head', theme: 'royal' },
  sw_jewel: { name: '루비 목걸이', slot: 'neck', theme: 'royal' },
  sw_school_tie: { name: '교복 넥타이', slot: 'neck', theme: 'school' },
  sw_nerd: { name: '네모 모범생 안경', slot: 'face', theme: 'school' },
  sw_butterfly: { name: '나비 머리핀', slot: 'head', theme: 'flower' },
  sw_daisy: { name: '데이지 꽃목걸이', slot: 'neck', theme: 'flower' },
  sw_antenna: { name: '외계인 더듬이', slot: 'head', theme: 'space' },
  sw_visor: { name: '우주 바이저', slot: 'face', theme: 'space' },
  // 무대 전용 옷
  sw_picnic_dress: { name: '체크 피크닉 원피스', slot: 'body', theme: 'picnic' },
  sw_party_suit: { name: '반짝이 파티 재킷', slot: 'body', theme: 'party' },
  sw_winter_coat: { name: '폭신 겨울 코트', slot: 'body', theme: 'winter' },
  sw_sailor_suit: { name: '세일러복', slot: 'body', theme: 'sea' },
  sw_royal_gown: { name: '왕실 망토 드레스', slot: 'body', theme: 'royal' },
  sw_school_uniform: { name: '멍뭉 교복', slot: 'body', theme: 'school' },
  sw_flower_dress: { name: '꽃잎 원피스', slot: 'body', theme: 'flower' },
  sw_space_suit: { name: '우주복', slot: 'body', theme: 'space' },
  // 새 주제
  sw_rain_hat: { name: '노란 비옷 모자', slot: 'head', theme: 'rain' },
  sw_rain_frog: { name: '개구리 우비', slot: 'body', theme: 'rain' },
  sw_headband: { name: '빨간 머리띠', slot: 'head', theme: 'sports' },
  sw_whistle: { name: '심판 호루라기', slot: 'neck', theme: 'sports' },
  sw_jersey: { name: '운동회 조끼', slot: 'body', theme: 'sports' },
  sw_chef_hat: { name: '요리사 모자', slot: 'head', theme: 'chef' },
  sw_chef_scarf: { name: '요리사 스카프', slot: 'neck', theme: 'chef' },
  sw_apron: { name: '앞치마', slot: 'body', theme: 'chef' },
  sw_pirate_bandana: { name: '해적 두건', slot: 'head', theme: 'pirate' },
  sw_eyepatch: { name: '해적 안대', slot: 'face', theme: 'pirate' },
  sw_pirate_coat: { name: '선장 코트', slot: 'body', theme: 'pirate' },
  sw_idol_bow: { name: '왕리본 머리핀', slot: 'head', theme: 'idol' },
  sw_star_necklace: { name: '반짝 별 목걸이', slot: 'neck', theme: 'idol' },
  sw_idol_dress: { name: '무대 의상', slot: 'body', theme: 'idol' },
  sw_safari_hat: { name: '탐험 모자', slot: 'head', theme: 'jungle' },
  sw_binoculars: { name: '쌍안경', slot: 'neck', theme: 'jungle' },
  sw_safari_vest: { name: '탐험 조끼', slot: 'body', theme: 'jungle' },
  // 🎃 할로윈 (할로윈 기간에만 의상실에 나와요. 같은 옷을 상점에서 살 수도 있어요)
  hw_pumpkin_hat: { name: '호박 모자', slot: 'head', theme: 'halloween', season: 'halloween' },
  hw_witch_hat: { name: '마녀 모자', slot: 'head', theme: 'halloween', season: 'halloween' },
  hw_bat_bow: { name: '박쥐 나비넥타이', slot: 'neck', theme: 'halloween', season: 'halloween' },
  hw_ghost: { name: '꼬마 유령 옷', slot: 'body', theme: 'halloween', season: 'halloween' },
  hw_pumpkin_suit: { name: '호박 옷', slot: 'body', theme: 'halloween', season: 'halloween' },
  hw_vampire: { name: '드라큘라 망토', slot: 'body', theme: 'halloween', season: 'halloween' },
  hw_skeleton: { name: '뼈다귀 해골 옷', slot: 'body', theme: 'halloween', season: 'halloween' },
  hw_bat: { name: '박쥐 옷', slot: 'body', theme: 'halloween', season: 'halloween' },
  // 🎄 크리스마스 (12월에만 의상실에 나와요. 같은 옷을 상점에서 살 수도 있어요)
  xm_santa_hat: { name: '산타 모자', slot: 'head', theme: 'christmas', season: 'christmas' },
  xm_antlers: { name: '루돌프 뿔 머리띠', slot: 'head', theme: 'christmas', season: 'christmas' },
  xm_holly: { name: '호랑가시 목걸이', slot: 'neck', theme: 'christmas', season: 'christmas' },
  xm_bell: { name: '징글벨 목걸이', slot: 'neck', theme: 'christmas', season: 'christmas' },
  xm_elf: { name: '꼬마 요정 옷', slot: 'body', theme: 'christmas', season: 'christmas' },
  xm_tree: { name: '크리스마스트리 옷', slot: 'body', theme: 'christmas', season: 'christmas' },
  xm_rudolph: { name: '루돌프 옷', slot: 'body', theme: 'christmas', season: 'christmas' },
  xm_snowman: { name: '눈사람 옷', slot: 'body', theme: 'christmas', season: 'christmas' },
  xm_sweater: { name: '크리스마스 스웨터', slot: 'body', theme: 'christmas', season: 'christmas' },
};

// 계절 한정 (한국 시간 기준 [월, 일] ~ [월, 일])
export const SEASONS = {
  halloween: { name: '🎃 할로윈', from: [10, 15], to: [11, 7] },
  christmas: { name: '🎄 크리스마스', from: [12, 1], to: [12, 31] },
};

export const TREASURE = {
  max: 3, // 모래밭에 한 번에 숨어 있는 보물 수
  spawnMs: 12000,
  findRadius: 11,
  hotRadius: 22,
  warmRadius: 40,
  digGapMs: 700,
  helperMs: 10000, // 최근 10초 안에 같이 판 친구도 선물을 받아요
  dailyCoins: 60,
  kinds: {
    coin: { name: '뼈다귀 코인 주머니', coins: 3, weight: 70 },
    bone: { name: '황금 뼈다귀', coins: 6, weight: 22 },
    capsule: { name: '반짝 캡슐', coins: 4, weight: 8, item: true },
  },
};

export const SOCCER = {
  seconds: 90,
  countdownMs: 4000,
  goalHalf: 13, // 골대 입구 절반 높이
  touchRadius: 10,
  kickRadius: 16,
  touchSpeed: 95,
  kickSpeed: 175,
  friction: 0.55, // 1초에 남는 속도 비율
  coins: { win: 8, draw: 6, lose: 5, perGoal: 1 },
  dailyCoins: 60,
  teams: { pink: '핑크팀', blue: '파랑팀' },
};

export const TAG = { seconds: 60, radius: 14, immuneMs: 1500, minPlayers: 2, countdownMs: 4000, coins: 5, coinsPerTag: 2, maxCoins: 15 };

// 2인 협동 미니게임 (공통 규칙)
export const COOP_GAMES = {
  ribbon: {
    name: '으쌰으쌰 대왕 리본 풀기',
    desc: '두 친구가 게이지가 초록 칸에 올 때 동시에 영차! 매듭 3개를 풀면 선물 상자가 팡!',
    timeLimit: 90,
    syncMs: 300,
    stages: [
      { periodMs: 1700, zone: [0.36, 0.64] },
      { periodMs: 1400, zone: [0.39, 0.61] },
      { periodMs: 1150, zone: [0.41, 0.59] },
    ],
    reward: { clear: 12, timeout: 3, item: 'clover' },
  },
  jumprope: {
    name: '깡총깡총 실시간 줄넘기',
    desc: '밧줄이 발밑에 올 때 두 친구가 각자 톡! 둘 다 뛰어야 넘어가요. 15번 넘으면 성공!',
    timeLimit: 120,
    goal: 15,
    lives: 5,
    startPeriodMs: 1900,
    minPeriodMs: 1100,
    speedupEvery: 7,
    speedupMs: 90,
    windowMs: 330,
    minWindowMs: 240,
    graceMs: 180, // 네트워크 지연을 감안해 판정을 조금 기다려요
    reward: { clear: 12, perCombo: 0.4 },
  },
  cushion: {
    name: '영차영차 쿠션 탑 쌓기',
    desc: '방장은 떨어지는 쿠션을 옮겨 탑을 쌓고, 손님은 쿠션을 밟고 올라가 선반 위 뼈다귀를 잡아요!',
    timeLimit: 150,
    roles: { p1: '쿠션 담당', p2: '등반 담당' },
    reward: { clear: 14, timeout: 3 },
  },
  bakery: {
    name: '우당탕탕 수제 간식 공장',
    desc: '방장은 빵을 굽고, 손님은 생크림과 과일을 올려 포장해요. 60초 동안 주문을 많이 완성해요!',
    timeLimit: 60,
    roles: { p1: '빵 굽기', p2: '토핑 얹기' },
    reward: { base: 3, perCake: 1, max: 14 },
  },
  tidy: {
    name: '장난감 방 정리 정돈',
    desc: '어질러진 장난감을 제자리에! 공은 노란 바구니, 뼈다귀는 파란 상자, 인형은 침대 위로.',
    timeLimit: 240,
    roles: { p1: '같이 정리', p2: '같이 정리' },
    reward: { clear: 10, timeout: 4 },
  },
};

// 채팅: 표정 스티커와 정해진 문장
export const STICKERS = {
  heart: '하트', laugh: '웃음', sweat: '땀방울', sparkle: '반짝',
  surprise: '깜짝', sleepy: '쿨쿨', tear: '눈물', note: '음표',
};

export const PHRASES = [
  '안녕! 반가워!',
  '놀러와 줘서 고마워!',
  '우리 강아지 귀엽지?',
  '같이 놀자!',
  '너무 귀여워!',
  '최고야!',
  '또 놀러 올게!',
  '잘 가~ 안녕!',
];

// 밸런스 수치
export const RULES = {
  statMax: 100,
  statFloor: 20, // 아무리 방치해도 이 아래로는 떨어지지 않아요 (강아지는 아프거나 떠나지 않아요)
  decayPerHour: { fullness: 5, cleanliness: 3, affection: 4 },
  fluffDecayPerHour: 200, // 빗질로 뽕긋해진 털은 30분 정도 유지돼요
  actions: {
    feed: { stat: 'fullness', gain: 30, exp: 12, coins: 2, expBelow: 90, coinBelow: 80, fullAt: 95 },
    brush: { stat: 'cleanliness', gain: 25, exp: 10, coins: 2, expBelow: 90, coinBelow: 80, fullAt: 101 },
    pet: { stat: 'affection', gain: 10, exp: 5, coins: 1, expBelow: 90, coinBelow: 60, fullAt: 101 },
  },
  favoriteBonus: 5, // 좋아하는 돌봄을 받으면 애정도가 추가로 올라요
  // 😤 참을성: 쓰다듬기·빗질은 연달아 몇 번까지만 좋아해요. 시간이 지나면 다시 차요 (벌칙은 없고 수치만 안 올라요)
  patience: {
    refillSec: 20,
    cap: { sweet: 6, hyper: 5, foodie: 4, smart: 4, sleepy: 3, shy: 3 },
    actions: ['pet', 'brush'],
  },
  dailyCoins: 20,
  startingCoins: 50,
  minigame: {
    seconds: 30, maxCoins: 15, dailyPlays: 10,
    types: {
      catch: { name: '간식 받아먹기', minSeconds: 27, scorePerCoin: 2, maxScore: 200 },
      run: { name: '멍뭉 런', minSeconds: 5, scorePerCoin: 6, maxScore: 2000 },
    },
  },
};

export const CHAT_MAX_LEN = 20;

// ---------- 오늘의 약속 (하루 3개) + 7칸 도장판 ----------
// group마다 하나씩 뽑아요: 돌봄(care) · 놀이(play) · 바깥(out)
export const QUESTS = {
  feed: { text: '밥 주기 2번', n: 2, group: 'care' },
  clean: { text: '똥 치워 주기', n: 1, group: 'care' },
  brush: { text: '빗질해 주기', n: 1, group: 'care' },
  pet: { text: '쓰다듬기 3번', n: 3, group: 'care' },
  trick: { text: '개인기 보여 주기', n: 1, group: 'care' },
  school: { text: '학교 보내기', n: 1, group: 'play' },
  train: { text: '훈련 수업 1번', n: 1, group: 'play' },
  run: { text: '멍뭉런 1판', n: 1, group: 'play' },
  catch: { text: '간식 받기 놀이 1판', n: 1, group: 'play', retired: true }, // 새 앱에 없는 놀이라 더는 뽑지 않아요 (이미 받은 날은 그대로)
  defense: { text: '멍뭉 디펜스 1판', n: 1, group: 'play' },
  cafe: { text: '멍뭉 카페 손님 받기', n: 1, group: 'play' },
  plaza: { text: '놀이터 놀러 가기', n: 1, group: 'out' },
  dig: { text: '보물 모래밭 3번 파 보기', n: 3, group: 'out' },
  visit: { text: '친구 집 놀러 가기', n: 1, group: 'out', needFriend: true },
  equip: { text: '꾸미기 바꿔 보기', n: 1, group: 'out' },
};
export const STAMP = {
  card: 7, // 7칸을 채우면 특별 캡슐! (하루 빠져도 모은 도장은 그대로예요)
  questCoins: 5, // 약속 하나 지킬 때마다
};
export const SPECIAL_CAPSULE = { rare: 80, epic: 20 }; // 특별 캡슐 확률 (희귀 이상만)

// ---------- 배지 ----------
// stat: 모은 횟수(여러 개면 합), special: 따로 계산하는 조건
export const BADGES = {
  cert_basic: { name: '자격증 새내기', desc: '훈련 초급 자격증 1개 따기', icon: 'star', color: '#c98a4b', stat: ['certBasic'], n: 1 },
  cert_collector: { name: '자격증 수집가', desc: '초급 자격증 5개 모두 모으기', icon: 'book', color: '#5b8cff', stat: ['certBasic'], n: 5 },
  cert_master: { name: '훈련 마스터', desc: '마스터 자격증 1개 따기', icon: 'medal', color: '#ffd23f', stat: ['certMaster'], n: 1 },
  all_rounder: { name: '만능 멍뭉이', desc: '다섯 과목 모두 마스터', icon: 'sparkle', color: '#b07cff', stat: ['certMaster'], n: 5 },
  perfect: { name: '만점왕', desc: '훈련 수업 만점 10번', icon: 'star', color: '#ff6f91', stat: ['trainPerfect'], n: 10 },
  carer: { name: '돌봄 천사', desc: '밥·빗질·쓰다듬기 50번', icon: 'heart', color: '#ff6f91', stat: ['feed', 'brush', 'pet'], n: 50 },
  scholar: { name: '모범생', desc: '학교 10번 다녀오기', icon: 'star', color: '#5b8cff', stat: ['school'], n: 10 },
  trainer: { name: '훈련 대장', desc: '훈련 수업 20번', icon: 'star', color: '#3fb58a', stat: ['train'], n: 20 },
  runner: { name: '멍뭉런 달인', desc: '멍뭉런 10판', icon: 'paw', color: '#ff8a5c', stat: ['run'], n: 10 },
  catcher: { name: '간식 사냥꾼', desc: '간식 받기 놀이 10판', icon: 'food', color: '#ffb84d', stat: ['catch'], n: 10, retired: true }, // 이미 받은 친구만 가져요
  digger: { name: '보물 사냥꾼', desc: '보물 10개 찾기', icon: 'coin', color: '#d9a400', stat: ['treasure'], n: 10 },
  teamwork: { name: '환상의 짝꿍', desc: '협동 게임 10번 성공', icon: 'heart', color: '#ff5d7a', stat: ['coop'], n: 10 },
  coopAll: { name: '협동 마스터', desc: '협동 게임 5종 모두 성공', icon: 'sparkle', color: '#b07cff', special: 'coopAll', n: 5 },
  striker: { name: '골잡이', desc: '축구에서 골 5개', icon: 'paw', color: '#5b8cff', stat: ['goal'], n: 5 },
  tagger: { name: '술래잡기 왕', desc: '술래잡기 10판', icon: 'paw', color: '#e84a5f', stat: ['tag'], n: 10 },
  visitor: { name: '마실 대장', desc: '친구 집 10번 놀러 가기', icon: 'heart', color: '#3fb58a', stat: ['visit'], n: 10 },
  gacha: { name: '뽑기 요정', desc: '캡슐 뽑기 20번', icon: 'sparkle', color: '#ff9fb8', stat: ['gacha'], n: 20 },
  promise: { name: '약속 지킴이', desc: '도장판 한 장 다 채우기', icon: 'star', color: '#ffd23f', stat: ['stampCard'], n: 1 },
  letters: { name: '편지 친구', desc: '강아지 편지 10통 읽기', icon: 'mail', color: '#ff9fb8', stat: ['letter'], n: 10 },
  tricks: { name: '개인기 스타', desc: '개인기 모두 배우기', icon: 'star', color: '#ff8a5c', special: 'tricks' },
  collector: { name: '수집가', desc: '아이템 도감 절반 채우기', icon: 'book', color: '#6cc070', special: 'items' },
  breeds: { name: '견종 박사', desc: '모든 견종 친구 만나기', icon: 'book', color: '#5b8cff', special: 'breeds' },
  level10: { name: '쑥쑥 Lv 10', desc: '레벨 10 되기', icon: 'medal', color: '#ffd23f', special: 'level', n: 10 },
  level20: { name: '반짝 Lv 20', desc: '레벨 20 되기', icon: 'medal', color: '#b07cff', special: 'level', n: 20 },
  talent: { name: '재능 꽃', desc: '재능 하나를 10단계로', icon: 'sparkle', color: '#3fb58a', special: 'talent', n: 10 },
  legends: { name: '전설의 친구들', desc: '스페셜 강아지 5마리 모두 만나기', icon: 'star', color: '#ff9fe0', special: 'specials', n: 5 },
  trio: { name: '요크 삼형제 모임', desc: '키리쿠·건·피츄가 한자리에', icon: 'heart', color: '#6d7a8e', stat: ['trio'], n: 1 },
  fashion: { name: '패션쇼 스타', desc: '패션쇼에서 응원 1등 3번', icon: 'star', color: '#ff6f91', stat: ['showStar'], n: 3 },
  champion: { name: '대회 챔피언', desc: '멍뭉 대회에서 챔피언 등급 되기', icon: 'medal', color: '#ffd23f', stat: ['champion'], n: 1 },
  trader: { name: '멍뭉 상인', desc: '친구와 거래 5번 하기', icon: 'coin', color: '#3fb58a', stat: ['trade'], n: 5 },
};
export const BADGE_COINS = 20; // 배지를 얻으면 받는 코인
export const SHOWCASE_MAX = 3; // 강아지 카드에 다는 대표 배지 수

// ---------- 강아지 편지 ----------
// 한동안 못 만났다가 돌아오면 강아지가 편지를 남겨요 (벌이 아니라 궁금함!). {name} = 강아지, {owner} = 보호자 닉네임
export const LETTER = {
  awayMs: 4 * 3600_000, // 이만큼 떨어져 있다 오면
  gapMs: 4 * 3600_000, // 편지는 이 간격보다 자주 오지 않아요
  maxUnread: 3,
  giftChance: 0.6,
  itemChance: 0.12,
};
export const LETTERS = {
  any: [
    '{owner}에게! 오늘 창밖에서 노랑나비를 봤어. 너한테 보여 주고 싶어서 꼬리를 막 흔들었어!',
    '{owner}, 내 밥그릇 옆에 반짝이는 걸 찾았어. 선물로 줄게! 우리 내일도 같이 놀자.',
    '있잖아 {owner}, 꿈에서 너랑 구름 위를 뛰어다녔어. 구름은 솜사탕 맛이었어!',
    '{owner}가 없는 동안 방을 지켰어. 문 소리 날 때마다 너인 줄 알고 달려갔어 멍!',
    '오늘 놀이터에서 새 친구 냄새가 났어. 다음에 같이 가 보자, {owner}!',
    '{owner}, 내가 제일 좋아하는 건… 비밀이야! 힌트: 지금 이 편지를 읽고 있는 사람!',
    '빗방울 소리를 들으면서 낮잠을 잤어. 일어나 보니 {owner} 생각이 났어.',
    '{owner}에게. 오늘 공을 굴리다가 침대 밑에 들어가 버렸어. 꺼내 줄 수 있어?',
  ],
  sp_mungchi: ['{owner}, 나 오늘도 안 컸어! 헤헤. 작아서 침대 밑 탐험은 내가 최고야. 구름 뭉치 뭉치가.', '바람이 불어서 데굴데굴 굴러갔어. 나 진짜 구름인가 봐, {owner}!'],
  sp_bbosik: ['{owner}… 나 또 커졌어. 문에 머리 쿵 했어 헤헤. 그래도 안아 줄 거지?', '오늘 작은 친구들을 등에 태워 줬어. 다정한 거인 뽀식이는 힘이 세!'],
  sp_kiriku: ['{owner}, 오늘 마당 끝까지 탐험했어! 보물 냄새가 났는데… 내일 같이 찾으러 가자!', '형제들이랑 숨바꼭질했는데 내가 다 찾았어. 모험가 키리쿠의 코는 최고야!'],
  sp_gun: ['{owner}! 오늘도 집을 씩씩하게 지켰어. 대장 건에게 맡겨! 경례!', '막내가 울길래 내가 달래 줬어. 대장은 멋있어야 하거든, {owner}.'],
  sp_kiki: ['{owner}, 소파 제일 폭신한 자리는 내 거야. 옆에 누우면 젤리 발바닥 만지게 해 줄게!', '오늘은 하루 종일 뒹굴뒹굴했어. 곱슬 귀가 베개라서 어디서든 잘 수 있어, {owner}!'],
  sp_pichu: ['{owner}~ 형아들이 나만 귀여워해 헤헤. 너도 나 귀엽지? 꼬리 프로펠러 빙글빙글!', '피츄는 {owner}가 세상에서 제일 좋아! 쓰다듬어 주면 하트가 퐁퐁 나와!'],
  sleepy: ['{owner}… 쿨쿨… 꿈에서 너랑 산책했어… 일어나면 진짜로 가자… 쿨…', '베개가 너무 폭신해서 {owner} 기다리다 잠들었어. 미안해 헤헤.'],
  hyper: ['{owner}!!! 방을 100바퀴 뛰었어!!! 너 오면 101바퀴 같이 뛰자!!!', '오늘 내 꼬리 잡기 신기록 세웠어! {owner}도 봤어야 했는데!'],
  foodie: ['{owner}, 부엌에서 맛있는 냄새가 났어… 혹시 나 주려고 만든 거야? 킁킁.', '간식 창고 지도를 그렸어! 보물 지도야. 같이 찾으러 가자 {owner}!'],
  sweet: ['{owner} 보고 싶어서 네 양말을 꼭 안고 있었어. 빨리 와서 쓰다듬어 줘!', '오늘도 {owner}가 세상에서 제일 좋아. 내일도, 모레도!'],
  shy: ['{owner}… 사실 할 말이 있었는데… 좋아한다고… 헤헤 말해 버렸다.', '오늘 처음 보는 새가 인사해서 깜짝 놀랐어. 그래도 용기 내서 멍! 했어.'],
  smart: ['{owner}, 오늘 혼자 "앉아"를 100번 연습했어. 이제 눈 감고도 할 수 있어!', '책장에 있는 책 냄새를 다 맡아 봤어. 제일 재밌는 책은 {owner} 사진첩!'],
  welcome: ['{owner}, 우리 오늘부터 가족이야! 매일매일 같이 놀자. 가끔 편지를 써서 우편함에 넣어 둘게!'],
};

// ---------- 학교 시간 아이템 ----------
// 셔틀버스표는 코인으로 사고, 모래시계는 선물로만 받아요 (환영 편지, 도장판 완성, 5레벨마다, 가끔 편지).
export const SCHOOL_BOOSTS = {
  bus: { name: '슝슝 셔틀버스표', desc: '남은 수업 시간이 절반으로 줄어요.', price: 15, icon: 'bus' },
  hourglass: { name: '반짝 모래시계', desc: '수업이 바로 끝나요! 선물도 다 받아요.', price: null, icon: 'hourglass' },
};
export const BOOST_RULES = {
  dailyUses: 3, // 하루에 쓸 수 있는 횟수 (두 아이템 합쳐서)
  maxHold: 9, // 한 종류당 가질 수 있는 최대 개수
  hourglassEvery: 5, // 이 레벨마다 모래시계 선물
  letterBusChance: 0.15, // 선물 편지에 셔틀버스표가 들어 있을 확률
};

// ---------- 스페셜 캐릭터 (이스터에그) ----------
// 강아지 이름을 이렇게 지어 주면 누구나 스페셜 친구로 변신해요. 가족 계정은 원조 코드로 "👑 원조" 표시를 받아요.
export const SPECIALS = {
  mungchi: {
    name: '뭉치', breed: 'mini_bichon', label: '전설의 미니비숑', title: '구름 뭉치', trick: 'cloudroll',
    perk: '빗질을 안 해도 늘 뽀송뽀송 몽실몽실해요',
    games: ['멍뭉런: 가까운 간식이 구름처럼 둥실 끌려와요 (간식 자석)', '간식 받기: 받는 범위가 넓어요'], item: 'sp_cloud_pin',
  },
  bbosik: {
    name: '뽀식이', breed: 'big_maltese', label: '전설의 빅말티', title: '다정한 거인', trick: 'bighug',
    perk: '쓰다듬으면 애정도가 조금 더 올라요',
    games: ['멍뭉런: 튼튼한 몸! 부딪혀도 체력이 절반만 줄어요', '간식 받기: 커다란 몸으로 더 넓게 받아요'], item: 'sp_heart_locket',
  },
  kiriku: {
    name: '키리쿠', breed: 'yorkie_kiriku', label: '요크 삼형제 · 모험가', title: '모험가 키리쿠', trick: 'sniff', trio: true,
    perk: '보물찾기 "따뜻해요" 힌트 범위가 넓어져요',
    games: ['멍뭉런: 별 간식(+10)이 두 배로 자주 나와요', '보물찾기: 힌트 범위가 넓어요'], item: 'sp_explorer_hat',
  },
  gun: {
    name: '건', breed: 'yorkie_gun', label: '요크 삼형제 · 대장', title: '씩씩한 대장 건', trick: 'salute', trio: true,
    perk: '멍뭉런 체력 +30, 첫 번째 부딪힘은 방패로 막아요',
    games: ['멍뭉런: 체력 +30', '멍뭉런: 방패 1번 (처음 부딪힐 때 안 아파요)'], item: 'sp_captain_cap',
  },
  pichu: {
    name: '피츄', breed: 'yorkie_pichu', label: '요크 삼형제 · 막내', title: '애교 막내 피츄', trick: 'propeller', trio: true,
    perk: '쓰다듬으면 하트가 두 배로 퐁퐁',
    games: ['멍뭉런: 꼬리 프로펠러로 3단 점프!', '간식 받기: 발이 빨라요'], item: 'sp_propeller_hat',
  },
  kiki: {
    name: '키키', breed: 'bipoo_kiki', label: '비숑 푸들 · 느긋한 곱슬이', title: '말랑 젤리 키키', trick: 'jellypaw',
    perk: '느긋해서 쓰다듬기·빗질을 훨씬 오래 좋아해요 (참을성 +3)',
    games: ['멍뭉런: 첫 번째 이어 달리기는 공짜예요', '간식 받기: 곱슬 귀로 조금 더 넓게 받아요'], item: 'sp_jelly_pin',
  },
};
// 스페셜 친구 혜택 (누구나 받아요, 강아지 한 마리당 시작 선물은 한 번)
export const SPECIAL_PERKS = {
  expBoost: 1.2, // 모든 경험치 +20%
  startExp: 80, // 스페셜 친구가 되면 경험치 선물 (Lv 4쯤)
  startCoins: 50,
};
export const SPECIAL_TRICKS = {
  cloudroll: { name: '구름 데굴데굴', desc: '몸을 동그랗게 말고 구름처럼 데굴데굴~' },
  bighug: { name: '왕 포옹', desc: '커다란 몸으로 폭! 안아 줘요.' },
  sniff: { name: '킁킁 탐험', desc: '킁킁… 여기다! 보물 냄새를 찾아요.' },
  salute: { name: '멋진 경례', desc: '앞발을 척! 씩씩하게 경례해요.' },
  propeller: { name: '꼬리 프로펠러', desc: '꼬리를 빙글빙글 돌려서 날아오를 것 같아요!' },
  jellypaw: { name: '젤리 발바닥', desc: '벌러덩 누워서 말랑말랑 젤리 발바닥을 쭉~ 내밀어요.' },
};
export const RENAME_PRICE = 30; // 이름표 바꾸기

// ---------- 둘째 입양 ----------
// 강아지 중 한 마리라도 이 레벨이 되면 입양 칸이 하나씩 열려요 (최대 3마리)
export const ADOPT = { slotLevels: [10, 25], inactiveDecay: 0.5 };

// ---------- 멍뭉거래 (친구끼리 소품·옷 바꾸기) ----------
// 안전장치: 친구끼리만, 아이템끼리만(코인 거래 없음), 둘 다 확인해야 성사, 하루 횟수 제한,
// 받은 아이템은 하루 동안 다시 거래 못 해요(되팔기·속이기 방지), 착용 중인 건 못 내놓아요.
export const TRADE = {
  maxItems: 3, // 한쪽이 내놓을 수 있는 아이템 수
  dailyTrades: 5, // 하루에 성사되는 거래 수 (한 사람 기준)
  maxPending: 3, // 동시에 보낼 수 있는 제안 수
  expireMs: 24 * 3600_000, // 제안은 하루 뒤 사라져요
  lockMs: 24 * 3600_000, // 받은 아이템은 하루 동안 다시 거래 못 해요
  value: { common: 1, rare: 3, epic: 8 }, // 공평한지 알려 줄 때 쓰는 점수
  unfairRatio: 2.5, // 한쪽이 이만큼 더 많이 주면 "정말 괜찮아요?" 확인
};

// ---------- 사료 · 간식 · 똥 ----------
// 사료는 공짜로 조금씩 채워져요 (다 쓰면 기다리거나 간식을 줘요). 사료가 없어도 강아지가 아프거나 떠나지 않아요.
export const FOOD = {
  kibbleMax: 6, // 사료 그릇에 쌓이는 최대 횟수
  refillMs: 2 * 3600_000, // 사료 1번 분량이 다시 채워지는 시간
};
// 간식: 상점에서 코인으로 사요. 성격마다 좋아하는 간식이 있어요.
export const TREATS = {
  milk: { name: '강아지 우유', price: 6, fullness: 12, affection: 6, fav: ['sleepy'], color: '#ffffff' },
  bone: { name: '뼈다귀 껌', price: 8, fullness: 10, affection: 8, fav: ['hyper'], color: '#f5e6cf' },
  cookie: { name: '하트 쿠키', price: 10, fullness: 12, affection: 12, fav: ['sweet', 'shy'], color: '#ff9fb8' },
  potato: { name: '고구마 말랭이', price: 10, fullness: 25, affection: 6, fav: ['foodie'], color: '#f2a65a' },
  jerky: { name: '소고기 육포', price: 12, fullness: 30, affection: 7, fav: ['foodie', 'smart'], color: '#b0563a' },
  cake: { name: '멍멍 케이크', price: 30, fullness: 40, affection: 20, fav: ['sleepy', 'hyper', 'foodie', 'sweet', 'shy', 'smart'], color: '#ffe066' },
};
export const TREAT_RULES = { maxHold: 20, favBonus: 6, exp: 6, fullAt: 98 };
// 밥을 먹고 조금 지나면 방에 똥을 싸요. 치우면 청결도·코인이 조금 올라요. 오래 두면 청결도가 조금 더 빨리 줄어요.
export const POOP = {
  delayMs: 45 * 60_000,
  chance: 0.7,
  max: 3,
  cleanCoins: 1,
  cleanliness: 6,
  decayBoost: 0.3, // 똥 하나마다 청결도가 30% 더 빨리 줄어요
};

// ---------- 아기 강아지 선물 (가족 계승) ----------
// 다 자란 두 강아지가 "영혼의 단짝"이면, 두 친구가 함께 소원을 빌어요. 며칠 뒤 두 집에 아기 강아지 선물 상자가 와요.
export const BABY = {
  bondLevel: 4, // BOND_LEVELS 4 = 영혼의 단짝
  arriveMs: 48 * 3600_000, // 소원을 빌고 선물이 오기까지
  cooldownMs: 7 * 24 * 3600_000, // 같은 두 친구가 다시 소원을 빌 수 있기까지
  maxDogs: 3, // 한 집에 함께 사는 강아지 최대 수
};

// ---------- 이번 주 랭킹 ----------
// 매주 월요일(한국 시간) 새로 시작해요. 친구 랭킹과 전체 랭킹, 지난주 1~3등은 우편함으로 선물을 받아요.
export const LEADERBOARD = {
  games: {
    run: { name: '멍뭉런', unit: '개', desc: '모은 간식 수' },
    catch: { name: '간식 받기', unit: '개', desc: '받아먹은 간식 수' },
    rope: { name: '합동 줄넘기', unit: '콤보', desc: '최고 콤보' },
  },
  top: 20, // (예전) 전체 랭킹에 보여 주는 수 — 지금은 친구끼리만 봐요
  rewards: [30, 20, 10], // (예전) 지난주 1·2·3등 코인 — 대회 등급으로 바뀌어서 더 주지 않아요
  ropeMaxCombo: 500,
  ropeSecondsPerCombo: 0.9, // 줄넘기 콤보 1개에 최소 걸리는 시간 (가짜 기록 막기)
};

// ---------- 🏘️ 멍뭉 마을 (모두의 집이 있는 공동 마을, 새 앱) ----------
// 위에서 내려다보는 지도. 가운데는 광장, 둘레에 집 터 20개. 들어온 사람마다 집 터 하나.
export const TOWN = {
  cap: 20,
  worldW: 960,
  worldH: 1600,
  speed: 150, // 초당 이동 (월드 픽셀)
  posHz: 8,
  spawn: { x: 480, y: 900 },
  square: { x: 480, y: 800, r: 150 }, // 가운데 광장
  // 길 (집 터와 겹치지 않게): 가운데 십자 길 + 마을을 한 바퀴 도는 길
  roads: [
    { x: 430, y: 250, w: 100, h: 1100 }, // 가운데 세로
    { x: 250, y: 755, w: 460, h: 90 }, // 가운데 가로
    { x: 220, y: 220, w: 520, h: 60 }, // 위
    { x: 220, y: 1320, w: 520, h: 60 }, // 아래
    { x: 220, y: 220, w: 60, h: 1160 }, // 왼쪽
    { x: 680, y: 220, w: 60, h: 1160 }, // 오른쪽
  ],
  // 집 터 (문 앞 위치, 집은 그 위에 그려요). 모두 길가에 붙어 있고 길 위에는 없어요
  plots: [
    ...[420, 640, 960, 1180].map((y) => ({ x: 130, y })), // 왼쪽 길 바깥
    ...[420, 640, 960, 1180].map((y) => ({ x: 830, y })), // 오른쪽 길 바깥
    ...[130, 330, 630, 830].map((x) => ({ x, y: 190 })), // 위쪽 길 바깥
    ...[130, 330, 630, 830].map((x) => ({ x, y: 1530 })), // 아래쪽 길 바깥
    { x: 350, y: 480 }, { x: 610, y: 480 }, { x: 350, y: 1170 }, { x: 610, y: 1170 }, // 안쪽 (광장 둘레)
  ],
  // 광장 둘레의 공용 장소 (지금은 표지판만, 하나씩 열어요)
  places: [
    { id: 'plaza', name: '놀이터', emoji: '🌳', x: 480, y: 600 },
    { id: 'cafe', name: '카페', emoji: '☕', x: 645, y: 690 },
    { id: 'school', name: '학교', emoji: '🏫', x: 315, y: 690 },
    { id: 'shop', name: '가게', emoji: '🛍️', x: 480, y: 1000 },
    { id: 'defense', name: '간식 창고', emoji: '🛡️', x: 315, y: 1000 }, // 멍뭉 디펜스
    // 탐험 숲은 보류: 들판뿐이라 다시 기획 (디펜스 타일로 지형 던전을 나중에)
  ],
};

// ---------- ☕ 가게 거리 타이쿤: 애견 카페 (새 앱) ----------
// 키우는 맛: 코인으로 테이블·주방·꾸미기를 올리면 손님이 늘고 매출이 커져요.
// 꺼 둔 동안에도 주민 손님이 와요 (최대 8시간분). 직접 영업(바리스타)은 주문대로 만들면 별·팁·직업 레벨.
export const SHOPS = {
  cafe: {
    name: '애견 카페', emoji: '☕', needLevel: 2,
    upgrades: {
      tables: { name: '테이블', emoji: '🪑', max: 5, cost: [0, 60, 150, 300, 500], desc: '손님이 더 와요' },
      kitchen: { name: '주방', emoji: '🍳', max: 5, cost: [0, 80, 180, 350, 600], desc: '손님마다 매출이 늘어요' },
      decor: { name: '꾸미기', emoji: '🌷', max: 5, cost: [0, 50, 120, 250, 450], desc: '손님이 기분 좋아서 팁 +10%씩' },
    },
    idle: { baseGuests: 3, guestsPerTable: 2, baseCoins: 2, coinsPerKitchen: 1, decorBonus: 0.1, maxHours: 8 },
    // 직접 영업 (바리스타): 한 판 60초, 손님 주문대로 메뉴를 골라요
    // 직접 영업(바리스타, 좋은 피자 위대한 피자처럼): 손님 주문을 읽고 레시피대로 손으로 만들어요 → 손님 만족도(0~100)
    serve: {
      customers: 5, minMsPerCustomer: 8000, dailyRewarded: 5,
      tierTip: [0, 4, 7, 12], // 주문 난이도(1 쉬움 · 2 보통 · 3 특별)마다 기본 팁 (만족도만큼)
      levelBonus: 0.15, // 바리스타 레벨마다 팁 +15%
      comboBonus: 0.1, // Perfect(만족도 90 이상)가 이어질 때마다 +10% (최대 +50%)
      tierByLevel: [1, 2, 2, 3, 3, 3, 3, 3], // 바리스타 레벨마다 나올 수 있는 가장 어려운 주문
      stars: [60, 80, 92], starCoins: [0, 5, 10, 20], // 평균 만족도로 별, 별마다 보너스
      menuByTables: [3, 4, 5, 6, 6],
    },
  },
};
export const JOBS = {
  barista: { name: '바리스타', emoji: '☕', levels: [0, 20, 60, 120, 200, 320, 480, 700], perks: ['', '앞치마', '라떼 아트 도구', '바리스타 모자', '은빛 주전자', '금빛 컵', '명인 배지', '카페 명예 점장'] },
};

// ---------- 🏆 멍뭉 대회 등급 (순위 대신) ----------
// 놀이마다 목표 점수를 넘으면 누구나 다음 등급! 등급은 내려가지 않아요. (점수는 놀이 통계를 보고 고쳐요)
export const CONTEST = {
  tiers: [
    { key: 'sprout', name: '새싹', emoji: '🌱' },
    { key: 'bronze', name: '동', emoji: '🥉', coins: 20 },
    { key: 'silver', name: '은', emoji: '🥈', coins: 40 },
    { key: 'gold', name: '금', emoji: '🥇', coins: 60, tickets: 1 },
    { key: 'champion', name: '챔피언', emoji: '👑', coins: 100, tickets: 2 },
  ],
  // 등급마다 넘어야 하는 한 판 점수 (동 · 은 · 금 · 챔피언)
  targets: { run: [60, 120, 200, 300], rope: [10, 25, 50, 80] }, // 간식 받기 대회는 없앴어요 (2026-12-03)
  contests: { run: '어질리티 대회', rope: '줄넘기 대회' },
};

// ---------- ⭐ 놀이 단계와 별 ----------
// 단계가 오를수록 조금 빨라져요. 별은 처음 딸 때만 선물 (같은 판을 끝없이 돌릴 이유가 없게)
export const MINI_STAGES = {
  count: 10,
  games: {
    run: { name: '멍뭉런', stars: [[30, 10], [60, 15], [100, 20]] }, // 별 n개 = a + b × 단계 (모은 간식)
    catch: { name: '간식 받기', stars: [[8, 2], [16, 3], [24, 4]] },
  },
  speedPerStage: 0.06, // 단계마다 빨라지는 비율
  coinsPerStar: 8,
  ticketStages: [5, 10], // 이 단계에서 별 3개를 처음 모으면 뽑기권
};

// ---------- 📅 오늘의 도전 (하루 하나, 뽑기권 1장) ----------
export const DAILY_CHALLENGES = [
  { type: 'run', score: 50, text: '멍뭉런에서 간식 50개 모으기' },
  { type: 'defense', stars: 3, text: '멍뭉 디펜스 아무 단계에서 별 3개' },
  { type: 'run', stars: 3, text: '멍뭉런 아무 단계에서 별 3개' },
  { type: 'defense', stage: 3, text: '멍뭉 디펜스 3단계 이상 깨기' },
  { type: 'run', score: 90, text: '멍뭉런에서 간식 90개 모으기' },
  { type: 'defense', stars: 2, text: '멍뭉 디펜스에서 별 2개 이상' },
  { type: 'run', stage: 3, text: '멍뭉런 3단계 이상에서 별 1개' },
];

// ---------- 멍뭉런 레벨 · 맵 ----------
// 많이 하거나(런 레벨) 잘하면(최고 기록) 새 맵이 열려요. 맵은 모습만 다르고 점수 규칙은 같아요.
export const RUNNER = {
  // 한 판의 끝: 이만큼 달리면 결승선 (약 3분). 아이가 끝없이 달리지 않게 해요
  finishM: 2000,
  finishBonus: 30, // 결승선에 도착하면 간식 보너스
  // 강아지 체력: 하루 5판, 1시간마다 1판씩 다시 차고, 다음 날이면 가득. 코인·광고로 사지 않아요
  energy: { max: 5, regenMs: 60 * 60_000 },
  xpPerRun: 20, // 한 판 할 때마다
  xpScoreCap: 300, // 모은 간식만큼 (한 판에 이만큼까지)
  levels: [0, 150, 400, 750, 1200, 1800, 2500, 3300, 4200, 5200, 6300, 7500, 8800, 10200, 11700], // 그 뒤로는 1600씩
  maps: {
    meadow: { name: '초록 들판', desc: '꽃이 핀 들판을 달려요.', level: 1, best: 0 },
    beach: { name: '햇살 바닷가', desc: '파도 소리 들리는 모래사장! 모래성을 넘어요.', level: 3, best: 100 },
    snow: { name: '눈꽃 마을', desc: '눈이 펑펑! 눈사람을 피해 달려요.', level: 6, best: 200 },
    candy: { name: '사탕 나라', desc: '달콤한 사탕 숲! 컵케이크를 뛰어넘어요.', level: 10, best: 350 },
  },
};

// ---------- 💭 말풍선 소원 (친구모아처럼 강아지의 작은 부탁) ----------
// 들어주면 💗 행복 포인트. 못 들어줘도 벌칙 없이 조용히 사라져요.
export const ASKS = {
  treat: { color: 'yellow', emoji: '🍪', how: '간식 가게에서 사서 간식 주기', go: 'treat' },
  feed: { color: 'yellow', emoji: '🍖', text: '배고파요… 밥 먹고 싶어!', how: '밥 주기', go: 'home' },
  brush: { color: 'purple', emoji: '🫧', text: '빗질해 줘! 뽀송뽀송해지고 싶어', how: '빗질하기', go: 'home' },
  wear: { color: 'purple', emoji: '🎀', how: '꾸미기에서 입혀 주기', go: 'closet' },
  friend: { color: 'orange', emoji: '🏠', text: '친구 집에 놀러 가고 싶어!', how: '친구 탭에서 놀러 가기', go: 'friends' },
  plaza: { color: 'orange', emoji: '🌳', text: '놀이터에서 친구들 만나고 싶어!', how: '놀이 탭 → 놀이터', go: 'play' },
  train: { color: 'blue', emoji: '🎓', how: '학교 탭 → 같이 훈련', go: 'school' },
  run: { color: 'blue', emoji: '🏃', text: '멍뭉런 달리고 싶어!', how: '놀이 탭 → 멍뭉런', go: 'play' },
  trick: { color: 'blue', emoji: '🎵', text: '개인기 보여 주고 싶어!', how: '우리집 → 개인기', go: 'home' },
};
export const ASK_RULES = {
  gapMs: 8 * 60_000, // 소원을 들어준 뒤 다음 소원까지
  lifeMs: 3 * 3600_000, // 이 시간이 지나면 조용히 사라져요
  dailyMax: 10,
  rainbowChance: 0.1, // 🌈 무지개 소원: 선물 3개 중 하나 고르기
  hearts: 3, coins: 5, rainbowHearts: 6,
  dailyHearts: 2, // 출석하면 💗
  questHearts: 1, stampHearts: 2, // 오늘의 약속 하나마다 💗, 셋 다 하면 💗 더
  luckyChance: 0.06, // 돌봄 대성공 ×2
};

// ---------- 🗺️ 멍뭉 마을: 💗를 모으면 새로운 곳이 열려요 (모은 💗 합계 기준, 써서 없어지지 않아요) ----------
export const PLACES = {
  yard: { name: '마당', emoji: '🌳', hearts: 10, desc: '땅을 파면 가끔 보물이 나와요! 하루 3번.' },
  cafe: { name: '멍뭉 카페', emoji: '☕', hearts: 25, desc: '동물 손님들이 찾아오는 작은 카페를 운영해요.' },
  spa: { name: '멍뭉 온천', emoji: '♨️', hearts: 45, desc: '따끈한 온천에서 쉬면 청결·애정이 쑥! 하루 한 번.' },
  camp: { name: '캠핑장', emoji: '🏕️', hearts: 70, desc: '밤하늘 아래에서 잠든 강아지의 꿈을 살짝 엿봐요.' },
};
export const YARD = {
  digsPerDay: 3,
  rewards: [
    { kind: 'coins', min: 5, max: 15, weight: 55, text: '반짝이는 뼈다귀 코인' },
    { kind: 'treat', weight: 25, text: '묻어 둔 간식' },
    { kind: 'item', weight: 12, text: '반짝이는 소품' },
    { kind: 'hearts', n: 1, weight: 8, text: '네잎클로버 💗' },
  ],
};

// ---------- 🔍 취향 수첩: 간식마다 강아지 반응이 달라요 (해 봐야 알아요) ----------
export const TASTES = {
  faces: ['😖', '😐', '😊', '😍'],
  names: ['별로…', '그냥 그래', '맛있어!', '최애 간식!'],
  loveAffection: 8, // 😍 추가 애정
  loveHeartsPerDay: 2, // 😍로 받는 💗 (하루에)
};

// 가구 세트: 방에 네 가지를 한 테마로 맞추면 완성!
export const ROOM_SETS = {
  cozy: { name: '포근한 우리 집', items: ['wall_wood', 'rug_check', 'bed_basket', 'toy_bone'] },
  camping: { name: '캠핑 세트', items: ['wall_forest', 'rug_grass', 'bed_tent', 'toy_cactus'] },
  princess: { name: '공주님 세트', items: ['wall_pink', 'rug_round', 'bed_castle', 'toy_bear'] },
  night: { name: '별밤 세트', items: ['wall_night', 'rug_star', 'bed_cloud', 'toy_rocket'] },
  sky: { name: '하늘 나라 세트', items: ['wall_sky', 'rug_rainbow', 'bed_cloud', 'toy_duck'] },
  mint: { name: '민트 놀이방', items: ['wall_mint', 'rug_round', 'bed_house', 'toy_ball'] },
  candy: { name: '사탕 가게 세트', items: ['wall_candy', 'rug_rainbow', 'bed_house', 'toy_bear'] },
  ocean: { name: '바닷속 세트', items: ['wall_ocean', 'rug_ocean', 'bed_shell', 'furni_fishtank'] },
  party: { name: '생일 파티 세트', items: ['wall_lemon', 'deco_bunting', 'floor_tile', 'toy_blocks'] },
  concert: { name: '꼬마 음악가 세트', items: ['wall_heart', 'deco_neon', 'floor_marble', 'furni_piano'] },
  library: { name: '조용한 도서관', items: ['wall_brick', 'deco_clock', 'furni_bookcase', 'rug_paw'] },
  game: { name: '게임방 세트', items: ['wall_night', 'floor_star', 'furni_arcade', 'toy_robot'] },
};
export const SET_REWARD = { hearts: 3, coins: 20 };

// ---------- ☕ 멍뭉 카페 (카이로소프트 경영 + 친구모아 소개) ----------
// 문을 열어 두면 동물 손님이 찾아와요. 손님의 최애 메뉴를 걸어 두면 팁 두 배, ⭐5!
export const CAFE = {
  durations: { short: { name: '30분', minutes: 30 }, mid: { name: '1시간', minutes: 60 }, long: { name: '3시간', minutes: 180 } },
  perHour: 6, // 한 시간에 오는 손님 (기본)
  xp: [0, 10, 30, 60, 100, 160], // 카페 Lv 1~6 (손님 수 누적)
  slots: [2, 2, 3, 3, 4, 4], // Lv마다 걸 수 있는 메뉴 수
  coinsPerGuest: 3,
  favTip: 2, // 최애 메뉴면 코인 ×2
  heartsPerFav: 3, // 최애 손님 3명마다 💗 1 (한 번 영업에 최대 5)
  maxHearts: 5,
  friendChance: 0.2, // 친구 강아지가 손님으로 올 확률 (한 손님마다)
  pairMin: 3, // 손님 소개: 둘 다 3번 이상 온 단골이어야 해요
  pairHearts: 2,
  helperPay: 10, // 친구 알바: 영업을 끝까지 마치면 친구에게 알바비 편지 (코인)
  roles: {
    cook: { name: '요리사', emoji: '🍳', talents: ['smart'], desc: '팁이 늘어요' },
    serve: { name: '서빙', emoji: '🏃', talents: ['strong'], desc: '손님이 더 와요' },
    host: { name: '손님 맞이', emoji: '💗', talents: ['kind', 'charm'], desc: '별점·💗가 늘어요' },
  },
};
export const CAFE_MENU = {
  cookie: { name: '멍쿠키', emoji: '🍪', level: 1 },
  milk: { name: '따뜻한 우유', emoji: '🥛', level: 1 },
  carrot: { name: '당근 머핀', emoji: '🥕', level: 1 },
  fish: { name: '생선 구이', emoji: '🐟', level: 1 },
  cake: { name: '딸기 케이크', emoji: '🍰', level: 2 },
  tea: { name: '대나무 차', emoji: '🍵', level: 3 },
  pudding: { name: '푸딩', emoji: '🍮', level: 4 },
  pancake: { name: '구름 팬케이크', emoji: '🥞', level: 5 },
};
export const CAFE_GUESTS = {
  cat: { name: '고양이', emoji: '🐱', fav: 'fish', level: 1 },
  bunny: { name: '토끼', emoji: '🐰', fav: 'carrot', level: 1 },
  hamster: { name: '햄스터', emoji: '🐹', fav: 'cookie', level: 1 },
  duck: { name: '오리', emoji: '🦆', fav: 'milk', level: 2 },
  penguin: { name: '펭귄', emoji: '🐧', fav: 'cake', level: 2 },
  panda: { name: '판다', emoji: '🐼', fav: 'tea', level: 3 },
  fox: { name: '여우', emoji: '🦊', fav: 'pudding', level: 4 },
  owl: { name: '부엉이', emoji: '🦉', fav: 'pancake', level: 5 },
  unicorn: { name: '유니콘', emoji: '🦄', fav: 'pancake', level: 6, rare: true },
};

// ---------- ♨️ 온천 (하루 한 번) ----------
export const SPA = { cleanliness: 100, affection: 15, exp: 8, fluff: 3 };

// ---------- 🏕️ 캠핑장: 꿈 엿보기 (하루 한 번, 꿈 앨범에 모여요) ----------
// {friend}·{fdog}가 있으면 친구 강아지가 꿈에 나와요 (친구가 없으면 다른 꿈)
export const DREAMS = {
  cloud: { title: '구름 위 산책', scene: '☁️🐾☁️', text: '{name}(이)가 폭신한 구름 위를 깡총깡총 걸어요. 구름이 솜사탕 맛이래요!' },
  bone: { title: '왕뼈다귀 발견', scene: '🦴✨🦴', text: '집보다 큰 뼈다귀를 발견했어요! {name}(이)가 꼬리를 붕붕 흔들어요.', coins: 5 },
  chef: { title: '요리사 {name}', scene: '👨‍🍳🍰🍪', text: '{name}(이)가 하얀 모자를 쓰고 케이크를 굽는 꿈을 꿔요. 냠냠!' },
  space: { title: '우주 여행', scene: '🚀🌙⭐', text: '로켓을 타고 달나라에 갔어요. 달에서도 뼈다귀 냄새가 난대요!' },
  sea: { title: '바닷속 모험', scene: '🐠🫧🐙', text: '{name}(이)가 문어 친구랑 바닷속에서 숨바꼭질을 해요.' },
  candy: { title: '사탕 숲', scene: '🍭🍬🍫', text: '나무마다 사탕이 주렁주렁! 한 입 먹었더니 너무 달아서 깜짝!' },
  flying: { title: '하늘을 나는 꿈', scene: '🪽🐶🌈', text: '귀가 날개가 되어 무지개 위를 훨훨 날아요.', hearts: 1 },
  king: { title: '멍뭉 왕국', scene: '👑🏰🐾', text: '{name}(이)가 멍뭉 왕국의 임금님이 됐어요. 첫 명령은… 간식 파티!' },
  snow: { title: '눈사람 친구', scene: '⛄❄️🧣', text: '눈사람이 목도리를 빌려줬어요. {name}(이)가 코를 톡 대요.' },
  concert: { title: '멍멍 콘서트', scene: '🎤🎶🐶', text: '무대 위에서 {name}(이)가 노래를 불러요. 관객 모두가 떼창!' },
  friendPlay: { title: '{fdog}랑 놀기', scene: '🐶💕🐶', text: '{friend}네 {fdog}랑 들판에서 공놀이를 해요. 서로 공을 양보해요!', friend: true, hearts: 1 },
  friendPicnic: { title: '{fdog}랑 소풍', scene: '🧺🌸🐾', text: '{friend}네 {fdog}랑 도시락을 나눠 먹는 꿈이에요. 제일 맛있는 건 반씩!', friend: true, coins: 5 },
};

// ---------- 📰 멍뭉 뉴스 (친구들 소식 + 재미 뉴스) ----------
export const FUN_NEWS = [
  '놀이터에 무지개 간식 트럭이 나타났다는 소문이 있어요! 🌈🚚',
  '오늘은 산책하기 좋은 날씨! 멍뭉 기상청 발표 ☀️',
  '멍뭉 카페의 인기 메뉴 1위는 멍쿠키래요 🍪',
  '전설의 유니콘 손님을 봤다는 제보가 들어왔어요 🦄',
  '마당을 파다가 반짝이는 무언가를 찾은 강아지가 있대요 ✨',
  '이번 주 멍뭉런 1등은 누구일까요? 🏃',
  '온천에서 나온 강아지들이 뽀송뽀송하다는 소식 ♨️',
  '밤하늘에 강아지 모양 별자리가 떴대요 🌌',
];

// ---------- 🏃 멍뭉런: 출발 전 아이템 · 끝나고 보물 상자 ----------
export const RUN_BOOSTERS = {
  hp: { name: '튼튼 체력', emoji: '💪', desc: '체력 +40으로 출발', price: 15 },
  magnet: { name: '간식 자석', emoji: '🧲', desc: '처음 20초 동안 간식을 끌어당겨요', price: 20 },
  dash: { name: '부스트 출발', emoji: '🚀', desc: '처음 4초는 무적으로 슝!', price: 15 },
  fever: { name: '피버 준비', emoji: '🔥', desc: '피버 게이지를 반 채우고 출발', price: 20 },
  revive: { name: '천사 날개', emoji: '🪽', desc: '넘어지면 한 번 공짜로 이어 달려요', price: 25 },
};
// 🪽 이어 달리기: 넘어지거나 구멍에 빠지면 코인으로 한 판에 두 번까지 이어 달려요
export const RUN_REVIVE = { prices: [20, 40], max: 2, hp: 0.6 };
export const RUN_CHESTS = {
  everyM: 500, // 이만큼 달릴 때마다 보물 상자 하나
  max: 3,
  maxSpeedM: 32, // 1초에 이만큼보다 멀리는 못 달려요 (거리 확인용)
  rewards: [
    { kind: 'coins', min: 8, max: 20, weight: 60 },
    { kind: 'treat', weight: 25 },
    { kind: 'boost', boost: 'bus', weight: 10 },
    { kind: 'hearts', n: 1, weight: 5 },
  ],
};

// ---------- 🎂 강아지 생일 · 별자리 · 탄생화 ----------
// [시작 날짜(MM-DD), 키, 이름, 이모지, 성격 한마디]
export const ZODIAC = [
  ['01-20', 'aquarius', '물병자리', '🏺', '친구가 많은 인기쟁이 멍뭉이'],
  ['02-19', 'pisces', '물고기자리', '🐟', '마음이 따뜻한 꿈나라 멍뭉이'],
  ['03-21', 'aries', '양자리', '🐏', '언제나 1등으로 달려가는 용감한 멍뭉이'],
  ['04-20', 'taurus', '황소자리', '🐂', '맛있는 간식을 제일 잘 아는 미식가 멍뭉이'],
  ['05-21', 'gemini', '쌍둥이자리', '👯', '궁금한 게 많은 호기심 대장 멍뭉이'],
  ['06-22', 'cancer', '게자리', '🦀', '가족을 제일 아끼는 다정한 멍뭉이'],
  ['07-23', 'leo', '사자자리', '🦁', '무대에 서면 반짝이는 스타 멍뭉이'],
  ['08-23', 'virgo', '처녀자리', '🌾', '장난감 정리를 잘하는 꼼꼼 멍뭉이'],
  ['09-23', 'libra', '천칭자리', '⚖️', '간식도 사이좋게 나누는 평화 멍뭉이'],
  ['10-23', 'scorpio', '전갈자리', '🦂', '숨은 보물을 척척 찾는 탐정 멍뭉이'],
  ['11-23', 'sagittarius', '사수자리', '🏹', '새로운 곳을 좋아하는 모험가 멍뭉이'],
  ['12-22', 'capricorn', '염소자리', '🐐', '끝까지 해내는 노력파 멍뭉이'],
];
export const BIRTH_FLOWERS = ['스노드롭', '제비꽃', '수선화', '데이지', '은방울꽃', '장미', '연꽃', '해바라기', '코스모스', '금잔화', '국화', '포인세티아'];
export const BIRTHDAY = {
  coins: 50, hearts: 5, item: 'bd_party_hat', treat: 'cake', // 생일 선물
  cheerCoins: 5, // 친구 생일을 축하해 주면 나도 코인
  cheerHearts: 1, maxCheerHearts: 10, // 축하 한 번에 생일 주인에게 💗
  changeDays: 60, // 생일을 다시 바꾸려면 이만큼 기다려요
  soonDays: 7, // 이만큼 남으면 "곧 생일!"
  wishes: ['친구가 더 많아지게 해 주세요', '간식을 배 터지게 먹게 해 주세요', '멍뭉런 1등 하게 해 주세요', '우리 가족 모두 건강하게 해 주세요', '매일매일 산책 가게 해 주세요'],
};

// ---------- 📅 멍뭉달력: 처음 한 날들 (자동으로 적혀요) ----------
export const FIRSTS = {
  journal: ['📔', '처음으로 일기를 쓴 날'],
  feed: ['🍚', '처음으로 밥을 먹여 준 날'],
  train: ['🎓', '처음으로 훈련 수업을 들은 날'],
  school: ['🏫', '처음 학교에 간 날'],
  run: ['🏃', '처음 멍뭉런을 달린 날'],
  catch: ['🍖', '처음 간식 받기 놀이를 한 날'],
  visit: ['🏠', '처음 친구 집에 놀러 간 날'],
  trade: ['🔄', '처음 친구와 선물을 바꾼 날'],
  gacha: ['🎁', '처음 캡슐 뽑기를 한 날'],
  coop: ['🤝', '처음 친구와 협동 놀이를 한 날'],
  tag: ['🏃', '처음 술래잡기를 한 날'],
  treasure: ['💎', '처음 보물을 찾은 날'],
  goal: ['⚽', '처음 골을 넣은 날'],
  champion: ['🏆', '패션쇼에서 처음 1등 한 날'],
  trick: ['🎵', '처음 개인기를 보여 준 날'],
  cafe: ['☕', '처음 카페 문을 연 날'],
  plaza: ['🌳', '처음 놀이터에 간 날'],
  dig: ['⛏️', '처음 마당을 파 본 날'],
  spa: ['♨️', '처음 온천에 간 날'],
  dream: ['🌙', '처음 꿈을 엿본 날'],
  letter: ['💌', '처음 편지를 받은 날'],
  certBasic: ['📜', '처음 자격증을 딴 날'],
  equip: ['🎀', '처음 꾸며 준 날'],
};

// ---------- 📔 멍뭉 일기장 ----------
// 하루 한 편. 친구 공개로 하면 친구들만 볼 수 있어요 (모르는 사람은 못 봐요)
export const JOURNAL = {
  coins: 10, hearts: 1, // 그날 처음 쓰면
  titleMax: 20, bodyMax: 200, lines: 8,
  weathers: ['☀️', '⛅', '🌧️', '❄️', '🌈', '🌙'],
  moods: [['😊', '기뻐요'], ['😆', '신나요'], ['🥰', '행복해요'], ['😴', '졸려요'], ['😢', '슬퍼요'], ['😠', '화나요'], ['🤔', '궁금해요']],
  reactions: ['💗', '😂', '👍', '🥹', '🐶'],
  feedDays: 14,
  hideAt: 2, // 서로 다른 친구 둘이 신고하면 그 일기는 숨겨요
  prompts: [
    '오늘 {dog}(이)랑 뭐 하고 놀았어?', '오늘 제일 맛있었던 건?', '오늘 제일 웃겼던 일은?', '{dog}에게 하고 싶은 말은?',
    '내일은 뭐 하고 싶어?', '오늘 새로 알게 된 것은?', '오늘 고마웠던 사람은?', '오늘 기분을 날씨로 말하면?',
  ],
};

// ---------- 🌲 탐험 숲 (귀여운 전투, 새 앱) ----------
// 장난꾸러기 몬스터를 "멍!" 짖기·박치기·개인기로 이기면 "펑!" 하고 착해져서 친구 도감에 모여요. 피·쓰러짐 없음.
// 층마다 강화 3개 중 1개 (판마다 달라요), 5층마다 체크포인트, 10층은 보스. 하루 3판까지 보상 (돈·광고로 안 팔아요).
export const FOREST = {
  needLevel: 10,
  dailyRuns: 3,
  floors: 10, checkpointEvery: 5,
  minMsPerFloor: 5000, // 한 층에 최소 이만큼은 걸려요 (기록 검사)
  coinsPerFriend: [1, 3], // 몬스터 친구 한 마리가 떨어뜨리는 간식 코인 (최소·최대)
  treasureCoins: 15, maxTreasurePerFloor: 1,
  expPerFloor: 4, bossExp: 30,
  talentGain: { strong: 2, curious: 1 },
  zones: [
    { id: 'woods', name: '나무 숲', emoji: '🌳', ground: 0xcde8b0, dark: 0x9fcf86, prop: '🌳', monsters: ['dust', 'squirrel', 'mushroom'], boss: 'raccoon', power: 1 },
    { id: 'cave', name: '버섯 동굴', emoji: '🍄', ground: 0xe3d6f0, dark: 0xb9a6d6, prop: '🍄', monsters: ['mushroom', 'bat', 'slime'], boss: 'kingshroom', power: 1.5 },
    { id: 'crystal', name: '수정 동굴', emoji: '💎', ground: 0xd3eef5, dark: 0x9fd0e0, prop: '💎', monsters: ['shadowcat', 'bat', 'golem'], boss: 'dragon', power: 2.1 },
  ],
  // move: chase(쫓아와요) · shoot(멀리서 던져요) · dash(웅크렸다 돌진) · hop(통통 튀어요)
  monsters: {
    dust: { name: '먼지 뭉치', emoji: '🌫️', hp: 2, speed: 55, move: 'chase', desc: '데굴데굴 굴러와서 부딪혀요' },
    squirrel: { name: '심술 다람쥐', emoji: '🐿️', hp: 2, speed: 45, move: 'shoot', shot: '🌰', desc: '멀리서 도토리를 던져요' },
    mushroom: { name: '재채기 버섯', emoji: '🍄', hp: 3, speed: 25, move: 'shoot', shot: '✨', burst: 6, desc: '에취! 포자를 사방으로' },
    bat: { name: '장난 박쥐', emoji: '🦇', hp: 2, speed: 85, move: 'hop', desc: '이리저리 날아다녀요' },
    slime: { name: '말랑 젤리', emoji: '🫧', hp: 3, speed: 50, move: 'hop', desc: '통통 튀어서 덮쳐요' },
    shadowcat: { name: '그림자 고양이', emoji: '🐈‍⬛', hp: 3, speed: 60, move: 'dash', desc: '웅크렸다가 휙 돌진해요' },
    golem: { name: '돌돌 골렘', emoji: '🗿', hp: 6, speed: 30, move: 'chase', desc: '느리지만 아주 튼튼해요' },
    raccoon: { name: '대왕 심술 너구리', emoji: '🦝', hp: 26, speed: 55, move: 'boss', shot: '🌰', boss: true, desc: '숲의 대장. 도토리 폭탄!' },
    kingshroom: { name: '버섯 임금님', emoji: '🍄', hp: 36, speed: 40, move: 'boss', shot: '✨', boss: true, desc: '포자 폭풍을 일으켜요' },
    dragon: { name: '꼬마 수정 용', emoji: '🐉', hp: 48, speed: 60, move: 'boss', shot: '💎', boss: true, desc: '수정 조각을 뿜어요' },
  },
  // 층마다 고르는 강화 (이번 판에만)
  upgrades: {
    barkRange: { name: '우렁찬 멍!', emoji: '📣', desc: '짖기 범위 +30%' },
    barkPower: { name: '센 멍!', emoji: '💥', desc: '짖기 힘 +1' },
    dashCd: { name: '날쌘 박치기', emoji: '💨', desc: '박치기 다시 쓰기 -30%' },
    spinCd: { name: '빙글빙글 달인', emoji: '🌀', desc: '빙글 기술 다시 쓰기 -30%' },
    heart: { name: '튼튼 하트', emoji: '💖', desc: '최대 하트 +1, 다 채워요' },
    heal: { name: '꿀맛 간식', emoji: '🍖', desc: '하트 2칸 회복' },
    magnet: { name: '간식 자석', emoji: '🧲', desc: '코인이 멀리서도 와요' },
    speed: { name: '가벼운 발', emoji: '👟', desc: '이동 속도 +15%' },
    double: { name: '메아리 멍!', emoji: '🔊', desc: '짖으면 한 번 더 울려요' },
  },
};

// ---------- 🛡️ 멍뭉 디펜스: 간식 창고를 지켜라! (새 앱) ----------
// 장난꾸러기 몬스터가 구불구불한 길을 따라 간식 창고로 와요. 길가 자리에 강아지 친구를 세워 막고, 내 강아지(영웅)는 직접 달려가 "멍!".
// 풀숲 안의 몬스터는 숨어서 안 보여요 (황구·영웅만 찾아내요). 몬스터를 이기면 "펑!" 착해져서 친구 도감에.
// 판: 웨이브 6~10개, 남은 창고 간식으로 별 1~3. 3지역 × 10스테이지, 뒤로 갈수록 길이 복잡하고 몬스터가 섞여요 ↔ 보상도 커져요.
export const DEFENSE = {
  needLevel: 3,
  dailyRewarded: 5, // 하루 보상 판 (별 처음 받기 보너스는 언제나)
  cols: 9, rows: 14, // 맵 칸 (세로 화면)
  lives: 20, startCoins: 110, waveBonus: 20, earlyBonus: 10,
  minMsPerWave: 4000, // 기록 검사: 웨이브 하나에 최소 이만큼
  stars: [1, 10, 18], // 남은 간식이 이만큼 이상이면 별 1·2·3
  reward: { base: 8, perStage: 1.3, starFirst: 15, exp: 3, expPerStar: 2 },
  talentGain: { smart: 2, strong: 1 },
  // 맵: paths = 칸 좌표 꺾은선 (화면 밖 → 창고). bushes = 풀숲 칸, water = 개울 칸 (길이 지나면 다리)
  maps: {
    curve: { name: '꼬불 숲길', paths: [[[4, -1], [4, 2], [1, 2], [1, 6], [7, 6], [7, 10], [4, 10], [4, 14]]], bushes: [[1, 4], [7, 8]], water: [] },
    zigzag: { name: '지그재그 언덕', paths: [[[1, -1], [1, 3], [7, 3], [7, 6], [1, 6], [1, 9], [7, 9], [7, 12], [4, 12], [4, 14]]], bushes: [[4, 3], [4, 9]], water: [] },
    creek: { name: '개울 다리', paths: [[[7, -1], [7, 4], [2, 4], [2, 9], [6, 9], [6, 12], [4, 12], [4, 14]]], bushes: [[4, 4], [2, 7]], water: [[0, 6], [1, 6], [2, 6], [3, 6], [4, 6], [5, 6], [6, 6], [7, 6], [8, 6]] },
    fork: { name: '두 갈래 길', paths: [[[1, -1], [1, 5], [4, 5], [4, 14]], [[7, -1], [7, 8], [4, 8]]], bushes: [[1, 3], [7, 5], [4, 11]], water: [] },
    snake: { name: '뱀 길', paths: [[[-1, 1], [7, 1], [7, 4], [1, 4], [1, 7], [7, 7], [7, 10], [1, 10], [1, 12], [4, 12], [4, 14]]], bushes: [[4, 1], [4, 7], [4, 10]], water: [] },
    twin: { name: '양쪽 입구', paths: [[[-1, 2], [2, 2], [2, 9], [4, 9], [4, 14]], [[9, 5], [6, 5], [6, 9], [4, 9]]], bushes: [[2, 6], [6, 7]], water: [[0, 11], [1, 11], [2, 11], [3, 11], [4, 11], [5, 11], [6, 11], [7, 11], [8, 11]] },
  },
  areas: [
    { id: 'woods', name: '나무 숲', emoji: '🌳', grass: 0xb9e09a, grass2: 0xa6d488, path: 0xe9d2a6, deco: '🌳', maps: ['curve', 'zigzag', 'creek', 'fork', 'snake'], monsters: ['dust', 'squirrel', 'slime', 'bat'], boss: 'raccoon', power: 1 },
    { id: 'cave', name: '버섯 동굴', emoji: '🍄', grass: 0xd8c9ea, grass2: 0xc8b6e0, path: 0xe8dcc6, deco: '🍄', maps: ['zigzag', 'fork', 'twin', 'snake', 'creek'], monsters: ['dust', 'mushroom', 'bat', 'slime', 'shadowcat'], boss: 'kingshroom', power: 1.7 },
    { id: 'crystal', name: '수정 동굴', emoji: '💎', grass: 0xc9e8f0, grass2: 0xb4dcea, path: 0xe6e6f0, deco: '💎', maps: ['twin', 'snake', 'fork', 'creek', 'zigzag'], monsters: ['bat', 'shadowcat', 'mushroom', 'golem', 'slime'], boss: 'dragon', power: 2.8 },
  ],
  // 몬스터 (그림·이름은 FOREST.monsters를 같이 써요): 체력·속도(칸/초)·창고 간식을 먹는 양·코인·특징
  monsters: {
    dust: { hp: 6, speed: 1.0, eat: 1, coins: 3 },
    squirrel: { hp: 8, speed: 0.95, eat: 1, coins: 3 },
    slime: { hp: 10, speed: 0.9, eat: 1, coins: 4, split: 2 }, // 터지면 작은 젤리 2개
    bat: { hp: 5, speed: 1.6, eat: 1, coins: 4, fly: true }, // 풀숲에 안 숨어요
    mushroom: { hp: 14, speed: 0.7, eat: 1, coins: 5, heal: 3 }, // 주변 몬스터를 조금씩 회복
    shadowcat: { hp: 10, speed: 1.1, eat: 1, coins: 5, dash: true }, // 가끔 휙 앞으로
    golem: { hp: 34, speed: 0.55, eat: 2, coins: 9, armor: 2 }, // 약한 공격은 덜 아파요
    raccoon: { hp: 260, speed: 0.45, eat: 10, coins: 50, boss: true },
    kingshroom: { hp: 300, speed: 0.4, eat: 10, coins: 60, boss: true, heal: 6 },
    dragon: { hp: 340, speed: 0.5, eat: 10, coins: 70, boss: true, armor: 3 },
  },
  // 지키는 강아지 (그림이 있는 견종). unlock = 몇 번째 스테이지부터 쓸 수 있는지
  // kind: bark(주변 전부+느리게) · ball(한 마리 멀리) · bite(가까이 세게) · bubble(맞은 곳 주변+느리게) · dig(길에 구멍 함정) · cheer(옆 강아지 빨라짐) · treat(코인) · howl(아주 멀리, 풀숲도 찾아요)
  towers: {
    pomeranian: { name: '왈왈 포메', kind: 'bark', cost: 50, unlock: 1, dmg: [1, 2, 3], range: [1.6, 1.8, 2.0], rate: [1.1, 1.0, 0.9], slow: [0.3, 0.35, 0.45], desc: '주변 몬스터를 모두 느리게' },
    corgi: { name: '공 던지는 코기', kind: 'ball', cost: 60, unlock: 1, dmg: [3, 5, 8], range: [2.6, 2.9, 3.2], rate: [0.9, 0.8, 0.7], desc: '멀리 있는 한 마리에게 공!' },
    jindo: { name: '용감한 진돗개', kind: 'bite', cost: 80, unlock: 2, dmg: [7, 12, 18], range: [1.3, 1.4, 1.5], rate: [1.0, 0.9, 0.8], desc: '가까이 오면 세게 앙!' },
    bichon: { name: '비눗방울 비숑', kind: 'bubble', cost: 90, unlock: 4, dmg: [2, 3, 5], range: [2.2, 2.4, 2.6], rate: [1.5, 1.4, 1.2], splash: 0.9, slow: [0.4, 0.45, 0.55], desc: '맞은 곳 주변까지 퐁퐁' },
    maltese: { name: '간식 말티즈', kind: 'treat', cost: 70, unlock: 6, coins: [8, 12, 18], rate: [9, 8, 7], desc: '간식 코인을 꾸준히 모아요' },
    shiba: { name: '땅파기 시바', kind: 'dig', cost: 100, unlock: 8, dmg: [6, 10, 15], range: [1.8, 2.0, 2.2], rate: [3.5, 3.0, 2.5], stun: [1.2, 1.5, 1.8], desc: '길에 구멍! 빠지면 잠깐 멈춰요' },
    poodle: { name: '응원단장 푸들', kind: 'cheer', cost: 90, unlock: 11, range: [1.5, 1.5, 1.6], boost: [0.2, 0.3, 0.4], desc: '옆 강아지들이 더 빨리 공격' },
    jindo_hwang: { name: '멀리 짖는 황구', kind: 'howl', cost: 120, unlock: 14, dmg: [10, 16, 24], range: [4, 4.5, 5], rate: [2.2, 2.0, 1.8], desc: '아주 멀리! 풀숲에 숨은 몬스터도 찾아요' },
  },
  upgradeCost: [0.8, 1.3], // 강화 비용 = 처음 비용 × 이만큼
  sellBack: 0.6,
  hero: { dmg: [2, 3, 4], range: 1.4, rate: 0.8, speed: 2.6, skillCd: 18, skillDmg: 8, skillRange: 2.2 },
  // 📣 친구 강아지 부르기: 판마다 친구 1명, 같은 친구는 하루 한 번. 견종에 맞는 기술, 친구 강아지 레벨만큼 세져요.
  // 판을 깨면 그 친구에게 고마움 편지(코인)와 친밀도.
  helper: {
    thanksCoins: 5, powerPerLevel: 0.03, // 레벨 1마다 힘 +3%
    tiers: [10, 20], // 이 레벨부터 강화 1·2단계 기술
    // 견종 → 기술 (지키는 강아지 종류)
    kinds: {
      corgi: 'corgi', dalmatian: 'corgi', yorkie_kiriku: 'corgi', yorkie_gun: 'corgi', yorkie_pichu: 'corgi',
      pomeranian: 'pomeranian', chihuahua: 'pomeranian', border_collie: 'pomeranian',
      jindo: 'jindo', husky: 'jindo', pug: 'jindo',
      bichon: 'bichon', mini_bichon: 'bichon', samoyed: 'bichon', bipoo_kiki: 'bichon',
      maltese: 'maltese', big_maltese: 'maltese',
      shiba: 'shiba', dachshund: 'shiba',
      poodle: 'poodle',
      jindo_hwang: 'jindo_hwang', beagle: 'jindo_hwang',
    },
  },
};
