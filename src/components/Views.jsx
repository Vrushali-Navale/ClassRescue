import { useState } from 'react'
import { candidates, affected, noticeText, slot, label, STATUS } from '../logic.js'

export function Timetable({ state }) {
  return <div className="card scroll"><table>
    <thead><tr>{['Time', 'Class', 'Subject', 'Faculty', 'Room', 'Status'].map(x => <th key={x}>{x}</th>)}</tr></thead>
    <tbody>{state.table.map(e => {
      const open = affected(state, e), none = open.some(i => i.status === 'none')
      const cell = k => e.original && e.original[k] !== e[k] ? <><s>{e.original[k]}</s> <b>{e[k]}</b></> : e[k]
      const status = none ? '⛔ No solution' : open.some(i => i.status === 'pending') ? '⚠ Affected, change pending' : open.length ? '⚠ Affected' : e.original ? '✓ Modified' : 'Scheduled'
      return <tr key={e.id} className={none ? 'none' : open.length ? 'bad' : e.original ? 'good' : ''}>
        <td>{slot(e)}</td><td>{e.cls}</td><td>{e.subject}</td><td>{cell('faculty')}</td><td>{cell('room')}</td><td>{status}</td></tr>
    })}</tbody></table></div>
}

export function Report({ onReport }) {
  const [text, setText] = useState(''), [reply, setReply] = useState(null)
  const send = () => { const r = onReport(text); setReply(r); if (!r.error) setText('') }
  return <div className="card">
    <h2><label htmlFor="msg">What went wrong today?</label></h2>
    <div className="row"><input id="msg" value={text} placeholder="Example: Patil sir is on leave after 11" onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} />
      <button onClick={send}>Analyze & Rescue Timetable</button></div>
    <div className="row">{['Patil sir is on leave after 11', 'Lab 2 PCs are down today'].map(x => <button className="ghost" key={x} onClick={() => setText(x)}>{x}</button>)}</div>
    {reply && <p role="status" className={reply.error ? 'msg bad' : 'msg good'}>{reply.error || reply.message}</p>}
  </div>
}

export function Solutions({ state, onDecide }) {
  if (!state.issues.length) return <p className="card">No suggestions yet. Report a disruption first.</p>
  return [...state.issues].reverse().map(i => {
    const e = state.table.find(x => x.id === i.entryId), all = candidates(state, i)
    return <div className="card" key={i.id}>
      <h3>{e.cls} {e.subject}, {slot(e)}</h3><p>{label(i)} is unavailable. Status: <b>{STATUS[i.status]}</b></p>
      {i.status === 'approved' && <p className="msg good">{i.choice} assigned.</p>}
      {i.status === 'rejected' && <p className="msg bad">Timetable unchanged. Report it again to reopen.</p>}
      {i.status === 'none' && <div className="msg none"><b>NO VALID SOLUTION FOUND</b><p>No suitable {i.type === 'faculty' ? 'teacher' : e.room.startsWith('Lab') ? 'laboratory' : 'room'} is available during {slot(e)}. {all.flatMap(c => c.reasons).join(' ')}</p></div>}
      {i.status === 'pending' && all.filter(c => c.valid).map((o, n) => <div className="option" key={o.name}>
        <b>{n ? 'Alternative' : 'Suggested replacement'}</b>
        <div className="scroll"><table><thead><tr><th>Field</th><th>Original</th><th>Proposed</th></tr></thead>
          <tbody>{[['Class', 'cls'], ['Subject', 'subject'], ['Time'], ['Faculty', 'faculty'], ['Room', 'room']].map(([t, k]) => <tr key={t}><td>{t}</td><td>{k ? e[k] : slot(e)}</td><td>{k ? o.proposal[k] : slot(e)}</td></tr>)}</tbody></table></div>
        <p>{o.name} is available during {slot(e)} according to the free-period data. {i.type === 'faculty' ? `Room ${e.room} remains unchanged and no other class occupies it then.` : 'The faculty remains unchanged.'}</p>
        <p>{Object.entries(o.checks).map(([k, v]) => <span key={k} className="chip">{v ? '✗' : '✓'} No {k.toLowerCase()} clash</span>)}</p>
        <div className="row"><button onClick={() => onDecide(i.id, o.name)}>Approve & Apply Change</button><button className="ghost" onClick={() => onDecide(i.id)}>Reject Suggestion</button></div>
      </div>)}
      {i.status === 'pending' && all.some(c => !c.valid) && <p><small>Not eligible: {all.flatMap(c => c.reasons).join(' ')}</small></p>}
    </div>
  })
}

export function History({ state }) {
  if (!state.history.length) return <p className="card">Nothing reported today.</p>
  return state.history.map(x => <div className="card" key={x.key}>
    <h3>“{x.text}”</h3><p>{x.message}<br /><small>Resource: {x.resource}. Reported {x.at}</small></p>
    {state.issues.filter(i => x.ids.includes(i.id)).map(i => {
      const e = state.table.find(t => t.id === i.entryId), best = i.choice || candidates(state, i).find(c => c.valid)?.name
      return <p key={i.id}>{e.cls} {e.subject}. Suggested: {i.status === 'none' ? 'none' : best || 'none'}. Status: <b>{STATUS[i.status]}</b>. Result: {i.status === 'approved' ? `${i.choice} assigned` : 'timetable unchanged'}.</p>
    })}
    {!x.ids.length && <p>Result: no class affected.</p>}
  </div>)
}

export function Notices({ state, onRegen }) {
  const [copied, setCopied] = useState('')
  const list = state.notices.filter(n => !affected(state, state.table.find(e => e.id === n.entryId)).length)
  if (!list.length) return <p className="card">Notices appear here after you approve a change.</p>
  const copy = async (id, text) => {
    try { await navigator.clipboard.writeText(text); setCopied(id) } catch { setCopied('fail' + id) }
  }
  return list.map(n => <div className="card" key={n.id}>
    <p className="notice">{noticeText(state, n)}</p>
    <div className="row"><button onClick={() => copy(n.id, noticeText(state, n))}>{copied === n.id ? 'Copied' : 'Copy Notice'}</button>
      <button className="ghost" onClick={() => { onRegen(n.id); setCopied('') }}>Regenerate Notice</button></div>
    {copied === 'fail' + n.id && <p>Copy was blocked. Select the text and copy it manually.</p>}
  </div>)
}
