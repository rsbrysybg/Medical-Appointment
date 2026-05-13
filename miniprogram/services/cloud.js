async function callFunction(name, data) {
  try {
    wx.showLoading({ title: '加载中', mask: true })
    const res = await wx.cloud.callFunction({ name, data })
    return res
  } finally {
    wx.hideLoading()
  }
}

module.exports = {
  callFunction
}
