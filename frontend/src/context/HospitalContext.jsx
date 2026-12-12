/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { ROLE_PERMISSIONS, ROLE_AUTHORIZED_TABS, STAFF_CREATABLE_ROLES } from '../lib/rbac';

const HospitalContext = createContext(null);

const SESSION_STORAGE_KEY = 'jeevanta_hms_session_v2';
const ALLOWED_REPORT_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_REPORT_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const loadSession = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.id || !parsed?.role || !parsed?.username) return null;
    return parsed;
  } catch {
    return null;
  }
};

const saveSession = (user) => {
  if (typeof window === 'undefined') return;
  try {
    if (!user) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
    }
  } catch {
    // Ignore storage errors
  }
};

const formatDateShort = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatTimestamp = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

export const HospitalProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => loadSession());
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(loadSession()));
  const [authChecking, setAuthChecking] = useState(() => Boolean(loadSession()));
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [viewMode, setViewMode] = useState('workspace');
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Live Supabase collections
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [queue, setQueue] = useState([]);
  const [clinicalTimeline, setClinicalTimeline] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [labReports, setLabReports] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [wards, setWards] = useState([]);
  const [vitalsLogs, setVitalsLogs] = useState([]);
  const [staff, setStaff] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [hospitalSettings, setHospitalSettings] = useState({
    name: 'City Government General Hospital',
    code: 'CGGH-BLR-01',
    address: '12, Hospital Road, Central District, Bengaluru',
    email: 'info@cityhospital.gov.in',
    phone: '080-23456789',
    helpline: '108 / 102',
  });

  // UI state
  const [toastMessage, setToastMessage] = useState(null);
  const [showWorkflowModal, setShowWorkflowModal] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const currentRole = currentUser?.role || null;

  const showToast = useCallback((msgOrObj, fallbackType = 'success') => {
    if (typeof msgOrObj === 'object' && msgOrObj !== null) {
      setToastMessage({
        message: msgOrObj.message || '',
        type: msgOrObj.type || 'info',
      });
    } else {
      setToastMessage({
        message: String(msgOrObj || ''),
        type: fallbackType,
      });
    }
    setTimeout(() => setToastMessage(null), 4000);
  }, []);

  const hasPermission = useCallback(
    (permission) => {
      if (!currentRole || !permission) return false;
      const permissions = ROLE_PERMISSIONS[currentRole] || [];
      if (Array.isArray(permission)) {
        return permission.some((p) => permissions.includes(p));
      }
      return permissions.includes(permission);
    },
    [currentRole]
  );

  const isAuthorizedTab = useCallback(
    (tab) => {
      if (!currentRole || !tab) return false;
      const allowed = ROLE_AUTHORIZED_TABS[currentRole] || [];
      return allowed.includes(tab);
    },
    [currentRole]
  );

  const authorizedTabs = ROLE_AUTHORIZED_TABS[currentRole] || ['Dashboard'];

  const clearAllData = useCallback(() => {
    setPatients([]);
    setAppointments([]);
    setQueue([]);
    setClinicalTimeline([]);
    setPrescriptions([]);
    setLabReports([]);
    setInventory([]);
    setWards([]);
    setVitalsLogs([]);
    setStaff([]);
    setAuditLogs([]);
  }, []);

  const writeAuditLog = useCallback(
    async (action, details = '', actorOverride = null) => {
      if (!supabase) return;
      const actor = actorOverride || currentUser;
      if (!actor) return;
      await supabase.from('audit_logs').insert({
        actor_username: actor.username || actor.email || 'system',
        actor_role: actor.role || 'System',
        action,
        details,
      });
    },
    [currentUser]
  );

  // Fetch all authorized live collections from Supabase PostgreSQL
  const refreshData = useCallback(
    async (userOverride = null) => {
      const user = userOverride || currentUser;
      if (!supabase || !user) return;

      setIsLoadingData(true);
      try {
        const isPatient = user.role === 'Patient';
        const patientCode = user.patientCode || '';

        // Strictly scope patient-facing queries to ONLY the logged-in patient's patient_code
        const patientsQuery = isPatient
          ? supabase.from('patients').select('*').eq('patient_code', patientCode).order('created_at', { ascending: false })
          : supabase.from('patients').select('*').order('created_at', { ascending: false });

        const appointmentsQuery = isPatient
          ? supabase.from('appointments').select('*').eq('patient_code', patientCode).order('created_at', { ascending: false })
          : supabase.from('appointments').select('*').order('created_at', { ascending: false });

        const queueQuery = isPatient
          ? supabase.from('opd_queue').select('*').eq('patient_code', patientCode).order('created_at', { ascending: false })
          : supabase.from('opd_queue').select('*').order('created_at', { ascending: true });

        const clinicalQuery = isPatient
          ? supabase.from('clinical_records').select('*').eq('patient_code', patientCode).order('created_at', { ascending: false })
          : supabase.from('clinical_records').select('*').order('created_at', { ascending: false });

        const labQuery = isPatient
          ? supabase.from('lab_reports').select('*').eq('patient_code', patientCode).order('created_at', { ascending: false })
          : supabase.from('lab_reports').select('*').order('created_at', { ascending: false });

        const rxQuery = isPatient
          ? supabase.from('prescriptions').select('*').eq('patient_code', patientCode).order('created_at', { ascending: false })
          : supabase.from('prescriptions').select('*').order('created_at', { ascending: false });

        const [
          patientsRes,
          appointmentsRes,
          queueRes,
          clinicalRes,
          labRes,
          rxRes,
          medsRes,
          wardsRes,
          bedsRes,
          vitalsRes,
          staffRes,
          auditRes,
          settingsRes,
        ] = await Promise.all([
          patientsQuery,
          appointmentsQuery,
          queueQuery,
          clinicalQuery,
          labQuery,
          rxQuery,
          isPatient ? Promise.resolve({ data: [] }) : supabase.from('medicines').select('*').order('name', { ascending: true }),
          isPatient ? Promise.resolve({ data: [] }) : supabase.from('wards').select('*').order('ward_code', { ascending: true }),
          isPatient ? Promise.resolve({ data: [] }) : supabase.from('ward_beds').select('*').order('bed_code', { ascending: true }),
          isPatient
            ? supabase.from('vitals_logs').select('*').eq('patient_code', patientCode).order('recorded_at', { ascending: false })
            : supabase.from('vitals_logs').select('*').order('recorded_at', { ascending: false }),
          isPatient ? Promise.resolve({ data: [] }) : supabase.from('staff_directory_view').select('*'),
          user.role === 'Administrator'
            ? supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100)
            : Promise.resolve({ data: [] }),
          supabase.from('hospital_settings').select('*').eq('id', 1).maybeSingle(),
        ]);

        setPatients(
          (patientsRes.data || []).map((p) => ({
            dbId: p.id,
            id: p.patient_code,
            name: p.full_name,
            age: p.age ?? 28,
            dob: p.dob || 'Not Recorded',
            gender: p.gender || 'Other',
            phone: p.phone,
            email: p.email || '',
            address: p.address || 'City District',
            bloodGroup: p.blood_group || 'O+',
            aadhaar: p.aadhaar || 'Not Provided',
            maritalStatus: p.marital_status || 'Single',
            emergencyContactName: p.emergency_contact_name || '',
            emergencyContactPhone: p.emergency_contact_phone || '',
            department: p.department || 'General Medicine',
            status: p.status || 'Active',
            lastVisit: p.last_visit || formatDateShort(p.created_at),
            hasPortalAccount: Boolean(p.user_id),
          }))
        );

        setAppointments(
          (appointmentsRes.data || []).map((a) => ({
            id: a.id,
            patientCode: a.patient_code,
            name: a.patient_name,
            type: a.department,
            doctor: a.doctor_name,
            date: a.appointment_date,
            time: a.time_slot,
            reason: a.reason || '',
            status: a.status,
            statusColor:
              a.status === 'Completed'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : a.status === 'In consultation'
                ? 'bg-sky-50 text-sky-700 border-sky-200'
                : a.status === 'Waiting'
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-blue-50 text-blue-700 border-blue-200',
          }))
        );

        setQueue(
          (queueRes.data || []).map((q) => ({
            id: q.id,
            token: q.token,
            patientId: q.patient_code,
            patient: q.patient_name,
            department: q.department || 'General Medicine',
            time: q.time_label,
            status: q.status,
            stage: q.stage,
            createdAt: q.created_at,
          }))
        );

        setClinicalTimeline(
          (clinicalRes.data || []).map((c) => ({
            dbId: c.id,
            id: c.record_code,
            patientId: c.patient_code,
            patientName: c.patient_name,
            doctor: c.doctor_name,
            type: c.record_type || 'Consultation',
            chiefComplaint: c.chief_complaint || '',
            title: c.diagnosis,
            notes: c.notes || c.chief_complaint || '',
            date: c.visit_date || formatDateShort(c.created_at),
          }))
        );

        setLabReports(
          (labRes.data || []).map((r) => ({
            dbId: r.id,
            id: r.report_code,
            patientId: r.patient_code,
            patientName: r.patient_name,
            test: r.test_name,
            requestedBy: r.requested_by,
            requestDate: r.request_date || formatDateShort(r.created_at),
            status: r.status,
            resultValue: r.result_value || '',
            referenceRange: r.reference_range || 'Normal Reference Range',
            metrics: Array.isArray(r.metrics) ? r.metrics : [],
            remarks: r.remarks || '',
            fileName: r.file_name || null,
            fileUrl: r.file_url || null,
            fileMime: r.file_mime || null,
            reviewedBy: r.reviewed_by || null,
            reviewedAt: r.reviewed_at ? formatTimestamp(r.reviewed_at) : null,
            completedAt: r.completed_at ? formatTimestamp(r.completed_at) : null,
          }))
        );

        setPrescriptions(
          (rxRes.data || []).map((rx) => ({
            dbId: rx.id,
            id: rx.rx_code,
            patientId: rx.patient_code,
            patientName: rx.patient_name,
            doctor: rx.doctor_name,
            department: rx.department,
            date: rx.prescribed_date || formatDateShort(rx.created_at),
            status: rx.status,
            instructions: rx.instructions || '',
            items: Array.isArray(rx.items) ? rx.items : [],
            dispensedBy: rx.dispensed_by || null,
            dispensedAt: rx.dispensed_at ? formatTimestamp(rx.dispensed_at) : null,
          }))
        );

        setInventory(
          (medsRes.data || []).map((m) => ({
            id: m.id,
            name: m.name,
            category: m.category,
            batch: m.batch_no,
            expiry: m.expiry_date,
            stock: m.stock,
            min: m.min_stock,
            unit: m.unit,
            status: m.stock <= m.min_stock ? 'Low Stock' : 'In Stock',
          }))
        );

        const rawBeds = bedsRes.data || [];
        setWards(
          (wardsRes.data || []).map((w) => {
            const wardBeds = rawBeds
              .filter((b) => b.ward_code === w.ward_code)
              .map((b) => ({
                id: b.id,
                bedId: b.bed_code,
                wardCode: b.ward_code,
                status: b.status,
                patientId: b.patient_code,
                patientName: b.patient_name,
                diagnosis: b.diagnosis,
                admissionDate: b.admission_date,
              }));
            const occupied = wardBeds.filter((b) => b.status === 'Occupied').length;
            return {
              id: w.id,
              wardId: w.ward_code,
              name: w.name,
              wardType: w.ward_type,
              floor: w.floor,
              totalBeds: wardBeds.length || w.total_beds,
              occupied,
              available: Math.max(0, (wardBeds.length || w.total_beds) - occupied),
              beds: wardBeds,
            };
          })
        );

        setVitalsLogs(
          (vitalsRes.data || []).map((v) => ({
            dbId: v.id,
            id: v.vital_code,
            bedId: v.bed_code,
            patientId: v.patient_code,
            patientName: v.patient_name,
            temperature: Number(v.temperature),
            bp: v.blood_pressure,
            pulse: v.pulse,
            spo2: v.spo2,
            notes: v.notes,
            recordedBy: v.recorded_by,
            timestamp: formatTimestamp(v.recorded_at),
          }))
        );

        setStaff(
          (staffRes.data || []).map((s) => ({
            dbId: s.id,
            id: s.employee_id || s.username,
            username: s.username,
            name: s.full_name,
            role: s.role,
            dept: s.department || 'General',
            email: s.email || '',
            phone: s.phone || '',
            status: s.is_active ? 'Active' : 'Inactive',
            isActive: s.is_active,
          }))
        );

        setAuditLogs(
          (auditRes.data || []).map((l) => ({
            logId: l.id,
            user: l.actor_username,
            role: l.actor_role,
            action: l.action,
            details: l.details || '',
            timestamp: formatTimestamp(l.created_at),
          }))
        );

        if (settingsRes?.data) {
          setHospitalSettings({
            name: settingsRes.data.name,
            code: settingsRes.data.facility_code,
            address: settingsRes.data.address,
            email: settingsRes.data.email,
            phone: settingsRes.data.phone,
            helpline: settingsRes.data.helpline,
          });
        }
      } catch (err) {
        console.error('Supabase data sync failed:', err);
        showToast('Failed to sync hospital records from Supabase.', 'error');
      } finally {
        setIsLoadingData(false);
      }
    },
    [currentUser, showToast]
  );

  // Verify persisted session against Supabase on initial page mount
  useEffect(() => {
    let active = true;
    const verify = async () => {
      const saved = loadSession();
      if (!saved || !supabase) {
        if (saved && !supabase) {
          saveSession(null);
          setCurrentUser(null);
          setIsAuthenticated(false);
        }
        setAuthChecking(false);
        return;
      }

      try {
        const { data, error } = await supabase.rpc('verify_active_user', {
          p_user_id: saved.id,
        });
        if (!active) return;

        if (error || !data?.valid || !data?.user) {
          saveSession(null);
          setCurrentUser(null);
          setIsAuthenticated(false);
          clearAllData();
        } else {
          saveSession(data.user);
          setCurrentUser(data.user);
          setIsAuthenticated(true);
          await refreshData(data.user);
        }
      } catch {
        if (!active) return;
        saveSession(null);
        setCurrentUser(null);
        setIsAuthenticated(false);
      } finally {
        if (active) setAuthChecking(false);
      }
    };
    verify();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Subscribe to real-time Supabase changes while authenticated
  useEffect(() => {
    if (!supabase || !isAuthenticated || !currentUser) return undefined;

    const channel = supabase
      .channel('jeevanta-realtime-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'patients' }, () => refreshData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, () => refreshData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'opd_queue' }, () => refreshData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'clinical_records' }, () => refreshData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lab_reports' }, () => refreshData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'prescriptions' }, () => refreshData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'medicines' }, () => refreshData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ward_beds' }, () => refreshData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'vitals_logs' }, () => refreshData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAuthenticated, currentUser, refreshData]);

  // 1. Strict Login via pgcrypto RPC (NO bypasses, NO fallback)
  const login = async (username, password, workspace) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        success: false,
        error: 'Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.',
      };
    }

    const cleanUsername = (username || '').trim();
    if (!cleanUsername || !password || !workspace) {
      return {
        success: false,
        error: 'Please enter your username, password, and select your authorized workspace.',
      };
    }

    try {
      const { data, error } = await supabase.rpc('authenticate_user', {
        p_username: cleanUsername,
        p_password: password,
        p_role: workspace,
      });

      if (error) {
        return {
          success: false,
          error: error.message || 'Authentication service error. Ensure supabase/schema.sql has been executed.',
        };
      }

      if (!data?.success || !data?.user) {
        return {
          success: false,
          error: data?.error || 'Invalid credentials or unauthorized workspace selection.',
        };
      }

      saveSession(data.user);
      setCurrentUser(data.user);
      setIsAuthenticated(true);
      setActiveTab('Dashboard');
      setViewMode('workspace');
      await refreshData(data.user);
      showToast(`Signed into ${data.user.role} Workspace successfully!`, 'success');
      return { success: true, user: data.user };
    } catch (err) {
      return {
        success: false,
        error: err?.message || 'Unable to connect to Supabase authentication service.',
      };
    }
  };

  // 2. Strict Logout (role switching ONLY via logout + fresh login)
  const logout = () => {
    saveSession(null);
    setCurrentUser(null);
    setIsAuthenticated(false);
    setActiveTab('Dashboard');
    setViewMode('workspace');
    setIsSidebarOpen(false);
    clearAllData();
    showToast('Signed out securely. Log in again to switch roles.', 'info');
  };

  // 3. Public Patient Self-Registration (Supabase RPC)
  const registerAndLoginPatient = async ({
    username,
    password,
    name,
    phone,
    age = 28,
    gender = 'Other',
    email = '',
    address = 'City District',
    bloodGroup = 'O+',
  }) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        success: false,
        error: 'Supabase is not configured. Registration is blocked until database credentials are set.',
      };
    }

    try {
      const { data, error } = await supabase.rpc('register_patient_user', {
        p_username: username,
        p_password: password,
        p_full_name: name,
        p_phone: phone,
        p_age: Number(age) || 28,
        p_gender: gender,
        p_email: email || null,
        p_address: address || 'City District',
        p_blood_group: bloodGroup || 'O+',
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (!data?.success || !data?.user) {
        return { success: false, error: data?.error || 'Registration failed.' };
      }

      saveSession(data.user);
      setCurrentUser(data.user);
      setIsAuthenticated(true);
      setActiveTab('Dashboard');
      setViewMode('workspace');
      await refreshData(data.user);
      showToast(`Account created! Patient ID ${data.patientCode} is ready.`, 'success');
      return { success: true, user: data.user, patientCode: data.patientCode };
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to complete patient registration.' };
    }
  };

  // 4. Receptionist Walk-In Patient Registration (with optional Patient Portal username/password)
  const registerPatient = async (patientData) => {
    if (!supabase || !currentUser || currentRole !== 'Receptionist') {
      showToast('Unauthorized: Only Receptionists can register walk-in patients.', 'error');
      return { success: false, error: 'Unauthorized' };
    }

    try {
      const { data, error } = await supabase.rpc('reception_register_patient', {
        p_actor_id: currentUser.id,
        p_full_name: patientData.fullName || patientData.name,
        p_phone: patientData.phone,
        p_age: Number(patientData.age) || 28,
        p_dob: patientData.dob || null,
        p_gender: patientData.gender || 'Other',
        p_department: patientData.department || 'General Medicine',
        p_email: patientData.email || null,
        p_address: patientData.address || 'City District',
        p_blood_group: patientData.bloodGroup || 'O+',
        p_aadhaar: patientData.aadhaar || null,
        p_marital_status: patientData.maritalStatus || 'Single',
        p_emergency_name: patientData.emergencyContactName || null,
        p_emergency_phone: patientData.emergencyContactPhone || null,
        p_portal_username: patientData.portalUsername?.trim() || null,
        p_portal_password: patientData.portalPassword || null,
      });

      if (error || !data?.success) {
        const msg = error?.message || data?.error || 'Failed to register patient.';
        showToast(msg, 'error');
        return { success: false, error: msg };
      }

      await refreshData();
      const loginNote = data.hasPortalAccount
        ? ` & Patient Portal login (${data.portalUsername})`
        : '';
      showToast(`Registered ${data.patientCode} • OPD Token ${data.token}${loginNote}`, 'success');
      return { success: true, ...data };
    } catch (err) {
      showToast(err?.message || 'Failed to register patient.', 'error');
      return { success: false, error: err?.message };
    }
  };

  // 5. Book Appointment (Patient self-booking or Receptionist booking)
  const bookAppointment = async ({
    patientCode,
    patientName,
    department,
    doctorName,
    appointmentDate,
    timeSlot,
    reason,
  }) => {
    if (!supabase || !hasPermission('book_appointment')) {
      showToast('Unauthorized to book appointments.', 'error');
      return { success: false };
    }

    const finalCode = currentRole === 'Patient' ? currentUser.patientCode : patientCode;
    const finalName = currentRole === 'Patient' ? currentUser.name : patientName;

    if (!finalCode || !finalName) {
      showToast('Please select a registered patient before booking.', 'error');
      return { success: false };
    }

    try {
      const { error } = await supabase.from('appointments').insert({
        patient_code: finalCode,
        patient_name: finalName,
        department,
        doctor_name: doctorName,
        appointment_date: appointmentDate,
        time_slot: timeSlot,
        reason,
        status: 'Scheduled',
      });

      if (error) throw error;

      // Also enqueue OPD token if not already waiting today
      const tokenCode = `GM-${Math.floor(100 + Math.random() * 899)}`;
      await supabase.from('opd_queue').insert({
        token: tokenCode,
        patient_code: finalCode,
        patient_name: finalName,
        department,
        time_label: timeSlot,
        status: 'Waiting',
        stage: 'waiting',
      });

      await writeAuditLog('BOOK_APPOINTMENT', `${finalCode} (${finalName}) • ${doctorName} @ ${appointmentDate} ${timeSlot}`);
      await refreshData();
      showToast(`Appointment confirmed & OPD Token ${tokenCode} issued!`, 'success');
      return { success: true, token: tokenCode };
    } catch (err) {
      showToast(err?.message || 'Failed to book appointment.', 'error');
      return { success: false };
    }
  };

  // 6. Advance OPD Queue Stage (Receptionist / Doctor)
  const advanceQueueToken = async (tokenNumber, targetStage) => {
    if (!supabase || (!hasPermission('conduct_consultation') && !hasPermission('checkin_patient'))) {
      showToast('Unauthorized to modify OPD queue.', 'error');
      return;
    }

    const newStatus =
      targetStage === 'in_consultation'
        ? 'In consultation'
        : targetStage === 'completed'
        ? 'Completed'
        : 'Waiting';

    const { error } = await supabase
      .from('opd_queue')
      .update({ stage: targetStage, status: newStatus })
      .eq('token', tokenNumber);

    if (error) {
      showToast(error.message, 'error');
      return;
    }

    await writeAuditLog('QUEUE_STAGE_UPDATE', `Token ${tokenNumber} -> ${newStatus}`);
    await refreshData();
    showToast(`Token ${tokenNumber} moved to ${newStatus}`, 'success');
  };

  // 7. Doctor Clinical Consultation + Lab Orders + Digital Prescription
  const saveConsultation = async ({
    patientCode,
    patientName,
    chiefComplaint,
    diagnosis,
    notes,
    requestedLabTests = [],
    rxItems = [],
    rxInstructions = 'Take medicines after food.',
    queueToken = null,
  }) => {
    if (!supabase || !hasPermission('conduct_consultation')) {
      showToast('Unauthorized: Only Doctors can record clinical consultations.', 'error');
      return { success: false };
    }

    try {
      const recordCode = `CR-${Date.now().toString().slice(-6)}`;
      const { error: recErr } = await supabase.from('clinical_records').insert({
        record_code: recordCode,
        patient_code: patientCode,
        patient_name: patientName,
        doctor_name: currentUser.name,
        record_type: 'Consultation',
        chief_complaint: chiefComplaint,
        diagnosis: diagnosis || 'Clinical Consultation',
        notes: notes || chiefComplaint,
      });
      if (recErr) throw recErr;

      // Create pending Lab Test orders
      if (requestedLabTests.length > 0) {
        const labInserts = requestedLabTests.map((testName, idx) => ({
          report_code: `LAB-${Date.now().toString().slice(-5)}${idx}`,
          patient_code: patientCode,
          patient_name: patientName,
          test_name: testName,
          requested_by: currentUser.name,
          status: 'Pending',
          remarks: 'Awaiting laboratory processing.',
        }));
        const { error: labErr } = await supabase.from('lab_reports').insert(labInserts);
        if (labErr) throw labErr;
      }

      // Create Digital Prescription
      if (rxItems.length > 0) {
        const rxCode = `RX-2026-${Date.now().toString().slice(-5)}`;
        const { error: rxErr } = await supabase.from('prescriptions').insert({
          rx_code: rxCode,
          patient_code: patientCode,
          patient_name: patientName,
          doctor_name: currentUser.name,
          department: currentUser.department || 'General Medicine',
          status: 'Pending',
          instructions: rxInstructions,
          items: rxItems.map((item) => ({
            name: item.name,
            dosage: item.dose || item.dosage || '1 tab',
            frequency: item.freq || item.frequency || 'Twice daily',
            duration: item.days || item.duration || '5 days',
            quantity: Number(item.quantity) || 10,
          })),
        });
        if (rxErr) throw rxErr;
      }

      if (queueToken) {
        await supabase
          .from('opd_queue')
          .update({ stage: 'completed', status: 'Completed' })
          .eq('token', queueToken);
      }

      await writeAuditLog(
        'SAVE_CONSULTATION',
        `${patientCode} (${patientName}) • ${diagnosis} • ${requestedLabTests.length} lab orders • ${rxItems.length} Rx items`
      );
      await refreshData();
      showToast('Consultation saved to EMR, lab orders & e-Prescription dispatched!', 'success');
      return { success: true };
    } catch (err) {
      showToast(err?.message || 'Failed to save consultation.', 'error');
      return { success: false };
    }
  };

  // 8. Lab Technician Upload Report (Real file to Supabase Storage "lab-reports")
  const uploadLabReport = async ({
    reportDbId,
    resultValue,
    referenceRange = 'Normal Reference Range',
    remarks,
    file,
  }) => {
    if (!supabase || !hasPermission('upload_lab_report')) {
      showToast('Unauthorized: Only Laboratory Technicians can upload diagnostic reports.', 'error');
      return { success: false };
    }

    const target = labReports.find((r) => r.dbId === reportDbId || r.id === reportDbId);
    if (!target) {
      showToast('Lab test request not found.', 'error');
      return { success: false };
    }

    try {
      let publicFileUrl = target.fileUrl || null;
      let storedFileName = target.fileName || null;
      let fileMime = target.fileMime || null;

      if (file) {
        if (!ALLOWED_REPORT_TYPES.includes(file.type)) {
          showToast('Unsupported file format. Please upload a PDF, JPG, or PNG file.', 'error');
          return { success: false };
        }
        if (file.size > MAX_REPORT_SIZE_BYTES) {
          showToast('File size exceeds the 10 MB limit.', 'error');
          return { success: false };
        }

        const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storagePath = `${target.patientId}/${target.id}_${Date.now()}_${safeFileName}`;

        const { error: uploadError } = await supabase.storage
          .from('lab-reports')
          .upload(storagePath, file, {
            cacheControl: '3600',
            upsert: true,
            contentType: file.type,
          });

        if (uploadError) {
          throw new Error(
            uploadError.message || 'Storage upload failed. Ensure bucket "lab-reports" exists.'
          );
        }

        const { data: urlData } = supabase.storage
          .from('lab-reports')
          .getPublicUrl(storagePath);

        publicFileUrl = urlData?.publicUrl || null;
        storedFileName = file.name;
        fileMime = file.type;
      }

      const metrics = resultValue
        ? [
            {
              test: target.test,
              result: resultValue,
              reference: referenceRange,
              status: 'Verified',
            },
          ]
        : target.metrics;

      const { error: updateErr } = await supabase
        .from('lab_reports')
        .update({
          status: 'Completed',
          result_value: resultValue || target.resultValue || 'Verified',
          reference_range: referenceRange,
          metrics,
          remarks: remarks || 'Specimen processed and verified.',
          file_name: storedFileName,
          file_url: publicFileUrl,
          file_mime: fileMime,
          completed_at: new Date().toISOString(),
        })
        .eq('id', target.dbId);

      if (updateErr) throw updateErr;

      await writeAuditLog(
        'UPLOAD_LAB_REPORT',
        `${target.id} (${target.test}) for ${target.patientId}${storedFileName ? ` • File: ${storedFileName}` : ''}`
      );
      await refreshData();
      showToast('Lab report saved & uploaded to Supabase Storage!', 'success');
      return { success: true, fileUrl: publicFileUrl };
    } catch (err) {
      showToast(err?.message || 'Failed to upload laboratory report.', 'error');
      return { success: false };
    }
  };

  // 9. Doctor Review & Sign-Off Lab Report
  const approveLabReport = async (reportDbId) => {
    if (!supabase || !hasPermission('review_lab_results')) {
      showToast('Unauthorized: Only Doctors can sign off diagnostic reports.', 'error');
      return;
    }

    const { error } = await supabase
      .from('lab_reports')
      .update({
        reviewed_by: currentUser.name,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', reportDbId);

    if (error) {
      showToast(error.message, 'error');
      return;
    }

    await writeAuditLog('APPROVE_LAB_REPORT', `Signed off report ${reportDbId}`);
    await refreshData();
    showToast('Diagnostic report clinically reviewed and signed off!', 'success');
  };

  // 10. Pharmacist Atomic Dispensation (PostgreSQL RPC)
  const dispensePrescription = async (prescriptionDbId) => {
    if (!supabase || !hasPermission('dispense_prescription')) {
      showToast('Unauthorized: Only Pharmacists can dispense prescriptions.', 'error');
      return;
    }

    const { data, error } = await supabase.rpc('dispense_prescription_atomic', {
      p_prescription_id: prescriptionDbId,
      p_actor_username: currentUser.username,
      p_actor_role: currentUser.role,
    });

    if (error || !data?.success) {
      showToast(error?.message || data?.error || 'Dispensation failed.', 'error');
      return;
    }

    await refreshData();
    showToast(`Prescription ${data.rxCode} dispensed & inventory deducted!`, 'success');
  };

  // 11. Pharmacist Restock & Add New Medicine
  const restockMedicine = async (medicineId, quantityToAdd = 200) => {
    if (!supabase || !hasPermission('restock_medicine')) {
      showToast('Unauthorized to restock medicines.', 'error');
      return;
    }
    const target = inventory.find((m) => m.id === medicineId);
    if (!target) return;

    const newStock = target.stock + Number(quantityToAdd);
    const { error } = await supabase
      .from('medicines')
      .update({
        stock: newStock,
        status: newStock <= target.min ? 'Low Stock' : 'In Stock',
        updated_at: new Date().toISOString(),
      })
      .eq('id', medicineId);

    if (error) {
      showToast(error.message, 'error');
      return;
    }

    await writeAuditLog('RESTOCK_MEDICINE', `${target.name} (+${quantityToAdd} -> ${newStock})`);
    await refreshData();
    showToast(`Restocked ${target.name} (+${quantityToAdd} units)`, 'success');
  };

  const addNewMedicine = async ({ name, category, batch, expiry, stock, min, unit }) => {
    if (!supabase || !hasPermission('restock_medicine')) {
      showToast('Unauthorized to add medicines.', 'error');
      return { success: false };
    }
    const stockNum = Number(stock) || 0;
    const minNum = Number(min) || 100;

    const { error } = await supabase.from('medicines').insert({
      name: name.trim(),
      category: category.trim() || 'General Formulary',
      batch_no: batch.trim(),
      expiry_date: expiry,
      stock: stockNum,
      min_stock: minNum,
      unit: unit || 'Tablets',
      status: stockNum <= minNum ? 'Low Stock' : 'In Stock',
    });

    if (error) {
      showToast(error.message, 'error');
      return { success: false };
    }

    await writeAuditLog('ADD_MEDICINE', `${name.trim()} (${stockNum} ${unit || 'Tablets'})`);
    await refreshData();
    showToast(`Added ${name.trim()} to pharmacy inventory!`, 'success');
    return { success: true };
  };

  // 12. Nurse Ward Admission, Discharge & Vitals
  const admitPatientToBed = async ({ bedCode, patientCode, patientName, diagnosis }) => {
    if (!supabase || !hasPermission('admit_patient')) {
      showToast('Unauthorized: Only Nurses can admit patients to beds.', 'error');
      return { success: false };
    }

    const { error } = await supabase
      .from('ward_beds')
      .update({
        status: 'Occupied',
        patient_code: patientCode,
        patient_name: patientName,
        diagnosis: diagnosis || 'Under Observation',
        admission_date: formatDateShort(new Date()),
        updated_at: new Date().toISOString(),
      })
      .eq('bed_code', bedCode);

    if (error) {
      showToast(error.message, 'error');
      return { success: false };
    }

    await writeAuditLog('ADMIT_PATIENT', `${patientName} (${patientCode}) -> Bed ${bedCode}`);
    await refreshData();
    showToast(`Admitted ${patientName} to bed ${bedCode}`, 'success');
    return { success: true };
  };

  const dischargePatientFromBed = async (bedCode) => {
    if (!supabase || !hasPermission('discharge_patient')) {
      showToast('Unauthorized: Only Nurses can discharge inpatient beds.', 'error');
      return;
    }

    const { error } = await supabase
      .from('ward_beds')
      .update({
        status: 'Free',
        patient_code: null,
        patient_name: null,
        diagnosis: null,
        admission_date: null,
        updated_at: new Date().toISOString(),
      })
      .eq('bed_code', bedCode);

    if (error) {
      showToast(error.message, 'error');
      return;
    }

    await writeAuditLog('DISCHARGE_BED', `Bed ${bedCode} released and marked Free`);
    await refreshData();
    showToast(`Patient discharged. Bed ${bedCode} is now Free.`, 'success');
  };

  const recordVitals = async ({ bedId, patientCode, patientName, temperature, bp, pulse, spo2, notes }) => {
    if (!supabase || !hasPermission('record_vitals')) {
      showToast('Unauthorized: Only Nurses can record clinical vitals.', 'error');
      return { success: false };
    }

    const vitalCode = `VIT-${Date.now().toString().slice(-6)}`;
    const { error } = await supabase.from('vitals_logs').insert({
      vital_code: vitalCode,
      bed_code: bedId,
      patient_code: patientCode || null,
      patient_name: patientName,
      temperature: parseFloat(temperature) || 98.6,
      blood_pressure: bp || '120/80',
      pulse: parseInt(pulse, 10) || 72,
      spo2: parseInt(spo2, 10) || 98,
      notes: notes || 'Stable and comfortable',
      recorded_by: currentUser.name,
    });

    if (error) {
      showToast(error.message, 'error');
      return { success: false };
    }

    await writeAuditLog('RECORD_VITALS', `${bedId} (${patientName}) • Temp ${temperature}°F, BP ${bp}`);
    await refreshData();
    showToast(`Vitals recorded for ${patientName} (${bedId})`, 'success');
    return { success: true };
  };

  // 13. Administrator Staff Provisioning (Explicitly blocks Patient role!)
  const addStaffMember = async ({
    username,
    password,
    name,
    role,
    employeeId,
    dept,
    email,
    phone,
  }) => {
    if (!supabase || currentRole !== 'Administrator') {
      showToast('Unauthorized: Only Administrators can provision staff accounts.', 'error');
      return { success: false, error: 'Unauthorized' };
    }

    if (role === 'Patient' || !STAFF_CREATABLE_ROLES.includes(role)) {
      const msg = 'Policy Violation: Administrators cannot create Patient accounts.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }

    const { data, error } = await supabase.rpc('admin_create_staff_user', {
      p_admin_id: currentUser.id,
      p_username: username,
      p_password: password,
      p_full_name: name,
      p_role: role,
      p_employee_id: employeeId || null,
      p_department: dept || null,
      p_email: email || null,
      p_phone: phone || null,
    });

    if (error || !data?.success) {
      const msg = error?.message || data?.error || 'Failed to create staff account.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }

    await refreshData();
    showToast(`Staff account "${username}" (${role}) created successfully!`, 'success');
    return { success: true, staff: data.staff };
  };

  const toggleStaffStatus = async (staffDbId, currentlyActive) => {
    if (!supabase || currentRole !== 'Administrator') {
      showToast('Unauthorized: Administrator access required.', 'error');
      return;
    }

    const { data, error } = await supabase.rpc('admin_set_user_status', {
      p_admin_id: currentUser.id,
      p_target_user_id: staffDbId,
      p_is_active: !currentlyActive,
    });

    if (error || !data?.success) {
      showToast(error?.message || data?.error || 'Failed to update account status.', 'error');
      return;
    }

    await refreshData();
    showToast(`Staff account ${!currentlyActive ? 'activated' : 'deactivated'} successfully.`, 'success');
  };

  // 14. Hospital Settings Update (Admin only)
  const saveHospitalSettings = async (nextSettings) => {
    if (!supabase || !hasPermission('manage_settings')) {
      showToast('Unauthorized: Only Administrators can modify hospital settings.', 'error');
      return;
    }

    const { error } = await supabase
      .from('hospital_settings')
      .update({
        name: nextSettings.name,
        address: nextSettings.address,
        email: nextSettings.email,
        phone: nextSettings.phone,
        helpline: nextSettings.helpline,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1);

    if (error) {
      showToast(error.message, 'error');
      return;
    }

    await writeAuditLog('UPDATE_HOSPITAL_SETTINGS', nextSettings.name);
    await refreshData();
    showToast('Hospital configuration saved to Supabase!', 'success');
  };

  return (
    <HospitalContext.Provider
      value={{
        isSupabaseConfigured,
        authChecking,
        isLoadingData,
        isAuthenticated,
        login,
        logout,
        registerAndLoginPatient,
        refreshData,
        currentRole,
        currentUser,
        activeTab,
        setActiveTab,
        viewMode,
        setViewMode,
        hasPermission,
        isAuthorizedTab,
        authorizedTabs,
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
        hospitalSettings,
        toastMessage,
        showToast,
        showWorkflowModal,
        setShowWorkflowModal,
        isSidebarOpen,
        setIsSidebarOpen,
        registerPatient,
        bookAppointment,
        advanceQueueToken,
        saveConsultation,
        uploadLabReport,
        approveLabReport,
        dispensePrescription,
        restockMedicine,
        addNewMedicine,
        admitPatientToBed,
        dischargePatientFromBed,
        recordVitals,
        addStaffMember,
        toggleStaffStatus,
        saveHospitalSettings,
      }}
    >
      {children}
    </HospitalContext.Provider>
  );
};

export const useHospital = () => {
  const context = useContext(HospitalContext);
  if (!context) throw new Error('useHospital must be used within HospitalProvider');
  return context;
};
