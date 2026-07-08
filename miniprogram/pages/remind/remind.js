Page({
  data: {
    drugName: "",
    remindTime: "",
    drugList: [],
    audioCtx: null,
    isAlerting: false
  },
  onLoad() {
    wx.setInnerAudioOption({
      obeyMuteSwitch: false
    });
    const audio = wx.createInnerAudioContext();
    audio.src = "/audio/alert.mp3";
    audio.volume = 1;
    audio.loop = false;
    audio.onError((e) => {
      console.log("音频异常", e);
      wx.showToast({ title: "铃声文件错误", icon: "none" });
    });
    this.setData({ audioCtx: audio });

    this.getDrug();
    this.timer = setInterval(() => this.checkTime(), 1000);
  },

  inputDrug(e) {
    this.setData({ drugName: e.detail.value });
  },
  inputTime(e) {
    this.setData({ remindTime: e.detail.value });
  },

  // 保存用药计划
  savePlan() {
    const app = getApp()
    const phone = app.globalData.user.phone
    const { drugName, remindTime } = this.data;
    if (!drugName || !remindTime) {
      wx.showToast({ title: "请填写完整", icon: "none" });
      return;
    }
    const db = wx.cloud.database();
    db.collection("drug").add({
      data: {
        phone: phone,
        drugName,
        remindTime,
        createTime: new Date(),
        alerted: false
      }
    }).then(() => {
      wx.showToast({ title: "保存成功" });
      this.setData({ drugName: "", remindTime: "" });
      this.getDrug();
    }).catch(err => {
      wx.showModal({ title: "保存失败", content: err.errMsg });
    });
  },

  // 获取全部用药计划
  getDrug() {
    const app = getApp()
    const phone = app.globalData.user.phone
    const db = wx.cloud.database();
    db.collection("drug")
      .where({ phone: phone })
      .get()
      .then(res => {
        this.setData({ drugList: res.data });
      });
  },

  // 删除用药计划
  delPlan(e) {
    const _id = e.currentTarget.dataset.id;
    wx.showModal({
      title: "确认删除",
      content: "删除后该用药提醒将不再生效，是否继续？",
      success: (res) => {
        if (res.confirm) {
          const db = wx.cloud.database();
          db.collection("drug").doc(_id).remove({
            success: () => {
              wx.showToast({ title: "删除成功" });
              this.getDrug(); // 刷新列表
            },
            fail: (err) => {
              wx.showModal({ title: "删除失败", content: err.errMsg });
            }
          })
        }
      }
    })
  },

  // 时间校验核心（修复循环弹窗）
  checkTime() {
    if (this.data.isAlerting) return;

    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes().toString().padStart(2, "0");
    const nowStr = `${h}:${m}`;

    let needRefresh = false;
    const db = wx.cloud.database();

    for (let i = 0; i < this.data.drugList.length; i++) {
      const item = this.data.drugList[i];
      if (item.remindTime === nowStr && !item.alerted) {
        this.setData({ isAlerting: true });
        needRefresh = true;

        wx.showModal({
          title: "用药提醒",
          content: `该吃${item.drugName}了`,
          confirmText: "播放铃声",
          cancelText: "稍后再说",
          success: (res) => {
            db.collection("drug").doc(item._id).update({
              data: { alerted: true }
            }).then(() => {
              this.getDrug();
              this.setData({ isAlerting: false });
            });

            if (res.confirm) {
              this.playAudio();
            }
          }
        });
        break;
      }

      // 凌晨0点重置提醒标记
      if (h === 0 && m === "00") {
        db.collection("drug").doc(item._id).update({
          data: { alerted: false }
        });
      }
    }
  },

  playAudio() {
    const audio = this.data.audioCtx;
    audio.seek(0);
    audio.play();
  },

  testVoice() {
    this.playAudio();
  },

  onUnload() {
    clearInterval(this.timer);
    this.data.audioCtx.destroy();
  }
})