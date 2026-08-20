# build_single.py — 把所有 ES 模块按拓扑序打包内联进 index.html，双击即玩
import re, os, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
ENTRY = os.path.join(ROOT, 'src', 'main.js')

# 匹配 import 语句（支持单行与多行），捕获模块路径
import_re = re.compile(
    r"^[ \t]*import\b.*?\bfrom\s+['\"]([^'\"]+)['\"][ \t]*;?[ \t]*\r?\n",
    re.MULTILINE | re.DOTALL)

def read(p):
    with open(p, 'r', encoding='utf-8') as f:
        return f.read()

def deps(path):
    code = read(path)
    out = []
    for m in import_re.findall(code):
        dep = os.path.normpath(os.path.join(os.path.dirname(path), m))
        if os.path.exists(dep):
            out.append(dep)
    return out

# 拓扑排序（依赖在前）
order = []
seen = set()
stack = set()
def visit(p):
    if p in seen: return
    if p in stack:
        print('循环依赖:', p); return
    stack.add(p)
    for d in deps(p):
        visit(d)
    stack.discard(p)
    seen.add(p)
    order.append(p)

visit(ENTRY)
print('打包顺序(%d):' % len(order))
for p in order:
    print('  -', os.path.relpath(p, ROOT))

def transform(code, filepath):
    # 删除所有 import 行
    code = import_re.sub('', code)
    # 去掉 export 前缀
    code = re.sub(r'^([ \t]*)export\s+(const|let|var|class|function)\s+',
                  r'\1\2 ', code, flags=re.MULTILINE)
    # 处理 AISystem 顶层 function rand 与 math.js const rand 命名冲突
    if filepath.endswith('AISystem.js'):
        code = code.replace('rand(', 'aiRand(')
    return code

bundle = '\n'.join(transform(read(p), p) for p in order)

# 内联 CSS
css = read(os.path.join(ROOT, 'styles', 'main.css'))

# 读取模板 index_template.html，替换 link 与 module script，输出单文件 index.html
html = read(os.path.join(ROOT, 'index_template.html'))
html = re.sub(
    r'<link[^>]*rel=["\']stylesheet["\'][^>]*>',
    '<style>\n' + css + '\n</style>', html, count=1)
html = re.sub(
    r'<script[^>]*type=["\']module["\'][^>]*src=["\']src/main\.js["\'][^>]*>\s*</script>',
    '<script>\n' + bundle + '\n</script>', html, count=1)

out_path = os.path.join(ROOT, 'index.html')
with open(out_path, 'w', encoding='utf-8') as f:
    f.write(html)
print('已生成单文件版:', out_path, '(%d KB)' % (len(html) // 1024))
