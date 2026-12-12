import { useState } from 'react';
import { useHospital } from '../context/HospitalContext';
import { ALL_ROLES } from '../lib/rbac';
import {
  UserPlus,
  ArrowLeft,
  ShieldCheck,
  HeartHandshake,
  AlertCircle,
  Lock,
  Database,
  Loader2,
} from 'lucide-react';

export const LoginPage = () => {
  const { login, registerAndLoginPatient, isSupabaseConfigured } = useHospital();

  // View toggle: false = login | true = patient self-registration
  const [isRegistering, setIsRegistering] = useState(false);

  // Strict empty initial login state (NO pre-filled usernames or passwords!)
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [workspace, setWorkspace] = useState('');
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Public Patient Self-Registration state
  const [regUsername, setRegUsername] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAge, setRegAge] = useState('');
  const [regGender, setRegGender] = useState('Male');
  const [regBloodGroup, setRegBloodGroup] = useState('O+');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regError, setRegError] = useState('');

  const handleSignIn = async (e) => {
    e.preventDefault();
    setAuthError('');

    if (!isSupabaseConfigured) {
      setAuthError('Supabase database credentials are not configured. Sign-in is disabled until configured.');
      return;
    }

    if (!username.trim() || !password || !workspace) {
      setAuthError('Please enter your username, password, and select your authorized workspace.');
      return;
    }

    setSubmitting(true);
    const res = await login(username.trim(), password, workspace);
    setSubmitting(false);

    if (!res?.success) {
      setAuthError(res?.error || 'Invalid credentials or unauthorized workspace.');
    }
  };

  const handlePatientSignUp = async (e) => {
    e.preventDefault();
    setRegError('');

    if (!isSupabaseConfigured) {
      setRegError('Supabase database credentials are not configured. Registration is disabled.');
      return;
    }

    if (regUsername.trim().length < 3) {
      setRegError('Username must be at least 3 characters.');
      return;
    }

    if (regPassword.length < 6) {
      setRegError('Password must be at least 6 characters.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setRegError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const res = await registerAndLoginPatient({
      username: regUsername.trim(),
      password: regPassword,
      name: regFullName.trim(),
      phone: regPhone.trim(),
      age: Number(regAge) || 28,
      gender: regGender,
      bloodGroup: regBloodGroup,
    });
    setSubmitting(false);

    if (!res?.success) {
      setRegError(res?.error || 'Registration failed. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between text-slate-800 antialiased">
      {/* Top Navigation Bar */}
      <header className="h-20 bg-white border-b border-slate-200/70 px-8 sm:px-12 lg:px-16 flex items-center justify-between">
        <div className="flex items-center gap-6 sm:gap-10">
          <div className="flex items-center gap-3 text-[#163956] font-extrabold text-xl tracking-wider select-none">
            <span className="text-2xl font-black leading-none text-[#163956]">✚</span>
            <span className="leading-none tracking-wider text-[#163956]">JEEVANTA</span>
          </div>
          <div className="text-sm text-slate-500 font-normal hidden md:block tracking-normal">
            Government Hospital Management System
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              setIsRegistering(!isRegistering);
              setAuthError('');
              setRegError('');
            }}
            className="text-xs sm:text-sm font-semibold text-[#163956] hover:text-[#102a40] transition-colors cursor-pointer"
          >
            {isRegistering ? '← Back to Staff & Portal Login' : 'Register as New Patient'}
          </button>
        </div>
      </header>

      {/* Main Content Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-8 sm:px-12 lg:px-16 pt-8 sm:pt-12 pb-16 sm:pb-24 flex flex-col">
        <div className="mb-8 sm:mb-12 text-center sm:text-left">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#163956] mb-3 leading-snug">
            {isRegistering ? 'Public Patient Registration' : 'Jeevanta Portal Login'}
          </h1>
          <p className="text-sm sm:text-base lg:text-lg text-slate-500 font-normal leading-relaxed max-w-2xl">
            {isRegistering
              ? 'Create your verified citizen health account backed by Supabase PostgreSQL to book visits, view prescriptions, and download lab reports across devices.'
              : 'Strict Role-Based Access Control. Sign in with your verified username, password, and assigned hospital workspace.'}
          </p>
        </div>

        {/* Centered Authentication Card */}
        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-[580px] bg-white rounded-3xl border border-slate-200/90 shadow-sm p-8 sm:p-12 lg:p-14">
            {/* Unconfigured Environment Setup Notice — Strict Block */}
            {!isSupabaseConfigured && (
              <div className="mb-8 p-5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3.5">
                <Database className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-amber-900 space-y-1.5">
                  <div className="font-bold">Supabase Setup Required — Sign-In Blocked</div>
                  <p className="text-amber-800 leading-relaxed">
                    <code className="font-mono bg-amber-100 px-1.5 py-0.5 rounded">VITE_SUPABASE_URL</code> and{' '}
                    <code className="font-mono bg-amber-100 px-1.5 py-0.5 rounded">VITE_SUPABASE_ANON_KEY</code> are not configured in this environment.
                    Add them to your <code className="font-mono">.env</code> file or GitHub Repository Secrets and run{' '}
                    <code className="font-mono">supabase/schema.sql</code> to enable verified multi-user authentication.
                  </p>
                </div>
              </div>
            )}

            {isRegistering ? (
              <div>
                <div className="text-center mb-8">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3 border border-emerald-100 shadow-2xs">
                    <HeartHandshake className="w-7 h-7" />
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#163956]">
                    Patient Self-Registration
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-2">
                    Creates your permanent Patient ID (PID-PL00xxx) and Patient Portal credentials
                  </p>
                </div>

                {regError && (
                  <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-xs sm:text-sm text-rose-800">
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <span>{regError}</span>
                  </div>
                )}

                <form onSubmit={handlePatientSignUp} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
                        FULL NAME *
                      </label>
                      <input
                        type="text"
                        required
                        disabled={!isSupabaseConfigured || submitting}
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full h-12 px-4 text-sm bg-white border border-slate-200 rounded-2xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#163956]/20 focus:border-[#163956] disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
                        PHONE NUMBER *
                      </label>
                      <input
                        type="tel"
                        required
                        disabled={!isSupabaseConfigured || submitting}
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="10-digit mobile number"
                        className="w-full h-12 px-4 text-sm bg-white border border-slate-200 rounded-2xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#163956]/20 focus:border-[#163956] font-mono disabled:bg-slate-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
                        AGE
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="120"
                        disabled={!isSupabaseConfigured || submitting}
                        value={regAge}
                        onChange={(e) => setRegAge(e.target.value)}
                        placeholder="e.g. 32"
                        className="w-full h-12 px-4 text-sm bg-white border border-slate-200 rounded-2xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#163956]/20 disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
                        GENDER
                      </label>
                      <select
                        disabled={!isSupabaseConfigured || submitting}
                        value={regGender}
                        onChange={(e) => setRegGender(e.target.value)}
                        className="w-full h-12 px-4 text-sm bg-white border border-slate-200 rounded-2xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#163956]/20 disabled:bg-slate-100"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
                        BLOOD GROUP
                      </label>
                      <select
                        disabled={!isSupabaseConfigured || submitting}
                        value={regBloodGroup}
                        onChange={(e) => setRegBloodGroup(e.target.value)}
                        className="w-full h-12 px-4 text-sm bg-white border border-slate-200 rounded-2xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#163956]/20 disabled:bg-slate-100"
                      >
                        {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                          <option key={bg} value={bg}>{bg}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
                      CHOOSE USERNAME *
                    </label>
                    <input
                      type="text"
                      required
                      autoComplete="username"
                      disabled={!isSupabaseConfigured || submitting}
                      value={regUsername}
                      onChange={(e) => setRegUsername(e.target.value)}
                      placeholder="e.g. ramesh.k (min 3 characters)"
                      className="w-full h-12 px-4 text-sm bg-white border border-slate-200 rounded-2xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#163956]/20 font-mono disabled:bg-slate-100"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
                        PASSWORD *
                      </label>
                      <input
                        type="password"
                        required
                        autoComplete="new-password"
                        disabled={!isSupabaseConfigured || submitting}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Min 6 characters"
                        className="w-full h-12 px-4 text-sm bg-white border border-slate-200 rounded-2xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#163956]/20 font-mono disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
                        CONFIRM PASSWORD *
                      </label>
                      <input
                        type="password"
                        required
                        autoComplete="new-password"
                        disabled={!isSupabaseConfigured || submitting}
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full h-12 px-4 text-sm bg-white border border-slate-200 rounded-2xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#163956]/20 font-mono disabled:bg-slate-100"
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                    <ShieldCheck className="w-5 h-5 text-[#163956] shrink-0 mt-0.5" />
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Your password is salted and hashed inside PostgreSQL with <span className="font-mono">pgcrypto</span>. You will only see your own personal health records.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={!isSupabaseConfigured || submitting}
                    className="w-full h-14 bg-[#163956] hover:bg-[#102a40] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-base rounded-2xl shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Creating Patient Account...</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-5 h-5" />
                        <span>Complete Registration & Sign In</span>
                      </>
                    )}
                  </button>

                  <div className="pt-2 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setIsRegistering(false);
                        setRegError('');
                      }}
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 hover:text-[#163956] transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Already have an account? Sign in here</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div>
                <div className="text-center mb-8">
                  <div className="flex items-center justify-center gap-2.5 text-[#163956] font-black text-2xl tracking-wider mb-2">
                    <span className="text-2xl leading-none text-[#163956]">✚</span>
                    <span className="leading-none text-[#163956]">JEEVANTA</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#163956]">
                    Verified Workspace Login
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1">
                    Enter your assigned credentials and workspace role
                  </p>
                </div>

                {authError && (
                  <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-xs sm:text-sm text-rose-800">
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                )}

                <form onSubmit={handleSignIn} className="space-y-6">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
                      USERNAME
                    </label>
                    <input
                      type="text"
                      required
                      autoComplete="username"
                      disabled={!isSupabaseConfigured || submitting}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter your username"
                      className="w-full h-14 px-5 text-sm sm:text-base bg-white border border-slate-200 rounded-2xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#163956]/20 focus:border-[#163956] transition-all shadow-2xs disabled:bg-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
                      PASSWORD
                    </label>
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      disabled={!isSupabaseConfigured || submitting}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full h-14 px-5 text-sm sm:text-base bg-white border border-slate-200 rounded-2xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#163956]/20 focus:border-[#163956] transition-all font-mono shadow-2xs disabled:bg-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
                      WORKSPACE ROLE
                    </label>
                    <div className="relative">
                      <select
                        required
                        disabled={!isSupabaseConfigured || submitting}
                        value={workspace}
                        onChange={(e) => setWorkspace(e.target.value)}
                        className="w-full h-14 px-5 pr-12 text-sm sm:text-base bg-white border border-slate-200 rounded-2xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#163956]/20 focus:border-[#163956] transition-all font-medium appearance-none cursor-pointer shadow-2xs disabled:bg-slate-100"
                      >
                        <option value="" disabled>
                          Select your authorized workspace
                        </option>
                        {ALL_ROLES.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-500 text-xs">
                        ▼
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={!isSupabaseConfigured || submitting}
                      className="w-full h-14 bg-[#163956] hover:bg-[#102a40] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-base rounded-2xl shadow-sm hover:shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          <span>Verifying Credentials...</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-4 h-4" />
                          <span>{workspace ? `Sign In to ${workspace}` : 'Sign In Securely'}</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="pt-3 border-t border-slate-100 text-center space-y-2">
                    <p className="text-xs sm:text-sm text-slate-500">
                      New patient seeking medical services?
                    </p>
                    <button
                      type="button"
                      disabled={!isSupabaseConfigured}
                      onClick={() => {
                        setIsRegistering(true);
                        setAuthError('');
                      }}
                      className="w-full h-12 rounded-2xl bg-[#eaf1f7] hover:bg-[#dbe7f2] disabled:opacity-50 text-[#163956] font-bold text-xs sm:text-sm border border-[#c3d9e9] transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <UserPlus className="w-4 h-4 text-[#163956]" />
                      <span>Register as New Patient</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="text-center text-xs text-slate-400 mt-8 pt-4 border-t border-slate-100 tracking-normal leading-relaxed">
              Strict pgcrypto Verification • Multi-User Supabase PostgreSQL • Zero Demo Bypass
            </div>
          </div>
        </div>
      </main>

      <footer className="px-8 sm:px-14 py-6 text-xs text-slate-400 border-t border-slate-200/60 flex items-center justify-between">
        <span>City Government General Hospital • Jeevanta EMR System</span>
        <span>Version 3.0 (Multi-User Supabase)</span>
      </footer>
    </div>
  );
};
