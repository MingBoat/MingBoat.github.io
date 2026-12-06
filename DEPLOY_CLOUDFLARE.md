# Cloudflare Workers + D1 部署与 Gmail 自动发信指南

本指南帮助你把 **冥舟 Sketchbook (v0.2)** 部署到免费且不休眠的 **Cloudflare Workers + D1 数据库**，并接入你自己的 Gmail（`mingzhou596903906@gmail.com`）实现好友注册审批通过后自动发信。

> 全程使用 Cloudflare 免费额度（无需绑定信用卡，不依赖 R2），并支持**私密 GitHub 仓库**部署与后续绑定自定义域名。

---

## 一、本地运行与测试

1. 确保本地已存在 `.dev.vars`（该文件已在 `.gitignore` 中，绝不会提交到 Git）。模板见 `.dev.vars.example`。
2. 初始化本地 D1 数据库表结构：
   ```powershell
   npm run db:migrate:local
   ```
3. 启动本地开发服务器：
   ```powershell
   npm run dev
   ```
4. 浏览器访问 `http://127.0.0.1:8787`。

---

## 二、部署到 Cloudflare（免费不休眠）

1. 在 [Cloudflare](https://dash.cloudflare.com/) 免费注册/登录账号。
2. 在项目根目录登录 Wrangler CLI：
   ```powershell
   npx wrangler login
   ```
3. 创建云端 D1 数据库：
   ```powershell
   npx wrangler d1 create mingboat-db
   ```
   将命令行输出的 `database_id` 复制并替换掉 `wrangler.toml` 中的占位 UUID：
   ```toml
   [[d1_databases]]
   binding = "DB"
   database_name = "mingboat-db"
   database_id = "替换为你的真实 database_id"
   migrations_dir = "migrations"
   ```
4. 将建表脚本同步到云端 D1：
   ```powershell
   npm run db:migrate:remote
   ```
5. 写入云端生产密钥（绝不写进代码库）：
   ```powershell
   npx wrangler secret put ADMIN_PASSWORD
   npx wrangler secret put JWT_SECRET
   npx wrangler secret put GAS_MAIL_SECRET
   ```
   - `ADMIN_PASSWORD`：你的管理员登录密码（首次启动时自动加盐哈希写入 D1；后续也可直接在网站「管理后台 → 安全设置」中修改）。
   - `JWT_SECRET`：任意 32 位以上随机字符串。
   - `GAS_MAIL_SECRET`：与下方 Google Apps Script 共享的随机校验密钥。
6. 修改 `wrangler.toml` 中的 `SITE_URL` 为你的线上域名（初次部署后 Cloudflare 会分配 `https://mingboat-sketchbook.<你的子域>.workers.dev`，后续也可在 Cloudflare 控制台绑定你自己的域名）。
7. 一键部署：
   ```powershell
   npm run deploy
   ```

> **关于私密仓库**：将网站迁移到 Cloudflare Workers 后，你可以随时在 GitHub 仓库 Settings 中把源码仓库设为 **Private（私密）**，并在 Cloudflare Workers & Pages 中关联该私密仓库实现 `git push` 自动部署。

---

## 三、配置你的 Gmail 自动发信（Google Apps Script）

管理员点击「审批同意并发邮件」后，后端会通过你自己的 Gmail 账号 `mingzhou596903906@gmail.com` 自动向好友/同学发送注册成功邮件（发件记录可在 Gmail「已发送」中查看）：

1. 使用 **`mingzhou596903906@gmail.com`** 登录 [Google Apps Script](https://script.google.com/)。
2. 点击 **新建项目**，命名为 `MingBoat Gmail Mailer`。
3. 将本仓库中的 [`gas/Code.gs`](gas/Code.gs) 全部代码复制粘贴到 `Code.gs` 中并保存。
4. 点击左侧 **项目设置（齿轮图标）** → **脚本属性** → **添加脚本属性**：
   - 属性名：`MAIL_SECRET`
   - 属性值：填入与 `GAS_MAIL_SECRET` 完全一致的密钥。
5. 点击右上角 **部署** → **新建部署** → 类型选择 **Web 应用**：
   - 执行身份：**我（`mingzhou596903906@gmail.com`）**
   - 谁可以访问：**所有人**（接口由 `MAIL_SECRET` 保护，无密钥无法调用）
6. 按弹窗提示完成 Google 授权，复制生成的 **Web 应用网址**（形如 `https://script.google.com/macros/s/AKfycb.../exec`）。
7. 将该网址配置到 Cloudflare Secret（以及本地测试时的 `.dev.vars`）：
   ```powershell
   npx wrangler secret put GAS_MAIL_WEBHOOK_URL
   ```
8. 完成后打开网站 **管理后台 → 注册审批**，上方横幅将变为「已连接 Google Apps Script 发信接口」，审批通过即可自动通过你的 Gmail 实发邮件！
