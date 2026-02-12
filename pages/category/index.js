import { getCategoryGoods, getGoodsList } from '../../utils/goodsManager';

Page({
  data: {
    list: [
      {
        groupId: 'bead',
        name: '吐珠系列',
        thumbnail: '',
        children: [],
      },
      {
        groupId: 'rocket',
        name: '火箭系列',
        thumbnail: '',
        children: [],
      },
      {
        groupId: 'fountain',
        name: '喷花系列',
        thumbnail: '',
        children: [],
      },
      {
        groupId: 'incense',
        name: '线香系列',
        thumbnail: '',
        children: [],
      },
      {
        groupId: 'toy',
        name: '玩具系列',
        thumbnail: '',
        children: [],
      },
      {
        groupId: 'gentle',
        name: '温柔系列',
        thumbnail: '',
        children: [],
      },
    ],
  },

  async init() {
    try {
      // 从本地缓存获取商品数据,必要时更新
      await getGoodsList();

      // 获取分类商品
      const categoryGoods = getCategoryGoods();

      // 映射数据到列表
      const seriesMap = {
        bead: categoryGoods.beadSeries,
        rocket: categoryGoods.rocketSeries,
        fountain: categoryGoods.fountainSeries,
        incense: categoryGoods.incenseSeries,
        toy: categoryGoods.toySeries,
        gentle: categoryGoods.gentleSeries,
      };

      // 收集所有需要转换的云存储fileID
      const allFileIDs = [];
      Object.values(seriesMap).forEach(goods => {
        goods.forEach(item => {
          if (item.primaryImage && item.primaryImage.startsWith('cloud://')) {
            allFileIDs.push(item.primaryImage);
          }
        });
      });

      // 批量获取临时链接
      let tempURLMap = {};
      if (allFileIDs.length > 0) {
        try {
          const result = await wx.cloud.getTempFileURL({
            fileList: allFileIDs
          });
          result.fileList.forEach(file => {
            tempURLMap[file.fileID] = file.tempFileURL;
          });
        } catch (error) {
          console.error('获取图片临时链接失败:', error);
        }
      }

      const updatedList = this.data.list.map(category => {
        const goods = seriesMap[category.groupId] || [];

        // 转换为分类页需要的格式
        const children = goods.map(item => ({
          id: item._id,
          name: item.title,
          thumbnail: tempURLMap[item.primaryImage] || item.primaryImage || '',
          price: item.salePrice,
          costPrice: item.costPrice,
        }));

        // 使用第一个商品的图片作为分类缩略图
        const thumbnail = children.length > 0 ? children[0].thumbnail : '';

        return {
          ...category,
          thumbnail,
          children,
        };
      });

      this.setData({
        list: updatedList,
      });
    } catch (error) {
      console.error('加载分类数据失败:', error);
    }
  },

  onShow() {
    this.getTabBar().init();
  },

  onChange() {
    wx.navigateTo({
      url: '/pages/goods/list/index',
    });
  },

  onLoad() {
    this.init(true);
  },
});
