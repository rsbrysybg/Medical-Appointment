const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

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

function pick(obj, keys) {
  const out = {}
  for (const k of keys) {
    if (obj[k] !== undefined) out[k] = obj[k]
  }
  return out
}

exports.main = async (event, context) => {
  const { entity, action } = event || {}
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const me = await getMeRole(openid)
  if (!me) return { success: false, msg: '未注册用户' }
  if (me.role !== 'admin') return { success: false, msg: '无权限' }

  if (!entity || !action) return { success: false, msg: 'entity/action is required' }

  try {
    if (entity === 'departments') {
      if (action === 'get') {
        const { id } = event
        if (!id) return { success: false, msg: 'id is required' }
        const res = await db.collection('departments').doc(id).get()
        return { success: true, data: res.data || null }
      }
      if (action === 'list') {
        const res = await db.collection('departments').orderBy('deptName', 'asc').get()
        return { success: true, data: res.data || [] }
      }
      if (action === 'create') {
        const data = pick(event.data || {}, ['deptName', 'desc', 'icon', 'location'])
        if (!data.deptName) return { success: false, msg: 'deptName is required' }
        const addRes = await db.collection('departments').add({ data })
        return { success: true, id: addRes._id }
      }
      if (action === 'update') {
        const { id } = event
        if (!id) return { success: false, msg: 'id is required' }
        const data = pick(event.data || {}, ['deptName', 'desc', 'icon', 'location'])
        await db.collection('departments').doc(id).update({ data })
        return { success: true }
      }
      if (action === 'delete') {
        const { id } = event
        if (!id) return { success: false, msg: 'id is required' }
        await db.collection('departments').doc(id).remove()
        return { success: true }
      }
    }

    if (entity === 'doctors') {
      if (action === 'get') {
        const { id } = event
        if (!id) return { success: false, msg: 'id is required' }
        const res = await db.collection('doctors').doc(id).get()
        return { success: true, data: res.data || null }
      }
      if (action === 'list') {
        const res = await db.collection('doctors').orderBy('name', 'asc').get()
        return { success: true, data: res.data || [] }
      }
      if (action === 'create') {
        const data = pick(event.data || {}, ['deptId', 'name', 'title', 'avatar', 'specialty', 'price'])
        if (!data.deptId) return { success: false, msg: 'deptId is required' }
        if (!data.name) return { success: false, msg: 'name is required' }
        if (data.price !== undefined) data.price = Number(data.price)
        const addRes = await db.collection('doctors').add({ data })
        return { success: true, id: addRes._id }
      }
      if (action === 'update') {
        const { id } = event
        if (!id) return { success: false, msg: 'id is required' }
        const data = pick(event.data || {}, ['deptId', 'name', 'title', 'avatar', 'specialty', 'price'])
        if (data.price !== undefined) data.price = Number(data.price)
        await db.collection('doctors').doc(id).update({ data })
        return { success: true }
      }
      if (action === 'delete') {
        const { id } = event
        if (!id) return { success: false, msg: 'id is required' }
        await db.collection('doctors').doc(id).remove()
        return { success: true }
      }
    }

    if (entity === 'schedules') {
      if (action === 'get') {
        const { id } = event
        if (!id) return { success: false, msg: 'id is required' }
        const res = await db.collection('schedules').doc(id).get()
        return { success: true, data: res.data || null }
      }
      if (action === 'list') {
        const where = event.where || {}
        let q = db.collection('schedules')
        if (where.doctorId) q = q.where({ doctorId: where.doctorId })
        if (where.date) q = q.where({ date: where.date })
        const res = await q.orderBy('date', 'asc').get()
        return { success: true, data: res.data || [] }
      }
      if (action === 'create') {
        const data = pick(event.data || {}, ['doctorId', 'deptId', 'date', 'timeRange', 'totalQuota', 'remainder'])
        if (!data.doctorId) return { success: false, msg: 'doctorId is required' }
        if (!data.deptId) return { success: false, msg: 'deptId is required' }
        if (!data.date) return { success: false, msg: 'date is required' }
        if (!data.timeRange) return { success: false, msg: 'timeRange is required' }
        data.totalQuota = Number(data.totalQuota || 0)
        data.remainder = Number(data.remainder || 0)

        if (data.remainder > data.totalQuota) return { success: false, msg: 'remainder cannot be greater than totalQuota' }

        const exist = await db
          .collection('schedules')
          .where({ doctorId: data.doctorId, date: data.date, timeRange: data.timeRange })
          .limit(1)
          .get()
        if (exist.data && exist.data.length > 0) {
          return { success: false, msg: '该医生该日期该时段已存在排班' }
        }

        const addRes = await db.collection('schedules').add({ data })
        return { success: true, id: addRes._id }
      }
      if (action === 'update') {
        const { id } = event
        if (!id) return { success: false, msg: 'id is required' }
        const data = pick(event.data || {}, ['doctorId', 'deptId', 'date', 'timeRange', 'totalQuota', 'remainder'])
        if (data.totalQuota !== undefined) data.totalQuota = Number(data.totalQuota)
        if (data.remainder !== undefined) data.remainder = Number(data.remainder)

        const patchDoctorId = data.doctorId
        const patchDate = data.date
        const patchTimeRange = data.timeRange

        if (patchDoctorId || patchDate || patchTimeRange) {
          const oldRes = await db.collection('schedules').doc(id).get()
          const old = oldRes.data
          if (!old) return { success: false, msg: 'schedule not found' }
          const doctorId = patchDoctorId || old.doctorId
          const date = patchDate || old.date
          const timeRange = patchTimeRange || old.timeRange
          const exist = await db
            .collection('schedules')
            .where({ doctorId, date, timeRange })
            .limit(1)
            .get()
          if (exist.data && exist.data.length > 0 && exist.data[0]._id !== id) {
            return { success: false, msg: '该医生该日期该时段已存在排班' }
          }
        }

        if (data.totalQuota !== undefined || data.remainder !== undefined) {
          const oldRes = await db.collection('schedules').doc(id).get()
          const old = oldRes.data
          if (!old) return { success: false, msg: 'schedule not found' }
          const totalQuota = data.totalQuota !== undefined ? data.totalQuota : Number(old.totalQuota || 0)
          const remainder = data.remainder !== undefined ? data.remainder : Number(old.remainder || 0)
          if (remainder > totalQuota) return { success: false, msg: 'remainder cannot be greater than totalQuota' }
        }

        await db.collection('schedules').doc(id).update({ data })
        return { success: true }
      }
      if (action === 'delete') {
        const { id } = event
        if (!id) return { success: false, msg: 'id is required' }
        await db.collection('schedules').doc(id).remove()
        return { success: true }
      }
    }

    if (entity === 'notices') {
      if (action === 'get') {
        const { id } = event
        if (!id) return { success: false, msg: 'id is required' }
        const res = await db.collection('notices').doc(id).get()
        return { success: true, data: res.data || null }
      }
      if (action === 'list') {
        let q = db.collection('notices')
        const where = event.where || {}
        if (where.enabled === true) q = q.where({ enabled: true })
        if (where.enabled === false) q = q.where({ enabled: false })
        const res = await q.orderBy('sort', 'desc').orderBy('createTime', 'desc').get()
        return { success: true, data: res.data || [] }
      }
      if (action === 'create') {
        const data = pick(event.data || {}, ['title', 'content', 'image', 'sort', 'enabled'])
        if (!data.title) return { success: false, msg: 'title is required' }
        if (data.sort !== undefined) data.sort = Number(data.sort)
        if (data.enabled === undefined) data.enabled = true
        data.createTime = db.serverDate()
        const addRes = await db.collection('notices').add({ data })
        return { success: true, id: addRes._id }
      }
      if (action === 'update') {
        const { id } = event
        if (!id) return { success: false, msg: 'id is required' }
        const data = pick(event.data || {}, ['title', 'content', 'image', 'sort', 'enabled'])
        if (data.sort !== undefined) data.sort = Number(data.sort)
        await db.collection('notices').doc(id).update({ data })
        return { success: true }
      }
      if (action === 'delete') {
        const { id } = event
        if (!id) return { success: false, msg: 'id is required' }
        await db.collection('notices').doc(id).remove()
        return { success: true }
      }
    }

    return { success: false, msg: 'unsupported entity/action' }
  } catch (e) {
    return { success: false, msg: e && e.message ? e.message : e.toString() }
  }
}
