import { fetchPerson } from '../../../services/usercenter/fetchPerson';
import { phoneEncryption } from '../../../utils/util';
import { saveUserPhone, clearAdminCache } from '../../../utils/adminAuth';
import Toast from 'tdesign-miniprogram/toast/index';

Page({
  data: {
    personInfo: {
      avatarUrl: '',
      nickName: '',
      gender: 0,
      phoneNumber: '',
      openid: '',
    },
    showUnbindConfirm: false,
    pickerOptions: [
      {
        name: '男',
        code: '1',
      },
      {
        name: '女',
        code: '2',
      },
    ],
    typeVisible: false,
    genderMap: ['', '男', '女'],
    // 管理员登录相关
    showAdminLogin: false,
    adminAccount: '',
    adminPassword: '',
  },
  onLoad() {
    this.init();
  },
  init() {
    this.fetchData();
  },
  fetchData() {
    // 检查是否已登录（检查 openid 或 userPhone）
    const userOpenid = wx.getStorageSync('userOpenid');
    const userPhone = wx.getStorageSync('userPhone');

    if (!userOpenid && !userPhone) {
      // 未登录，显示默认信息
      this.setData({
        personInfo: {
          avatarUrl: '',
          nickName: '未登录',
          gender: 0,
          phoneNumber: '',
          openid: '',
        }
      });
      return;
    }

    // 已登录，获取用户信息
    fetchPerson().then((personInfo) => {
      this.setData({
        personInfo: {
          ...personInfo,
          openid: userOpenid,
          phoneNumber: userOpenid ? '已登录' : phoneEncryption(personInfo.phoneNumber),
        },
      });
    });
  },
  onClickCell({ currentTarget }) {
    const { dataset } = currentTarget;
    const { nickName } = this.data.personInfo;

    switch (dataset.type) {
      case 'gender':
        this.setData({
          typeVisible: true,
        });
        break;
      case 'name':
        wx.navigateTo({
          url: `/pages/user/name-edit/index?name=${nickName}`,
        });
        break;
      case 'avatarUrl':
        this.toModifyAvatar();
        break;
      case 'phoneNumber':
        // 手机号授权 - 显示提示
        const userPhone = wx.getStorageSync('userPhone');
        if (!userPhone) {
          Toast({
            context: this,
            selector: '#t-toast',
            message: '请点击手机号右侧的按钮进行授权',
            theme: 'warning',
            duration: 2000,
          });
        }
        break;
      default: {
        break;
      }
    }
  },
  onClose() {
    this.setData({
      typeVisible: false,
    });
  },
  onConfirm(e) {
    const { value } = e.detail;
    this.setData(
      {
        typeVisible: false,
        'personInfo.gender': value,
      },
      () => {
        Toast({
          context: this,
          selector: '#t-toast',
          message: '设置成功',
          theme: 'success',
        });
      },
    );
  },
  async toModifyAvatar() {
    try {
      const tempFilePath = await new Promise((resolve, reject) => {
        wx.chooseImage({
          count: 1,
          sizeType: ['compressed'],
          sourceType: ['album', 'camera'],
          success: (res) => {
            const { path, size } = res.tempFiles[0];
            if (size <= 10485760) {
              resolve(path);
            } else {
              reject({ errMsg: '图片大小超出限制，请重新上传' });
            }
          },
          fail: (err) => reject(err),
        });
      });
      const tempUrlArr = tempFilePath.split('/');
      const tempFileName = tempUrlArr[tempUrlArr.length - 1];
      Toast({
        context: this,
        selector: '#t-toast',
        message: `已选择图片-${tempFileName}`,
        theme: 'success',
      });
    } catch (error) {
      if (error.errMsg === 'chooseImage:fail cancel') return;
      Toast({
        context: this,
        selector: '#t-toast',
        message: error.errMsg || error.msg || '修改头像出错了',
        theme: 'error',
      });
    }
  },

  // 打开管理员登录弹窗
  openAdminLogin() {
    this.setData({
      showAdminLogin: true,
      adminAccount: '',
      adminPassword: '',
    });
  },

  // 关闭管理员登录弹窗
  closeAdminLogin() {
    this.setData({
      showAdminLogin: false
    });
  },

  // 账号输入
  onAccountInput(e) {
    this.setData({
      adminAccount: e.detail.value
    });
  },

  // 密码输入
  onPasswordInput(e) {
    this.setData({
      adminPassword: e.detail.value
    });
  },

  // 管理员登录
  async adminLogin() {
    const { adminAccount, adminPassword } = this.data;

    // 硬编码的管理员账号密码
    const ADMIN_ACCOUNT = 'admin';
    const ADMIN_PASSWORD = '123456';

    // 验证账号
    if (!adminAccount) {
      Toast({
        context: this,
        selector: '#t-toast',
        message: '请输入管理员账号',
        theme: 'warning',
      });
      return;
    }

    // 验证密码
    if (!adminPassword) {
      Toast({
        context: this,
        selector: '#t-toast',
        message: '请输入密码',
        theme: 'warning',
      });
      return;
    }

    // 验证账号密码
    if (adminAccount !== ADMIN_ACCOUNT || adminPassword !== ADMIN_PASSWORD) {
      Toast({
        context: this,
        selector: '#t-toast',
        message: '账号或密码错误',
        theme: 'error',
      });
      return;
    }

    // 登录成功
    // 保存管理员标识到缓存
    wx.setStorageSync('userPhone', adminAccount);

    // 清除旧的管理员权限缓存
    clearAdminCache();

    // 关闭弹窗
    this.setData({
      showAdminLogin: false
    });

    // 更新页面显示
    this.setData({
      'personInfo.phoneNumber': '管理员已登录'
    });

    Toast({
      context: this,
      selector: '#t-toast',
      message: '登录成功',
      theme: 'success',
    });

    // 延迟返回
    setTimeout(() => {
      wx.navigateBack();
    }, 1500);
  },

  // 微信授权登录(保留,备用)
  async wxLogin() {
    try {
      // 1. 调用 wx.login 获取 code
      const loginRes = await wx.login();

      if (!loginRes.code) {
        throw new Error('获取登录凭证失败');
      }

      console.log('登录凭证 code:', loginRes.code);

      // 2. 调用云函数，用 code 换取 openid
      const res = await wx.cloud.callFunction({
        name: 'login',
        data: {
          type: 'wechat',
          code: loginRes.code
        }
      });

      console.log('云函数返回:', res);

      if (res.result && res.result.openid) {
        const openid = res.result.openid;

        // 3. 保存 openid 到缓存（作为用户标识）
        wx.setStorageSync('userOpenid', openid);
        wx.setStorageSync('userPhone', openid); // 兼容原有逻辑

        // 4. 清除旧的管理员权限缓存
        clearAdminCache();

        // 5. 更新页面显示
        this.setData({
          'personInfo.openid': openid,
          'personInfo.phoneNumber': '已登录'
        });

        Toast({
          context: this,
          selector: '#t-toast',
          message: '登录成功',
          theme: 'success',
        });

        // 6. 延迟返回
        setTimeout(() => {
          wx.navigateBack();
        }, 1500);
      } else {
        throw new Error('获取用户信息失败');
      }
    } catch (error) {
      console.error('微信登录失败:', error);
      Toast({
        context: this,
        selector: '#t-toast',
        message: error.message || '登录失败，请重试',
        theme: 'error',
      });
    }
  },

  // 获取手机号（保留原方法，以备后用）
  async getPhoneNumber(e) {
    console.log('getPhoneNumber event:', e);

    if (e.detail.errMsg === 'getPhoneNumber:ok') {
      try {
        // 调用云函数获取手机号
        const res = await wx.cloud.callFunction({
          name: 'login',
          data: {
            code: e.detail.code
          }
        });

        console.log('云函数返回:', res);

        if (res.result && res.result.data && res.result.data.phoneNumber) {
          const phoneNumber = res.result.data.phoneNumber;

          // 保存手机号到缓存
          saveUserPhone(phoneNumber);

          // 清除旧的管理员权限缓存
          clearAdminCache();

          // 更新页面显示
          this.setData({
            'personInfo.phoneNumber': phoneEncryption(phoneNumber)
          });

          Toast({
            context: this,
            selector: '#t-toast',
            message: '手机号授权成功',
            theme: 'success',
          });

          // 延迟返回，让用户看到成功提示
          setTimeout(() => {
            wx.navigateBack();
          }, 1500);
        } else {
          throw new Error('获取手机号失败');
        }
      } catch (error) {
        console.error('获取手机号失败:', error);
        Toast({
          context: this,
          selector: '#t-toast',
          message: '获取手机号失败，请重试',
          theme: 'error',
        });
      }
    } else if (e.detail.errMsg === 'getPhoneNumber:fail user deny') {
      Toast({
        context: this,
        selector: '#t-toast',
        message: '您拒绝了手机号授权',
        theme: 'warning',
      });
    }
  },

  // 打开切换账号确认对话框
  openUnbindConfirm() {
    this.setData({
      showUnbindConfirm: true
    });
  },

  // 确认切换账号
  confirmUnbind() {
    try {
      // 1. 清除用户相关的缓存
      wx.removeStorageSync('userPhone');
      wx.removeStorageSync('userInfo');
      wx.removeStorageSync('userOpenid');

      // 2. 清除管理员权限缓存
      clearAdminCache();

      // 3. 设置退出登录标记
      wx.setStorageSync('hasLoggedOut', true);

      // 4. 关闭对话框
      this.setData({
        showUnbindConfirm: false
      });

      // 5. 提示用户
      Toast({
        context: this,
        selector: '#t-toast',
        message: '已退出登录',
        theme: 'success',
      });

      // 6. 延迟后重新启动小程序到首页
      setTimeout(() => {
        wx.reLaunch({
          url: '/pages/home/home'
        });
      }, 1500);
    } catch (error) {
      console.error('切换账号失败:', error);
      Toast({
        context: this,
        selector: '#t-toast',
        message: '切换账号失败，请重试',
        theme: 'error',
      });
    }
  },

  // 取消切换账号
  cancelUnbind() {
    this.setData({
      showUnbindConfirm: false
    });
  }
});
