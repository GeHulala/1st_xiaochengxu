const app = getApp();

Page({
  data: {
    openid: '',
    userInfo: {}
  },

  onShow() {
    const openid = app.globalData.openid;
    const userInfo = app.globalData.userInfo || {};

    this.setData({ 
      openid,
      userInfo: {
        nickname: userInfo.nickname || '',
        avatar_url: userInfo.avatar_url || '',
        has_video_access: userInfo.has_video_access || false,
        is_active: userInfo.is_active !== undefined ? userInfo.is_active : true,
        role: userInfo.role || 'user'
      }
    });
  },

  doLogin() {
    const that = this;
    app.wxLogin((err, userData) => {
      if (!err) {
        that.setData({
          openid: userData.openid,
          userInfo: {
            nickname: userData.nickname || '',
            avatar_url: userData.avatar_url || '',
            has_video_access: userData.has_video_access || false,
            is_active: userData.is_active !== undefined ? userData.is_active : true,
            role: userData.role || 'user'
          }
        });
        // 获取用户微信资料
        wx.getUserProfile({
          desc: '用于展示用户信息',
          success: (res) => {
            app.updateUserProfile(res.userInfo);
          },
          fail: () => {
            // 用户拒绝，不影响登录
          }
        });
      } else {
        wx.showToast({ title: '登录失败', icon: 'none' });
      }
    });
  },

  doLogout() {
    wx.showModal({
      title: '提示',
      content: '确定退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('openid');
          app.globalData.openid = '';
          app.globalData.userInfo = null;
          app.globalData.hasVideoAccess = false;
          this.setData({ openid: '', userInfo: {} });
          wx.showToast({ title: '已退出', icon: 'success' });
        }
      }
    });
  },

  goVideo() {
    wx.switchTab({ url: '/pages/video/video' });
  }
});