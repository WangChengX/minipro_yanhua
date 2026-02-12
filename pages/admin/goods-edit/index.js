// pages/admin/goods-edit/index.js
import Toast from 'tdesign-miniprogram/toast/index';

Page({
  data: {
    goodsList: [],
    keyword: '',
    loading: false,
  },

  onLoad() {
    this.loadGoodsList();
  },

  // 加载商品列表
  async loadGoodsList() {
    if (this.data.loading) return;

    this.setData({ loading: true });
    wx.showLoading({ title: '加载中...' });

    try {
      const db = wx.cloud.database();

      // 构建查询条件
      const where = {};

      if (this.data.keyword) {
        where.title = db.RegExp({
          regexp: this.data.keyword,
          options: 'i'
        });
      }

      // 查询商品
      const result = await db.collection('goods_spu')
        .where(where)
        .orderBy('createTime', 'desc')
        .limit(100)
        .get();

      this.setData({
        goodsList: result.data,
        loading: false
      });

    } catch (error) {
      console.error('加载商品列表失败:', error);
      Toast({
        context: this,
        selector: '#t-toast',
        message: '加载失败',
        icon: 'error'
      });
      this.setData({ loading: false });
    } finally {
      wx.hideLoading();
    }
  },

  // 搜索
  onSearch(e) {
    this.setData({
      keyword: e.detail.value
    });
    this.loadGoodsList();
  },

  // 编辑商品
  editGoods(e) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/admin/goods-edit-form/index?id=${id}`
    });
  },
});
