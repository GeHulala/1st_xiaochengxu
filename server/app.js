/**
 * 身心灵小程序 - 后端入口
 */

const Koa = require('koa');
const bodyParser = require('koa-bodyparser');
const serve = require('koa-static');
const path = require('path');
const fs = require('fs');
const { initDB } = require('./db');

const app = new Koa();

// 中间件
app.use(bodyParser());

// 跨域处理
app.use(async (ctx, next) => {
  ctx.set('Access-Control-Allow-Origin', '*');
  ctx.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  ctx.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (ctx.method === 'OPTIONS') {
    ctx.status = 204;
    return;
  }
  await next();
});

// 引入路由
const apiRouter = require('./routes/api');
app.use(apiRouter.routes()).use(apiRouter.allowedMethods());

// 静态文件服务 (管理后台)
app.use(serve(path.join(__dirname, '../admin')));

// 启动服务器
async function start() {
  await initDB();
  
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log('=================================');
    console.log('  身心灵小程序 - 后端服务');
    console.log('=================================');
    console.log(`  服务器地址: http://0.0.0.0:${PORT}`);
    console.log(`  管理后台:   http://localhost:${PORT}/admin.html`);
    console.log(`  API 地址:   http://localhost:${PORT}/api`);
    console.log('=================================');
  });
}

start().catch(err => {
  console.error('启动失败:', err);
  process.exit(1);
});

module.exports = app;