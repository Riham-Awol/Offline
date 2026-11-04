import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/global.css'
import './styles/ui.css'

ReactDOM.createRoot(document.getElementById('root')).render(<App />)

// For the curious ones who open the console.
console.log(
  '%cOFFLINE®%c\nYou opened the console. That is exactly the kind of curiosity we like.\nNow try typing "live" on the page. Then close the laptop and go outside.',
  'font: 900 28px Archivo, sans-serif; letter-spacing: -1px; color: #f5f5f7; background: #07080c; padding: 8px 14px;',
  'font: 12px JetBrains Mono, monospace; color: #777d8d;',
)

if (import.meta.env.DEV) {
  import('gsap').then((m) => (window.__gsap = m.default))
  import('./lib/store').then((m) => (window.__store = m))
}
