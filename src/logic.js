import { overlap, validate } from './validation.js'
export const TABLE = [
  ['1', 10, 11, 'SY-A', 'DSA', 'Patil', '301'],
  ['2', 11, 12, 'SY-A', 'DBMS Lab', 'Kulkarni', 'Lab 2'],
  ['3', 11, 12, 'SY-B', 'DSA', 'Patil', '302'],
  ['4', 12, 13, 'SY-B', 'Maths', 'Joshi', '302'],
].map(([id, from, to, cls, subject, faculty, room]) => ({ id, from, to, cls, subject, faculty, room }))

export const FREE = {
  faculty: { Joshi: [10, 12], Deshmukh: [11, 13], Kulkarni: [12, 13] },
  room: { '303': [10, 13], 'Lab 1': [12, 13] },
}

export const h = n => (n > 12 ? n - 12 : n)
export const slot = e => `${h(e.from)}–${h(e.to)}`
export const label = i => (i.type === 'room' ? (i.name.startsWith('Lab') ? i.name : `Room ${i.name}`) : i.name)
const to24 = n => (+n < 8 ? +n + 12 : +n)

export function parse(text) {
  const t = text.toLowerCase().replace(/[’]/g, "'")
  const found = []
  for (const n of ['Patil', 'Kulkarni', 'Joshi', 'Deshmukh'])
    if (new RegExp(`\\b${n.toLowerCase()}\\b`).test(t)) found.push({ type: 'faculty', name: n })
  for (const m of t.matchAll(/\blab\s*-?\s*([12])\b/g)) found.push({ type: 'room', name: `Lab ${m[1]}` })
  for (const m of t.matchAll(/\b(?:room\s*)?(30[1-3])\b/g)) found.push({ type: 'room', name: m[1] })
  if (found.length !== 1) return { error: found.length ? 'Please report one teacher or room at a time.' : 'Which teacher or room is unavailable? For example: "Patil sir is on leave after 11".' }
  if (!/leave|absent|unavailable|not (be )?(available|coming|working)|won't|cannot|can't|sick|down|broken|closed|maintenance|out of (order|service)|fail/.test(t))
    return { error: `What happened to ${found[0].name}? Say for example "on leave", "absent" or "down".` }

  const time = t.replace(/\b(lab\s*-?\s*[12]|(room\s*)?30[1-3])\b/g, '')
  const range = time.match(/\b(\d{1,2})\s*(?:-|–|to|till|until)\s*(\d{1,2})\b/)
  const after = time.match(/\b(?:after|post|from|since)\s*(\d{1,2})\b|\b(\d{1,2})\s*(?:am\s*)?onwards?\b/)
  const before = time.match(/\b(?:before|till|until)\s*(\d{1,2})\b/)
  const at = time.match(/\bat\s*(\d{1,2})\b/)
  let from = 10, to = 13
  if (range) { from = to24(range[1]); to = to24(range[2]) }
  else if (after) from = to24(after[1] || after[2])
  else if (before) to = to24(before[1])
  else if (at) { from = to24(at[1]); to = from + 1 }
  else if (!/today|whole day|all day|full day/.test(t)) return { error: `From what time is ${found[0].name} unavailable? For example "after 11" or "today".` }
  if (from >= to) return { error: 'That time range is not clear. Try "11 to 12".' }
  return { ...found[0], from, to }
}

export const candidates = (state, issue) => {
  const entry = state.table.find(e => e.id === issue.entryId)
  const load = n => state.table.filter(e => e.faculty === n).length
  return Object.entries(FREE[issue.type]).map(([name, free]) => validate(state, entry, issue.type, name, free))
    .sort((a, b) => issue.type === 'faculty' ? load(a.name) - load(b.name) : 0)
}
export const solutions = (state, issue) => candidates(state, issue).filter(c => c.valid)
const settle = state => ({ ...state, issues: state.issues.map(i => i.status === 'pending' && !solutions(state, i).length ? { ...i, status: 'none' } : i) })

export const initial = () => ({ table: TABLE, blocks: [], issues: [], history: [], notices: [] })

export function report(state, text) {
  const r = parse(text)
  if (r.error) return r
  const key = [r.type, r.name, r.from, r.to].join('|')
  const old = state.history.find(x => x.key === key)
  if (old) {
    const reopened = state.issues.some(i => old.ids.includes(i.id) && i.status === 'rejected')
    const issues = state.issues.map(i => old.ids.includes(i.id) && i.status === 'rejected' ? { ...i, status: 'pending' } : i)
    return { message: reopened ? 'Already recorded. The rejected suggestion is open for review again.' : 'This disruption is already recorded, so no duplicate was added. See Disruption History.', state: settle({ ...state, issues }) }
  }
  const hit = state.table.filter(e => e[r.type] === r.name && overlap(e, r))
  const open = e => state.issues.find(i => i.entryId === e.id && i.type === r.type && i.name === r.name && i.status !== 'approved')
  const issues = hit.filter(e => !open(e)).map(e => ({ id: `${Date.now()}-${e.id}`, entryId: e.id, type: r.type, name: r.name, status: 'pending' }))
  const ids = [...hit.map(e => open(e)?.id).filter(Boolean), ...issues.map(i => i.id)]
  const category = r.type === 'faculty' ? 'Faculty unavailable' : /pc|computer|equipment|down|broken|fail/i.test(text) ? (r.name.startsWith('Lab') ? 'Laboratory equipment failure' : 'Room equipment failure') : 'Room unavailable'
  const message = `${category}: ${label(r)}, ${h(r.from)}–${h(r.to)}. ${hit.length ? 'Affected: ' + hit.map(e => `${e.cls} ${e.subject} (${slot(e)})`).join(', ') : 'No classes affected.'}`
  const record = { key, ids, text, message, resource: label(r), at: new Date().toLocaleString('en-IN') }
  return { message, state: settle({ ...state, blocks: [...state.blocks, r], issues: [...state.issues, ...issues], history: [record, ...state.history] }) }
}

export function decide(state, id, choice) {
  const issue = state.issues.find(i => i.id === id)
  if (issue?.status !== 'pending') return state // blocks double approval
  let { table, notices } = state
  if (choice) {
    const option = solutions(state, issue).find(o => o.name === choice)
    if (!option) return state
    table = table.map(e => e.id === issue.entryId ? { ...option.proposal, original: e.original || e } : e)
    notices = [{ id, entryId: issue.entryId, v: 0 }, ...notices.filter(n => n.entryId !== issue.entryId)]
  }
  return settle({ ...state, table, notices, issues: state.issues.map(i => i.id === id ? { ...i, status: choice ? 'approved' : 'rejected', choice } : i) })
}

export const affected = (state, e) => state.issues.filter(i => i.entryId === e.id && i.status !== 'approved' && e[i.type] === i.name)
export const STATUS = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected', none: 'No Valid Solution Found' }
const clock = n => `${h(n)}:00 ${n >= 12 ? 'PM' : 'AM'}`

export function noticeText(state, n) {
  const e = state.table.find(x => x.id === n.entryId), o = e.original
  const who = o.faculty !== e.faculty ? `will now be conducted by ${e.faculty} sir instead of ${o.faculty} sir` : `will be conducted by ${e.faculty} sir`
  const room = o.room !== e.room ? `The room changes from ${o.room} to ${e.room}.` : `Room ${e.room} remains unchanged.`.replace('Room Lab', 'Lab')
  const time = `from ${clock(e.from)} to ${clock(e.to)}`
  return [
    `NOTICE: ${e.cls} students, your ${e.subject} lecture scheduled ${time} ${who}. ${room}`,
    `Dear ${e.cls} students, please note that today's ${e.subject} session ${time} ${who}. ${room}`,
    `${e.cls} timetable update\n${e.subject}, ${time}\nIt ${who}.\n${room}`,
  ][n.v % 3]
}
