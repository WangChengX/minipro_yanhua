import { config } from '../../config/index';
import { callCloudFunction } from '../../utils/cloud';

/** 获取商品列表 - Mock数据 */
function mockFetchGoodsList(pageIndex = 1, pageSize = 20) {
  const { delay } = require('../_utils/delay');
  const { getGoodsList } = require('../../model/goods');
  return delay().then(() =>
    getGoodsList(pageIndex, pageSize).map((item) => {
      return {
        spuId: item.spuId,
        thumb: item.primaryImage,
        title: item.title,
        price: item.minSalePrice,
        originPrice: item.maxLinePrice,
        tags: item.spuTagList.map((tag) => tag.title),
      };
    }),
  );
}

/** 获取商品列表 - 云开发 */
function cloudFetchGoodsList(pageIndex = 1, pageSize = 20, options = {}) {
  return callCloudFunction('goodsList', {
    page: pageIndex,
    pageSize,
    ...options
  }).then(res => {
    return res.list || [];
  });
}

/** 获取商品列表 */
export function fetchGoodsList(pageIndex = 1, pageSize = 20, options = {}) {
  if (config.useMock) {
    return mockFetchGoodsList(pageIndex, pageSize);
  }
  return cloudFetchGoodsList(pageIndex, pageSize, options);
}
