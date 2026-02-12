import { config } from '../config/index';

/**
 * 统一HTTP请求封装
 * 支持自动切换Mock和真实API
 */

/**
 * 发起HTTP请求
 * @param {Object} options 请求配置
 * @param {String} options.url 请求路径
 * @param {String} options.method 请求方法 GET/POST/PUT/DELETE
 * @param {Object} options.data 请求数据
 * @param {Object} options.header 请求头
 * @param {Boolean} options.showLoading 是否显示加载提示
 * @param {Boolean} options.showError 是否显示错误提示
 * @returns {Promise}
 */
export function request(options) {
  const {
    url,
    method = 'GET',
    data = {},
    header = {},
    showLoading = false,
    showError = true,
  } = options;

  // 显示加载提示
  if (showLoading) {
    wx.showLoading({
      title: '加载中...',
      mask: true,
    });
  }

  return new Promise((resolve, reject) => {
    wx.request({
      url: `${config.apiBase}${url}`,
      method,
      data,
      header: {
        'Content-Type': 'application/json',
        'Authorization': wx.getStorageSync('token') || '',
        ...header,
      },
      success: (res) => {
        // 隐藏加载提示
        if (showLoading) {
          wx.hideLoading();
        }

        const { code, data, message } = res.data;

        // 请求成功
        if (code === 0) {
          resolve(data);
        } else {
          // 请求失败
          if (showError) {
            wx.showToast({
              title: message || '请求失败',
              icon: 'none',
              duration: 2000,
            });
          }

          // 特殊错误码处理
          handleErrorCode(code);

          reject(res.data);
        }
      },
      fail: (err) => {
        // 隐藏加载提示
        if (showLoading) {
          wx.hideLoading();
        }

        // 网络错误
        if (showError) {
          wx.showToast({
            title: '网络请求失败',
            icon: 'none',
            duration: 2000,
          });
        }

        reject(err);
      },
    });
  });
}

/**
 * 处理特殊错误码
 */
function handleErrorCode(code) {
  switch (code) {
    case 1002: // 未登录
      wx.showToast({
        title: '请先登录',
        icon: 'none',
      });
      setTimeout(() => {
        wx.navigateTo({
          url: '/pages/user/login/index',
        });
      }, 1500);
      break;
    case 1003: // 无权限
      wx.showToast({
        title: '无权限访问',
        icon: 'none',
      });
      break;
    default:
      break;
  }
}

/**
 * GET请求
 */
export function get(url, data = {}, options = {}) {
  return request({
    url,
    method: 'GET',
    data,
    ...options,
  });
}

/**
 * POST请求
 */
export function post(url, data = {}, options = {}) {
  return request({
    url,
    method: 'POST',
    data,
    ...options,
  });
}

/**
 * PUT请求
 */
export function put(url, data = {}, options = {}) {
  return request({
    url,
    method: 'PUT',
    data,
    ...options,
  });
}

/**
 * DELETE请求
 */
export function del(url, data = {}, options = {}) {
  return request({
    url,
    method: 'DELETE',
    data,
    ...options,
  });
}

/**
 * 上传文件
 */
export function uploadFile(filePath, options = {}) {
  const { name = 'file', formData = {}, showLoading = true } = options;

  if (showLoading) {
    wx.showLoading({
      title: '上传中...',
      mask: true,
    });
  }

  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${config.apiBase}/admin/upload/image`,
      filePath,
      name,
      formData,
      header: {
        'Authorization': wx.getStorageSync('token') || '',
      },
      success: (res) => {
        if (showLoading) {
          wx.hideLoading();
        }

        const data = JSON.parse(res.data);
        if (data.code === 0) {
          resolve(data.data);
        } else {
          wx.showToast({
            title: data.message || '上传失败',
            icon: 'none',
          });
          reject(data);
        }
      },
      fail: (err) => {
        if (showLoading) {
          wx.hideLoading();
        }
        wx.showToast({
          title: '上传失败',
          icon: 'none',
        });
        reject(err);
      },
    });
  });
}
