const { db } = require('../../../services/db')
const { callFunction } = require('../../../services/cloud')

Page({
  data: {
    scheduleId: '',
    schedule: null,
    doctor: null,
    dept: null,
    patients: [],
    selectedPatientIndex: -1,
    patientName: '',
    patientPhone: '',
    submitting: false
  },
  onLoad(query) {
    const { scheduleId } = query || {}
    if (!scheduleId) {
      wx.showToast({ title: '缺少排班参数', icon: 'none' })
      return
    }
    this.setData({ scheduleId })
    this.loadSchedule(scheduleId)
    this.loadPatients()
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
  async loadPatients() {
    try {
      const openid = await this.getOpenId()
      const user = await this.ensureUser(openid)
      const patients = (user && user.my_patients) || []
      this.setData({
        patients,
        selectedPatientIndex: patients.length > 0 ? 0 : -1
      })
      if (patients.length > 0) {
        const p = patients[0]
        this.setData({ patientName: p.name || '', patientPhone: p.phone || '' })
      }
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '加载就诊人失败', icon: 'none' })
    }
  },
  async loadSchedule(scheduleId) {
    try {
      const res = await db.collection('schedules').doc(scheduleId).get()
      const schedule = res.data
      this.setData({ schedule })

      if (!schedule) {
        wx.showToast({ title: '排班不存在或已被删除', icon: 'none' })
        return
      }

      if (schedule && schedule.doctorId) {
        const doctorRes = await db.collection('doctors').doc(schedule.doctorId).get()
        this.setData({ doctor: doctorRes.data })
      }

      if (schedule && schedule.deptId) {
        const deptRes = await db.collection('departments').doc(schedule.deptId).get()
        this.setData({ dept: deptRes.data })
      }
    } catch (e) {
      console.error(e)
      const msg = (e && e.errMsg) || (e && e.message) || ''
      if (msg && msg.indexOf('does not exist') >= 0) {
        wx.showToast({ title: '排班不存在或已被删除', icon: 'none' })
        this.setData({ schedule: null, doctor: null, dept: null })
        return
      }
      wx.showToast({ title: '加载排班失败', icon: 'none' })
    }
  },
  onChangePatient(e) {
    const idx = Number((e.detail && e.detail.value) || 0)
    const p = this.data.patients[idx]
    this.setData({
      selectedPatientIndex: idx,
      patientName: (p && p.name) || '',
      patientPhone: (p && p.phone) || ''
    })
  },
  onNameInput(e) {
    this.setData({ patientName: (e.detail && e.detail.value) || '' })
  },
  onPhoneInput(e) {
    this.setData({ patientPhone: (e.detail && e.detail.value) || '' })
  },
  toPatientMgr() {
    wx.navigateTo({ url: '/pages/user/patient_mgr/patient_mgr' })
  },
  async onSubmit() {
    if (this.data.submitting) return

    const { scheduleId, patientName, patientPhone } = this.data
    const schedule = this.data.schedule
    const name = (patientName || '').trim()
    const phone = (patientPhone || '').trim()

    if (!schedule || !schedule._id) {
      wx.showToast({ title: '排班信息未加载', icon: 'none' })
      return
    }

    if (scheduleId && schedule._id && scheduleId !== schedule._id) {
      wx.showToast({ title: '排班参数异常，请返回重试', icon: 'none' })
      return
    }

    if (Number(schedule.remainder) <= 0) {
      wx.showToast({ title: '号源已满', icon: 'none' })
      return
    }

    if (!name) {
      wx.showToast({ title: '请填写就诊人姓名', icon: 'none' })
      return
    }

    this.setData({ submitting: true })
    try {
      const res = await callFunction('bookAppointment', {
        scheduleId,
        patientName: name,
        patientPhone: phone
      })
      const result = res.result || {}
      if (!result.success) {
        wx.showToast({ title: result.msg || '挂号失败', icon: 'none' })
        return
      }

      await new Promise((resolve) => {
        wx.showModal({
          title: '挂号成功',
          content: `您的排队号：${result.queueNum}`,
          showCancel: false,
          success: () => resolve()
        })
      })

      wx.navigateTo({
        url: '/pages/user/my_register/my_register'
      })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '挂号失败', icon: 'none' })
    } finally {
      this.setData({ submitting: false })
    }
  }
})
