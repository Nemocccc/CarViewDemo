import { createContext, useContext, useMemo, useReducer, type Dispatch, type PropsWithChildren } from 'react'
import { initialVehicleState, vehicleReducer } from './vehicleReducer'
import type { VehicleAction, VehicleState } from '../types/vehicle'

type VehicleContextValue = { state: VehicleState; dispatch: Dispatch<VehicleAction> }
const VehicleContext = createContext<VehicleContextValue | null>(null)

export function VehicleProvider({ children }: PropsWithChildren) {
  const [state, dispatch] = useReducer(vehicleReducer, initialVehicleState)
  const value = useMemo(() => ({ state, dispatch }), [state])
  return <VehicleContext.Provider value={value}>{children}</VehicleContext.Provider>
}

export function useVehicle() {
  const value = useContext(VehicleContext)
  if (!value) throw new Error('useVehicle must be used inside VehicleProvider')
  return value
}
