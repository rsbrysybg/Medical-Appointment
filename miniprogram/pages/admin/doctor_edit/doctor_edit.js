const { callFunction } = require('../../../services/cloud')

Page({
  data: {
    id: '',
    deptList: [],
    selectedDeptIndex: -1,
    loading: false,
    saving: false,
    form: {
      deptId: '',
      name: '',
      avatar: '',
      title: '',
      specialty: '',
      price: ''
    }
  },
  onLoad(query) {
    const { id } = query || {}
    if (id) this.setData({ id })
  },
  onShow() {
    this.loadDeps()
  },
  async loadDeps() {
    this.setData({ loading: true })
    try {
      const res = await callFunction('adminCrud', { entity: 'departments', action: 'list' })
      const r = res.result || {}
      if (!r.success) throw new Error(r.msg || '加载失败')
      const deptList = r.data || []
      this.setData({ deptList })

      if (this.data.id) {
        await this.loadDetail(this.data.id)
      }
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '加载科室失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },
  async loadDetail(id) {
    try {
      const res = await callFunction('adminCrud', { entity: 'doctors', action: 'get', id })
      const r = res.result || {}
      if (!r.success) throw new Error(r.msg || '加载失败')
      const item = r.data
      if (!item) throw new Error('医生不存在')

      const idx = (this.data.deptList || []).findIndex((d) => d._id === item.deptId)
      this.setData({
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
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '加载失败', icon: 'none' })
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

      if (this.data.id) {
        const res = await callFunction('adminCrud', { entity: 'doctors', action: 'update', id: this.data.id, data: payload })
        const r = res.result || {}
        if (!r.success) throw new Error(r.msg || '保存失败')
      } else {
        const res = await callFunction('adminCrud', { entity: 'doctors', action: 'create', data: payload })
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
