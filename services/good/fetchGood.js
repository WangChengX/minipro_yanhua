import { config } from '../../config/index';
import { callCloudFunction } from '../../utils/cloud';

/** 获取商品详情 - Mock数据 */
function mockFetchGood(ID = 0) {
  const { delay } = require('../_utils/delay');
  const { genGood } = require('../../model/good');
  return delay().then(() => genGood(ID));
}

/** 获取商品详情 - 云开发 */
function cloudFetchGood(spuId) {
  return callCloudFunction('goodsDetail', {
    spuId: spuId
  });
}

/** 获取商品详情 */
export function fetchGood(ID = 0) {
  if (config.useMock) {
    return mockFetchGood(ID);
  }
  return cloudFetchGood(ID);
}
