// Independent validation: uses only timetable and free-period data, never the text parser
export const overlap = (a, b) => a.from < b.to && b.from < a.to
export const clashes = (table, p) => {
  const others = table.filter(e => e.id !== p.id && overlap(e, p))
  return { Teacher: others.some(e => e.faculty === p.faculty), Class: others.some(e => e.cls === p.cls), Room: others.some(e => e.room === p.room) }
}
export function validate(state, entry, type, name, free) {
  const [a, b] = free, proposal = { ...entry, [type]: name }, reasons = []
  const h = n => (n > 12 ? n - 12 : n), who = type === 'room' && !name.startsWith('Lab') ? `Room ${name}` : name
  if (type === 'room' && entry.room.startsWith('Lab') && !name.startsWith('Lab')) reasons.push(`${who} is not a laboratory.`)
  else if (a > entry.from || b < entry.to) reasons.push(`${who} is only available from ${h(a)}–${h(b)}.`)
  if (state.blocks.some(x => x.type === type && x.name === name && overlap(x, entry))) reasons.push(`${who} has been reported unavailable.`)
  const checks = clashes(state.table, proposal)
  Object.entries(checks).forEach(([k, v]) => v && reasons.push(`${k} clash for ${who}.`))
  return { name, proposal, checks, reasons, valid: !reasons.length }
}
