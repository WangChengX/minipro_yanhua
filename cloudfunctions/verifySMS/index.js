// 云函数入口文件
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

// 用于存储验证码的临时对象(需要与sendSMS共享,生产环境建议使用云数据库或Redis)
// 注意: 云函数之间无法直接共享内存变量,这里需要使用云数据库
const db = cloud.database();

// 云函数入口函数
exports.main = async (event, context) => {
  const { phone, code } = event;

  // 验证手机号格式
  if (!/^1[3-9]\d{9}$/.test(phone)) {
    return {
      code: -1,
      message: '手机号格式不正确'
    };
  }

  // 验证验证码格式
  if (!code || code.length !== 6) {
    return {
      code: -1,
      message: '验证码格式不正确'
    };
  }

  try {
    // 从云数据库查询验证码
    const result = await db.collection('sms_codes')
      .where({
        phone: phone,
        code: code
      })
      .orderBy('createTime', 'desc')
      .limit(1)
      .get();

    if (result.data.length === 0) {
      return {
        code: -1,
        message: '验证码错误或已过期'
      };
    }

    const record = result.data[0];
    const now = Date.now();

    // 检查验证码是否过期(5分钟)
    if (now - record.createTime > 5 * 60 * 1000) {
      return {
        code: -1,
        message: '验证码已过期'
      };
    }

    // 检查验证码是否已使用
    if (record.used) {
      return {
        code: -1,
        message: '验证码已使用'
      };
    }

    // 标记验证码为已使用
    await db.collection('sms_codes').doc(record._id).update({
      data: {
        used: true,
        useTime: now
      }
    });

    return {
      code: 0,
      message: '验证成功',
      phone: phone
    };
  } catch (error) {
    console.error('验证失败:', error);
    return {
      code: -1,
      message: '验证失败: ' + error.message
    };
  }
};
