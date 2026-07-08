Page({
  data: {
    healthList: [],
    drugList: [],
    alarmList: [],
    bleStatus: "close",
    currentHeartRate: 0
  },

  onUnload() {
    this.stopBluetooth();
  },
  onLoad() {
    const app = getApp()
    if (!app.globalData.user) {
      wx.redirectTo({ url: "/pages/login/login" })
      return
    }
    this.loadAllData();
  },
  // 格式化时间函数，放在Page内最顶部
  formatTime(date) {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const h = date.getHours().toString().padStart(2, '0');
    const m = date.getMinutes().toString().padStart(2, '0');
    const s = date.getSeconds().toString().padStart(2, '0');
    return `${year}-${month}-${day} ${h}:${m}:${s}`;
  },
  loadAllData() {
    const db = wx.cloud.database();
    db.collection("health").orderBy("createTime", "desc").get()
    .then(res => this.setData({ healthList: res.data }));
    db.collection("drug").get()
    .then(res => this.setData({ drugList: res.data }));
    db.collection("alarm").orderBy("time", "desc").get()
    .then(res => this.setData({ alarmList: res.data }));
  },
  addHealth() {
    wx.showModal({
      title: "录入健康数据",
      content: "模拟心率75，血氧98",
      success: res => {
        if (res.confirm) {
          const db = wx.cloud.database();
          // 调用格式化
          const now = this.formatTime(new Date());
          db.collection("health").add({
            data: {
              heartRate: 75,
              oxygen: 98,
              createTime: now
            }
          }).then(() => {
            wx.showToast({ title: "保存成功" });
            this.loadAllData();
          }).catch(err => {
            wx.showModal({ title: "保存失败", content: err.errMsg });
          });
        }
      }
    });
  },
  openBluetooth() {
    const that = this;
    wx.openBluetoothAdapter({
      success: () => {
        that.setData({ bleStatus: "scanning" });
        wx.startBluetoothDevicesDiscovery({
          allowDuplicatesKey: true,
          success: () => {
            wx.onBluetoothDeviceFound(res => {
              const device = res.devices[0];
              const name = device.name || device.localName;
              if (name.includes("HUAWEI Band") || name.includes("华为手环")) {
                const buffer = device.advertisData;
                const dataArr = new Uint8Array(buffer);
                const heartRate = dataArr[7];
                if (heartRate > 30 && heartRate < 220) {
                  that.setData({
                    bleStatus: "connected",
                    currentHeartRate: heartRate
                  });
                  that.saveHeart(heartRate);
                  if (heartRate > 120 || heartRate < 50) {
                    that.saveAlarm(heartRate);
                  }
                }
              }
            });
          }
        });
      },
      fail: () => wx.showModal({ title: "蓝牙失败", content: "请开启手机蓝牙" })
    });
  },
  stopBluetooth() {
    wx.stopBluetoothDevicesDiscovery();
    wx.closeBluetoothAdapter();
    this.setData({ bleStatus: "close", currentHeartRate: 0 });
  },
  saveHeart(heart) {
    const db = wx.cloud.database();
    // 格式化时间
    const now = this.formatTime(new Date());
    db.collection("health").add({
      data: {
        heartRate: heart,
        oxygen: "--",
        createTime: now
      }
    }).then(() => this.loadAllData())
    .catch(err => wx.showModal({ title: "心率存储失败", content: err.errMsg }));
  },
  saveAlarm(heart) {
    const db = wx.cloud.database();
    let text = heart > 120 ? `心率过高：${heart}` : `心率过低：${heart}`;
    const now = this.formatTime(new Date());
    db.collection("alarm").add({
      data: {
        content: text,
        time: now,
        type: "心率异常"
      }
    })
  }
})