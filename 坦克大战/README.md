# 装甲矩阵 TANK MATRIX

赛博科技风网页坦克大战。零依赖、纯原生（HTML5 + Canvas 2D + 原生 ES Modules），双击即玩。

## 运行

由于使用 ES Modules，需通过 HTTP 打开（不能直接双击 file 协议，部分浏览器会拦截 module 跨域）。任选其一：

```bash
# 方式一：Python（项目根目录执行）
python -m http.server 8080
# 浏览器访问 http://localhost:8080

# 方式二：Node
npx serve .
```

若想直接双击打开，可把 `src/**` 拼成单个 `game.bundle.js` 内联进 `index.html`（见技术文档 §八 单文件部署）。

## 操作

- **P1**：WASD 移动 · Space 射击
- **P2**（迷宫死斗）：方向键移动 · Enter 射击
- **P**：暂停 · **ESC**：返回菜单

## 模式

经典战役 · 死亡竞技 · 团队对抗 · 无尽生存 · 夺旗战 · Boss 挑战 · 迷宫死斗

## 目录

```
index.html / styles/main.css / src/{app,core,entities,systems,modes,data,utils}
```

详见 [坦克大战技术设计文档.md](./坦克大战技术设计文档.md)。
