import { useState } from 'react';
import { useHospital } from '../context/HospitalContext';
import { Calendar, Clock, ChevronRight, Loader2 } from 'lucide-react';

export const AppointmentsView = () => {
  const {
    showToast,
    setActiveTab,
    currentRole,
    currentUser,
    hasPermission,
    appointments,
    patients,
    staff,
    bookAppointment,
  } = useHospital();

  const doctorList = staff.filter((s) => s.role === 'Doctor' && s.isActive);
  const defaultDoctor = doctorList[0]?.name || 'Dr. Ananya Sharma';

  const [selectedSlot, setSelectedSlot] = useState('10:00 AM');
  const [department, setDepartment] = useState('General Medicine');
  const [doctor, setDoctor] = useState(defaultDoctor);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedPatientCode, setSelectedPatientCode] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [viewTab, setViewTab] = useState(hasPermission('book_appointment') ? 'book' : 'schedule');

  const timeSlots = ['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM'];

  // Strict Data Scoping: Patients ONLY see their own appointments
  const scopedAppointments =
    currentRole === 'Patient'
      ? appointments.filter((apt) => apt.patientCode === currentUser?.patientCode)
      : appointments;

  const activePatient =
    currentRole === 'Patient'
      ? { id: currentUser?.patientCode, name: currentUser?.name }
      : patients.find((p) => p.id === selectedPatientCode) || patients[0] || null;

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!activePatient?.id) {
      showToast('Please register a patient before booking an appointment.', 'error');
      return;
    }

    setSubmitting(true);
    const res = await bookAppointment({
      patientCode: activePatient.id,
      patientName: activePatient.name,
      department,
      doctorName: doctor || defaultDoctor,
      appointmentDate: selectedDate,
      timeSlot: selectedSlot,
      reason: reason.trim() || 'Outpatient consultation',
    });
    setSubmitting(false);

    if (res?.success) {
      setReason('');
      setViewTab('schedule');
    }
  };

  return (
    <div className="space-y-10 sm:space-y-12 pb-20 animate-fade-in max-w-6xl mx-auto text-slate-800">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 sm:pb-8 border-b border-slate-200/70">
        <div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 leading-snug">
            {viewTab === 'book' ? 'Book OPD Appointment' : 'Appointment Schedule'}
          </h1>
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-500 mt-2">
            <span>Appointments</span>
            <ChevronRight className="w-4 h-4 text-slate-300" />
            <span className="text-slate-800 font-medium">
              {viewTab === 'book' ? 'New OPD Booking' : 'Live Supabase Schedule'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {hasPermission('book_appointment') && (
            <button
              onClick={() => setViewTab('book')}
              className={`px-5 py-3 text-sm font-semibold rounded-2xl transition-all cursor-pointer ${
                viewTab === 'book'
                  ? 'bg-[#163956] text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Book New
            </button>
          )}
          <button
            onClick={() => setViewTab('schedule')}
            className={`px-5 py-3 text-sm font-semibold rounded-2xl transition-all cursor-pointer ${
              viewTab === 'schedule'
                ? 'bg-[#163956] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {currentRole === 'Patient'
              ? `My Bookings (${scopedAppointments.length})`
              : `All Scheduled (${scopedAppointments.length})`}
          </button>
        </div>
      </div>

      {viewTab === 'book' && hasPermission('book_appointment') ? (
        <div className="space-y-8">
          <div className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200/80 shadow-xs space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2.5">
                  Department
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl text-slate-900 cursor-pointer"
                >
                  <option value="General Medicine">General Medicine</option>
                  <option value="Cardiology">Cardiology</option>
                  <option value="Pediatrics">Pediatrics</option>
                  <option value="Orthopedics">Orthopedics</option>
                  <option value="Gynecology">Gynecology</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2.5">
                  Consulting Physician
                </label>
                <select
                  value={doctor}
                  onChange={(e) => setDoctor(e.target.value)}
                  className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl text-slate-900 cursor-pointer"
                >
                  {(doctorList.length > 0 ? doctorList : [{ name: 'Dr. Ananya Sharma', id: 'DOC-101' }]).map((doc) => (
                    <option key={doc.id} value={doc.name}>
                      {doc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2.5">
                  Consultation Date
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full h-12 px-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl text-slate-900"
                />
              </div>
            </div>

            <div className="pt-8 border-t border-slate-100">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-4">
                Available Time Slots
              </label>
              <div className="flex flex-wrap items-center gap-3.5">
                {timeSlots.map((slot) => {
                  const isSelected = selectedSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`px-5 py-3 rounded-2xl text-sm font-semibold transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-[#163956] text-white border-[#163956] shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <form
            onSubmit={handleConfirm}
            className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200/80 shadow-xs space-y-8"
          >
            <div className="p-6 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <div className="font-bold text-slate-900 text-lg">{doctor}</div>
                <div className="text-sm text-slate-500">{department}</div>
              </div>
              <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#163956]" />
                  <span className="font-semibold text-slate-900">{selectedDate}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#163956]" />
                  <span className="font-semibold text-slate-900">{selectedSlot}</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2.5">
                Patient
              </label>
              {currentRole === 'Patient' ? (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900">
                  {currentUser?.name} ({currentUser?.patientCode})
                </div>
              ) : patients.length === 0 ? (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  No registered patients found yet. Register a patient first in the Patients tab.
                </div>
              ) : (
                <select
                  value={activePatient?.id || ''}
                  onChange={(e) => setSelectedPatientCode(e.target.value)}
                  className="w-full h-12 px-4 text-sm bg-slate-50 border border-slate-200 rounded-2xl text-slate-900"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.id}) — {p.phone}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2.5">
                Reason for Visit & Symptoms
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Describe symptoms or follow-up reason..."
                className="w-full p-4 text-sm bg-slate-50/70 border border-slate-200 rounded-2xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#163956]/20"
              />
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100">
              <button
                type="submit"
                disabled={submitting || !activePatient?.id}
                className="h-12 px-8 bg-[#163956] hover:bg-[#102a40] disabled:opacity-50 text-white text-sm font-semibold rounded-2xl shadow-xs transition-colors cursor-pointer inline-flex items-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Confirm & Generate OPD Token</span>
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          {scopedAppointments.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              No appointments booked yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm text-left">
                <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="py-6 px-8">Date & Time</th>
                    <th className="py-6 px-8">Patient</th>
                    <th className="py-6 px-8">Department</th>
                    <th className="py-6 px-8">Doctor</th>
                    <th className="py-6 px-8">Status</th>
                    <th className="py-6 px-8 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 leading-relaxed">
                  {scopedAppointments.map((apt) => (
                    <tr key={apt.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-6 px-8 font-mono font-semibold text-slate-900 text-xs">
                        {apt.date} • {apt.time}
                      </td>
                      <td className="py-6 px-8">
                        <span className="font-semibold text-slate-900 block">{apt.name}</span>
                        <span className="font-mono text-xs text-slate-400">{apt.patientCode}</span>
                      </td>
                      <td className="py-6 px-8 text-slate-600">{apt.type}</td>
                      <td className="py-6 px-8 text-slate-600">{apt.doctor}</td>
                      <td className="py-6 px-8">
                        <span className={`inline-block px-3.5 py-1.5 rounded-full text-xs font-medium border ${apt.statusColor}`}>
                          {apt.status}
                        </span>
                      </td>
                      <td className="py-6 px-8 text-right">
                        {hasPermission('conduct_consultation') ? (
                          <button
                            onClick={() => setActiveTab('OPD & Consultation')}
                            className="text-sm font-semibold text-[#163956] hover:text-[#102a40] cursor-pointer"
                          >
                            Start Consult
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400 font-mono">Confirmed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
