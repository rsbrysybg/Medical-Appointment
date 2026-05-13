const { callFunction } = require('../../../services/cloud')

Page({
  data: {
    id: '',
    form: {
      title: '',
      content: '',
      image: '',
      sort: '100',
      enabled: true
    },
    saving: false
  },
  onLoad(query) {
    const { id } = query || {}
    if (id) {
      this.setData({ id })
      this.loadDetail(id)
    }
  },
  async loadDetail(id) {
    try {
      const res = await callFunction('adminCrud', { entity: 'notices', action: 'get', id })
      const r = res.result || {}
      if (!r.success) throw new Error(r.msg || '加载失败')
      const data = r.data || {}
      this.setData({
        form: {
          title: data.title || '',
          content: data.content || '',
          image: data.image || '',
          sort: data.sort === undefined ? '100' : String(data.sort),
          enabled: data.enabled !== false
        }
      })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '加载失败', icon: 'none' })
    }
  },
  onInput(e) {
    const { k } = e.currentTarget.dataset
    const v = (e.detail && e.detail.value) || ''
    this.setData({ [`form.${k}`]: v })
  },
  onToggleEnabled(e) {
    const v = !!(e.detail && e.detail.value)
    this.setData({ 'form.enabled': v })
  },
  async onPickImage() {
    try {
      const r = await wx.chooseMedia({ count: 1, mediaType: ['image'] })
      const f = r && r.tempFiles && r.tempFiles[0]
      const tempFilePath = f && f.tempFilePath
      if (!tempFilePath) return

      wx.showLoading({ title: '上传中', mask: true })
      const up = await wx.cloud.uploadFile({
        cloudPath: `notices/${Date.now()}_${Math.floor(Math.random() * 10000)}.png`,
        filePath: tempFilePath
      })
      this.setData({ 'form.image': (up && up.fileID) || '' })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '选择/上传失败', icon: 'none' })
    } finally {
      wx.hideLoading()
    }
  },
  onClearImage() {
    this.setData({ 'form.image': '' })
  },
  async onSave() {
    if (this.data.saving) return
    const title = (this.data.form.title || '').trim()
    if (!title) {
      wx.showToast({ title: '请输入标题', icon: 'none' })
      return
    }

    this.setData({ saving: true })
    try {
      const payload = {
        title,
        content: this.data.form.content,
        image: this.data.form.image,
        sort: this.data.form.sort,
        enabled: this.data.form.enabled
      }

      if (this.data.id) {
        const res = await callFunction('adminCrud', {
          entity: 'notices',
          action: 'update',
          id: this.data.id,
          data: payload
        })
        const r = res.result || {}
        if (!r.success) throw new Error(r.msg || '保存失败')
      } else {
        const res = await callFunction('adminCrud', {
          entity: 'notices',
          action: 'create',
          data: payload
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
