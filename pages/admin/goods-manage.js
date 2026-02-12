// pages/admin/goods-manage.js
import Toast from 'tdesign-miniprogram/toast/index';

// 烟花管理菜单
const goodsMenuData = [
  {
    title: '烟花录入',
    url: '/pages/admin/goods-add/index',
    type: 'add',
    icon: 'add-circle',
  },
  {
    title: '烟花下架',
    url: '/pages/admin/goods-remove/index',
    type: 'remove',
    icon: 'remove-circle',
  },
  {
    title: '烟花信息修改',
    url: '/pages/admin/goods-edit/index',
    type: 'edit',
    icon: 'edit',
  },
];

Page({
  data: {
    menuData: goodsMenuData,
  },

  onLoad() {
    // 页面加载时初始化
  },

  // 点击菜单项
  onClickCell({ currentTarget }) {
    const { url, type } = currentTarget.dataset;

    if (url) {
      wx.navigateTo({
        url,
        fail: (err) => {
          console.error('跳转失败:', err);
          Toast({
            context: this,
            selector: '#t-toast',
            message: '页面跳转失败',
            icon: 'error',
          });
        }
      });
    } else {
      Toast({
        context: this,
        selector: '#t-toast',
        message: '功能开发中',
        icon: 'info',
      });
    }
  },
});
