const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { scheduleId, patientName, patientPhone } = event
  if (!scheduleId) return { success: false, msg: 'scheduleId is required' }
  if (!patientName) return { success: false, msg: 'patientName is required' }

  const wxContext = cloud.getWXContext()
  const transaction = await db.startTransaction()

  try {
    const scheduleRes = await transaction
      .collection('schedules')
      .where({ _id: scheduleId })
      .limit(1)
      .get()
    const schedule = (scheduleRes.data || [])[0]

    if (!schedule) {
      throw new Error('排班不存在或已被删除')
    }

    if (schedule.remainder <= 0) {
      throw new Error('号源已满')
    }

    const queueNumber = schedule.totalQuota - schedule.remainder + 1

    let doctor = null
    if (schedule.doctorId) {
      const doctorRes = await transaction
        .collection('doctors')
        .where({ _id: schedule.doctorId })
        .limit(1)
        .get()
      doctor = (doctorRes.data || [])[0] || null
    }

    let dept = null
    if (schedule.deptId) {
      const deptRes = await transaction
        .collection('departments')
        .where({ _id: schedule.deptId })
        .limit(1)
        .get()
      dept = (deptRes.data || [])[0] || null
    }

    await transaction.collection('schedules').doc(schedule._id).update({
      data: {
        remainder: _.inc(-1)
      }
    })

    const addRes = await transaction.collection('appointments').add({
      data: {
        _openid: wxContext.OPENID,
        scheduleId,
        doctorId: schedule.doctorId,
        doctorName: doctor && doctor.name,
        doctorTitle: doctor && doctor.title,
        deptId: schedule.deptId,
        deptName: dept && dept.deptName,
        date: schedule.date,
        timeRange: schedule.timeRange,
        price: doctor && doctor.price,
        patientName,
        patientPhone: patientPhone || '',
        queueNum: queueNumber,
        status: 0,
        createTime: db.serverDate()
      }
    })

    await transaction.commit()

    return {
      success: true,
      orderId: addRes._id,
      queueNum: queueNumber
    }
  } catch (e) {
    await transaction.rollback()
    return { success: false, msg: e && e.message ? e.message : e.toString() }
  }
}
