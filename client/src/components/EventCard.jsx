import React, { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaCalendarAlt, FaMapMarkerAlt, FaRegClock, FaHeart, FaRegHeart } from 'react-icons/fa';
import { AuthContext } from '../context/AuthContext';
import api from '../utils/axios';
import { formatEventDate, formatEventTime } from '../utils/eventTime';

export const formatPrice = (price) => Number(price) === 0 ? 'Free' : `₹${Number(price).toLocaleString('en-IN')}`;

const EventCard = ({ event }) => {
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const [saved, setSaved] = useState(false);
    const [notice, setNotice] = useState('');
    useEffect(() => { let active = true; if (user?.role === 'user') { const route = user.isDemoSession ? '/demo/workspace' : '/dashboard/user/wishlist'; api.get(route).then(({ data }) => { if (!active) return; const items = user.isDemoSession ? data.wishlist : data; setSaved(items.some((item) => (item.eventId?._id || item.eventId) === event._id)); }).catch(() => {}); } return () => { active = false; }; }, [event._id, user]);
    const toggleSaved = async (e) => { e.preventDefault(); e.stopPropagation(); if (!user) return navigate('/login', { state: { from: `/events/${event._id}` } }); if (user.role !== 'user') return; try { const route = user.isDemoSession ? `/demo/wishlist/${event._id}` : `/dashboard/user/wishlist/${event._id}`; if (saved) await api.delete(route); else await api.post(route); setSaved(!saved); setNotice(saved ? 'Removed from wishlist' : 'Saved to wishlist'); window.setTimeout(() => setNotice(''), 2200); } catch (error) { setNotice(error.response?.data?.message || 'Could not update wishlist'); } };
    const status = event.eventStatus || (event.status === 'cancelled' ? 'cancelled' : new Date(event.date) <= new Date() ? 'completed' : Number(event.availableSeats) <= 0 ? 'sold_out' : 'upcoming');
    const soldOut = status === 'sold_out';
    return (
        <article className="event-card group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
            <Link to={`/events/${event._id}`} className="block focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-300" aria-label={`View details for ${event.title}`}>
                <div className="relative h-56 overflow-hidden bg-slate-100">
                    <img src={event.image?.startsWith('/') ? event.image : `/images/events/eventora-demo-01-01.svg`} alt={`${event.title} event artwork`} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" onError={(e) => { e.currentTarget.src = '/images/events/eventora-demo-01-01.svg'; }} />
                    <div className="absolute inset-0 -z-0 flex items-center justify-center bg-gradient-to-br from-violet-100 to-slate-200 text-lg font-bold text-slate-500">{event.category}</div>
                    <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-violet-800 shadow-sm">{event.category}</span>
                    {event.demoId && <span className="absolute left-4 bottom-4 rounded-full bg-slate-950/85 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-white">Demo listing</span>}
                    {soldOut && <span className="absolute right-4 top-4 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">Sold out</span>}
                    {(status === 'completed' || status === 'cancelled') && <span className="absolute right-4 top-4 rounded-full bg-slate-700 px-3 py-1 text-xs font-semibold text-white">{status === 'completed' ? 'Completed' : 'Cancelled'}</span>}
                    <span className="absolute bottom-4 right-4 rounded-lg bg-white px-3 py-1.5 text-sm font-bold text-slate-900 shadow-sm">{formatPrice(event.ticketPrice)}</span>
                </div>
                <div className="p-5">
                    <h3 className="line-clamp-2 min-h-[3.5rem] text-xl font-bold leading-snug text-slate-900">{event.title}</h3>
                    <div className="mt-4 space-y-2 text-sm text-slate-600">
                        <p className="flex items-center gap-2"><FaCalendarAlt className="text-violet-600" aria-hidden="true" />{formatEventDate(event.date)}</p>
                        <p className="flex items-center gap-2"><FaRegClock className="text-violet-600" aria-hidden="true" />{formatEventTime(event.date)}</p>
                        <p className="flex items-center gap-2"><FaMapMarkerAlt className="text-violet-600" aria-hidden="true" />{event.location}</p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                        <span>{status === 'completed' ? 'Event completed' : status === 'cancelled' ? 'Event cancelled' : soldOut ? 'No seats remaining' : `${event.availableSeats} places available`}</span>
                        <span className="font-semibold text-violet-700">View event <span aria-hidden="true">→</span></span>
                    </div>
                </div>
            </Link>
            {user?.role !== 'admin' && <button type="button" onClick={toggleSaved} aria-label={saved ? `Remove ${event.title} from wishlist` : `Save ${event.title} to wishlist`} aria-pressed={saved} className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-rose-600 shadow transition hover:scale-105">{saved ? <FaHeart /> : <FaRegHeart />}</button>}
            {notice && <span role="status" className="absolute right-3 top-14 z-10 rounded-lg bg-slate-950/90 px-3 py-2 text-xs font-semibold text-white">{notice}</span>}
        </article>
    );
};

export default EventCard;
