const { db } = require('../../../services/db')

Page({
  data: {
    deptList: [],
    filteredList: [],
    keyword: '',
    loading: false
  },
  onLoad() {
    this.loadDepartments()
  },
  onKeywordInput(e) {
    const v = (e.detail && e.detail.value) || ''
    this.setData({ keyword: v })
    this.applyFilter(v)
  },
  onClearKeyword() {
    this.setData({ keyword: '' })
    this.applyFilter('')
  },
  applyFilter(keyword) {
    const kw = (keyword || '').trim().toLowerCase()
    const list = this.data.deptList || []
    if (!kw) {
      this.setData({ filteredList: list })
      return
    }
    const filtered = list.filter((d) => {
      const a = (d.deptName || '').toLowerCase()
      const b = (d.desc || '').toLowerCase()
      const c = (d.location || '').toLowerCase()
      return a.includes(kw) || b.includes(kw) || c.includes(kw)
    })
    this.setData({ filteredList: filtered })
  },
  async loadDepartments() {
    this.setData({ loading: true })
    try {
      const res = await db.collection('departments').orderBy('deptName', 'asc').get()
      const deptList = res.data || []
      this.setData({ deptList, filteredList: deptList })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },
  onTapDept(e) {
    const { id } = e.currentTarget.dataset
    if (!id) return
    wx.navigateTo({
      url: `/pages/dept/doctor_list/doctor_list?deptId=${id}`
    })
  }
})
