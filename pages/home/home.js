import { fetchHome } from '../../services/home/home';
import { getHomePageGoods, getGoodsList } from '../../utils/goodsManager';
import Toast from 'tdesign-miniprogram/toast/index';

Page({
  data: {
    imgSrcs: [],
    tabList: [
      { text: '精品推荐', key: 'featured' },
      { text: '经典老款', key: 'classic' },
      { text: '马年新款', key: 'newYear' },
      { text: '人气榜', key: 'popular' },
    ],
    goodsList: [],
    goodsListLoadStatus: 0,
    pageLoading: false,
    current: 1,
    autoplay: true,
    duration: '500',
    interval: 5000,
    navigation: { type: 'dots' },
    swiperImageProps: { mode: 'scaleToFill' },
  },

  privateData: {
    tabIndex: 0,
    allGoods: null, // 存储所有分类商品
  },

  onShow() {
    this.getTabBar().init();
  },

  onLoad() {
    this.init();
  },

  onPullDownRefresh() {
    this.loadHomePage(true); // 下拉刷新时强制从云端更新
  },

  async init() {
    this.loadHomePage(false); // 普通加载使用缓存
  },

  async loadHomePage(forceRefresh = false) {
    wx.stopPullDownRefresh();

    this.setData({
      pageLoading: true,
    });

    try {
      // 加载轮播图
      const { swiper } = await fetchHome();

      // 从本地缓存获取商品数据,下拉刷新时强制从云端更新
      await getGoodsList(forceRefresh);

      // 获取首页分类商品
      const homeGoods = getHomePageGoods();
      this.privateData.allGoods = homeGoods;

      this.setData({
        imgSrcs: swiper,
        pageLoading: false,
      });

      // 加载第一个标签的商品
      this.loadGoodsByTab(0);
    } catch (error) {
      console.error('加载首页数据失败:', error);
      this.setData({
        pageLoading: false,
        goodsListLoadStatus: 3,
      });
    }
  },

  tabChangeHandle(e) {
    this.privateData.tabIndex = e.detail;
    this.loadGoodsByTab(e.detail);
  },

  async loadGoodsByTab(tabIndex) {
    const tabs = this.data.tabList;
    const tabKey = tabs[tabIndex].key;
    const goods = this.privateData.allGoods[tabKey] || [];

    // 收集所有需要转换的云存储fileID
    const fileIDs = goods
      .map(item => item.primaryImage)
      .filter(img => img && img.startsWith('cloud://'));

    // 批量获取临时链接
    let tempURLMap = {};
    if (fileIDs.length > 0) {
      try {
        const result = await wx.cloud.getTempFileURL({
          fileList: fileIDs
        });
        result.fileList.forEach(file => {
          tempURLMap[file.fileID] = file.tempFileURL;
        });
      } catch (error) {
        console.error('获取图片临时链接失败:', error);
      }
    }

    // 转换数据格式以匹配现有模板
    const formattedGoods = goods.map(item => ({
      spuId: item._id,
      thumb: tempURLMap[item.primaryImage] || item.primaryImage || '',
      title: item.title,
      price: item.salePrice, // 使用售价
      originPrice: item.costPrice, // 进价作为原价
      tags: item.tags || [],
    }));

    this.setData({
      goodsList: formattedGoods,
      goodsListLoadStatus: 0,
    });
  },

  onReTry() {
    this.loadHomePage();
  },

  goodListClickHandle(e) {
    const { index } = e.detail;
    const { spuId } = this.data.goodsList[index];
    wx.navigateTo({
      url: `/pages/goods/details/index?spuId=${spuId}`,
    });
  },

  goodListAddCartHandle() {
    Toast({
      context: this,
      selector: '#t-toast',
      message: '点击加入购物车',
    });
  },

  navToSearchPage() {
    wx.navigateTo({ url: '/pages/goods/search/index' });
  },

  navToActivityDetail({ detail }) {
    const { index: promotionID = 0 } = detail || {};
    wx.navigateTo({
      url: `/pages/promotion/promotion-detail/index?promotion_id=${promotionID}`,
    });
  },
});
