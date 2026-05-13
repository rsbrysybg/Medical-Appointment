const { db } = require('../../../services/db')
const { callFunction } = require('../../../services/cloud')

Page({
  data: {
    list: [],
    loading: false
  },
  onShow() {
    this.loadList()
  },
  async getOpenId() {
    const app = getApp()
    if (app && app.globalData && app.globalData.openid) return app.globalData.openid

    const res = await wx.cloud.callFunction({ name: 'login' })
    const openid = res.result && res.result.openid
    if (app && app.globalData) app.globalData.openid = openid
    return openid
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
  statusColor(status) {
    const map = {
      0: '#00b578',
      1: '#8a8f98',
      2: '#ff4d4f',
      3: '#8a8f98'
    }
    return map[status] || '#8a8f98'
  },
  parseYmd(ymd) {
    const [y, m, d] = (ymd || '').split('-').map((x) => parseInt(x, 10))
    if (!y || !m || !d) return null
    return new Date(y, m - 1, d)
  },
  isExpired(dateStr, timeRange, now) {
    const dt = this.parseYmd(dateStr)
    if (!dt) return false

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const day = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate())

    if (day.getTime() < today.getTime()) return true
    if (day.getTime() > today.getTime()) return false

    const h = now.getHours()
    if (timeRange === '上午' && h >= 12) return true
    if (timeRange === '下午' && h >= 17) return true
    return false
  },
  async loadList() {
    this.setData({ loading: true })
    try {
      const openid = await this.getOpenId()
      const res = await db
        .collection('appointments')
        .where({ _openid: openid })
        .orderBy('createTime', 'desc')
        .get()

      const now = new Date()
      const list = (res.data || []).map((it) => {
        let status = it.status === undefined || it.status === null || it.status === '' ? 0 : Number(it.status)
        let displayStatus = status
        if (status === 0 && this.isExpired(it.date, it.timeRange, now)) displayStatus = 3

        return {
          ...it,
          status,
          _displayStatus: displayStatus,
          _statusText: this.statusText(displayStatus),
          _statusColor: this.statusColor(displayStatus)
        }
      })

      this.setData({ list })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },
  onCancel(e) {
    const { id, status } = e.currentTarget.dataset
    if (!id) return
    if (Number(status) !== 0) {
      wx.showToast({ title: '当前状态不可取消', icon: 'none' })
      return
    }

    wx.showModal({
      title: '确认取消',
      content: '取消后号源将释放，是否继续？',
      success: async (r) => {
        if (!r.confirm) return
        const res = await callFunction('cancelAppointment', { appointmentId: id })
        const result = res.result || {}
        if (!result.success) {
          wx.showToast({ title: result.msg || '取消失败', icon: 'none' })
          return
        }
        wx.showToast({ title: '已取消', icon: 'none' })
        this.loadList()
      }
    })
  }
})
