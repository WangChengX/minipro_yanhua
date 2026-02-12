// 云函数入口文件
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

// 云函数入口函数
exports.main = async (event, context) => {
  const { spuId } = event;

  if (!spuId) {
    return {
      code: 1001,
      message: '商品ID不能为空'
    };
  }

  try {
    // 查询商品详情
    const result = await db.collection('goods_spu')
      .where({
        spuId: spuId
      })
      .get();

    if (result.data.length === 0) {
      return {
        code: 2001,
        message: '商品不存在'
      };
    }

    const goods = result.data[0];

    // 增加浏览量（可选）
    await db.collection('goods_spu')
      .where({
        spuId: spuId
      })
      .update({
        data: {
          viewCount: db.command.inc(1)
        }
      });

    return {
      code: 0,
      message: 'success',
      data: goods
    };

  } catch (error) {
    console.error('查询商品详情失败:', error);
    return {
      code: 5000,
      message: '查询商品详情失败',
      error: error.message
    };
  }
};
