# 特种兵作战工作台 · 开源班级协同版（Special Forces Camp Workbench）

一套专为**年度成长训练营 / 读书打卡小队 / 刻意练习班级**打造的轻量级全栈 PWA 作战工作台。  
已彻底剥离所有私有班级名单、密钥、内部课表与个人数据，**Fork 到自己的 GitHub 后 5 分钟即可免费上线一个属于自己班的独立云端工作台！**

---

## 核心功能亮点

- **一人一密安全登录 + 归队仪式动画**：每位战友拥有独立随机 `KEY`（存放在 Supabase 不对外暴露的 `private` schema，前端与接口零明文泄漏），支持 `?key=你的KEY` 一键直登链接；登录后展示专属头像 + 姓名 + 载入动画。
- **8 套独立视觉风格皮肤自由切换**：4 款暗色（黑金指挥官 / 硬核军工仪表 / 深海极光领航 / 焦糖咖啡馆）+ 4 款亮色（极简白瓷书房 / 轻奢果舱 Bento / 东方朱砂宣纸 / 瑞士极简主义），连同导航结构、圆角几何、字体气质一键切换，每位战友本地独立记忆、互不影响。
- **今日作战台**：内嵌迷你番茄钟、每日 4 步 SOP 打卡闭环、一键生成微信发群日记文案、全班实时战况榜、待破卡点速览。
- **全年作战月历**：支持 1~12 月切换、按任务类型筛选；班长/副班长可在页面右上角直接单日编辑或粘贴 JSON 批量更新整月日程，全班秒级同步。
- **刻意练习番茄钟**：支持 25+5 / 45+10 / 3 分钟演讲冲刺 / 自定义时长 + 纯离线 Web Audio 白噪音 + 全班专注排行榜。
- **宣言晨读 / 挖空背诵 / 视频提词器**：支持全文晨读、三档挖空背诵、可调语速字号与镜像模式的视频录制提词器。
- **感想与当前卡点板块**：随时发布感想、求助卡点或破局分享，支持战友点赞、回复、标记已破局。
- **班长督导中心 & 密钥库**：全班每日雷达（支持班委一键代勾同步）、3 套自动提取未交名单的微信催交话术、以及仅班长/副班长可见的全班密钥管理面板（一键复制私发话术、一键直登链接、一键重置 KEY）。
- **PWA 手机桌面安装**：支持 iOS Safari / 安卓 / 电脑一键添加到桌面变身独立 App，自带详细微信跳出引导弹窗。

---

## 本地 10 秒体验（无需配置云端）

```bash
npm install
npm run dev
```

打开 `http://localhost:5173`，本地离线演示模式默认示例密钥：
- **班长（含督导 & 密钥库权限）**：`CAMP-DEMO01`
- **普通战友**：`CAMP-DEMO03`

---

## 5 分钟免费搭建你们班的专属线上版

### 第 1 步：Fork 本仓库并修改班级配置

1. 点击 GitHub 右上角 **Fork**（或 **Use this template**）复制到你自己的 GitHub 账号下。
2. 编辑唯一的核心配置文件 [`src/config/squad.config.ts`](src/config/squad.config.ts)：
   - 修改 `SQUAD_INFO`（班名、连排班号、口号、密钥前缀 `keyPrefix`）。
   - 修改 `DECLARATION_LINES`（替换为你们训练营/班级的正式宣言或班训）。
3. 替换班标图标（可选）：把你们班的 Logo 覆盖 `public/logo.svg`（或放 `public/logo.png` 并修改 `squad.config.ts` 里的 `logoPath`），桌面图标可替换 `public/icon-192.png`、`public/icon-512.png`、`public/apple-touch-icon.png`。
4. 修改 `index.html` 与 `public/manifest.json` 里的网页标题与 App 简称。

### 第 2 步：1 分钟创建免费 Supabase 云端数据库

1. 登录 [Supabase](https://supabase.com/)（用 GitHub 一键登录），新建一个免费项目（建议地区选 **Singapore / Tokyo**，国内访问较快）。
2. 进入左侧 **SQL Editor** → 新建查询 → 将本仓库 [`supabase/schema.sql`](supabase/schema.sql) 全部复制进去点击 **Run**，即可一次性完成建表、RLS 权限、私有密钥库与实时订阅初始化。
3. **生成你们班真实成员名单与随机 KEY**（本地电脑运行一行命令即可）：
   ```bash
   node scripts/generate-keys.mjs --prefix=CAMP 班长名字 副班长名字 战友A 战友B 战友C
   ```
   命令会在终端打印两段内容：
   - **第 1 段**：全班一对一私发 KEY 清单（班长自己留存，切勿整表发群）。
   - **第 2 段**：SQL `INSERT` 语句 → 复制粘贴到 Supabase 的 **SQL Editor** 再点一次 **Run**，即刻替换掉示例成员！
4. 在 Supabase 左侧 **Project Settings → API** 复制两项信息备用：
   - `Project URL`（形如 `https://xxxx.supabase.co`）
   - `Publishable / anon public key`

### 第 3 步：一键部署上线（Vercel 或 腾讯云 EdgeOne 二选一）

#### 方式 A：Vercel（GitHub 联动最省心）
1. 登录 [Vercel](https://vercel.com/) → **Add New Project** → 导入你刚 Fork 的 GitHub 仓库。
2. 展开 **Environment Variables**，添加 2 个环境变量：
   - `VITE_SUPABASE_URL` = 你的 Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = 你的 Supabase Publishable / anon Key
3. 点击 **Deploy**，约 30 秒完成上线！
4. **国内直连建议**：`*.vercel.app` 在国内部分网络直连受限，推荐在 Vercel 项目 **Domains** 里绑定一个自己的域名（几块钱的 `.top` / `.xyz` 即可，免备案），DNS 解析 CNAME 指向 `cname-china.vercel-dns.com` 即可国内免梯秒开。

#### 方式 B：腾讯云 EdgeOne Pages / Makers（国内微信极速直连）
1. 复制 `.env.example` 为 `.env` 并填入你的 `VITE_SUPABASE_URL` 与 `VITE_SUPABASE_ANON_KEY`。
2. 运行 `npm run build`，将生成的 `dist/` 目录打成 ZIP（注意用正斜杠 `/` 路径）上传到腾讯云 EdgeOne Pages，或直接关联你的 GitHub 仓库并配置同名环境变量，绑定自定义域名即可全班国内秒开。

---

## 日常如何更新每月日程？

不需要改代码、不需要重新部署！  
班长用自己的 KEY 登录网页后，进入 **「2027 月历」→ 点击右上角「更新月度日程」**：
- 支持 **单日可视化新增/编辑**；
- 也支持 **JSON 批量一键导入整月日程**（页面内自带标准 JSON 模板，直接把每月课表发给任意 AI 按模板转成 JSON 粘贴导入即可，全班 1 秒自动同步）。

---

## 目录结构

```text
├── public/
│   ├── logo.svg               # 默认几何徽标（可替换为本班 Logo）
│   ├── icon-192.png           # PWA 桌面图标
│   ├── icon-512.png           # PWA 高清桌面图标
│   ├── apple-touch-icon.png   # iOS 主屏幕图标
│   ├── manifest.json          # PWA 清单
│   └── sw.js                  # Service Worker 缓存
├── scripts/
│   └── generate-keys.mjs      # 一键生成本班随机 KEY 与初始化 SQL 脚本
├── supabase/
│   └── schema.sql             # 完整一键建表 + 私有密钥库 + RPC + Realtime SQL
├── src/
│   ├── config/squad.config.ts # 【唯一需要修改的班级配置文件】
│   ├── data/                  # 8套皮肤定义与通用战术分规则
│   ├── lib/                   # 状态管理、Supabase 实时同步、Web Audio 音频引擎
│   ├── components/            # KEY 登录、归队仪式页、皮肤工坊、个人资料、桌面安装引导
│   └── views/                 # 今日作战、全年日历、番茄钟、宣言背诵、感想卡点、战绩、班长督导
├── .env.example               # 环境变量模板
├── LICENSE                    # MIT 开源协议
└── README.md
```

---

## 开源协议

基于 [MIT License](LICENSE) 开源，欢迎各班自由 Fork、魔改与分享！
