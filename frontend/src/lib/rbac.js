export const ALL_ROLES = [
  'Patient',
  'Receptionist',
  'Doctor',
  'Nurse',
  'Laboratory Technician',
  'Pharmacist',
  'Administrator',
];

export const STAFF_CREATABLE_ROLES = [
  'Administrator',
  'Doctor',
  'Nurse',
  'Laboratory Technician',
  'Receptionist',
  'Pharmacist',
];

export const ROLES_META = [
  {
    id: 'Patient',
    label: 'Patient',
    desc: 'Personal appointments, medical history, prescriptions & diagnostic lab reports (strictly self-scoped)',
    clearance: 'Level 1 (Self-Scoped)',
  },
  {
    id: 'Receptionist',
    label: 'Receptionist',
    desc: 'Walk-in registration, optional patient portal login creation, OPD token queue & bed check',
    clearance: 'Level 3 (Front Desk)',
  },
  {
    id: 'Doctor',
    label: 'Doctor',
    desc: 'OPD consultation, clinical EMR diagnosis, lab orders, report sign-off & digital prescriptions',
    clearance: 'Level 4 (Clinical)',
  },
  {
    id: 'Nurse',
    label: 'Nurse',
    desc: 'Ward bed tracking, inpatient admissions/discharges & physiological vitals logging',
    clearance: 'Level 3 (Nursing)',
  },
  {
    id: 'Laboratory Technician',
    label: 'Laboratory Technician',
    desc: 'Diagnostic test queue, result entry & real PDF/JPG/PNG lab report uploads',
    clearance: 'Level 3 (Diagnostics)',
  },
  {
    id: 'Pharmacist',
    label: 'Pharmacist',
    desc: 'Prescription dispensing, atomic stock deduction, low-stock alerts & inventory restocking',
    clearance: 'Level 3 (Pharmacy)',
  },
  {
    id: 'Administrator',
    label: 'Administrator',
    desc: 'Hospital analytics, staff account governance (non-Patient roles), audit logs & system settings',
    clearance: 'Level 5 (Full Governance)',
  },
];

export const ROLE_PERMISSIONS = {
  Doctor: [
    'view_dashboard',
    'view_opd',
    'conduct_consultation',
    'prescribe_medication',
    'order_lab_tests',
    'view_appointments',
    'view_patients_directory',
    'view_patient_emr',
    'view_lab_reports',
    'review_lab_results',
    'view_inpatient_wards',
  ],
  Receptionist: [
    'view_dashboard',
    'register_patient',
    'edit_patient_demographics',
    'view_appointments',
    'book_appointment',
    'checkin_patient',
    'issue_queue_token',
    'view_patients_directory',
    'view_inpatient_wards',
  ],
  Nurse: [
    'view_dashboard',
    'view_inpatient_wards',
    'admit_patient',
    'discharge_patient',
    'record_vitals',
    'view_patients_directory',
    'view_patient_emr',
  ],
  'Laboratory Technician': [
    'view_dashboard',
    'view_lab_workbench',
    'enter_lab_result',
    'upload_lab_report',
    'view_lab_reports',
    'flag_critical_lab',
    'view_patients_directory',
  ],
  Pharmacist: [
    'view_dashboard',
    'view_pharmacy_inventory',
    'dispense_prescription',
    'restock_medicine',
    'adjust_stock',
    'view_patients_directory',
  ],
  Administrator: [
    'view_dashboard',
    'view_executive_reports',
    'export_reports',
    'manage_staff',
    'toggle_staff_status',
    'view_audit_logs',
    'manage_settings',
    'view_inpatient_wards',
    'view_pharmacy_inventory',
  ],
  Patient: [
    'view_dashboard',
    'view_own_records',
    'view_own_appointments',
    'book_appointment',
    'download_own_lab_reports',
  ],
};

export const ROLE_AUTHORIZED_TABS = {
  Doctor: ['Dashboard', 'OPD & Consultation', 'Appointments', 'Patients', 'Laboratory', 'Inpatient / Wards'],
  Receptionist: ['Dashboard', 'Patients', 'Appointments', 'Inpatient / Wards'],
  Nurse: ['Dashboard', 'Inpatient / Wards', 'Patients'],
  'Laboratory Technician': ['Dashboard', 'Laboratory', 'Patients'],
  Pharmacist: ['Dashboard', 'Pharmacy', 'Patients'],
  Administrator: ['Dashboard', 'Reports', 'Inpatient / Wards', 'Pharmacy', 'Settings'],
  Patient: ['Dashboard', 'Appointments', 'Patients', 'Laboratory'],
};

export const isSafeHttpUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};
