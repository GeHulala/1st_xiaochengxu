const app = getApp();

Page({
  data: {
    videos: [],
    categories: [],
    currentCategory: '',
    loading: true
  },

  onLoad() {
    this.loadCategories();
    this.loadVideos();
  },

  onShow() {
    // 用户权限可能变更，刷新
    this.loadVideos();
  },

  loadCategories() {
    const that = this;
    wx.request({
      url: `${app.globalData.apiBase}/videos/categories`,
      success(res) {
        if (res.data.code === 0) {
          that.setData({ categories: res.data.data });
        }
      }
    });
  },

  loadVideos() {
    const that = this;
    const openid = app.globalData.openid;
    const { currentCategory } = this.data;

    this.setData({ loading: true });

    wx.request({
      url: `${app.globalData.apiBase}/videos`,
      data: { 
        openid,
        category: currentCategory || undefined
      },
      success(res) {
        if (res.data.code === 0) {
          that.setData({ videos: res.data.data });
        }
      },
      complete() {
        that.setData({ loading: false });
      }
    });
  },

  filterByCategory(e) {
    const category = e.currentTarget.dataset.category;
    this.setData({ currentCategory: category }, () => {
      this.loadVideos();
    });
  },

  goDetail(e) {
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