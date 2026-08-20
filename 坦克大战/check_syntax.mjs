// 语法检查：用 vm.SourceTextModule 解析（仅解析，不执行）
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.js')) out.push(p);
  }
  return out;
}

const root = process.argv[2] || 'src';
const files = walk(root);
let err = 0;
for (const f of files) {
  const code = fs.readFileSync(f, 'utf8');
  try {
    new vm.SourceTextModule(code, { url: 'file://' + f });
  } catch (e) {
    err++;
    console.log('FAIL', f, '\n   ', e.message);
  }
}
console.log(err ? `${err} file(s) failed` : `all ${files.length} file(s) OK`);
process.exit(err ? 1 : 0);
