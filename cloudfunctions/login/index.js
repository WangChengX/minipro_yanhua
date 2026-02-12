// 云函数入口文件
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const { type, code } = event;

  // 微信登录 - 直接返回 openid
  if (type === 'wechat') {
    return {
      code: 0,
      message: 'success',
      openid: wxContext.OPENID,
      appid: wxContext.APPID,
      unionid: wxContext.UNIONID,
    };
  }

  // 如果传入了 code，说明是获取手机号
  if (code) {
    try {
      // 获取手机号
      const result = await cloud.openapi.phonenumber.getPhoneNumber({
        code: code
      });

      console.log('获取手机号结果:', result);

      if (result.phoneNumber) {
        return {
          code: 0,
          message: 'success',
          data: {
            phoneNumber: result.phoneNumber,
            openid: wxContext.OPENID,
            appid: wxContext.APPID,
            unionid: wxContext.UNIONID,
          }
        };
      } else {
        return {
          code: -1,
          message: '获取手机号失败',
          data: null
        };
      }
    } catch (error) {
      console.error('获取手机号失败:', error);
      return {
        code: -1,
        message: error.message || '获取手机号失败',
        data: null
      };
    }
  }

  // 没有 code，只返回 openid
  return {
    code: 0,
    message: 'success',
    data: {
      openid: wxContext.OPENID,
      appid: wxContext.APPID,
      unionid: wxContext.UNIONID,
    }
  };
};
