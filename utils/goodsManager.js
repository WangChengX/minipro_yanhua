// utils/goodsManager.js
// 商品数据管理工具

/**
 * 从云数据库拉取所有商品到本地缓存
 */
export async function fetchGoodsFromCloud() {
  try {
    wx.showLoading({ title: '加载商品数据...' });

    const db = wx.cloud.database();

    // 查询所有已上架的商品
    const result = await db.collection('goods_spu')
      .where({
        isPutOnSale: 1  // 只获取已上架的商品
      })
      .get();

    const goodsList = result.data || [];

    // 保存到本地缓存
    wx.setStorageSync('goodsList', goodsList);
    wx.setStorageSync('goodsUpdateTime', Date.now());

    console.log('商品数据拉取成功，共', goodsList.length, '件商品');

    wx.hideLoading();
    return goodsList;

  } catch (error) {
    console.error('拉取商品数据失败:', error);
    wx.hideLoading();

    // 如果拉取失败，尝试使用缓存数据
    const cachedGoods = wx.getStorageSync('goodsList') || [];
    return cachedGoods;
  }
}

/**
 * 从本地缓存获取商品列表
 */
export function getGoodsFromCache() {
  try {
    return wx.getStorageSync('goodsList') || [];
  } catch (error) {
    console.error('获取缓存商品失败:', error);
    return [];
  }
}

/**
 * 检查缓存是否需要更新（超过30分钟更新一次）
 */
export function shouldUpdateCache() {
  const updateTime = wx.getStorageSync('goodsUpdateTime');
  if (!updateTime) return true;

  const now = Date.now();
  const diff = now - updateTime;
  const CACHE_DURATION = 30 * 60 * 1000; // 30分钟

  return diff > CACHE_DURATION;
}

/**
 * 获取商品数据（优先使用缓存，必要时更新）
 */
export async function getGoodsList(forceUpdate = false) {
  // 如果强制更新或缓存过期，从云端拉取
  if (forceUpdate || shouldUpdateCache()) {
    return await fetchGoodsFromCloud();
  }

  // 否则使用缓存
  return getGoodsFromCache();
}

/**
 * 按照进价排序（从高到低）
 */
function sortByCostPrice(goods) {
  return goods.sort((a, b) => b.costPrice - a.costPrice);
}

/**
 * 根据标签筛选商品
 * @param {String} tag 标签名称
 */
export function getGoodsByTag(tag) {
  const allGoods = getGoodsFromCache();
  const filteredGoods = allGoods.filter(item =>
    item.tags && item.tags.includes(tag)
  );
  return sortByCostPrice(filteredGoods);
}

/**
 * 根据系列筛选商品
 * @param {String} series 系列名称
 */
export function getGoodsBySeries(series) {
  const allGoods = getGoodsFromCache();
  const filteredGoods = allGoods.filter(item =>
    item.series && item.series.includes(series)
  );
  return sortByCostPrice(filteredGoods);
}

/**
 * 获取首页展示的商品数据
 */
export function getHomePageGoods() {
  return {
    featured: getGoodsByTag('精品推荐'),     // 精品推荐
    classic: getGoodsByTag('经典老款'),      // 经典老款
    newYear: getGoodsByTag('马年新款'),      // 马年新品
    popular: getGoodsByTag('人气榜'),        // 人气榜
  };
}

/**
 * 获取分类页展示的商品数据
 */
export function getCategoryGoods() {
  return {
    beadSeries: getGoodsBySeries('吐珠系列'),     // 吐珠系列
    rocketSeries: getGoodsBySeries('火箭系列'),   // 火箭系列
    fountainSeries: getGoodsBySeries('喷花系列'), // 喷花系列
    incenseSeries: getGoodsBySeries('线香系列'),  // 线香系列
    toySeries: getGoodsBySeries('玩具系列'),      // 玩具系列
    gentleSeries: getGoodsBySeries('温柔系列'),   // 温柔系列
  };
}

/**
 * 清除商品缓存
 */
export function clearGoodsCache() {
  wx.removeStorageSync('goodsList');
  wx.removeStorageSync('goodsUpdateTime');
}
