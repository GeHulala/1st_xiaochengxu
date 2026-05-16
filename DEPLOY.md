# 部署文档

## 一、阿里云服务器部署

### 1. 服务器环境准备

```bash
# 安装 Node.js（推荐 v18+）
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 验证安装
node -v
npm -v
```

### 2. 上传项目

```bash
# 将项目上传到服务器（使用 scp 或 git）
scp -r spirit-mp user@your-server-ip:/home/app/
# 或者使用 git
git clone your-repo.git
```

### 3. 启动后端服务

```bash
cd /home/app/spirit-mp/server
npm install
node app.js
```

推荐使用 PM2 管理进程：

```bash
npm install -g pm2
pm2 start app.js --name spirit-mp
pm2 save
pm2 startup
```

### 4. 配置 Nginx 反向代理

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # 上传文件大小限制
    client_max_body_size 100m;
}
```

### 5. 配置 SSL（HTTPS）

```bash
# 使用 Certbot 申请免费 SSL 证书
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

## 二、阿里云 OSS 配置

### 1. 创建 OSS Bucket

1. 登录阿里云控制台 → OSS
2. 创建 Bucket（选择与 ECS 相同的地域）
3. Bucket 权限设置为：**公共读**
4. 绑定自定义域名（可选）

### 2. 上传视频文件

将视频文件上传到 OSS Bucket 中，获得文件的 URL。

视频 URL 格式如：
```
https://your-bucket.oss-cn-hangzhou.aliyuncs.com/videos/video1.mp4
```

### 3. 在管理后台添加视频

1. 打开管理后台 http://your-domain.com/admin.html
2. 点击「视频管理」→「添加视频」
3. 填入视频信息：
   - 标题
   - 简介
   - 分类（如：冥想、疗愈、课程）
   - 视频地址（OSS URL）
   - 封面图地址（OSS URL 或留空）
   - 时长（秒）

## 三、微信小程序配置

### 1. 注册小程序

1. 在 [微信公众平台](https://mp.weixin.qq.com/) 注册小程序
2. 获取 AppID

### 2. 配置服务器域名

在微信小程序后台 → 开发 → 开发设置 → 服务器域名：

- request 合法域名：添加 `https://your-domain.com`
- 如需播放视频，确保视频源域名也已添加

### 3. 修改小程序配置

在 `miniprogram/app.js` 中修改：

```javascript
globalData: {
  apiBase: 'https://your-domain.com/api'  // 改为你的实际域名
}
```

### 4. 上传小程序

在微信开发者工具中上传代码，然后在小程序后台提交审核。

## 四、初始化数据

### 1. 初始化管理员

```bash
curl -X POST https://your-domain.com/api/admin/init \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

### 2. 登录管理后台

访问 https://your-domain.com/admin.html
使用刚设置的管理员账号登录。

### 3. 添加视频

在「视频管理」中逐个添加视频。

### 4. 授权用户

用户首次打开小程序时会自动注册（生成 openid），管理员在「用户管理」中找到相应用户，点击「授权」即可为其开通视频权限。

## 五、注意事项

1. **安全**：上线后建议修改 `admin123` 密码，并更换 API 中的 token 密钥
2. **HTTPS**：微信小程序强制要求 HTTPS，务必配置 SSL
3. **视频域名**：微信小程序中播放视频，视频域名需要在小程序后台配置到 `downloadFile` 和 `request` 合法域名中
4. **数据库备份**：定期备份 `server/data/spirit.db` 文件
5. **生产环境**：建议将 `app.js` 中的微信登录接口替换为真实的微信 jscode2session 接口