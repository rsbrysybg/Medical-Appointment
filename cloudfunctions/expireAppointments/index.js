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

function parseYmd(ymd) {
  const [y, m, d] = (ymd || '').split('-').map((x) => parseInt(x, 10))
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d)
}

function isExpired(appt, now) {
  const dt = parseYmd(appt.date)
  if (!dt) return false

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const day = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate())

  if (day.getTime() < today.getTime()) return true
  if (day.getTime() > today.getTime()) return false

  const h = now.getHours()
  if (appt.timeRange === '上午' && h >= 12) return true
  if (appt.timeRange === '下午' && h >= 17) return true
  return false
}

exports.main = async (event, context) => {
  const limit = Number((event && event.limit) || 50)
  const now = new Date()
  const todayStr = formatDate(now)

  try {
    const res = await db
      .collection('appointments')
      .where({
        status: 0,
        date: _.lte(todayStr)
      })
      .orderBy('date', 'asc')
      .orderBy('timeRange', 'asc')
      .limit(limit)
      .get()

    const list = res.data || []
    let expired = 0

    for (const item of list) {
      const tx = await db.startTransaction()
      try {
        const apptRes = await tx.collection('appointments').doc(item._id).get()
        const appt = apptRes.data
        if (!appt) {
          await tx.rollback()
          continue
        }

        if (appt.status !== 0) {
          await tx.rollback()
          continue
        }

        if (!isExpired(appt, now)) {
          await tx.rollback()
          continue
        }

        await tx.collection('appointments').doc(item._id).update({
          data: {
            status: 3,
            expireTime: db.serverDate()
          }
        })

        if (appt.scheduleId) {
          await tx.collection('schedules').doc(appt.scheduleId).update({
            data: {
              remainder: _.inc(1)
            }
          })
        }

        await tx.commit()
        expired++
      } catch (e) {
        await tx.rollback()
      }
    }

    return { success: true, scanned: list.length, expired }
  } catch (e) {
    return { success: false, msg: e && e.message ? e.message : e.toString() }
  }
}
