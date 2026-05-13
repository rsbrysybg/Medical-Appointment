const { callFunction } = require('../../../services/cloud')

Page({
  data: {
    doctorList: [],
    doctorPickerList: [{ _id: '', name: '全部医生', title: '' }],
    doctorNameById: {},
    selectedDoctorIndex: 0,
    doctorId: '',
    list: [],
    loading: false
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
      const doctorPickerList = [{ _id: '', name: '全部医生', title: '' }, ...doctorList]
      this.setData({ doctorList, doctorPickerList, doctorNameById: map })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '加载医生失败', icon: 'none' })
    }
  },
  onPickDoctor(e) {
    const idx = Number((e.detail && e.detail.value) || -1)
    const doc = this.data.doctorPickerList[idx]
    this.setData({
      selectedDoctorIndex: idx,
      doctorId: (doc && doc._id) || ''
    })
    this.loadList()
  },
  onClearFilter() {
    this.setData({ selectedDoctorIndex: 0, doctorId: '' })
    this.loadList()
  },
  async loadList() {
    this.setData({ loading: true })
    try {
      const where = {}
      if (this.data.doctorId) where.doctorId = this.data.doctorId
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
  toCreate() {
    wx.navigateTo({ url: '/pages/admin/schedule_edit/schedule_edit' })
  },
  toEdit(e) {
    const { id } = e.currentTarget.dataset
    if (!id) return
    wx.navigateTo({ url: `/pages/admin/schedule_edit/schedule_edit?id=${id}` })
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
