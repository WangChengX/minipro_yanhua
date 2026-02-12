/**
 * 云数据库初始化脚本
 *
 * 使用说明：
 * 1. 在微信开发者工具中打开「云开发控制台」
 * 2. 进入「数据库」→「集合管理」
 * 3. 创建集合：goods_spu
 * 4. 创建集合：goods_category
 * 5. 在小程序中运行此脚本，将Mock数据导入云数据库
 *
 * 运行方式：
 * 在小程序的某个页面（如首页）的 onLoad 中调用：
 * import { initCloudDatabase } from '../../utils/initCloudDB';
 * initCloudDatabase();
 */

import { genGood } from '../model/good';

// 初始化云数据库
export async function initCloudDatabase() {
  try {
    console.log('开始初始化云数据库...');

    // 检查是否已经初始化过
    const db = wx.cloud.database();
    const checkResult = await db.collection('goods_spu').count();

    if (checkResult.total > 0) {
      console.log('数据库已有数据，跳过初始化');
      wx.showModal({
        title: '提示',
        content: `数据库已有 ${checkResult.total} 条商品数据，是否清空并重新导入？`,
        success: async (res) => {
          if (res.confirm) {
            await clearAndImport();
          }
        }
      });
      return;
    }

    // 导入数据
    await importMockData();

  } catch (error) {
    console.error('初始化云数据库失败:', error);
    wx.showToast({
      title: '初始化失败',
      icon: 'none'
    });
  }
}

// 清空并重新导入
async function clearAndImport() {
  wx.showLoading({ title: '清空数据中...' });

  const db = wx.cloud.database();
  const _ = db.command;

  // 清空商品表
  await db.collection('goods_spu').where({
    _id: _.exists(true)
  }).remove();

  wx.hideLoading();

  // 重新导入
  await importMockData();
}

// 导入Mock数据
async function importMockData() {
  wx.showLoading({ title: '导入数据中...' });

  const db = wx.cloud.database();

  // 生成10个商品数据（可以根据需要调整数量）
  const goodsList = [];
  for (let i = 0; i < 10; i++) {
    const goods = genGood(i);
    goodsList.push({
      ...goods,
      createTime: new Date(),
      updateTime: new Date()
    });
  }

  // 批量插入（云数据库单次最多插入20条）
  const batchSize = 20;
  let successCount = 0;

  for (let i = 0; i < goodsList.length; i += batchSize) {
    const batch = goodsList.slice(i, i + batchSize);

    try {
      // 使用云函数批量插入（更稳定）
      const result = await wx.cloud.callFunction({
        name: 'batchImportGoods',
        data: {
          goodsList: batch
        }
      });

      if (result.result.code === 0) {
        successCount += batch.length;
      }
    } catch (error) {
      console.error('批量导入失败:', error);
      // 如果云函数不存在，使用直接插入
      for (const goods of batch) {
        try {
          await db.collection('goods_spu').add({
            data: goods
          });
          successCount++;
        } catch (err) {
          console.error('插入商品失败:', err);
        }
      }
    }
  }

  wx.hideLoading();

  wx.showModal({
    title: '导入完成',
    content: `成功导入 ${successCount} 条商品数据`,
    showCancel: false
  });

  console.log(`数据导入完成，共导入 ${successCount} 条数据`);
}

// 导出分类数据
export async function importCategoryData() {
  const db = wx.cloud.database();

  // 示例分类数据
  const categories = [
    {
      categoryId: '127880527393854975',
      parentId: null,
      name: '女装',
      icon: 'https://cdn-we-retail.ym.tencent.com/tsr/classify/img-1.png',
      sortOrder: 1,
      level: 1
    },
    {
      categoryId: '127880527393854976',
      parentId: '127880527393854975',
      name: '连衣裙',
      icon: '',
      sortOrder: 1,
      level: 2
    },
    {
      categoryId: '127880527393854977',
      parentId: null,
      name: '男装',
      icon: 'https://cdn-we-retail.ym.tencent.com/tsr/classify/img-2.png',
      sortOrder: 2,
      level: 1
    },
    {
      categoryId: '127880527393854978',
      parentId: null,
      name: '数码',
      icon: 'https://cdn-we-retail.ym.tencent.com/tsr/classify/img-3.png',
      sortOrder: 3,
      level: 1
    }
  ];

  wx.showLoading({ title: '导入分类中...' });

  let successCount = 0;
  for (const category of categories) {
    try {
      await db.collection('goods_category').add({
        data: category
      });
      successCount++;
    } catch (error) {
      console.error('插入分类失败:', error);
    }
  }

  wx.hideLoading();

  wx.showToast({
    title: `导入${successCount}个分类`,
    icon: 'success'
  });
}
