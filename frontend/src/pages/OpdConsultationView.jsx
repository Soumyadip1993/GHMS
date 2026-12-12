import { useState } from 'react';
import { useHospital } from '../context/HospitalContext';
import { Plus, Trash2, Stethoscope, FlaskConical, Loader2 } from 'lucide-react';

const COMMON_LAB_TESTS = [
  'Complete Blood Count (CBC)',
  'Fasting Blood Sugar (FBS)',
  'Thyroid Profile (TSH/T3/T4)',
  'Lipid Profile',
  'Liver Function Test (LFT)',
  'Urine Routine & Microscopic',
  'Chest X-Ray (PA View)',
];

export const OpdConsultationView = () => {
  const {
    currentUser,
    hasPermission,
    queue,
    patients,
    inventory,
    advanceQueueToken,
    saveConsultation,
    showToast,
  } = useHospital();

  const [selectedQueueId, setSelectedQueueId] = useState(null);
  const [manualPatientCode, setManualPatientCode] = useState('');
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [selectedTests, setSelectedTests] = useState([]);
  const [rxList, setRxList] = useState([]);
  const [rxInstructions, setRxInstructions] = useState('Take prescribed medicines after meals.');
  const [newMed, setNewMed] = useState({
    name: '',
    dose: '1 tab',
    freq: 'Twice daily',
    days: '5 days',
    quantity: 10,
  });
  const [submitting, setSubmitting] = useState(false);

  const activeQueue = queue.filter((q) => q.stage !== 'completed');
  const currentQueueItem =
    activeQueue.find((q) => q.id === selectedQueueId) || activeQueue[0] || null;

  const fallbackPatient =
    patients.find((p) => p.id === manualPatientCode) || patients[0] || null;

  const targetPatientCode = currentQueueItem?.patientId || fallbackPatient?.id || '';
  const targetPatientName = currentQueueItem?.patient || fallbackPatient?.name || '';

  const toggleLabTest = (testName) => {
    setSelectedTests((prev) =>
      prev.includes(testName) ? prev.filter((t) => t !== testName) : [...prev, testName]
    );
  };

  const addMed = () => {
    if (!newMed.name.trim()) return;
    setRxList([...rxList, { ...newMed, name: newMed.name.trim() }]);
    setNewMed({ name: '', dose: '1 tab', freq: 'Twice daily', days: '5 days', quantity: 10 });
  };

  const removeMed = (index) => {
    setRxList(rxList.filter((_, i) => i !== index));
  };

  const handleFinish = async (e) => {
    e.preventDefault();
    if (!targetPatientCode) {
      showToast('No registered patient selected for consultation.', 'error');
      return;
    }
    if (!diagnosis.trim()) {
      showToast('Please enter a clinical diagnosis before completing consultation.', 'error');
      return;
    }

    setSubmitting(true);
    const res = await saveConsultation({
      patientCode: targetPatientCode,
      patientName: targetPatientName,
      chiefComplaint: chiefComplaint.trim(),
      diagnosis: diagnosis.trim(),
      notes: clinicalNotes.trim() || chiefComplaint.trim(),
      requestedLabTests: selectedTests,
      rxItems: rxList,
      rxInstructions: rxInstructions.trim(),
      queueToken: currentQueueItem?.token || null,
    });
    setSubmitting(false);

    if (res?.success) {
      setChiefComplaint('');
      setDiagnosis('');
      setClinicalNotes('');
      setSelectedTests([]);
      setRxList([]);
    }
  };

  return (
    <div className="space-y-10 sm:space-y-12 pb-20 animate-fade-in max-w-7xl mx-auto text-slate-800">
      <div className="pb-6 sm:pb-8 border-b border-slate-200/70">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 flex items-center gap-3.5 leading-snug">
          <Stethoscope className="w-8 h-8 text-[#163956] shrink-0" />
          <span>OPD & Clinical Consultation Workbench</span>
        </h1>
        <p className="text-sm sm:text-base text-slate-500 mt-2.5 leading-relaxed">
          {currentUser?.name} • {currentUser?.department || 'General Medicine'} &bull; Live Supabase EMR, Diagnostic Orders & e-Prescription
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 sm:gap-10">
        {/* Left: Active OPD Queue */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Live OPD Triage Queue</h2>
              <p className="text-xs text-slate-400 mt-0.5">Select a queued patient to examine</p>
            </div>
            <span className="text-xs font-bold text-[#163956] bg-blue-50 px-3 py-1.5 rounded-full border border-blue-100">
              {activeQueue.length} active
            </span>
          </div>

          {activeQueue.length === 0 ? (
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-500 space-y-3">
              <p className="font-semibold text-slate-700">No patients waiting in OPD queue.</p>
              {patients.length > 0 && (
                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-500 mb-1.5">
                    Or select a registered patient directly:
                  </label>
                  <select
                    value={fallbackPatient?.id || ''}
                    onChange={(e) => setManualPatientCode(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-800"
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.id})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3.5">
              {activeQueue.map((item) => {
                const isSelected = currentQueueItem?.id === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedQueueId(item.id)}
                    className={`w-full text-left p-5 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#163956] bg-blue-50/50 shadow-xs ring-2 ring-[#163956]/15'
                        : 'border-slate-200/80 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900">{item.patient}</span>
                      <span className="text-xs font-mono font-bold text-[#163956]">{item.token}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 mt-2">
                      <span className="font-mono">{item.patientId}</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-medium text-xs border ${
                          item.stage === 'in_consultation'
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    {item.stage === 'waiting' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          advanceQueueToken(item.token, 'in_consultation');
                        }}
                        className="mt-3 w-full py-1.5 rounded-xl bg-[#163956] text-white text-xs font-semibold hover:bg-[#102a40] cursor-pointer"
                      >
                        Call Into Room
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right 2 Columns: Consultation & Prescription Form */}
        <div className="lg:col-span-2 bg-white p-8 sm:p-12 rounded-3xl border border-slate-200/80 shadow-xs space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
            <div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-400 uppercase tracking-wider font-bold">Patient:</span>
                <span className="font-bold text-slate-900 text-lg sm:text-xl">
                  {targetPatientName || 'No Patient Selected'}
                </span>
                {targetPatientCode && (
                  <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#163956] text-xs font-mono font-bold border border-blue-200">
                    {targetPatientCode}
                  </span>
                )}
              </div>
              {currentQueueItem && (
                <div className="text-xs text-slate-500 mt-1.5">
                  Token: <strong className="font-mono">{currentQueueItem.token}</strong> &bull; {currentQueueItem.department}
                </div>
              )}
            </div>
          </div>

          <form onSubmit={handleFinish} className="space-y-7">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                Chief Complaint & Symptoms
              </label>
              <textarea
                rows={3}
                value={chiefComplaint}
                onChange={(e) => setChiefComplaint(e.target.value)}
                placeholder="Record patient's presenting complaints..."
                className="w-full p-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#163956]/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  Clinical Diagnosis *
                </label>
                <input
                  type="text"
                  required
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder="e.g. Acute Viral Upper Respiratory Infection"
                  className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#163956]/20"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  Follow-up / Clinical Notes
                </label>
                <input
                  type="text"
                  value={clinicalNotes}
                  onChange={(e) => setClinicalNotes(e.target.value)}
                  placeholder="Hydration, rest, review after 5 days..."
                  className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#163956]/20"
                />
              </div>
            </div>

            {/* Diagnostic Lab Orders */}
            {hasPermission('order_lab_tests') && (
              <div className="space-y-3 pt-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                  <FlaskConical className="w-4 h-4 text-[#163956]" />
                  <span>Order Diagnostic Lab Tests (Sent directly to Lab Workbench)</span>
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {COMMON_LAB_TESTS.map((testName) => {
                    const checked = selectedTests.includes(testName);
                    return (
                      <button
                        key={testName}
                        type="button"
                        onClick={() => toggleLabTest(testName)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#163956] text-white border-[#163956]'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {checked ? '✓ ' : '+ '}
                        {testName}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Digital Prescription Authoring */}
            {hasPermission('prescribe_medication') && (
              <div className="space-y-4 pt-2 border-t border-slate-100">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 pt-2">
                  Digital Prescription Items (Sent directly to Pharmacy)
                </label>

                {rxList.length > 0 && (
                  <div className="space-y-2.5">
                    {rxList.map((rx, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-sm"
                      >
                        <div>
                          <span className="font-bold text-slate-900">{rx.name}</span>
                          <span className="text-slate-500 ml-2">
                            &bull; {rx.dose}, {rx.freq} ({rx.days}) &bull; Qty: {rx.quantity}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeMed(idx)}
                          className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                  <div className="sm:col-span-2">
                    <input
                      list="formulary-medicines"
                      type="text"
                      placeholder="Medicine name (e.g. Paracetamol 500mg)"
                      value={newMed.name}
                      onChange={(e) => setNewMed({ ...newMed, name: e.target.value })}
                      className="w-full h-11 px-4 text-sm bg-white border border-slate-200 rounded-xl"
                    />
                    <datalist id="formulary-medicines">
                      {inventory.map((m) => (
                        <option key={m.id} value={m.name} />
                      ))}
                    </datalist>
                  </div>
                  <input
                    type="text"
                    placeholder="Dose (1 tab)"
                    value={newMed.dose}
                    onChange={(e) => setNewMed({ ...newMed, dose: e.target.value })}
                    className="h-11 px-3 text-sm bg-white border border-slate-200 rounded-xl"
                  />
                  <input
                    type="number"
                    min="1"
                    placeholder="Qty"
                    value={newMed.quantity}
                    onChange={(e) => setNewMed({ ...newMed, quantity: e.target.value })}
                    className="h-11 px-3 text-sm bg-white border border-slate-200 rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={addMed}
                    className="h-11 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Drug</span>
                  </button>
                </div>

                <input
                  type="text"
                  value={rxInstructions}
                  onChange={(e) => setRxInstructions(e.target.value)}
                  placeholder="General pharmacy / dosage instructions"
                  className="w-full h-11 px-4 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-4 pt-6 border-t border-slate-100">
              {hasPermission('conduct_consultation') ? (
                <button
                  type="submit"
                  disabled={submitting || !targetPatientCode}
                  className="h-12 px-8 bg-[#163956] hover:bg-[#102a40] disabled:opacity-50 text-white text-sm font-semibold rounded-2xl shadow-xs transition-colors cursor-pointer inline-flex items-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save EMR, Dispatch Lab Orders & Issue Rx</span>
                </button>
              ) : (
                <span className="text-xs text-slate-400 font-medium italic">Read-only mode</span>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
