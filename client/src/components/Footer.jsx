import React from 'react';
import { Link } from 'react-router-dom';
import { FaTicketAlt } from 'react-icons/fa';

export default function Footer() {
    return <footer className="mt-20 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between lg:px-8">
            <div><Link to="/" className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><FaTicketAlt className="text-violet-700" />Eventora</Link><p className="mt-2 text-sm text-slate-500">Discover experiences. Create memories.</p></div>
            <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-slate-600"><Link to="/events" className="hover:text-violet-700">Discover events</Link><Link to="/events?free=true" className="hover:text-violet-700">Free events</Link><Link to="/register" className="hover:text-violet-700">Host with Eventora</Link></nav>
            <p className="text-xs text-slate-400">© {new Date().getFullYear()} Eventora · Fictional demo listings are labeled in their details.</p>
        </div>
    </footer>;
}
