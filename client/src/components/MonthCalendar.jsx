import React, { useMemo } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';

export const localDateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export default function MonthCalendar({ month, events, selectedDate, onSelectDate, onPrevious, onNext, onToday }) {
    const cells = useMemo(() => {
        const year = month.getFullYear(); const monthIndex = month.getMonth();
        const first = new Date(year, monthIndex, 1); const offset = (first.getDay() + 6) % 7;
        const days = new Date(year, monthIndex + 1, 0).getDate();
        const rows = Math.ceil((offset + days) / 7) * 7;
        return Array.from({ length: rows }, (_, index) => {
            const date = new Date(year, monthIndex, index - offset + 1);
            return { date, inMonth: date.getMonth() === monthIndex, key: localDateKey(date) };
        });
    }, [month]);
    const eventsByDay = useMemo(() => {
        const mapped = new Map();
        events.forEach((booking) => {
            const event = booking.eventId || booking;
            if (!event?.date) return;
            const key = localDateKey(new Date(event.date));
            mapped.set(key, [...(mapped.get(key) || []), booking]);
        });
        return mapped;
    }, [events]);
    return <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><button aria-label="Previous month" onClick={onPrevious} className="rounded-lg border border-slate-300 p-2.5 text-slate-700 hover:bg-slate-50"><FaChevronLeft /></button><h2 className="min-w-40 text-center text-lg font-black text-slate-950">{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2><button aria-label="Next month" onClick={onNext} className="rounded-lg border border-slate-300 p-2.5 text-slate-700 hover:bg-slate-50"><FaChevronRight /></button></div><button onClick={onToday} className="rounded-lg border border-violet-200 px-3 py-2 text-sm font-bold text-violet-800 hover:bg-violet-50">Today</button></div>
        <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-bold uppercase tracking-wide text-slate-500 sm:gap-2 sm:text-xs">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => <div key={day} className="py-2">{day}</div>)}</div>
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">{cells.map(({ date, inMonth, key }) => {
            const dayEvents = eventsByDay.get(key) || [];
            const selected = localDateKey(selectedDate) === key;
            const today = localDateKey(new Date()) === key;
            return <button key={key} onClick={() => onSelectDate(date)} aria-pressed={selected} aria-label={`${date.toLocaleDateString(undefined, { dateStyle: 'full' })}, ${dayEvents.length} events`} className={`min-h-[72px] rounded-xl border p-1.5 text-left transition sm:min-h-24 sm:p-2.5 ${selected ? 'border-violet-500 bg-violet-50 ring-2 ring-violet-100' : 'border-slate-200 bg-white hover:border-violet-300'} ${!inMonth ? 'opacity-45' : ''}`}><span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${today ? 'bg-slate-950 text-white' : 'text-slate-700'}`}>{date.getDate()}</span><span className="mt-1 flex flex-wrap gap-1">{dayEvents.slice(0, 4).map((booking, index) => { const event = booking.eventId || booking; const status = event.eventStatus || (event.availableSeats <= 0 ? 'sold_out' : new Date(event.date) < new Date() ? 'completed' : 'upcoming'); return <i key={booking._id || `${key}-${index}`} title={`${event.title}${booking.status ? ` · ${booking.status}` : ` · ${status}`}`} className={`h-1.5 w-1.5 rounded-full ${status === 'completed' ? 'bg-slate-400' : status === 'sold_out' ? 'bg-rose-500' : status === 'cancelled' ? 'bg-amber-500' : 'bg-violet-600'}`} />; })}</span>{dayEvents.length > 0 && <span className="mt-1 hidden truncate text-[10px] font-semibold text-slate-600 sm:block">{dayEvents[0].eventId?.title || dayEvents[0].title}{dayEvents.length > 1 ? ` +${dayEvents.length - 1}` : ''}</span>}</button>;
        })}</div>
    </div>;
}
