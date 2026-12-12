import { useHospital } from '../context/HospitalContext';
import { isSafeHttpUrl } from '../lib/rbac';
import {
  Users,
  Calendar,
  Bed,
  FlaskConical,
  TrendingUp,
  Clock,
  ChevronRight,
  AlertTriangle,
  Activity,
  Pill,
  ShieldCheck,
  UserCheck,
  Stethoscope,
  FileText,
  ClipboardList,
  CheckCircle2,
  Download,
  ExternalLink,
} from 'lucide-react';

export const DashboardView = () => {
  const {
    currentRole,
    currentUser,
    setActiveTab,
    isAuthorizedTab,
    hasPermission,
    patients,
    appointments,
    queue,
    clinicalTimeline,
    prescriptions,
    labReports,
    inventory,
    wards,
    vitalsLogs,
    staff,
    auditLogs,
    advanceQueueToken,
  } = useHospital();

  // Strict client-side defense-in-depth scoping for Patient Portal
  const myPatientCode = currentUser?.patientCode || '';
  const myAppointments =
    currentRole === 'Patient'
      ? appointments.filter((a) => a.patientCode === myPatientCode)
      : appointments;
  const myPrescriptions =
    currentRole === 'Patient'
      ? prescriptions.filter((rx) => rx.patientId === myPatientCode)
      : prescriptions;
  const myLabReports =
    currentRole === 'Patient'
      ? labReports.filter((r) => r.patientId === myPatientCode)
      : labReports;
  const myClinicalHistory =
    currentRole === 'Patient'
      ? clinicalTimeline.filter((c) => c.patientId === myPatientCode)
      : clinicalTimeline;

  // Derived hospital-wide metrics from live Supabase state
  const waitingQueue = queue.filter((q) => q.stage === 'waiting');
  const inConsultQueue = queue.filter((q) => q.stage === 'in_consultation');
  const pendingLabs = labReports.filter((r) => r.status !== 'Completed');
  const completedLabs = labReports.filter((r) => r.status === 'Completed');
  const pendingRx = prescriptions.filter((r) => r.status === 'Pending');
  const dispensedRx = prescriptions.filter((r) => r.status === 'Dispensed');
  const lowStockMeds = inventory.filter((m) => m.status === 'Low Stock');
  const totalBeds = wards.reduce((sum, w) => sum + w.totalBeds, 0);
  const occupiedBeds = wards.reduce((sum, w) => sum + w.occupied, 0);
  const availableBeds = Math.max(0, totalBeds - occupiedBeds);
  const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
  const activeStaffCount = staff.filter((s) => s.isActive).length;

  const getActorMeta = () => {
    const name = currentUser?.name || 'Healthcare Professional';
    switch (currentRole) {
      case 'Doctor':
        return {
          greeting: `Welcome, ${name}`,
          roleBadge: 'Clinical Workspace • Doctor',
          subtitle: 'Live outpatient consultation queue, diagnostic reviews, and e-prescriptions.',
          badgeColor: 'bg-sky-50 text-sky-700 border-sky-200',
        };
      case 'Receptionist':
        return {
          greeting: `Welcome, ${name}`,
          roleBadge: 'Front Desk & Patient Services',
          subtitle: 'Walk-in registrations, OPD token issuance, and appointment desk management.',
          badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        };
      case 'Nurse':
        return {
          greeting: `Welcome, ${name}`,
          roleBadge: 'Inpatient Ward Station & Nursing Care',
          subtitle: 'Real-time bed census, admissions, discharges, and clinical vitals charting.',
          badgeColor: 'bg-teal-50 text-teal-700 border-teal-200',
        };
      case 'Laboratory Technician':
        return {
          greeting: `Welcome, ${name}`,
          roleBadge: 'Diagnostic Pathology & Clinical Laboratory',
          subtitle: 'Test orders, result verification, and cross-device PDF/image report uploads.',
          badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
        };
      case 'Pharmacist':
        return {
          greeting: `Welcome, ${name}`,
          roleBadge: 'Central Hospital Pharmacy & Formulary',
          subtitle: 'Live e-prescription dispensing queue and real-time medicine stock control.',
          badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
        };
      case 'Administrator':
        return {
          greeting: `Welcome, ${name}`,
          roleBadge: 'Medical Superintendent & Governance',
          subtitle: 'Hospital-wide operational metrics, staff RBAC governance, and audit logs.',
          badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
        };
      case 'Patient':
        return {
          greeting: `Welcome, ${name}`,
          roleBadge: `Patient Health Portal • ID: ${myPatientCode || 'Registered'}`,
          subtitle:
            'Your personal appointments, consultation history, active prescriptions, and downloadable lab reports.',
          badgeColor: 'bg-blue-50 text-[#163956] border-blue-200',
        };
      default:
        return {
          greeting: `Welcome, ${name}`,
          roleBadge: `${currentRole} Workspace`,
          subtitle: 'Authorized hospital operational overview.',
          badgeColor: 'bg-slate-50 text-slate-700 border-slate-200',
        };
    }
  };

  const actorMeta = getActorMeta();

  const getRoleMetrics = () => {
    switch (currentRole) {
      case 'Doctor':
        return [
          {
            title: 'OPD Queue Active',
            value: String(waitingQueue.length + inConsultQueue.length),
            sub: `${waitingQueue.length} waiting • ${inConsultQueue.length} in consult`,
            subColor: 'text-emerald-600',
            icon: Users,
            iconBg: 'bg-blue-50',
            iconColor: 'text-[#163956]',
          },
          {
            title: 'Lab Reports Ready',
            value: String(completedLabs.length),
            sub: `${pendingLabs.length} pending in lab`,
            subColor: 'text-purple-600',
            icon: FlaskConical,
            iconBg: 'bg-purple-50',
            iconColor: 'text-purple-600',
          },
          {
            title: 'Prescriptions Issued',
            value: String(prescriptions.length),
            sub: `${pendingRx.length} awaiting pharmacy`,
            subColor: 'text-slate-500',
            icon: Pill,
            iconBg: 'bg-amber-50',
            iconColor: 'text-amber-600',
          },
          {
            title: 'Admitted Inpatients',
            value: String(occupiedBeds),
            sub: `${availableBeds} beds available`,
            subColor: 'text-teal-600',
            icon: Bed,
            iconBg: 'bg-teal-50',
            iconColor: 'text-teal-600',
          },
        ];

      case 'Receptionist':
        return [
          {
            title: 'Registered Patients',
            value: String(patients.length),
            sub: 'Synced in Supabase directory',
            subColor: 'text-emerald-600',
            icon: UserCheck,
            iconBg: 'bg-emerald-50',
            iconColor: 'text-emerald-600',
          },
          {
            title: 'Waiting in OPD Lobby',
            value: String(waitingQueue.length),
            sub: `${inConsultQueue.length} currently in consult`,
            subColor: 'text-amber-600',
            icon: Clock,
            iconBg: 'bg-amber-50',
            iconColor: 'text-amber-600',
          },
          {
            title: 'Total Appointments',
            value: String(appointments.length),
            sub: 'OPD bookings scheduled',
            subColor: 'text-slate-500',
            icon: ClipboardList,
            iconBg: 'bg-blue-50',
            iconColor: 'text-[#163956]',
          },
          {
            title: 'Available Beds',
            value: String(availableBeds),
            sub: `${occupiedBeds} / ${totalBeds} occupied`,
            subColor: 'text-emerald-600',
            icon: Bed,
            iconBg: 'bg-sky-50',
            iconColor: 'text-sky-600',
          },
        ];

      case 'Nurse':
        return [
          {
            title: 'Occupied Beds',
            value: String(occupiedBeds),
            sub: `${occupancyRate}% hospital occupancy`,
            subColor: 'text-slate-600',
            icon: Users,
            iconBg: 'bg-blue-50',
            iconColor: 'text-[#163956]',
          },
          {
            title: 'Available Beds',
            value: String(availableBeds),
            sub: `Across ${wards.length} active wards`,
            subColor: 'text-emerald-600',
            icon: Bed,
            iconBg: 'bg-teal-50',
            iconColor: 'text-teal-600',
          },
          {
            title: 'Vitals Recorded',
            value: String(vitalsLogs.length),
            sub: 'Charted nursing observations',
            subColor: 'text-teal-700',
            icon: Activity,
            iconBg: 'bg-rose-50',
            iconColor: 'text-rose-600',
          },
          {
            title: 'Registered Patients',
            value: String(patients.length),
            sub: 'Available for ward admission',
            subColor: 'text-slate-500',
            icon: ClipboardList,
            iconBg: 'bg-amber-50',
            iconColor: 'text-amber-600',
          },
        ];

      case 'Laboratory Technician':
        return [
          {
            title: 'Pending Test Orders',
            value: String(pendingLabs.length),
            sub: 'Awaiting result entry & upload',
            subColor: 'text-amber-600 font-semibold',
            icon: FlaskConical,
            iconBg: 'bg-purple-50',
            iconColor: 'text-purple-600',
          },
          {
            title: 'Completed Reports',
            value: String(completedLabs.length),
            sub: 'Published to Doctor & Patient',
            subColor: 'text-emerald-600',
            icon: CheckCircle2,
            iconBg: 'bg-emerald-50',
            iconColor: 'text-emerald-600',
          },
          {
            title: 'Uploaded Files',
            value: String(labReports.filter((r) => Boolean(r.fileUrl)).length),
            sub: 'PDF/Images in Supabase Storage',
            subColor: 'text-[#163956]',
            icon: Download,
            iconBg: 'bg-blue-50',
            iconColor: 'text-[#163956]',
          },
          {
            title: 'Total Diagnostic Orders',
            value: String(labReports.length),
            sub: 'All recorded laboratory tests',
            subColor: 'text-slate-500',
            icon: FileText,
            iconBg: 'bg-slate-100',
            iconColor: 'text-slate-600',
          },
        ];

      case 'Pharmacist':
        return [
          {
            title: 'Pending Dispensation',
            value: String(pendingRx.length),
            sub: 'Prescriptions awaiting counter',
            subColor: 'text-amber-600 font-semibold',
            icon: Clock,
            iconBg: 'bg-amber-50',
            iconColor: 'text-amber-600',
          },
          {
            title: 'Dispensed Prescriptions',
            value: String(dispensedRx.length),
            sub: 'Completed with stock deduction',
            subColor: 'text-emerald-600',
            icon: Pill,
            iconBg: 'bg-emerald-50',
            iconColor: 'text-emerald-600',
          },
          {
            title: 'Low-Stock Medicines',
            value: String(lowStockMeds.length),
            sub: 'At or below minimum threshold',
            subColor: lowStockMeds.length > 0 ? 'text-rose-600 font-semibold' : 'text-emerald-600',
            icon: AlertTriangle,
            iconBg: 'bg-rose-50',
            iconColor: 'text-rose-600',
          },
          {
            title: 'Catalog Medicines',
            value: String(inventory.length),
            sub: 'Active formulary entries',
            subColor: 'text-slate-500',
            icon: ClipboardList,
            iconBg: 'bg-blue-50',
            iconColor: 'text-[#163956]',
          },
        ];

      case 'Administrator':
        return [
          {
            title: 'Registered Patients',
            value: String(patients.length),
            sub: `${appointments.length} total appointments`,
            subColor: 'text-emerald-600',
            icon: Users,
            iconBg: 'bg-blue-50',
            iconColor: 'text-[#163956]',
          },
          {
            title: 'Bed Occupancy',
            value: `${occupancyRate}%`,
            sub: `${occupiedBeds} / ${totalBeds} beds occupied`,
            subColor: 'text-slate-500',
            icon: Bed,
            iconBg: 'bg-teal-50',
            iconColor: 'text-teal-600',
          },
          {
            title: 'Active Staff Accounts',
            value: String(activeStaffCount),
            sub: `${staff.length} total provisioned staff`,
            subColor: 'text-emerald-600',
            icon: Stethoscope,
            iconBg: 'bg-emerald-50',
            iconColor: 'text-emerald-600',
          },
          {
            title: 'Audit Trail Entries',
            value: String(auditLogs.length),
            sub: 'Immutable security events',
            subColor: 'text-[#163956]',
            icon: ShieldCheck,
            iconBg: 'bg-indigo-50',
            iconColor: 'text-indigo-600',
          },
        ];

      case 'Patient':
        return [
          {
            title: 'My Appointments',
            value: String(myAppointments.length),
            sub: myAppointments[0]
              ? `Latest: ${myAppointments[0].doctor} (${myAppointments[0].date})`
              : 'Book a doctor visit anytime',
            subColor: 'text-[#163956] font-semibold',
            icon: Calendar,
            iconBg: 'bg-blue-50',
            iconColor: 'text-[#163956]',
          },
          {
            title: 'My Prescriptions',
            value: String(myPrescriptions.length),
            sub: `${myPrescriptions.filter((r) => r.status === 'Dispensed').length} dispensed`,
            subColor: 'text-emerald-600',
            icon: Pill,
            iconBg: 'bg-emerald-50',
            iconColor: 'text-emerald-600',
          },
          {
            title: 'My Lab Reports',
            value: String(myLabReports.length),
            sub: `${myLabReports.filter((r) => r.status === 'Completed').length} ready to view/download`,
            subColor: 'text-purple-600 font-semibold',
            icon: FlaskConical,
            iconBg: 'bg-purple-50',
            iconColor: 'text-purple-600',
          },
          {
            title: 'Clinical Consultations',
            value: String(myClinicalHistory.length),
            sub: 'Verified EMR visit notes',
            subColor: 'text-slate-500',
            icon: FileText,
            iconBg: 'bg-teal-50',
            iconColor: 'text-teal-600',
          },
        ];

      default:
        return [];
    }
  };

  const getRoleQuickActions = () => {
    let actions;
    switch (currentRole) {
      case 'Doctor':
        actions = [
          { label: 'OPD Consultation Desk', tab: 'OPD & Consultation', icon: Stethoscope },
          { label: 'Patients Directory', tab: 'Patients', icon: Users },
          { label: 'Diagnostic Lab Reports', tab: 'Laboratory', icon: FlaskConical },
          { label: 'Inpatient Wards', tab: 'Inpatient / Wards', icon: Bed },
        ];
        break;
      case 'Receptionist':
        actions = [
          { label: 'Register Walk-In Patient', tab: 'Patients', icon: UserCheck },
          { label: 'Schedule Appointment', tab: 'Appointments', icon: Calendar },
          { label: 'Bed Availability Inquiry', tab: 'Inpatient / Wards', icon: Bed },
        ];
        break;
      case 'Nurse':
        actions = [
          { label: 'Manage Inpatient Beds', tab: 'Inpatient / Wards', icon: Bed },
          { label: 'Patient Records', tab: 'Patients', icon: Users },
        ];
        break;
      case 'Laboratory Technician':
        actions = [
          { label: 'Upload Lab Reports', tab: 'Laboratory', icon: FlaskConical },
          { label: 'Patient Lookup', tab: 'Patients', icon: Users },
        ];
        break;
      case 'Pharmacist':
        actions = [
          { label: 'Dispense Prescriptions', tab: 'Pharmacy', icon: Pill },
          { label: 'Patient Lookup', tab: 'Patients', icon: Users },
        ];
        break;
      case 'Administrator':
        actions = [
          { label: 'Manage Staff & RBAC', tab: 'Settings', icon: ShieldCheck },
          { label: 'Hospital Reports', tab: 'Reports', icon: TrendingUp },
          { label: 'Inpatient Wards', tab: 'Inpatient / Wards', icon: Bed },
          { label: 'Pharmacy Inventory', tab: 'Pharmacy', icon: Pill },
        ];
        break;
      case 'Patient':
        actions = [
          { label: 'Book Appointment', tab: 'Appointments', icon: Calendar },
          { label: 'My Lab Reports', tab: 'Laboratory', icon: Download },
          { label: 'My Clinical Profile', tab: 'Patients', icon: FileText },
        ];
        break;
      default:
        actions = [];
    }
    return actions.filter((action) => isAuthorizedTab(action.tab));
  };

  const renderLeftPanel = () => {
    switch (currentRole) {
      case 'Doctor':
        return (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-7 sm:p-9 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Live OPD Consultation Queue</h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Real-time outpatient queue synced from Reception
                </p>
              </div>
              <button
                onClick={() => setActiveTab('OPD & Consultation')}
                className="text-xs font-bold text-[#163956] hover:bg-blue-100 transition-colors cursor-pointer px-4 py-2 bg-blue-50 rounded-xl shrink-0"
              >
                Open OPD Desk
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-bold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="py-4 px-6">Token</th>
                    <th className="py-4 px-6">Patient</th>
                    <th className="py-4 px-6">Department</th>
                    <th className="py-4 px-6">Stage</th>
                    <th className="py-4 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {queue.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 px-6 text-center text-slate-400">
                        No patients in the OPD queue yet.
                      </td>
                    </tr>
                  ) : (
                    queue.slice(0, 8).map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="py-4 px-6 font-mono font-bold text-[#163956]">
                          {item.token}
                        </td>
                        <td className="py-4 px-6">
                          <span className="font-semibold text-slate-900 block">{item.patient}</span>
                          <span className="font-mono text-xs text-slate-400">{item.patientId}</span>
                        </td>
                        <td className="py-4 px-6 text-slate-600">{item.department}</td>
                        <td className="py-4 px-6">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${
                              item.stage === 'completed'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : item.stage === 'in_consultation'
                                ? 'bg-sky-50 text-sky-700 border-sky-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={() => setActiveTab('OPD & Consultation')}
                            className="text-xs font-bold text-[#163956] hover:underline cursor-pointer"
                          >
                            Examine
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'Receptionist':
        return (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-7 sm:p-9 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Scheduled Appointments</h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Live OPD bookings ready for patient check-in
                </p>
              </div>
              <button
                onClick={() => setActiveTab('Appointments')}
                className="text-xs font-bold text-[#163956] hover:bg-blue-100 transition-colors cursor-pointer px-4 py-2 bg-blue-50 rounded-xl shrink-0"
              >
                Manage Bookings
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-bold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="py-4 px-6">Date / Time</th>
                    <th className="py-4 px-6">Patient</th>
                    <th className="py-4 px-6">Department</th>
                    <th className="py-4 px-6">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {appointments.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 px-6 text-center text-slate-400">
                        No appointments scheduled yet.
                      </td>
                    </tr>
                  ) : (
                    appointments.slice(0, 8).map((apt) => (
                      <tr key={apt.id} className="hover:bg-slate-50/70">
                        <td className="py-4 px-6 font-mono text-xs text-slate-700">
                          {apt.date} • {apt.time}
                        </td>
                        <td className="py-4 px-6">
                          <span className="font-semibold text-slate-900 block">{apt.name}</span>
                          <span className="font-mono text-xs text-slate-400">
                            {apt.patientCode}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-slate-600">{apt.type}</td>
                        <td className="py-4 px-6">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${apt.statusColor}`}
                          >
                            {apt.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'Nurse':
        return (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-7 sm:p-9 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Inpatient Bed Census</h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Live occupied and free beds across wards
                </p>
              </div>
              <button
                onClick={() => setActiveTab('Inpatient / Wards')}
                className="text-xs font-bold text-[#163956] hover:bg-blue-100 transition-colors cursor-pointer px-4 py-2 bg-blue-50 rounded-xl shrink-0"
              >
                Open Ward Station
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-bold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="py-4 px-6">Bed</th>
                    <th className="py-4 px-6">Patient</th>
                    <th className="py-4 px-6">Diagnosis</th>
                    <th className="py-4 px-6">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {wards
                    .flatMap((w) => w.beds)
                    .slice(0, 8)
                    .map((bed) => (
                      <tr key={bed.bedId} className="hover:bg-slate-50/70">
                        <td className="py-4 px-6 font-mono font-bold text-[#163956]">
                          {bed.bedId}
                        </td>
                        <td className="py-4 px-6 font-semibold text-slate-900">
                          {bed.patientName || <span className="text-slate-400 font-normal">Free Bed</span>}
                        </td>
                        <td className="py-4 px-6 text-slate-600">{bed.diagnosis || '—'}</td>
                        <td className="py-4 px-6">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${
                              bed.status === 'Occupied'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {bed.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'Laboratory Technician':
        return (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-7 sm:p-9 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Diagnostic Test Bench Queue</h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Upload PDF/JPG/PNG reports to Supabase Storage for doctors and patients
                </p>
              </div>
              <button
                onClick={() => setActiveTab('Laboratory')}
                className="text-xs font-bold text-[#163956] hover:bg-blue-100 transition-colors cursor-pointer px-4 py-2 bg-blue-50 rounded-xl shrink-0"
              >
                Lab Workbench
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-bold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="py-4 px-6">Order / Test</th>
                    <th className="py-4 px-6">Patient</th>
                    <th className="py-4 px-6">Status</th>
                    <th className="py-4 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {labReports.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 px-6 text-center text-slate-400">
                        No laboratory test orders yet.
                      </td>
                    </tr>
                  ) : (
                    labReports.slice(0, 8).map((report) => (
                      <tr key={report.dbId} className="hover:bg-slate-50/70">
                        <td className="py-4 px-6">
                          <span className="font-semibold text-slate-900 block">{report.test}</span>
                          <span className="font-mono text-xs text-slate-400">{report.id}</span>
                        </td>
                        <td className="py-4 px-6 font-medium text-slate-800">
                          {report.patientName}
                        </td>
                        <td className="py-4 px-6">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${
                              report.status === 'Completed'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {report.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={() => setActiveTab('Laboratory')}
                            className="text-xs font-bold text-[#163956] hover:underline cursor-pointer"
                          >
                            {report.status === 'Completed' ? 'View' : 'Upload Result'}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'Pharmacist':
        return (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-7 sm:p-9 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Prescription Dispensing Queue</h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Clinical e-prescriptions waiting for drug fulfillment
                </p>
              </div>
              <button
                onClick={() => setActiveTab('Pharmacy')}
                className="text-xs font-bold text-[#163956] hover:bg-blue-100 transition-colors cursor-pointer px-4 py-2 bg-blue-50 rounded-xl shrink-0"
              >
                Open Pharmacy
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-bold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="py-4 px-6">Rx ID</th>
                    <th className="py-4 px-6">Patient</th>
                    <th className="py-4 px-6">Items</th>
                    <th className="py-4 px-6">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {prescriptions.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 px-6 text-center text-slate-400">
                        No e-prescriptions issued yet.
                      </td>
                    </tr>
                  ) : (
                    prescriptions.slice(0, 8).map((rx) => (
                      <tr key={rx.dbId} className="hover:bg-slate-50/70">
                        <td className="py-4 px-6 font-mono font-bold text-[#163956]">{rx.id}</td>
                        <td className="py-4 px-6 font-semibold text-slate-900">
                          {rx.patientName}
                        </td>
                        <td className="py-4 px-6 text-slate-600">{rx.items.length} item(s)</td>
                        <td className="py-4 px-6">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${
                              rx.status === 'Dispensed'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {rx.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'Administrator':
        return (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-7 sm:p-9 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Hospital Staff Directory</h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Active operational accounts across clinical and administrative roles
                </p>
              </div>
              <button
                onClick={() => setActiveTab('Settings')}
                className="text-xs font-bold text-[#163956] hover:bg-blue-100 transition-colors cursor-pointer px-4 py-2 bg-blue-50 rounded-xl shrink-0"
              >
                Manage Accounts
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-bold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="py-4 px-6">Username</th>
                    <th className="py-4 px-6">Full Name</th>
                    <th className="py-4 px-6">Role</th>
                    <th className="py-4 px-6">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {staff.slice(0, 8).map((member) => (
                    <tr key={member.dbId} className="hover:bg-slate-50/70">
                      <td className="py-4 px-6 font-mono text-xs font-bold text-[#163956]">
                        @{member.username}
                      </td>
                      <td className="py-4 px-6 font-semibold text-slate-900">{member.name}</td>
                      <td className="py-4 px-6 text-slate-600">{member.role}</td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${
                            member.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {member.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'Patient':
        return (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-7 sm:p-9 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">My Scheduled Appointments</h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Showing only records linked to your Patient ID ({myPatientCode})
                </p>
              </div>
              <button
                onClick={() => setActiveTab('Appointments')}
                className="text-xs font-bold text-[#163956] hover:bg-blue-100 transition-colors cursor-pointer px-4 py-2 bg-blue-50 rounded-xl shrink-0"
              >
                Book Visit
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-bold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="py-4 px-6">Date & Time</th>
                    <th className="py-4 px-6">Doctor</th>
                    <th className="py-4 px-6">Department</th>
                    <th className="py-4 px-6">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {myAppointments.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 px-6 text-center text-slate-400">
                        You have no scheduled appointments yet. Click &ldquo;Book Visit&rdquo; to
                        schedule one.
                      </td>
                    </tr>
                  ) : (
                    myAppointments.slice(0, 6).map((apt) => (
                      <tr key={apt.id} className="hover:bg-slate-50/70">
                        <td className="py-4 px-6 font-mono text-xs font-semibold text-slate-800">
                          {apt.date} • {apt.time}
                        </td>
                        <td className="py-4 px-6 font-semibold text-slate-900">{apt.doctor}</td>
                        <td className="py-4 px-6 text-slate-600">{apt.type}</td>
                        <td className="py-4 px-6">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${apt.statusColor}`}
                          >
                            {apt.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const renderRightPanel = () => {
    if (currentRole === 'Patient') {
      return (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-7 sm:p-9 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">My Lab Reports</h2>
              <p className="text-xs text-slate-400 mt-1">
                Verified diagnostic reports available across devices
              </p>
            </div>
            <button
              onClick={() => setActiveTab('Laboratory')}
              className="text-xs font-bold text-[#163956] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          {myLabReports.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              No laboratory reports recorded for your Patient ID yet.
            </p>
          ) : (
            <div className="space-y-3">
              {myLabReports.slice(0, 5).map((r) => (
                <div
                  key={r.dbId}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 text-sm">{r.test}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        r.status === 'Completed'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {r.requestDate} • {r.resultValue || 'Pending verification'}
                  </div>
                  {isSafeHttpUrl(r.fileUrl) && (
                    <div className="flex items-center gap-2 pt-1">
                      <a
                        href={r.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#163956] text-white text-xs font-semibold hover:bg-[#102a40]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>View</span>
                      </a>
                      <a
                        href={r.fileUrl}
                        download={r.fileName || `${r.id}_report`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (currentRole === 'Administrator') {
      return (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-7 sm:p-9 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Recent Audit Events</h2>
              <p className="text-xs text-slate-400 mt-1">Latest hospital governance log</p>
            </div>
            <button
              onClick={() => setActiveTab('Settings')}
              className="text-xs font-bold text-[#163956] hover:underline cursor-pointer"
            >
              Full Audit Log
            </button>
          </div>
          {auditLogs.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">No audit events recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {auditLogs.slice(0, 6).map((log) => (
                <div
                  key={log.logId}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 text-xs">{log.action}</span>
                    <span className="font-mono text-[11px] text-slate-400">{log.timestamp}</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    @{log.user} ({log.role}) {log.details ? `• ${log.details}` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (currentRole === 'Pharmacist') {
      return (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-7 sm:p-9 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Low-Stock Alerts</h2>
              <p className="text-xs text-slate-400 mt-1">Medicines requiring restock indent</p>
            </div>
            <button
              onClick={() => setActiveTab('Pharmacy')}
              className="text-xs font-bold text-[#163956] hover:underline cursor-pointer"
            >
              Restock
            </button>
          </div>
          {lowStockMeds.length === 0 ? (
            <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
              All formulary medicines are above minimum reorder thresholds.
            </p>
          ) : (
            <div className="space-y-3">
              {lowStockMeds.map((m) => (
                <div
                  key={m.id}
                  className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-center justify-between"
                >
                  <div>
                    <span className="font-bold text-slate-900 text-sm block">{m.name}</span>
                    <span className="text-xs text-slate-500">Batch {m.batch}</span>
                  </div>
                  <span className="font-mono text-xs font-bold text-amber-800">
                    {m.stock} / {m.min} {m.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // Default right panel for Doctor / Receptionist / Nurse / Lab Tech
    return (
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-7 sm:p-9 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {currentRole === 'Nurse'
                ? 'Latest Nursing Vitals'
                : currentRole === 'Receptionist'
                ? 'Active OPD Queue'
                : 'Recent Diagnostic Reports'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">Live updates from Supabase</p>
          </div>
        </div>

        {currentRole === 'Nurse' ? (
          vitalsLogs.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">No vitals recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {vitalsLogs.slice(0, 5).map((v) => (
                <div
                  key={v.dbId}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-sm">
                      {v.bedId} — {v.patientName}
                    </span>
                    <span className="font-mono text-xs text-teal-700 font-semibold">
                      SpO2 {v.spo2}%
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 font-mono">
                    Temp {v.temperature}°F • BP {v.bp} • Pulse {v.pulse} bpm
                  </div>
                </div>
              ))}
            </div>
          )
        ) : currentRole === 'Receptionist' ? (
          queue.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">No active OPD tokens yet.</p>
          ) : (
            <div className="space-y-3">
              {queue.slice(0, 5).map((q) => (
                <div
                  key={q.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2"
                >
                  <div>
                    <span className="font-mono font-bold text-[#163956] text-xs mr-2">
                      {q.token}
                    </span>
                    <span className="font-semibold text-slate-900 text-sm">{q.patient}</span>
                    <span className="block text-xs text-slate-500 mt-0.5">{q.department}</span>
                  </div>
                  {q.stage === 'waiting' && hasPermission('checkin_patient') ? (
                    <button
                      onClick={() => advanceQueueToken(q.token, 'in_consultation')}
                      className="px-3 py-1.5 rounded-xl bg-[#163956] text-white text-xs font-semibold cursor-pointer hover:bg-[#102a40]"
                    >
                      Send to Doctor
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-slate-500">{q.status}</span>
                  )}
                </div>
              ))}
            </div>
          )
        ) : labReports.length === 0 ? (
          <p className="text-sm text-slate-400 py-8 text-center">No diagnostic reports yet.</p>
        ) : (
          <div className="space-y-3">
            {labReports.slice(0, 5).map((r) => (
              <div
                key={r.dbId}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-3"
              >
                <div>
                  <span className="font-bold text-slate-900 text-sm block">{r.test}</span>
                  <span className="text-xs text-slate-500">
                    {r.patientName} ({r.patientId})
                  </span>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                    r.status === 'Completed'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const metrics = getRoleMetrics();
  const quickActions = getRoleQuickActions();

  return (
    <div className="space-y-10 sm:space-y-12 pb-20 animate-fade-in text-slate-800">
      {/* Greeting Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 sm:pb-8 border-b border-slate-200/70">
        <div>
          <span
            className={`inline-block px-3.5 py-1 rounded-full text-xs font-bold border mb-3 ${actorMeta.badgeColor}`}
          >
            {actorMeta.roleBadge}
          </span>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 leading-snug">
            {actorMeta.greeting}
          </h1>
          <p className="text-sm sm:text-base text-slate-500 mt-2 max-w-2xl leading-relaxed">
            {actorMeta.subtitle}
          </p>
        </div>

        {/* Quick Actions */}
        {quickActions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.label}
                  onClick={() => setActiveTab(action.tab)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#163956] hover:text-white text-slate-700 border border-slate-200 rounded-2xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                >
                  <Icon className="w-4 h-4" />
                  <span>{action.label}</span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 4 Live Role Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.title}
              className="bg-white p-7 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {metric.title}
                </span>
                <div className={`p-2.5 rounded-2xl ${metric.iconBg}`}>
                  <Icon className={`w-5 h-5 ${metric.iconColor}`} />
                </div>
              </div>
              <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 tabular-nums mt-4">
                {metric.value}
              </div>
              <p className={`text-xs mt-2.5 leading-relaxed ${metric.subColor}`}>{metric.sub}</p>
            </div>
          );
        })}
      </div>

      {/* 2-Column Live Operational Panels */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2">{renderLeftPanel()}</div>
        <div>{renderRightPanel()}</div>
      </div>
    </div>
  );
};
