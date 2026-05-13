const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`
}

function formatDate(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

async function countOf(collectionName) {
  const res = await db.collection(collectionName).count()
  return res.total || 0
}

function chunkArray(arr, size) {
  const out = []
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
  return out
}

async function addMany(collectionName, items, batchSize = 20) {
  const chunks = chunkArray(items || [], batchSize)
  for (const chunk of chunks) {
    await Promise.all(chunk.map((it) => db.collection(collectionName).add({ data: it })))
  }
}

async function ensureDepartments() {
  const total = await countOf('departments')
  if (total > 0) return { created: 0 }

  const items = [
    {
      deptName: '心内科',
      desc: '心血管常见病诊疗',
      icon: '',
      location: '门诊楼3层',
      isHot: true
    },
    {
      deptName: '骨科',
      desc: '骨关节、运动损伤',
      icon: '',
      location: '门诊楼2层',
      isHot: true
    },
    {
      deptName: '儿科',
      desc: '儿童常见病、发热咳嗽',
      icon: '',
      location: '门诊楼1层',
      isHot: true
    },
    {
      deptName: '皮肤科',
      desc: '皮炎、湿疹、痤疮等',
      icon: '',
      location: '门诊楼2层',
      isHot: false
    },
    {
      deptName: '口腔科',
      desc: '牙体牙髓、洁牙、拔牙',
      icon: '',
      location: '门诊楼1层',
      isHot: false
    }
  ]

  await addMany('departments', items, 20)

  return { created: items.length }
}

async function ensureDoctors() {
  const total = await countOf('doctors')
  if (total > 0) return { created: 0 }

  const deptRes = await db.collection('departments').get()
  const depts = deptRes.data || []
  const deptByName = {}
  for (const d of depts) {
    if (d && d.deptName) deptByName[d.deptName] = d
  }

  const items = [
    {
      deptName: '心内科',
      name: '张医生',
      title: '主任医师',
      avatar:
        'cloud://cloud1-8gsaud1f4847d097.636c-cloud1-8gsaud1f4847d097-1390146053/doctors/1767177336138_625.png',
      specialty: '高血压、冠心病、心律失常',
      price: 30
    },
    {
      deptName: '心内科',
      name: '李医生',
      title: '主治医师',
      avatar:
        'cloud://cloud1-8gsaud1f4847d097.636c-cloud1-8gsaud1f4847d097-1390146053/doctors/ScreenShot_2025-12-31_183432_832.png',
      specialty: '心电图解读、胸闷胸痛评估',
      price: 20
    },
    {
      deptName: '骨科',
      name: '王医生',
      title: '主任医师',
      avatar:
        'cloud://cloud1-8gsaud1f4847d097.636c-cloud1-8gsaud1f4847d097-1390146053/doctors/ScreenShot_2025-12-31_183437_668.png',
      specialty: '腰椎颈椎、骨折康复',
      price: 30
    },
    {
      deptName: '儿科',
      name: '陈医生',
      title: '主治医师',
      avatar:
        'cloud://cloud1-8gsaud1f4847d097.636c-cloud1-8gsaud1f4847d097-1390146053/doctors/ScreenShot_2025-12-31_183444_145.png',
      specialty: '儿童呼吸道感染、过敏性鼻炎',
      price: 20
    },
    {
      deptName: '皮肤科',
      name: '赵医生',
      title: '主治医师',
      avatar:
        'cloud://cloud1-8gsaud1f4847d097.636c-cloud1-8gsaud1f4847d097-1390146053/doctors/ScreenShot_2025-12-31_183448_660.png',
      specialty: '痤疮、荨麻疹、湿疹',
      price: 20
    },
    {
      deptName: '口腔科',
      name: '周医生',
      title: '主任医师',
      avatar: '',
      specialty: '牙周治疗、种植修复',
      price: 30
    }
  ]

  let created = 0
  const toCreate = []
  for (const it of items) {
    const dept = deptByName[it.deptName]
    if (!dept || !dept._id) continue

    toCreate.push({
      deptId: dept._id,
      name: it.name,
      title: it.title,
      avatar: it.avatar,
      specialty: it.specialty,
      price: it.price
    })
  }

  await addMany('doctors', toCreate, 20)
  created = toCreate.length

  return { created }
}

async function ensureSchedules() {
  const total = await countOf('schedules')
  if (total > 0) return { created: 0 }

  const doctorRes = await db.collection('doctors').get()
  const doctors = (doctorRes.data || []).slice(0, 5)

  const now = new Date()
  const days = 3
  const timeRanges = ['上午', '下午']

  const items = []
  for (const doc of doctors) {
    if (!doc || !doc._id || !doc.deptId) continue

    for (let i = 0; i < days; i++) {
      const d = new Date(now)
      d.setDate(now.getDate() + i)
      const date = formatDate(d)

      for (const tr of timeRanges) {
        items.push({
          doctorId: doc._id,
          deptId: doc.deptId,
          date,
          timeRange: tr,
          totalQuota: 10,
          remainder: 10
        })
      }
    }
  }

  await addMany('schedules', items, 20)
  const created = items.length

  return { created }
}

async function ensureNotices() {
  const total = await countOf('notices')
  if (total > 0) return { created: 0 }

  const items = [
    {
      title: '春节门诊安排通知',
      content: '春节期间门诊时间有所调整，请提前预约并关注各科室排班。',
      sort: 100,
      enabled: true
    },
    {
      title: '线上挂号须知',
      content: '请实名填写就诊人信息；如需取消请在就诊时段开始前操作。',
      sort: 90,
      enabled: true
    },
    {
      title: '体检中心服务公告',
      content: '体检中心工作时间：周一至周六 08:00-11:30，节假日另行通知。',
      sort: 80,
      enabled: true
    },
    {
      title: '发热门诊提示',
      content: '发热/咳嗽等症状请优先前往发热门诊，并全程佩戴口罩。',
      sort: 70,
      enabled: true
    }
  ]

  await addMany(
    'notices',
    items.map((it) => ({
      ...it,
      createTime: db.serverDate()
    })),
    20
  )

  return { created: items.length }
}

exports.main = async (event, context) => {
  try {
    const dep = await ensureDepartments()
    const doc = await ensureDoctors()
    const sch = await ensureSchedules()
    const notice = await ensureNotices()

    return {
      success: true,
      created: {
        departments: dep.created,
        doctors: doc.created,
        schedules: sch.created,
        notices: notice.created
      }
    }
  } catch (e) {
    return { success: false, msg: e && e.message ? e.message : e.toString() }
  }
}
