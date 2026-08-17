import type { HistoryItem, VehicleAction, VehicleState } from '../types/vehicle'

export const initialVehicleState: VehicleState = {
  online: true,
  battery: 82,
  range: 436,
  driveMode: 'smart',
  windows: { frontLeft: 0, frontRight: 0, rearLeft: 0, rearRight: 0 },
  doors: { frontLeft: false, frontRight: false, rearLeft: false, rearRight: false },
  trunk: false,
  lights: { lowBeam: true, highBeam: false, hazard: false },
  airConditioner: { enabled: true, temperature: 22 },
  chargingPort: false,
  history: [
    { id: 1, label: '系统上线', detail: '车辆状态同步完成', time: '刚刚', tone: 'success' },
    { id: 2, label: '智能模式', detail: '驾驶模式已切换', time: '08:41', tone: 'default' },
  ],
}

const windowNames: Record<keyof VehicleState['windows'], string> = {
  frontLeft: '左前车窗', frontRight: '右前车窗', rearLeft: '左后车窗', rearRight: '右后车窗',
}
const doorNames: Record<keyof VehicleState['doors'], string> = {
  frontLeft: '左前车门', frontRight: '右前车门', rearLeft: '左后车门', rearRight: '右后车门',
}
const lightNames: Record<keyof VehicleState['lights'], string> = {
  lowBeam: '近光灯', highBeam: '远光灯', hazard: '双闪',
}

function clock() {
  return new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit' }).format(new Date())
}
function addHistory(state: VehicleState, item: Omit<HistoryItem, 'id' | 'time'>): HistoryItem[] {
  return [{ ...item, id: Date.now(), time: clock() }, ...state.history].slice(0, 6)
}

export function vehicleReducer(state: VehicleState, action: VehicleAction): VehicleState {
  switch (action.type) {
    case 'WINDOW_SET': {
      const value = Math.max(0, Math.min(1, action.value))
      const open = value > 0
      return {
        ...state,
        windows: { ...state.windows, [action.target]: value },
        history: addHistory(state, { label: `${windowNames[action.target]}${open ? '打开' : '关闭'}`, detail: `${Math.round(value * 100)}% · 控制台`, tone: 'success' }),
      }
    }
    case 'WINDOWS_SET_ALL': {
      const value = Math.max(0, Math.min(1, action.value))
      return {
        ...state,
        windows: { frontLeft: value, frontRight: value, rearLeft: value, rearRight: value },
        history: addHistory(state, { label: value > 0 ? '全部车窗打开' : '全部车窗关闭', detail: `${Math.round(value * 100)}% · 全车同步`, tone: 'success' }),
      }
    }
    case 'DOOR_SET':
      return { ...state, doors: { ...state.doors, [action.target]: action.open }, history: addHistory(state, { label: `${doorNames[action.target]}${action.open ? '打开' : '关闭'}`, detail: '电动门控 · 已执行', tone: 'success' }) }
    case 'TRUNK_SET':
      return { ...state, trunk: action.open, history: addHistory(state, { label: `后备箱${action.open ? '打开' : '关闭'}`, detail: '尾部舱门 · 已执行', tone: 'success' }) }
    case 'LIGHT_SET':
      return { ...state, lights: { ...state.lights, [action.target]: action.enabled }, history: addHistory(state, { label: `${lightNames[action.target]}${action.enabled ? '开启' : '关闭'}`, detail: action.target === 'hazard' ? '安全警示 · 已执行' : '灯光系统 · 已执行', tone: action.enabled ? 'warning' : 'default' }) }
    case 'AC_SET':
      return { ...state, airConditioner: { ...state.airConditioner, enabled: action.enabled }, history: addHistory(state, { label: `智能空调${action.enabled ? '开启' : '关闭'}`, detail: `${state.airConditioner.temperature}°C · 舒适模式`, tone: 'success' }) }
    case 'AC_TEMPERATURE_SET': {
      const value = Math.max(16, Math.min(30, action.value))
      return { ...state, airConditioner: { ...state.airConditioner, temperature: value }, history: addHistory(state, { label: `空调温度 ${value}°C`, detail: '座舱温度 · 已更新', tone: 'default' }) }
    }
    case 'DRIVE_MODE_SET':
      return { ...state, driveMode: action.value, history: addHistory(state, { label: `${action.value.toUpperCase()} 驾驶模式`, detail: '动力响应 · 已更新', tone: 'success' }) }
    case 'CHARGING_PORT_SET':
      return { ...state, chargingPort: action.open, history: addHistory(state, { label: `充电口${action.open ? '打开' : '关闭'}`, detail: '能源接口 · 已执行', tone: 'success' }) }
    case 'RESET_VIEW':
      return state
    default:
      return state
  }
}
