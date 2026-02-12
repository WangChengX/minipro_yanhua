import Toast from 'tdesign-miniprogram/toast/index';
import Dialog from 'tdesign-miniprogram/dialog/index';
import { ADMIN_ROLES, isSuperAdmin, getUserPhone } from '../../utils/adminAuth';

Page({
  data: {
    adminList: [],
    loading: false,
    page: 1,
    pageSize: 20,
    total: 0,
    hasMore: true,
    userPhone: '',
    isSuperAdmin: false,
    showAddDialog: false,
    newAdminPhone: '',
    newAdminName: ''
  },

  onLoad() {
    this.init();
  },

  async init() {
    // 获取当前用户手机号
    const phone = await getUserPhone();

    if (!phone) {
      Toast({
        context: this,
        selector: '#t-toast',
        message: '请先授权手机号',
        icon: 'error-circle',
        duration: 2000
      });

      // 延迟返回上一页
      setTimeout(() => {
        wx.navigateBack();
      }, 2000);
      return;
    }

    this.setData({
      userPhone: phone,
      isSuperAdmin: isSuperAdmin(phone)
    });

    // 加载管理员列表
    this.loadAdminList();
  },

  // 加载管理员列表
  async loadAdminList(isRefresh = false) {
    if (this.data.loading) return;

    this.setData({ loading: true });

    try {
      const res = await wx.cloud.callFunction({
        name: 'adminManage',
        data: {
          action: 'list',
          data: {
            phone: this.data.userPhone,
            page: isRefresh ? 1 : this.data.page,
            pageSize: this.data.pageSize
          }
        }
      });

      if (res.result.code === 0) {
        const { list, total } = res.result.data;

        this.setData({
          adminList: isRefresh ? list : [...this.data.adminList, ...list],
          total,
          page: isRefresh ? 1 : this.data.page,
          hasMore: (isRefresh ? 1 : this.data.page) * this.data.pageSize < total
        });
      } else {
        Toast({
          context: this,
          selector: '#t-toast',
          message: res.result.message || '加载失败',
          icon: 'error-circle'
        });
      }
    } catch (error) {
      console.error('加载管理员列表失败:', error);
      Toast({
        context: this,
        selector: '#t-toast',
        message: '加载失败',
        icon: 'error-circle'
      });
    } finally {
      this.setData({ loading: false });
      wx.stopPullDownRefresh();
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadAdminList(true);
  },

  // 上拉加载更多
  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.setData({
        page: this.data.page + 1
      });
      this.loadAdminList();
    }
  },

  // 显示添加管理员对话框
  showAddAdminDialog() {
    if (!this.data.isSuperAdmin) {
      Toast({
        context: this,
        selector: '#t-toast',
        message: '只有超级管理员才能添加管理员',
        icon: 'error-circle'
      });
      return;
    }

    this.setData({
      showAddDialog: true,
      newAdminPhone: '',
      newAdminName: ''
    });
  },

  // 关闭添加对话框
  closeAddDialog() {
    this.setData({
      showAddDialog: false
    });
  },

  // 输入手机号
  onPhoneInput(e) {
    this.setData({
      newAdminPhone: e.detail.value
    });
  },

  // 输入姓名
  onNameInput(e) {
    this.setData({
      newAdminName: e.detail.value
    });
  },

  // 添加管理员
  async addAdmin() {
    const { newAdminPhone, newAdminName, userPhone } = this.data;

    // 验证手机号
    if (!/^1[3-9]\d{9}$/.test(newAdminPhone)) {
      Toast({
        context: this,
        selector: '#t-toast',
        message: '请输入正确的手机号',
        icon: 'error-circle'
      });
      return;
    }

    this.setData({ loading: true });

    try {
      const res = await wx.cloud.callFunction({
        name: 'adminManage',
        data: {
          action: 'add',
          data: {
            phone: userPhone,
            adminPhone: newAdminPhone,
            adminName: newAdminName
          }
        }
      });

      if (res.result.code === 0) {
        Toast({
          context: this,
          selector: '#t-toast',
          message: res.result.message || '添加成功',
          icon: 'check-circle'
        });

        // 关闭对话框
        this.closeAddDialog();

        // 刷新列表
        this.loadAdminList(true);
      } else {
        Toast({
          context: this,
          selector: '#t-toast',
          message: res.result.message || '添加失败',
          icon: 'error-circle'
        });
      }
    } catch (error) {
      console.error('添加管理员失败:', error);
      Toast({
        context: this,
        selector: '#t-toast',
        message: '添加失败',
        icon: 'error-circle'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  // 删除管理员
  deleteAdmin(e) {
    const { id, phone } = e.currentTarget.dataset;

    if (!this.data.isSuperAdmin) {
      Toast({
        context: this,
        selector: '#t-toast',
        message: '只有超级管理员才能删除管理员',
        icon: 'error-circle'
      });
      return;
    }

    Dialog.confirm({
      title: '确认删除',
      content: `确定要删除管理员 ${phone} 吗？`,
      confirmBtn: '删除',
      cancelBtn: '取消'
    }).then(async () => {
      this.setData({ loading: true });

      try {
        const res = await wx.cloud.callFunction({
          name: 'adminManage',
          data: {
            action: 'delete',
            data: {
              phone: this.data.userPhone,
              adminId: id
            }
          }
        });

        if (res.result.code === 0) {
          Toast({
            context: this,
            selector: '#t-toast',
            message: '删除成功',
            icon: 'check-circle'
          });

          // 刷新列表
          this.loadAdminList(true);
        } else {
          Toast({
            context: this,
            selector: '#t-toast',
            message: res.result.message || '删除失败',
            icon: 'error-circle'
          });
        }
      } catch (error) {
        console.error('删除管理员失败:', error);
        Toast({
          context: this,
          selector: '#t-toast',
          message: '删除失败',
          icon: 'error-circle'
        });
      } finally {
        this.setData({ loading: false });
      }
    }).catch(() => {
      // 用户取消
    });
  }
});

