// 📱 화면 방향: 멍뭉런처럼 가로로 하는 놀이에 들어갈 때 돌리고, 나오면 원래대로
// - 앱: 화면 방향을 직접 바꿔요 (@capacitor/screen-orientation)
// - 웹(안드로이드 크롬): 전체 화면 + 가로 고정. 버튼을 누른 그 순간에 불러야 브라우저가 허락해요
// - 웹(아이폰 사파리): 고정할 수 없어요 → 놀이 화면이 "폰을 돌려 주세요" 그림을 보여 줘요
import { Capacitor } from '@capacitor/core';
import { ScreenOrientation } from '@capacitor/screen-orientation';

export function enterLandscape() {
  if (Capacitor.isNativePlatform()) { void ScreenOrientation.lock({ orientation: 'landscape' }).catch(() => {}); return; }
  const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };
  const lock = () => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.('landscape').catch(() => {});
  try {
    const p = el.requestFullscreen?.({ navigationUI: 'hide' }) ?? el.webkitRequestFullscreen?.();
    if (p) void p.then(lock).catch(() => {}); else void lock();
  } catch { /* 안 되면 돌려 주세요 안내로 */ }
}

export function exitLandscape() {
  if (Capacitor.isNativePlatform()) { void ScreenOrientation.unlock().catch(() => {}); return; }
  try { (screen.orientation as ScreenOrientation & { unlock?: () => void })?.unlock?.(); } catch { /* 없어도 돼요 */ }
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
}
