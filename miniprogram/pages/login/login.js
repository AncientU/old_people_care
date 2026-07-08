const app = getApp()
Page({
  data: {
    phone: ""
  },
  // 输入手机号同步
  inputPhone(e) {
    this.setData({
      phone: e.detail.value
    })
  },
  // 登录按钮点击
  doLogin() {
    const phone = this.data.phone.trim()
    // 1.判空
    if (!phone) {
      wx.showToast({ title: "请输入手机号", icon: "none" })
      return
    }
    // 2.手机号正则
    const reg = /^1[3-9]\d{9}$/
    if (!reg.test(phone)) {
      wx.showToast({ title: "手机号格式错误", icon: "none" })
      return
    }
    wx.showLoading({ title: "登录中..." })
    const db = wx.cloud.database()
    // 查询用户
    db.collection("user").where({ phone: phone }).get({
      success: (res) => {
        if (res.data.length > 0) {
          // 已有用户，直接登录
          wx.hideLoading()
          this.loginSuccess(res.data[0])
        } else {
          // 新用户注册
          db.collection("user").add({
            data: {
              phone: phone,
              createTime: new Date()
            }
          }).then(addRes => {
            // 查询刚创建的用户
            db.collection("user").doc(addRes._id).get().then(info => {
              wx.hideLoading()
              this.loginSuccess(info.data)
            }).catch(err => {
              wx.hideLoading()
              wx.showModal({ title: "查询新用户失败", content: err.errMsg })
            })
          }).catch(err => {
            wx.hideLoading()
            wx.showModal({ title: "注册失败", content: err.errMsg })
          })
        }
      },
      fail: (err) => {
        wx.hideLoading()
        wx.showModal({ title: "查询用户失败", content: err.errMsg })
      }
    })
  },
  // 登录成功统一处理
  loginSuccess(user) {
    // 存入全局 + 本地缓存
    app.globalData.user = user
    wx.setStorageSync("loginUser", user)
    wx.showToast({ title: "登录成功" })
    // 跳tab首页，必须switchTab
    wx.switchTab({
      url: "/pages/overview/overview"
    })
  }
})