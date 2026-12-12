import React, { useEffect, useRef } from 'react';

export default function ConfirmDialog({ title, message, confirmLabel = 'Confirm', onConfirm, onCancel, busy = false, destructive = false }) {
    const cancelRef = useRef(null);
    useEffect(() => { cancelRef.current?.focus(); }, []);
    return <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
        <section role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 id="confirm-title" className="text-xl font-black text-slate-950">{title}</h2><p id="confirm-message" className="mt-3 text-sm leading-6 text-slate-600">{message}</p>
            <div className="mt-6 flex justify-end gap-3"><button ref={cancelRef} onClick={onCancel} disabled={busy} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700">Go back</button><button onClick={onConfirm} disabled={busy} className={`rounded-xl px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 ${destructive ? 'bg-rose-600 hover:bg-rose-700' : 'bg-violet-700 hover:bg-violet-800'}`}>{busy ? 'Working…' : confirmLabel}</button></div>
        </section>
    </div>;
}
