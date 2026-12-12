import { useState, useMemo } from 'react';
import { useHospital } from '../context/HospitalContext';
import {
  Download,
  ChevronRight,
  Users,
  Calendar,
  Bed,
  FlaskConical,
  Pill,
  FileBarChart,
  CheckCircle2,
  AlertTriangle,
  Stethoscope,
} from 'lucide-react';

const CHART_COLORS = ['#163956', '#2563EB', '#0EA5E9', '#10B981', '#F59E0B', '#64748B'];

const escapeCsvCell = (value) => {
  const raw = String(value ?? '');
  const guarded = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${guarded.replace(/"/g, '""')}"`;
};

export const ReportsAnalyticsView = () => {
  const {
    patients,
    appointments,
    queue,
    labReports,
    prescriptions,
    wards,
    inventory,
    staff,
    showToast,
    hasPermission,
  } = useHospital();

  const [activeTab, setActiveTab] = useState('OPD');

  const totalBeds = wards.reduce((sum, w) => sum + w.totalBeds, 0);
  const occupiedBeds = wards.reduce((sum, w) => sum + w.occupied, 0);
  const availableBeds = Math.max(0, totalBeds - occupiedBeds);
  const occupancyPct = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  const waitingQueue = queue.filter((q) => q.stage === 'waiting').length;
  const completedQueue = queue.filter((q) => q.stage === 'completed').length;
  const pendingLabs = labReports.filter((r) => r.status !== 'Completed').length;
  const completedLabs = labReports.filter((r) => r.status === 'Completed').length;
  const pendingRx = prescriptions.filter((r) => r.status === 'Pending').length;
  const dispensedRx = prescriptions.filter((r) => r.status === 'Dispensed').length;
  const lowStockMeds = inventory.filter((m) => m.status === 'Low Stock').length;
  const activeStaffCount = staff.filter((s) => s.isActive).length;

  const departmentDistribution = useMemo(() => {
    const counts = {};
    const source = appointments.length > 0 ? appointments : patients;
    source.forEach((item) => {
      const dept = item.type || item.department || 'General Medicine';
      counts[dept] = (counts[dept] || 0) + 1;
    });

    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    if (total === 0) return [];

    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count], idx) => ({
        name,
        count,
        percent: Math.round((count / total) * 100),
        color: CHART_COLORS[idx % CHART_COLORS.length],
      }));
  }, [appointments, patients]);

  const handleExportCsv = () => {
    const rows = [
      ['Metric Category', 'Metric Name', 'Live Value'],
      ['OPD', 'Total Registered Patients', patients.length],
      ['OPD', 'Total Scheduled Appointments', appointments.length],
      ['OPD', 'Waiting OPD Tokens', waitingQueue],
      ['OPD', 'Completed OPD Consultations', completedQueue],
      ['IPD', 'Total Beds', totalBeds],
      ['IPD', 'Occupied Beds', occupiedBeds],
      ['IPD', 'Available Beds', availableBeds],
      ['IPD', 'Occupancy Rate (%)', occupancyPct],
      ['Laboratory', 'Pending Lab Orders', pendingLabs],
      ['Laboratory', 'Completed Lab Reports', completedLabs],
      ['Pharmacy', 'Pending Prescriptions', pendingRx],
      ['Pharmacy', 'Dispensed Prescriptions', dispensedRx],
      ['Pharmacy', 'Low-Stock Medicines', lowStockMeds],
      ['Staff', 'Active Staff Accounts', activeStaffCount],
    ];

    const csv = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jeevanta_hospital_report_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Exported live hospital analytics CSV report.', 'success');
  };

  const tabCards = useMemo(() => {
    switch (activeTab) {
      case 'IPD':
        return [
          { label: 'Total Hospital Beds', value: totalBeds, sub: `Across ${wards.length} wards`, icon: Bed },
          { label: 'Occupied Beds', value: occupiedBeds, sub: `${occupancyPct}% overall occupancy`, icon: Users },
          { label: 'Available Beds', value: availableBeds, sub: 'Ready for admission', icon: CheckCircle2 },
          { label: 'Active Wards', value: wards.length, sub: 'General, ICU, Maternity, Pediatric', icon: FileBarChart },
        ];
      case 'Laboratory':
        return [
          { label: 'Total Lab Orders', value: labReports.length, sub: 'All diagnostic requests', icon: FlaskConical },
          { label: 'Pending / Processing', value: pendingLabs, sub: 'Awaiting upload/verification', icon: AlertTriangle },
          { label: 'Completed Reports', value: completedLabs, sub: 'Available in portal', icon: CheckCircle2 },
          {
            label: 'Files Uploaded',
            value: labReports.filter((r) => Boolean(r.fileUrl)).length,
            sub: 'Stored in Supabase Storage',
            icon: Download,
          },
        ];
      case 'Pharmacy':
        return [
          { label: 'Formulary Items', value: inventory.length, sub: 'Active catalog medicines', icon: Pill },
          { label: 'Low Stock Alerts', value: lowStockMeds, sub: 'At or below minimum threshold', icon: AlertTriangle },
          { label: 'Pending Prescriptions', value: pendingRx, sub: 'Awaiting dispensation', icon: Calendar },
          { label: 'Dispensed Prescriptions', value: dispensedRx, sub: 'Fulfilled to patients', icon: CheckCircle2 },
        ];
      case 'Staff':
        return [
          { label: 'Total Staff Accounts', value: staff.length, sub: 'Provisioned in Supabase', icon: Users },
          { label: 'Active Accounts', value: activeStaffCount, sub: 'Authorized to sign in', icon: CheckCircle2 },
          {
            label: 'Doctors Registered',
            value: staff.filter((s) => s.role === 'Doctor' && s.isActive).length,
            sub: 'Active clinical consultants',
            icon: Stethoscope,
          },
          {
            label: 'Deactivated Accounts',
            value: staff.filter((s) => !s.isActive).length,
            sub: 'Access revoked',
            icon: AlertTriangle,
          },
        ];
      default:
        return [
          { label: 'Registered Patients', value: patients.length, sub: 'Live Supabase directory', icon: Users },
          { label: 'Scheduled Appointments', value: appointments.length, sub: 'OPD bookings recorded', icon: Calendar },
          { label: 'Waiting in OPD Queue', value: waitingQueue, sub: 'Active lobby tokens', icon: Stethoscope },
          { label: 'Completed Consultations', value: completedQueue, sub: 'OPD visits finished', icon: CheckCircle2 },
        ];
    }
  }, [
    activeTab,
    totalBeds,
    wards.length,
    occupiedBeds,
    occupancyPct,
    availableBeds,
    labReports,
    pendingLabs,
    completedLabs,
    inventory.length,
    lowStockMeds,
    pendingRx,
    dispensedRx,
    staff,
    activeStaffCount,
    patients.length,
    appointments.length,
    waitingQueue,
    completedQueue,
  ]);

  return (
    <div className="space-y-10 sm:space-y-12 pb-20 animate-fade-in max-w-6xl mx-auto text-slate-800">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 sm:pb-8 border-b border-slate-200/70">
        <div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 flex items-center gap-3.5 leading-snug">
            <FileBarChart className="w-8 h-8 text-[#163956] shrink-0" />
            <span>Hospital Reports & Analytics</span>
          </h1>
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-500 mt-2">
            <span>Reports</span>
            <ChevronRight className="w-4 h-4 text-slate-300" />
            <span className="text-slate-800 font-medium">{activeTab} Live Metrics</span>
          </div>
        </div>

        {hasPermission('export_reports') && (
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-5 py-3 bg-[#163956] hover:bg-[#102a40] text-white text-sm font-semibold rounded-2xl shadow-2xs transition-colors cursor-pointer shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Export Live CSV</span>
          </button>
        )}
      </div>

      {/* Sub Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-8 sm:gap-10 text-sm font-semibold overflow-x-auto pb-0.5">
        {['OPD', 'IPD', 'Laboratory', 'Pharmacy', 'Staff'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`py-4 transition-colors border-b-2 cursor-pointer text-sm whitespace-nowrap ${
              activeTab === tab
                ? 'border-[#163956] text-[#163956] font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* 4 Live KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
        {tabCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white p-7 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs"
            >
              <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider">
                <span>{card.label}</span>
                <Icon className="w-5 h-5 text-[#163956]" />
              </div>
              <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 tabular-nums mt-3">
                {card.value}
              </div>
              <div className="text-xs font-medium text-slate-500 mt-2">{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Live Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Ward Occupancy Breakdown */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Ward Occupancy Breakdown</h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Live bed allocation across hospital inpatient units
            </p>
          </div>

          <div className="space-y-4">
            {wards.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">No ward data available.</p>
            ) : (
              wards.map((w) => {
                const pct = w.totalBeds > 0 ? Math.round((w.occupied / w.totalBeds) * 100) : 0;
                return (
                  <div key={w.wardId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-800">{w.name}</span>
                      <span className="font-mono text-xs font-bold text-slate-600">
                        {w.occupied} / {w.totalBeds} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#163956] h-full rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Department-wise Distribution */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Department-wise Distribution</h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Calculated from live patient & appointment records
            </p>
          </div>

          {departmentDistribution.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              No patient or appointment records yet. Distribution updates automatically as patients
              register and book OPD slots.
            </div>
          ) : (
            <div className="space-y-4">
              {departmentDistribution.map((dept) => (
                <div key={dept.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: dept.color }}
                      />
                      <span className="text-slate-700 font-medium">{dept.name}</span>
                    </div>
                    <span className="font-bold text-slate-900 tabular-nums text-xs">
                      {dept.count} ({dept.percent}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${dept.percent}%`, backgroundColor: dept.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
