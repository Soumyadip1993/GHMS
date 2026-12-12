import { useState } from 'react';
import { useHospital } from '../context/HospitalContext';
import { ROLES_META, STAFF_CREATABLE_ROLES } from '../lib/rbac';
import {
  ShieldCheck,
  Save,
  ChevronRight,
  Settings,
  UserPlus,
  Lock,
  Building2,
} from 'lucide-react';

export const SettingsView = () => {
  const {
    showToast,
    hasPermission,
    currentRole,
    currentUser,
    staff,
    toggleStaffStatus,
    addStaffMember,
    auditLogs,
    hospitalSettings,
    saveHospitalSettings,
  } = useHospital();

  const [activeSubTab, setActiveSubTab] = useState('Staff & RBAC Roles');
  const [submittingStaff, setSubmittingStaff] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  // Staff registration form state
  const [staffUsername, setStaffUsername] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffFullName, setStaffFullName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffEmployeeId, setStaffEmployeeId] = useState('');
  const [staffDepartment, setStaffDepartment] = useState('');
  const [staffRole, setStaffRole] = useState('Doctor');

  const [draftHospitalInfo, setDraftHospitalInfo] = useState(null);
  const hospitalInfo = draftHospitalInfo ?? hospitalSettings;
  const updateHospitalField = (field, value) => {
    setDraftHospitalInfo({ ...hospitalInfo, [field]: value });
  };

  const handleRegisterStaff = async (e) => {
    e.preventDefault();
    if (!staffUsername.trim() || !staffPassword || !staffFullName.trim()) {
      showToast('Please fill in username, password, and full name.', 'error');
      return;
    }
    if (staffPassword.length < 8) {
      showToast('Staff password must be at least 8 characters long.', 'error');
      return;
    }
    if (!STAFF_CREATABLE_ROLES.includes(staffRole)) {
      showToast('Policy Violation: Administrators cannot create Patient accounts.', 'error');
      return;
    }

    setSubmittingStaff(true);
    const res = await addStaffMember({
      username: staffUsername.trim(),
      password: staffPassword,
      name: staffFullName.trim(),
      email: staffEmail.trim(),
      employeeId: staffEmployeeId.trim(),
      dept: staffDepartment.trim(),
      role: staffRole,
    });
    setSubmittingStaff(false);

    if (res?.success) {
      setStaffUsername('');
      setStaffPassword('');
      setStaffFullName('');
      setStaffEmail('');
      setStaffEmployeeId('');
      setStaffDepartment('');
      setStaffRole('Doctor');
    }
  };

  const handleToggleStatus = async (member) => {
    setTogglingId(member.dbId);
    await toggleStaffStatus(member.dbId, member.isActive);
    setTogglingId(null);
  };

  const handleSaveHospitalInfo = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    await saveHospitalSettings(hospitalInfo);
    setDraftHospitalInfo(null);
    setSavingSettings(false);
  };

  return (
    <div className="space-y-10 sm:space-y-12 pb-20 animate-fade-in max-w-6xl mx-auto text-slate-800">
      {/* Header */}
      <div className="pb-6 sm:pb-8 border-b border-slate-200/70">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 flex items-center gap-3.5 leading-snug">
          <Settings className="w-8 h-8 text-[#163956] shrink-0" />
          <span>Hospital Settings & Governance</span>
        </h1>
        <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-500 mt-2">
          <span>Settings</span>
          <ChevronRight className="w-4 h-4 text-slate-300" />
          <span className="text-slate-800 font-medium">{activeSubTab}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-8 sm:gap-10 text-sm font-semibold overflow-x-auto pb-0.5">
        {['Staff & RBAC Roles', 'Hospital Profile', 'Audit Logs', 'Security & Sessions'].map(
          (tab) => (
            <button
              key={tab}
              onClick={() => setActiveSubTab(tab)}
              className={`py-4 transition-colors border-b-2 cursor-pointer text-sm whitespace-nowrap ${
                activeSubTab === tab
                  ? 'border-[#163956] text-[#163956] font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          )
        )}
      </div>

      {/* Hospital Profile */}
      {activeSubTab === 'Hospital Profile' && (
        <form
          onSubmit={handleSaveHospitalInfo}
          className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200/80 shadow-xs space-y-8"
        >
          <div className="flex items-center gap-5 border-b border-slate-100 pb-6">
            <div className="w-14 h-14 rounded-2xl bg-[#163956] text-white flex items-center justify-center shadow-2xs shrink-0">
              <Building2 className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Hospital Facility Identification</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Government facility registry & public health contact details stored in Supabase
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-7">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Hospital Name
              </label>
              <input
                type="text"
                value={hospitalInfo.name || ''}
                onChange={(e) => updateHospitalField('name', e.target.value)}
                className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl focus:bg-white focus:outline-none focus:border-[#163956]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Facility Registry Code
              </label>
              <input
                type="text"
                value={hospitalInfo.code || ''}
                disabled
                className="w-full h-12 px-4 text-sm bg-slate-100 border border-slate-200 rounded-2xl font-mono text-slate-600 cursor-not-allowed"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Physical Address
              </label>
              <input
                type="text"
                value={hospitalInfo.address || ''}
                onChange={(e) => updateHospitalField('address', e.target.value)}
                className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl focus:bg-white focus:outline-none focus:border-[#163956]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Official Email
              </label>
              <input
                type="email"
                value={hospitalInfo.email || ''}
                onChange={(e) => updateHospitalField('email', e.target.value)}
                className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl focus:bg-white focus:outline-none focus:border-[#163956]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Telephone
              </label>
              <input
                type="text"
                value={hospitalInfo.phone || ''}
                onChange={(e) => updateHospitalField('phone', e.target.value)}
                className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl focus:bg-white focus:outline-none focus:border-[#163956]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Emergency Helpline
              </label>
              <input
                type="text"
                value={hospitalInfo.helpline || ''}
                onChange={(e) => updateHospitalField('helpline', e.target.value)}
                className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl focus:bg-white focus:outline-none focus:border-[#163956]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-4 pt-6 border-t border-slate-100">
            {hasPermission('manage_settings') ? (
              <button
                type="submit"
                disabled={savingSettings}
                className="h-12 px-8 bg-[#163956] hover:bg-[#102a40] disabled:opacity-50 text-white text-sm font-semibold rounded-2xl shadow-xs transition-colors cursor-pointer flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>{savingSettings ? 'Saving...' : 'Save Configuration'}</span>
              </button>
            ) : (
              <span className="text-xs text-slate-400 font-medium italic">
                Read-only governance policy
              </span>
            )}
          </div>
        </form>
      )}

      {/* Staff & RBAC Roles */}
      {activeSubTab === 'Staff & RBAC Roles' && (
        <div className="space-y-8">
          {/* Admin Staff Provisioning Card */}
          {currentRole === 'Administrator' && hasPermission('manage_staff') && (
            <div className="bg-white p-7 sm:p-10 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#163956] text-white flex items-center justify-center shadow-xs shrink-0">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Provision Staff Account (Supabase Auth)
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Create a staff login with bcrypt-hashed password in PostgreSQL
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Account Governance Rule:</strong> Administrators can create accounts for{' '}
                  <strong>
                    Administrator, Doctor, Nurse, Laboratory Technician, Receptionist, and Pharmacist
                  </strong>{' '}
                  only. Administrators are explicitly blocked from creating <strong>Patient</strong>{' '}
                  accounts (patients self-register or receive portal credentials from Reception).
                </span>
              </div>

              <form onSubmit={handleRegisterStaff} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                      Login Username *
                    </label>
                    <input
                      type="text"
                      required
                      value={staffUsername}
                      onChange={(e) => setStaffUsername(e.target.value)}
                      placeholder="e.g. doctor2 or pharm1"
                      className="w-full h-11 px-4 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono focus:bg-white focus:outline-none focus:border-[#163956]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                      Initial Password * (min 8 chars)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={staffPassword}
                      onChange={(e) => setStaffPassword(e.target.value)}
                      placeholder="Strong password"
                      className="w-full h-11 px-4 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-[#163956]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                      Assigned Staff Role *
                    </label>
                    <select
                      value={staffRole}
                      onChange={(e) => setStaffRole(e.target.value)}
                      className="w-full h-11 px-4 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:bg-white focus:outline-none focus:border-[#163956] cursor-pointer"
                    >
                      {STAFF_CREATABLE_ROLES.map((roleName) => (
                        <option key={roleName} value={roleName}>
                          {roleName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={staffFullName}
                      onChange={(e) => setStaffFullName(e.target.value)}
                      placeholder="e.g. Dr. Rajesh Sharma"
                      className="w-full h-11 px-4 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-[#163956]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                      Employee ID
                    </label>
                    <input
                      type="text"
                      value={staffEmployeeId}
                      onChange={(e) => setStaffEmployeeId(e.target.value)}
                      placeholder="e.g. PHM-001 or DOC-108"
                      className="w-full h-11 px-4 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono focus:bg-white focus:outline-none focus:border-[#163956]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                      Department
                    </label>
                    <input
                      type="text"
                      value={staffDepartment}
                      onChange={(e) => setStaffDepartment(e.target.value)}
                      placeholder="e.g. Central Pharmacy, Cardiology"
                      className="w-full h-11 px-4 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-[#163956]"
                    />
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={staffEmail}
                      onChange={(e) => setStaffEmail(e.target.value)}
                      placeholder="e.g. staff@jeevanta.gov.in"
                      className="w-full h-11 px-4 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-[#163956]"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                  <div className="text-xs text-slate-500 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Password is encrypted server-side with bcrypt (pgcrypto) and never exposed to
                      browsers
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={submittingStaff}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#163956] hover:bg-[#102a40] disabled:opacity-50 text-white rounded-xl text-sm font-semibold shadow-xs transition-colors cursor-pointer shrink-0"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{submittingStaff ? 'Creating Account...' : 'Create Staff Account'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Provisioned Staff Accounts Table */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-7 sm:p-9 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Provisioned Hospital Staff Accounts
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Active and deactivated hospital staff records in Supabase ({staff.length} total)
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-sm text-left">
                <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="py-5 px-7">Username / ID</th>
                    <th className="py-5 px-7">Name</th>
                    <th className="py-5 px-7">Role</th>
                    <th className="py-5 px-7">Department</th>
                    <th className="py-5 px-7">Status</th>
                    <th className="py-5 px-7 text-right">Account Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 leading-relaxed">
                  {staff.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 px-7 text-center text-slate-400">
                        No staff accounts loaded from Supabase.
                      </td>
                    </tr>
                  ) : (
                    staff.map((s) => {
                      const isSelf = s.dbId === currentUser?.id;
                      return (
                        <tr key={s.dbId} className="hover:bg-slate-50/60">
                          <td className="py-5 px-7">
                            <span className="font-mono text-xs font-bold text-[#163956] block">
                              @{s.username}
                            </span>
                            <span className="font-mono text-[11px] text-slate-400">{s.id}</span>
                          </td>
                          <td className="py-5 px-7">
                            <span className="font-semibold text-slate-900 block">{s.name}</span>
                            {s.email && <span className="text-xs text-slate-400">{s.email}</span>}
                          </td>
                          <td className="py-5 px-7 text-slate-700 font-medium">{s.role}</td>
                          <td className="py-5 px-7 text-slate-500">{s.dept}</td>
                          <td className="py-5 px-7">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                                s.isActive
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {s.status}
                            </span>
                          </td>
                          <td className="py-5 px-7 text-right">
                            {currentRole === 'Administrator' &&
                            hasPermission('toggle_staff_status') ? (
                              isSelf ? (
                                <span className="text-xs text-slate-400 font-medium">
                                  Current Session
                                </span>
                              ) : (
                                <button
                                  disabled={togglingId === s.dbId}
                                  onClick={() => handleToggleStatus(s)}
                                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer border disabled:opacity-50 ${
                                    s.isActive
                                      ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                      : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  }`}
                                >
                                  {togglingId === s.dbId
                                    ? 'Updating...'
                                    : s.isActive
                                    ? 'Deactivate'
                                    : 'Activate'}
                                </button>
                              )
                            ) : (
                              <span className="text-slate-400 text-xs font-mono">Governed</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 7 Core RBAC Roles Reference */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-7 sm:p-9 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">RBAC Clearance Matrix</h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                7 strict hospital roles enforced across navigation, actions, and PostgreSQL RPCs
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm text-left">
                <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="py-5 px-7">Role Name</th>
                    <th className="py-5 px-7">Responsibilities</th>
                    <th className="py-5 px-7">Clearance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 leading-relaxed">
                  {ROLES_META.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="py-5 px-7 font-semibold text-slate-900">{r.label}</td>
                      <td className="py-5 px-7 text-slate-600 text-sm">{r.desc}</td>
                      <td className="py-5 px-7">
                        <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-blue-50 text-[#163956] border border-blue-200">
                          {r.clearance}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Audit Logs */}
      {activeSubTab === 'Audit Logs' && (
        <div className="bg-white p-8 sm:p-10 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Compliance & Security Audit Trail
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                Immutable PostgreSQL log of authentication, clinical, dispensing & admin events
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {auditLogs.length} event(s)
            </span>
          </div>

          {auditLogs.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No audit log entries recorded yet.
            </div>
          ) : (
            <div className="space-y-3">
              {auditLogs.map((log) => (
                <div
                  key={log.logId}
                  className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <span className="font-bold text-slate-900 text-sm block">{log.action}</span>
                    <span className="text-xs text-slate-600 mt-0.5 block">
                      @{log.user} ({log.role})
                      {log.details ? ` — ${log.details}` : ''}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-slate-400 shrink-0">{log.timestamp}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Security & Sessions */}
      {activeSubTab === 'Security & Sessions' && (
        <div className="bg-white p-8 sm:p-10 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Authentication & Access Control Policy
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Zero-trust role verification backed by Supabase PostgreSQL
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-4">
            <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h4 className="font-bold text-emerald-900 text-sm">
                Active Security Safeguards Enforced
              </h4>
              <ul className="text-xs text-emerald-800 space-y-1 list-disc pl-4 leading-relaxed">
                <li>
                  All user passwords are hashed inside PostgreSQL with bcrypt (pgcrypto) and never
                  returned to browser clients.
                </li>
                <li>
                  Sessions are verified against active database accounts on load; deactivated
                  accounts are immediately denied access.
                </li>
                <li>
                  Role switching requires signing out and authenticating with valid credentials for
                  the target workspace.
                </li>
                <li>
                  Patient Portal queries are strictly isolated to the authenticated patient&apos;s
                  unique Patient ID.
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
