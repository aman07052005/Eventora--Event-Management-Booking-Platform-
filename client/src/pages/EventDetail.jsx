import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../utils/axios';
import { AuthContext } from '../context/AuthContext';
import { useEventActions } from '../context/EventActionsContext';
import { useToast } from '../context/ToastContext';
import { hasBlockingBooking } from '../utils/eventActionState';
import { FaCalendarAlt, FaMapMarkerAlt, FaShareAlt, FaTicketAlt, FaHeart } from 'react-icons/fa';
import EventCard, { formatPrice } from '../components/EventCard';
import EventImage from '../components/EventImage';
import { formatEventDate, formatEventTime } from '../utils/eventTime';

const EventDetail = () => {
    const { id } = useParams();
    const currentRouteId = useRef(id);
    currentRouteId.current = id;
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);
    const [event, setEvent] = useState(null);
    const [related, setRelated] = useState([]);
    const [loading, setLoading] = useState(true);
    const [otp, setOtp] = useState('');
    const [quantity, setQuantity] = useState(1);
    const [showOTP, setShowOTP] = useState(false);
    const [error, setError] = useState('');
    const [waitlistBusy, setWaitlistBusy] = useState(false);
    const { showToast } = useToast();
    const {
        wishlistIds, wishlistLoadingIds, wishlistReady, toggleWishlist,
        bookingByEventId, bookingLoadingIds, bookingCheckingIds,
        refreshBooking, runBookingAction, setBookingRecord,
    } = useEventActions();
    const eventId = event?._id ? String(event._id) : '';
    const isSaved = wishlistIds.has(eventId);
    const wishlistBusy = wishlistLoadingIds.has(eventId);
    const booking = bookingByEventId[eventId];
    const bookingBusy = bookingLoadingIds.has(eventId);
    const checkingBooking = bookingCheckingIds.has(eventId);
    const bookingCannotRepeat = hasBlockingBooking(booking);

    useEffect(() => {
        let active = true;
        setLoading(true); setError(''); setEvent(null); setRelated([]); setShowOTP(false); setOtp('');
        api.get(`/events/${id}`).then(async ({ data }) => {
            if (!active) return;
            setEvent(data);
            const { data: all } = await api.get('/events');
            if (active) setRelated(all.filter((candidate) => candidate._id !== data._id && candidate.category === data.category).slice(0, 3));
        }).catch((err) => { if (active) setError(err.response?.status === 404 ? 'This event could not be found.' : 'We couldn’t load this event. Check your connection and try again.'); }).finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [id]);

    useEffect(() => { if (user?.role === 'user') refreshBooking(id).catch(() => {}); }, [id, user?.role, refreshBooking]);

    const date = event ? new Date(event.date) : null;
    const completed = date && date <= new Date();
    const cancelled = event?.status === 'cancelled';
    const soldOut = event && Number(event.availableSeats) <= 0;
    const percent = event ? Math.round(((event.totalSeats - event.availableSeats) / event.totalSeats) * 100) : 0;
    const daysUntil = useMemo(() => date ? Math.max(0, Math.ceil((date - new Date()) / 86400000)) : null, [date]);

    const handleBooking = async () => {
        if (!user) { navigate('/login', { state: { from: `/events/${id}` } }); return; }
        if (user.isDemoSession && user.role !== 'user') {
            showToast('Administrator demo access is read-only. Try booking with the user demo.', { type: 'warning' });
            return;
        }
        try {
            await runBookingAction(eventId, async () => {
                if (user.isDemoSession) {
                    const { data } = await api.post(`/demo/bookings/${eventId}`);
                    setBookingRecord(eventId, data.booking);
                    showToast('Simulated booking created. It does not reserve seats or confirm real admission.', { type: 'success' });
                } else if (!showOTP) {
                    await api.post('/bookings/send-otp');
                    if (currentRouteId.current !== id) return;
                    setShowOTP(true);
                    showToast('A verification code was sent to your account email. Enter it to submit the booking request.', { type: 'info' });
                } else {
                    const { data } = await api.post('/bookings', { eventId, otp, quantity });
                    setBookingRecord(eventId, data.booking);
                    if (currentRouteId.current === id) { setShowOTP(false); setOtp(''); }
                    showToast('Booking request submitted successfully. Your booking is pending organizer approval.', { type: 'success' });
                    const { data: updatedEvent } = await api.get(`/events/${eventId}`);
                    if (currentRouteId.current === id) setEvent(updatedEvent);
                }
            });
        } catch (err) {
            showToast(err.response?.data?.message || err.message || 'Unable to complete the request. Please try again.', { type: 'error' });
            refreshBooking(eventId).catch(() => {});
        }
    };
    const joinWaitlist = async () => { if (!user) { navigate('/login', { state: { from: `/events/${id}` } }); return; } if (waitlistBusy) return; setWaitlistBusy(true); try { const route = user.isDemoSession ? `/demo/waitlist/${eventId}` : `/dashboard/user/waitlist/${eventId}`; const { data } = await api.post(route); showToast(data.message, { type: 'success' }); } catch (err) { showToast(err.response?.data?.message || 'Unable to join the waitlist. Please try again.', { type: 'error' }); } finally { setWaitlistBusy(false); } };
    const handleWishlist = async () => {
        if (!user) { navigate('/login', { state: { from: `/events/${id}` } }); return; }
        if (user.role !== 'user' || wishlistBusy || !wishlistReady) return;
        try {
            const result = await toggleWishlist(eventId);
            if (result) showToast(result.saved ? 'Event saved to your wishlist.' : 'Event removed from your wishlist.', { type: 'success' });
        } catch (err) { showToast(err.response?.data?.message || 'Unable to update your wishlist. Please try again.', { type: 'error' }); }
    };

    const downloadCalendar = () => {
        const start = date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
        const end = new Date(event.endDate || date.getTime() + 2 * 60 * 60 * 1000).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
        const escape = (value) => String(value).replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
        const content = `BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Eventora//Events//EN\nBEGIN:VEVENT\nUID:${event._id}@eventora\nDTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}\nDTSTART:${start}\nDTEND:${end}\nSUMMARY:${escape(event.title)}\nLOCATION:${escape(event.location)}\nDESCRIPTION:${escape(event.description)}\nEND:VEVENT\nEND:VCALENDAR`;
        const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
        const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`; anchor.click(); URL.revokeObjectURL(url);
    };
    const shareEvent = async () => {
        const shareData = { title: event.title, text: `Join me at ${event.title}`, url: window.location.href };
        try { if (navigator.share) await navigator.share(shareData); else { await navigator.clipboard.writeText(shareData.url); showToast('Event link copied to clipboard.', { type: 'success' }); } }
        catch { showToast('Sharing was cancelled or unavailable.', { type: 'warning' }); }
    };

    if (loading) return <div className="mx-auto max-w-7xl animate-pulse px-5 py-12"><div className="h-80 rounded-3xl bg-slate-200" /><div className="mt-8 h-10 w-2/3 rounded bg-slate-200" /><div className="mt-4 h-5 w-1/2 rounded bg-slate-200" /></div>;
    if (error && !event) return <div className="mx-auto max-w-3xl px-5 py-20 text-center"><h1 className="text-3xl font-black text-slate-900">Event unavailable</h1><p className="mt-3 text-slate-600">{error}</p><Link to="/events" className="mt-6 inline-block font-bold text-violet-700">Browse all events →</Link></div>;

    return <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 text-sm text-slate-500"><Link to="/" className="hover:text-violet-700">Discover</Link><span className="mx-2">/</span><Link to="/events" className="hover:text-violet-700">Events</Link><span className="mx-2">/</span><span className="text-slate-800">{event.category}</span></nav>
        <div className="relative h-64 overflow-hidden rounded-3xl bg-slate-200 sm:h-96 lg:h-[470px]"><EventImage src={event.image} alt={`${event.title}, ${event.category} event photograph`} containerClassName="absolute inset-0" className="h-full w-full object-cover" loading="eager" fallbackLabel={event.category} /><div className="absolute inset-0 z-10 bg-gradient-to-t from-slate-950/80 via-slate-950/10 to-transparent" /><div className="absolute bottom-6 left-6 right-6 z-20 sm:bottom-9 sm:left-9"><span className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-violet-800">{event.category}</span>{event.demoId && <span className="ml-2 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-700">Fictional demo event</span>}<h1 className="mt-4 max-w-4xl text-3xl font-black leading-tight text-white sm:text-5xl">{event.title}</h1></div></div>
        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
            <article>
                <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 pb-6"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-100 text-xl font-black text-violet-800">{(event.createdBy?.name || 'E')[0]}</div><div><p className="font-bold text-slate-900">Hosted by {event.createdBy?.name || 'Eventora community'}</p><p className="text-sm text-slate-500">Organizer</p></div><button onClick={shareEvent} className="ml-auto inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:border-violet-500 hover:text-violet-700"><FaShareAlt /> Share</button>{user?.role !== 'admin' && <button disabled={wishlistBusy || (user?.role === 'user' && !wishlistReady)} onClick={handleWishlist} aria-pressed={isSaved} aria-busy={wishlistBusy} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-violet-800 hover:border-violet-500 disabled:cursor-wait disabled:opacity-50"><FaHeart /> {isSaved ? 'Saved' : 'Save event'}</button>}<button onClick={downloadCalendar} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:border-violet-500 hover:text-violet-700"><FaCalendarAlt /> Add to calendar</button></div>
                <div className="grid gap-5 py-7 sm:grid-cols-2"><div className="flex gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-800"><FaCalendarAlt /></span><div><p className="font-bold text-slate-900">{formatEventDate(date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p><p className="mt-1 text-sm text-slate-500">{formatEventTime(date)} · Asia/Kolkata</p></div></div><div className="flex gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-800"><FaMapMarkerAlt /></span><div><p className="font-bold text-slate-900">{event.location}</p><p className="mt-1 text-sm text-slate-500">Event venue</p></div></div></div>
                <div className="border-t border-slate-200 py-7"><h2 className="text-2xl font-black text-slate-900">About this event</h2><p className="mt-4 whitespace-pre-line text-base leading-8 text-slate-600">{event.description}</p></div>
                <div className="border-t border-slate-200 py-7"><h2 className="text-xl font-black text-slate-900">Availability</h2><div className="mt-4 flex items-center justify-between text-sm"><span className="font-semibold text-slate-700">{event.availableSeats} of {event.totalSeats} places remaining</span><span className="text-slate-500">{percent}% reserved</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-violet-600" style={{ width: `${Math.min(100, percent)}%` }} /></div></div>
                {related.length > 0 && <section className="border-t border-slate-200 py-8"><h2 className="text-2xl font-black text-slate-900">More in {event.category}</h2><div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{related.map((item) => <EventCard key={item._id} event={item} />)}</div></section>}
            </article>
            <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-lg lg:sticky lg:top-24"><div className="flex items-end justify-between"><div><p className="text-sm font-semibold text-slate-500">Ticket price</p><p className="mt-1 text-3xl font-black text-slate-950">{formatPrice(event.ticketPrice)}<span className="ml-1 text-sm font-medium text-slate-500">/ person</span></p></div><FaTicketAlt className="text-2xl text-violet-700" /></div>
                {!completed && !cancelled && !soldOut && <div className="mt-5"><label htmlFor="ticket-quantity" className="mb-2 block text-sm font-bold text-slate-800">Tickets</label><select id="ticket-quantity" className="form-field" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} disabled={showOTP}>{Array.from({ length: Math.min(10, event.availableSeats) }, (_, index) => index + 1).map((count) => <option key={count} value={count}>{count} {count === 1 ? 'ticket' : 'tickets'}</option>)}</select><div className="mt-3 flex justify-between border-t border-slate-100 pt-3 text-sm"><span className="text-slate-600">{quantity} × {formatPrice(event.ticketPrice)}</span><strong className="text-slate-900">{formatPrice(event.ticketPrice * quantity)}</strong></div></div>}
                {!completed && !cancelled && <p className="mt-5 rounded-xl bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-900">{daysUntil === 0 ? 'Happening today' : `${daysUntil} days until this event`}</p>}
                {showOTP && <div className="mt-5"><label htmlFor="booking-otp" className="mb-2 block text-sm font-bold text-slate-800">Verification code</label><p className="mb-2 text-xs text-slate-500">Enter the 6-digit code sent to your email.</p><input id="booking-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} className="form-field text-center text-lg font-bold tracking-[0.3em]" placeholder="000000" /></div>}
                {soldOut && !completed && !cancelled && <button onClick={joinWaitlist} disabled={waitlistBusy} className="mt-5 w-full rounded-xl border border-violet-300 bg-white px-5 py-3 font-bold text-violet-800 hover:bg-violet-50 disabled:opacity-50">{waitlistBusy ? 'Joining…' : 'Join the waitlist'}</button>}
                <button onClick={handleBooking} disabled={bookingBusy || checkingBooking || (user?.role === 'user' && !wishlistReady) || bookingCannotRepeat || completed || cancelled || soldOut || (showOTP && otp.length !== 6)} aria-busy={bookingBusy || checkingBooking} className="mt-5 w-full rounded-xl bg-violet-700 px-5 py-4 font-bold text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-slate-300">{bookingBusy ? 'Please wait…' : checkingBooking || (user?.role === 'user' && !wishlistReady) ? 'Checking your booking…' : completed ? 'Event completed' : cancelled ? 'Event cancelled' : soldOut ? 'Sold out' : booking?.status === 'pending' ? 'Pending organizer approval' : booking?.status === 'confirmed' ? booking.demo ? 'Demo booking simulated' : 'Booking confirmed' : booking?.status === 'rejected' ? 'Request declined' : showOTP ? 'Verify & request place' : user ? 'Request a place' : 'Log in to book'}</button>
                {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
                <p className="mt-4 text-center text-xs leading-5 text-slate-500">Organizers review requests manually. Eventora does not process payments.</p>
            </aside>
        </div>
    </div>;
};

export default EventDetail;
