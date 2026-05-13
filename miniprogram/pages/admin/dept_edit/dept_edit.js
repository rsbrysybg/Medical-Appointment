const { callFunction } = require('../../../services/cloud')

Page({
  data: {
    id: '',
    loading: false,
    saving: false,
    form: {
      deptName: '',
      location: '',
      desc: '',
      isHot: false
    }
  },
  onLoad(query) {
    const { id } = query || {}
    if (id) this.setData({ id })
  },
  onShow() {
    if (this.data.id) this.loadDetail(this.data.id)
  },
  async loadDetail(id) {
    this.setData({ loading: true })
    try {
      const res = await callFunction('adminCrud', { entity: 'departments', action: 'get', id })
      const r = res.result || {}
      if (!r.success) throw new Error(r.msg || '加载失败')
      const item = r.data
      if (!item) throw new Error('科室不存在')
      this.setData({
        form: {
          deptName: item.deptName || '',
          location: item.location || '',
          desc: item.desc || '',
          isHot: !!item.isHot
        }
      })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },
  onInput(e) {
    const { k } = e.currentTarget.dataset
    const v = (e.detail && e.detail.value) || ''
    this.setData({ [`form.${k}`]: v })
  },
  onHotChange(e) {
    const checked = !!(e.detail && e.detail.value)
    this.setData({ 'form.isHot': checked })
  },
  async onSave() {
    if (this.data.saving) return
    const deptName = (this.data.form.deptName || '').trim()
    if (!deptName) {
      wx.showToast({ title: '请输入科室名称', icon: 'none' })
      return
    }

    this.setData({ saving: true })
    try {
      if (this.data.id) {
        const res = await callFunction('adminCrud', {
          entity: 'departments',
          action: 'update',
          id: this.data.id,
          data: this.data.form
        })
        const r = res.result || {}
        if (!r.success) throw new Error(r.msg || '保存失败')
      } else {
        const res = await callFunction('adminCrud', {
          entity: 'departments',
          action: 'create',
          data: this.data.form
        })
        const r = res.result || {}
        if (!r.success) throw new Error(r.msg || '保存失败')
      }

      wx.showToast({ title: '已保存', icon: 'none' })
      wx.navigateBack()
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '保存失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },
  onBack() {
    wx.navigateBack()
  }
})
