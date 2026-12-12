import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import EventImage from '../components/EventImage';

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [otp, setOtp] = useState('');
    const [showOTP, setShowOTP] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const { register, verifyOTP } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            if (!showOTP) {
                await register(name, email, password);
                setShowOTP(true);
                setError('');
            } else {
                await verifyOTP(email, otp);
                navigate('/dashboard');
            }
        } catch (err) {
            setError(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto my-8 grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-[.9fr_1.1fr]">
            <section className="relative isolate hidden min-h-[620px] overflow-hidden bg-slate-950 p-9 text-white lg:flex lg:flex-col lg:justify-between"><EventImage src="/images/events/eventora-demo-01-03.svg" alt="" containerClassName="absolute inset-0" className="h-full w-full object-cover opacity-65" fallbackLabel="Creative event photography" /><div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/45 to-violet-950/20" /><Link to="/" className="relative z-10 text-xl font-black">Eventora</Link><div className="relative z-10"><p className="text-xs font-bold uppercase tracking-[.18em] text-violet-200">Find your next favorite day</p><h2 className="mt-3 text-4xl font-black leading-tight">Good things happen when we get together.</h2><p className="mt-4 max-w-sm text-sm leading-6 text-slate-200">Save the events you love and keep your plans in one welcoming place.</p></div><p className="relative z-10 text-xs text-white/70">Fictional event listings are clearly marked in the demo.</p></section>
            <div className="mx-auto w-full max-w-md px-6 py-8 sm:px-10 sm:py-12">
            <div className="text-center mb-8">
                <p className="eyebrow">A little more Eventora</p>
                <h2 className="mt-2 text-3xl font-extrabold text-slate-950 mb-2">Create your account</h2>
                <p className="text-slate-500">Keep track of events and your booking requests.</p>
            </div>

            {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-6 text-center shadow-inner border border-red-100">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-5">
                {!showOTP ? (
                    <>
                        <div>
                            <label htmlFor="register-name" className="block text-sm font-semibold text-slate-700 mb-2">Full name</label>
                            <input
                                id="register-name"
                                type="text"
                                required
                                className="form-field"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
                        <div>
                            <label htmlFor="register-email" className="block text-sm font-semibold text-slate-700 mb-2">Email address</label>
                            <input
                                id="register-email"
                                type="email"
                                required
                                autoComplete="email"
                                className="form-field"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                        <div>
                            <label htmlFor="register-password" className="block text-sm font-semibold text-slate-700 mb-2">Password</label>
                            <div className="relative"><input id="register-password" type={showPassword ? 'text' : 'password'} minLength={8} maxLength={128} autoComplete="new-password" required className="form-field pr-12" value={password} onChange={(e) => setPassword(e.target.value)} /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-3 text-slate-500">{showPassword ? <FaEyeSlash /> : <FaEye />}</button></div>
                            <p className="mt-1 text-xs text-slate-500">Use at least 8 characters.</p>
                        </div>
                    </>
                ) : (
                    <div>
                        <p className="text-sm text-violet-900 bg-violet-50 p-3 mb-4 rounded border border-violet-200">
                            Enter the 6-digit account verification code associated with {email}.
                        </p>
                        <label htmlFor="register-otp" className="block text-sm font-semibold text-slate-700 mb-2">Verification code</label>
                        <input
                            id="register-otp"
                            type="text"
                            required
                            placeholder="6-digit code"
                            inputMode="numeric"
                            autoComplete="one-time-code"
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
                    className="w-full rounded-xl bg-violet-700 py-3.5 font-bold text-white shadow-md transition hover:bg-violet-800 disabled:opacity-60 mt-4"
                >
                    {loading ? 'Processing...' : (showOTP ? 'Verify & Complete' : 'Sign Up')}
                </button>
            </form>

            {!showOTP && (
                <p className="text-center mt-6 text-slate-600">
                    Already have an account? <Link to="/login" className="font-bold text-violet-700 hover:underline">Sign in</Link>
                </p>
            )}
            </div>
        </div>
    );
};

export default Register;
