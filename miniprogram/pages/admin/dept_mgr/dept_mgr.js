const { callFunction } = require('../../../services/cloud')

Page({
  data: {
    list: [],
    loading: false,
    saving: false,
    editingId: '',
    form: {
      deptName: '',
      location: '',
      desc: ''
    }
  },
  onShow() {
    this.loadList()
  },
  async loadList() {
    this.setData({ loading: true })
    try {
      const res = await callFunction('adminCrud', { entity: 'departments', action: 'list' })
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
  onInput(e) {
    const { k } = e.currentTarget.dataset
    const v = (e.detail && e.detail.value) || ''
    this.setData({ [`form.${k}`]: v })
  },
  onCancelEdit() {
    this.setData({
      editingId: '',
      form: { deptName: '', location: '', desc: '' }
    })
  },
  onEdit(e) {
    const { id } = e.currentTarget.dataset
    const item = (this.data.list || []).find((x) => x._id === id)
    if (!item) return
    this.setData({
      editingId: id,
      form: {
        deptName: item.deptName || '',
        location: item.location || '',
        desc: item.desc || ''
      }
    })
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
      if (this.data.editingId) {
        const res = await callFunction('adminCrud', {
          entity: 'departments',
          action: 'update',
          id: this.data.editingId,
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
      this.onCancelEdit()
      this.loadList()
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '保存失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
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
          const res = await callFunction('adminCrud', { entity: 'departments', action: 'delete', id })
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
