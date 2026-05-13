const { callFunction } = require('../../../services/cloud')

Page({
  data: {
    doctorList: [],
    doctorNameById: {},
    selectedDoctorIndex: -1,
    timeRanges: ['上午', '下午'],
    list: [],
    loading: false,
    saving: false,
    editingId: '',
    form: {
      doctorId: '',
      deptId: '',
      date: '',
      timeRange: '',
      totalQuota: '10',
      remainder: '10'
    }
  },
  onShow() {
    this.loadDoctors()
    this.loadList()
  },
  async loadDoctors() {
    try {
      const res = await callFunction('adminCrud', { entity: 'doctors', action: 'list' })
      const r = res.result || {}
      if (!r.success) throw new Error(r.msg || '加载失败')
      const doctorList = r.data || []
      const map = {}
      for (const d of doctorList) map[d._id] = d.name
      this.setData({ doctorList, doctorNameById: map })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '加载医生失败', icon: 'none' })
    }
  },
  async loadList() {
    this.setData({ loading: true })
    try {
      const where = {}
      if (this.data.form.doctorId) where.doctorId = this.data.form.doctorId
      const res = await callFunction('adminCrud', { entity: 'schedules', action: 'list', where })
      const r = res.result || {}
      if (!r.success) throw new Error(r.msg || '加载失败')
      this.setData({ list: r.data || [] })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },
  onPickDoctor(e) {
    const idx = Number((e.detail && e.detail.value) || -1)
    const doc = this.data.doctorList[idx]
    this.setData({
      selectedDoctorIndex: idx,
      'form.doctorId': (doc && doc._id) || '',
      'form.deptId': (doc && doc.deptId) || ''
    })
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
  onCancelEdit() {
    this.setData({
      editingId: '',
      form: { doctorId: '', deptId: '', date: '', timeRange: '', totalQuota: '10', remainder: '10' }
    })
  },
  onEdit(e) {
    const { id } = e.currentTarget.dataset
    const item = (this.data.list || []).find((x) => x._id === id)
    if (!item) return
    const idx = (this.data.doctorList || []).findIndex((d) => d._id === item.doctorId)
    this.setData({
      editingId: id,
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
  },
  async onSave() {
    if (this.data.saving) return
    const { doctorId, deptId, date, timeRange } = this.data.form
    if (!doctorId) {
      wx.showToast({ title: '请选择医生', icon: 'none' })
      return
    }
    if (!date) {
      wx.showToast({ title: '请输入日期', icon: 'none' })
      return
    }
    if (!timeRange) {
      wx.showToast({ title: '请选择时段', icon: 'none' })
      return
    }

    this.setData({ saving: true })
    try {
      const payload = {
        doctorId,
        deptId,
        date,
        timeRange,
        totalQuota: this.data.form.totalQuota,
        remainder: this.data.form.remainder
      }

      if (this.data.editingId) {
        const res = await callFunction('adminCrud', {
          entity: 'schedules',
          action: 'update',
          id: this.data.editingId,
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
      this.onCancelEdit()
      this.loadList()
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '保存失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },
  onDelete(e) {
    const { id } = e.currentTarget.dataset
    if (!id) return

    wx.showModal({
      title: '确认删除',
      content: '删除后不可恢复，是否继续？',
      success: async (r) => {
        if (!r.confirm) return
        try {
          const res = await callFunction('adminCrud', { entity: 'schedules', action: 'delete', id })
          const rr = res.result || {}
          if (!rr.success) throw new Error(rr.msg || '删除失败')
          wx.showToast({ title: '已删除', icon: 'none' })
          this.loadList()
        } catch (e) {
          console.error(e)
          wx.showToast({ title: e.message || '删除失败', icon: 'none' })
        }
      }
    })
  }
})
