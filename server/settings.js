// ⚙️ NAS 설정 파일: 데이터 폴더(/data)에 둔 settings.txt (또는 settings.env)에서 운영 비밀값을 읽어요.
// - 시놀로지 Container Manager는 컨테이너 환경 변수를 고치려면 "복제"를 해야 해서, 파일 탐색기(SMB)로 이 파일만 고치면 되게 했어요.
// - 형식: 한 줄에 하나씩 이름=값 (# 으로 시작하면 메모). 맥 텍스트 편집기로 저장해도 돼요 (BOM·윈도 줄바꿈 OK).
// - 정해 둔 이름만 읽고, 컨테이너 환경 변수에 이미 있는 값은 덮어쓰지 않아요. 값은 로그에 남기지 않아요.
import fs from 'node:fs';
import path from 'node:path';

export const SETTING_KEYS = ['ADMIN_CODE', 'DEV_READ_TOKEN', 'CORS_ORIGINS'];
const FILES = ['settings.txt', 'settings.env'];

export function parseSettings(text) {
  const out = {};
  for (const raw of String(text).replace(/^﻿/, '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i <= 0) continue;
    const key = line.slice(0, i).trim();
    let val = line.slice(i + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
    if (SETTING_KEYS.includes(key) && val) out[key] = val;
  }
  return out;
}

export function loadSettings(dir, env = process.env, log = console) {
  for (const f of FILES) {
    const file = path.join(dir, f);
    if (!fs.existsSync(file)) continue;
    const got = parseSettings(fs.readFileSync(file, 'utf8'));
    const used = [];
    for (const [k, v] of Object.entries(got)) if (!env[k]) { env[k] = v; used.push(k); }
    log.log?.(`⚙️ ${f}에서 설정을 읽었어요: ${used.join(', ') || '(새로 쓴 값 없음)'}`);
    return used;
  }
  return [];
}
