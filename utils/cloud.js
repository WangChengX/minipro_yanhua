/**
 * 云开发工具类
 * 封装云函数调用
 */

// 初始化云开发
if (typeof wx !== 'undefined' && wx.cloud) {
  wx.cloud.init({
    // 此处请填写环境 ID, 环境 ID 可打开云控制台查看
    // 如不填则使用默认环境（第一个创建的环境）
    // env: 'your-env-id',
    traceUser: true,
  });
}

/**
 * 调用云函数
 * @param {String} name 云函数名称
 * @param {Object} data 传递的数据
 * @returns {Promise}
 */
export function callCloudFunction(name, data = {}) {
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name,
      data,
      success: (res) => {
        const { code, message, data: resData, error } = res.result;

        if (code === 0) {
          resolve(resData);
        } else {
          // 显示错误提示
          wx.showToast({
            title: message || '操作失败',
            icon: 'none',
            duration: 2000
          });
          reject({ code, message, error });
        }
      },
      fail: (err) => {
        console.error('云函数调用失败:', err);
        wx.showToast({
          title: '网络请求失败',
          icon: 'none',
          duration: 2000
        });
        reject(err);
      }
    });
  });
}

/**
 * 上传文件到云存储
 * @param {String} filePath 本地文件路径
 * @param {String} cloudPath 云存储路径
 * @returns {Promise}
 */
export function uploadToCloud(filePath, cloudPath) {
  return new Promise((resolve, reject) => {
    wx.cloud.uploadFile({
      cloudPath,
      filePath,
      success: (res) => {
        resolve(res.fileID);
      },
      fail: (err) => {
        console.error('上传文件失败:', err);
        wx.showToast({
          title: '上传失败',
          icon: 'none'
        });
        reject(err);
      }
    });
  });
}

/**
 * 从云存储删除文件
 * @param {Array} fileList 文件ID列表
 * @returns {Promise}
 */
export function deleteFromCloud(fileList) {
  return new Promise((resolve, reject) => {
    wx.cloud.deleteFile({
      fileList,
      success: (res) => {
        resolve(res.fileList);
      },
      fail: (err) => {
        console.error('删除文件失败:', err);
        reject(err);
      }
    });
  });
}

/**
 * 获取云存储文件临时链接
 * @param {Array} fileList 文件ID列表
 * @returns {Promise}
 */
export function getTempFileURL(fileList) {
  return new Promise((resolve, reject) => {
    wx.cloud.getTempFileURL({
      fileList,
      success: (res) => {
        resolve(res.fileList);
      },
      fail: (err) => {
        console.error('获取临时链接失败:', err);
        reject(err);
      }
    });
  });
}
