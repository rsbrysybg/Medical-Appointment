const { callFunction } = require('../../../services/cloud')

Page({
  data: {
    list: [],
    loading: false
  },
  onShow() {
    this.loadList()
  },
  async loadList() {
    this.setData({ loading: true })
    try {
      const res = await callFunction('adminCrud', { entity: 'notices', action: 'list' })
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
    wx.navigateTo({ url: '/pages/admin/notice_edit/notice_edit' })
  },
  toEdit(e) {
    const { id } = e.currentTarget.dataset
    if (!id) return
    wx.navigateTo({ url: `/pages/admin/notice_edit/notice_edit?id=${id}` })
  },
  async onToggle(e) {
    const { id } = e.currentTarget.dataset
    if (!id) return
    const item = (this.data.list || []).find((x) => x._id === id)
    if (!item) return

    try {
      const res = await callFunction('adminCrud', {
        entity: 'notices',
        action: 'update',
        id,
        data: { enabled: !item.enabled }
      })
      const r = res.result || {}
      if (!r.success) throw new Error(r.msg || '操作失败')
      wx.showToast({ title: '已更新', icon: 'none' })
      this.loadList()
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '操作失败', icon: 'none' })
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
          const res = await callFunction('adminCrud', { entity: 'notices', action: 'delete', id })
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
