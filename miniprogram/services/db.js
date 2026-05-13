const db = wx.cloud.database()

module.exports = {
  db,
  _: db.command,
  $: db.command.aggregate
}
