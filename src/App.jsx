import { useEffect, useState } from 'react'
import { initial, report, decide, affected, slot } from './logic.js'
import { Timetable, Report, Solutions, Notices, History } from './components/Views.jsx'

const KEY = 'classrescue-v2'
const TABS = [['▦', 'Dashboard'], ['🗓', "Today's Timetable"], ['⚠', 'Report Disruption'], ['💡', 'Suggested Solutions'], ['📣', 'Student Notices'], ['🕘', 'Disruption History']]
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || initial() } catch { return initial() } }

export default function App() {
  const [state, setState] = useState(load), [tab, setTab] = useState('Dashboard'), [run, setRun] = useState(0)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage unavailable */ } }, [state])
  const onReport = text => { const r = report(state, text); if (r.state) setState(r.state); return r }
  const count = x => state.issues.filter(i => i.status === x).length
  const hit = state.table.filter(e => affected(state, e).length)
  const cards = [['Total classes today', state.table.length], ['Disruptions reported', state.history.length], ['Affected classes', hit.length], ['Resolved disruptions', count('approved')], ['Awaiting decision', count('pending')], ['Modified classes', state.table.filter(e => e.original).length]]
  const status = count('none') ? '⛔ Attention: a class has no valid solution' : count('pending') ? '⚠ Waiting for your approval' : hit.length ? '⚠ A class still needs attention' : '✓ No unresolved disruptions'
  const names = x => state.issues.filter(i => i.status === x).map(i => { const e = state.table.find(t => t.id === i.entryId); return `${e.cls} ${e.subject} (${slot(e)})` }).join(', ') || 'None'
  return <div className="app">
    <nav><h2>ClassRescue</h2>
      {TABS.map(([icon, t]) => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{icon} {t}</button>)}
      <button onClick={() => { if (window.confirm('Reset the demo? This clears all changes and history.')) { setState(initial()); setRun(run + 1); setTab('Dashboard') } }}>↺ Reset Demo</button></nav>
    <main key={run}><h1>{tab}</h1>
      {tab === 'Dashboard' && <>
        <div className="stats">{cards.map(([k, v]) => <div className="card" key={k}><strong>{v}</strong>{k}</div>)}</div>
        <div className="card"><h3>{status}</h3><p>Latest disruption: {state.history[0]?.message || 'None'}<br />Pending suggestions: {names('pending')}<br />Resolved: {names('approved')}</p>
          {count('pending') > 0 && <button onClick={() => setTab('Suggested Solutions')}>Review suggestions</button>}</div>
        <Report onReport={onReport} /><Timetable state={state} /></>}
      {tab === "Today's Timetable" && <Timetable state={state} />}
      {tab === 'Report Disruption' && <><Report onReport={onReport} /><button onClick={() => setTab('Suggested Solutions')}>View suggested solutions</button></>}
      {tab === 'Suggested Solutions' && <Solutions state={state} onDecide={(id, c) => setState(s => decide(s, id, c))} />}
      {tab === 'Disruption History' && <History state={state} />}
      {tab === 'Student Notices' && <Notices state={state} onRegen={id => setState(s => ({ ...s, notices: s.notices.map(n => n.id === id ? { ...n, v: n.v + 1 } : n) }))} />}
    </main></div>
}
