// utils/initDatabase.js
// 初始化云数据库集合

/**
 * 初始化 goods_spu 集合
 * 需要在云开发控制台手动创建，或使用此脚本引导
 */
export async function initGoodsCollection() {
  try {
    const db = wx.cloud.database();

    // 尝试查询集合，检查是否存在
    await db.collection('goods_spu').limit(1).get();

    console.log('goods_spu 集合已存在');
    return { success: true, message: 'goods_spu 集合已存在' };
  } catch (error) {
    if (error.errCode === -502005) {
      // 集合不存在
      console.error('goods_spu 集合不存在，需要手动创建');

      return {
        success: false,
        message: '需要在云开发控制台创建 goods_spu 集合',
        instructions: [
          '1. 打开微信开发者工具',
          '2. 点击顶部菜单：云开发 → 云数据库',
          '3. 点击"添加集合"按钮',
          '4. 集合名称输入：goods_spu',
          '5. 权限设置：所有用户可读，仅创建者可写',
          '6. 点击确定创建'
        ]
      };
    }

    throw error;
  }
}

/**
 * 商品数据结构示例
 */
export const goodsSchema = {
  _id: 'String',              // 自动生成的ID
  title: 'String',            // 商品名称
  desc: 'String',             // 商品描述
  costPrice: 'Number',        // 进价（分）
  salePrice: 'Number',        // 售价（分）
  primaryImage: 'String',     // 主图（云存储fileID）
  images: 'Array<String>',    // 商品图片列表（云存储fileID数组）
  videoQrCode: 'String',      // 视频二维码（云存储fileID）
  tags: 'Array<String>',      // 标签数组，如：['精品推荐', '经典老款']
  series: 'Array<String>',    // 系列数组，如：['吐珠系列', '火箭系列']
  isPutOnSale: 'Number',      // 是否上架：1上架，0下架
  createTime: 'Date',         // 创建时间
  updateTime: 'Date',         // 更新时间
};

/**
 * 测试数据 - 用于验证集合是否创建成功
 */
export async function addTestGoods() {
  try {
    const db = wx.cloud.database();

    const testGoods = {
      title: '测试烟花商品',
      desc: '这是一个测试商品，用于验证数据库配置',
      costPrice: 1000,        // 10元
      salePrice: 1500,        // 15元
      primaryImage: '',
      images: [],
      videoQrCode: '',
      tags: ['精品推荐'],
      series: ['吐珠系列'],
      isPutOnSale: 1,
      createTime: db.serverDate(),
      updateTime: db.serverDate(),
    };

    const result = await db.collection('goods_spu').add({
      data: testGoods
    });

    console.log('测试商品添加成功:', result);
    return { success: true, _id: result._id };
  } catch (error) {
    console.error('添加测试商品失败:', error);
    return { success: false, error };
  }
}
