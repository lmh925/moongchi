import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseSettings, loadSettings } from '../server/settings.js';

test('settings.txt: 정해 둔 이름만, 메모·빈 줄·BOM·윈도 줄바꿈·따옴표 OK', () => {
  const t = '﻿# 멍뭉고치 설정\r\nADMIN_CODE = 하늘별123\r\n\r\nDEV_READ_TOKEN="abc def"\r\nPATH=/evil\r\nNOPE\r\n';
  assert.deepEqual(parseSettings(t), { ADMIN_CODE: '하늘별123', DEV_READ_TOKEN: 'abc def' });
});

test('settings.txt: 컨테이너 환경 변수가 있으면 덮어쓰지 않아요, 파일이 없으면 아무것도 안 해요', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'settings-'));
  const env = { ADMIN_CODE: 'from-container' };
  const quiet = { log() {} };
  assert.deepEqual(loadSettings(dir, env, quiet), []);
  fs.writeFileSync(path.join(dir, 'settings.txt'), 'ADMIN_CODE=from-file\nDEV_READ_TOKEN=tok\n');
  assert.deepEqual(loadSettings(dir, env, quiet), ['DEV_READ_TOKEN']);
  assert.equal(env.ADMIN_CODE, 'from-container');
  assert.equal(env.DEV_READ_TOKEN, 'tok');
  fs.rmSync(dir, { recursive: true, force: true });
});
