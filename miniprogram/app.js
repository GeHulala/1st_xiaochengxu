/**
 * 身心灵小程序 - 入口文件
 */
App({
  globalData: {
    userInfo: null,
    openid: '',
    hasVideoAccess: false,
    apiBase: 'https://your-domain.com/api' // 部署时替换为实际域名
  },

  onLaunch() {
    // 小程序启动时检查登录状态
    const openid = wx.getStorageSync('openid');
    if (openid) {
      this.globalData.openid = openid;
      this.getUserInfo(openid);
    }
  },

  // 获取用户信息
  getUserInfo(openid) {
    const that = this;
    wx.request({
      url: `${this.globalData.apiBase}/user/info`,
      data: { openid },
      success(res) {
        if (res.data.code === 0) {
          that.globalData.userInfo = res.data.data;
          that.globalData.hasVideoAccess = res.data.data.has_video_access;
          // 通知页面更新
          const pages = getCurrentPages();
          pages.forEach(page => {
            if (page.onUserInfoUpdate) {
              page.onUserInfoUpdate(res.data.data);
            }
          });
        }
      }
    });
  },

  // 微信登录
  wxLogin(callback) {
    const that = this;
    wx.login({
      success(loginRes) {
        if (loginRes.code) {
          wx.request({
            url: `${that.globalData.apiBase}/user/login`,
            method: 'POST',
            data: { code: loginRes.code },
            success(res) {
              if (res.data.code === 0) {
                const userData = res.data.data;
                that.globalData.openid = userData.openid;
                that.globalData.userInfo = userData;
                that.globalData.hasVideoAccess = userData.has_video_access;
                wx.setStorageSync('openid', userData.openid);
                if (callback) callback(null, userData);
              } else {
                if (callback) callback(res.data.message);
              }
            },
            fail(err) {
              if (callback) callback('登录请求失败');
            }
          });
        } else {
          if (callback) callback('登录失败');
        }
      },
      fail() {
        if (callback) callback('微信登录失败');
      }
    });
  },

  // 更新用户资料（微信头像昵称）
  updateUserProfile(userInfo) {
    const openid = this.globalData.openid;
    if (!openid) return;

    wx.request({
      url: `${this.globalData.apiBase}/user/update`,
      method: 'POST',
      data: {
        openid,
        nickname: userInfo.nickName || '',
        avatar_url: userInfo.avatarUrl || ''
      }
    });
  }
});