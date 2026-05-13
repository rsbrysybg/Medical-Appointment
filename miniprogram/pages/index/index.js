const { db } = require('../../services/db')

Page({
  data: {
    role: 'user',
    keyword: '',
    notices: [],
    deptList: [],
    doctorList: [],
    loading: false,
    searching: false
  },
  onLoad() {
    this.loadNotices()
    this.loadDepartments()
  },
  async onShow() {
    const app = getApp()
    try {
      if (app && typeof app.getUserProfile === 'function') {
        const user = await app.getUserProfile(false)
        this.setData({ role: (user && user.role) || 'user' })
      }
    } catch (e) {
      console.error(e)
    }
  },
  async loadNotices() {
    try {
      const res = await db
        .collection('notices')
        .where({ enabled: true })
        .orderBy('sort', 'desc')
        .orderBy('createTime', 'desc')
        .limit(6)
        .get()
      this.setData({ notices: res.data || [] })
    } catch (e) {
      console.error(e)
      this.setData({ notices: [] })
    }
  },
  onTapNotice(e) {
    const { id } = e.currentTarget.dataset
    if (!id) return
    const item = (this.data.notices || []).find((x) => x._id === id)
    if (!item) return

    const image = item.image || ''
    if (image) {
      wx.previewImage({ urls: [image] })
      return
    }

    wx.showModal({
      title: item.title || '公告',
      content: item.content || '',
      showCancel: false
    })
  },
  toDoctorToday() {
    wx.navigateTo({ url: '/pages/doctor/today/today' })
  },
  toAdminAppointments() {
    wx.navigateTo({ url: '/pages/admin/appointments/appointments' })
  },
  toRoleTest() {
    wx.navigateTo({ url: '/pages/user/role_test/role_test' })
  },
  async loadDepartments() {
    this.setData({ loading: true })
    try {
      const res = await db.collection('departments').where({ isHot: true }).orderBy('deptName', 'asc').get()
      this.setData({ deptList: res.data || [] })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '加载科室失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },
  onKeywordInput(e) {
    this.setData({ keyword: (e.detail && e.detail.value) || '' })
  },
  async onSearch() {
    const keyword = (this.data.keyword || '').trim()
    if (!keyword) {
      wx.showToast({ title: '请输入医生姓名', icon: 'none' })
      return
    }

    this.setData({ searching: true })
    try {
      const reg = db.RegExp({
        regexp: keyword,
        options: 'i'
      })
      const res = await db.collection('doctors').where({ name: reg }).get()
      this.setData({ doctorList: res.data || [] })
      if (!res.data || res.data.length === 0) {
        wx.showToast({ title: '未找到相关医生', icon: 'none' })
      }
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '搜索失败', icon: 'none' })
    } finally {
      this.setData({ searching: false })
    }
  },
  onTapDept(e) {
    const { id } = e.currentTarget.dataset
    if (!id) return
    wx.navigateTo({
      url: `/pages/dept/doctor_list/doctor_list?deptId=${id}`
    })
  },
  onTapDoctor(e) {
    const { id } = e.currentTarget.dataset
    if (!id) return
    wx.navigateTo({
      url: `/pages/booking/calendar/calendar?doctorId=${id}`
    })
  },
  toDeptList() {
    wx.navigateTo({ url: '/pages/dept/list/list' })
  }
})
