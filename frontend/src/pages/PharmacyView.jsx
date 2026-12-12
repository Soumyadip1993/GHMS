import { useState } from 'react';
import { useHospital } from '../context/HospitalContext';
import {
  Plus,
  Search,
  Pill,
  ClipboardList,
  CheckCircle2,
  X,
  PackagePlus,
} from 'lucide-react';

export const PharmacyView = () => {
  const {
    inventory,
    prescriptions,
    dispensePrescription,
    restockMedicine,
    addNewMedicine,
    hasPermission,
    showToast,
  } = useHospital();

  const [activeTab, setActiveTab] = useState('Prescriptions Queue');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [nowMs] = useState(() => Date.now());

  // Add Medicine Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [medForm, setMedForm] = useState({
    name: '',
    category: 'General Formulary',
    batch: '',
    expiry: '',
    stock: '250',
    min: '100',
    unit: 'Tablets',
  });

  const filteredMedicines = inventory
    .filter((m) => {
      if (activeTab === 'Low Stock') return m.status === 'Low Stock';
      if (activeTab === 'Expiring Soon') {
        const expDate = new Date(m.expiry);
        if (!Number.isNaN(expDate.getTime())) {
          const diffDays = (expDate.getTime() - nowMs) / (1000 * 60 * 60 * 24);
          return diffDays <= 180;
        }
        return String(m.expiry || '').includes('2026');
      }
      return true;
    })
    .filter((m) => {
      const q = searchQuery.toLowerCase();
      return (
        m.name.toLowerCase().includes(q) ||
        m.batch.toLowerCase().includes(q) ||
        (m.category || '').toLowerCase().includes(q)
      );
    });

  const filteredPrescriptions = prescriptions.filter((rx) => {
    const q = searchQuery.toLowerCase();
    return (
      rx.id.toLowerCase().includes(q) ||
      rx.patientName.toLowerCase().includes(q) ||
      rx.patientId.toLowerCase().includes(q) ||
      rx.doctor.toLowerCase().includes(q)
    );
  });

  const handleDispense = async (rx) => {
    setBusyId(rx.dbId);
    await dispensePrescription(rx.dbId);
    setBusyId(null);
  };

  const handleRestock = async (medicine) => {
    setBusyId(medicine.id);
    await restockMedicine(medicine.id, 200);
    setBusyId(null);
  };

  const handleAddMedicine = async (e) => {
    e.preventDefault();
    if (!medForm.name.trim() || !medForm.batch.trim() || !medForm.expiry.trim()) {
      showToast('Please provide medicine name, batch number, and expiry date.', 'error');
      return;
    }
    setBusyId('add-medicine');
    const res = await addNewMedicine(medForm);
    setBusyId(null);
    if (res?.success) {
      setShowAddModal(false);
      setMedForm({
        name: '',
        category: 'General Formulary',
        batch: '',
        expiry: '',
        stock: '250',
        min: '100',
        unit: 'Tablets',
      });
    }
  };

  const pendingRxCount = prescriptions.filter((r) => r.status === 'Pending').length;
  const lowStockCount = inventory.filter((m) => m.status === 'Low Stock').length;

  return (
    <div className="space-y-10 sm:space-y-12 pb-20 animate-fade-in text-slate-800">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 sm:pb-8 border-b border-slate-200/70">
        <div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 flex items-center gap-3.5 leading-snug">
            <Pill className="w-8 h-8 text-[#163956] shrink-0" />
            <span>Pharmacy & Medicine Inventory</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-500 mt-2 leading-relaxed">
            Live e-prescription dispensing queue, atomic stock deductions & formulary tracking
          </p>
        </div>

        {hasPermission('restock_medicine') && (
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-[#163956] hover:bg-[#102a40] text-white text-sm font-semibold rounded-2xl shadow-xs transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Medicine</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-8 sm:gap-10 text-sm font-semibold overflow-x-auto pb-0.5">
        {[
          { id: 'Prescriptions Queue', badge: pendingRxCount },
          { id: 'All Medicines', badge: inventory.length },
          { id: 'Low Stock', badge: lowStockCount },
          { id: 'Expiring Soon', badge: null },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`py-4 transition-colors border-b-2 cursor-pointer text-sm whitespace-nowrap flex items-center gap-2 ${
              activeTab === tab.id
                ? 'border-[#163956] text-[#163956] font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <span>{tab.id}</span>
            {tab.badge !== null && (
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  activeTab === tab.id
                    ? 'bg-[#163956] text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Search Bar */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-lg">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              activeTab === 'Prescriptions Queue'
                ? 'Search prescription ID, patient name, PID, or doctor...'
                : 'Search medicine by name, batch, or category...'
            }
            className="w-full pl-12 pr-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-2xl text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#163956] transition-all"
          />
        </div>
        <div className="text-xs font-semibold text-slate-500">
          {activeTab === 'Prescriptions Queue'
            ? `${filteredPrescriptions.length} prescription record(s)`
            : `${filteredMedicines.length} formulary item(s)`}
        </div>
      </div>

      {/* Prescriptions Queue Tab */}
      {activeTab === 'Prescriptions Queue' ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-7 sm:p-9 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2.5">
                <ClipboardList className="w-5 h-5 text-[#163956]" />
                <span>Digital Prescription Dispensing Queue</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Dispensing atomically deducts quantities from hospital pharmacy stock in Supabase
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-sm text-left">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                <tr>
                  <th className="py-5 px-7">Rx ID</th>
                  <th className="py-5 px-7">Patient</th>
                  <th className="py-5 px-7">Prescribed By</th>
                  <th className="py-5 px-7">Medications</th>
                  <th className="py-5 px-7">Status</th>
                  <th className="py-5 px-7 text-right">Dispense</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 leading-relaxed">
                {filteredPrescriptions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 px-8 text-center text-slate-400 text-sm">
                      No digital prescriptions found yet. Doctors can issue e-Prescriptions from OPD & Consultation.
                    </td>
                  </tr>
                ) : (
                  filteredPrescriptions.map((rx) => (
                    <tr key={rx.dbId} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-5 px-7">
                        <span className="font-mono font-bold text-[#163956] block">{rx.id}</span>
                        <span className="text-xs text-slate-400">{rx.date}</span>
                      </td>
                      <td className="py-5 px-7">
                        <span className="font-semibold text-slate-900 block">{rx.patientName}</span>
                        <span className="font-mono text-xs text-slate-400">{rx.patientId}</span>
                      </td>
                      <td className="py-5 px-7">
                        <span className="font-medium text-slate-800 block">{rx.doctor}</span>
                        <span className="text-xs text-slate-400">{rx.department}</span>
                      </td>
                      <td className="py-5 px-7">
                        <ul className="space-y-1 text-xs">
                          {rx.items.map((item, idx) => (
                            <li key={idx} className="text-slate-700">
                              <span className="font-semibold text-slate-900">{item.name}</span>{' '}
                              <span className="text-slate-500">
                                ({item.dosage} • {item.frequency} • Qty: {item.quantity || 10})
                              </span>
                            </li>
                          ))}
                        </ul>
                        {rx.instructions && (
                          <p className="text-xs text-slate-400 italic mt-1">{rx.instructions}</p>
                        )}
                      </td>
                      <td className="py-5 px-7">
                        <span
                          className={`inline-block px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                            rx.status === 'Dispensed'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {rx.status}
                        </span>
                        {rx.dispensedBy && (
                          <span className="block text-[11px] text-slate-400 mt-1">
                            By {rx.dispensedBy}
                          </span>
                        )}
                      </td>
                      <td className="py-5 px-7 text-right">
                        {rx.status === 'Dispensed' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Fulfilled</span>
                          </span>
                        ) : hasPermission('dispense_prescription') ? (
                          <button
                            disabled={busyId === rx.dbId}
                            onClick={() => handleDispense(rx)}
                            className="px-4 py-2 bg-[#163956] hover:bg-[#102a40] disabled:opacity-50 text-white rounded-xl text-xs font-semibold cursor-pointer shadow-xs transition-colors"
                          >
                            {busyId === rx.dbId ? 'Dispensing...' : 'Dispense Rx'}
                          </button>
                        ) : (
                          <span className="text-slate-400 text-xs font-mono">Pharmacist Only</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Medicine Inventory Table */
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-sm text-left">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                <tr>
                  <th className="py-6 px-8">Medicine Name</th>
                  <th className="py-6 px-8">Batch No.</th>
                  <th className="py-6 px-8">Expiry Date</th>
                  <th className="py-6 px-8">Stock Units</th>
                  <th className="py-6 px-8">Status</th>
                  <th className="py-6 px-8 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 leading-relaxed">
                {filteredMedicines.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 px-8 text-center text-slate-400 text-sm">
                      No medicines match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredMedicines.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-6 px-8">
                        <span className="font-semibold text-slate-900 block">{m.name}</span>
                        <span className="text-xs text-slate-400 mt-0.5">{m.category}</span>
                      </td>
                      <td className="py-6 px-8 font-mono text-slate-600 text-xs sm:text-sm">
                        {m.batch}
                      </td>
                      <td className="py-6 px-8 text-slate-500 tabular-nums">{m.expiry}</td>
                      <td className="py-6 px-8">
                        <span className="font-bold text-slate-900 tabular-nums">
                          {m.stock} {m.unit}
                        </span>
                        <span className="block text-xs text-slate-400">Min: {m.min}</span>
                      </td>
                      <td className="py-6 px-8">
                        <span
                          className={`inline-block px-3.5 py-1.5 rounded-full text-xs font-medium border ${
                            m.status === 'In Stock'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="py-6 px-8 text-right">
                        {hasPermission('restock_medicine') ? (
                          <button
                            disabled={busyId === m.id}
                            onClick={() => handleRestock(m)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#163956] hover:bg-[#102a40] disabled:opacity-50 text-white rounded-xl text-xs font-semibold cursor-pointer shadow-xs transition-colors"
                          >
                            <PackagePlus className="w-3.5 h-3.5" />
                            <span>{busyId === m.id ? 'Updating...' : 'Restock (+200)'}</span>
                          </button>
                        ) : (
                          <span className="text-slate-400 text-xs font-mono font-medium">
                            Read-Only
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add New Medicine Modal */}
      {showAddModal && hasPermission('restock_medicine') && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-7 py-5 bg-[#163956] text-white flex items-center justify-between">
              <h3 className="text-base font-bold flex items-center gap-2">
                <Plus className="w-5 h-5" />
                <span>Add Medicine to Formulary</span>
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddMedicine} className="p-7 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Medicine Name *
                </label>
                <input
                  type="text"
                  required
                  value={medForm.name}
                  onChange={(e) => setMedForm({ ...medForm, name: e.target.value })}
                  placeholder="e.g. Paracetamol 500mg"
                  className="w-full h-11 px-4 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#163956]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Category
                  </label>
                  <input
                    type="text"
                    value={medForm.category}
                    onChange={(e) => setMedForm({ ...medForm, category: e.target.value })}
                    placeholder="Analgesic / Antibiotic"
                    className="w-full h-11 px-4 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#163956]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Batch No. *
                  </label>
                  <input
                    type="text"
                    required
                    value={medForm.batch}
                    onChange={(e) => setMedForm({ ...medForm, batch: e.target.value })}
                    placeholder="e.g. PCM-2026-B4"
                    className="w-full h-11 px-4 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#163956]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Expiry Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={medForm.expiry}
                    onChange={(e) => setMedForm({ ...medForm, expiry: e.target.value })}
                    className="w-full h-11 px-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#163956]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Initial Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={medForm.stock}
                    onChange={(e) => setMedForm({ ...medForm, stock: e.target.value })}
                    className="w-full h-11 px-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#163956]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Unit
                  </label>
                  <select
                    value={medForm.unit}
                    onChange={(e) => setMedForm({ ...medForm, unit: e.target.value })}
                    className="w-full h-11 px-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#163956]"
                  >
                    <option value="Tablets">Tablets</option>
                    <option value="Capsules">Capsules</option>
                    <option value="Bottles">Bottles</option>
                    <option value="Vials">Vials</option>
                    <option value="Sachets">Sachets</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === 'add-medicine'}
                  className="px-6 py-2.5 bg-[#163956] hover:bg-[#102a40] disabled:opacity-50 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  {busyId === 'add-medicine' ? 'Saving...' : 'Save Medicine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
