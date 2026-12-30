#!/usr/bin/env node
/**
 * 一键为本班成员生成随机唯一登录 KEY 与 Supabase 初始化 SQL
 *
 * 用法示例：
 *   node scripts/generate-keys.mjs --prefix=CAMP 班长名 副班长名 战友A 战友B 战友C
 *
 * 规则：
 *   - 第 1 个名字自动设为「班长」(monitor)
 *   - 第 2 个名字自动设为「副班长」(deputy)
 *   - 第 3 个及以后自动设为「特种兵」(member)
 */
import crypto from 'node:crypto';

const args = process.argv.slice(2);
let prefix = 'CAMP';
const names = [];

for (const arg of args) {
  if (arg.startsWith('--prefix=')) {
    prefix = arg.slice('--prefix='.length).toUpperCase().replace(/[^A-Z0-9]/g, '') || 'CAMP';
  } else if (!arg.startsWith('-')) {
    names.push(arg.trim());
  }
}

if (names.length < 2) {
  console.log('用法：node scripts/generate-keys.mjs [--prefix=班标大写] 班长名字 副班长名字 战友1 战友2 ...');
  console.log('示例：node scripts/generate-keys.mjs --prefix=CAMP 张三 李四 王五 赵六');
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

const used = new Set();
const rows = names.map((name, i) => {
  const role = i === 0 ? 'monitor' : i === 1 ? 'deputy' : 'member';
  const roleLabel = i === 0 ? '班长' : i === 1 ? '副班长' : '特种兵';
  const id = i === 0 ? 'm_monitor' : i === 1 ? 'm_deputy' : `m_${String(i - 1).padStart(2, '0')}`;
  return {
    id,
    name,
    role,
    roleLabel,
    color: COLORS[i % COLORS.length],
    sortOrder: i + 1,
    key: genKey(used),
  };
});

console.log('\n================ 1. 全班私发 KEY 清单（切勿整表发群） ================\n');
rows.forEach((r, idx) => {
  console.log(`${String(idx + 1).padStart(2, ' ')}. ${r.name}（${r.roleLabel}）：${r.key}`);
});

console.log('\n================ 2. 粘贴到 Supabase SQL Editor 执行 ================\n');
console.log('delete from public.squad_members;');
console.log('insert into public.squad_members (id, name, role, role_label, pin, avatar_color, avatar_url, sort_order) values');
console.log(
  rows
    .map(
      (r, idx) =>
        `  ('${r.id}', '${sqlEsc(r.name)}', '${r.role}', '${r.roleLabel}', '', '${r.color}', '', ${r.sortOrder})${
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
console.log('');
