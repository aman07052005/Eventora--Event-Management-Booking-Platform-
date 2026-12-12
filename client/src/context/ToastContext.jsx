import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { FaCheckCircle, FaExclamationCircle, FaInfoCircle, FaTimes, FaExclamationTriangle } from 'react-icons/fa';

const ToastContext = createContext(null);
const icons = {
    success: FaCheckCircle,
    error: FaExclamationCircle,
    warning: FaExclamationTriangle,
    info: FaInfoCircle,
};

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const nextId = useRef(0);
    const timers = useRef(new Map());

    const dismissToast = useCallback((id) => {
        const timer = timers.current.get(id);
        if (timer) window.clearTimeout(timer);
        timers.current.delete(id);
        setToasts((current) => current.filter((toast) => toast.id !== id));
    }, []);

    const showToast = useCallback((message, { type = 'info', duration = 4000 } = {}) => {
        if (typeof message !== 'string' || !message.trim()) return null;
        const id = ++nextId.current;
        setToasts((current) => [...current, { id, message: message.trim(), type: icons[type] ? type : 'info' }]);
        if (duration > 0) timers.current.set(id, window.setTimeout(() => dismissToast(id), duration));
        return id;
    }, [dismissToast]);

    useEffect(() => () => {
        timers.current.forEach((timer) => window.clearTimeout(timer));
        timers.current.clear();
    }, []);

    const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast]);
    return <ToastContext.Provider value={value}>
        {children}
        <div className="eventora-toast-region" aria-label="Notifications">
            {toasts.map((toast) => {
                const Icon = icons[toast.type];
                return <div key={toast.id} className={`eventora-toast eventora-toast--${toast.type}`} role={toast.type === 'error' ? 'alert' : 'status'} aria-live={toast.type === 'error' ? 'assertive' : 'polite'}>
                    <Icon aria-hidden="true" className="eventora-toast__icon" />
                    <p className="eventora-toast__message">{toast.message}</p>
                    <button type="button" className="eventora-toast__dismiss" onClick={() => dismissToast(toast.id)} aria-label="Dismiss notification"><FaTimes aria-hidden="true" /></button>
                </div>;
            })}
        </div>
    </ToastContext.Provider>;
}

export function useToast() {
    const value = useContext(ToastContext);
    if (!value) throw new Error('useToast must be used inside ToastProvider.');
    return value;
}
