Page({
  data: {
    role: 'user',
    user: null,
    doctor: null,
    dept: null,
    displayOpenid: ''
  },
  async onShow() {
    const app = getApp()
    try {
      if (app && typeof app.getUserProfile === 'function') {
        const user = await app.getUserProfile(false)
        const role = (user && user.role) || 'user'

        const openid = (user && user.openid) || ''
        const displayOpenid = openid ? `${openid.slice(0, 6)}...${openid.slice(-4)}` : ''

        this.setData({ role, user, displayOpenid })

        if (role === 'doctor' && user && user.doctorId) {
          const db = wx.cloud.database()
          const dRes = await db.collection('doctors').doc(user.doctorId).get()
          const doctor = dRes.data || null
          this.setData({ doctor })

          if (doctor && doctor.deptId) {
            const deptRes = await db.collection('departments').doc(doctor.deptId).get()
            this.setData({ dept: deptRes.data || null })
          } else {
            this.setData({ dept: null })
          }
        } else {
          this.setData({ doctor: null, dept: null })
        }
      }
    } catch (e) {
      console.error(e)
    }
  },
  toMyRegister() {
    wx.navigateTo({ url: '/pages/user/my_register/my_register' })
  },
  toPatientMgr() {
    wx.navigateTo({ url: '/pages/user/patient_mgr/patient_mgr' })
  },
  toDoctorToday() {
    wx.navigateTo({ url: '/pages/doctor/today/today' })
  },
  toAdminAppointments() {
    wx.navigateTo({ url: '/pages/admin/appointments/appointments' })
  },
  toRoleTest() {
    wx.navigateTo({ url: '/pages/user/role_test/role_test' })
  }
})
