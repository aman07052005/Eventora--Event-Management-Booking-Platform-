import React from 'react';
import { Link } from 'react-router-dom';
import { FaArrowRight, FaSignOutAlt, FaTicketAlt } from 'react-icons/fa';
import ThemeSelector from './ThemeSelector';

export default function DashboardShell({ title, subtitle, user, onLogout, navigation, current, onChange, children, action }) {
    return <div className="min-h-[calc(100vh-72px)] bg-slate-50">
        <div className="mx-auto grid grid-cols-[minmax(0,1fr)] max-w-[1500px] gap-7 px-4 py-6 sm:px-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:px-8 lg:py-9">
            <aside className="h-fit min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:sticky lg:top-24">
                <Link to="/" className="flex items-center gap-3 px-2 py-2"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-700 text-white"><FaTicketAlt /></span><span><strong className="block text-lg font-black text-slate-950">Eventora</strong><span className="text-xs text-slate-500">{title}</span></span></Link>
                <nav aria-label="Dashboard navigation" className="mt-5 flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
                    {navigation.map((item) => <button key={item.id} onClick={() => onChange(item.id)} aria-current={current === item.id ? 'page' : undefined} className={`whitespace-nowrap rounded-xl px-3.5 py-3 text-left text-sm font-semibold transition ${current === item.id ? 'bg-violet-50 text-violet-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'}`}><span className="mr-3 inline-flex w-5 justify-center">{item.icon}</span>{item.label}{item.count > 0 && <span className="ml-2 rounded-full bg-violet-700 px-2 py-0.5 text-[10px] font-bold text-white">{item.count}</span>}</button>)}
                </nav>
                <div className="mt-5 hidden rounded-xl bg-slate-950 p-4 text-white lg:block"><p className="text-xs font-bold uppercase tracking-widest text-violet-300">Your Eventora</p><p className="mt-2 text-sm font-bold">Find a day worth looking forward to.</p><Link to="/events" className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-white hover:text-violet-200">Discover events <FaArrowRight /></Link></div>
            </aside>
            <main className="min-w-0">
                <header className="mb-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-sm sm:px-7">
                    <div><p className="eyebrow">{subtitle}</p><h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">{title}</h1></div>
                    <div className="flex flex-wrap items-center justify-end gap-3"><div className="hidden text-right sm:block"><p className="text-sm font-bold text-slate-900">{user?.name}</p><p className="text-xs text-slate-500">{user?.email}</p></div><ThemeSelector compact /><button onClick={onLogout} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-slate-700 transition hover:border-violet-500 hover:text-violet-700"><FaSignOutAlt aria-hidden="true" /><span className="hidden sm:inline">Log out</span></button></div>
                </header>
                {action && <div className="mb-6 flex justify-end">{action}</div>}
                {children}
            </main>
        </div>
    </div>;
}

export function StatCard({ label, value, hint, icon, tone = 'violet' }) {
    const tones = { violet: 'bg-violet-100 text-violet-800', emerald: 'bg-emerald-100 text-emerald-800', amber: 'bg-amber-100 text-amber-800', blue: 'bg-sky-100 text-sky-800', slate: 'bg-slate-100 text-slate-700' };
    return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm font-semibold text-slate-500">{label}</p><p className="mt-2 text-3xl font-black tracking-tight text-slate-950">{value}</p></div><span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone] || tones.violet}`}>{icon}</span></div>{hint && <p className="mt-3 text-xs text-slate-500">{hint}</p>}</article>;
}

export function SectionCard({ title, description, action, children, className = '' }) {
    return <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 ${className}`}><div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-extrabold text-slate-950">{title}</h2>{description && <p className="mt-1 text-sm text-slate-500">{description}</p>}</div>{action}</div>{children}</section>;
}
