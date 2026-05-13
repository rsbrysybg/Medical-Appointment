const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

async function getMeRole(openid) {
  const res = await db.collection('users').where({ openid }).limit(1).get()
  const u = res.data && res.data[0]
  if (!u) return null
  return {
    role: u.role || 'user',
    doctorId: u.doctorId || '',
    userId: u._id
  }
}

exports.main = async (event, context) => {
  const { appointmentId, status } = event || {}
  if (!appointmentId) return { success: false, msg: 'appointmentId is required' }
  if (status !== 1 && status !== 2) return { success: false, msg: 'status must be 1 or 2' }

  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const me = await getMeRole(openid)
  if (!me) return { success: false, msg: '未注册用户' }
  if (me.role !== 'doctor' && me.role !== 'admin') return { success: false, msg: '无权限' }

  const tx = await db.startTransaction()
  try {
    const apptRes = await tx.collection('appointments').doc(appointmentId).get()
    const appt = apptRes.data
    if (!appt) throw new Error('订单不存在')

    if (me.role === 'doctor') {
      if (!me.doctorId) throw new Error('未绑定医生')
      if (appt.doctorId !== me.doctorId) throw new Error('无权限')
    }

    if (appt.status !== 0) throw new Error('当前状态不可修改')

    if (status === 1) {
      await tx.collection('appointments').doc(appointmentId).update({
        data: {
          status: 1,
          finishTime: db.serverDate()
        }
      })
    }

    if (status === 2) {
      await tx.collection('appointments').doc(appointmentId).update({
        data: {
          status: 2,
          cancelTime: db.serverDate()
        }
      })

      if (appt.scheduleId) {
        await tx.collection('schedules').doc(appt.scheduleId).update({
          data: {
            remainder: _.inc(1)
          }
        })
      }
    }

    await tx.commit()
    return { success: true }
  } catch (e) {
    await tx.rollback()
    return { success: false, msg: e && e.message ? e.message : e.toString() }
  }
}
