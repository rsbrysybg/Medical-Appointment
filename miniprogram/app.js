App({
  globalData: {
    openid: null,
    userProfile: null,
    lastExpireRun: 0
  },
  onLaunch() {
    if (!wx.cloud) {
      wx.showToast({ title: '请使用支持云开发的基础库', icon: 'none' })
      return
    }

    wx.cloud.init({
      traceUser: true
    })

    this.bootstrap()
  },
  onShow() {
    this.ensureExpireAppointments(false)
  },
  async bootstrap() {
    try {
      await this.ensureLogin()
      await this.ensureInitDemoData()
      await this.ensureExpireAppointments(true)
      await this.getUserProfile(true)
    } catch (e) {
      console.error(e)
    }
  },
  async ensureExpireAppointments(force) {
    try {
      const now = Date.now()
      if (!force && this.globalData.lastExpireRun && now - this.globalData.lastExpireRun < 2 * 60 * 1000) return
      this.globalData.lastExpireRun = now
      await wx.cloud.callFunction({ name: 'expireAppointments', data: { limit: 50 } })
    } catch (e) {
      console.error(e)
    }
  },
  async ensureInitDemoData() {
    try {
      await wx.cloud.callFunction({ name: 'initDemoData' })
    } catch (e) {
      console.error(e)
    }
  },
  async ensureLogin() {
    try {
      const res = await wx.cloud.callFunction({ name: 'login' })
      const openid = res.result && res.result.openid
      this.globalData.openid = openid
      return openid
    } catch (e) {
      console.error(e)
      return null
    }
  },
  async getUserProfile(force) {
    if (!force && this.globalData.userProfile) return this.globalData.userProfile

    const openid = this.globalData.openid || (await this.ensureLogin())
    if (!openid) return null

    const db = wx.cloud.database()
    const res = await db.collection('users').where({ openid }).limit(1).get()

    if (res.data && res.data.length > 0) {
      const user = res.data[0]
      if (!user.role) {
        await db.collection('users').doc(user._id).update({
          data: {
            role: 'user'
          }
        })
        user.role = 'user'
      }
      if (user.doctorId === undefined) {
        await db.collection('users').doc(user._id).update({
          data: {
            doctorId: ''
          }
        })
        user.doctorId = ''
      }
      this.globalData.userProfile = user
      return user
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
    this.globalData.userProfile = doc.data
    return doc.data
  }
})
