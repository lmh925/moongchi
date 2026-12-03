// 🌐 기존 멍뭉고치 서버와 이야기해요 (웹 게임과 같은 서버·같은 계정)
// - 개발(vite): /api, /socket.io 를 vite가 서버로 넘겨줘요 (vite.config.ts 의 proxy)
// - 앱(Capacitor): VITE_SERVER (예: https://moongchi.thel.biz) 로 바로 보내요
import { store } from '@platform';
import { io, type Socket } from 'socket.io-client';

const BASE: string = (import.meta.env.VITE_SERVER as string | undefined) ?? '';
const TOKEN_KEY = 'meongmung.token';

// 웹 게임과 같은 주소에서 돌면 로그인도 함께 써요: 같은 이름으로, 글자 그대로 저장해요
function readToken(): string | null {
  try {
    const raw = window.localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    return raw.startsWith('"') ? (JSON.parse(raw) as string) : raw; // 예전 앱 형식("…")도 읽어요
  } catch { return store.get<string | null>(TOKEN_KEY, null); }
}
let token: string | null = readToken();
export const getToken = () => token;
/** 서버의 다른 페이지 주소 (앱에서는 진짜 서버 주소로) */
export const serverUrl = (path: string) => `${BASE}${path}`;
export function setToken(t: string | null) {
  token = t;
  try { if (t) window.localStorage.setItem(TOKEN_KEY, t); else window.localStorage.removeItem(TOKEN_KEY); } catch { store.set(TOKEN_KEY, t); }
}

export class ApiError extends Error { constructor(message: string, public status: number) { super(message); } }

export async function api<T = any>(path: string, { method = 'GET', body }: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch { throw new ApiError('인터넷 연결을 확인해 주세요.', 0); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? '앗, 문제가 생겼어요.', res.status);
  return data as T;
}
export const post = <T = any>(path: string, body: unknown = {}) => api<T>(path, { method: 'POST', body });

let socket: Socket | null = null;
export function connectSocket(): Socket {
  socket?.disconnect();
  socket = io(BASE || undefined, { auth: { token }, transports: ['websocket', 'polling'] });
  return socket;
}
export const getSocket = () => socket;
