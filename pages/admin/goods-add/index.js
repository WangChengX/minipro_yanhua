// pages/admin/goods-add/index.js
import Toast from 'tdesign-miniprogram/toast/index';

Page({
  data: {
    formData: {
      title: '',           // 商品名称
      desc: '',            // 商品描述
      costPrice: '',       // 进价
      salePrice: '',       // 售价
      primaryImage: '',    // 主图
      images: [],          // 商品图片列表
      videoQrCode: '',     // 效果视频二维码
      tags: [],            // 标签（多选）
      series: [],          // 系列（必选至少一个）
      isPutOnSale: 1,      // 是否上架：1上架，0下架
    },
    uploadedImages: [],    // 已上传的商品图片列表
    uploadedVideoQrCode: '', // 已上传的视频二维码
    uploading: false,
    saleStatusOptions: [   // 上架状态选项
      { label: '上架', value: 1 },
      { label: '下架', value: 0 },
    ],
    tagOptions: [          // 标签选项（可多选）
      { label: '精品推荐', value: '精品推荐' },
      { label: '经典老款', value: '经典老款' },
      { label: '马年新款', value: '马年新款' },
      { label: '人气榜', value: '人气榜' },
    ],
    seriesOptions: [       // 系列选项（必选至少一个）
      { label: '吐珠系列', value: '吐珠系列' },
      { label: '火箭系列', value: '火箭系列' },
      { label: '喷花系列', value: '喷花系列' },
      { label: '线香系列', value: '线香系列' },
      { label: '玩具系列', value: '玩具系列' },
      { label: '温柔系列', value: '温柔系列' },
    ],
  },

  onLoad() {
    // 页面加载
  },

  // 输入商品名称
  onTitleInput(e) {
    this.setData({
      'formData.title': e.detail.value
    });
  },

  // 输入商品描述
  onDescInput(e) {
    this.setData({
      'formData.desc': e.detail.value
    });
  },

  // 输入进价
  onCostPriceInput(e) {
    this.setData({
      'formData.costPrice': e.detail.value
    });
  },

  // 输入售价
  onSalePriceInput(e) {
    this.setData({
      'formData.salePrice': e.detail.value
    });
  },

  // 选择标签（多选）
  onTagsChange(e) {
    this.setData({
      'formData.tags': e.detail.value
    });
  },

  // 选择系列（多选，至少一个）
  onSeriesChange(e) {
    this.setData({
      'formData.series': e.detail.value
    });
  },

  // 选择是否上架
  onSaleStatusChange(e) {
    this.setData({
      'formData.isPutOnSale': e.detail.value
    });
  },

  // 选择图片
  async chooseImage() {
    try {
      const res = await wx.chooseMedia({
        count: 9 - this.data.uploadedImages.length, // 最多9张
        mediaType: ['image'],
        sourceType: ['album', 'camera'],
        sizeType: ['compressed'],
      });

      const tempFiles = res.tempFiles;
      this.uploadImages(tempFiles);
    } catch (error) {
      if (error.errMsg !== 'chooseMedia:fail cancel') {
        console.error('选择图片失败:', error);
        Toast({
          context: this,
          selector: '#t-toast',
          message: '选择图片失败',
          icon: 'error',
        });
      }
    }
  },

  // 上传图片到云存储
  async uploadImages(tempFiles) {
    this.setData({ uploading: true });
    wx.showLoading({ title: '上传中...' });

    try {
      const uploadPromises = tempFiles.map(async (file) => {
        const cloudPath = `goods/${Date.now()}_${Math.random().toString(36).slice(2)}.${file.tempFilePath.split('.').pop()}`;
        const result = await wx.cloud.uploadFile({
          cloudPath,
          filePath: file.tempFilePath,
        });
        return result.fileID;
      });

      const fileIDs = await Promise.all(uploadPromises);

      const newImages = [...this.data.uploadedImages, ...fileIDs];
      this.setData({
        uploadedImages: newImages,
        'formData.images': newImages,
        'formData.primaryImage': newImages[0] || '', // 第一张作为主图
      });

      Toast({
        context: this,
        selector: '#t-toast',
        message: '上传成功',
        icon: 'success',
      });
    } catch (error) {
      console.error('上传图片失败:', error);
      Toast({
        context: this,
        selector: '#t-toast',
        message: '上传失败',
        icon: 'error',
      });
    } finally {
      this.setData({ uploading: false });
      wx.hideLoading();
    }
  },

  // 删除图片
  deleteImage(e) {
    const { index } = e.currentTarget.dataset;
    const images = this.data.uploadedImages;
    images.splice(index, 1);

    this.setData({
      uploadedImages: images,
      'formData.images': images,
      'formData.primaryImage': images[0] || '',
    });
  },

  // 预览图片
  previewImage(e) {
    const { url } = e.currentTarget.dataset;
    wx.previewImage({
      current: url,
      urls: this.data.uploadedImages,
    });
  },

  // 选择视频二维码图片
  async chooseVideoQrCode() {
    try {
      const res = await wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sourceType: ['album', 'camera'],
        sizeType: ['compressed'],
      });

      const tempFile = res.tempFiles[0];
      this.uploadVideoQrCode(tempFile);
    } catch (error) {
      if (error.errMsg !== 'chooseMedia:fail cancel') {
        console.error('选择图片失败:', error);
        Toast({
          context: this,
          selector: '#t-toast',
          message: '选择图片失败',
          icon: 'error',
        });
      }
    }
  },

  // 上传视频二维码到云存储
  async uploadVideoQrCode(tempFile) {
    this.setData({ uploading: true });
    wx.showLoading({ title: '上传中...' });

    try {
      const cloudPath = `goods/qrcode/${Date.now()}_${Math.random().toString(36).slice(2)}.${tempFile.tempFilePath.split('.').pop()}`;
      const result = await wx.cloud.uploadFile({
        cloudPath,
        filePath: tempFile.tempFilePath,
      });

      this.setData({
        uploadedVideoQrCode: result.fileID,
        'formData.videoQrCode': result.fileID,
      });

      Toast({
        context: this,
        selector: '#t-toast',
        message: '上传成功',
        icon: 'success',
      });
    } catch (error) {
      console.error('上传失败:', error);
      Toast({
        context: this,
        selector: '#t-toast',
        message: '上传失败',
        icon: 'error',
      });
    } finally {
      this.setData({ uploading: false });
      wx.hideLoading();
    }
  },

  // 删除视频二维码
  deleteVideoQrCode() {
    this.setData({
      uploadedVideoQrCode: '',
      'formData.videoQrCode': '',
    });
  },

  // 预览视频二维码
  previewVideoQrCode() {
    wx.previewImage({
      current: this.data.uploadedVideoQrCode,
      urls: [this.data.uploadedVideoQrCode],
    });
  },

  // 提交表单
  async submitForm() {
    const { formData } = this.data;

    // 验证必填项
    if (!formData.title) {
      Toast({
        context: this,
        selector: '#t-toast',
        message: '请输入商品名称',
        icon: 'error',
      });
      return;
    }

    if (!formData.costPrice || formData.costPrice <= 0) {
      Toast({
        context: this,
        selector: '#t-toast',
        message: '请输入正确的进价',
        icon: 'error',
      });
      return;
    }

    if (!formData.salePrice || formData.salePrice <= 0) {
      Toast({
        context: this,
        selector: '#t-toast',
        message: '请输入正确的售价',
        icon: 'error',
      });
      return;
    }

    if (formData.series.length === 0) {
      Toast({
        context: this,
        selector: '#t-toast',
        message: '请至少选择一个系列',
        icon: 'error',
      });
      return;
    }

    if (formData.images.length === 0) {
      Toast({
        context: this,
        selector: '#t-toast',
        message: '请至少上传一张商品图片',
        icon: 'error',
      });
      return;
    }

    wx.showLoading({ title: '提交中...' });

    try {
      const db = wx.cloud.database();

      // 构建商品数据
      const goodsData = {
        ...formData,
        costPrice: parseFloat(formData.costPrice) * 100, // 转换为分
        salePrice: parseFloat(formData.salePrice) * 100, // 转换为分
        createTime: db.serverDate(),
        updateTime: db.serverDate(),
      };

      // 添加到云数据库
      await db.collection('goods_spu').add({
        data: goodsData
      });

      Toast({
        context: this,
        selector: '#t-toast',
        message: '录入成功',
        icon: 'success',
      });

      // 延迟返回
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);

    } catch (error) {
      console.error('录入失败:', error);
      Toast({
        context: this,
        selector: '#t-toast',
        message: '录入失败，请重试',
        icon: 'error',
      });
    } finally {
      wx.hideLoading();
    }
  },
});
