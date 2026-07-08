App({
  globalData: {
    userInfo: null
  },
  onLaunch() {
    // 只初始化云环境，不依赖任何云函数
    wx.cloud.init({
      env: "cloud1-d0gl8x9pg72c84444",
      traceUser: true
    })
    // 本地缓存自动登录
    const cache = wx.getStorageSync("user");
    if(cache){
      this.globalData.userInfo = cache;
    }
  }
})