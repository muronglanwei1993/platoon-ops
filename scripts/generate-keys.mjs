#!/usr/bin/env node
/**
 * 一键为 1连5排 教官或指定班级（s1~s7）生成随机唯一登录 KEY 与 Supabase 初始化 SQL
 *
 * 用法示例：
 *   1) 生成排教官 KEY：
 *      node scripts/generate-keys.mjs --prefix=1L5P --instructor 团子
 *   2) 为某个班（如 1班 s1）生成全班 KEY（第 1 人自动为班长，第 2 人为副班长，其余为特种兵）：
 *      node scripts/generate-keys.mjs --prefix=1L5P --squad=s1 班长名 副班长名 战友A 战友B
 */
import crypto from 'node:crypto';

const args = process.argv.slice(2);
let prefix = '1L5P';
let squadId = 's1';
let isInstructorMode = false;
const names = [];

for (const arg of args) {
  if (arg.startsWith('--prefix=')) {
    prefix = arg.slice('--prefix='.length).toUpperCase().replace(/[^A-Z0-9]/g, '') || '1L5P';
  } else if (arg.startsWith('--squad=')) {
    squadId = arg.slice('--squad='.length).trim().toLowerCase() || 's1';
  } else if (arg === '--instructor') {
    isInstructorMode = true;
    squadId = 'platoon';
  } else if (!arg.startsWith('-')) {
    names.push(arg.trim());
  }
}

if (names.length < 1) {
  console.log('用法 1（教官）：node scripts/generate-keys.mjs --prefix=1L5P --instructor 团子');
  console.log('用法 2（班级）：node scripts/generate-keys.mjs --prefix=1L5P --squad=s1 班长名字 副班长名字 战友1 战友2 ...');
  process.exit(1);
}

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const COLORS = ['#E5B44A', '#D89648', '#58D189', '#67B8DE', '#E3886B', '#A78BFA', '#4FD1C5', '#F6AD55', '#F472B6', '#9AE6B4', '#F59E0B'];

function genKey(used) {
  while (true) {
    const bytes = crypto.randomBytes(6);
    let code = '';
    for (let i = 0; i < 6; i++) code += ALPHABET[bytes[i] % ALPHABET.length];
    const key = `${prefix}-${code}`;
    if (!used.has(key)) {
      used.add(key);
      return key;
    }
  }
}

function sqlEsc(str) {
  return str.replace(/'/g, "''");
}

const squadNum = parseInt(squadId.replace(/\D/g, ''), 10) || 1;
const baseOrder = isInstructorMode ? 0 : squadNum * 100;
const used = new Set();

const rows = names.map((name, i) => {
  if (isInstructorMode) {
    return {
      id: i === 0 ? 'm_instructor' : `m_instructor_${i + 1}`,
      name,
      role: 'instructor',
      roleLabel: '排教官',
      squadId: 'platoon',
      color: '#E5B44A',
      sortOrder: i,
      key: genKey(used),
    };
  }
  const role = i === 0 ? 'monitor' : i === 1 ? 'deputy' : 'member';
  const roleLabel = i === 0 ? '班长' : i === 1 ? '副班长' : '特种兵';
  const id = i === 0 ? `${squadId}_monitor` : i === 1 ? `${squadId}_deputy` : `${squadId}_m${String(i - 1).padStart(2, '0')}`;
  return {
    id,
    name,
    role,
    roleLabel,
    squadId,
    color: COLORS[i % COLORS.length],
    sortOrder: baseOrder + i + 1,
    key: genKey(used),
  };
});

console.log(`\n================ 1. 私发 KEY 清单（${isInstructorMode ? '排教官' : `班级 ${squadId}`}，切勿整表发群） ================\n`);
rows.forEach((r, idx) => {
  console.log(`${String(idx + 1).padStart(2, ' ')}. ${r.name}（${r.roleLabel} · ${r.squadId}）：${r.key}`);
});

console.log('\n================ 2. 粘贴到 Supabase SQL Editor 执行（仅覆盖本班/教官，不影响其他班） ================\n');
if (isInstructorMode) {
  console.log("delete from public.squad_members where role = 'instructor';");
} else {
  console.log(`delete from public.squad_members where squad_id = '${sqlEsc(squadId)}';`);
}
console.log('insert into public.squad_members (id, name, role, role_label, squad_id, pin, avatar_color, avatar_url, sort_order) values');
console.log(
  rows
    .map(
      (r, idx) =>
        `  ('${r.id}', '${sqlEsc(r.name)}', '${r.role}', '${r.roleLabel}', '${sqlEsc(r.squadId)}', '', '${r.color}', '', ${r.sortOrder})${
          idx === rows.length - 1 ? ';' : ','
        }`
    )
    .join('\n')
);
console.log('\ninsert into private.squad_member_keys (member_id, access_key) values');
console.log(
  rows
    .map((r, idx) => `  ('${r.id}', '${r.key}')${idx === rows.length - 1 ? ';' : ','}`)
    .join('\n')
);
console.log('on conflict (member_id) do update set access_key = excluded.access_key, updated_at = now();\n');
