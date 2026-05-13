Component({
  data: {
    role: 'user',
    tabs: [],
    selected: 0
  },
  lifetimes: {
    attached() {
      this.refresh()
    }
  },
  pageLifetimes: {
    show() {
      this.refresh()
    }
  },
  methods: {
    buildTabs(role) {
      const tabs = [
        { pagePath: '/pages/index/index', text: '首页' }
      ]
      tabs.push({ pagePath: '/pages/user/home/home', text: '我的' })
      return tabs
    },
    async refresh() {
      const app = getApp()
      let role = 'user'
      try {
        if (app && typeof app.getUserProfile === 'function') {
          const u = await app.getUserProfile(false)
          role = (u && u.role) || 'user'
        }
      } catch (e) {
        role = 'user'
      }

      const tabs = this.buildTabs(role)
      const pages = getCurrentPages()
      const current = pages && pages.length > 0 ? `/${pages[pages.length - 1].route}` : '/pages/index/index'
      const selected = Math.max(0, tabs.findIndex((t) => t.pagePath === current))
      this.setData({ role, tabs, selected })
    },
    onSwitch(e) {
      const path = e.currentTarget.dataset.path
      if (!path) return
      wx.switchTab({ url: path })
    }
  }
})
