const { callFunction } = require('../../../services/cloud')

Page({
  data: {
    deptList: [],
    deptPickerList: [{ _id: '', deptName: '全部科室' }],
    deptNameById: {},
    selectedDeptIndex: 0,
    deptId: '',
    list: [],
    allList: [],
    loading: false
  },
  onShow() {
    this.loadDeps()
  },
  async loadDeps() {
    try {
      const res = await callFunction('adminCrud', { entity: 'departments', action: 'list' })
      const r = res.result || {}
      if (!r.success) throw new Error(r.msg || '加载失败')
      const deptList = r.data || []
      const map = {}
      for (const d of deptList) map[d._id] = d.deptName
      const deptPickerList = [{ _id: '', deptName: '全部科室' }, ...deptList]
      this.setData({ deptList, deptPickerList, deptNameById: map })
      this.loadList()
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '加载科室失败', icon: 'none' })
    }
  },
  onPickDept(e) {
    const idx = Number((e.detail && e.detail.value) || 0)
    const dept = this.data.deptPickerList[idx]
    this.setData({ selectedDeptIndex: idx, deptId: (dept && dept._id) || '' })
    this.applyFilter()
  },
  onClearFilter() {
    this.setData({ selectedDeptIndex: 0, deptId: '' })
    this.applyFilter()
  },
  applyFilter() {
    const deptId = this.data.deptId
    const allList = this.data.allList || []
    const list = deptId ? allList.filter((x) => x.deptId === deptId) : allList
    this.setData({ list })
  },
  async loadList() {
    this.setData({ loading: true })
    try {
      const res = await callFunction('adminCrud', { entity: 'doctors', action: 'list' })
      const r = res.result || {}
      if (!r.success) throw new Error(r.msg || '加载失败')
      const allList = r.data || []
      this.setData({ allList })
      this.applyFilter()
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },
  toCreate() {
    wx.navigateTo({ url: '/pages/admin/doctor_edit/doctor_edit' })
  },
  toEdit(e) {
    const { id } = e.currentTarget.dataset
    if (!id) return
    wx.navigateTo({ url: `/pages/admin/doctor_edit/doctor_edit?id=${id}` })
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
          const res = await callFunction('adminCrud', { entity: 'doctors', action: 'delete', id })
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
