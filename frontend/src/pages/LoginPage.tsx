import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, AlertCircle, ShieldCheck, User, Building, Landmark } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { HOME_BY_ROLE } from '@/lib/roleHome';
import Logo from '@/components/Logo';
import api from '@/lib/api';

const DEMO_LOGINS = [
  { label: 'EMS Command', email: 'ems@leip.demo', role: 'ems_command' },
  { label: 'Ambulance Staff', email: 'staff@leip.demo', role: 'ambulance_staff' },
  { label: 'Doctor', email: 'doctor@leip.demo', role: 'doctor' },
  { label: 'Family', email: 'family@leip.demo', role: 'family' },
];

export default function LoginPage() {
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login');
  
  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('demo1234');
  const [showPassword, setShowPassword] = useState(false);
  
  // Signup form state
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupRole, setSignupRole] = useState<'ems_command' | 'ambulance_staff' | 'doctor' | 'family'>('family');
  const [signupHospital, setSignupHospital] = useState('');
  
  const [hospitals, setHospitals] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  
  const { login, register } = useAuth();
  const navigate = useNavigate();

  // Load hospitals for the doctor/staff dropdown
  useEffect(() => {
    async function fetchHospitals() {
      try {
        const { data } = await api.get('/api/hospitals');
        if (Array.isArray(data)) {
          setHospitals(data.map((h: any) => h.name));
        } else {
          setHospitals(['St. Xavier General', 'Lakeview Trauma Center', 'Northgate Medical']);
        }
      } catch (err) {
        setHospitals(['St. Xavier General', 'Lakeview Trauma Center', 'Northgate Medical']);
      }
    }
    fetchHospitals();
  }, []);

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(HOME_BY_ROLE[user.role]);
    } catch {
      setError('Incorrect email or password.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignupSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    if (signupPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      setSubmitting(false);
      return;
    }

    try {
      const user = await register({
        name: signupName,
        email: signupEmail,
        password: signupPassword,
        role: signupRole,
        hospital: (signupRole === 'doctor' || signupRole === 'ambulance_staff') ? signupHospital || undefined : undefined
      });
      setSuccess('Account created successfully! Redirecting...');
      setTimeout(() => {
        navigate(HOME_BY_ROLE[user.role]);
      }, 1500);
    } catch (err: any) {
      const errMsg = err?.response?.data?.detail || 'Registration failed. Email might already exist.';
      setError(errMsg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] py-12 px-4 sm:px-6 lg:px-8">
      {/* subtle decorative blur blobs */}
      <div className="absolute top-1/4 left-1/4 w-[350px] h-[350px] rounded-full bg-[#3B82F6]/5 blur-[80px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[350px] h-[350px] rounded-full bg-[#14B8A6]/5 blur-[80px] pointer-events-none" />

      <div className="w-full max-w-[480px] z-10">
        
        {/* Logo Section - Lark AI Logo made bigger (h-14 instead of h-8) */}
        <div className="flex flex-col items-center justify-center mb-8">
          <Logo variant="dark" className="h-14 w-auto drop-shadow-sm transition-transform duration-300 hover:scale-105" />
        </div>

        {/* Auth Container Card */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_8px_30px_rgb(0,0,0,0.02)] p-8 transition-all duration-300">
          
          {/* Tab Selector */}
          <div className="flex bg-[#F1F5F9] p-1 rounded-xl mb-8">
            <button
              onClick={() => {
                setActiveTab('login');
                setError(null);
                setSuccess(null);
              }}
              className={`flex-1 py-2.5 text-[13.5px] font-semibold rounded-lg transition-all duration-200 ${
                activeTab === 'login'
                  ? 'bg-white text-primary shadow-[0_2px_8px_rgba(0,0,0,0.05)]'
                  : 'text-[#64748B] hover:text-primary'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => {
                setActiveTab('signup');
                setError(null);
                setSuccess(null);
              }}
              className={`flex-1 py-2.5 text-[13.5px] font-semibold rounded-lg transition-all duration-200 ${
                activeTab === 'signup'
                  ? 'bg-white text-primary shadow-[0_2px_8px_rgba(0,0,0,0.05)]'
                  : 'text-[#64748B] hover:text-primary'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 text-[12.5px] text-alert-red bg-alert-red-soft rounded-lg p-3.5 mb-5 border border-[#FCAEA8]/30">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2.5 text-[12.5px] text-alert-green bg-alert-green-soft rounded-lg p-3.5 mb-5 border border-alert-green/10">
              <ShieldCheck size={16} className="shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {activeTab === 'login' ? (
            /* LOGIN FORM */
            <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4">
              <div>
                <label className="text-[12px] font-semibold text-[#334155] tracking-wide uppercase">Email Address</label>
                <div className="mt-1.5 flex items-center gap-2 border border-[#E2E8F0] rounded-xl px-3.5 py-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10 transition-all duration-200">
                  <Mail size={16} className="text-[#94A3B8] shrink-0" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full border-none outline-none text-[13.5px] text-[#1E293B] bg-transparent placeholder-[#94A3B8]"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center">
                  <label className="text-[12px] font-semibold text-[#334155] tracking-wide uppercase">Password</label>
                </div>
                <div className="mt-1.5 flex items-center gap-2 border border-[#E2E8F0] rounded-xl px-3.5 py-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10 transition-all duration-200">
                  <Lock size={16} className="text-[#94A3B8] shrink-0" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full border-none outline-none text-[13.5px] text-[#1E293B] bg-transparent placeholder-[#94A3B8]"
                  />
                  <button type="button" onClick={() => setShowPassword((s) => !s)} className="text-[#94A3B8] hover:text-[#475569] transition-colors shrink-0">
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 bg-primary text-white text-[13.5px] font-semibold rounded-xl py-3 hover:bg-primary/95 transition-all duration-200 disabled:opacity-60 shadow-[0_4px_12px_rgba(15,92,140,0.15)] active:scale-[0.99]"
              >
                {submitting ? 'Signing in…' : 'Sign In'}
              </button>
            </form>
          ) : (
            /* SIGNUP FORM */
            <form onSubmit={handleSignupSubmit} className="flex flex-col gap-4">
              <div>
                <label className="text-[12px] font-semibold text-[#334155] tracking-wide uppercase">Full Name</label>
                <div className="mt-1.5 flex items-center gap-2 border border-[#E2E8F0] rounded-xl px-3.5 py-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10 transition-all duration-200">
                  <User size={16} className="text-[#94A3B8] shrink-0" />
                  <input
                    type="text"
                    required
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    placeholder="John Doe"
                    className="w-full border-none outline-none text-[13.5px] text-[#1E293B] bg-transparent placeholder-[#94A3B8]"
                  />
                </div>
              </div>

              <div>
                <label className="text-[12px] font-semibold text-[#334155] tracking-wide uppercase">Email Address</label>
                <div className="mt-1.5 flex items-center gap-2 border border-[#E2E8F0] rounded-xl px-3.5 py-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10 transition-all duration-200">
                  <Mail size={16} className="text-[#94A3B8] shrink-0" />
                  <input
                    type="email"
                    required
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full border-none outline-none text-[13.5px] text-[#1E293B] bg-transparent placeholder-[#94A3B8]"
                  />
                </div>
              </div>

              <div>
                <label className="text-[12px] font-semibold text-[#334155] tracking-wide uppercase">Password</label>
                <div className="mt-1.5 flex items-center gap-2 border border-[#E2E8F0] rounded-xl px-3.5 py-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10 transition-all duration-200">
                  <Lock size={16} className="text-[#94A3B8] shrink-0" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full border-none outline-none text-[13.5px] text-[#1E293B] bg-transparent placeholder-[#94A3B8]"
                  />
                  <button type="button" onClick={() => setShowPassword((s) => !s)} className="text-[#94A3B8] hover:text-[#475569] transition-colors shrink-0">
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[12px] font-semibold text-[#334155] tracking-wide uppercase">Assign Role</label>
                <div className="mt-1.5 flex items-center gap-2 border border-[#E2E8F0] rounded-xl px-3.5 py-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10 transition-all duration-200">
                  <Landmark size={16} className="text-[#94A3B8] shrink-0" />
                  <select
                    value={signupRole}
                    onChange={(e: any) => setSignupRole(e.target.value)}
                    className="w-full border-none outline-none text-[13.5px] text-[#1E293B] bg-transparent cursor-pointer"
                  >
                    <option value="ems_command">EMS Command</option>
                    <option value="ambulance_staff">Ambulance Staff</option>
                    <option value="doctor">Doctor</option>
                    <option value="family">Family Member</option>
                  </select>
                </div>
              </div>

              {(signupRole === 'doctor' || signupRole === 'ambulance_staff') && (
                <div>
                  <label className="text-[12px] font-semibold text-[#334155] tracking-wide uppercase">Hospital Affiliation</label>
                  <div className="mt-1.5 flex items-center gap-2 border border-[#E2E8F0] rounded-xl px-3.5 py-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10 transition-all duration-200">
                    <Building size={16} className="text-[#94A3B8] shrink-0" />
                    <select
                      required
                      value={signupHospital}
                      onChange={(e) => setSignupHospital(e.target.value)}
                      className="w-full border-none outline-none text-[13.5px] text-[#1E293B] bg-transparent cursor-pointer"
                    >
                      <option value="">Select hospital...</option>
                      {hospitals.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 bg-primary text-white text-[13.5px] font-semibold rounded-xl py-3 hover:bg-primary/95 transition-all duration-200 disabled:opacity-60 shadow-[0_4px_12px_rgba(15,92,140,0.15)] active:scale-[0.99]"
              >
                {submitting ? 'Creating account…' : 'Create Account'}
              </button>
            </form>
          )}

          {/* Quick Demo Access Header and Pills */}
          <div className="mt-8 pt-6 border-t border-[#F1F5F9]">
            <div className="text-[11px] font-bold text-[#94A3B8] mb-3 uppercase tracking-wider text-center">
              Quick Demo Access
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_LOGINS.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  onClick={() => {
                    setActiveTab('login');
                    setEmail(d.email);
                    setPassword('demo1234');
                    setError(null);
                    setSuccess(null);
                  }}
                  className="text-[12px] font-medium text-left px-3 py-2.5 rounded-lg border border-[#E2E8F0] text-[#475569] bg-white hover:border-primary hover:text-primary hover:bg-[#F0F7FF] transition-all duration-200"
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Bottom Notice */}
        <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-[#64748B] text-center">
          <ShieldCheck size={14} className="text-[#10B981]" />
          <span>Demo environment — All patient vitals & telemetry are simulated.</span>
        </div>

      </div>
    </div>
  );
}
