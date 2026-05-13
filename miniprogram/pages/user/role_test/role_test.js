const { db } = require('../../../services/db')

Page({
  data: {
    openid: '',
    userDocId: '',
    role: 'user',
    doctorId: '',
    doctorName: '',
    doctorList: [],
    selectedDoctorIndex: -1,
    saving: false,
    refreshing: false
  },
  onShow() {
    this.loadMe()
    this.loadDoctors()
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
  async loadMe() {
    if (this.data.refreshing) return
    this.setData({ refreshing: true })
    try {
      const openid = await this.getOpenId()
      const u = await this.ensureUser(openid)

      const app = getApp()
      if (app && app.globalData) app.globalData.userProfile = u

      let doctorName = ''
      if (u.doctorId) {
        try {
          const dRes = await db.collection('doctors').doc(u.doctorId).get()
          doctorName = (dRes.data && dRes.data.name) || ''
        } catch (e) {
          doctorName = ''
        }
      }

      this.setData({
        openid,
        userDocId: u._id,
        role: u.role || 'user',
        doctorId: u.doctorId || '',
        doctorName
      })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      this.setData({ refreshing: false })
    }
  },
  async loadDoctors() {
    try {
      const res = await db.collection('doctors').orderBy('name', 'asc').get()
      this.setData({ doctorList: res.data || [] })
    } catch (e) {
      console.error(e)
    }
  },
  async onSetRole(e) {
    const { role } = e.currentTarget.dataset
    if (!role) return

    const openid = await this.getOpenId()
    const u = await this.ensureUser(openid)

    await db.collection('users').doc(u._id).update({
      data: {
        role
      }
    })

    const app = getApp()
    if (app && app.globalData && app.globalData.userProfile) {
      app.globalData.userProfile.role = role
    }

    wx.showToast({ title: '已切换', icon: 'none' })
    this.loadMe()
  },
  onPickDoctor(e) {
    const idx = Number((e.detail && e.detail.value) || -1)
    this.setData({ selectedDoctorIndex: idx })
  },
  async onBindDoctor() {
    if (this.data.saving) return
    if (this.data.selectedDoctorIndex < 0) {
      wx.showToast({ title: '请选择医生', icon: 'none' })
      return
    }

    const doc = this.data.doctorList[this.data.selectedDoctorIndex]
    if (!doc || !doc._id) return

    this.setData({ saving: true })
    try {
      const openid = await this.getOpenId()
      const u = await this.ensureUser(openid)

      await db.collection('users').doc(u._id).update({
        data: {
          doctorId: doc._id
        }
      })

      const app = getApp()
      if (app && app.globalData && app.globalData.userProfile) {
        app.globalData.userProfile.doctorId = doc._id
      }

      wx.showToast({ title: '已保存', icon: 'none' })
      this.loadMe()
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  }
})
