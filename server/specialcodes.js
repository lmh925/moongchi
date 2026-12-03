// 🎟️ 스페셜 코드: 운영자가 만든 코드를 입양할 때 넣으면 그 스페셜 친구를 데려와요.
// - 코드마다 어떤 스페셜인지, 몇 번 쓸 수 있는지(기본 1번), 메모(누구에게 줬는지)를 적어 둬요.
// - 누가 언제 썼는지 남기고, 필요 없어진 코드는 막을 수 있어요.
// - 이름으로는 더 이상 스페셜이 되지 않아요 (2026-12-03 결정).
import crypto from 'node:crypto';
import { SPECIALS } from '../shared/data.js';
import { GameError } from './game.js';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 헷갈리는 0·O·1·I는 빼요

export const normalizeCode = (raw) => String(raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export class SpecialCodes {
  constructor(db, { now = () => Date.now() } = {}) {
    this.db = db;
    this.now = now;
    db.exec(`CREATE TABLE IF NOT EXISTS special_codes (
      code TEXT PRIMARY KEY, special TEXT NOT NULL, max_uses INTEGER NOT NULL DEFAULT 1, uses INTEGER NOT NULL DEFAULT 0,
      note TEXT, created_at INTEGER NOT NULL, disabled INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS special_code_uses (
      id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, user_id INTEGER, dog_id INTEGER, nickname TEXT, at INTEGER NOT NULL
    );`);
  }

  // 보기 좋게 XXXX-XXXX (저장은 붙여서)
  static pretty(code) { return code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code; }

  randomCode() {
    let s = '';
    for (let i = 0; i < 8; i++) s += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
    return s;
  }

  create({ special, count = 1, uses = 1, note = '' } = {}) {
    if (!SPECIALS[special]) throw new GameError('없는 스페셜 친구예요.');
    const n = Math.max(1, Math.min(100, Math.floor(Number(count) || 1)));
    const u = Math.max(1, Math.min(1000, Math.floor(Number(uses) || 1)));
    const ins = this.db.prepare('INSERT OR IGNORE INTO special_codes (code, special, max_uses, note, created_at) VALUES (?, ?, ?, ?, ?)');
    const codes = [];
    while (codes.length < n) {
      const c = this.randomCode();
      if (ins.run(c, special, u, String(note).slice(0, 100), this.now()).changes) codes.push(SpecialCodes.pretty(c));
    }
    return codes;
  }

  // 코드가 지금 쓸 수 있으면 { code, special }, 아니면 아이에게 보여 줄 이유와 함께 오류
  check(raw) {
    const code = normalizeCode(raw);
    const row = code && this.db.prepare('SELECT * FROM special_codes WHERE code = ?').get(code);
    if (!row || !SPECIALS[row.special]) throw new GameError('코드가 맞지 않아요. 다시 확인해 주세요.');
    if (row.disabled) throw new GameError('더 이상 쓸 수 없는 코드예요.');
    if (row.uses >= row.max_uses) throw new GameError('이미 다 쓴 코드예요.');
    return { code, special: row.special };
  }

  // 강아지를 만든 뒤 같은 트랜잭션 안에서 불러요
  redeem(raw, { userId, dogId, nickname }) {
    const { code, special } = this.check(raw);
    const r = this.db.prepare('UPDATE special_codes SET uses = uses + 1 WHERE code = ? AND uses < max_uses AND disabled = 0').run(code);
    if (!r.changes) throw new GameError('이미 다 쓴 코드예요.');
    this.db.prepare('INSERT INTO special_code_uses (code, user_id, dog_id, nickname, at) VALUES (?, ?, ?, ?, ?)').run(code, userId, dogId, nickname ?? null, this.now());
    return special;
  }

  disable(raw, on = true) {
    const code = normalizeCode(raw);
    const r = this.db.prepare('UPDATE special_codes SET disabled = ? WHERE code = ?').run(on ? 1 : 0, code);
    if (!r.changes) throw new GameError('없는 코드예요.', 404);
  }

  list({ limit = 300 } = {}) {
    const rows = this.db.prepare('SELECT * FROM special_codes ORDER BY created_at DESC, code LIMIT ?').all(Math.max(1, Math.min(1000, Number(limit) || 300)));
    const usesOf = this.db.prepare('SELECT nickname, user_id, at FROM special_code_uses WHERE code = ? ORDER BY at');
    return rows.map((r) => ({
      code: SpecialCodes.pretty(r.code), special: r.special, name: SPECIALS[r.special]?.name, label: SPECIALS[r.special]?.label,
      maxUses: r.max_uses, uses: r.uses, note: r.note, createdAt: r.created_at, disabled: !!r.disabled, usedBy: usesOf.all(r.code),
    }));
  }
}
