// 🐶 멍뭉고치 2.0 시작점
import Phaser from 'phaser';
import '@fontsource/jua';
import './styles.css';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { registerBgm, playBgm, unlockAudio, installDevice } from '@platform';
import bgm from './bgm.json';
import { RoomScene } from './game/RoomScene';
import { TownScene } from './game/TownScene';
import { CafeScene } from './game/CafeScene';
import { ForestScene } from './game/ForestScene';
import { DefenseScene } from './game/DefenseScene';
import { RunScene } from './game/RunScene';
import { LessonScene } from './game/LessonScene';
import { leaveCafe } from './ui/cafe';
import { buildHud, homeTrack, startTutorial } from './ui/hud';
import { justAdopted } from './ui/adopt';
import { handleEvents } from './ui/events';
import { bus } from './bus';
import { getToken, setToken, connectSocket, type ApiError } from './net/api';
import { loadMe, getMe } from './state';
import { showLogin } from './ui/login';

// 앱(안드로이드)에서는 진짜 진동 모터를 써요. 웹에서는 기본(navigator.vibrate)
if (Capacitor.isNativePlatform()) {
  installDevice({
    haptic: (k) => {
      if (k === 'good') void Haptics.notification({ type: NotificationType.Success });
      else if (k === 'big') void Haptics.notification({ type: NotificationType.Success }).then(() => Haptics.impact({ style: ImpactStyle.Heavy }));
      else void Haptics.impact({ style: k === 'tap' ? ImpactStyle.Light : ImpactStyle.Medium });
    },
  });
}

registerBgm(Object.fromEntries(Object.entries(bgm).map(([k, v]) => [k, v as { src: string; loop: number }])));

// 🔑 타이틀 화면부터 (저장된 열쇠가 있으면 "시작하기" 한 번, 없거나 만료면 로그인)
async function signIn() {
  if (getToken()) {
    try { await loadMe(); } catch (err) { if ((err as ApiError).status === 401) setToken(null); }
  }
  await showLogin();
}

async function boot() {
  await document.fonts.load('20px Jua').catch(() => {});
  await signIn();
  connectSocket();
  setInterval(() => { void loadMe().then((me) => { if (me?.events?.length) void handleEvents(me.events); }).catch(() => {}); }, 60_000); // 1분마다 서버 상태 맞추기 (새 편지·성장 알림)
  const ui = document.getElementById('ui')!;
  buildHud(ui);

  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const size = () => ({ w: Math.round(window.innerWidth * dpr), h: Math.round(window.innerHeight * dpr) });
  const s = size();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#fff4e6',
    scale: { mode: Phaser.Scale.NONE, width: s.w, height: s.h, zoom: 1 / dpr },
    render: { antialias: true },
    // 화면 위 HTML 버튼을 누른 게 아래 게임 그림(밥그릇 등)까지 눌리지 않게: 캔버스에서 시작한 터치만 받아요
    input: { windowEvents: false },
    scene: [],
    callbacks: { preBoot: (g) => g.registry.set('dpr', dpr) },
  });
  game.scene.add('room', RoomScene, true);
  game.scene.add('town', TownScene, false);
  game.scene.add('cafe', CafeScene, false);
  game.scene.add('forest', ForestScene, false);
  game.scene.add('defense', DefenseScene, false);
  game.scene.add('run', RunScene, false);
  game.scene.add('lesson', LessonScene, false);
  // 🏘️ 장면 바꾸기: 우리집 ↔ 마을 ↔ 친구 집 구경
  let current = 'room';
  bus.on('goto', (d) => {
    const { scene, visit, data } = (typeof d === 'string' ? { scene: d } : d) as { scene: string; visit?: unknown; data?: object };
    if (scene === current && !visit && !data) return;
    game.scene.stop(current);
    current = scene;
    document.body.classList.toggle('in-town', scene === 'town');
    document.body.classList.toggle('visiting', !!visit);
    document.body.classList.toggle('in-cafe', scene === 'cafe');
    document.body.classList.toggle('in-forest', scene === 'forest' || scene === 'defense');
    if (scene !== 'cafe') leaveCafe();
    game.scene.start(scene, visit ? { visit } : data ?? {});
  });

  // 화면 크기가 바뀌면 (회전 등) 방을 다시 그려요
  let timer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      const n = size();
      game.scale.resize(n.w, n.h);
      game.scale.setZoom(1 / dpr);
      if (current !== 'run' && current !== 'lesson') game.scene.getScene(current)?.scene.restart(); // 멍뭉런은 돌려도 이어서 (스스로 다시 배치해요)
    }, 150);
  });

  // 첫 터치에 소리 켜기 (브라우저 규칙)
  // 타이틀에서 이미 소리를 켰으니 바로 집 노래 (안 켜졌으면 첫 터치에)
  void playBgm(homeTrack());
  const start = () => { unlockAudio(); void playBgm(homeTrack()); };
  window.addEventListener('pointerdown', start, { once: true, capture: true });
  setInterval(() => { if (!document.querySelector('.sheet.open') && !document.body.classList.contains('in-run')) void playBgm(homeTrack()); }, 60_000); // 멍뭉런·수업 중에는 그대로
  bus.on('scene:ready', () => document.body.classList.add('ready'));
  // 들어올 때 서버가 알려 준 일 (오랜만에 온 날의 편지·성장 등). 따라하기 중이면 건너뛰어요
  if (!justAdopted) { const ev = getMe()?.events ?? []; if (ev.length) { const off = bus.on('scene:ready', () => { off(); setTimeout(() => void handleEvents(ev), 1200); }); } }
  // 👉 처음 온 날: 방이 다 그려지면 따라하기
  if (justAdopted) {
    const off = bus.on('scene:ready', () => { off(); setTimeout(() => startTutorial(), 900); });
  }
  (window as unknown as { __game: Phaser.Game }).__game = game;
}

void boot();
