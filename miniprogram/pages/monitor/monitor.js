Page({
  data: {
    devicePosition: "back",
    imgSrc: ""
  },
  takePhoto() {
    const ctx = wx.createCameraContext();
    ctx.takePhoto({
      quality: "high",
      success: res => {
        this.setData({ imgSrc: res.tempImagePath });
      }
    });
  },
  changeCamera() {
    let pos = this.data.devicePosition === "back" ? "front" : "back";
    this.setData({ devicePosition: pos });
  }
});