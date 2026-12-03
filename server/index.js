import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import { openDb, tx } from './db.js';
import { Game, GameError } from './game.js';
import { Auth } from './auth.js';
import { Friends } from './friends.js';
import { RoomHub } from './rooms.js';
import { Bonds } from './bonds.js';
import { Safety } from './safety.js';
import { PlazaHub } from './plaza.js';
import { TownHub } from './town.js';
import { Shops } from './shops.js';
import { Forest } from './forest.js';
import { Defense } from './defense.js';
import { School } from './school.js';
import { installDevApi } from './devapi.js';
import { loadSettings } from './settings.js';
import { Admin } from './admin.js';
import { SpecialCodes } from './specialcodes.js';
import { CoopHub } from './coop/index.js';
import { Progress } from './progress.js';
import { Trades } from './trades.js';
import { Babies } from './babies.js';
import { Leaderboard } from './leaderboard.js';
import { Asks } from './asks.js';
import { Village } from './village.js';
import { Cafe } from './cafe.js';
import { Extras } from './extras.js';
import { Memories } from './memories.js';
import { Journal } from './journal.js';
import { startBackups } from './backup.js';
import { Stats } from './stats.js';
import QRCode from 'qrcode';
import { checkDogName } from './filter.js';
import { RULES, TRAINING, DOG_SLOTS, SPECIALS } from '../shared/data.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function createServer({ dbFile = process.env.DB_FILE ?? path.join(root, 'data', 'meongmung.db'), speed = Number(process.env.GAME_SPEED) || 1, now, rateLimit = true } = {}) {
  const db = openDb(dbFile);
  const backups = startBackups(db, dbFile);
  const game = new Game(db, { speed, now });
  const auth = new Auth(db, { now });
  const friends = new Friends(db, game);
  const progress = new Progress(db, { game, friends });
  game.progress = progress;
  const bonds = new Bonds(db, { now });

  const app = express();
  const server = http.createServer(app);
  // 📱 새 앱(Capacitor)은 다른 주소(https://localhost 등)에서 오므로 그 주소만 허락해요
  const appOrigins = new Set(['https://localhost', 'http://localhost', 'capacitor://localhost', ...(process.env.CORS_ORIGINS ?? '').split(',').map((x) => x.trim()).filter(Boolean)]);
  const io = new Server(server, { cors: { origin: (origin, cb) => cb(null, !origin || appOrigins.has(origin)) } });
  const safety = new Safety(db, { now });
  const hub = new RoomHub(io, { auth, game, friends, bonds, safety });
  const trades = new Trades(db, { game, friends, safety, progress });
  const babies = new Babies(db, { game, friends, safety, bonds, progress });
  const leaderboard = new Leaderboard(db, { game, friends, safety, progress });
  const asks = new Asks(db, { game, friends });
  game.asks = asks;
  const village = new Village(db, { game, asks });
  game.village = village;
  const cafe = new Cafe(db, { game, friends, asks, village });
  const extras = new Extras(db, { game, friends, asks, village });
  const memories = new Memories(db, { game, friends, progress, asks, notify: (id, ev, data) => hub?.emitToUser(id, ev, data) });
  game.memories = memories;
  const journal = new Journal(db, { game, friends, safety, asks, memories, notify: (id, ev, data) => hub?.emitToUser(id, ev, data) });
  const plaza = new PlazaHub(io, { game, friends, safety, bonds });
  const coop = new CoopHub(io, { game, bonds, safety, plaza, now });
  // 마을에서 친구 신청을 받거나 친구가 되면 바로 알려 줘요
  plaza.onFriend = (fromId, toId, status) => {
    hub.emitToUser(toId, 'friends:changed', {});
    if (status === 'friends') hub.emitToUser(fromId, 'friends:changed', {});
    else hub.emitToUser(toId, 'friends:request', { from: game.getUser(fromId)?.nickname ?? '친구' });
  };
  const town = new TownHub(io, { game, friends, safety, onFriend: plaza.onFriend });
  const shops = new Shops(db, { game });
  const forest = new Forest(db, { game });
  const defense = new Defense(db, { game, friends, bonds });
  const school = new School(db, { game });
  // 여럿이 하는 놀이에서 레벨업·재능이 오르면 그 친구 화면에 바로 알려요
  game.onGrowth = (userId, events) => {
    hub.emitToUser(userId, 'growth', { events });
    if (events.some((e) => e.type === 'grew' || e.type === 'levelUp')) { hub.dogChanged(userId); plaza.dogChanged(userId); town.dogChanged(userId); }
  };
  const stats = new Stats(db, { now: now ?? (() => Date.now()) });
  // 🛠️ 운영자 도구 (사용자 관리 · 이용 정지 · 운영 기록)
  const admin = new Admin(db, { game, auth, stats, friends, hub, safety, now: now ?? (() => Date.now()) });
  const specialCodes = new SpecialCodes(db, { now: () => game.now() });
  hub.isSuspended = (id) => !!admin.suspension(id);
  const suspendText = (sus) => {
    const d = new Date(sus.until + 9 * 3600_000);
    const when = `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${d.getUTCHours()}시`;
    return `운영자 확인 결과 ${when}까지 쉬어야 해요.${sus.reason ? ` (이유: ${sus.reason})` : ''}`;
  };
  server.on('close', () => { try { stats.stop(); } catch { /* DB가 먼저 닫혔으면 그만 */ } });
  io.on('connection', (socket) => {
    plaza.bind(socket); coop.bind(socket); town.bind(socket);
    // 📊 놀이 통계: 어떤 신호를 몇 번 썼는지만 세요 (내용은 남기지 않아요)
    socket.onAny((event, payload) => { try { stats.hit(socket.data.userId, event, payload); } catch { /* 통계는 놀이를 막지 않아요 */ } });
    socket.on('disconnect', () => { try { stats.disconnect(socket.data.userId); } catch { /* 괜찮아요 */ } });
  });

  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY) app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'no-referrer');
    next();
  });
  // ---------- 게임 파일 캐시 관리 ----------
  // 파일 내용으로 버전(BUILD)을 만들고, index.html이 /v/<BUILD>/... 주소로 게임 파일을 불러요.
  // 업데이트되면 주소가 바뀌어서 브라우저·Cloudflare에 남은 옛 파일을 쓸 수 없어요.
  const BUILD = buildId([path.join(root, 'public'), path.join(root, 'shared')]);
  const indexHtml = fs.readFileSync(path.join(root, 'public', 'index.html'), 'utf8')
    .replace('<head>', `<head>\n  <meta name="build" content="${BUILD}">`)
    .replace('/js/main.js', `/v/${BUILD}/js/main.js`)
    .replace('/css/style.css', `/v/${BUILD}/css/style.css`);
  const sendIndex = (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.type('html').send(indexHtml);
  };
  const noCache = { setHeaders: (res) => res.set('Cache-Control', 'no-cache') };
  const forever = { immutable: true, maxAge: '365d' };
  app.get(['/', '/index.html'], sendIndex);
  // 개인정보처리방침 (문의처는 환경 변수 CONTACT_EMAIL)
  const privacyHtml = fs.readFileSync(path.join(root, 'public', 'privacy.html'), 'utf8')
    .replace('{{CONTACT}}', (process.env.CONTACT_EMAIL ?? '운영자에게 문의 (연락처 준비 중)').replace(/[<>&"]/g, ''));
  app.get(['/admin', '/admin/'], (req, res) => { res.set('Cache-Control', 'no-store'); res.sendFile(path.join(root, 'public', 'admin.html')); });
  app.get(['/privacy', '/privacy.html'], (req, res) => { res.set('Cache-Control', 'no-cache'); res.type('html').send(privacyHtml); });
  // 🆕 새 멍뭉고치 (Phaser 앱을 웹으로): /app 에서 열려요. 그림·코드는 오래 저장, index.html은 늘 새로
  const appDir = path.join(root, 'app-dist');
  if (fs.existsSync(path.join(appDir, 'index.html'))) {
    app.get(['/app', '/app/'], (req, res) => { res.set('Cache-Control', 'no-cache'); res.sendFile(path.join(appDir, 'index.html')); });
    app.use('/app', express.static(appDir, { index: false, maxAge: '7d' }));
  }
  app.use('/v/:build/shared', express.static(path.join(root, 'shared'), forever));
  app.use('/v/:build', express.static(path.join(root, 'public'), forever));
  app.use(express.static(path.join(root, 'public'), { ...noCache, index: false }));
  app.use('/shared', express.static(path.join(root, 'shared'), noCache));

  // 간단한 IP별 요청 제한 (로그인/가입 무차별 시도 방지)
  const hits = new Map();
  const limiter = (max, windowMs) => (req, res, next) => {
    if (!rateLimit) return next(); // 자동 테스트에서만 꺼요
    const key = `${req.ip}:${req.path}`;
    const t = Date.now();
    const rec = hits.get(key);
    if (!rec || t - rec.start > windowMs) hits.set(key, { start: t, n: 1 });
    else if (++rec.n > max) return res.status(429).json({ error: '너무 많이 시도했어요. 잠시 후에 다시 해 주세요.' });
    next();
  };
  setInterval(() => {
    const t = Date.now();
    for (const [k, v] of hits) if (t - v.start > 10 * 60_000) hits.delete(k);
  }, 60_000).unref();

  const wrap = (fn) => (req, res) => {
    try {
      res.json(fn(req, res) ?? { ok: true });
    } catch (err) {
      if (err instanceof GameError) return res.status(err.status).json({ error: err.message });
      console.error(err);
      res.status(500).json({ error: '앗, 문제가 생겼어요. 잠시 후 다시 해 주세요.' });
    }
  };

  const authed = (req, res, next) => {
    const token = (req.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
    const userId = auth.userIdForToken(token);
    if (!userId) return res.status(401).json({ error: '다시 로그인해 주세요.' });
    const sus = admin.suspension(userId);
    if (sus) return res.status(403).json({ error: suspendText(sus), suspended: sus });
    req.userId = userId;
    req.token = token;
    next();
  };

  const api = express.Router();
  api.use((req, res, next) => {
    const origin = req.get('origin');
    if (origin && appOrigins.has(origin)) {
      res.set({ 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'content-type, authorization', 'Access-Control-Allow-Methods': 'GET, POST, DELETE', Vary: 'Origin' });
      if (req.method === 'OPTIONS') return res.sendStatus(204);
    }
    next();
  });
  // 📊 놀이 통계: 성공한 요청마다 "어떤 기능"인지만 세요. 자주 오는 조회·관리자 요청은 빼요
  const STATS_SKIP = new Set(['/me', '/config', '/version', '/qr/:code', '/stats/play']);
  api.use((req, res, next) => {
    res.on('finish', () => {
      try {
        const route = req.route?.path;
        if (!route || !req.userId || res.statusCode >= 400 || STATS_SKIP.has(route) || route.startsWith('/admin')) return;
        stats.hit(req.userId, `${req.method} ${route}`, req.body);
      } catch { /* 통계는 놀이를 막지 않아요 */ }
    });
    next();
  });
  api.post('/stats/play', authed, limiter(120, 10 * 60_000), wrap((req) => ({ ok: stats.clientPlay(req.userId, String(req.body?.game ?? ''), req.body?.ms) })));

  api.get('/config', wrap(() => ({ speed })));
  api.get('/version', (req, res) => { res.set('Cache-Control', 'no-store'); res.json({ build: BUILD }); });
  api.post('/signup', limiter(10, 10 * 60_000), wrap((req) => {
    if (req.body?.consent !== true) throw new GameError('보호자와 함께 개인정보처리방침을 읽고 체크해 주세요.');
    return auth.signup(req.body?.nickname, req.body?.pin);
  }));
  api.post('/login', limiter(20, 10 * 60_000), wrap((req) => {
    const r = auth.login(req.body?.nickname, req.body?.pin);
    const sus = admin.suspension(r.userId);
    if (sus) { auth.logout(r.token); throw new GameError(suspendText(sus), 403); }
    return r;
  }));
  api.post('/logout', authed, wrap((req) => { auth.logout(req.token); }));
  api.post('/account/delete', authed, limiter(10, 10 * 60_000), wrap((req) => {
    auth.verifyPin(req.userId, req.body?.pin);
    const friendIds = friends.friendIds(req.userId);
    hub.disconnectUser(req.userId);
    auth.deleteAccount(req.userId, req.body?.pin);
    stats.forget(req.userId);
    for (const id of friendIds) hub.emitToUser(id, 'friends:changed', {});
  }));

  const me = (userId, extra = {}) => {
    const gifts = game.specialGifts(userId);
    const { dog, events } = game.refreshDog(userId);
    events.unshift(...gifts);
    asks.check(userId, dog);
    if (events.length) hub.dogChanged(userId);
    if (extra.visit) events.push(...progress.onMe(userId, dog), ...leaderboard.rewardLastWeek(userId));
    events.push(...babies.deliver(userId));
    const others = game.refreshOthers(userId);
    if (others.length) { events.push(...others); hub.dogsChanged(userId); }
    if (dog) events.push(...memories.checkBirthdays(userId), ...village.autoOpen(userId));
    const user = game.getUser(userId);
    const { events: extraEvents = [], ...rest } = extra;
    const allEvents = [...extraEvents, ...events];
    extras.noteEvents(userId, allEvents);
    memories.noteEvents(userId, allEvents);
    return {
      user,
      dog: game.dogView(dog),
      dogs: game.dogList(userId),
      food: dog ? game.kibble(userId) : null,
      slots: game.dogSlots(userId),
      trainingLeft: Math.max(0, TRAINING.dailyLimit - game.trainingsToday(userId)),
      asks: asks.view(userId),
      village: village.view(userId),
      cafe: cafe.view(userId),
      spaToday: extras.spaToday(userId),
      dreams: extras.dreamView(userId),
      news: extras.news(userId),
      journal: journal.summary(userId),
      progress: dog ? progress.view(userId) : null,
      contest: leaderboard.tiers(userId),
      unreadReports: game.unreadReports(userId),
      pendingFriends: friends.list(userId).incoming.length,
      pendingTrades: trades.pendingFor(userId),
      wishes: babies.list(userId),
      events: allEvents,
      speed,
      serverNow: game.now(),
      ...rest,
    };
  };

  api.get('/me', authed, wrap((req) => {
    const dailyCoins = game.loadDog(req.userId) ? game.claimDaily(req.userId) : 0;
    return me(req.userId, { dailyCoins, visit: true });
  }));

  // ---------- 우편함 · 배지 ----------
  api.get('/mail', authed, wrap((req) => ({ mail: progress.listMail(req.userId) })));
  api.post('/mail/:id/open', authed, wrap((req) => {
    const res = progress.openMail(req.userId, req.params.id);
    if (!res) throw new GameError('그런 편지는 없어요.', 404);
    return { ...me(req.userId, { events: [...res.events, ...(res.capsule?.events ?? [])] }), result: res };
  }));
  api.post('/badges/showcase', authed, wrap((req) => {
    progress.setShowcase(req.userId, req.body?.ids);
    hub.dogChanged(req.userId);
    return me(req.userId);
  }));

  // 친구 코드 QR (휴대폰 카메라로 찍으면 초대 주소가 열려요)
  const qrCache = new Map();
  api.get('/qr/:code', async (req, res) => {
    const code = String(req.params.code).replace(/\.svg$/, '').toUpperCase();
    if (!/^[A-Z0-9]{4,12}$/.test(code)) return res.status(400).json({ error: '코드가 올바르지 않아요.' });
    const origin = `${req.get('x-forwarded-proto') ?? req.protocol}://${req.get('host')}`;
    const key = `${origin}|${code}`;
    if (!qrCache.has(key)) {
      if (qrCache.size > 500) qrCache.clear();
      qrCache.set(key, await QRCode.toString(`${origin}/?code=${code}`, { type: 'svg', margin: 1, color: { dark: '#4a3330', light: '#ffffff' } }));
    }
    res.set('Content-Type', 'image/svg+xml').set('Cache-Control', 'public, max-age=86400').send(qrCache.get(key));
  });

  api.post('/dog', authed, wrap((req) => {
    const name = checkDogName(req.body?.name);
    if (!name.ok) throw new GameError(name.reason);
    const first = !game.loadDog(req.userId);
    // 🎟️ 스페셜 코드가 있으면 그 스페셜 친구로 (코드 쓰기와 강아지 만들기를 한 번에)
    const code = req.body?.specialCode ? String(req.body.specialCode) : null;
    const dog = tx(db, () => {
      const special = code ? specialCodes.check(code).special : null;
      const d = game.createDog(req.userId, { name: name.name, breed: req.body?.breed, personality: req.body?.personality, special });
      if (code) specialCodes.redeem(code, { userId: req.userId, dogId: d.id, nickname: game.getUser(req.userId).nickname });
      return d;
    });
    if (!first) hub.dogsChanged(req.userId);
    const newDog = game.loadDog(req.userId);
    memories.record(req.userId, newDog.id, 'adopt', 'adopt', '🐶', `${newDog.name}(와)과 처음 만난 날`);
    if (req.body?.birthday) { try { memories.setBirthday(req.userId, newDog.id, req.body.birthday); } catch { /* 생일은 나중에 정해도 돼요 */ } }
    return me(req.userId, { visit: true, events: dog.special ? [{ type: 'special', key: dog.special, from: dog.baseBreed }] : [] });
  }));

  // 🎟️ 스페셜 코드 미리 확인 (입양 화면에서 누가 올지 보여 주려고). 틀린 코드를 계속 넣지 못하게 막아요.
  api.post('/special-code/check', authed, limiter(10, 10 * 60_000), wrap((req) => {
    const { special } = specialCodes.check(req.body?.code);
    return { special, breed: SPECIALS[special].breed };
  }));

  // 🎂 생일 · 📅 멍뭉달력
  api.post('/dog/birthday', authed, wrap((req) => {
    const dogId = req.body?.dogId ?? game.loadDog(req.userId)?.id;
    const res = memories.setBirthday(req.userId, dogId, req.body?.date);
    hub.dogChanged(req.userId);
    return { ...me(req.userId, { events: res.events }), birthday: res.birthday };
  }));
  api.post('/birthday/cheer', authed, wrap((req) => ({ ...memories.cheer(req.userId, req.body?.friendId), coinsLeft: game.getUser(req.userId).coins })));
  // 📔 일기장
  api.get('/journal', authed, wrap((req) => journal.mine(req.userId)));
  api.get('/journal/feed', authed, wrap((req) => journal.feed(req.userId)));
  api.post('/journal', authed, wrap((req) => {
    const res = journal.write(req.userId, { weather: req.body?.weather, mood: req.body?.mood, title: req.body?.title, body: req.body?.body, isPublic: !!req.body?.isPublic });
    return { ...me(req.userId, { events: res.events }), result: res };
  }));
  api.post('/journal/:id/react', authed, wrap((req) => journal.react(req.userId, req.params.id, req.body?.emoji)));
  api.post('/journal/:id/report', authed, wrap((req) => journal.report(req.userId, req.params.id, req.body?.reason)));
  api.post('/journal/:id/delete', authed, wrap((req) => journal.remove(req.userId, req.params.id)));
  api.get('/diary', authed, wrap((req) => memories.month(req.userId, req.query?.month)));
  api.post('/diary/comment', authed, wrap((req) => memories.comment(req.userId, req.body?.id, req.body?.text)));
  api.post('/diary/note', authed, wrap((req) => memories.addNote(req.userId, req.body?.day, req.body?.emoji, req.body?.text)));
  api.post('/diary/delete', authed, wrap((req) => memories.deleteNote(req.userId, req.body?.id)));

  api.post('/dog/action', authed, wrap((req) => {
    const res = game.act(req.userId, req.body?.action);
    if (res.events.some((e) => e.type === 'grew')) hub.dogChanged(req.userId);
    return { ...me(req.userId, { events: res.events }), result: { coins: res.coins, exp: res.exp, reaction: res.reaction, refusal: res.refusal, patience: res.patience } };
  }));

  api.post('/dog/clean', authed, wrap((req) => {
    const res = game.cleanPoop(req.userId, String(req.body?.id ?? ''));
    return { ...me(req.userId, { events: res.events }), result: { coins: res.coins } };
  }));
  api.post('/dog/treat', authed, wrap((req) => {
    const res = game.giveTreat(req.userId, String(req.body?.id ?? ''));
    return { ...me(req.userId, { events: res.events }), result: { fav: res.fav, rating: res.rating } };
  }));
  api.post('/shop/treat', authed, wrap((req) => {
    game.buyTreat(req.userId, String(req.body?.id ?? ''));
    return me(req.userId);
  }));
  api.post('/dog/switch', authed, wrap((req) => {
    const res = game.switchDog(req.userId, req.body?.dogId);
    hub.dogsChanged(req.userId);
    plaza.dogChanged(req.userId);
    return me(req.userId, { events: res.events });
  }));
  api.post('/dog/rename', authed, wrap((req) => {
    const name = checkDogName(req.body?.name);
    if (!name.ok) throw new GameError(name.reason);
    const res = game.renameDog(req.userId, name.name);
    hub.dogChanged(req.userId);
    plaza.dogChanged(req.userId);
    return me(req.userId, { events: res.events });
  }));
  // 가족 계정용 원조 코드 (환경 변수 ORIGINAL_CODE). 틀린 코드를 계속 넣지 못하게 막아요.
  api.post('/dog/original', authed, limiter(5, 10 * 60_000), wrap((req) => {
    game.claimOriginal(req.userId, req.body?.code, process.env.ORIGINAL_CODE);
    hub.dogChanged(req.userId);
    plaza.dogChanged(req.userId);
    return me(req.userId);
  }));

  // 🏠 집 구경: 문 설정·차단을 확인하고 그 집 강아지를 보여 줘요 (새 앱 마을에서)
  api.get('/house/:id', authed, wrap((req) => {
    const ownerId = Number(req.params.id);
    const owner = game.getUser(ownerId);
    if (!owner) throw new GameError('그런 집은 없어요.', 404);
    const areFriends = friends.areFriends(req.userId, ownerId);
    const door = safety.isBlocked(req.userId, ownerId) ? { ok: false, reason: '들어갈 수 없는 집이에요.' } : game.canEnterHouse(req.userId, ownerId, { areFriends });
    if (!door.ok) return { ok: false, reason: door.reason, owner: { id: ownerId, nickname: owner.nickname }, door: owner.door };
    const { dog } = game.refreshDog(ownerId);
    return { ok: true, owner: { id: ownerId, nickname: owner.nickname }, door: owner.door, friend: areFriends, dog: game.plazaDog(dog), room: owner.room };
  }));
  // ☕ 가게 거리 타이쿤 (새 앱)
  api.get('/shops', authed, wrap((req) => shops.view(req.userId)));
  api.post('/shops/cafe/open', authed, wrap((req) => shops.open(req.userId)));
  api.post('/shops/cafe/collect', authed, wrap((req) => ({ ...me(req.userId), result: shops.collect(req.userId) })));
  api.post('/shops/cafe/upgrade', authed, wrap((req) => ({ ...me(req.userId), result: shops.upgrade(req.userId, String(req.body?.key ?? '')) })));
  api.post('/shops/cafe/serve/start', authed, limiter(60, 10 * 60_000), wrap((req) => shops.serveStart(req.userId)));
  api.post('/shops/cafe/serve/finish', authed, wrap((req) => {
    const r = shops.serveFinish(req.userId, req.body?.serveId, req.body?.results);
    return { ...me(req.userId, { events: r.events }), result: r };
  }));
  // 🛡️ 멍뭉 디펜스 (새 앱)
  // 🏫 새 멍뭉 학교 (새 앱)
  api.get('/lesson', authed, wrap((req) => school.view(req.userId)));
  api.post('/lesson/start', authed, limiter(60, 10 * 60_000), wrap((req) => school.start(req.userId, String(req.body?.subject ?? ''))));
  api.post('/lesson/finish', authed, wrap((req) => {
    const result = school.finish(req.userId, req.body?.lessonId, req.body ?? {});
    if (result.learned || result.events.length) hub.dogChanged(req.userId);
    return { ...me(req.userId, { events: result.events }), result, school: school.view(req.userId) };
  }));
  api.get('/defense', authed, wrap((req) => defense.view(req.userId)));
  api.get('/defense/helpers', authed, wrap((req) => ({ helpers: defense.helpers(req.userId) })));
  api.post('/defense/start', authed, limiter(40, 10 * 60_000), wrap((req) => defense.start(req.userId, req.body?.stage, req.body?.helperId)));
  api.post('/defense/finish', authed, wrap((req) => {
    const r = defense.finish(req.userId, req.body?.runId, req.body?.report);
    return { ...me(req.userId, { events: r.events }), result: r };
  }));
  // 🌲 탐험 숲 (새 앱, 보류)
  api.get('/forest', authed, wrap((req) => forest.view(req.userId)));
  api.post('/forest/start', authed, limiter(30, 10 * 60_000), wrap((req) => forest.start(req.userId, String(req.body?.zone ?? ''), req.body?.from)));
  api.post('/forest/finish', authed, wrap((req) => {
    const r = forest.finish(req.userId, req.body?.runId, req.body?.report);
    return { ...me(req.userId, { events: r.events }), result: r };
  }));
  api.post('/house/door', authed, wrap((req) => ({ door: game.setDoor(req.userId, String(req.body?.door ?? '')) })));
  api.post('/dog/title', authed, wrap((req) => {
    const id = req.body?.title ?? null;
    game.setTitle(req.userId, id === null ? null : String(id));
    hub.dogChanged(req.userId);
    plaza.dogChanged(req.userId);
    return me(req.userId);
  }));

  api.post('/school', authed, wrap((req) => {
    const res = game.startSchool(req.userId, req.body?.course);
    hub.dogChanged(req.userId);
    return me(req.userId, { events: res.events });
  }));

  api.post('/training/start', authed, wrap((req) => game.startTraining(req.userId, { course: String(req.body?.course ?? 'command'), exam: req.body?.exam === true })));
  api.post('/training/finish', authed, wrap((req) => {
    const result = game.finishTraining(req.userId, req.body?.trainingId, req.body ?? {});
    if (result.learned || result.events.length) hub.dogChanged(req.userId);
    return { ...me(req.userId, { events: result.events }), result };
  }));

  api.post('/school/boost', authed, wrap((req) => {
    const res = game.useBoost(req.userId, String(req.body?.id ?? ''));
    hub.dogChanged(req.userId);
    return { ...me(req.userId, { events: res.events }), result: { boost: res.boost } };
  }));
  api.post('/shop/boost', authed, wrap((req) => {
    game.buyBoost(req.userId, String(req.body?.id ?? ''));
    return me(req.userId);
  }));

  api.post('/school/leave', authed, wrap((req) => {
    const res = game.leaveSchool(req.userId);
    hub.dogChanged(req.userId);
    return me(req.userId, { events: res.events });
  }));

  api.get('/reports', authed, wrap((req) => ({ reports: game.listReports(req.userId) })));
  api.post('/reports/:id/read', authed, wrap((req) => { game.markReportRead(req.userId, Number(req.params.id)); }));

  api.post('/shop/buy', authed, wrap((req) => {
    game.buy(req.userId, req.body?.itemId);
    return me(req.userId);
  }));

  api.post('/level/gift', authed, wrap((req) => {
    const res = game.pickLevelGift(req.userId, req.body?.level, String(req.body?.pick ?? ''));
    return { ...me(req.userId), result: res };
  }));
  api.post('/gacha', authed, wrap((req) => {
    const result = game.gacha(req.userId, { machine: req.body?.machine === 'series' ? 'series' : 'basic' });
    return { ...me(req.userId, { events: result.events }), result };
  }));

  api.post('/equip', authed, wrap((req) => {
    const slot = req.body?.slot;
    const res = game.equip(req.userId, slot, req.body?.itemId ?? null);
    if (!DOG_SLOTS.includes(slot)) res.events = [...(res.events ?? []), ...village.checkSets(req.userId, game.getUser(req.userId).room)];
    if (DOG_SLOTS.includes(slot)) { hub.dogChanged(req.userId); plaza.dogChanged(req.userId); } else hub.roomDecorChanged(req.userId);
    return me(req.userId, { events: res.events ?? [] });
  }));

  api.post('/minigame/start', authed, wrap((req) => {
    const res = game.startMinigame(req.userId, req.body?.type ?? 'catch', { boosters: req.body?.boosters, stage: req.body?.stage });
    return { ...res, coinsLeft: game.getUser(req.userId).coins };
  }));
  api.post('/minigame/revive', authed, wrap((req) => game.reviveRun(req.userId, req.body?.gameId)));
  api.post('/minigame/finish', authed, wrap((req) => {
    const res = game.finishMinigame(req.userId, req.body?.gameId, req.body?.score, { dist: req.body?.dist });
    if (res.events.some((e) => e.type === 'grew')) hub.dogChanged(req.userId);
    res.lb = leaderboard.submit(req.userId, res.type, res.safeScore);
    if (res.lb?.events?.length) res.events.push(...res.lb.events);
    return { ...me(req.userId, { events: res.events }), result: res };
  }));

  // ---------- 🗺️ 멍뭉 마을 ----------
  api.post('/place/open', authed, wrap((req) => {
    const ev = village.open(req.userId, String(req.body?.id ?? ''));
    return me(req.userId, { events: [ev] });
  }));
  api.post('/yard/dig', authed, limiter(30, 60_000), wrap((req) => {
    const res = village.dig(req.userId);
    return { ...me(req.userId, { events: res.events }), found: res.found };
  }));

  // ---------- ☕ 멍뭉 카페 ----------
  api.post('/cafe/open', authed, wrap((req) => { cafe.open(req.userId, req.body?.menu, String(req.body?.duration ?? '')); return me(req.userId); }));
  api.post('/cafe/collect', authed, wrap((req) => {
    const res = cafe.collect(req.userId);
    return { ...me(req.userId, { events: res.events }), report: res.report };
  }));
  api.post('/cafe/staff', authed, wrap((req) => { cafe.setStaff(req.userId, String(req.body?.role ?? ''), req.body?.dogId ?? null); return me(req.userId); }));
  api.post('/cafe/introduce', authed, wrap((req) => {
    const ev = cafe.introduce(req.userId, String(req.body?.a ?? ''), String(req.body?.b ?? ''));
    return me(req.userId, { events: [ev] });
  }));

  // ---------- ♨️ 온천 · 🏕️ 꿈 ----------
  api.post('/spa/bathe', authed, wrap((req) => {
    const res = extras.bathe(req.userId);
    hub.dogChanged(req.userId);
    return me(req.userId, { events: res.events });
  }));
  api.post('/camp/dream', authed, wrap((req) => {
    const res = extras.dream(req.userId);
    return { ...me(req.userId, { events: res.events }), dream: res.dream };
  }));

  // ---------- 💭 말풍선 소원 ----------
  api.post('/ask/gift', authed, wrap((req) => {
    const g = asks.chooseGift(req.userId, req.body?.index);
    if (!g) throw new GameError('고를 선물이 없어요.');
    return { ...me(req.userId), chosen: g };
  }));

  // ---------- 이번 주 랭킹 ----------
  api.get('/leaderboard', authed, wrap((req) => leaderboard.board(req.userId, String(req.query.game ?? 'run'), req.query.scope === 'all' ? 'all' : 'friends')));
  api.post('/rope/start', authed, limiter(60, 10 * 60_000), wrap((req) => leaderboard.ropeStart(req.userId)));
  api.post('/rope/finish', authed, wrap((req) => ({ lb: leaderboard.ropeFinish(req.userId, req.body?.ropeId, req.body?.combo) })));

  // ---------- 운영자 (신고 확인) ----------
  // 환경 변수 ADMIN_CODE가 있을 때만 켜져요. 요청마다 x-admin-code 헤더로 확인해요.
  const adminOnly = (req, res, next) => {
    const secret = process.env.ADMIN_CODE;
    if (!secret) return res.status(404).json({ error: '없는 주소예요.' });
    const a = Buffer.from(String(req.get('x-admin-code') ?? '')); const b = Buffer.from(secret);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(401).json({ error: '운영자 코드가 맞지 않아요.' });
    next();
  };
  // 실시간 현황: 접속자 · 놀이터 채널 · 오늘 들어온 친구 · 새 가입
  api.get('/admin/stats', limiter(120, 10 * 60_000), adminOnly, wrap(() => {
    const online = hub.liveStatus();
    const dayStart = Date.parse(`${new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10)}T00:00:00+09:00`);
    const count = (sql, ...args) => db.prepare(sql).get(...args).n;
    const plazaCounts = {};
    for (const u of online) if (u.where.startsWith('놀이터')) plazaCounts[u.where] = (plazaCounts[u.where] ?? 0) + 1;
    return {
      now: Date.now(),
      online: online.length,
      list: online.slice(0, 200),
      plaza: plazaCounts,
      today: { active: count('SELECT COUNT(*) AS n FROM users WHERE last_seen >= ?', dayStart), signups: count('SELECT COUNT(*) AS n FROM users WHERE created_at >= ?', dayStart) },
      total: { users: count('SELECT COUNT(*) AS n FROM users'), dogs: count('SELECT COUNT(*) AS n FROM dogs') },
      // 견종별 강아지 수 (그림 만드는 순서를 정하려고): 전체 · 최근 30일에 들어온 친구의 강아지
      breeds: db.prepare(`SELECT d.breed AS breed, COUNT(*) AS n, SUM(CASE WHEN u.last_seen >= ? THEN 1 ELSE 0 END) AS active
        FROM dogs d JOIN users u ON u.id = d.user_id GROUP BY d.breed ORDER BY active DESC, n DESC`).all(Date.now() - 30 * 86_400_000),
    };
  }));
  // 🔧 개발용 읽기 전용 조회 (DEV_READ_TOKEN이 있을 때만)
  installDevApi(api, { dbFile, db, stats, limiter, wrap });
  api.get('/admin/play-stats', limiter(120, 10 * 60_000), adminOnly, wrap((req) => stats.report(Math.min(60, Math.max(1, Number(req.query.days) || 7)))));
  api.get('/admin/reports', limiter(60, 10 * 60_000), adminOnly, wrap((req) => ({ targets: safety.adminReports({ includeResolved: req.query.all === '1' }) })));
  api.post('/admin/ban', limiter(60, 10 * 60_000), adminOnly, wrap((req) => {
    const userId = Number(req.body?.userId);
    if (!game.getUser(userId)) throw new GameError('없는 계정이에요.', 404);
    const until = safety.ban(userId, req.body?.hours);
    plaza.kick(userId, '운영자 확인 결과 잠시 놀이터에 들어올 수 없어요.');
    admin.log('plazaBan', game.getUser(userId), { hours: Number(req.body?.hours) || 24, until }, req.ip);
    return { until };
  }));
  api.post('/admin/unban', limiter(60, 10 * 60_000), adminOnly, wrap((req) => { safety.unban(Number(req.body?.userId)); admin.log('plazaUnban', game.getUser(Number(req.body?.userId)), {}, req.ip); }));
  api.post('/admin/resolve', limiter(60, 10 * 60_000), adminOnly, wrap((req) => ({ resolved: safety.resolve(Number(req.body?.userId)) })));

  // 🛠️ 사용자 관리 · 접속 기록 · 운영 기록
  const adminIp = (req) => req.ip;
  api.get('/admin/users', limiter(300, 10 * 60_000), adminOnly, wrap((req) => admin.listUsers({ q: req.query.q, sort: req.query.sort, limit: req.query.limit, offset: req.query.offset })));
  api.get('/admin/users/:id', limiter(300, 10 * 60_000), adminOnly, wrap((req) => admin.detail(req.params.id)));
  api.post('/admin/users/:id/pin', limiter(60, 10 * 60_000), adminOnly, wrap((req) => admin.resetPin(req.params.id, { reason: req.body?.reason, ip: adminIp(req) })));
  api.post('/admin/users/:id/coins', limiter(60, 10 * 60_000), adminOnly, wrap((req) => admin.coins(req.params.id, req.body?.amount, { reason: req.body?.reason, ip: adminIp(req) })));
  api.post('/admin/users/:id/rename', limiter(60, 10 * 60_000), adminOnly, wrap((req) => admin.rename(req.params.id, req.body?.nickname, { reason: req.body?.reason, ip: adminIp(req) })));
  api.post('/admin/users/:id/suspend', limiter(60, 10 * 60_000), adminOnly, wrap((req) => admin.suspend(req.params.id, req.body?.hours, { reason: req.body?.reason, ip: adminIp(req) })));
  api.post('/admin/users/:id/unsuspend', limiter(60, 10 * 60_000), adminOnly, wrap((req) => { admin.unsuspend(req.params.id, { ip: adminIp(req) }); }));
  api.post('/admin/users/:id/unlock', limiter(60, 10 * 60_000), adminOnly, wrap((req) => { admin.unlock(req.params.id, { ip: adminIp(req) }); }));
  api.post('/admin/users/:id/delete', limiter(20, 10 * 60_000), adminOnly, wrap((req) => { admin.remove(req.params.id, req.body?.confirm, { reason: req.body?.reason, ip: adminIp(req) }); }));
  // 🎟️ 스페셜 코드: 만들기 · 목록(누가 썼는지) · 막기/풀기
  api.get('/admin/special-codes', limiter(120, 10 * 60_000), adminOnly, wrap(() => ({ codes: specialCodes.list(), specials: Object.entries(SPECIALS).map(([key, sp]) => ({ key, name: sp.name, label: sp.label })) })));
  api.post('/admin/special-codes', limiter(30, 10 * 60_000), adminOnly, wrap((req) => {
    const codes = specialCodes.create({ special: req.body?.special, count: req.body?.count, uses: req.body?.uses, note: req.body?.note });
    admin.log('specialCodes', null, { special: req.body?.special, count: codes.length, uses: Number(req.body?.uses) || 1, note: req.body?.note ?? '' }, adminIp(req));
    return { codes };
  }));
  api.post('/admin/special-codes/:code/disable', limiter(60, 10 * 60_000), adminOnly, wrap((req) => {
    const on = req.body?.disabled !== false;
    specialCodes.disable(req.params.code, on);
    admin.log(on ? 'specialCodeOff' : 'specialCodeOn', null, { code: req.params.code }, adminIp(req));
  }));
  api.get('/admin/log', limiter(120, 10 * 60_000), adminOnly, wrap((req) => ({ log: admin.history({ limit: req.query.limit }) })));
  api.get('/admin/access', limiter(120, 10 * 60_000), adminOnly, wrap((req) => admin.access(Math.min(90, Math.max(7, Number(req.query.days) || 30)))));

  // ---------- 아기 강아지 선물 ----------
  api.get('/baby/check/:friendId', authed, wrap((req) => ({ reason: babies.check(req.userId, Number(req.params.friendId)) })));
  api.post('/baby/wish', authed, wrap((req) => {
    const wish = babies.wish(req.userId, req.body?.to);
    hub.emitToUser(wish.with.id, 'baby:wish', { from: game.getUser(req.userId).nickname });
    return { wish };
  }));
  api.post('/baby/:id/respond', authed, wrap((req) => {
    const wish = babies.respond(req.userId, req.params.id, !!req.body?.accept);
    hub.emitToUser(wish.with.id, 'baby:answer', { accepted: wish.status === 'accepted', by: game.getUser(req.userId).nickname });
    return { ...me(req.userId), wish };
  }));
  api.post('/baby/:id/cancel', authed, wrap((req) => { babies.cancel(req.userId, req.params.id); }));
  api.post('/baby/adopt', authed, wrap((req) => {
    const name = checkDogName(req.body?.name);
    if (!name.ok) throw new GameError(name.reason);
    const dog = babies.adopt(req.userId, req.body?.mailId, name.name);
    hub.dogsChanged(req.userId);
    return me(req.userId, { events: dog.special ? [{ type: 'special', key: dog.special, from: dog.baseBreed }] : [] });
  }));

  // ---------- 멍뭉거래 ----------
  api.get('/trades', authed, wrap((req) => trades.list(req.userId)));
  api.get('/trades/options/:friendId', authed, wrap((req) => trades.options(req.userId, Number(req.params.friendId))));
  api.post('/trades', authed, limiter(30, 10 * 60_000), wrap((req) => {
    const trade = trades.offer(req.userId, req.body?.to, req.body?.give, req.body?.ask);
    hub.emitToUser(trade.with.id, 'trade:new', { from: game.getUser(req.userId).nickname });
    return { trade };
  }));
  api.post('/trades/:id/respond', authed, wrap((req) => {
    const res = trades.respond(req.userId, req.params.id, !!req.body?.accept);
    hub.emitToUser(res.trade.with.id, 'trade:answer', { accepted: res.trade.status === 'accepted', by: game.getUser(req.userId).nickname });
    if (res.fromEvents?.length) game.onGrowth(res.trade.with.id, res.fromEvents);
    return { ...me(req.userId, { events: res.events }), trade: res.trade };
  }));
  api.post('/trades/:id/cancel', authed, wrap((req) => {
    const trade = trades.cancel(req.userId, req.params.id);
    hub.emitToUser(trade.with.id, 'trade:cancelled', {});
    return { trade };
  }));

  api.get('/friends', authed, wrap((req) => {
    const list = friends.list(req.userId);
    list.friends = list.friends.map((f) => ({ ...f, online: hub.online(f.id), bond: bonds.get(req.userId, f.id) }));
    list.cheered = memories.cheeredToday(req.userId);
    return list;
  }));
  api.get('/friends/lookup/:code', authed, wrap((req) => {
    const target = game.getUserByCode(req.params.code);
    if (!target) throw new GameError('그런 친구 코드는 없어요.', 404);
    return { id: target.id, nickname: target.nickname, isMe: target.id === req.userId, isFriend: friends.areFriends(req.userId, target.id) };
  }));
  api.post('/friends/request', authed, limiter(30, 10 * 60_000), wrap((req) => {
    const target = game.getUserByCode(String(req.body?.code ?? '').trim());
    if (target && safety.isBlocked(req.userId, target.id)) throw new GameError('친구 신청을 보낼 수 없어요.');
    const res = friends.request(req.userId, req.body?.code);
    hub.emitToUser(res.target.id, 'friends:changed', {});
    return { status: res.status, nickname: res.target.nickname };
  }));
  api.post('/friends/respond', authed, wrap((req) => {
    const res = friends.respond(req.userId, Number(req.body?.requestId), !!req.body?.accept);
    hub.emitToUser(res.fromId, 'friends:changed', {});
  }));
  api.delete('/friends/:id', authed, wrap((req) => {
    const friendId = Number(req.params.id);
    friends.remove(req.userId, friendId);
    hub.emitToUser(friendId, 'friends:changed', {});
  }));

  app.use('/api', api);
  app.use('/api', (req, res) => res.status(404).json({ error: '없는 주소예요.' }));
  app.get('/{*splat}', sendIndex);

  return { build: BUILD, app, server, io, db, game, specialCodes, stats, admin, town, shops, forest, defense, school, auth, friends, bonds, hub, safety, plaza, coop, progress, trades, babies, backups, rules: RULES };
}

// public/, shared/ 파일들의 경로·크기·수정 시각으로 짧은 버전 값을 만들어요
function buildId(dirs) {
  const h = crypto.createHash('sha1');
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir).sort()) {
      const p = path.join(dir, name);
      const st = fs.statSync(p);
      if (st.isDirectory()) walk(p);
      else h.update(`${p}:${st.size}:${st.mtimeMs}`);
    }
  };
  dirs.forEach(walk);
  return h.digest('hex').slice(0, 10);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  // NAS 데이터 폴더의 settings.txt (운영자 코드·개발 열쇠)
  const dbFile = process.env.DB_FILE ?? path.join(root, 'data', 'meongmung.db');
  loadSettings(path.dirname(dbFile));
  const { server } = createServer({ dbFile });
  server.listen(port, () => {
    console.log(`🐶 멍뭉고치 서버가 http://localhost:${port} 에서 열렸어요! (GAME_SPEED=${Number(process.env.GAME_SPEED) || 1})`);
  });
}
