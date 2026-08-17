import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import VehicleScene from './components/VehicleScene'
import { parseCommand } from './logic/commandParser'
import { useVehicle } from './state/VehicleContext'
import type { DriveMode, LightTarget, WindowTarget } from './types/vehicle'

type Panel = 'windows' | 'doors' | 'lights' | 'climate' | 'trunk'
type VoiceStatus = 'idle' | 'listening' | 'processing' | 'unsupported'
interface SpeechResultEvent { results: { [index: number]: { [index: number]: { transcript: string } } } }
interface SpeechRecognizerLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onstart: (() => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
  onresult: ((event: SpeechResultEvent) => void) | null
  start: () => void
  stop: () => void
}
type SpeechRecognizerConstructor = new () => SpeechRecognizerLike

type SpeechWindow = Window & { SpeechRecognition?: SpeechRecognizerConstructor; webkitSpeechRecognition?: SpeechRecognizerConstructor }

const windowLabels: Record<WindowTarget, string> = { frontLeft: '左前车窗', frontRight: '右前车窗', rearLeft: '左后车窗', rearRight: '右后车窗' }
const modeLabels: Record<DriveMode, string> = { eco: '经济', comfort: '舒适', sport: '运动', smart: '智能' }
const sampleCommands = ['打开左前车窗', '关闭所有车窗', '打开后备箱', '查询电量']

function Icon({ children }: { children: string }) { return <span className="icon" aria-hidden="true">{children}</span> }

function SectionTitle({ eyebrow, title, action }: { eyebrow: string; title: string; action?: React.ReactNode }) {
  return <div className="section-title"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>{action}</div>
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return <button className={`toggle ${checked ? 'is-on' : ''}`} aria-label={label} aria-pressed={checked} onClick={onChange}><span /></button>
}

function StatusPanel({ state, dispatch }: { state: ReturnType<typeof useVehicle>['state']; dispatch: ReturnType<typeof useVehicle>['dispatch'] }) {
  const windowsOpen = Object.values(state.windows).filter((value) => value > 0).length
  const doorsOpen = Object.values(state.doors).filter(Boolean).length + (state.trunk ? 1 : 0)
  return (
    <aside className="left-rail">
      <SectionTitle eyebrow="VEHICLE STATUS" title="车辆状态" action={<span className="live-label"><span className="pulse-dot" />在线</span>} />
      <div className="battery-card">
        <div className="battery-ring" style={{ '--percent': `${state.battery}%` } as React.CSSProperties}><div><strong>{state.battery}</strong><small>%</small></div></div>
        <div><span className="card-label">当前电量</span><strong className="range-number">{state.range}<small> km</small></strong><span className="muted">预计可行驶里程</span></div>
      </div>
      <div className="metric-grid">
        <div className="metric"><span className="metric-icon cyan">⌁</span><div><small>座舱温度</small><strong>{state.airConditioner.temperature}°C</strong></div></div>
        <div className="metric"><span className="metric-icon violet">◈</span><div><small>驾驶模式</small><strong>{modeLabels[state.driveMode]}</strong></div></div>
        <div className="metric"><span className="metric-icon green">▣</span><div><small>车窗状态</small><strong>{windowsOpen ? `${windowsOpen} 个开启` : '全部关闭'}</strong></div></div>
        <div className="metric"><span className="metric-icon amber">◇</span><div><small>安全状态</small><strong>{doorsOpen ? `${doorsOpen} 个开启` : '已锁定'}</strong></div></div>
      </div>
      <div className="drive-mode-card">
        <div className="subheading"><span>动力模式</span><span className="muted">{modeLabels[state.driveMode]}响应</span></div>
        <div className="mode-buttons">{(['eco', 'comfort', 'sport', 'smart'] as DriveMode[]).map((mode) => <button className={state.driveMode === mode ? 'selected' : ''} key={mode} onClick={() => dispatch({ type: 'DRIVE_MODE_SET', value: mode })}>{modeLabels[mode]}</button>)}</div>
      </div>
      <div className="mini-systems"><div><span className="system-check">✓</span><span>智能空调</span><strong>{state.airConditioner.enabled ? '运行中' : '已关闭'}</strong></div><div><span className="system-check">✓</span><span>车载网络</span><strong>5G 在线</strong></div></div>
    </aside>
  )
}

function WindowControls({ state, dispatch }: { state: ReturnType<typeof useVehicle>['state']; dispatch: ReturnType<typeof useVehicle>['dispatch'] }) {
  return <div className="control-group"><div className="control-group-head"><span>车窗控制</span><div className="inline-actions"><button className="ghost-button" onClick={() => dispatch({ type: 'WINDOWS_SET_ALL', value: 1 })}>全部打开</button><button className="ghost-button" onClick={() => dispatch({ type: 'WINDOWS_SET_ALL', value: 0 })}>全部关闭</button></div></div>
    <div className="control-list">{(Object.keys(windowLabels) as WindowTarget[]).map((target) => { const value = state.windows[target]; return <div className="control-row" key={target}><span className="control-symbol">▱</span><div className="control-name"><strong>{windowLabels[target]}</strong><small>{value ? `开启 ${Math.round(value * 100)}%` : '已关闭'}</small></div><input className="range-slider" type="range" min="0" max="1" step="0.01" value={value} aria-label={windowLabels[target]} onChange={(event) => dispatch({ type: 'WINDOW_SET', target, value: Number(event.target.value) })} /><button className={`small-action ${value ? 'active' : ''}`} onClick={() => dispatch({ type: 'WINDOW_SET', target, value: value ? 0 : 1 })}>{value ? '关闭' : '打开'}</button></div> })}</div>
  </div>
}

function ControlPanel({ panel, state, dispatch }: { panel: Panel; state: ReturnType<typeof useVehicle>['state']; dispatch: ReturnType<typeof useVehicle>['dispatch'] }) {
  if (panel === 'windows') return <WindowControls state={state} dispatch={dispatch} />
  if (panel === 'doors') return <div className="control-group"><div className="control-group-head"><span>车门与后备箱</span><span className="muted">电动门控</span></div><div className="control-list">{(['frontLeft', 'frontRight'] as const).map((target) => <div className="control-row" key={target}><span className="control-symbol">▯</span><div className="control-name"><strong>{target === 'frontLeft' ? '左前车门' : '右前车门'}</strong><small>{state.doors[target] ? '已打开' : '已关闭'}</small></div><Toggle checked={state.doors[target]} label={`切换${target === 'frontLeft' ? '左前' : '右前'}车门`} onChange={() => dispatch({ type: 'DOOR_SET', target, open: !state.doors[target] })} /></div>)}<div className="control-row"><span className="control-symbol">▤</span><div className="control-name"><strong>后备箱</strong><small>{state.trunk ? '已打开' : '已关闭'}</small></div><Toggle checked={state.trunk} label="切换后备箱" onChange={() => dispatch({ type: 'TRUNK_SET', open: !state.trunk })} /></div></div></div>
  if (panel === 'trunk') return <div className="spotlight-card"><div className="spotlight-icon">▤</div><div><span className="eyebrow">REAR STORAGE</span><h3>后备箱</h3><p>电动尾门支持远程开合，当前状态：{state.trunk ? '已打开' : '已关闭'}。</p></div><button className="primary-button" onClick={() => dispatch({ type: 'TRUNK_SET', open: !state.trunk })}>{state.trunk ? '关闭后备箱' : '打开后备箱'}</button></div>
  if (panel === 'lights') return <div className="control-group"><div className="control-group-head"><span>灯光系统</span><span className="muted">智能照明</span></div><div className="control-list">{([['lowBeam', '近光灯', '夜间照明'], ['highBeam', '远光灯', '远距照明'], ['hazard', '双闪警示', '安全警示']] as [LightTarget, string, string][]).map(([target, label, hint]) => <div className="control-row" key={target}><span className={`control-symbol ${target === 'hazard' ? 'red' : ''}`}>✦</span><div className="control-name"><strong>{label}</strong><small>{state.lights[target] ? '已开启' : hint}</small></div><Toggle checked={state.lights[target]} label={`切换${label}`} onChange={() => dispatch({ type: 'LIGHT_SET', target, enabled: !state.lights[target] })} /></div>)}</div></div>
  return <div className="climate-card"><div className="climate-main"><span className="climate-orb">❄</span><div><span className="eyebrow">SMART CLIMATE</span><h3>{state.airConditioner.temperature}°C</h3><p>{state.airConditioner.enabled ? '正在为座舱提供舒适温度' : '空调系统当前关闭'}</p></div><Toggle checked={state.airConditioner.enabled} label="切换智能空调" onChange={() => dispatch({ type: 'AC_SET', enabled: !state.airConditioner.enabled })} /></div><div className="temperature-actions"><button onClick={() => dispatch({ type: 'AC_TEMPERATURE_SET', value: state.airConditioner.temperature - 1 })}>−</button><div><span>温度调节</span><strong>{state.airConditioner.temperature}°C</strong></div><button onClick={() => dispatch({ type: 'AC_TEMPERATURE_SET', value: state.airConditioner.temperature + 1 })}>＋</button></div></div>
}

function Assistant({ onCommand }: { onCommand: (text: string) => void }) {
  const { state } = useVehicle()
  const [input, setInput] = useState('')
  const [status, setStatus] = useState<VoiceStatus>('idle')
  const [lastText, setLastText] = useState('等待指令')
  const recognitionRef = useRef<SpeechRecognizerLike | null>(null)
  const supported = useMemo(() => Boolean((window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition), [])
  const startRecognition = () => {
    const SpeechRecognition = (window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition
    if (!SpeechRecognition) { setStatus('unsupported'); return }
    if (status === 'listening') { recognitionRef.current?.stop(); return }
    const recognition = new SpeechRecognition()
    recognition.lang = 'zh-CN'; recognition.continuous = false; recognition.interimResults = false
    recognition.onstart = () => setStatus('listening')
    recognition.onend = () => setStatus('idle')
    recognition.onerror = () => { setStatus('unsupported'); setLastText('语音识别不可用，请使用文字输入') }
    recognition.onresult = (event) => { const text = event.results[0][0].transcript; setLastText(text); setStatus('processing'); onCommand(text); window.setTimeout(() => setStatus('idle'), 500) }
    recognitionRef.current = recognition; recognition.start()
  }
  const submit = (event: FormEvent) => { event.preventDefault(); if (!input.trim()) return; setLastText(input.trim()); onCommand(input.trim()); setInput('') }
  return <section className="assistant-card"><div className="assistant-head"><div className="assistant-avatar"><span>✦</span></div><div><span className="eyebrow">VIBE ASSISTANT</span><h3>智能语音助手</h3></div><span className={`assistant-status ${status}`}><span className="status-dot" />{status === 'listening' ? '正在聆听' : status === 'processing' ? '正在执行' : status === 'unsupported' ? '文字模式' : '已就绪'}</span></div><div className="assistant-message"><span className="quote-mark">“</span><p>{lastText === '等待指令' ? '请说出你的指令，或输入文字控制车辆' : lastText}</p></div><div className="assistant-actions"><button className={`mic-button ${status === 'listening' ? 'recording' : ''}`} onClick={startRecognition}><span>{status === 'listening' ? '■' : '●'}</span>{status === 'listening' ? '停止聆听' : '开始说话'}</button><form className="command-form" onSubmit={submit}><input value={input} onChange={(event: ChangeEvent<HTMLInputElement>) => setInput(event.target.value)} placeholder={supported ? '也可以输入文字指令…' : '当前浏览器不支持语音，请输入指令'} /><button type="submit" aria-label="执行文字指令">↗</button></form></div><div className="suggestion-list">{sampleCommands.map((command) => <button key={command} onClick={() => { setLastText(command); onCommand(command) }}>{command}</button>)}</div></section>
}

function History({ state }: { state: ReturnType<typeof useVehicle>['state'] }) {
  return <section className="history-section"><SectionTitle eyebrow="ACTIVITY LOG" title="操作记录" action={<span className="muted">最近 {state.history.length} 条</span>} /><div className="history-list">{state.history.map((item) => <div className="history-item" key={item.id}><span className={`history-icon ${item.tone || ''}`}>{item.tone === 'warning' ? '!' : '✓'}</span><div><strong>{item.label}</strong><small>{item.detail}</small></div><time>{item.time}</time></div>)}</div></section>
}

export default function App() {
  const { state, dispatch } = useVehicle()
  const [panel, setPanel] = useState<Panel>('windows')
  const [selectedPart, setSelectedPart] = useState('')
  const [resetKey, setResetKey] = useState(0)
  const [toast, setToast] = useState('')
  const runCommand = (text: string) => { const parsed = parseCommand(text); setToast(parsed.reply); window.setTimeout(() => setToast(''), 2600); if (parsed.action) dispatch(parsed.action); if ('speechSynthesis' in window) { window.speechSynthesis.cancel(); const utterance = new SpeechSynthesisUtterance(parsed.reply); utterance.lang = 'zh-CN'; window.speechSynthesis.speak(utterance) } }
  const handleSelect = (part: string) => { setSelectedPart(part); if (part === 'windows' || part === 'lights' || part === 'trunk' || part === 'frontLeft' || part === 'frontRight' || part === 'rearLeft' || part === 'rearRight') setPanel(part === 'lights' ? 'lights' : part === 'trunk' ? 'trunk' : part === 'frontLeft' || part === 'frontRight' ? 'doors' : 'windows') }
  const setMode = (mode: DriveMode) => dispatch({ type: 'DRIVE_MODE_SET', value: mode })
  return <div className="app-shell"><header className="topbar"><div className="brand"><div className="brand-mark">V</div><div><strong>VIBE <span>EV</span> X1</strong><small>INTELLIGENT CONTROL DESK</small></div></div><div className="topbar-center"><span className="connection"><span className="pulse-dot" />车辆在线</span><span className="topbar-divider" /><span className="location">⌖ 上海 · 晴 24°C</span></div><div className="topbar-right"><div className="quick-battery"><span>电量</span><strong>{state.battery}%</strong><i><b style={{ width: `${state.battery}%` }} /></i></div><button className="icon-button" aria-label="通知">♢<em /></button><div className="profile">LX<span>主驾驶</span></div></div></header><main className="dashboard"><StatusPanel state={state} dispatch={dispatch} /><section className="center-stage"><div className="stage-heading"><div><span className="eyebrow">VIBE EV X1 / CONCEPT SERIES</span><h1>你的智能出行空间</h1><p>点击车辆部件或使用语音，探索下一代人车交互。</p></div><button className="reset-view" onClick={() => { setSelectedPart(''); setResetKey((key) => key + 1) }}><span>⟳</span>恢复视角</button></div><VehicleScene state={state} dispatch={dispatch} onSelect={handleSelect} resetKey={resetKey} /><div className="stage-bottom"><div className="mode-switcher"><span>驾驶模式</span>{(['eco', 'comfort', 'sport', 'smart'] as DriveMode[]).map((mode) => <button key={mode} className={state.driveMode === mode ? 'active' : ''} onClick={() => setMode(mode)}>{modeLabels[mode]}</button>)}</div><div className="selected-hint">{selectedPart ? <><span className="selection-dot" />已选中：{selectedPart === 'windows' ? '车窗系统' : selectedPart === 'lights' ? '灯光系统' : selectedPart === 'trunk' ? '后备箱' : selectedPart}</> : '选择车身热点开始控制'}</div></div></section><aside className="right-rail"><SectionTitle eyebrow="QUICK CONTROL" title="快捷控制" action={<span className="muted">一键操作</span>} /><nav className="panel-tabs">{([['windows', '▱', '车窗'], ['doors', '▯', '车门'], ['lights', '✦', '灯光'], ['climate', '❄', '空调']] as [Panel, string, string][]).map(([key, icon, label]) => <button className={panel === key ? 'active' : ''} key={key} onClick={() => setPanel(key)}><Icon>{icon}</Icon><span>{label}</span></button>)}</nav><ControlPanel panel={panel} state={state} dispatch={dispatch} /><div className="right-divider" /><Assistant onCommand={runCommand} /></aside></main><History state={state} />{toast && <div className="toast"><span>✓</span>{toast}</div>}<footer className="footer"><span>VIBE OS 2.4.1</span><span>SIMULATION MODE · NO VEHICLE CONNECTION</span><span>© 2025 VIBE MOBILITY</span></footer></div>
}
