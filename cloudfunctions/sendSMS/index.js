// 云函数入口文件
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

// 生成6位随机验证码
function generateCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// 云函数入口函数
exports.main = async (event, context) => {
  const { phone } = event;

  // 验证手机号格式
  if (!/^1[3-9]\d{9}$/.test(phone)) {
    return {
      code: -1,
      message: '手机号格式不正确'
    };
  }

  try {
    // 检查是否频繁发送(1分钟内只能发送一次)
    const recentResult = await db.collection('sms_codes')
      .where({
        phone: phone
      })
      .orderBy('createTime', 'desc')
      .limit(1)
      .get();

    if (recentResult.data.length > 0) {
      const lastRecord = recentResult.data[0];
      const timeDiff = Date.now() - lastRecord.createTime;
      if (timeDiff < 60 * 1000) {
        return {
          code: -1,
          message: '发送过于频繁，请稍后再试'
        };
      }
    }

    // 生成验证码
    const code = generateCode();

    // 保存验证码到云数据库
    await db.collection('sms_codes').add({
      data: {
        phone: phone,
        code: code,
        createTime: Date.now(),
        used: false
      }
    });

    console.log(`手机号 ${phone} 的验证码是: ${code}`);

    // TODO: 这里应该调用真实的短信服务API发送验证码
    // 例如: 腾讯云短信、阿里云短信等
    // 目前仅在控制台打印,方便测试

    // 示例: 调用腾讯云短信服务
    // const tencentcloud = require('tencentcloud-sdk-nodejs');
    // const SmsClient = tencentcloud.sms.v20210111.Client;
    // ... 发送短信的代码

    return {
      code: 0,
      message: '验证码已发送',
      // 开发环境下返回验证码,方便测试(生产环境请删除)
      devCode: code
    };
  } catch (error) {
    console.error('发送验证码失败:', error);
    return {
      code: -1,
      message: '发送验证码失败: ' + error.message
    };
  }
};
