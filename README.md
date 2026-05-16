# 身心灵小程序

一个基于微信小程序的视频内容平台，支持用户权限管理。

## 项目结构

```
spirit-mp/
├── server/              # 后端 API 服务 (Node.js + Koa2)
│   ├── app.js          # 入口文件
│   ├── db.js           # 数据库模块 (SQLite)
│   ├── routes/
│   │   └── api.js      # API 路由
│   ├── data/           # SQLite 数据库文件
│   └── package.json    # 依赖配置
├── miniprogram/         # 微信小程序前端
│   ├── app.js          # 小程序入口
│   ├── app.json        # 小程序配置
│   ├── pages/
│   │   ├── index/      # 首页
│   │   ├── video/      # 视频列表页
│   │   ├── video-detail/ # 视频详情/播放页
│   │   └── profile/    # 个人中心
│   └── sitemap.json    # 搜索配置
└── admin/               # 管理后台
    └── admin.html       # 单页管理后台
```

## 技术栈

- **后端**: Node.js + Koa2 + sql.js (SQLite)
- **前端**: 微信小程序原生开发
- **管理后台**: 纯 HTML/JS/CSS 单页应用
- **文件存储**: 阿里云 OSS
- **数据库**: SQLite (零配置，文件数据库)

## 快速开始

### 1. 后端服务

```bash
cd server
npm install
node app.js
```

服务启动后：
- API 地址: http://localhost:3000/api
- 管理后台: http://localhost:3000/admin.html

### 2. 初始化管理员

```bash
curl -X POST http://localhost:3000/api/admin/init \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

### 3. 微信小程序

在微信开发者工具中打开 `miniprogram/` 目录，修改 `app.js` 中的 `apiBase` 为实际部署地址。

## 部署

详见 [DEPLOY.md](DEPLOY.md)