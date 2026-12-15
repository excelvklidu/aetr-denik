// AETR Deník v2.0 – hlídání limitů podle zápisů, vzhled „Tachograf“
import { useState, useEffect, useRef } from 'react'

// ─── TACHOGRAPH SVG ICONS (EU Reg. 561/2006) ─────────────────────────────────
function IconDrive({ size=20, color='currentColor' }) {
  // Tachograf – řízení: kruh, vodorovná osa, malý kroužek uprostřed
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2.6" />
      <line x1="3" y1="12" x2="9.4" y2="12" />
      <line x1="14.6" y1="12" x2="21" y2="12" />
    </svg>
  )
}

function IconWork({ size=20, color='currentColor' }) {
  // Two crossed hammers: diagonal handles with perpendicular heads
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <line x1="4" y1="20" x2="15.5" y2="8.5" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="20" y1="20" x2="8.5" y2="8.5" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="13" y1="4" x2="20" y2="11" strokeWidth="4" strokeLinecap="butt" />
      <line x1="4" y1="11" x2="11" y2="4" strokeWidth="4" strokeLinecap="butt" />
    </svg>
  )
}

function IconRest({ size=20, color='currentColor' }) {
  // Tachograf – přestávka / odpočinek: postel
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true">
      <polyline points="3,5 3,19" />
      <polyline points="3,13 21,13 21,19" />
    </svg>
  )
}

function IconPOA({ size=20, color='currentColor' }) {
  // Square with diagonal line (like the image)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round">
      <rect x="3" y="3" width="18" height="18" rx="1" />
      <line x1="3" y1="21" x2="21" y2="3" />
    </svg>
  )
}

function IconFuel({ size=20, color='currentColor' }) {
  // Fuel pump: body with display window, hose and nozzle
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 21 V5 A2 2 0 0 1 6 3 H12 A2 2 0 0 1 14 5 V21" />
      <line x1="2.5" y1="21" x2="15.5" y2="21" />
      <rect x="6.5" y="6" width="5" height="4" rx="0.5" fill={color} stroke="none" />
      <path d="M14 12 H16 A1.5 1.5 0 0 1 17.5 13.5 V17 A1.75 1.75 0 0 0 21 17 V9 L18 6" />
    </svg>
  )
}

// SVG icon component lookup
const TACHO_ICON = {
  drive:     (s,c) => <IconDrive size={s} color={c} />,
  break:     (s,c) => <IconRest size={s} color={c} />,
  rest:      (s,c) => <IconRest size={s} color={c} />,
  available: (s,c) => <IconPOA size={s} color={c} />,
  load:      (s,c) => <IconWork size={s} color={c} />,
  unload:    (s,c) => <IconWork size={s} color={c} />,
  fuel:      (s,c) => <IconFuel size={s} color={c} />,
  other:     (s,c) => <IconWork size={s} color={c} />,
  vehicle:   (s,c) => <IconPOA size={s} color={c} />,
  sick:      (s,c) => <span style={{fontSize:s*0.8, color:c, width:s, textAlign:'center', display:'inline-block', lineHeight:1}}>✕</span>,
  vacation:  (s,c) => <span style={{fontSize:s*0.8, color:c, width:s, textAlign:'center', display:'inline-block', lineHeight:1}}>○</span>,
}

// ─── CONSTANTS ───────────────────────────────────────────────────────────────
const ACT = {
  drive:    { label: 'Řízení',            color: '#4DA3FF', tacho: true  },
  break:    { label: 'Přestávka',         color: '#F59E0B', tacho: true  },
  rest:     { label: 'Odpočinek',         color: '#10B981', tacho: true  },
  available:{ label: 'Dostupnost (POA)',  color: '#64748B', tacho: true  },
  load:     { label: 'Nakládka',          color: '#8B5CF6', tacho: true  },
  unload:   { label: 'Vykládka',          color: '#EC4899', tacho: true  },
  fuel:     { label: 'Tankování',         color: '#F97316', tacho: true  },
  other:    { label: 'Jiná práce',        color: '#6B7280', tacho: true  },
  vehicle:  { label: 'Přepřah',           color: '#A78BFA', tacho: true  },
  sick:     { label: 'Nemoc/NV',          color: '#EF4444', tacho: false },
  vacation: { label: 'Dovolená',          color: '#06B6D4', tacho: false },
}

const DAYS_CS = ['Ne','Po','Út','St','Čt','Pá','So']
const MONTHS_NOM_CS = ['leden','únor','březen','duben','květen','červen','červenec','srpen','září','říjen','listopad','prosinec']
const MONTHS_CS = ['ledna','února','března','dubna','května','června','července','srpna','září','října','listopadu','prosince']
const LS_KEY = 'aetr_shifts'

function toMin(h, m) { return h * 60 + m }
function fmtDur(mins) {
  if (mins < 0) mins = 0
  return `${Math.floor(mins/60)}h ${mins%60}m`
}
function fmtTime(mins) {
  return `${String(Math.floor(mins/60)).padStart(2,'0')}:${String(mins%60).padStart(2,'0')}`
}
function dateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}
function parseDate(s) {
  const [y,m,d] = s.split('-').map(Number)
  return new Date(y, m-1, d)
}

function loadFromLS() {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}') } catch { return {} }
}
function saveToLS(shifts) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(shifts)) } catch {}
}

function calcShiftMetrics(acts) {
  let drive=0, work=0, rest=0, pause=0, poa=0
  for (const a of acts) {
    const dur = a.end - a.start
    if (a.type === 'drive') { drive += dur; work += dur }
    else if (['load','unload','fuel','other'].includes(a.type)) work += dur
    else if (['available','vehicle'].includes(a.type)) poa += dur
    else if (a.type === 'break') pause += dur
    else if (a.type === 'rest') rest += dur
  }
  return { drive, work, rest, pause, poa }
}

// AETR calculation over last 7 days
function calcAETR(shifts7) {
  let weekDrive = 0, weekWork = 0
  let lastRestDur = 0
  let contDrive = 0, contDriveMax = 0
  let splitBreakParts = []

  for (const shift of shifts7) {
    const acts = (shift.activities || []).sort((a,b) => a.start - b.start)
    for (const a of acts) {
      const dur = a.end - a.start
      if (a.type === 'drive') {
        weekDrive += dur; weekWork += dur; contDrive += dur
        if (contDrive > contDriveMax) contDriveMax = contDrive
        splitBreakParts = []
      } else if (['load','unload','fuel','other','vehicle'].includes(a.type)) {
        weekWork += dur
      } else if (a.type === 'break') {
        splitBreakParts.push(dur)
        const total = splitBreakParts.reduce((s,x)=>s+x,0)
        if (dur >= 45 || total >= 45 || (splitBreakParts.length === 2 && splitBreakParts[0] >= 15 && splitBreakParts[1] >= 30)) {
          contDrive = 0; splitBreakParts = []
        }
      } else if (a.type === 'rest') {
        lastRestDur = dur
        contDrive = 0; splitBreakParts = []
      }
    }
  }

  const alerts = []
  if (weekDrive > 56*60) alerts.push({ lvl: 'err', type: 'drive', msg: `Týdenní řízení ${fmtDur(weekDrive)} > 56h` })
  else if (weekDrive > 50*60) alerts.push({ lvl: 'warn', type: 'drive', msg: `Týdenní řízení ${fmtDur(weekDrive)} blíží se 56h` })
  if (contDriveMax > 4.5*60) alerts.push({ lvl: 'err', type: 'drive', msg: `Nepřetržité řízení ${fmtDur(contDriveMax)} > 4,5h` })
  if (lastRestDur < 11*60 && lastRestDur > 0) alerts.push({ lvl: 'warn', type: 'rest', msg: `Denní odpočinek ${fmtDur(lastRestDur)} < 11h` })

  return {
    weekDrive, weekWork, contDriveMax,
    driveLeft: Math.max(0, 56*60 - weekDrive),
    contLeft: Math.max(0, 4.5*60 - contDrive),
    alerts
  }
}

// Styles
const S = {
  app: { minHeight: '100vh', background: '#0B0F14', color: '#E2E8F0', fontFamily: "'Barlow', system-ui, sans-serif" },
  header: { background: '#151B23', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid #263140' },
  logo: { fontSize: 22, fontWeight: 700, color: '#8CC4FF' },
  btn: (v='primary') => ({
    padding: '8px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 13,
    background: v==='primary'?'#4DA3FF':v==='danger'?'#EF4444':v==='green'?'#10B981':'#263140',
    color: '#fff'
  }),
  input: { background: '#151B23', border: '1px solid #263140', borderRadius: 8, padding: '8px 12px', color: '#E2E8F0', fontSize: 14, width: '100%', boxSizing: 'border-box' },
  card: { background: '#151B23', border: '1px solid #1F2934', borderRadius: 14, padding: 16, marginBottom: 12 },
  row: { display: 'flex', gap: 8, alignItems: 'center' },
  label: { color: '#94A3B8', fontSize: 12, marginBottom: 4 },
  tag: (color) => ({ background: color+'33', color, borderRadius: 6, padding: '2px 8px', fontSize: 12, fontWeight: 600 }),
}

// ─── VÝBĚR ČASU (vždy 24 h, nezávisle na nastavení telefonu) ────────────────
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'))
function TimeField({ value, onChange, big = false, label }) {
  const [h, m] = (value || '00:00').split(':')
  const sel = { ...S.input, width:'auto', flex:'1 1 0', minWidth:0, textAlign:'center', textAlignLast:'center', appearance:'none', WebkitAppearance:'none',
    cursor:'pointer', fontVariantNumeric:'tabular-nums', ...(big ? { fontSize:24, fontWeight:600, minHeight:56, padding:'10px 6px', background:'#0B0F14' } : { fontSize:15, padding:'8px 4px' }) }
  return (
    <div style={{ display:'flex', alignItems:'center', gap:4, minWidth:0, flex:'1 0 92px' }}>
      <select aria-label={`${label || 'Čas'} – hodiny`} style={sel} value={h} onChange={e => onChange(`${e.target.value}:${m}`)}>
        {HOURS.map(x => <option key={x} value={x}>{x}</option>)}
      </select>
      <span style={{ fontWeight:700, fontSize: big ? 24 : 15 }}>:</span>
      <select aria-label={`${label || 'Čas'} – minuty`} style={sel} value={m} onChange={e => onChange(`${h}:${e.target.value}`)}>
        {MINUTES.map(x => <option key={x} value={x}>{x}</option>)}
      </select>
    </div>
  )
}

// ─── ACTIVITY PICKER (custom dropdown – <option> can't render SVG) ──────────
function ActivityPicker({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const close = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const esc = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])

  const cur = ACT[value]
  return (
    <div ref={ref} style={{ position:'relative', minWidth:0 }}>
      <button type="button" onClick={() => setOpen(o => !o)}
        style={{ ...S.input, padding:'6px 8px', display:'flex', alignItems:'center', gap:8, cursor:'pointer', textAlign:'left' }}>
        {TACHO_ICON[value](16, cur.color)}
        <span style={{ flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{cur.label}</span>
        <span style={{ color:'#8B98A8', fontSize:10 }}>▼</span>
      </button>
      {open && (
        <div style={{ position:'absolute', top:'calc(100% + 4px)', left:0, right:0, minWidth:200, zIndex:10,
          background:'#151B23', border:'1px solid #263140', borderRadius:8, padding:4, boxShadow:'0 8px 24px #00000066' }}>
          {Object.entries(ACT).map(([k,v]) => (
            <button key={k} type="button" onClick={() => { onChange(k); setOpen(false) }}
              style={{ display:'flex', alignItems:'center', gap:8, width:'100%', padding:'7px 8px', border:'none', borderRadius:6,
                background: k===value ? '#4DA3FF' : 'transparent', color:'#E2E8F0', fontSize:14, cursor:'pointer', textAlign:'left' }}>
              {TACHO_ICON[k](16, k===value ? '#fff' : v.color)}
              {v.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// Break rule (561/2006 čl. 7): one break ≥ 45 min, or split 15 min + 30 min in this order.
// Returns a warning text, or null when OK / no breaks recorded.
function checkBreaks(acts) {
  const breaks = acts.filter(a => a.type === 'break').sort((a,b) => a.start - b.start).map(a => a.end - a.start)
  if (!breaks.length) return null
  if (breaks.some(d => d >= 45)) return null
  const firstOk = breaks.findIndex(d => d >= 15)
  if (firstOk >= 0 && breaks.slice(firstOk + 1).some(d => d >= 30)) return null
  const list = breaks.map(d => `${d} min`).join(' + ')
  return breaks.length === 1
    ? `Přestávka ${list} je kratší než 45 min. Dělená přestávka musí být 15 min + 30 min (v tomto pořadí).`
    : `Dělená přestávka ${list} nesplňuje pravidlo: první část ≥ 15 min, druhá ≥ 30 min (nebo jedna ≥ 45 min).`
}

// ─── SHIFT MODAL ─────────────────────────────────────────────────────────────
function ShiftModal({ date, shift, onSave, onClose }) {
  const initial = shift?.activities || []
  const [acts, setActs] = useState(initial.map(a => ({...a})))
  const [veh, setVeh] = useState(shift?.vehicle_reg || '')
  const [cycle, setCycle] = useState(shift?.cycle_type || 'normal')
  const [notes, setNotes] = useState(shift?.notes || '')
  const [newType, setNewType] = useState('drive')
  const [newStart, setNewStart] = useState('06:00')
  const [newEnd, setNewEnd] = useState('14:00')
  const [cycleStart, setCycleStart] = useState(shift?.cycle_start || '00:00')
  const [edit, setEdit] = useState(null)   // { id, type, start:'HH:MM', end:'HH:MM' }

  function startEdit(a) { setEdit({ id: a.id, type: a.type, start: fmtTime(a.start), end: fmtTime(a.end) }) }
  function confirmEdit() {
    const [sh,sm] = edit.start.split(':').map(Number)
    const [eh,em] = edit.end.split(':').map(Number)
    const start = toMin(sh,sm), end = toMin(eh,em)
    if (end <= start) return
    setActs(acts.map(a => a.id === edit.id ? { ...a, type: edit.type, start, end } : a).sort((a,b) => a.start - b.start))
    setEdit(null)
  }

  function addAct() {
    const [sh,sm] = newStart.split(':').map(Number)
    const [eh,em] = newEnd.split(':').map(Number)
    const start = toMin(sh,sm), end = toMin(eh,em)
    if (end <= start) return
    const updated = [...acts, { type: newType, start, end, id: Date.now() }]
      .sort((a,b) => a.start - b.start)
    setActs(updated)
  }
  function removeAct(id) { setActs(acts.filter(a => a.id !== id)) }

  function save() {
    onSave({ date, activities: acts, vehicle_reg: veh, cycle_type: cycle, cycle_start: cycleStart, notes })
  }

  const m = calcShiftMetrics(acts)
  const breakWarn = checkBreaks(acts)

  return (
    <div style={{ position:'fixed', inset:0, background:'#00000088', zIndex:100, display:'flex', alignItems:'flex-start', justifyContent:'center', overflowY:'auto', padding: '20px 0' }}>
      <div style={{ background:'#151B23', borderRadius:16, width:'95%', maxWidth:540, padding:20 }}>
        <div style={{ ...S.row, marginBottom:16, justifyContent:'space-between' }}>
          <div style={{ fontWeight:700, fontSize:16 }}>
            {DAYS_CS[parseDate(date).getDay()]} {parseDate(date).getDate()}. {MONTHS_CS[parseDate(date).getMonth()]}
          </div>
          <button onClick={onClose} style={{ ...S.btn('ghost'), padding:'4px 10px' }}>✕</button>
        </div>

        {/* Vehicle + Cycle */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:16 }}>
          <div>
            <div style={S.label}>SPZ vozidla</div>
            <input style={S.input} value={veh} onChange={e=>setVeh(e.target.value)} placeholder="1AB2345" />
          </div>
          <div>
            <div style={S.label}>Cyklus</div>
            <select style={S.input} value={cycle} onChange={e=>setCycle(e.target.value)}>
              <option value="normal">Normální</option>
              <option value="out">OUT (mimo pravidelnost)</option>
              <option value="bus">Autobusový</option>
            </select>
          </div>
          <div>
            <div style={S.label}>Začátek cyklu (čas)</div>
            <TimeField label="Začátek cyklu" value={cycleStart} onChange={setCycleStart} />
          </div>
        </div>

        {cycle === 'out' && (
          <div style={{ background:'#F59E0B22', border:'1px solid #F59E0B44', borderRadius:8, padding:10, marginBottom:12, fontSize:13, color:'#FCD34D' }}>
            ⚠️ Režim OUT: nelze kombinovat s normálním cyklem. Platí Čl. 12 nařízení 561/2006.
          </div>
        )}

        {/* Metrics */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:6, marginBottom:16 }}>
          {[
            ['Řízení','drive',m.drive,'#4DA3FF'],
            ['Práce','work',m.work,'#8B5CF6'],
            ['Odp.','rest',m.rest,'#10B981'],
            ['Přest.','pause',m.pause,'#F59E0B'],
            ['POA','poa',m.poa,'#64748B']
          ].map(([l,k,v,c])=>(
            <div key={l} style={{ background:'#0B0F14', borderRadius:8, padding:'8px 6px', textAlign:'center' }}>
              <div style={{ display:'flex', justifyContent:'center', marginBottom:3 }}>
                {k==='work' ? <IconWork size={16} color={c}/> : k==='poa' ? <IconPOA size={16} color={c}/> : k==='rest'||k==='pause' ? <IconRest size={16} color={c}/> : <IconDrive size={16} color={c}/>}
              </div>
              <div style={{ fontSize:10, color:'#8B98A8' }}>{l}</div>
              <div style={{ fontSize:13, fontWeight:700, color:c }}>{fmtDur(v)}</div>
            </div>
          ))}
        </div>

        {/* Activities list */}
        <div style={{ marginBottom:12 }}>
          {acts.map(a => edit?.id === a.id ? (
            <div key={a.id} style={{ display:'flex', flexWrap:'wrap', gap:6, alignItems:'center', background:'#0B0F14', border:'1px solid #4DA3FF', borderRadius:8, padding:'8px 10px', marginBottom:6 }}>
              <div style={{ flex:'1 1 100%', minWidth:0 }}><ActivityPicker value={edit.type} onChange={t=>setEdit({ ...edit, type:t })} /></div>
              <TimeField label="Od" value={edit.start} onChange={v=>setEdit({ ...edit, start:v })} />
              <TimeField label="Do" value={edit.end} onChange={v=>setEdit({ ...edit, end:v })} />
              <button onClick={confirmEdit} title="Potvrdit" style={S.btn('green')}>✓</button>
              <button onClick={()=>setEdit(null)} title="Zrušit úpravu" style={S.btn('ghost')}>↺</button>
            </div>
          ) : (
            <div key={a.id} style={{ ...S.row, background:'#0B0F14', borderRadius:8, padding:'8px 10px', marginBottom:6 }}>
              <span style={{ display:'flex', alignItems:'center' }}>{TACHO_ICON[a.type]?.(20, ACT[a.type]?.color||'#fff')}</span>
              <span style={{ flex:1, fontSize:13 }}>{ACT[a.type]?.label}</span>
              <span style={{ color:'#94A3B8', fontSize:13 }}>{fmtTime(a.start)}–{fmtTime(a.end)}</span>
              <span style={{ color:'#8CC4FF', fontSize:12, marginLeft:8 }}>{fmtDur(a.end-a.start)}</span>
              <button onClick={()=>startEdit(a)} title="Upravit" style={{ background:'none', border:'none', cursor:'pointer', fontSize:14, marginLeft:6 }}>✏️</button>
              <button onClick={()=>removeAct(a.id)} title="Smazat" style={{ background:'none', border:'none', color:'#EF4444', cursor:'pointer', fontSize:16, marginLeft:2 }}>✕</button>
            </div>
          ))}
        </div>

        {breakWarn && (
          <div style={{ background:'#F59E0B22', border:'1px solid #F59E0B44', borderRadius:8, padding:10, marginBottom:12, fontSize:13, color:'#FCD34D', display:'flex', gap:6, alignItems:'flex-start' }}>
            <span style={{ display:'flex', paddingTop:1 }}><IconRest size={16} color="#FCD34D" /></span>
            <span>⚠️ {breakWarn}</span>
          </div>
        )}

        {/* Add activity */}
        <div style={{ background:'#0B0F14', borderRadius:10, padding:12, marginBottom:12 }}>
          <div style={{ fontSize:13, fontWeight:600, marginBottom:8, color:'#94A3B8' }}>Přidat aktivitu</div>
          <div style={{ display:'flex', flexWrap:'wrap', gap:6, alignItems:'center' }}>
            <div style={{ flex:'1 1 100%', minWidth:0 }}><ActivityPicker value={newType} onChange={setNewType} /></div>
            <TimeField label="Od" value={newStart} onChange={setNewStart} />
            <TimeField label="Do" value={newEnd} onChange={setNewEnd} />
            <button onClick={addAct} style={S.btn('primary')}>+</button>
          </div>
        </div>

        <div style={{ marginBottom:12 }}>
          <div style={S.label}>Poznámky</div>
          <textarea style={{ ...S.input, minHeight:60, resize:'vertical' }} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Trasa, místo odpočinku..." />
        </div>

        <div style={{ display:'flex', gap:8 }}>
          <button onClick={save} style={{ ...S.btn('primary'), flex:1 }}>Uložit směnu</button>
          <button onClick={onClose} style={{ ...S.btn('ghost') }}>Zrušit</button>
        </div>
      </div>
    </div>
  )
}

// ─── WEEK VIEW ────────────────────────────────────────────────────────────────
function WeekView({ shifts, weekStart, onDayClick }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart)
    d.setDate(d.getDate() + i)
    return d
  })

  return (
    <div>
      {days.map(d => {
        const ds = dateStr(d)
        const shift = shifts[ds]
        const m = shift ? calcShiftMetrics(shift.activities || []) : null
        const isToday = ds === dateStr(new Date())
        return (
          <div key={ds} onClick={() => onDayClick(ds, shift)}
            style={{ ...S.card, cursor:'pointer', border: isToday ? '1px solid #4DA3FF' : '1px solid transparent',
              transition: 'border-color 0.15s' }}>
            <div style={{ ...S.row, marginBottom: m ? 8 : 0 }}>
              <div style={{ fontWeight: isToday?700:500, color: isToday?'#8CC4FF':'#E2E8F0' }}>
                {DAYS_CS[d.getDay()]} {d.getDate()}. {MONTHS_CS[d.getMonth()]}
              </div>
              {shift?.vehicle_reg && <span style={S.tag('#8B5CF6')}>{shift.vehicle_reg}</span>}
              {shift?.cycle_type === 'out' && <span style={S.tag('#F59E0B')}>OUT</span>}
              {shift?.cycle_type === 'bus' && <span style={S.tag('#06B6D4')}>BUS</span>}
              <div style={{ marginLeft:'auto', color:'#8B98A8', fontSize:13, display:'flex', alignItems:'center', gap:4 }}>
                {m ? <><IconDrive size={14} color="#64748B"/> {fmtDur(m.drive)}</> : '—'}
              </div>
            </div>
            {m && (
              <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                {(shift.activities||[]).map((a,i) => (
                  <span key={i} style={{ ...S.tag(ACT[a.type]?.color||'#666'), fontSize:11, display:'flex', alignItems:'center', gap:3 }}>
                    {TACHO_ICON[a.type]?.(13, ACT[a.type]?.color||'#fff')} {fmtDur(a.end-a.start)}
                  </span>
                ))}
              </div>
            )}
            {m && m.drive > 9*60 && (
              <div style={{ color:'#EF4444', fontSize:12, marginTop:4, display:'flex', alignItems:'center', gap:4 }}>⚠️ <IconDrive size={13} color="#EF4444"/> Řízení překračuje 9h</div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─── MONTH VIEW ───────────────────────────────────────────────────────────────
function MonthView({ shifts, monthStart, onDayClick }) {
  const year = monthStart.getFullYear(), month = monthStart.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const lead = (new Date(year, month, 1).getDay() + 6) % 7   // Monday-first offset
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1))]
  const today = dateStr(new Date())
  const shortDur = min => `${Math.floor(min/60)}h${min%60 ? String(min%60).padStart(2,'0') : ''}`

  return (
    <div style={{ ...S.card, padding:10 }}>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(7, minmax(0,1fr))', gap:4 }}>
        {['Po','Út','St','Čt','Pá','So','Ne'].map(d => (
          <div key={d} style={{ textAlign:'center', fontSize:11, fontWeight:600, color:'#8B98A8', paddingBottom:4 }}>{d}</div>
        ))}
        {cells.map((d, i) => {
          if (!d) return <div key={`e${i}`} />
          const ds = dateStr(d)
          const shift = shifts[ds]
          const acts = shift?.activities || []
          const m = acts.length ? calcShiftMetrics(acts) : null
          const types = [...new Set(acts.map(a => a.type))]
          const isToday = ds === today
          const weekend = d.getDay() === 0 || d.getDay() === 6
          return (
            <div key={ds} onClick={() => onDayClick(ds, shift)}
              style={{ background:'#0B0F14', borderRadius:8, minHeight:64, padding:'4px 4px 5px', cursor:'pointer',
                border: isToday ? '1px solid #4DA3FF' : m && m.drive > 9*60 ? '1px solid #EF444488' : '1px solid transparent',
                display:'flex', flexDirection:'column', gap:3, minWidth:0 }}>
              <div style={{ fontSize:12, fontWeight: isToday?700:500, color: isToday ? '#8CC4FF' : weekend ? '#64748B' : '#CBD5E1' }}>{d.getDate()}</div>
              {m && (
                <>
                  <div style={{ display:'flex', flexWrap:'wrap', gap:2 }}>
                    {types.map(t => <span key={t} style={{ display:'flex' }}>{TACHO_ICON[t]?.(11, ACT[t]?.color||'#fff')}</span>)}
                  </div>
                  {m.drive > 0 && (
                    <div style={{ marginTop:'auto', fontSize:10, fontWeight:700, whiteSpace:'nowrap', overflow:'hidden',
                      color: m.drive > 9*60 ? '#EF4444' : '#8CC4FF', display:'flex', alignItems:'center', gap:2 }}>
                      <IconDrive size={9} color={m.drive > 9*60 ? '#EF4444' : '#8CC4FF'} />{shortDur(m.drive)}
                    </div>
                  )}
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── AETR DASHBOARD ───────────────────────────────────────────────────────────
function AETRDash({ shifts }) {
  const sorted = Object.entries(shifts).sort((a,b) => a[0].localeCompare(b[0]))
  const last7 = sorted.slice(-7).map(([,s]) => s)
  const aetr = calcAETR(last7)
  const weekPct = Math.min(100, Math.round(aetr.weekDrive / (56*60) * 100))

  return (
    <div style={S.card}>
      <div style={{ fontWeight:700, marginBottom:12 }}>Posledních 7 dní</div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginBottom:12 }}>
        {[
          ['Týdenní řízení', fmtDur(aetr.weekDrive), '/ 56h', aetr.weekDrive > 50*60 ? '#EF4444' : '#10B981', IconDrive],
          ['Max. nepřetržité', fmtDur(aetr.contDriveMax), '/ 4,5h', aetr.contDriveMax > 4*60 ? '#F59E0B' : '#10B981', IconDrive],
          ['Zbývá řídit', fmtDur(aetr.driveLeft), 'tento týden', '#8CC4FF', IconDrive],
          ['Týdenní práce', fmtDur(aetr.weekWork), 'celkem', '#8B5CF6', IconWork],
        ].map(([l,v,s,c,Icon]) => (
          <div key={l} style={{ background:'#0B0F14', borderRadius:10, padding:'10px 12px' }}>
            <div style={{ fontSize:11, color:'#8B98A8', display:'flex', alignItems:'center', gap:4 }}><Icon size={13} color="#64748B"/> {l}</div>
            <div style={{ fontSize:18, fontWeight:700, color:c }}>{v}</div>
            <div style={{ fontSize:11, color:'#8B98A8' }}>{s}</div>
          </div>
        ))}
      </div>
      {/* Progress bar */}
      <div style={{ marginBottom: aetr.alerts.length?12:0 }}>
        <div style={{ ...S.row, justifyContent:'space-between', marginBottom:4 }}>
          <div style={{ fontSize:12, color:'#94A3B8', display:'flex', alignItems:'center', gap:4 }}><IconDrive size={13} color="#94A3B8"/> Týdenní řízení</div>
          <div style={{ fontSize:12, color:'#94A3B8' }}>{weekPct}%</div>
        </div>
        <div style={{ background:'#0B0F14', borderRadius:4, height:8, overflow:'hidden' }}>
          <div style={{ width:`${weekPct}%`, height:'100%', background: weekPct>90?'#EF4444':weekPct>75?'#F59E0B':'#10B981', transition:'width 0.4s' }} />
        </div>
      </div>
      {aetr.alerts.map((a,i) => (
        <div key={i} style={{ background: a.lvl==='err'?'#EF444422':'#F59E0B22', border:`1px solid ${a.lvl==='err'?'#EF4444':'#F59E0B'}44`, borderRadius:8, padding:'8px 12px', marginBottom:6, fontSize:13, display:'flex', alignItems:'center', gap:6, color: a.lvl==='err'?'#FCA5A5':'#FCD34D' }}>
          {a.lvl==='err'?'🔴':'🟡'} {TACHO_ICON[a.type]?.(13, a.lvl==='err'?'#FCA5A5':'#FCD34D')} {a.msg}
        </div>
      ))}
    </div>
  )
}

// ─── EXPORT ──────────────────────────────────────────────────────────────────
function exportCSV(shifts) {
  const header = 'Datum,Den,SPZ,Cyklus,Řízení(min),Práce(min),Odpočinek(min),Přestávka(min),Aktivity'
  const rows = Object.entries(shifts).sort().map(([date, s]) => {
    const d = parseDate(date)
    const m = calcShiftMetrics(s.activities || [])
    const acts = (s.activities||[]).map(a => `${ACT[a.type]?.label} ${fmtTime(a.start)}-${fmtTime(a.end)}`).join('; ')
    return [date, DAYS_CS[d.getDay()], s.vehicle_reg||'', s.cycle_type||'normal', m.drive, m.work, m.rest, m.pause, `"${acts}"`].join(',')
  })
  const csv = [header, ...rows].join('\n')
  const blob = new Blob(['﻿'+csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = 'aetr-denik.csv'; a.click()
  URL.revokeObjectURL(url)
}

// ─── RYCHLÝ ZÁPIS + HLÍDÁNÍ ───────────────────────────────────────────────────
const DAYS_LONG_CS = ['Neděle','Pondělí','Úterý','Středa','Čtvrtek','Pátek','Sobota']
function fmtHM(mins) { mins = Math.max(0, Math.round(mins)); return `${Math.floor(mins/60)}:${String(mins%60).padStart(2,'0')}` }
function fmtClock(ms) { const d = new Date(ms); return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}` }

// Rozdělí činnost [od, do] (ms) na úseky po dnech (minuty dne)
function splitByDay(type, since, until) {
  const out = []
  let cur = since
  while (cur < until) {
    const d = new Date(cur)
    const day0 = new Date(d.getFullYear(), d.getMonth(), d.getDate())
    const next = new Date(day0); next.setDate(next.getDate() + 1)
    const segEnd = Math.min(until, next.getTime())
    const start = Math.round((cur - day0.getTime()) / 60000)
    const end = segEnd === next.getTime() ? 1440 : Math.round((segEnd - day0.getTime()) / 60000)
    if (end > start) out.push({ date: dateStr(day0), act: { type, start, end, id: Date.now() + out.length } })
    cur = segEnd
  }
  return out
}

// Zapíše činnost do směn (navazující stejnou činnost prodlouží)
function addRecord(shifts, type, from, to) {
  const updated = { ...shifts }
  for (const { date, act } of splitByDay(type, from, to)) {
    const s = updated[date] || { date, activities: [] }
    const acts = [...(s.activities || [])].sort((a,b) => a.start - b.start)
    const last = acts[acts.length - 1]
    if (last && last.type === act.type && last.end === act.start) acts[acts.length - 1] = { ...last, end: act.end }
    else acts.push(act)
    updated[date] = { ...s, activities: acts.sort((a,b) => a.start - b.start) }
  }
  return updated
}

function allSegments(shifts) {
  const segs = []
  for (const [ds, s] of Object.entries(shifts)) {
    const base = parseDate(ds).getTime()
    for (const a of s.activities || []) segs.push({ type: a.type, from: base + a.start*60000, to: base + a.end*60000 })
  }
  return segs.sort((a,b) => a.from - b.from)
}

function overlapMin(g, a, b) { return Math.max(0, (Math.min(g.to, b) - Math.max(g.from, a)) / 60000) }

// Stav podle zápisů: nepřetržité řízení, dnes (od posledního odpočinku ≥ 9 h), týden, 2 týdny
function watchStatus(shifts, now) {
  const segs = allSegments(shifts)
  let cont = 0, firstPart = false, day = 0, restRun = 0
  for (const g of segs) {
    const dur = Math.max(0, (g.to - g.from) / 60000)
    if (g.type === 'rest') {
      restRun += dur; cont = 0; firstPart = false
      if (restRun >= 9*60) day = 0
      continue
    }
    restRun = 0
    if (g.type === 'drive') { cont += dur; day += dur }
    else if (g.type === 'break') {
      if (dur >= 45 || (firstPart && dur >= 30)) { cont = 0; firstPart = false }
      else if (dur >= 15) firstPart = true
    }
  }
  const n = new Date(now)
  const mon = new Date(n.getFullYear(), n.getMonth(), n.getDate() - ((n.getDay() + 6) % 7))
  const prevMon = new Date(mon); prevMon.setDate(prevMon.getDate() - 7)
  let week = 0, prev = 0
  for (const g of segs) if (g.type === 'drive') { week += overlapMin(g, mon.getTime(), Infinity); prev += overlapMin(g, prevMon.getTime(), mon.getTime()) }
  return { cont, day, week, biweek: week + prev, firstPart, last: segs[segs.length - 1] || null }
}

const QUICK = {
  drive: { label: 'Jízda',     color: '#4DA3FF', bg: '#123056', Icon: IconDrive },
  break: { label: 'Pauza',     color: '#FFC54D', bg: '#3A2A05', Icon: IconRest  },
  other: { label: 'Práce',     color: '#D3A8FF', bg: '#2E1A4A', Icon: IconWork  },
  rest:  { label: 'Odpočinek', color: '#5EE0AE', bg: '#0D3A2A', Icon: IconRest  },
}
const barColor = p => p < 0.75 ? '#34D399' : p < 0.9 ? '#FFB020' : '#FF6B6B'
const toHHMM = ms => fmtClock(ms)

function StatCard({ title, value, pct, note }) {
  return (
    <div style={{ background:'#151B23', border:'1px solid #1F2934', borderRadius:14, padding:'12px 14px' }}>
      <div style={{ fontSize:13, color:'#8B98A8' }}>{title}</div>
      <div style={{ fontFamily:"'Barlow Condensed', sans-serif", fontSize:32, fontWeight:600, lineHeight:1.1, color: pct >= 1 ? '#FF6B6B' : '#E8EEF4' }}>{value}</div>
      <div style={{ height:5, borderRadius:3, background:'#1C2530', marginTop:6 }}>
        <div style={{ width:`${Math.min(100, pct*100)}%`, height:5, borderRadius:3, background:barColor(pct) }} />
      </div>
      <div style={{ fontSize:12, color:'#8B98A8', marginTop:4 }}>{note}</div>
    </div>
  )
}

// Spodní panel: zápis činnosti od–do
function QuickAdd({ type, from, onSave, onClose }) {
  const u = QUICK[type]
  const now = Date.now()
  const startMs = from ?? (now - 60*60000)
  const endMs = startMs < now ? now : startMs + 60*60000
  const [od, setOd] = useState(toHHMM(startMs))
  const [doT, setDoT] = useState(toHHMM(endMs))

  // Vypočte absolutní časy: "od" patří ke dni výchozího začátku, "do" může přejít přes půlnoc
  function range() {
    const base = new Date(startMs); base.setHours(0,0,0,0)
    const [oh, om] = od.split(':').map(Number), [dh, dm] = doT.split(':').map(Number)
    const f = base.getTime() + (oh*60 + om) * 60000
    let t = base.getTime() + (dh*60 + dm) * 60000
    if (t <= f) t += 24*3600000
    return [f, t]
  }
  const [f, t] = range()
  const dur = Math.round((t - f) / 60000)
  function plus(min) { setDoT(toHHMM(f + min*60000)) }

  const chip = { height:44, flex:'1 0 60px', borderRadius:10, border:'1px solid #263140', background:'#0B0F14', color:'#E8EEF4', fontSize:15, fontWeight:600, cursor:'pointer' }

  return (
    <div onClick={onClose} style={{ position:'fixed', inset:0, background:'#000000aa', zIndex:100, display:'flex', alignItems:'flex-end', justifyContent:'center' }}>
      <div onClick={e => e.stopPropagation()} style={{ background:'#151B23', borderRadius:'20px 20px 0 0', width:'100%', maxWidth:520, padding:'18px 18px 22px', borderTop:`3px solid ${u.color}` }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:16 }}>
          <u.Icon size={28} color={u.color} />
          <div style={{ fontSize:21, fontWeight:700, color:u.color }}>Zapsat: {u.label}</div>
          <button onClick={onClose} aria-label="Zavřít" style={{ marginLeft:'auto', width:44, height:44, borderRadius:12, border:'1px solid #263140', background:'transparent', color:'#C9D3DE', fontSize:18, cursor:'pointer' }}>✕</button>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'minmax(0,1fr) minmax(0,1fr)', gap:10, marginBottom:12 }}>
          <div style={{ display:'flex', flexDirection:'column', gap:4, minWidth:0 }}><span style={S.label}>Od</span>
            <TimeField big label="Od" value={od} onChange={setOd} /></div>
          <div style={{ display:'flex', flexDirection:'column', gap:4, minWidth:0 }}><span style={S.label}>Do</span>
            <TimeField big label="Do" value={doT} onChange={setDoT} /></div>
        </div>
        <div style={{ display:'flex', flexWrap:'wrap', gap:8, marginBottom:14 }}>
          {(type === 'break' ? [15, 30, 45] : type === 'rest' ? [9*60, 11*60, 24*60, 45*60] : [30, 60, 120, 270]).map(m => (
            <button key={m} onClick={() => plus(m)} style={chip}>{m < 60 ? `${m} min` : `${m/60} h`.replace('.', ',')}</button>
          ))}
        </div>
        <div style={{ fontSize:15, color:'#8B98A8', marginBottom:14 }}>
          Délka: <b style={{ color:'#E8EEF4' }}>{fmtDur(dur)}</b>{t - f > 0 && new Date(t).getDate() !== new Date(f).getDate() ? ' · přes půlnoc' : ''}
        </div>
        <button onClick={() => onSave(type, f, t)} style={{ width:'100%', height:56, borderRadius:14, border:'none', background:u.color, color:'#0B0F14', fontSize:18, fontWeight:700, cursor:'pointer' }}>Uložit</button>
      </div>
    </div>
  )
}

function HomeView({ shifts, now, onQuick, onDay, onCalendar, onMore }) {
  const st = watchStatus(shifts, now)
  const t = new Date(now)
  const contLeft = 270 - st.cont
  const pct = st.cont / 270
  const last = st.last

  let sub, subColor = '#8B98A8'
  if (!last) sub = 'Zapiš první činnost'
  else if (contLeft <= 0) { sub = 'Překročeno – nutná pauza!'; subColor = '#FF6B6B' }
  else if (st.cont === 0) { sub = 'Pauza splněna, můžeš jet'; subColor = '#5EE0AE' }
  else if (last.type === 'drive') { sub = `pauza nejpozději v ${fmtClock(last.to + contLeft*60000)}`; subColor = '#FFB020' }
  else sub = `řízení od pauzy ${fmtDur(Math.round(st.cont))}`
  const ring = pct >= 1 ? '#FF6B6B' : pct >= 0.9 ? '#FFB020' : '#4DA3FF'
  const hint = st.firstPart && st.cont > 0 ? 'První část pauzy máš, stačí ještě 30 min' : null

  const C = 2 * Math.PI * 104
  const lastVeh = Object.keys(shifts).sort().reverse().map(k => shifts[k].vehicle_reg).find(Boolean)
  const lastU = last && (QUICK[last.type] || { label: ACT[last.type]?.label, color: ACT[last.type]?.color })
  const weekLeft = Math.min(56*60 - st.week, 90*60 - st.biweek)
  const smallBtn = { flex:1, height:48, borderRadius:12, border:'1px solid #263140', background:'transparent', color:'#C9D3DE', fontSize:15, fontWeight:600, cursor:'pointer' }

  return (
    <div style={{ minHeight:'100dvh', padding:'18px 18px 14px', display:'flex', flexDirection:'column', gap:14 }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', minHeight:44 }}>
        <div>
          <div style={{ fontSize:13, color:'#8B98A8', letterSpacing:1, textTransform:'uppercase' }}>{DAYS_LONG_CS[t.getDay()]} {t.getDate()}. {t.getMonth()+1}.</div>
          <div style={{ fontSize:17, fontWeight:600 }}>{lastVeh || 'AETR Deník'}</div>
        </div>
        <button onClick={onMore} aria-label="Menu" style={{ width:44, height:44, borderRadius:12, border:'1px solid #263140', background:'#151B23', color:'#C9D3DE', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>
        </button>
      </div>

      <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:15, color: lastU ? lastU.color : '#8B98A8' }}>
        <span style={{ width:9, height:9, borderRadius:'50%', background: lastU ? lastU.color : '#4B5563' }} />
        <span>{last ? `Poslední zápis: ${lastU.label} ${fmtClock(last.from)}–${fmtClock(last.to)}` : 'Zatím žádný zápis'}</span>
      </div>

      <div style={{ position:'relative', width:236, height:236, alignSelf:'center' }}>
        <svg width="236" height="236" viewBox="0 0 236 236" aria-hidden="true">
          <circle cx="118" cy="118" r="104" fill="none" stroke="#1C2530" strokeWidth="16" />
          <circle cx="118" cy="118" r="104" fill="none" stroke={ring} strokeWidth="16" strokeLinecap="round" opacity={pct > 0.005 ? 1 : 0}
            strokeDasharray={`${C * Math.min(1, Math.max(0, pct))} ${C}`} transform="rotate(-90 118 118)" style={{ transition:'stroke-dasharray 0.5s' }} />
        </svg>
        <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', textAlign:'center', padding:'0 30px' }}>
          <span style={{ fontSize:14, color:'#8B98A8', letterSpacing:1.5, textTransform:'uppercase' }}>Do pauzy</span>
          <span style={{ fontFamily:"'Barlow Condensed', sans-serif", fontSize:76, fontWeight:700, lineHeight:1, fontVariantNumeric:'tabular-nums' }}>{fmtHM(contLeft)}</span>
          <span style={{ fontSize:14, color:subColor, fontWeight:600 }}>{sub}</span>
        </div>
      </div>
      {hint && <div style={{ textAlign:'center', fontSize:14, color:'#FFC54D', marginTop:-6 }}>{hint}</div>}

      <div style={{ display:'grid', gridTemplateColumns:'repeat(2, minmax(0,1fr))', gap:10 }}>
        <StatCard title="Zbývá dnes" value={fmtHM(9*60 - st.day)} pct={st.day / (9*60)} note="z 9 h řízení" />
        <StatCard title="Zbývá týden" value={fmtHM(weekLeft)} pct={Math.max(st.week/(56*60), st.biweek/(90*60))} note={`z 56 h · 2 týdny ${fmtHM(st.biweek)}/90`} />
      </div>

      <div style={{ fontSize:13, color:'#8B98A8', letterSpacing:1.5, textTransform:'uppercase', marginBottom:-4 }}>Zapsat činnost</div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(2, minmax(0,1fr))', gap:10 }}>
        {Object.entries(QUICK).map(([k, u]) => (
          <button key={k} onClick={() => onQuick(k)}
            style={{ height:72, borderRadius:16, border:'1px solid #263140', background:'#151B23', color:u.color,
              display:'flex', alignItems:'center', gap:10, padding:'0 14px', fontSize:19, fontWeight:600, cursor:'pointer', minWidth:0 }}>
            <span style={{ display:'flex', flexShrink:0 }}><u.Icon size={30} color={u.color} /></span>
            {u.label}
          </button>
        ))}
      </div>

      <div style={{ display:'flex', gap:10, marginTop:'auto' }}>
        <button onClick={onDay} style={smallBtn}>Dnešní den</button>
        <button onClick={onCalendar} style={smallBtn}>Kalendář</button>
        <button onClick={onMore} style={smallBtn}>Více</button>
      </div>
    </div>
  )
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [shifts, setShifts] = useState(() => loadFromLS())
  const [now, setNow] = useState(() => Date.now())
  const [view, setView] = useState('home')          // home | calendar | aetr | more
  const [calMode, setCalMode] = useState('month')
  const [weekStart, setWeekStart] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d
  })
  const [monthStart, setMonthStart] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [modal, setModal] = useState(null)
  const [quick, setQuick] = useState(null)

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000)
    const vis = () => setNow(Date.now())
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis) }
  }, [])

  function persist(s) { setShifts(s); saveToLS(s) }

  // Nový zápis navazuje na konec posledního (pokud byl za posledních 24 h)
  function openQuick(type) {
    const last = allSegments(shifts).pop()
    const from = last && Date.now() - last.to < 24*3600000 ? last.to : null
    setQuick({ type, from })
  }
  function saveQuick(type, f, t) {
    if (t <= f) return
    persist(addRecord(shifts, type, f, t))
    setQuick(null); setNow(Date.now())
  }
  function openDay() {
    const ds = dateStr(new Date())
    setModal({ date: ds, shift: shifts[ds] })
  }
  function saveShift(shiftData) {
    persist({ ...shifts, [shiftData.date]: shiftData })
    setModal(null)
  }

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart); d.setDate(d.getDate() + i); return dateStr(d)
  })

  const titles = { calendar: 'Kalendář', aetr: 'Přehled AETR', more: 'Více' }
  const navBtn = { ...S.btn('ghost'), background:'#151B23', border:'1px solid #263140', minHeight:44 }
  const menuItem = { ...S.card, width:'100%', display:'flex', alignItems:'center', gap:12, cursor:'pointer', color:'#E8EEF4', fontSize:17, fontWeight:600, textAlign:'left', minHeight:60 }

  return (
    <div style={{ ...S.app, maxWidth:520, margin:'0 auto' }}>
      {view === 'home' && (
        <HomeView shifts={shifts} now={now} onQuick={openQuick} onDay={openDay}
          onCalendar={() => setView('calendar')} onMore={() => setView('more')} />
      )}

      {view !== 'home' && (
        <>
          <div style={{ ...S.header, background:'#0B0F14', borderBottom:'1px solid #1F2934' }}>
            <button onClick={() => setView(view === 'aetr' ? 'more' : 'home')} aria-label="Zpět" style={{ ...navBtn, padding:'0 14px', fontSize:18 }}>‹</button>
            <div style={{ fontSize:19, fontWeight:700 }}>{titles[view]}</div>
          </div>
          <div style={{ padding:16 }}>
            {view === 'more' && (
              <>
                <button onClick={() => setView('aetr')} style={menuItem}><IconDrive size={24} color="#4DA3FF" /> Přehled AETR (7 dní)</button>
                <button onClick={() => setView('calendar')} style={menuItem}><IconRest size={24} color="#5EE0AE" /> Kalendář a týden</button>
                <button onClick={openDay} style={menuItem}><IconWork size={24} color="#D3A8FF" /> Dnešní den, tankování, vozidlo</button>
                <button onClick={() => exportCSV(shifts)} style={menuItem}><IconPOA size={24} color="#8B98A8" /> Export do CSV</button>
              </>
            )}

            {view === 'aetr' && <AETRDash shifts={shifts} />}

            {view === 'calendar' && (
              <>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6, marginBottom:12, background:'#151B23', padding:4, borderRadius:12, border:'1px solid #1F2934' }}>
                  {[['month','Měsíc'],['week','Týden']].map(([k,l]) => (
                    <button key={k} onClick={() => setCalMode(k)} style={{ height:40, borderRadius:9, border:'none', cursor:'pointer', fontWeight:600, fontSize:15,
                      background: calMode===k ? '#123056' : 'transparent', color: calMode===k ? '#FFFFFF' : '#8B98A8' }}>{l}</button>
                  ))}
                </div>

                {calMode === 'week' && (
                  <>
                    <div style={{ ...S.row, justifyContent:'space-between', marginBottom:12 }}>
                      <button aria-label="Předchozí týden" onClick={()=>{ const d=new Date(weekStart); d.setDate(d.getDate()-7); setWeekStart(d) }} style={navBtn}>‹</button>
                      <div style={{ fontWeight:600, fontSize:15 }}>
                        {weekStart.getDate()}. {MONTHS_CS[weekStart.getMonth()]} — {(() => { const e=parseDate(weekDays[6]); return `${e.getDate()}. ${MONTHS_CS[e.getMonth()]}` })()}
                      </div>
                      <button aria-label="Další týden" onClick={()=>{ const d=new Date(weekStart); d.setDate(d.getDate()+7); setWeekStart(d) }} style={navBtn}>›</button>
                    </div>
                    <WeekView shifts={shifts} weekStart={weekStart} onDayClick={(date, shift) => setModal({ date, shift })} />
                  </>
                )}

                {calMode === 'month' && (
                  <>
                    <div style={{ ...S.row, justifyContent:'space-between', marginBottom:12 }}>
                      <button aria-label="Předchozí měsíc" onClick={()=>setMonthStart(new Date(monthStart.getFullYear(), monthStart.getMonth()-1, 1))} style={navBtn}>‹</button>
                      <div style={{ fontWeight:600, fontSize:15, textTransform:'capitalize' }}>{MONTHS_NOM_CS[monthStart.getMonth()]} {monthStart.getFullYear()}</div>
                      <button aria-label="Další měsíc" onClick={()=>setMonthStart(new Date(monthStart.getFullYear(), monthStart.getMonth()+1, 1))} style={navBtn}>›</button>
                    </div>
                    <MonthView shifts={shifts} monthStart={monthStart} onDayClick={(date, shift) => setModal({ date, shift })} />
                  </>
                )}
              </>
            )}
          </div>
        </>
      )}

      {quick && <QuickAdd type={quick.type} from={quick.from} onSave={saveQuick} onClose={() => setQuick(null)} />}
      {modal && <ShiftModal date={modal.date} shift={modal.shift} onSave={saveShift} onClose={() => setModal(null)} />}
    </div>
  )
}
