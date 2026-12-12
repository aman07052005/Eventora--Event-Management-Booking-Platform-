import React, { useContext, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { FaTicketAlt, FaBars, FaTimes, FaUserCircle } from 'react-icons/fa';
import ThemeSelector from './ThemeSelector';

const Navbar = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();
    const [open, setOpen] = useState(false);
    const close = () => setOpen(false);
    const signOut = () => { logout(); close(); navigate('/'); };
    const dashboardHasOwnThemeControl = location.pathname === '/dashboard' || location.pathname === '/admin';
    const linkClass = ({ isActive }) => `text-sm font-semibold transition hover:text-violet-700 ${isActive ? 'text-violet-700' : 'text-slate-600'}`;
    return <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8" aria-label="Main navigation">
            <Link to="/" onClick={close} className="flex items-center gap-2 text-2xl font-black tracking-tight text-slate-900"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-700 text-white"><FaTicketAlt /></span>Eventora</Link>
            <button type="button" className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-violet-500 xl:hidden" onClick={() => setOpen(!open)} aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open}>{open ? <FaTimes /> : <FaBars />}</button>
            <div className={`${open ? 'flex' : 'hidden'} absolute left-0 right-0 top-full flex-col gap-5 border-b border-slate-200 bg-white px-5 py-5 shadow-lg xl:static xl:flex xl:flex-row xl:items-center xl:gap-8 xl:border-0 xl:bg-transparent xl:p-0 xl:shadow-none`}>
                <NavLink to="/events" onClick={close} className={linkClass}>Discover events</NavLink>
                <NavLink to="/demo" onClick={close} className={linkClass}>Explore demo</NavLink>
                <a href="/#categories" onClick={close} className="text-sm font-semibold text-slate-600 transition hover:text-violet-700">Categories</a>
                {!dashboardHasOwnThemeControl && <ThemeSelector compact={!open} />}
                {user?.isDemoSession && <NavLink to="/demo/workspace" onClick={close} className={linkClass}>Demo workspace</NavLink>}
                {user && !user.isDemoSession && user.role !== 'admin' && <NavLink to="/dashboard" onClick={close} className={linkClass}>My bookings</NavLink>}
                {user?.role === 'admin' && !user.isDemoSession && <NavLink to="/admin" onClick={close} className={linkClass}>Manage events</NavLink>}
                {user ? <div className="flex items-center gap-3 border-t border-slate-100 pt-4 xl:border-0 xl:pt-0"><span className="flex items-center gap-2 text-sm font-semibold text-slate-700"><FaUserCircle className="text-violet-700" />{user.name}</span><button onClick={signOut} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 transition hover:border-violet-700 hover:text-violet-700">Log out</button></div> : <div className="flex items-center gap-3 border-t border-slate-100 pt-4 xl:border-0 xl:pt-0"><Link to="/login" onClick={close} className="text-sm font-bold text-slate-700 hover:text-violet-700">Log in</Link><Link to="/register" onClick={close} className="rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-violet-800 focus-visible:ring-4 focus-visible:ring-violet-200">Create account</Link></div>}
            </div>
        </nav>
    </header>;
};

export default Navbar;
