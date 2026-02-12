// pages/admin/goods-remove/index.js
import Toast from 'tdesign-miniprogram/toast/index';

Page({
  data: {
    goodsList: [],
    selectedIds: [],
    keyword: '',
    loading: false,
  },

  onLoad() {
    this.loadGoodsList();
  },

  // 加载已上架的商品列表
  async loadGoodsList() {
    if (this.data.loading) return;

    this.setData({ loading: true });
    wx.showLoading({ title: '加载中...' });

    try {
      const db = wx.cloud.database();

      // 构建查询条件 - 只查询已上架的商品
      const where = { isPutOnSale: 1 };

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

  // 选择商品
  onCheckboxChange(e) {
    this.setData({
      selectedIds: e.detail.value
    });
  },

  // 下架单个商品
  async removeGoods(e) {
    const { id, title } = e.currentTarget.dataset;

    const res = await wx.showModal({
      title: '确认下架',
      content: `确定要下架"${title}"吗？`
    });

    if (!res.confirm) return;

    wx.showLoading({ title: '下架中...' });

    try {
      const db = wx.cloud.database();
      await db.collection('goods_spu').doc(id).update({
        data: {
          isPutOnSale: 0,
          updateTime: db.serverDate()
        }
      });

      Toast({
        context: this,
        selector: '#t-toast',
        message: '下架成功',
        icon: 'success'
      });

      this.loadGoodsList();

    } catch (error) {
      console.error('下架失败:', error);
      Toast({
        context: this,
        selector: '#t-toast',
        message: '下架失败',
        icon: 'error'
      });
    } finally {
      wx.hideLoading();
    }
  },

  // 批量下架
  async batchRemove() {
    if (this.data.selectedIds.length === 0) {
      Toast({
        context: this,
        selector: '#t-toast',
        message: '请先选择要下架的商品',
        icon: 'error'
      });
      return;
    }

    const res = await wx.showModal({
      title: '确认批量下架',
      content: `确定要下架选中的 ${this.data.selectedIds.length} 个商品吗？`
    });

    if (!res.confirm) return;

    wx.showLoading({ title: '下架中...' });

    try {
      const db = wx.cloud.database();
      const _ = db.command;

      // 批量更新
      await db.collection('goods_spu').where({
        _id: _.in(this.data.selectedIds)
      }).update({
        data: {
          isPutOnSale: 0,
          updateTime: db.serverDate()
        }
      });

      Toast({
        context: this,
        selector: '#t-toast',
        message: '批量下架成功',
        icon: 'success'
      });

      this.setData({ selectedIds: [] });
      this.loadGoodsList();

    } catch (error) {
      console.error('批量下架失败:', error);
      Toast({
        context: this,
        selector: '#t-toast',
        message: '批量下架失败',
        icon: 'error'
      });
    } finally {
      wx.hideLoading();
    }
  },
});
