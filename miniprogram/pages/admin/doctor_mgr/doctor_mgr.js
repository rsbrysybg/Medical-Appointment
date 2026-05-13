const { callFunction } = require('../../../services/cloud')

Page({
  data: {
    deptList: [],
    deptNameById: {},
    selectedDeptIndex: -1,
    list: [],
    loading: false,
    saving: false,
    editingId: '',
    form: {
      deptId: '',
      name: '',
      avatar: '',
      title: '',
      specialty: '',
      price: ''
    }
  },
  onShow() {
    this.loadDeps()
    this.loadList()
  },
  async loadDeps() {
    try {
      const res = await callFunction('adminCrud', { entity: 'departments', action: 'list' })
      const r = res.result || {}
      if (!r.success) throw new Error(r.msg || '加载失败')
      const deptList = r.data || []
      const map = {}
      for (const d of deptList) map[d._id] = d.deptName
      this.setData({ deptList, deptNameById: map })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '加载科室失败', icon: 'none' })
    }
  },
  async loadList() {
    this.setData({ loading: true })
    try {
      const res = await callFunction('adminCrud', { entity: 'doctors', action: 'list' })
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
  onPickDept(e) {
    const idx = Number((e.detail && e.detail.value) || -1)
    const dept = this.data.deptList[idx]
    this.setData({ selectedDeptIndex: idx, 'form.deptId': (dept && dept._id) || '' })
  },
  onInput(e) {
    const { k } = e.currentTarget.dataset
    const v = (e.detail && e.detail.value) || ''
    this.setData({ [`form.${k}`]: v })
  },
  async onPickAvatar() {
    try {
      const r = await wx.chooseMedia({ count: 1, mediaType: ['image'] })
      const f = r && r.tempFiles && r.tempFiles[0]
      const tempFilePath = f && f.tempFilePath
      if (!tempFilePath) return

      wx.showLoading({ title: '上传中', mask: true })
      const up = await wx.cloud.uploadFile({
        cloudPath: `doctors/${Date.now()}_${Math.floor(Math.random() * 10000)}.png`,
        filePath: tempFilePath
      })
      this.setData({ 'form.avatar': (up && up.fileID) || '' })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '选择/上传失败', icon: 'none' })
    } finally {
      wx.hideLoading()
    }
  },
  onClearAvatar() {
    this.setData({ 'form.avatar': '' })
  },
  onCancelEdit() {
    this.setData({
      editingId: '',
      selectedDeptIndex: -1,
      form: { deptId: '', name: '', avatar: '', title: '', specialty: '', price: '' }
    })
  },
  onEdit(e) {
    const { id } = e.currentTarget.dataset
    const item = (this.data.list || []).find((x) => x._id === id)
    if (!item) return
    const idx = (this.data.deptList || []).findIndex((d) => d._id === item.deptId)
    this.setData({
      editingId: id,
      selectedDeptIndex: idx,
      form: {
        deptId: item.deptId || '',
        name: item.name || '',
        avatar: item.avatar || '',
        title: item.title || '',
        specialty: item.specialty || '',
        price: item.price === undefined ? '' : String(item.price)
      }
    })
  },
  async onSave() {
    if (this.data.saving) return
    const deptId = this.data.form.deptId
    const name = (this.data.form.name || '').trim()
    if (!deptId) {
      wx.showToast({ title: '请选择科室', icon: 'none' })
      return
    }
    if (!name) {
      wx.showToast({ title: '请输入医生姓名', icon: 'none' })
      return
    }

    this.setData({ saving: true })
    try {
      const payload = {
        deptId,
        name,
        avatar: this.data.form.avatar,
        title: this.data.form.title,
        specialty: this.data.form.specialty,
        price: this.data.form.price
      }

      if (this.data.editingId) {
        const res = await callFunction('adminCrud', {
          entity: 'doctors',
          action: 'update',
          id: this.data.editingId,
          data: payload
        })
        const r = res.result || {}
        if (!r.success) throw new Error(r.msg || '保存失败')
      } else {
        const res = await callFunction('adminCrud', {
          entity: 'doctors',
          action: 'create',
          data: payload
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
          const res = await callFunction('adminCrud', { entity: 'doctors', action: 'delete', id })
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
