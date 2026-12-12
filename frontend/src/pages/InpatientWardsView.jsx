import { useState, useMemo } from 'react';
import { useHospital } from '../context/HospitalContext';
import {
  Bed,
  UserPlus,
  ChevronRight,
  CheckCircle2,
  Activity,
  X,
} from 'lucide-react';

export const InpatientWardsView = () => {
  const {
    wards,
    patients,
    vitalsLogs,
    admitPatientToBed,
    dischargePatientFromBed,
    recordVitals,
    setActiveTab,
    hasPermission,
    showToast,
  } = useHospital();

  const [selectedWardId, setSelectedWardId] = useState('');
  const [busyBed, setBusyBed] = useState(null);

  // Admit Patient modal state
  const [showAdmitModal, setShowAdmitModal] = useState(false);
  const [admitForm, setAdmitForm] = useState({
    bedCode: '',
    patientCode: '',
    diagnosis: '',
  });

  // Log Vitals modal state
  const [vitalsTarget, setVitalsTarget] = useState(null);
  const [vitalsForm, setVitalsForm] = useState({
    temperature: '98.6',
    bp: '120/80',
    pulse: '76',
    spo2: '98',
    notes: '',
  });

  const activeWard = useMemo(() => {
    if (!wards.length) return null;
    return wards.find((w) => w.wardId === selectedWardId) || wards[0];
  }, [wards, selectedWardId]);

  const beds = activeWard?.beds || [];
  const totalBeds = activeWard?.totalBeds || 0;
  const occupied = activeWard?.occupied || 0;
  const available = activeWard?.available || 0;
  const occupancyRate = totalBeds > 0 ? Math.round((occupied / totalBeds) * 100) : 0;

  const allFreeBeds = useMemo(
    () =>
      wards.flatMap((w) =>
        w.beds
          .filter((b) => b.status === 'Free')
          .map((b) => ({ ...b, wardName: w.name }))
      ),
    [wards]
  );

  const openAdmitModal = (presetBedCode = '') => {
    const defaultBed =
      presetBedCode ||
      beds.find((b) => b.status === 'Free')?.bedId ||
      allFreeBeds[0]?.bedId ||
      '';
    setAdmitForm({
      bedCode: defaultBed,
      patientCode: patients[0]?.id || '',
      diagnosis: '',
    });
    setShowAdmitModal(true);
  };

  const handleAdmitSubmit = async (e) => {
    e.preventDefault();
    const patient = patients.find((p) => p.id === admitForm.patientCode);
    if (!admitForm.bedCode || !patient) {
      showToast('Please select an available bed and a registered patient.', 'error');
      return;
    }
    setBusyBed(admitForm.bedCode);
    const res = await admitPatientToBed({
      bedCode: admitForm.bedCode,
      patientCode: patient.id,
      patientName: patient.name,
      diagnosis: admitForm.diagnosis.trim() || 'Inpatient Observation',
    });
    setBusyBed(null);
    if (res?.success) {
      setShowAdmitModal(false);
    }
  };

  const handleDischarge = async (bedCode) => {
    setBusyBed(bedCode);
    await dischargePatientFromBed(bedCode);
    setBusyBed(null);
  };

  const handleVitalsSubmit = async (e) => {
    e.preventDefault();
    if (!vitalsTarget) return;
    setBusyBed(vitalsTarget.bedId);
    const res = await recordVitals({
      bedId: vitalsTarget.bedId,
      patientCode: vitalsTarget.patientId,
      patientName: vitalsTarget.patientName,
      ...vitalsForm,
    });
    setBusyBed(null);
    if (res?.success) {
      setVitalsTarget(null);
      setVitalsForm({
        temperature: '98.6',
        bp: '120/80',
        pulse: '76',
        spo2: '98',
        notes: '',
      });
    }
  };

  return (
    <div className="space-y-10 sm:space-y-12 pb-20 animate-fade-in max-w-6xl mx-auto text-slate-800">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 sm:pb-8 border-b border-slate-200/70">
        <div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 flex items-center gap-3.5 leading-snug">
            <Bed className="w-8 h-8 text-[#163956] shrink-0" />
            <span>Ward & Inpatient Bed Management</span>
          </h1>
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-500 mt-2">
            <span>Inpatient / Wards</span>
            <ChevronRight className="w-4 h-4 text-slate-300" />
            <span className="text-slate-800 font-medium">
              {activeWard ? `${activeWard.name} (${activeWard.floor})` : 'Loading Wards...'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3.5">
          <select
            value={activeWard?.wardId || ''}
            onChange={(e) => setSelectedWardId(e.target.value)}
            className="h-12 px-4 text-sm bg-white border border-slate-200 rounded-2xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium shadow-2xs cursor-pointer"
          >
            {wards.map((w) => (
              <option key={w.wardId} value={w.wardId}>
                {w.name} ({w.occupied}/{w.totalBeds})
              </option>
            ))}
          </select>

          {hasPermission('admit_patient') && (
            <button
              onClick={() => openAdmitModal()}
              className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#163956] hover:bg-[#102a40] text-white text-sm font-semibold rounded-2xl shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>Admit Patient</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 Stat Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
        <div className="bg-white p-7 sm:p-9 rounded-3xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider">
            <span>Total Beds</span>
            <Bed className="w-5 h-5 text-slate-400" />
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 tabular-nums mt-3">
            {totalBeds}
          </div>
        </div>

        <div className="bg-white p-7 sm:p-9 rounded-3xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider">
            <span>Occupied</span>
            <Bed className="w-5 h-5 text-amber-500" />
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 tabular-nums mt-3">
            {occupied}
          </div>
        </div>

        <div className="bg-white p-7 sm:p-9 rounded-3xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider">
            <span>Available</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold text-emerald-600 tabular-nums mt-3">
            {available}
          </div>
        </div>

        <div className="bg-white p-7 sm:p-9 rounded-3xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider">
            <span>Occupancy Rate</span>
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                occupancyRate >= 80
                  ? 'text-rose-600 bg-rose-50'
                  : 'text-emerald-700 bg-emerald-50'
              }`}
            >
              {occupancyRate >= 80 ? 'High' : 'Normal'}
            </span>
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 tabular-nums mt-3">
            {occupancyRate}%
          </div>
          <div className="w-full bg-slate-100 h-2.5 rounded-full mt-3.5 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                occupancyRate >= 80 ? 'bg-rose-500' : 'bg-[#163956]'
              }`}
              style={{ width: `${occupancyRate}%` }}
            />
          </div>
        </div>
      </div>

      {/* Bed Status & Inpatients Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-7 sm:p-9 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Bed Status & Inpatients</h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">
              {activeWard?.name || 'Ward'} live census synced from Supabase
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm text-left">
            <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-semibold text-xs uppercase tracking-wider">
              <tr>
                <th className="py-5 px-7">Bed No.</th>
                <th className="py-5 px-7">Patient</th>
                <th className="py-5 px-7">Diagnosis / Notes</th>
                <th className="py-5 px-7">Admitted</th>
                <th className="py-5 px-7">Status</th>
                <th className="py-5 px-7 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 leading-relaxed">
              {beds.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-7 text-center text-slate-400">
                    No ward beds found. Ensure supabase/schema.sql has been executed.
                  </td>
                </tr>
              ) : (
                beds.map((b) => (
                  <tr key={b.bedId} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-5 px-7 font-mono font-bold text-slate-900">{b.bedId}</td>
                    <td className="py-5 px-7">
                      {b.patientName ? (
                        <>
                          <span className="font-semibold text-slate-900 block">
                            {b.patientName}
                          </span>
                          <span className="font-mono text-xs text-slate-400">{b.patientId}</span>
                        </>
                      ) : (
                        <span className="text-slate-400 italic">Unoccupied</span>
                      )}
                    </td>
                    <td className="py-5 px-7 text-slate-600">{b.diagnosis || '—'}</td>
                    <td className="py-5 px-7 text-slate-500 text-xs tabular-nums">
                      {b.admissionDate || '—'}
                    </td>
                    <td className="py-5 px-7">
                      <span
                        className={`inline-block px-3.5 py-1.5 rounded-full text-xs font-medium border ${
                          b.status === 'Occupied'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="py-5 px-7 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {b.status === 'Free' && hasPermission('admit_patient') && (
                          <button
                            onClick={() => openAdmitModal(b.bedId)}
                            className="px-3 py-1.5 bg-[#163956] hover:bg-[#102a40] text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                          >
                            Admit
                          </button>
                        )}
                        {hasPermission('record_vitals') && b.status === 'Occupied' && (
                          <button
                            onClick={() => setVitalsTarget(b)}
                            className="px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                          >
                            Log Vitals
                          </button>
                        )}
                        {hasPermission('discharge_patient') && b.status === 'Occupied' && (
                          <button
                            disabled={busyBed === b.bedId}
                            onClick={() => handleDischarge(b.bedId)}
                            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                          >
                            {busyBed === b.bedId ? 'Updating...' : 'Discharge'}
                          </button>
                        )}
                        {hasPermission('view_patient_emr') && b.status === 'Occupied' && (
                          <button
                            onClick={() => {
                              setActiveTab('Patients');
                              showToast(`Viewing directory for ${b.patientName}`, 'info');
                            }}
                            className="text-xs font-semibold text-[#163956] hover:underline cursor-pointer ml-1"
                          >
                            Chart
                          </button>
                        )}
                        {!hasPermission('view_patient_emr') &&
                          !hasPermission('record_vitals') &&
                          !hasPermission('admit_patient') && (
                            <span className="text-slate-400 text-xs font-mono">Read-Only</span>
                          )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Nursing Vitals Log */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-7 sm:p-9 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2.5">
              <Activity className="w-5 h-5 text-teal-600" />
              <span>Recent Inpatient Vitals Logs</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Recorded nursing observations stored in Supabase
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {vitalsLogs.length} record(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-sm text-left">
            <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-semibold text-xs uppercase tracking-wider">
              <tr>
                <th className="py-4 px-7">Bed / Patient</th>
                <th className="py-4 px-7">Temp (°F)</th>
                <th className="py-4 px-7">BP</th>
                <th className="py-4 px-7">Pulse / SpO2</th>
                <th className="py-4 px-7">Notes</th>
                <th className="py-4 px-7 text-right">Recorded</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {vitalsLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-7 text-center text-slate-400 text-sm">
                    No vitals logged yet. Admit a patient and use &ldquo;Log Vitals&rdquo; to record nursing observations.
                  </td>
                </tr>
              ) : (
                vitalsLogs.slice(0, 12).map((v) => (
                  <tr key={v.dbId} className="hover:bg-slate-50/60">
                    <td className="py-4 px-7">
                      <span className="font-mono font-bold text-[#163956] mr-2">{v.bedId}</span>
                      <span className="font-semibold text-slate-900">{v.patientName}</span>
                    </td>
                    <td className="py-4 px-7 font-mono">{v.temperature}°F</td>
                    <td className="py-4 px-7 font-mono">{v.bp}</td>
                    <td className="py-4 px-7 font-mono">
                      {v.pulse} bpm • {v.spo2}%
                    </td>
                    <td className="py-4 px-7 text-slate-600 text-xs">{v.notes}</td>
                    <td className="py-4 px-7 text-right text-xs text-slate-400">
                      <span className="block font-medium text-slate-600">{v.recordedBy}</span>
                      <span>{v.timestamp}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admit Patient Modal */}
      {showAdmitModal && hasPermission('admit_patient') && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-7 py-5 bg-[#163956] text-white flex items-center justify-between">
              <h3 className="text-base font-bold flex items-center gap-2">
                <UserPlus className="w-5 h-5" />
                <span>Admit Patient to Inpatient Bed</span>
              </h3>
              <button
                onClick={() => setShowAdmitModal(false)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdmitSubmit} className="p-7 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Select Free Bed *
                </label>
                <select
                  required
                  value={admitForm.bedCode}
                  onChange={(e) => setAdmitForm({ ...admitForm, bedCode: e.target.value })}
                  className="w-full h-11 px-4 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#163956]"
                >
                  <option value="">Choose a free bed...</option>
                  {allFreeBeds.map((b) => (
                    <option key={b.bedId} value={b.bedId}>
                      {b.bedId} — {b.wardName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Registered Patient *
                </label>
                <select
                  required
                  value={admitForm.patientCode}
                  onChange={(e) => setAdmitForm({ ...admitForm, patientCode: e.target.value })}
                  className="w-full h-11 px-4 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#163956]"
                >
                  <option value="">Choose a patient...</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.id})
                    </option>
                  ))}
                </select>
                {patients.length === 0 && (
                  <p className="text-xs text-amber-600 mt-1">
                    No registered patients yet. Register a patient via Reception or Patient Registration first.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Admission Diagnosis / Reason
                </label>
                <input
                  type="text"
                  value={admitForm.diagnosis}
                  onChange={(e) => setAdmitForm({ ...admitForm, diagnosis: e.target.value })}
                  placeholder="e.g. Post-operative monitoring, Acute Dengue Observation"
                  className="w-full h-11 px-4 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#163956]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAdmitModal(false)}
                  className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!admitForm.bedCode || !admitForm.patientCode || Boolean(busyBed)}
                  className="px-6 py-2.5 bg-[#163956] hover:bg-[#102a40] disabled:opacity-50 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  {busyBed ? 'Admitting...' : 'Confirm Admission'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Vitals Modal */}
      {vitalsTarget && hasPermission('record_vitals') && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-7 py-5 bg-[#163956] text-white flex items-center justify-between">
              <h3 className="text-base font-bold flex items-center gap-2">
                <Activity className="w-5 h-5" />
                <span>
                  Record Vitals — {vitalsTarget.patientName} ({vitalsTarget.bedId})
                </span>
              </h3>
              <button
                onClick={() => setVitalsTarget(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleVitalsSubmit} className="p-7 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Temperature (°F)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={vitalsForm.temperature}
                    onChange={(e) => setVitalsForm({ ...vitalsForm, temperature: e.target.value })}
                    className="w-full h-11 px-4 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#163956]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Blood Pressure (mmHg)
                  </label>
                  <input
                    type="text"
                    required
                    value={vitalsForm.bp}
                    onChange={(e) => setVitalsForm({ ...vitalsForm, bp: e.target.value })}
                    placeholder="120/80"
                    className="w-full h-11 px-4 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#163956]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Pulse (bpm)
                  </label>
                  <input
                    type="number"
                    required
                    value={vitalsForm.pulse}
                    onChange={(e) => setVitalsForm({ ...vitalsForm, pulse: e.target.value })}
                    className="w-full h-11 px-4 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#163956]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    SpO2 (%)
                  </label>
                  <input
                    type="number"
                    min="50"
                    max="100"
                    required
                    value={vitalsForm.spo2}
                    onChange={(e) => setVitalsForm({ ...vitalsForm, spo2: e.target.value })}
                    className="w-full h-11 px-4 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#163956]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Nursing Notes
                </label>
                <textarea
                  rows={2}
                  value={vitalsForm.notes}
                  onChange={(e) => setVitalsForm({ ...vitalsForm, notes: e.target.value })}
                  placeholder="Patient alert, stable, comfortable..."
                  className="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#163956]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setVitalsTarget(null)}
                  className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={Boolean(busyBed)}
                  className="px-6 py-2.5 bg-[#163956] hover:bg-[#102a40] disabled:opacity-50 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  {busyBed ? 'Saving...' : 'Save Vitals'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
