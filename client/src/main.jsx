import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { ToastProvider } from './context/ToastContext'
import { EventActionsProvider } from './context/EventActionsContext'

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <ThemeProvider>
            <AuthProvider>
                <ToastProvider>
                    <EventActionsProvider>
                        <App />
                    </EventActionsProvider>
                </ToastProvider>
            </AuthProvider>
        </ThemeProvider>
    </React.StrictMode>,
)
