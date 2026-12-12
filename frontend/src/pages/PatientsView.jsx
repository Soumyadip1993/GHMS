import { useState } from 'react';
import { useHospital } from '../context/HospitalContext';
import { isSafeHttpUrl } from '../lib/rbac';
import {
  Plus,
  Search,
  Printer,
  ChevronRight,
  MapPin,
  ArrowLeft,
  UserPlus,
  Lock,
  ExternalLink,
  Download,
  Loader2,
} from 'lucide-react';

export const PatientsView = () => {
  const {
    showToast,
    setActiveTab,
    currentRole,
    currentUser,
    hasPermission,
    isAuthorizedTab,
    patients,
    appointments,
    clinicalTimeline,
    prescriptions,
    labReports,
    registerPatient,
  } = useHospital();

  const [subView, setSubView] = useState('list'); // 'list' | 'register' | 'profile'
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [profileTab, setProfileTab] = useState('Overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Receptionist walk-in registration state (optional Patient Portal login)
  const [createPortalLogin, setCreatePortalLogin] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    age: '',
    dob: '',
    gender: 'Male',
    aadhaar: '',
    phone: '',
    email: '',
    address: '',
    department: 'General Medicine',
    bloodGroup: 'O+',
    maritalStatus: 'Single',
    emergencyContactName: '',
    emergencyContactPhone: '',
    portalUsername: '',
    portalPassword: '',
  });

  // Strict Data Scoping: Patient ONLY sees their own record (zero cross-patient leakage)
  const scopedPatients =
    currentRole === 'Patient'
      ? patients.filter((p) => p.id === currentUser?.patientCode)
      : patients;

  const filteredPatients = scopedPatients.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      (p.phone || '').toLowerCase().includes(q)
    );
  });

  const currentPatient =
    scopedPatients.find((p) => p.id === selectedPatientId) || scopedPatients[0] || null;

  const patientClinical = currentPatient
    ? clinicalTimeline.filter((c) => c.patientId === currentPatient.id)
    : [];
  const patientPrescriptions = currentPatient
    ? prescriptions.filter((rx) => rx.patientId === currentPatient.id)
    : [];
  const patientLabReports = currentPatient
    ? labReports.filter((r) => r.patientId === currentPatient.id)
    : [];
  const patientAppointments = currentPatient
    ? appointments.filter((a) => a.patientCode === currentPatient.id)
    : [];

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!hasPermission('register_patient')) {
      showToast('Unauthorized to register patients.', 'error');
      return;
    }

    if (createPortalLogin) {
      if (formData.portalUsername.trim().length < 3) {
        showToast('Patient portal username must be at least 3 characters.', 'error');
        return;
      }
      if (formData.portalPassword.length < 6) {
        showToast('Patient portal password must be at least 6 characters.', 'error');
        return;
      }
    }

    setSubmitting(true);
    const res = await registerPatient({
      ...formData,
      age: Number(formData.age) || 28,
      portalUsername: createPortalLogin ? formData.portalUsername.trim() : '',
      portalPassword: createPortalLogin ? formData.portalPassword : '',
    });
    setSubmitting(false);

    if (res?.success) {
      setFormData({
        fullName: '',
        age: '',
        dob: '',
        gender: 'Male',
        aadhaar: '',
        phone: '',
        email: '',
        address: '',
        department: 'General Medicine',
        bloodGroup: 'O+',
        maritalStatus: 'Single',
        emergencyContactName: '',
        emergencyContactPhone: '',
        portalUsername: '',
        portalPassword: '',
      });
      setCreatePortalLogin(false);
      setSubView('list');
    }
  };

  return (
    <div className="space-y-10 sm:space-y-14 pb-20 animate-fade-in text-slate-800">
      {/* 1. PATIENTS DIRECTORY / MY RECORD */}
      {subView === 'list' && (
        <div className="space-y-8 sm:space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 sm:pb-8 border-b border-slate-200/70">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 leading-snug">
                {currentRole === 'Patient'
                  ? 'My Medical Record & Health Profile'
                  : 'Patient Records & Directory'}
              </h1>
              <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-500 mt-2">
                <span>Patients</span>
                <ChevronRight className="w-4 h-4 text-slate-300" />
                <span className="text-slate-800 font-medium">
                  {currentRole === 'Patient'
                    ? `Personal Record (${currentUser?.patientCode || 'Scoped'})`
                    : 'Live Supabase Patient Registry'}
                </span>
              </div>
            </div>

            {hasPermission('register_patient') && (
              <button
                onClick={() => setSubView('register')}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-[#163956] hover:bg-[#102a40] text-white text-sm font-semibold rounded-2xl shadow-xs transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Register Walk-In Patient</span>
              </button>
            )}
          </div>

          {currentRole !== 'Patient' && (
            <div className="bg-white p-7 sm:p-9 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="relative flex-1 max-w-lg">
                <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, phone, or patient ID (PID-PL00...)..."
                  className="w-full pl-12 pr-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-2xl text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>
              <div className="text-xs sm:text-sm text-slate-500 font-medium">
                Total Registered: <strong className="text-slate-900">{filteredPatients.length}</strong>
              </div>
            </div>
          )}

          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            {filteredPatients.length === 0 ? (
              <div className="p-12 text-center text-slate-500 space-y-2">
                <div className="text-base font-bold text-slate-800">No patient records found yet</div>
                <p className="text-xs sm:text-sm">
                  {currentRole === 'Receptionist'
                    ? 'Click "Register Walk-In Patient" above to create the first patient record and OPD queue token.'
                    : 'Patients registered through Reception or Self-Registration will appear here in real time.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-sm text-left">
                  <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                    <tr>
                      <th className="py-6 px-8">Patient ID</th>
                      <th className="py-6 px-8">Name</th>
                      <th className="py-6 px-8">Age / Gender</th>
                      <th className="py-6 px-8">Phone</th>
                      <th className="py-6 px-8">Portal Login</th>
                      <th className="py-6 px-8">Status</th>
                      <th className="py-6 px-8 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 leading-relaxed">
                    {filteredPatients.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-6 px-8 font-mono font-semibold text-[#163956] tabular-nums text-xs">
                          {p.id}
                        </td>
                        <td className="py-6 px-8 font-semibold text-slate-900">{p.name}</td>
                        <td className="py-6 px-8 text-slate-600">
                          {p.age} / {(p.gender || 'O').charAt(0)}
                        </td>
                        <td className="py-6 px-8 text-slate-500 tabular-nums">{p.phone}</td>
                        <td className="py-6 px-8">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${
                              p.hasPortalAccount
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-slate-50 text-slate-500 border-slate-200'
                            }`}
                          >
                            {p.hasPortalAccount ? 'Active Login' : 'Walk-In Only'}
                          </span>
                        </td>
                        <td className="py-6 px-8">
                          <span className="inline-block px-3.5 py-1.5 rounded-full text-xs font-medium border bg-emerald-50 text-emerald-700 border-emerald-200">
                            {p.status}
                          </span>
                        </td>
                        <td className="py-6 px-8 text-right">
                          <button
                            onClick={() => {
                              setSelectedPatientId(p.id);
                              setSubView('profile');
                            }}
                            className="text-sm font-semibold text-[#163956] hover:text-[#102a40] transition-colors cursor-pointer"
                          >
                            View EMR Profile
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. WALK-IN PATIENT REGISTRATION (RECEPTIONIST ONLY) */}
      {subView === 'register' && hasPermission('register_patient') && (
        <div className="space-y-8 sm:space-y-10 max-w-4xl mx-auto">
          <div className="flex items-center justify-between pb-6 border-b border-slate-200/70">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 leading-snug">
                Walk-In Patient Registration
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1.5">
                Generates a permanent PID-PL00xxx, issues an OPD Queue Token, and optionally provisions a Patient Portal login
              </p>
            </div>
            <button
              onClick={() => setSubView('list')}
              className="text-sm text-slate-600 hover:text-slate-900 font-medium cursor-pointer px-4 py-2 rounded-xl hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
          </div>

          <form
            onSubmit={handleRegisterSubmit}
            className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200/80 shadow-xs space-y-8"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="Enter patient full name"
                  className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#163956]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="10-digit mobile"
                  className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl text-slate-900 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#163956]/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Age *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  max="120"
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  placeholder="e.g. 34"
                  className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={formData.dob}
                  onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                  className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Gender *
                </label>
                <select
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl text-slate-900"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Blood Group
                </label>
                <select
                  value={formData.bloodGroup}
                  onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                  className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl text-slate-900"
                >
                  {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  OPD Department
                </label>
                <select
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl text-slate-900"
                >
                  <option value="General Medicine">General Medicine</option>
                  <option value="Pediatrics">Pediatrics</option>
                  <option value="Cardiology">Cardiology</option>
                  <option value="Orthopedics">Orthopedics</option>
                  <option value="Gynecology">Gynecology</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="patient@example.com"
                  className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Address
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Street, District"
                  className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl text-slate-900"
                />
              </div>
            </div>

            {/* Optional Patient Portal Login Provisioning (Receptionist can ONLY create Patient accounts) */}
            <div className="p-6 rounded-2xl bg-[#f0f5fa] border border-[#c3d9e9] space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Lock className="w-5 h-5 text-[#163956] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-bold text-[#163956]">
                      Optional: Create Patient Portal Login Credentials
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Enable this if the walk-in patient wants online access to their prescriptions & lab reports. Role is strictly locked to <strong>Patient</strong>.
                    </p>
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={createPortalLogin}
                    onChange={(e) => setCreatePortalLogin(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-[#163956]"
                  />
                  <span className="text-xs font-bold text-[#163956]">Enable</span>
                </label>
              </div>

              {createPortalLogin && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                      Patient Username *
                    </label>
                    <input
                      type="text"
                      required={createPortalLogin}
                      value={formData.portalUsername}
                      onChange={(e) => setFormData({ ...formData, portalUsername: e.target.value })}
                      placeholder="e.g. patient.ramesh"
                      className="w-full h-11 px-4 text-sm bg-white border border-slate-200 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                      Patient Password *
                    </label>
                    <input
                      type="password"
                      required={createPortalLogin}
                      value={formData.portalPassword}
                      onChange={(e) => setFormData({ ...formData, portalPassword: e.target.value })}
                      placeholder="Min 6 characters"
                      className="w-full h-11 px-4 text-sm bg-white border border-slate-200 rounded-xl font-mono"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSubView('list')}
                className="px-5 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-7 py-3 bg-[#163956] hover:bg-[#102a40] disabled:opacity-50 text-white text-sm font-semibold rounded-2xl shadow-xs cursor-pointer"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                <span>Register Patient & Issue OPD Token</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3. PATIENT PROFILE / EMR VIEW */}
      {subView === 'profile' && currentPatient && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSubView('list')}
                className="text-slate-500 hover:text-slate-800 text-xs flex items-center gap-1 font-semibold cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <span className="text-slate-300">/</span>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">Patient EMR Profile</h1>
            </div>

            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>Print Record</span>
            </button>
          </div>

          <div className="bg-white p-8 sm:p-10 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-6">
              <div className="w-20 h-20 rounded-full bg-blue-50 text-[#163956] flex items-center justify-center font-bold text-xl border-2 border-blue-100 shrink-0">
                {currentPatient.name
                  .split(' ')
                  .filter(Boolean)
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-2xl font-bold text-slate-900">{currentPatient.name}</h2>
                  <span className="px-3 py-1 rounded-lg bg-blue-50 text-[#163956] text-xs font-mono font-bold border border-blue-200">
                    {currentPatient.id}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium border border-emerald-200">
                    {currentPatient.bloodGroup}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 mt-2.5">
                  <span>{currentPatient.gender}</span>
                  <span>&bull;</span>
                  <span>{currentPatient.age} years</span>
                  <span>&bull;</span>
                  <span>{currentPatient.phone}</span>
                  <span>&bull;</span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    <span>{currentPatient.address}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="border-b border-slate-200 flex items-center gap-8 text-sm font-semibold overflow-x-auto pb-0.5">
            {['Overview', 'Clinical Timeline', 'Prescriptions', 'Lab Reports', 'Appointments'].map((tab) => (
              <button
                key={tab}
                onClick={() => setProfileTab(tab)}
                className={`py-4 transition-colors border-b-2 cursor-pointer whitespace-nowrap ${
                  profileTab === tab
                    ? 'border-[#163956] text-[#163956] font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {(profileTab === 'Overview' || profileTab === 'Clinical Timeline') && (
            <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
              <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-4">
                Clinical Consultation History ({patientClinical.length})
              </h3>
              {patientClinical.length === 0 ? (
                <p className="text-sm text-slate-500">No consultations recorded for this patient yet.</p>
              ) : (
                <div className="space-y-3">
                  {patientClinical.map((rec) => (
                    <div key={rec.id} className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70">
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-bold text-slate-900">{rec.title}</span>
                        <span className="font-mono text-xs text-slate-500">{rec.date}</span>
                      </div>
                      <div className="text-xs text-[#163956] font-semibold mt-1">{rec.doctor}</div>
                      <p className="text-sm text-slate-600 mt-2">{rec.notes}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {(profileTab === 'Overview' || profileTab === 'Prescriptions') && (
            <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h3 className="text-base font-bold text-slate-900">
                  Digital Prescriptions ({patientPrescriptions.length})
                </h3>
                {isAuthorizedTab('Pharmacy') && (
                  <button
                    onClick={() => setActiveTab('Pharmacy')}
                    className="text-xs font-semibold text-[#163956] cursor-pointer"
                  >
                    Open Pharmacy
                  </button>
                )}
              </div>
              {patientPrescriptions.length === 0 ? (
                <p className="text-sm text-slate-500">No prescriptions issued for this patient yet.</p>
              ) : (
                <div className="space-y-4">
                  {patientPrescriptions.map((rx) => (
                    <div key={rx.id} className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-[#163956]">{rx.id} • {rx.doctor}</span>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                          rx.status === 'Dispensed'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {rx.status}
                        </span>
                      </div>
                      <div className="space-y-1.5 pt-1">
                        {rx.items.map((item, idx) => (
                          <div key={idx} className="text-sm text-slate-800">
                            <strong>{item.name}</strong> — {item.dosage || item.dose}, {item.frequency || item.freq} ({item.duration || item.days})
                          </div>
                        ))}
                      </div>
                      {rx.instructions && <p className="text-xs text-slate-500">Note: {rx.instructions}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {(profileTab === 'Overview' || profileTab === 'Lab Reports') && (
            <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
              <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-4">
                Diagnostic Lab Reports ({patientLabReports.length})
              </h3>
              {patientLabReports.length === 0 ? (
                <p className="text-sm text-slate-500">No lab orders or diagnostic reports recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {patientLabReports.map((rep) => (
                    <div
                      key={rep.id}
                      className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="font-bold text-slate-900">{rep.test}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {rep.id} &bull; {rep.requestDate} &bull; Result: <strong>{rep.resultValue || 'Pending'}</strong>
                        </div>
                        {rep.remarks && <div className="text-xs text-slate-600 mt-1">{rep.remarks}</div>}
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                          rep.status === 'Completed'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {rep.status}
                        </span>
                        {isSafeHttpUrl(rep.fileUrl) && (
                          <>
                            <a
                              href={rep.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#163956] hover:bg-blue-50"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>View</span>
                            </a>
                            <a
                              href={rep.fileUrl}
                              download={rep.fileName || `${rep.id}.pdf`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#163956] text-white text-xs font-semibold hover:bg-[#102a40]"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </a>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {profileTab === 'Appointments' && (
            <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
              <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-4">
                Appointments ({patientAppointments.length})
              </h3>
              {patientAppointments.length === 0 ? (
                <p className="text-sm text-slate-500">No appointments booked for this patient.</p>
              ) : (
                <div className="space-y-3">
                  {patientAppointments.map((apt) => (
                    <div key={apt.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-slate-900">{apt.type} • {apt.doctor}</div>
                        <div className="text-xs text-slate-500">{apt.date} at {apt.time}</div>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${apt.statusColor}`}>
                        {apt.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
