const app = getApp();

Page({
  data: {
    videos: []
  },

  onLoad() {
    this.loadVideos();
  },

  onShow() {
    // 每次显示时重新加载（用户权限可能变更）
    this.loadVideos();
  },

  loadVideos() {
    const that = this;
    const openid = app.globalData.openid;

    wx.request({
      url: `${app.globalData.apiBase}/videos`,
      data: { openid },
      success(res) {
        if (res.data.code === 0) {
          that.setData({ videos: res.data.data.slice(0, 5) });
        }
      }
    });
  },

  goVideo() {
    wx.switchTab({ url: '/pages/video/video' });
  },

  goProfile() {
    wx.switchTab({ url: '/pages/profile/profile' });
  },

  goVideoDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/video-detail/video-detail?id=${id}` });
  },

  formatDuration(seconds) {
    if (!seconds) return '';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }
});