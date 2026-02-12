/**
 * 管理员配置
 *
 * 简化权限系统：
 * 1. 管理员（ADMIN）：通过账号密码登录，拥有所有管理权限
 * 2. 普通用户（USER）：无管理权限
 */

// 管理员角色
export const ADMIN_ROLES = {
  ADMIN: 'admin',               // 管理员
  USER: 'user'                  // 普通用户
};

/**
 * 检查是否是管理员（通过账号密码登录的标识）
 * @param {String} identifier 用户标识（登录后保存的标识）
 * @returns {Boolean}
 */
export function isAdmin(identifier) {
  // 如果标识是 'admin'，说明是通过账号密码登录的管理员
  return identifier === 'admin';
}

/**
 * 获取用户的管理员角色
 * @param {String} identifier 用户标识
 * @returns {String} 返回角色：admin, user
 */
export function getUserRole(identifier) {
  return isAdmin(identifier) ? ADMIN_ROLES.ADMIN : ADMIN_ROLES.USER;
}

/**
 * 获取当前用户标识
 * @returns {String}
 */
export function getUserIdentifier() {
  try {
    // 从缓存获取用户标识（可能是手机号或者'admin'）
    const identifier = wx.getStorageSync('userPhone');
    return identifier || '';
  } catch (error) {
    console.error('获取用户标识失败:', error);
    return '';
  }
}

/**
 * 保存用户标识到缓存
 * @param {String} identifier 用户标识
 */
export function saveUserIdentifier(identifier) {
  try {
    wx.setStorageSync('userPhone', identifier);
  } catch (error) {
    console.error('保存用户标识失败:', error);
  }
}

/**
 * 检查当前用户是否是管理员
 * @returns {Object} 返回 { isAdmin: Boolean, role: String, identifier: String }
 */
export function checkCurrentUserIsAdmin() {
  try {
    // 获取用户标识
    const identifier = getUserIdentifier();

    if (!identifier) {
      return {
        isAdmin: false,
        role: ADMIN_ROLES.USER,
        identifier: ''
      };
    }

    // 检查是否是管理员
    const isAdminUser = isAdmin(identifier);
    const role = getUserRole(identifier);

    // 缓存管理员状态（5分钟）
    if (isAdminUser) {
      wx.setStorageSync('isAdmin', true);
      wx.setStorageSync('adminRole', role);
      wx.setStorageSync('adminIdentifier', identifier);
      wx.setStorageSync('adminCheckTime', Date.now());
    }

    return {
      isAdmin: isAdminUser,
      role: role,
      identifier: identifier
    };
  } catch (error) {
    console.error('检查管理员权限失败:', error);
    return {
      isAdmin: false,
      role: ADMIN_ROLES.USER,
      identifier: ''
    };
  }
}

/**
 * 从缓存获取管理员状态
 * @returns {Object} { isAdmin: Boolean, role: String }
 */
export function getAdminStatusFromCache() {
  const isAdmin = wx.getStorageSync('isAdmin');
  const role = wx.getStorageSync('adminRole');
  const checkTime = wx.getStorageSync('adminCheckTime');
  const cachedIdentifier = wx.getStorageSync('adminIdentifier'); // 缓存的标识
  const currentIdentifier = wx.getStorageSync('userPhone'); // 当前标识

  // 如果标识变了，清除缓存
  if (cachedIdentifier && currentIdentifier && cachedIdentifier !== currentIdentifier) {
    clearAdminCache();
    return {
      isAdmin: false,
      role: ADMIN_ROLES.USER
    };
  }

  // 缓存5分钟有效
  if (isAdmin && checkTime && (Date.now() - checkTime < 5 * 60 * 1000)) {
    return {
      isAdmin: true,
      role: role || ADMIN_ROLES.ADMIN
    };
  }

  return {
    isAdmin: false,
    role: ADMIN_ROLES.USER
  };
}

/**
 * 清除管理员状态缓存
 */
export function clearAdminCache() {
  wx.removeStorageSync('isAdmin');
  wx.removeStorageSync('adminRole');
  wx.removeStorageSync('adminIdentifier');
  wx.removeStorageSync('adminCheckTime');
}
