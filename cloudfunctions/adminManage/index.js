// 云函数：管理员管理
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

// 超级管理员手机号（硬编码）
const SUPER_ADMIN_PHONE = '13436281572';

/**
 * 验证是否是超级管理员
 */
function isSuperAdmin(phone) {
  return phone === SUPER_ADMIN_PHONE;
}

/**
 * 获取管理员列表
 */
async function getAdminList(data) {
  const { page = 1, pageSize = 20 } = data;

  try {
    // 查询管理员列表
    const result = await db.collection('admin_users')
      .where({
        status: _.in([0, 1])  // 0禁用，1启用
      })
      .orderBy('createTime', 'desc')
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .get();

    // 获取总数
    const countResult = await db.collection('admin_users')
      .where({
        status: _.in([0, 1])
      })
      .count();

    return {
      code: 0,
      message: '获取成功',
      data: {
        list: result.data,
        total: countResult.total,
        page,
        pageSize
      }
    };
  } catch (error) {
    console.error('获取管理员列表失败:', error);
    return {
      code: -1,
      message: '获取管理员列表失败',
      error: error.message
    };
  }
}

/**
 * 添加管理员
 */
async function addAdmin(data, phone) {
  const { adminPhone, adminName = '' } = data;

  // 验证是否是超级管理员
  if (!isSuperAdmin(phone)) {
    return {
      code: -1,
      message: '只有超级管理员才能添加管理员'
    };
  }

  // 验证手机号格式
  if (!/^1[3-9]\d{9}$/.test(adminPhone)) {
    return {
      code: -1,
      message: '手机号格式不正确'
    };
  }

  // 不能添加超级管理员
  if (adminPhone === SUPER_ADMIN_PHONE) {
    return {
      code: -1,
      message: '不能添加超级管理员'
    };
  }

  try {
    // 检查是否已存在
    const existResult = await db.collection('admin_users')
      .where({
        phone: adminPhone
      })
      .get();

    if (existResult.data.length > 0) {
      // 如果已存在但被禁用，则重新启用
      if (existResult.data[0].status === 0) {
        await db.collection('admin_users')
          .doc(existResult.data[0]._id)
          .update({
            data: {
              status: 1,
              updateTime: db.serverDate()
            }
          });

        return {
          code: 0,
          message: '管理员已重新启用'
        };
      }

      return {
        code: -1,
        message: '该手机号已是管理员'
      };
    }

    // 添加新管理员
    await db.collection('admin_users').add({
      data: {
        phone: adminPhone,
        name: adminName,
        status: 1,  // 1启用
        createTime: db.serverDate(),
        updateTime: db.serverDate(),
        createdBy: phone  // 记录是谁添加的
      }
    });

    return {
      code: 0,
      message: '添加管理员成功'
    };
  } catch (error) {
    console.error('添加管理员失败:', error);
    return {
      code: -1,
      message: '添加管理员失败',
      error: error.message
    };
  }
}

/**
 * 删除管理员（实际是禁用）
 */
async function deleteAdmin(data, phone) {
  const { adminId } = data;

  // 验证是否是超级管理员
  if (!isSuperAdmin(phone)) {
    return {
      code: -1,
      message: '只有超级管理员才能删除管理员'
    };
  }

  try {
    // 禁用管理员（软删除）
    await db.collection('admin_users')
      .doc(adminId)
      .update({
        data: {
          status: 0,  // 0禁用
          updateTime: db.serverDate()
        }
      });

    return {
      code: 0,
      message: '删除管理员成功'
    };
  } catch (error) {
    console.error('删除管理员失败:', error);
    return {
      code: -1,
      message: '删除管理员失败',
      error: error.message
    };
  }
}

/**
 * 云函数入口
 */
exports.main = async (event, context) => {
  const { action, data = {} } = event;

  // 获取用户手机号（从参数传入）
  const { phone } = data;

  if (!phone) {
    return {
      code: -1,
      message: '请先登录并授权手机号'
    };
  }

  switch (action) {
    case 'list':
      return await getAdminList(data);

    case 'add':
      return await addAdmin(data, phone);

    case 'delete':
      return await deleteAdmin(data, phone);

    default:
      return {
        code: -1,
        message: '未知操作'
      };
  }
};
