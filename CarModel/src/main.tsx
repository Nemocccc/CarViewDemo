import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { VehicleProvider } from './state/VehicleContext'
import App from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <VehicleProvider>
      <App />
    </VehicleProvider>
  </StrictMode>,
)
