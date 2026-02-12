// 云函数入口文件 - 批量导入商品
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

// 云函数入口函数
exports.main = async (event, context) => {
  const { goodsList } = event;

  if (!goodsList || !Array.isArray(goodsList)) {
    return {
      code: 1001,
      message: '商品列表不能为空'
    };
  }

  try {
    let successCount = 0;
    const errors = [];

    // 批量插入
    for (const goods of goodsList) {
      try {
        await db.collection('goods_spu').add({
          data: {
            ...goods,
            createTime: db.serverDate(),
            updateTime: db.serverDate()
          }
        });
        successCount++;
      } catch (error) {
        errors.push({
          spuId: goods.spuId,
          error: error.message
        });
      }
    }

    return {
      code: 0,
      message: '导入完成',
      data: {
        total: goodsList.length,
        success: successCount,
        failed: errors.length,
        errors
      }
    };

  } catch (error) {
    console.error('批量导入失败:', error);
    return {
      code: 5000,
      message: '批量导入失败',
      error: error.message
    };
  }
};
