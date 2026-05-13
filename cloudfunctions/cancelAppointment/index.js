const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

function toDateOnly(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function parseYmd(ymd) {
  const [y, m, d] = (ymd || '').split('-').map((x) => parseInt(x, 10))
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d)
}

exports.main = async (event, context) => {
  const { appointmentId } = event
  if (!appointmentId) return { success: false, msg: 'appointmentId is required' }

  const wxContext = cloud.getWXContext()
  const transaction = await db.startTransaction()

  try {
    const apptRes = await transaction.collection('appointments').doc(appointmentId).get()
    const appt = apptRes.data

    if (!appt) throw new Error('订单不存在')
    if (appt._openid !== wxContext.OPENID) throw new Error('无权限')
    if (appt.status !== 0) throw new Error('当前状态不可取消')

    const apptDate = parseYmd(appt.date)
    if (!apptDate) throw new Error('订单日期异常')

    const today = toDateOnly(new Date())
    const apptDay = toDateOnly(apptDate)

    if (apptDay <= today) {
      throw new Error('仅支持就诊日期前一天及更早取消')
    }

    await transaction.collection('appointments').doc(appointmentId).update({
      data: {
        status: 2,
        cancelTime: db.serverDate()
      }
    })

    await transaction.collection('schedules').doc(appt.scheduleId).update({
      data: {
        remainder: _.inc(1)
      }
    })

    await transaction.commit()
    return { success: true }
  } catch (e) {
    await transaction.rollback()
    return { success: false, msg: e && e.message ? e.message : e.toString() }
  }
}
