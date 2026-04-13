import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { SRSProvider } from './context/SRSContext'
import '../index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <SRSProvider>
      <App />
    </SRSProvider>
  </React.StrictMode>,
)
