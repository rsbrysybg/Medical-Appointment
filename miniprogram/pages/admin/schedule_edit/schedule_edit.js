const { callFunction } = require('../../../services/cloud')

function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`
}

function formatDate(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

Page({
  data: {
    id: '',
    doctorList: [],
    selectedDoctorIndex: -1,
    timeRanges: ['上午', '下午'],
    minDate: '',
    dateFull: false,
    loadingDetail: false,
    saving: false,
    form: {
      doctorId: '',
      deptId: '',
      date: '',
      timeRange: '',
      totalQuota: '10',
      remainder: '10'
    }
  },
  onLoad(query) {
    this.setData({ minDate: formatDate(new Date()) })
    const { id } = query || {}
    if (id) this.setData({ id })
  },
  onShow() {
    this.loadDoctors()
  },
  async loadDoctors() {
    try {
      const res = await callFunction('adminCrud', { entity: 'doctors', action: 'list' })
      const r = res.result || {}
      if (!r.success) throw new Error(r.msg || '加载失败')
      const doctorList = r.data || []
      this.setData({ doctorList })

      if (this.data.id) {
        await this.loadDetail(this.data.id)
      }
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '加载医生失败', icon: 'none' })
    }
  },
  async loadDetail(id) {
    this.setData({ loadingDetail: true })
    try {
      const res = await callFunction('adminCrud', { entity: 'schedules', action: 'get', id })
      const r = res.result || {}
      if (!r.success) throw new Error(r.msg || '加载失败')
      const item = r.data
      if (!item) throw new Error('排班不存在')

      const idx = (this.data.doctorList || []).findIndex((d) => d._id === item.doctorId)
      this.setData({
        selectedDoctorIndex: idx,
        form: {
          doctorId: item.doctorId || '',
          deptId: item.deptId || '',
          date: item.date || '',
          timeRange: item.timeRange || '',
          totalQuota: item.totalQuota === undefined ? '' : String(item.totalQuota),
          remainder: item.remainder === undefined ? '' : String(item.remainder)
        }
      })
      await this.checkDateFull()
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '加载失败', icon: 'none' })
    } finally {
      this.setData({ loadingDetail: false })
    }
  },
  onPickDoctor(e) {
    const idx = Number((e.detail && e.detail.value) || -1)
    const doc = this.data.doctorList[idx]
    this.setData({
      selectedDoctorIndex: idx,
      'form.doctorId': (doc && doc._id) || '',
      'form.deptId': (doc && doc.deptId) || '',
      'form.date': '',
      'form.timeRange': '',
      dateFull: false
    })
  },
  async onPickDate(e) {
    const date = (e.detail && e.detail.value) || ''
    this.setData({ 'form.date': date, 'form.timeRange': '', dateFull: false })
    await this.checkDateFull()
  },
  onPickTimeRange(e) {
    const idx = Number((e.detail && e.detail.value) || 0)
    const tr = this.data.timeRanges[idx]
    this.setData({ 'form.timeRange': tr })
  },
  onInput(e) {
    const { k } = e.currentTarget.dataset
    const v = (e.detail && e.detail.value) || ''
    this.setData({ [`form.${k}`]: v })
  },
  async checkDateFull() {
    const { doctorId, date } = this.data.form
    if (!doctorId || !date) return

    try {
      const res = await callFunction('adminCrud', {
        entity: 'schedules',
        action: 'list',
        where: { doctorId, date }
      })
      const r = res.result || {}
      if (!r.success) return

      const list = r.data || []
      if (list.length === 0) {
        this.setData({ dateFull: false })
        return
      }

      const morning = list.find((x) => x.timeRange === '上午')
      const afternoon = list.find((x) => x.timeRange === '下午')

      const hasMorning = !!morning
      const hasAfternoon = !!afternoon
      const morningZero = hasMorning ? Number(morning.remainder) <= 0 : false
      const afternoonZero = hasAfternoon ? Number(afternoon.remainder) <= 0 : false

      this.setData({ dateFull: hasMorning && hasAfternoon && morningZero && afternoonZero })
    } catch (e) {
      console.error(e)
    }
  },
  async onSave() {
    if (this.data.saving) return

    const { doctorId, deptId, date, timeRange, totalQuota, remainder } = this.data.form
    if (!doctorId) {
      wx.showToast({ title: '请选择医生', icon: 'none' })
      return
    }
    if (!date) {
      wx.showToast({ title: '请选择日期', icon: 'none' })
      return
    }
    if (!this.data.id && this.data.dateFull) {
      wx.showToast({ title: '该日期已满员', icon: 'none' })
      return
    }
    if (!timeRange) {
      wx.showToast({ title: '请选择时段', icon: 'none' })
      return
    }

    this.setData({ saving: true })
    try {
      const payload = { doctorId, deptId, date, timeRange, totalQuota, remainder }
      if (this.data.id) {
        const res = await callFunction('adminCrud', {
          entity: 'schedules',
          action: 'update',
          id: this.data.id,
          data: payload
        })
        const r = res.result || {}
        if (!r.success) throw new Error(r.msg || '保存失败')
      } else {
        const res = await callFunction('adminCrud', {
          entity: 'schedules',
          action: 'create',
          data: payload
        })
        const r = res.result || {}
        if (!r.success) throw new Error(r.msg || '保存失败')
      }

      wx.showToast({ title: '已保存', icon: 'none' })
      wx.navigateBack()
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '保存失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },
  onBack() {
    wx.navigateBack()
  }
})
