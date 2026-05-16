/**
 * API 路由
 */
const Router = require('@koa/router');
const crypto = require('crypto');
const { getDB, getOne, getAll, run, lastInsertId, getCount } = require('../db');

const router = new Router({ prefix: '/api' });

// ==========================================
// 简易密码哈希 (不依赖bcrypt，减少依赖)
// ==========================================
function hashPassword(password) {
  return crypto.createHash('sha256').update(password + 'spirit-salt-2026').digest('hex');
}

// ==========================================
// 中间件：管理员认证
// ==========================================
async function adminAuth(ctx, next) {
  const token = ctx.headers['authorization'];
  if (!token || token !== 'Bearer admin-token-123456') {
    ctx.status = 401;
    ctx.body = { code: 401, message: '未授权访问' };
    return;
  }
  await next();
}

// ==========================================
// 检查视频访问权限
// ==========================================
function checkVideoAccess(db, userId) {
  const perm = getOne(
    'SELECT * FROM user_permissions WHERE user_id = ? AND (permission_type = ? OR permission_type = ?)',
    [userId, 'video', 'all']
  );
  return !!perm;
}

// ==========================================
// 用户接口
// ==========================================

/**
 * 微信小程序登录
 * POST /api/user/login
 * Body: { code: "wx.login返回的code" }
 * 
 * 简化版：使用code模拟openid生成
 * 实际生产需要调用微信接口: https://api.weixin.qq.com/sns/jscode2session
 */
router.post('/user/login', async (ctx) => {
  const { code } = ctx.request.body;
  if (!code) {
    ctx.status = 400;
    ctx.body = { code: 400, message: '缺少code参数' };
    return;
  }

  // 简化：直接用code的哈希作为openid
  // 生产环境需要替换为真实的微信接口调用
  const openid = 'wx_' + crypto.createHash('md5').update(code + Date.now()).digest('hex').substring(0, 28);

  // 查找或创建用户
  let user = getOne('SELECT * FROM users WHERE openid = ?', [openid]);
  if (!user) {
    run('INSERT INTO users (openid) VALUES (?)', [openid]);
    user = getOne('SELECT * FROM users WHERE openid = ?', [openid]);
  }

  // 检查是否有视频权限
  const hasVideoAccess = checkVideoAccess(null, user.id);

  ctx.body = {
    code: 0,
    data: {
      id: user.id,
      openid: user.openid,
      nickname: user.nickname,
      avatar_url: user.avatar_url,
      role: user.role,
      has_video_access: hasVideoAccess,
      is_active: user.is_active === 1
    },
    message: '登录成功'
  };
});

/**
 * 获取用户信息
 * GET /api/user/info?openid=xxx
 */
router.get('/user/info', async (ctx) => {
  const { openid } = ctx.query;
  if (!openid) {
    ctx.status = 400;
    ctx.body = { code: 400, message: '缺少openid参数' };
    return;
  }

  const user = getOne('SELECT * FROM users WHERE openid = ?', [openid]);
  if (!user) {
    ctx.body = { code: 404, message: '用户不存在' };
    return;
  }

  // 检查是否有视频权限
  const hasVideoAccess = checkVideoAccess(null, user.id);

  ctx.body = {
    code: 0,
    data: {
      id: user.id,
      openid: user.openid,
      nickname: user.nickname,
      avatar_url: user.avatar_url,
      role: user.role,
      has_video_access: hasVideoAccess,
      is_active: user.is_active === 1,
      created_at: user.created_at
    }
  };
});

/**
 * 更新用户资料
 * POST /api/user/update
 */
router.post('/user/update', async (ctx) => {
  const { openid, nickname, avatar_url } = ctx.request.body;
  if (!openid) {
    ctx.status = 400;
    ctx.body = { code: 400, message: '缺少openid参数' };
    return;
  }

  run(
    'UPDATE users SET nickname = ?, avatar_url = ?, updated_at = datetime("now", "localtime") WHERE openid = ?',
    [nickname || '', avatar_url || '', openid]
  );

  ctx.body = { code: 0, message: '更新成功' };
});

// ==========================================
// 视频接口
// ==========================================

/**
 * 获取视频列表
 * GET /api/videos?openid=xxx&category=xxx
 */
router.get('/videos', async (ctx) => {
  const { openid, category } = ctx.query;

  let sql = 'SELECT * FROM videos WHERE is_published = 1';
  const params = [];

  if (category) {
    sql += ' AND category = ?';
    params.push(category);
  }

  sql += ' ORDER BY sort_order ASC, created_at DESC';

  const videos = getAll(sql, params);

  // 如果没有传 openid 或者用户无权限，返回不带播放地址的列表
  let hasVideoAccess = false;
  if (openid) {
    const user = getOne('SELECT * FROM users WHERE openid = ?', [openid]);
    if (user) {
      hasVideoAccess = checkVideoAccess(null, user.id);
    }
  }

  const list = videos.map(v => ({
    id: v.id,
    title: v.title,
    description: v.description,
    cover_url: v.cover_url,
    category: v.category,
    duration: v.duration,
    video_url: hasVideoAccess ? v.video_url : '',
    has_access: hasVideoAccess,
    created_at: v.created_at
  }));

  ctx.body = { code: 0, data: list };
});

/**
 * 获取视频详情
 * GET /api/video/:id?openid=xxx
 */
router.get('/video/:id', async (ctx) => {
  const { id } = ctx.params;
  const { openid } = ctx.query;

  const video = getOne('SELECT * FROM videos WHERE id = ? AND is_published = 1', [Number(id)]);
  if (!video) {
    ctx.status = 404;
    ctx.body = { code: 404, message: '视频不存在' };
    return;
  }

  // 检查用户权限
  let hasVideoAccess = false;
  if (openid) {
    const user = getOne('SELECT * FROM users WHERE openid = ?', [openid]);
    if (user) {
      hasVideoAccess = checkVideoAccess(null, user.id);
    }
  }

  ctx.body = {
    code: 0,
    data: {
      id: video.id,
      title: video.title,
      description: video.description,
      cover_url: video.cover_url,
      category: video.category,
      duration: video.duration,
      video_url: hasVideoAccess ? video.video_url : '',
      has_access: hasVideoAccess,
      created_at: video.created_at
    }
  };
});

/**
 * 获取视频分类列表
 * GET /api/videos/categories
 */
router.get('/videos/categories', async (ctx) => {
  const categories = getAll(
    'SELECT DISTINCT category FROM videos WHERE is_published = 1 AND category != "" ORDER BY category'
  );

  ctx.body = { code: 0, data: categories.map(c => c.category) };
});

// ==========================================
// 管理员接口
// ==========================================

/**
 * 管理员登录
 * POST /api/admin/login
 */
router.post('/admin/login', async (ctx) => {
  const { username, password } = ctx.request.body;
  if (!username || !password) {
    ctx.status = 400;
    ctx.body = { code: 400, message: '请输入用户名和密码' };
    return;
  }

  const admin = getOne('SELECT * FROM admins WHERE username = ?', [username]);
  
  if (!admin || admin.password_hash !== hashPassword(password)) {
    ctx.status = 401;
    ctx.body = { code: 401, message: '用户名或密码错误' };
    return;
  }

  ctx.body = {
    code: 0,
    data: {
      token: 'admin-token-123456',
      admin: {
        id: admin.id,
        username: admin.username,
        nickname: admin.nickname
      }
    },
    message: '登录成功'
  };
});

/**
 * 初始化默认管理员
 * POST /api/admin/init
 * 仅首次使用，之后应禁用
 */
router.post('/admin/init', async (ctx) => {
  const count = getCount('SELECT COUNT(*) as cnt FROM admins');
  
  if (count > 0) {
    ctx.body = { code: 0, message: '管理员已存在，无需初始化' };
    return;
  }

  const { username = 'admin', password = 'admin123', nickname = '管理员' } = ctx.request.body;
  run('INSERT INTO admins (username, password_hash, nickname) VALUES (?, ?, ?)', [
    username, hashPassword(password), nickname
  ]);

  ctx.body = { code: 0, message: '管理员初始化成功', data: { username, nickname } };
});

// ==========================================
// 管理员：用户管理
// ==========================================

/**
 * 获取用户列表
 * GET /api/admin/users?keyword=xxx
 */
router.get('/admin/users', adminAuth, async (ctx) => {
  const { keyword, page = 1, pageSize = 50 } = ctx.query;

  let sql = 'SELECT * FROM users WHERE 1=1';
  let countSql = 'SELECT COUNT(*) as cnt FROM users WHERE 1=1';
  const params = [];
  const countParams = [];

  if (keyword) {
    sql += ' AND (nickname LIKE ? OR openid LIKE ?)';
    countSql += ' AND (nickname LIKE ? OR openid LIKE ?)';
    params.push(`%${keyword}%`, `%${keyword}%`);
    countParams.push(`%${keyword}%`, `%${keyword}%`);
  }

  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(Number(pageSize), (Number(page) - 1) * Number(pageSize));

  const users = getAll(sql, params);
  const total = getCount(countSql, countParams);

  // 附带上权限信息
  const result = users.map(user => {
    const permissions = getAll('SELECT * FROM user_permissions WHERE user_id = ?', [user.id]);
    return {
      id: user.id,
      openid: user.openid,
      nickname: user.nickname,
      avatar_url: user.avatar_url,
      role: user.role,
      is_active: user.is_active === 1,
      permissions: permissions.map(p => p.permission_type),
      created_at: user.created_at
    };
  });

  ctx.body = { code: 0, data: { list: result, total, page: Number(page), pageSize: Number(pageSize) } };
});

/**
 * 授权用户访问视频
 * POST /api/admin/users/grant
 */
router.post('/admin/users/grant', adminAuth, async (ctx) => {
  const { user_id } = ctx.request.body;
  if (!user_id) {
    ctx.status = 400;
    ctx.body = { code: 400, message: '缺少user_id' };
    return;
  }
  
  // 检查是否已有权限
  const exists = getOne(
    'SELECT * FROM user_permissions WHERE user_id = ? AND permission_type = ?',
    [user_id, 'video']
  );

  if (exists) {
    ctx.body = { code: 0, message: '该用户已有视频访问权限' };
    return;
  }

  run('INSERT INTO user_permissions (user_id, permission_type, granted_by) VALUES (?, ?, ?)', [
    user_id, 'video', 0
  ]);

  ctx.body = { code: 0, message: '授权成功' };
});

/**
 * 撤销用户视频权限
 * POST /api/admin/users/revoke
 */
router.post('/admin/users/revoke', adminAuth, async (ctx) => {
  const { user_id } = ctx.request.body;
  if (!user_id) {
    ctx.status = 400;
    ctx.body = { code: 400, message: '缺少user_id' };
    return;
  }

  run('DELETE FROM user_permissions WHERE user_id = ? AND permission_type = ?', [user_id, 'video']);

  ctx.body = { code: 0, message: '已撤销权限' };
});

/**
 * 设置用户角色
 * POST /api/admin/users/set-role
 */
router.post('/admin/users/set-role', adminAuth, async (ctx) => {
  const { user_id, role } = ctx.request.body;
  if (!user_id || !role) {
    ctx.status = 400;
    ctx.body = { code: 400, message: '缺少参数' };
    return;
  }

  if (!['user', 'admin', 'vip'].includes(role)) {
    ctx.status = 400;
    ctx.body = { code: 400, message: '无效的角色' };
    return;
  }

  run('UPDATE users SET role = ? WHERE id = ?', [role, user_id]);

  ctx.body = { code: 0, message: '角色更新成功' };
});

// ==========================================
// 管理员：视频管理
// ==========================================

/**
 * 获取所有视频（含未发布）
 * GET /api/admin/videos?page=1&pageSize=20
 */
router.get('/admin/videos', adminAuth, async (ctx) => {
  const { page = 1, pageSize = 50 } = ctx.query;

  const total = getCount('SELECT COUNT(*) as cnt FROM videos');
  const videos = getAll(
    'SELECT * FROM videos ORDER BY sort_order ASC, created_at DESC LIMIT ? OFFSET ?',
    [Number(pageSize), (Number(page) - 1) * Number(pageSize)]
  );

  ctx.body = {
    code: 0,
    data: {
      list: videos,
      total,
      page: Number(page),
      pageSize: Number(pageSize)
    }
  };
});

/**
 * 添加视频
 * POST /api/admin/videos
 */
router.post('/admin/videos', adminAuth, async (ctx) => {
  const { title, description, cover_url, video_url, category, duration, sort_order } = ctx.request.body;
  
  if (!title || !video_url) {
    ctx.status = 400;
    ctx.body = { code: 400, message: '标题和视频地址不能为空' };
    return;
  }

  run(
    'INSERT INTO videos (title, description, cover_url, video_url, category, duration, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [title, description || '', cover_url || '', video_url, category || '', duration || 0, sort_order || 0]
  );

  ctx.body = { code: 0, message: '添加成功', data: { id: lastInsertId() } };
});

/**
 * 更新视频
 * PUT /api/admin/videos/:id
 */
router.put('/admin/videos/:id', adminAuth, async (ctx) => {
  const { id } = ctx.params;
  const { title, description, cover_url, video_url, category, duration, sort_order, is_published } = ctx.request.body;

  const existing = getOne('SELECT * FROM videos WHERE id = ?', [Number(id)]);
  if (!existing) {
    ctx.status = 404;
    ctx.body = { code: 404, message: '视频不存在' };
    return;
  }

  run(
    `UPDATE videos SET 
      title = ?, description = ?, cover_url = ?, video_url = ?, 
      category = ?, duration = ?, sort_order = ?, is_published = ?,
      updated_at = datetime('now', 'localtime')
    WHERE id = ?`,
    [
      title || existing.title,
      description !== undefined ? description : existing.description,
      cover_url !== undefined ? cover_url : existing.cover_url,
      video_url || existing.video_url,
      category !== undefined ? category : existing.category,
      duration !== undefined ? duration : existing.duration,
      sort_order !== undefined ? sort_order : existing.sort_order,
      is_published !== undefined ? (is_published ? 1 : 0) : existing.is_published,
      Number(id)
    ]
  );

  ctx.body = { code: 0, message: '更新成功' };
});

/**
 * 删除视频
 * DELETE /api/admin/videos/:id
 */
router.delete('/admin/videos/:id', adminAuth, async (ctx) => {
  const { id } = ctx.params;
  
  run('DELETE FROM videos WHERE id = ?', [Number(id)]);

  ctx.body = { code: 0, message: '删除成功' };
});

// ==========================================
// 管理员：获取后台统计数据
// ==========================================

/**
 * 获取统计信息
 * GET /api/admin/stats
 */
router.get('/admin/stats', adminAuth, async (ctx) => {
  const totalUsers = getCount('SELECT COUNT(*) as cnt FROM users');
  const totalVideos = getCount('SELECT COUNT(*) as cnt FROM videos');
  const publishedVideos = getCount('SELECT COUNT(*) as cnt FROM videos WHERE is_published = 1');
  const authorizedUsers = getAll('SELECT COUNT(DISTINCT user_id) as cnt FROM user_permissions');
  const authorizedCount = authorizedUsers.length > 0 ? authorizedUsers[0].cnt : 0;

  ctx.body = {
    code: 0,
    data: {
      total_users: totalUsers,
      total_videos: totalVideos,
      published_videos: publishedVideos,
      authorized_users: authorizedCount
    }
  };
});

module.exports = router;