// 云函数入口文件
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

// 云函数入口函数
exports.main = async (event, context) => {
  const { page = 1, pageSize = 20, categoryId, keyword, sortBy = 'createTime', sortOrder = 'desc' } = event;

  try {
    // 构建查询条件
    const where = {
      isPutOnSale: 1  // 只查询已上架的商品
    };

    // 分类筛选
    if (categoryId) {
      where.categoryIds = _.in([categoryId]);
    }

    // 关键词搜索
    if (keyword) {
      where.title = db.RegExp({
        regexp: keyword,
        options: 'i'  // 不区分大小写
      });
    }

    // 计算跳过的记录数
    const skip = (page - 1) * pageSize;

    // 排序字段映射
    const sortField = sortBy === 'sales' ? 'soldNum' :
                     sortBy === 'price' ? 'minSalePrice' :
                     'createTime';
    const sortValue = sortOrder === 'asc' ? 1 : -1;

    // 查询商品列表
    const result = await db.collection('goods_spu')
      .where(where)
      .orderBy(sortField, sortValue)
      .skip(skip)
      .limit(pageSize)
      .field({
        spuId: true,
        title: true,
        primaryImage: true,
        minSalePrice: true,
        maxLinePrice: true,
        soldNum: true,
        spuTagList: true
      })
      .get();

    // 查询总数
    const countResult = await db.collection('goods_spu')
      .where(where)
      .count();

    // 格式化返回数据（与Mock数据格式保持一致）
    const list = result.data.map(item => ({
      spuId: item.spuId,
      thumb: item.primaryImage,
      title: item.title,
      price: item.minSalePrice,
      originPrice: item.maxLinePrice,
      tags: item.spuTagList ? item.spuTagList.map(tag => tag.title) : [],
      soldNum: item.soldNum || 0
    }));

    return {
      code: 0,
      message: 'success',
      data: {
        list,
        total: countResult.total,
        page,
        pageSize,
        totalPages: Math.ceil(countResult.total / pageSize)
      }
    };

  } catch (error) {
    console.error('查询商品列表失败:', error);
    return {
      code: 5000,
      message: '查询商品列表失败',
      error: error.message
    };
  }
};
