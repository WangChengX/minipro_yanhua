Component({
  data: { icon: 'cart' },

  properties: {
    count: {
      type: Number,
    },
  },

  methods: {
    goToCart() {
      wx.showToast({
        title: '购物车功能已移除',
        icon: 'none',
      });
    },
  },
});
