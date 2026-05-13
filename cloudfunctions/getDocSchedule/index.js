const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`
}

function formatDate(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

exports.main = async (event, context) => {
  const { doctorId, days = 7 } = event
  if (!doctorId) {
    return { success: false, msg: 'doctorId is required' }
  }

  const now = new Date()
  const dateList = []
  for (let i = 0; i < days; i++) {
    const d = new Date(now)
    d.setDate(now.getDate() + i)
    dateList.push(formatDate(d))
  }

  const res = await db
    .collection('schedules')
    .where({
      doctorId,
      date: _.in(dateList)
    })
    .orderBy('date', 'asc')
    .get()

  const byDate = {}
  for (const item of res.data || []) {
    if (!byDate[item.date]) byDate[item.date] = []
    byDate[item.date].push(item)
  }

  return {
    success: true,
    dateList,
    schedules: res.data || [],
    byDate
  }
}
