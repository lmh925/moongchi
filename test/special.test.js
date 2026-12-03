import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { Game } from '../server/game.js';
import { Auth } from '../server/auth.js';
import { Friends } from '../server/friends.js';
import { Progress } from '../server/progress.js';
import { talentEffects, applyAction } from '../shared/rules.js';
import { SpecialCodes } from '../server/specialcodes.js';
import { RENAME_PRICE, TREASURE, SPECIALS, SPECIAL_PERKS, ITEMS } from '../shared/data.js';

function setup() {
  let now = Date.UTC(2026, 8, 26, 3);
  const db = openDb(':memory:');
  const game = new Game(db, { now: () => now, rng: () => 0 });
  const auth = new Auth(db, { now: () => now });
  const friends = new Friends(db, game);
  game.progress = new Progress(db, { game, friends, rng: () => 0 });
  return { db, game, auth };
}
// 테스트용: 스페셜 이름이면 그 스페셜 친구로 데려와요 (실제 게임은 스페셜 코드로)
const spOf = (name) => Object.keys(SPECIALS).find((k) => SPECIALS[k].name === name.replace(/\s+/g, '')) ?? null;
const make = (game, auth, nick, name, breed = 'corgi') => {
  const { userId } = auth.signup(nick, '1234');
  const dog = game.createDog(userId, { name, breed, personality: 'sweet', special: spOf(name) });
  return { userId, dog };
};

test('이름으로는 스페셜이 되지 않아요, 스페셜 코드로 데려온 친구는 이름을 바꿔도 그대로', () => {
  const { game, auth } = setup();
  const { userId: u1 } = auth.signup('이름만', '1234');
  const plain = game.createDog(u1, { name: '뭉치', breed: 'corgi', personality: 'sweet' });
  assert.equal(plain.special ?? null, null, '이름만으로는 안 돼요');
  assert.equal(plain.breed, 'corgi');
  const { userId, dog } = make(game, auth, '누구나', '뭉치', 'corgi');
  assert.equal(dog.special, 'mungchi');
  assert.equal(dog.breed, 'mini_bichon');
  assert.equal(dog.baseBreed, 'corgi');
  assert.ok(game.dogView(dog).titles.includes('sp_mungchi'), '스페셜 칭호');
  game.addCoins(userId, 100);
  const coins = game.getUser(userId).coins;
  const r1 = game.renameDog(userId, '초코');
  assert.deepEqual(r1.events, []);
  assert.equal(game.loadDog(userId).breed, 'mini_bichon', '이름을 바꿔도 스페셜 그대로');
  assert.equal(game.getUser(userId).coins, coins - RENAME_PRICE);
  assert.throws(() => game.renameDog(userId, '초코'), /같아요/);
});

test('스페셜 코드: 만들기·확인·한 번만 쓰기·막기', () => {
  const { db, game, auth } = setup();
  const codes = new SpecialCodes(db, { now: () => game.now() });
  const [c1] = codes.create({ special: 'kiriku', count: 1, note: '테스트' });
  assert.match(c1, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.equal(codes.check(c1.toLowerCase().replace('-', ' ')).special, 'kiriku', '대소문자·띄어쓰기 상관없이');
  assert.throws(() => codes.check('AAAA-BBBB'), /맞지 않아요/);
  assert.throws(() => codes.create({ special: 'nope' }), /없는/);
  const { userId } = auth.signup('코드친구', '1234');
  const dog = game.createDog(userId, { name: '초코', breed: 'maltese', personality: 'sweet', special: codes.check(c1).special });
  codes.redeem(c1, { userId, dogId: dog.id, nickname: '코드친구' });
  assert.equal(dog.breed, 'yorkie_kiriku');
  assert.throws(() => codes.check(c1), /다 쓴/);
  const list = codes.list();
  assert.equal(list[0].uses, 1);
  assert.equal(list[0].usedBy[0].nickname, '코드친구');
  const [multi] = codes.create({ special: 'kiki', uses: 2 });
  codes.disable(multi);
  assert.throws(() => codes.check(multi), /더 이상/);
  codes.disable(multi, false);
  assert.equal(codes.check(multi).special, 'kiki');
});

test('원조 코드: 스페셜마다 한 계정만, 틀린 코드는 안 돼요', () => {
  const { game, auth } = setup();
  const a = make(game, auth, '가족이', '뽀식이');
  const b = make(game, auth, '다른애', '뽀식이');
  const c = make(game, auth, '평범이', '초코');
  assert.throws(() => game.claimOriginal(a.userId, 'x', null), /준비되지/);
  assert.throws(() => game.claimOriginal(a.userId, 'wrong', 'secret123'), /맞지/);
  assert.throws(() => game.claimOriginal(c.userId, 'secret123', 'secret123'), /스페셜 친구만/);
  const dog = game.claimOriginal(a.userId, 'secret123', 'secret123');
  assert.equal(dog.original, true);
  assert.equal(dog.title, 'sp_bbosik');
  assert.throws(() => game.claimOriginal(b.userId, 'secret123', 'secret123'), /이미 있어요/);
  // 놀이터에서도 원조·스페셜 표시는 보여요 (레벨은 숨김)
  const pub = game.plazaDog(game.loadDog(a.userId));
  assert.equal(pub.special, 'bbosik');
  assert.equal(pub.original, true);
  assert.equal(pub.level, undefined);
  // 이름을 바꿔도 원조는 그대로예요 (스페셜은 이름이 아니라 강아지에 붙어 있어요)
  game.addCoins(a.userId, 100);
  game.renameDog(a.userId, '구름');
  assert.equal(game.loadDog(a.userId).original, true);
});

test('스페셜 효과: 키리쿠 힌트, 건 체력, 뽀식이 쓰다듬기', () => {
  assert.ok(talentEffects({}, 'kiriku').warmRadius > TREASURE.warmRadius);
  assert.equal(talentEffects({}, 'gun').runnerHp, 30);
  assert.equal(talentEffects({}, 'gun').runnerShield, 1);
  assert.equal(talentEffects({}, 'pichu').runnerJumps, 3);
  assert.equal(talentEffects({}, 'mungchi').runnerMagnet, true);
  assert.equal(talentEffects({}, null).runnerJumps, 2);
  const base = { personality: 'smart', fullness: 80, cleanliness: 80, affection: 40, fluff: 0, exp: 0, stage: 0 };
  const normal = applyAction(base, 'pet').dog.affection;
  const big = applyAction({ ...base, special: 'bbosik' }, 'pet').dog.affection;
  assert.equal(big - normal, 3);
});

test('요크 삼형제가 모두 모이면 배지', () => {
  const { game, auth } = setup();
  const k = make(game, auth, '형제일', '키리쿠');
  const g = make(game, auth, '형제이', '건');
  const p = make(game, auth, '형제삼', '피츄');
  const entries = [k, g, p].map((x) => ({ userId: x.userId, special: x.dog.special }));
  assert.equal(game.trioGathering(k.userId, entries.slice(0, 1)), null);
  assert.deepEqual(game.trioGathering(g.userId, entries.slice(0, 2)), { names: ['키리쿠', '건'], all: false });
  const all = game.trioGathering(p.userId, entries);
  assert.equal(all.all, true);
  assert.ok(game.progress.view(k.userId).badges.includes('trio'));
  assert.equal(Object.values(SPECIALS).filter((s) => s.trio).length, 3);
});

test('스페셜 친구 혜택: 시작 선물(경험치·코인·전용 소품)은 한 마리당 한 번, 경험치 +20%', () => {
  const { game, auth } = setup();
  const m = make(game, auth, '뭉치주인', '뭉치', 'bichon');
  const coins0 = game.getUser(m.userId).coins;
  const ev = game.specialGifts(m.userId);
  const gift = ev.find((e) => e.type === 'specialGift');
  assert.deepEqual([gift.key, gift.item], ['mungchi', 'sp_cloud_pin']);
  assert.ok(ev.some((e) => e.type === 'levelUp'), '시작 선물로 레벨이 올라요');
  assert.equal(game.loadDog(m.userId).exp, SPECIAL_PERKS.startExp);
  assert.ok(game.getUser(m.userId).owned.includes('sp_cloud_pin'));
  assert.ok(game.getUser(m.userId).coins >= coins0 + SPECIAL_PERKS.startCoins);
  assert.equal(game.specialGifts(m.userId).length, 0, '두 번 받지 않아요');
  // 이름을 바꿨다가 다시 뭉치로 해도 선물은 한 번뿐
  game.addCoins(m.userId, 100);
  game.renameDog(m.userId, '구름');
  game.renameDog(m.userId, '뭉치');
  assert.equal(game.specialGifts(m.userId).length, 0);
  // 경험치 +20%
  const n = make(game, auth, '보통주인', '초코');
  const e1 = game.grant(n.userId, { exp: 10 }) && game.loadDog(n.userId).exp;
  const e0 = game.loadDog(m.userId).exp;
  game.grant(m.userId, { exp: 10 });
  assert.equal(e1, 10);
  assert.equal(game.loadDog(m.userId).exp - e0, 12);
  assert.equal(ITEMS.sp_cloud_pin.gacha, false);
});

test('키키: 참을성 +3, 멍뭉런 첫 이어 달리기 공짜', () => {
  const { game, auth } = setup();
  const k = make(game, auth, '키키네', '키키');
  const dog = game.loadDog(k.userId);
  assert.equal(dog.breed, 'bipoo_kiki');
  game.specialGifts(k.userId);
  assert.ok(game.getUser(k.userId).owned.includes('sp_jelly_pin'));
  const n = make(game, auth, '보통네', '보통');
  assert.equal(game.patience(dog).cap, game.patience(game.loadDog(n.userId)).cap + 3);
  assert.equal(talentEffects({}, 'kiki').runnerFreeRevive, true);
  game.addCoins(k.userId, 100);
  const s = game.startMinigame(k.userId, 'run', {});
  const coins = game.getUser(k.userId).coins;
  assert.equal(game.reviveRun(k.userId, s.gameId).cost, 0);
  assert.ok(game.reviveRun(k.userId, s.gameId).cost > 0, '두 번째부터는 코인');
  assert.ok(game.getUser(k.userId).coins < coins);
});
