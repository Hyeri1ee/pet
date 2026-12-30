import { createRoot } from 'react-dom/client'
import '../common.css'
import './record.css'
import { App } from './App'
import { enterWindow } from '../shared-ui/windowMotion'

void enterWindow()
createRoot(document.getElementById('root')!).render(<App />)
