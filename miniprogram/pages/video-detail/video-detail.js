const app = getApp();

Page({
  data: {
    video: {},
    openid: '',
    loading: true
  },

  onLoad(options) {
    const id = options.id;
    if (id) {
      this.setData({ openid: app.globalData.openid });
      this.loadVideo(id);
    }
  },

  onShow() {
    // 刷新登录状态和权限
    const openid = app.globalData.openid;
    if (openid !== this.data.openid) {
      this.setData({ openid });
      const pages = getCurrentPages();
      const options = pages[pages.length - 1].options;
      if (options && options.id) {
        this.loadVideo(options.id);
      }
    }
  },

  loadVideo(id) {
    const that = this;
    const openid = app.globalData.openid;

    this.setData({ loading: true });

    wx.request({
      url: `${app.globalData.apiBase}/video/${id}`,
      data: { openid },
      success(res) {
        if (res.data.code === 0) {
          that.setData({ video: res.data.data });
        } else {
          wx.showToast({ title: '视频不存在', icon: 'none' });
        }
      },
      fail() {
        wx.showToast({ title: '网络错误', icon: 'none' });
      },
      complete() {
        that.setData({ loading: false });
      }
    });
  },

  doLogin() {
    const that = this;
    app.wxLogin((err, userData) => {
      if (!err) {
        that.setData({ 
          openid: userData.openid,
          video: { ...that.data.video, has_access: userData.has_video_access }
        });
        // 获取用户微信资料
        wx.getUserProfile({
          desc: '用于展示用户信息',
          success: (res) => {
            app.updateUserProfile(res.userInfo);
          }
        });
      } else {
        wx.showToast({ title: '登录失败', icon: 'none' });
      }
    });
  },

  formatDuration(seconds) {
    if (!seconds) return '';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }
});