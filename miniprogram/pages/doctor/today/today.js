const { db } = require('../../../services/db')
const { callFunction } = require('../../../services/cloud')

function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`
}

function formatDate(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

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
    boundDoctorId: '',
    today: '',
    list: [],
    loading: false
  },
  async onShow() {
    const app = getApp()
    const user = (app && app.globalData && app.globalData.userProfile) || null
    const doctorId = (user && user.doctorId) || ''
    const today = formatDate(new Date())
    this.setData({ boundDoctorId: doctorId, today })

    if (!doctorId) {
      this.setData({ list: [] })
      return
    }

    this.setData({ loading: true })
    try {
      const res = await db
        .collection('appointments')
        .where({ doctorId, date: today })
        .orderBy('queueNum', 'asc')
        .get()
      const now = new Date()

      const map = {
        0: '待就诊',
        1: '已完成',
        2: '已取消',
        3: '已作废'
      }

      const list = (res.data || []).map((it) => {
        let status = it.status === undefined || it.status === null || it.status === '' ? 0 : Number(it.status)
        if (status === 0 && isExpired(it.date, it.timeRange, now)) status = 3
        return {
          ...it,
          status,
          _statusText: map[status] || '未知'
        }
      })
      this.setData({ list })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  }
  ,
  async onFinish(e) {
    const { id } = e.currentTarget.dataset
    if (!id) return

    try {
      const res = await callFunction('updateAppointmentStatus', { appointmentId: id, status: 1 })
      const r = res.result || {}
      if (!r.success) {
        wx.showToast({ title: r.msg || '操作失败', icon: 'none' })
        return
      }
      wx.showToast({ title: '已完成', icon: 'none' })
      this.onShow()
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '操作失败', icon: 'none' })
    }
  },
  onCancel(e) {
    const { id } = e.currentTarget.dataset
    if (!id) return

    wx.showModal({
      title: '确认取消',
      content: '取消后号源将释放，是否继续？',
      success: async (r) => {
        if (!r.confirm) return
        try {
          const res = await callFunction('updateAppointmentStatus', { appointmentId: id, status: 2 })
          const rr = res.result || {}
          if (!rr.success) {
            wx.showToast({ title: rr.msg || '取消失败', icon: 'none' })
            return
          }
          wx.showToast({ title: '已取消', icon: 'none' })
          this.onShow()
        } catch (e) {
          console.error(e)
          wx.showToast({ title: '取消失败', icon: 'none' })
        }
      }
    })
  }
})
