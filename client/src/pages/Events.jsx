import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../utils/axios';
import EventCard from '../components/EventCard';
import { filterEvents } from '../utils/filterEvents';

export const EVENT_CATEGORIES = ['Technology', 'Music', 'Business', 'Art', 'Food & Drink', 'Sports', 'Wellness', 'Education', 'Community', 'Travel', 'Gaming & Esports', 'Fashion & Design', 'Science & Astronomy', 'Environment & Sustainability', 'Literature & Poetry', 'Photography & Cinematography', 'Automobile & Mobility', 'Community & Social Impact', 'Family & Recreation', 'Comedy & Performing Arts'];

export default function Events() {
    const [params, setParams] = useSearchParams();
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [shown, setShown] = useState(12);
    const [filters, setFilters] = useState(() => Object.fromEntries(['search','category','city','date','minPrice','maxPrice','free','available','sort','when'].map((key) => [key, params.get(key) || (key === 'sort' ? 'date' : '')])));

    useEffect(() => {
        setLoading(true); setError('');
        api.get('/events').then(({ data }) => setEvents(data)).catch(() => setError('We couldn’t load events right now. Check your connection and try again.')).finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        const next = new URLSearchParams();
        Object.entries(filters).forEach(([key, value]) => { if (value && !(key === 'sort' && value === 'date')) next.set(key, value); });
        setParams(next, { replace: true }); setShown(12);
    }, [filters, setParams]);

    const cities = useMemo(() => [...new Set(events.map((e) => e.location.split(',').pop().trim()))].sort(), [events]);
    const results = useMemo(() => filterEvents(events, filters), [events, filters]);

    const update = (key) => (e) => setFilters((current) => ({ ...current, [key]: e.target.type === 'checkbox' ? (e.target.checked ? 'true' : '') : e.target.value }));
    const clear = () => setFilters({ search: '', category: '', city: '', date: '', minPrice: '', maxPrice: '', free: '', available: '', sort: 'date', when: '' });
    const field = 'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-violet-600 focus:ring-4 focus:ring-violet-100';

    return <div className="mx-auto w-full min-w-0 max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8"><p className="eyebrow">Find your next experience</p><h1 className="mt-2 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">Discover events</h1><p className="mt-3 max-w-2xl text-slate-600">Explore gatherings, workshops, and live experiences happening around you.</p></div>
        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-label="Event filters">
            <div className="mb-4 flex flex-wrap gap-2">{[['Today','today'],['This weekend','weekend'],['Upcoming','upcoming'],['Available now','available']].map(([label,value]) => <button type="button" key={value} aria-pressed={filters.when === value} onClick={() => setFilters((current) => ({ ...current, when: current.when === value ? '' : value }))} className={`rounded-full border px-3.5 py-2 text-xs font-bold transition ${filters.when === value ? 'border-violet-700 bg-violet-700 text-white' : 'border-slate-200 text-slate-700 hover:border-violet-400 hover:text-violet-700'}`}>{label}</button>)}</div>
            <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="sm:col-span-2"><span className="sr-only">Search events or locations</span><input className={field} value={filters.search} onChange={update('search')} placeholder="Search events or locations" /></label>
                <label><span className="sr-only">Category</span><select className={field} value={filters.category} onChange={update('category')}><option value="">All categories</option>{EVENT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
                <label><span className="sr-only">City</span><select className={field} value={filters.city} onChange={update('city')}><option value="">All cities</option>{cities.map((c) => <option key={c}>{c}</option>)}</select></label>
                <label><span className="sr-only">Event date</span><input aria-label="Event date" type="date" className={field} value={filters.date} onChange={update('date')} /></label>
                <label><span className="sr-only">Minimum price</span><input aria-label="Minimum ticket price" type="number" min="0" className={field} value={filters.minPrice} onChange={update('minPrice')} placeholder="Min price" /></label>
                <label><span className="sr-only">Maximum price</span><input aria-label="Maximum ticket price" type="number" min="0" className={field} value={filters.maxPrice} onChange={update('maxPrice')} placeholder="Max price" /></label>
                <label><span className="sr-only">Sort events</span><select className={field} value={filters.sort} onChange={update('sort')}><option value="date">Soonest first</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></label>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap gap-x-6 gap-y-3"><label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={filters.free === 'true'} onChange={update('free')} className="h-4 w-4 accent-violet-700" />Free events</label><label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={filters.available === 'true'} onChange={update('available')} className="h-4 w-4 accent-violet-700" />Availability</label></div>
                <button className="text-sm font-bold text-violet-700 hover:text-violet-900" onClick={clear}>Clear filters</button>
            </div>
        </section>
        <div className="mb-5 flex items-center justify-between"><p className="text-sm font-semibold text-slate-600" aria-live="polite">{loading ? 'Loading events…' : `${results.length} ${results.length === 1 ? 'event' : 'events'} found`}</p></div>
        {error ? <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center"><p className="font-semibold text-rose-800">{error}</p><button onClick={() => { setError(''); setLoading(true); api.get('/events').then(({ data }) => setEvents(data)).catch(() => setError('We couldn’t load events right now. Check your connection and try again.')).finally(() => setLoading(false)); }} className="mt-4 rounded-lg bg-slate-900 px-5 py-2.5 font-bold text-white">Try again</button></div>
        : loading ? <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3,4,5,6].map((n) => <div key={n} className="h-[390px] animate-pulse rounded-2xl bg-slate-200" />)}</div>
        : results.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center"><h2 className="text-xl font-bold text-slate-900">No events match those filters</h2><p className="mt-2 text-slate-600">Try another city or remove a filter.</p><button className="mt-5 font-bold text-violet-700" onClick={clear}>Clear all filters</button></div>
        : <><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{results.slice(0, shown).map((event) => <EventCard key={event._id} event={event} />)}</div>{shown < results.length && <div className="mt-10 text-center"><button onClick={() => setShown((value) => value + 12)} className="rounded-xl border border-slate-300 bg-white px-6 py-3 font-bold text-slate-800 transition hover:border-violet-600 hover:text-violet-700">Load more events</button></div>}</>}
    </div>;
}
