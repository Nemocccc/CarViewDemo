export type WindowTarget = 'frontLeft' | 'frontRight' | 'rearLeft' | 'rearRight'
export type DoorTarget = 'frontLeft' | 'frontRight' | 'rearLeft' | 'rearRight'
export type LightTarget = 'lowBeam' | 'highBeam' | 'hazard'
export type DriveMode = 'eco' | 'comfort' | 'sport' | 'smart'

export type VehicleAction =
  | { type: 'WINDOW_SET'; target: WindowTarget; value: number }
  | { type: 'WINDOWS_SET_ALL'; value: number }
  | { type: 'DOOR_SET'; target: DoorTarget; open: boolean }
  | { type: 'TRUNK_SET'; open: boolean }
  | { type: 'LIGHT_SET'; target: LightTarget; enabled: boolean }
  | { type: 'AC_SET'; enabled: boolean }
  | { type: 'AC_TEMPERATURE_SET'; value: number }
  | { type: 'DRIVE_MODE_SET'; value: DriveMode }
  | { type: 'CHARGING_PORT_SET'; open: boolean }
  | { type: 'RESET_VIEW' }

export type HistoryItem = {
  id: number
  label: string
  detail: string
  time: string
  tone?: 'default' | 'success' | 'warning'
}

export type VehicleState = {
  online: boolean
  battery: number
  range: number
  driveMode: DriveMode
  windows: Record<WindowTarget, number>
  doors: Record<DoorTarget, boolean>
  trunk: boolean
  lights: Record<LightTarget, boolean>
  airConditioner: { enabled: boolean; temperature: number }
  chargingPort: boolean
  history: HistoryItem[]
}
