import Toast from 'tdesign-miniprogram/toast/index';
import { getGoodsFromCache } from '../../../utils/goodsManager';

Page({
  data: {
    details: {},
    primaryImage: '',
    spuId: '',
    navigation: { type: 'fraction' },
    current: 0,
    autoplay: true,
    duration: 500,
    interval: 5000,
    soldNum: 0,
    minSalePrice: 0,
    maxSalePrice: 0,
    maxLinePrice: 0,
    isStock: true,
    swiperImageProps: { mode: 'aspectFill' },
  },

  // 轮播图变化
  onSwiperChange(e) {
    const { current } = e.detail;
    this.setData({ current });
  },

  // 点击图片预览
  showCurImg(e) {
    const { index } = e.detail;
    const { images } = this.data.details;
    wx.previewImage({
      current: images[index],
      urls: images,
    });
  },

  // 从本地缓存获取商品详情
  async getDetail(spuId) {
    try {
      wx.showLoading({ title: '加载中...' });

      // 从本地缓存获取所有商品
      const allGoods = getGoodsFromCache();
      const goodsData = allGoods.find(item => item._id === spuId);

      if (!goodsData) {
        wx.hideLoading();
        Toast({
          context: this,
          selector: '#t-toast',
          message: '商品不存在',
          icon: 'error',
        });
        return;
      }

      // 收集需要转换的云存储fileID
      const fileIDs = [];
      if (goodsData.primaryImage && goodsData.primaryImage.startsWith('cloud://')) {
        fileIDs.push(goodsData.primaryImage);
      }
      if (goodsData.videoQrCode && goodsData.videoQrCode.startsWith('cloud://')) {
        fileIDs.push(goodsData.videoQrCode);
      }
      if (goodsData.images && goodsData.images.length > 0) {
        goodsData.images.forEach(img => {
          if (img && img.startsWith('cloud://')) {
            fileIDs.push(img);
          }
        });
      }

      // 批量获取临时链接
      let tempURLMap = {};
      if (fileIDs.length > 0) {
        try {
          const tempResult = await wx.cloud.getTempFileURL({
            fileList: fileIDs
          });
          tempResult.fileList.forEach(file => {
            tempURLMap[file.fileID] = file.tempFileURL;
          });
        } catch (error) {
          console.error('获取图片临时链接失败:', error);
        }
      }

      // 转换图片URL
      const primaryImage = tempURLMap[goodsData.primaryImage] || goodsData.primaryImage || '';
      const videoQrCode = tempURLMap[goodsData.videoQrCode] || goodsData.videoQrCode || '';
      const images = (goodsData.images || []).map(img =>
        tempURLMap[img] || img || ''
      );

      // 组装详情数据（兼容原有模板格式）
      const details = {
        ...goodsData,
        spuId: goodsData._id,
        primaryImage: primaryImage,
        videoQrCode: videoQrCode,
        images: images.length > 0 ? images : [primaryImage], // 如果没有多图，使用主图
        title: goodsData.title || '',
        desc: goodsData.desc || '',
        tags: goodsData.tags || [],
        series: goodsData.series || [],
        minSalePrice: goodsData.salePrice || 0,
        maxSalePrice: goodsData.salePrice || 0,
        maxLinePrice: goodsData.costPrice || 0,
        spuStockQuantity: 999, // 假设库存充足
      };

      this.setData({
        details,
        isStock: true,
        maxSalePrice: goodsData.salePrice || 0,
        maxLinePrice: goodsData.costPrice || 0,
        minSalePrice: goodsData.salePrice || 0,
        primaryImage,
        soldNum: 0,
      });

      wx.hideLoading();
    } catch (error) {
      console.error('获取商品详情失败:', error);
      wx.hideLoading();
      Toast({
        context: this,
        selector: '#t-toast',
        message: '加载失败',
        icon: 'error',
      });
    }
  },

  onLoad(query) {
    const { spuId } = query;
    this.setData({
      spuId: spuId,
    });
    this.getDetail(spuId);
  },
});
