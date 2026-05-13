const { db, _ } = require('../../../services/db')

Page({
  data: {
    openid: '',
    userDocId: '',
    patients: [],
    name: '',
    phone: '',
    saving: false
  },
  onShow() {
    this.load()
  },
  async getOpenId() {
    const app = getApp()
    if (app && app.globalData && app.globalData.openid) return app.globalData.openid

    const res = await wx.cloud.callFunction({ name: 'login' })
    const openid = res.result && res.result.openid
    if (app && app.globalData) app.globalData.openid = openid
    return openid
  },
  async ensureUser(openid) {
    const res = await db.collection('users').where({ openid }).limit(1).get()
    if (res.data && res.data.length > 0) {
      const u = res.data[0]
      const patch = {}
      if (!u.role) patch.role = 'user'
      if (u.doctorId === undefined) patch.doctorId = ''
      if (Object.keys(patch).length > 0) {
        await db.collection('users').doc(u._id).update({ data: patch })
        Object.assign(u, patch)
      }
      return u
    }

    const addRes = await db.collection('users').add({
      data: {
        openid,
        role: 'user',
        doctorId: '',
        my_patients: []
      }
    })

    const doc = await db.collection('users').doc(addRes._id).get()
    return doc.data
  },
  async load() {
    try {
      const openid = await this.getOpenId()
      const user = await this.ensureUser(openid)
      this.setData({
        openid,
        userDocId: user._id,
        patients: user.my_patients || []
      })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },
  onNameInput(e) {
    this.setData({ name: (e.detail && e.detail.value) || '' })
  },
  onPhoneInput(e) {
    this.setData({ phone: (e.detail && e.detail.value) || '' })
  },
  async onAdd() {
    if (this.data.saving) return

    const name = (this.data.name || '').trim()
    const phone = (this.data.phone || '').trim()

    if (!name) {
      wx.showToast({ title: '请输入姓名', icon: 'none' })
      return
    }

    this.setData({ saving: true })
    try {
      const p = {
        id: `${Date.now()}`,
        name,
        phone
      }

      await db.collection('users').doc(this.data.userDocId).update({
        data: {
          my_patients: _.push(p)
        }
      })

      this.setData({ name: '', phone: '' })
      wx.showToast({ title: '已添加', icon: 'none' })
      this.load()
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '添加失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },
  onRemove(e) {
    const { pid } = e.currentTarget.dataset
    if (!pid) return

    wx.showModal({
      title: '确认删除',
      content: '删除后不可恢复，是否继续？',
      success: async (r) => {
        if (!r.confirm) return
        try {
          await db.collection('users').doc(this.data.userDocId).update({
            data: {
              my_patients: _.pull({ id: pid })
            }
          })
          wx.showToast({ title: '已删除', icon: 'none' })
          this.load()
        } catch (e) {
          console.error(e)
          wx.showToast({ title: '删除失败', icon: 'none' })
        }
      }
    })
  }
})
