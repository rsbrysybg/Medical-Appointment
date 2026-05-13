const { db } = require('../../../services/db')

Page({
  data: {
    deptId: '',
    dept: null,
    doctorList: [],
    loading: false
  },
  onLoad(query) {
    const { deptId } = query || {}
    this.setData({ deptId: deptId || '' })
    if (deptId) {
      this.loadDept(deptId)
      this.loadDoctors(deptId)
    } else {
      wx.showToast({ title: '缺少科室参数', icon: 'none' })
    }
  },
  async loadDept(deptId) {
    try {
      const res = await db.collection('departments').doc(deptId).get()
      this.setData({ dept: res.data })
      wx.setNavigationBarTitle({ title: res.data && res.data.deptName ? res.data.deptName : '医生' })
    } catch (e) {
      console.error(e)
    }
  },
  async loadDoctors(deptId) {
    this.setData({ loading: true })
    try {
      const res = await db.collection('doctors').where({ deptId }).orderBy('title', 'asc').get()
      this.setData({ doctorList: res.data || [] })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '加载医生失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },
  onTapDoctor(e) {
    const { id } = e.currentTarget.dataset
    if (!id) return
    wx.navigateTo({
      url: `/pages/booking/calendar/calendar?doctorId=${id}`
    })
  }
})
