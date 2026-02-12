import { fetchUserCenter } from '../../services/usercenter/fetchUsercenter';
import Toast from 'tdesign-miniprogram/toast/index';
import { checkCurrentUserIsAdmin, getAdminStatusFromCache } from '../../utils/adminAuth';

const menuData = [
  [
    {
      title: '烟花实际效果热线',
      tit: '',
      url: '',
      type: 'service',
      icon: 'service',
    },
  ],
];

// 管理员菜单（所有管理员都有相同权限）
const adminMenuData = [
  {
    title: '烟花管理',
    tit: '',
    url: '/pages/admin/goods-manage',
    type: 'admin',
    icon: 'shop',
  },
];

const orderTagInfos = [];

const getDefaultData = () => ({
  showMakePhone: false,
  userInfo: {
    avatarUrl: '',
    nickName: '正在登录...',
    phoneNumber: '',
  },
  menuData,
  orderTagInfos,
  customerServiceInfo: {},
  currAuthStep: 1,
  showKefu: true,
  versionNo: '', // 不显示版本号
  isAdmin: false, // 是否是管理员
  adminMenuData: [], // 管理员菜单
});

Page({
  data: getDefaultData(),

  onLoad() {
    this.getVersionInfo();
  },

  onShow() {
    this.getTabBar().init();
    this.init();
  },
  onPullDownRefresh() {
    this.init();
  },

  init() {
    this.fetUseriInfoHandle();
    this.checkAdminStatus(); // 检查管理员权限
  },

  // 检查管理员权限
  checkAdminStatus() {
    try {
      // 检查是否刚退出登录
      const hasLoggedOut = wx.getStorageSync('hasLoggedOut');
      if (hasLoggedOut) {
        // 清除退出标记
        wx.removeStorageSync('hasLoggedOut');
        // 不显示管理员菜单
        this.setData({
          isAdmin: false,
          adminMenuData: []
        });
        return;
      }

      // 先从缓存获取
      let cachedStatus = getAdminStatusFromCache();
      console.log('缓存的管理员状态:', cachedStatus);

      // 如果缓存中没有，则重新验证
      if (!cachedStatus.isAdmin) {
        cachedStatus = checkCurrentUserIsAdmin();
        console.log('重新验证后的管理员状态:', cachedStatus);
      }

      const { isAdmin } = cachedStatus;
      console.log('最终 isAdmin:', isAdmin);

      // 如果是管理员，显示管理员菜单
      const menus = isAdmin ? [...adminMenuData] : [];
      console.log('管理员菜单:', menus);

      // 更新管理员状态
      this.setData({
        isAdmin,
        adminMenuData: menus
      });
    } catch (error) {
      console.error('检查管理员权限失败:', error);
      this.setData({
        isAdmin: false,
        adminMenuData: []
      });
    }
  },

  fetUseriInfoHandle() {
    // 检查是否已退出登录
    const hasLoggedOut = wx.getStorageSync('hasLoggedOut');
    const userPhone = wx.getStorageSync('userPhone');

    if (hasLoggedOut || !userPhone) {
      // 显示未登录状态
      this.setData({
        userInfo: {
          avatarUrl: '',
          nickName: '点击登录',
          phoneNumber: '',
        },
        menuData,
        orderTagInfos: [],
        customerServiceInfo: {},
        currAuthStep: 1,
      });
      wx.stopPullDownRefresh();
      return;
    }

    fetchUserCenter().then(({ userInfo, countsData, orderTagInfos: orderInfo, customerServiceInfo }) => {
      // eslint-disable-next-line no-unused-expressions
      menuData?.[0].forEach((v) => {
        countsData.forEach((counts) => {
          if (counts.type === v.type) {
            // eslint-disable-next-line no-param-reassign
            v.tit = counts.num;
          }
        });
      });
      // 订单信息始终为空，不显示订单模块
      this.setData({
        userInfo,
        menuData,
        orderTagInfos: [], // 强制设置为空数组
        customerServiceInfo,
        currAuthStep: 2,
      });
      wx.stopPullDownRefresh();
    });
  },

  onClickCell({ currentTarget }) {
    const { type, url } = currentTarget.dataset;

    switch (type) {
      case 'service': {
        // 直接拨打电话
        this.call();
        break;
      }
      case 'admin': {
        // 跳转到管理页面
        if (url) {
          wx.navigateTo({ url });
        }
        break;
      }
      default: {
        Toast({
          context: this,
          selector: '#t-toast',
          message: '功能暂未开放',
          icon: '',
          duration: 1000,
        });
        break;
      }
    }
  },

  jumpNav(e) {
    // 订单功能已移除
    Toast({
      context: this,
      selector: '#t-toast',
      message: '订单功能已移除',
      icon: '',
      duration: 1000,
    });
  },

  jumpAllOrder() {
    // 订单功能已移除
    Toast({
      context: this,
      selector: '#t-toast',
      message: '订单功能已移除',
      icon: '',
      duration: 1000,
    });
  },

  openMakePhone() {
    this.setData({ showMakePhone: true });
  },

  closeMakePhone() {
    this.setData({ showMakePhone: false });
  },

  call() {
    const phoneNumber = this.data.customerServiceInfo.servicePhone || '13436281572';
    wx.showModal({
      title: '电话热线',
      content: `拨打 ${phoneNumber}`,
      confirmText: '拨打',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          wx.makePhoneCall({
            phoneNumber: phoneNumber,
          });
        }
      },
    });
  },

  gotoUserEditPage() {
    const { currAuthStep } = this.data;
    const userPhone = wx.getStorageSync('userPhone');

    // 如果未登录（没有手机号），跳转到个人资料页面进行授权
    if (!userPhone || currAuthStep === 1) {
      wx.navigateTo({ url: '/pages/user/person-info/index' });
    } else if (currAuthStep === 2) {
      // 已登录，跳转到个人资料页面
      wx.navigateTo({ url: '/pages/user/person-info/index' });
    } else {
      this.fetUseriInfoHandle();
    }
  },

  getVersionInfo() {
    // 不显示版本号
    this.setData({
      versionNo: '',
    });
  },
});
