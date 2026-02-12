import updateManager from './common/updateManager';
import { fetchGoodsFromCloud } from './utils/goodsManager';

App({
  onLaunch: function () {
    // 初始化云开发环境
    if (wx.cloud) {
      wx.cloud.init({
        env: 'cloudbase-7g549smu7cc14f68', // 您的云开发环境ID
        traceUser: true,
      });
      console.log('云开发环境初始化成功');

      // 拉取商品数据到本地缓存
      fetchGoodsFromCloud();
    } else {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    }
  },
  onShow: function () {
    updateManager();
  },
});
