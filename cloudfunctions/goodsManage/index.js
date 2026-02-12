// 云函数入口文件 - 商品管理（增删改）
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

// 生成商品ID
function generateSpuId() {
  return 'SPU' + Date.now() + Math.random().toString(36).substr(2, 9);
}

// 生成SKU ID
function generateSkuId() {
  return 'SKU' + Date.now() + Math.random().toString(36).substr(2, 9);
}

// 云函数入口函数
exports.main = async (event, context) => {
  const { action, data } = event;
  const wxContext = cloud.getWXContext();

  // 简单的权限验证（实际项目中应该更严格）
  // 可以检查 wxContext.OPENID 是否是管理员

  try {
    switch (action) {
      case 'add':
        return await addGoods(data);
      case 'update':
        return await updateGoods(data);
      case 'delete':
        return await deleteGoods(data);
      case 'batchSaleStatus':
        return await batchSaleStatus(data);
      default:
        return {
          code: 1001,
          message: '无效的操作类型'
        };
    }
  } catch (error) {
    console.error('商品管理操作失败:', error);
    return {
      code: 5000,
      message: '操作失败',
      error: error.message
    };
  }
};

// 添加商品
async function addGoods(data) {
  const {
    title,
    primaryImage,
    images = [],
    categoryIds = [],
    specList = [],
    skuList = [],
    desc = [],
    spuTagList = []
  } = data;

  // 数据验证
  if (!title || !primaryImage) {
    return {
      code: 1001,
      message: '商品标题和主图不能为空'
    };
  }

  // 生成SPU ID
  const spuId = generateSpuId();

  // 处理SKU列表，生成SKU ID
  const processedSkuList = skuList.map(sku => ({
    ...sku,
    skuId: generateSkuId()
  }));

  // 计算价格范围
  const prices = processedSkuList.map(sku => sku.salePrice || 0);
  const linePrices = processedSkuList.map(sku => sku.linePrice || 0);
  const minSalePrice = Math.min(...prices);
  const maxSalePrice = Math.max(...prices);
  const minLinePrice = Math.min(...linePrices);
  const maxLinePrice = Math.max(...linePrices);

  // 计算总库存
  const spuStockQuantity = processedSkuList.reduce((sum, sku) => sum + (sku.stockQuantity || 0), 0);

  // 构建商品数据
  const goodsData = {
    spuId,
    saasId: '88888888',
    storeId: '1000',
    title,
    primaryImage,
    images,
    video: null,
    minSalePrice,
    maxSalePrice,
    minLinePrice,
    maxLinePrice,
    spuStockQuantity,
    soldNum: 0,
    isPutOnSale: 1,
    isAvailable: 1,
    categoryIds,
    specList,
    skuList: processedSkuList,
    spuTagList,
    desc,
    etitle: '',
    createTime: db.serverDate(),
    updateTime: db.serverDate()
  };

  // 插入数据库
  const result = await db.collection('goods_spu').add({
    data: goodsData
  });

  return {
    code: 0,
    message: '添加成功',
    data: {
      _id: result._id,
      spuId
    }
  };
}

// 更新商品
async function updateGoods(data) {
  const { spuId, ...updateData } = data;

  if (!spuId) {
    return {
      code: 1001,
      message: '商品ID不能为空'
    };
  }

  // 如果更新了SKU，重新计算价格和库存
  if (updateData.skuList) {
    const prices = updateData.skuList.map(sku => sku.salePrice || 0);
    const linePrices = updateData.skuList.map(sku => sku.linePrice || 0);
    updateData.minSalePrice = Math.min(...prices);
    updateData.maxSalePrice = Math.max(...prices);
    updateData.minLinePrice = Math.min(...linePrices);
    updateData.maxLinePrice = Math.max(...linePrices);
    updateData.spuStockQuantity = updateData.skuList.reduce((sum, sku) => sum + (sku.stockQuantity || 0), 0);
  }

  updateData.updateTime = db.serverDate();

  // 更新数据库
  const result = await db.collection('goods_spu')
    .where({ spuId })
    .update({
      data: updateData
    });

  if (result.stats.updated === 0) {
    return {
      code: 2001,
      message: '商品不存在'
    };
  }

  return {
    code: 0,
    message: '更新成功'
  };
}

// 删除商品
async function deleteGoods(data) {
  const { spuId } = data;

  if (!spuId) {
    return {
      code: 1001,
      message: '商品ID不能为空'
    };
  }

  // 删除商品（软删除，实际项目中建议使用软删除）
  const result = await db.collection('goods_spu')
    .where({ spuId })
    .remove();

  if (result.stats.removed === 0) {
    return {
      code: 2001,
      message: '商品不存在'
    };
  }

  return {
    code: 0,
    message: '删除成功'
  };
}

// 批量上下架
async function batchSaleStatus(data) {
  const { spuIds, isPutOnSale } = data;

  if (!spuIds || !Array.isArray(spuIds) || spuIds.length === 0) {
    return {
      code: 1001,
      message: '商品ID列表不能为空'
    };
  }

  const result = await db.collection('goods_spu')
    .where({
      spuId: _.in(spuIds)
    })
    .update({
      data: {
        isPutOnSale,
        updateTime: db.serverDate()
      }
    });

  return {
    code: 0,
    message: '操作成功',
    data: {
      updated: result.stats.updated
    }
  };
}
