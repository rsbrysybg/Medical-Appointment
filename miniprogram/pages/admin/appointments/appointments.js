const { db } = require('../../../services/db')

function parseYmd(ymd) {
  const [y, m, d] = (ymd || '').split('-').map((x) => parseInt(x, 10))
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d)
}

function isExpired(dateStr, timeRange, now) {
  const dt = parseYmd(dateStr)
  if (!dt) return false

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const day = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate())

  if (day.getTime() < today.getTime()) return true
  if (day.getTime() > today.getTime()) return false

  const h = now.getHours()
  if (timeRange === '上午' && h >= 12) return true
  if (timeRange === '下午' && h >= 17) return true
  return false
}

Page({
  data: {
    status: '',
    list: [],
    loading: false
  },
  toDeptMgr() {
    wx.navigateTo({ url: '/pages/admin/dept_home/dept_home' })
  },
  toDoctorMgr() {
    wx.navigateTo({ url: '/pages/admin/doctor_home/doctor_home' })
  },
  toScheduleMgr() {
    wx.navigateTo({ url: '/pages/admin/schedule_home/schedule_home' })
  },
  toNoticeList() {
    wx.navigateTo({ url: '/pages/admin/notice_list/notice_list' })
  },
  statusText(status) {
    const map = {
      0: '待就诊',
      1: '已完成',
      2: '已取消',
      3: '已作废'
    }
    return map[status] || '未知'
  },
  onShow() {
    this.loadList()
  },
  onFilter(e) {
    const { status } = e.currentTarget.dataset
    this.setData({ status: status === undefined ? '' : String(status) })
    this.loadList()
  },
  async loadList() {
    this.setData({ loading: true })
    try {
      const res = await db.collection('appointments').orderBy('createTime', 'desc').limit(50).get()
      const now = new Date()
      const raw = res.data || []

      const map = {
        0: '待就诊',
        1: '已完成',
        2: '已取消',
        3: '已作废'
      }

      const list = raw.map((it) => {
        let status = it.status === undefined || it.status === null || it.status === '' ? 0 : Number(it.status)
        let displayStatus = status
        if (status === 0 && isExpired(it.date, it.timeRange, now)) displayStatus = 3
        return {
          ...it,
          status,
          _displayStatus: displayStatus,
          _displayStatusText: map[displayStatus] || '未知'
        }
      })

      const s = this.data.status
      const filtered =
        s === '' || s === null || s === undefined
          ? list
          : list.filter((x) => Number(x._displayStatus) === Number(s))

      this.setData({ list: filtered })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  }
})
