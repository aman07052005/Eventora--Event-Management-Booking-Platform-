import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import EventImage from '../components/EventImage';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [otp, setOtp] = useState('');
    const [showOTP, setShowOTP] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const { login, verifyOTP, startDemo } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();
    const destination = location.state?.from || '';

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            if (!showOTP) {
                const data = await login(email, password);
                if (data.role === 'admin') navigate('/admin');
                else navigate(destination || '/dashboard');
            } else {
                const data = await verifyOTP(email, otp);
                if (data.role === 'admin') navigate('/admin');
                else navigate('/dashboard');
            }
        } catch (err) {
            if (err.needsVerification) {
                setShowOTP(true);
                setError('Account not verified. A new OTP has been sent to your email.');
            } else {
                setError(err.message || err);
            }
        } finally {
            setLoading(false);
        }
    };
    const enterDemo = async (role) => { setLoading(true); setError(''); try { await startDemo(role); navigate('/demo/workspace'); } catch (err) { setError(err.response?.data?.message || 'Could not start demo access.'); } finally { setLoading(false); } };

    return (
        <div className="mx-auto my-8 grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-[.9fr_1.1fr]">
            <section className="relative isolate hidden min-h-[620px] overflow-hidden bg-slate-950 p-9 text-white lg:flex lg:flex-col lg:justify-between"><EventImage src="/images/events/eventora-demo-02-01.svg" alt="" containerClassName="absolute inset-0" className="h-full w-full object-cover opacity-65" fallbackLabel="Live event photography" /><div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/45 to-violet-950/20" /><Link to="/" className="relative z-10 text-xl font-black">Eventora</Link><div className="relative z-10"><p className="text-xs font-bold uppercase tracking-[.18em] text-violet-200">Good things happen together</p><h2 className="mt-3 text-4xl font-black leading-tight">Make space for the moments that matter.</h2><p className="mt-4 max-w-sm text-sm leading-6 text-slate-200">Find a new idea, meet your people, and keep every event memory in one place.</p></div><p className="relative z-10 text-xs text-white/70">Discover experiences across India · IST event schedules</p></section>
            <div className="mx-auto w-full max-w-md px-6 py-8 sm:px-10 sm:py-12">
            <div className="text-center mb-8">
                <p className="eyebrow">Good to see you again</p>
                <h2 className="mt-2 text-3xl font-extrabold text-slate-950 mb-2">Welcome back</h2>
                <p className="text-slate-500">Sign in to continue discovering with Eventora.</p>
            </div>

            {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-6 text-center shadow-inner border border-red-100">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-6">
                {!showOTP ? (
                    <>
                        <div>
                    <label htmlFor="login-email" className="block text-sm font-semibold text-slate-700 mb-2">Email address</label>
                            <input
                        id="login-email"
                                type="email"
                                required
                        className="form-field"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                        <div>
                    <label htmlFor="login-password" className="block text-sm font-semibold text-slate-700 mb-2">Password</label>
                    <div className="relative"><input id="login-password" type={showPassword ? 'text' : 'password'} required autoComplete="current-password" className="form-field pr-12" value={password} onChange={(e) => setPassword(e.target.value)} /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-3 text-slate-500">{showPassword ? <FaEyeSlash /> : <FaEye />}</button></div>
                        </div>
                    </>
                ) : (
                    <div>
                    <p className="mb-4 rounded-lg bg-violet-50 p-3 text-sm text-violet-900">Enter the 6-digit verification code associated with {email}.</p>
                    <label htmlFor="login-otp" className="block text-sm font-semibold text-slate-700 mb-2">Verification code</label>
                        <input
                        id="login-otp"
                            type="text"
                            required
                            placeholder="6-digit code"
                        autoComplete="one-time-code"
                        inputMode="numeric"
                        className="form-field text-center text-lg font-bold tracking-widest"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            maxLength="6"
                        />
                    </div>
                )}
                <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-violet-700 py-3.5 font-bold text-white shadow-md transition hover:bg-violet-800 disabled:opacity-60"
                >
                    {loading ? 'Processing...' : (showOTP ? 'Verify OTP & Log In' : 'Sign In')}
                </button>
            </form>

            <p className="text-center mt-8 text-slate-600">
                Don’t have an account? <Link to="/register" className="font-bold text-violet-700 hover:underline">Create one</Link>
            </p>
            <p className="mt-3 text-center text-sm text-slate-500">Just looking around? <Link to="/demo" className="font-bold text-violet-700 hover:underline">Explore the interactive demo</Link></p>
            <div className="mt-6 grid grid-cols-2 gap-3"><button disabled={loading} onClick={() => enterDemo('user')} className="rounded-xl border border-violet-200 px-3 py-3 text-xs font-bold text-violet-800 hover:bg-violet-50 disabled:opacity-50">{loading ? 'Starting…' : 'Try user demo'}</button><button disabled={loading} onClick={() => enterDemo('admin')} className="rounded-xl border border-slate-300 px-3 py-3 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50">{loading ? 'Starting…' : 'Try admin demo'}</button></div>
            </div>
        </div>
    );
};

export default Login;
