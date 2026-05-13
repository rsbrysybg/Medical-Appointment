const { db } = require('../../../services/db')
const { callFunction } = require('../../../services/cloud')

Page({
  data: {
    doctorId: '',
    doctor: null,
    dept: null,
    dateList: [],
    dateItems: [],
    selectedDate: '',
    schedulesByDate: {},
    daySchedules: [],
    loading: false
  },
  onLoad(query) {
    const { doctorId } = query || {}
    if (!doctorId) {
      wx.showToast({ title: '缺少医生参数', icon: 'none' })
      return
    }
    this.setData({ doctorId })
    this.loadDoctor(doctorId)
    this.loadSchedules(doctorId)
  },
  async loadDoctor(doctorId) {
    try {
      const res = await db.collection('doctors').doc(doctorId).get()
      const doctor = res.data
      this.setData({ doctor })
      wx.setNavigationBarTitle({ title: doctor && doctor.name ? doctor.name : '排班' })

      if (doctor && doctor.deptId) {
        const deptRes = await db.collection('departments').doc(doctor.deptId).get()
        this.setData({ dept: deptRes.data })
      }
    } catch (e) {
      console.error(e)
    }
  },
  async loadSchedules(doctorId) {
    this.setData({ loading: true })
    try {
      const res = await callFunction('getDocSchedule', { doctorId, days: 7 })
      const result = res.result || {}
      if (!result.success) {
        wx.showToast({ title: result.msg || '加载排班失败', icon: 'none' })
        return
      }

      const dateList = result.dateList || []
      const schedulesByDate = result.byDate || {}

      const dateItems = dateList.map((d) => {
        const day = schedulesByDate[d] || []
        const disabled = day.length > 0 && day.every((x) => Number(x.remainder) <= 0)
        return { date: d, disabled }
      })

      const firstAvailable = (dateItems.find((x) => !x.disabled) || {}).date || (dateList[0] || '')
      const selectedDate = firstAvailable
      const daySchedules = selectedDate ? schedulesByDate[selectedDate] || [] : []

      this.setData({
        dateList,
        dateItems,
        schedulesByDate,
        selectedDate,
        daySchedules
      })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '加载排班失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },
  onSelectDate(e) {
    const { date, disabled } = e.currentTarget.dataset
    if (!date) return
    if (disabled) {
      wx.showToast({ title: '该日期已满员', icon: 'none' })
      return
    }
    const daySchedules = this.data.schedulesByDate[date] || []
    this.setData({ selectedDate: date, daySchedules })
  },
  onTapSchedule(e) {
    const { id, remainder } = e.currentTarget.dataset
    if (!id) return
    if (Number(remainder) <= 0) {
      wx.showToast({ title: '该时段号源已满', icon: 'none' })
      return
    }
    wx.navigateTo({
      url: `/pages/booking/confirm/confirm?scheduleId=${id}`
    })
  }
})
