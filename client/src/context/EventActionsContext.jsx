import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AuthContext } from './AuthContext';
import api from '../utils/axios';
import { withEventActionLock } from '../utils/eventActionLock';
import { updateEventMembership } from '../utils/eventActionState';

const EventActionsContext = createContext(null);
const EMPTY_SET = new Set();
const emptyWishlist = (principal, ready = false) => ({ principal, ids: new Set(), loadingIds: new Set(), ready });
const emptyBookings = (principal) => ({ principal, byEventId: {}, loadingIds: new Set(), checkingIds: new Set() });
const idOfWishlistItem = (item) => String(item?.eventId?._id || item?.eventId || '');

export function EventActionsProvider({ children }) {
    const { user } = useContext(AuthContext);
    const token = user?.isDemoSession ? localStorage.getItem('token') : '';
    const principal = user?.role === 'user'
        ? user.isDemoSession ? `demo:${token || 'active'}` : `user:${user.id || user._id || user.email}`
        : '';
    const principalRef = useRef(principal);
    principalRef.current = principal;
    const [wishlistState, setWishlistState] = useState(() => emptyWishlist('', true));
    const [bookingState, setBookingState] = useState(() => emptyBookings(''));
    const wishlistMatches = wishlistState.principal === principal;
    const bookingMatches = bookingState.principal === principal;
    const wishlistIds = wishlistMatches ? wishlistState.ids : EMPTY_SET;
    const wishlistLoadingIds = wishlistMatches ? wishlistState.loadingIds : EMPTY_SET;
    const wishlistReady = !principal || (wishlistMatches && wishlistState.ready);
    const bookingByEventId = bookingMatches ? bookingState.byEventId : {};
    const bookingLoadingIds = bookingMatches ? bookingState.loadingIds : EMPTY_SET;
    const bookingCheckingIds = bookingMatches ? bookingState.checkingIds : EMPTY_SET;
    const wishlistLocks = useRef(new Set());
    const bookingLocks = useRef(new Set());

    useEffect(() => {
        let active = true;
        wishlistLocks.current.clear();
        bookingLocks.current.clear();
        if (!principal) {
            setWishlistState(emptyWishlist('', true));
            setBookingState(emptyBookings(''));
            return () => { active = false; };
        }

        setWishlistState(emptyWishlist(principal));
        setBookingState(emptyBookings(principal));
        const load = user.isDemoSession
            ? api.get('/demo/workspace').then(({ data }) => ({ wishlist: data.wishlist || [], bookings: data.bookings || [] }))
            : Promise.all([api.get('/dashboard/user/wishlist'), api.get('/dashboard/user/bookings', { params: { page: 1, limit: 50 } })])
                .then(([wishlist, bookings]) => ({ wishlist: wishlist.data, bookings: bookings.data.items }));
        load.then(({ wishlist, bookings }) => {
            if (!active || principalRef.current !== principal) return;
            const byEventId = user.isDemoSession
                ? Object.fromEntries(bookings.map((booking) => [String(booking.eventId), booking]))
                : Object.fromEntries(bookings.filter((booking) => booking.eventId?._id).map((booking) => [String(booking.eventId._id), booking]));
            setWishlistState({ principal, ids: new Set(wishlist.map(idOfWishlistItem).filter(Boolean)), loadingIds: new Set(), ready: true });
            setBookingState({ principal, byEventId, loadingIds: new Set(), checkingIds: new Set() });
        }).catch(() => {
            if (!active || principalRef.current !== principal) return;
            setWishlistState(emptyWishlist(principal, true));
        });
        return () => { active = false; };
    }, [principal, user?.isDemoSession]);

    const toggleWishlist = useCallback(async (eventId, desiredSaved) => {
        const id = String(eventId);
        if (!user || user.role !== 'user') throw new Error('Sign in with a user account to save events.');
        const lock = `${principal}:${id}`;
        return withEventActionLock(wishlistLocks.current, lock, async () => {
            setWishlistState((current) => {
                const base = current.principal === principal ? current : emptyWishlist(principal);
                return { ...base, loadingIds: new Set(base.loadingIds).add(id) };
            });
            const saved = typeof desiredSaved === 'boolean' ? desiredSaved : !wishlistIds.has(id);
            try {
                const route = user.isDemoSession ? `/demo/wishlist/${id}` : `/dashboard/user/wishlist/${id}`;
                const response = saved ? await api.post(route) : await api.delete(route);
                if (principalRef.current !== principal) return null;
                setWishlistState((current) => {
                    const base = current.principal === principal ? current : emptyWishlist(principal);
                    return { ...base, ids: updateEventMembership(base.ids, id, saved), ready: true };
                });
                return { saved, message: response.data?.message };
            } finally {
                if (principalRef.current === principal) setWishlistState((current) => {
                    const base = current.principal === principal ? current : emptyWishlist(principal);
                    const loadingIds = new Set(base.loadingIds); loadingIds.delete(id);
                    return { ...base, loadingIds };
                });
            }
        });
    }, [principal, user, wishlistIds]);

    const refreshBooking = useCallback(async (eventId) => {
        if (!user || user.role !== 'user') return null;
        const id = String(eventId);
        setBookingState((current) => {
            const base = current.principal === principal ? current : emptyBookings(principal);
            return { ...base, checkingIds: new Set(base.checkingIds).add(id) };
        });
        try {
            let booking;
            if (user.isDemoSession) {
                const { data } = await api.get('/demo/workspace');
                booking = (data.bookings || []).find((item) => String(item.eventId) === id) || null;
            } else {
                const { data } = await api.get('/dashboard/user/bookings', { params: { search: id, page: 1, limit: 50 } });
                booking = data.items.find((item) => String(item.eventId?._id || item.eventId) === id) || null;
            }
            if (principalRef.current !== principal) return null;
            setBookingState((current) => {
                const base = current.principal === principal ? current : emptyBookings(principal);
                return { ...base, byEventId: { ...base.byEventId, [id]: booking } };
            });
            return booking;
        } finally {
            if (principalRef.current === principal) setBookingState((current) => {
                const base = current.principal === principal ? current : emptyBookings(principal);
                const checkingIds = new Set(base.checkingIds); checkingIds.delete(id);
                return { ...base, checkingIds };
            });
        }
    }, [principal, user]);

    const runBookingAction = useCallback(async (eventId, action) => {
        const id = String(eventId);
        const lock = `${principal}:${id}`;
        return withEventActionLock(bookingLocks.current, lock, async () => {
            setBookingState((current) => {
                const base = current.principal === principal ? current : emptyBookings(principal);
                return { ...base, loadingIds: new Set(base.loadingIds).add(id) };
            });
            try { return await action(); }
            finally { if (principalRef.current === principal) setBookingState((current) => {
                const base = current.principal === principal ? current : emptyBookings(principal);
                const loadingIds = new Set(base.loadingIds); loadingIds.delete(id);
                return { ...base, loadingIds };
            }); }
        });
    }, [principal]);

    const setBookingRecord = useCallback((eventId, booking) => {
        const id = String(eventId);
        if (principalRef.current !== principal) return;
        setBookingState((current) => {
            const base = current.principal === principal ? current : emptyBookings(principal);
            return { ...base, byEventId: { ...base.byEventId, [id]: booking || null } };
        });
    }, [principal]);

    const value = useMemo(() => ({
        wishlistIds, wishlistLoadingIds, wishlistReady, toggleWishlist,
        bookingByEventId, bookingLoadingIds, bookingCheckingIds, refreshBooking,
        runBookingAction, setBookingRecord,
    }), [wishlistIds, wishlistLoadingIds, wishlistReady, toggleWishlist, bookingByEventId, bookingLoadingIds, bookingCheckingIds, refreshBooking, runBookingAction, setBookingRecord]);

    return <EventActionsContext.Provider value={value}>{children}</EventActionsContext.Provider>;
}

export function useEventActions() {
    const value = useContext(EventActionsContext);
    if (!value) throw new Error('useEventActions must be used inside EventActionsProvider.');
    return value;
}
