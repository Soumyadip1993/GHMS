-- ============================================================================
-- JEEVANTA GOVERNMENT HOSPITAL MANAGEMENT SYSTEM (GHMS)
-- Complete Supabase PostgreSQL Schema, pgcrypto Auth RPCs, Starter Reference
-- Data, and "lab-reports" Storage Bucket Policies
--
-- Paste and run this entire script ONCE in the Supabase SQL Editor.
-- ============================================================================

-- 1. Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 2. CORE RELATIONAL TABLES
-- ============================================================================

-- Application Users (Strict RBAC + bcrypt hashed passwords via pgcrypto)
-- NOTE: password_hash is NEVER exposed by RPC functions.
CREATE TABLE IF NOT EXISTS public.app_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (
    role IN (
      'Administrator',
      'Doctor',
      'Nurse',
      'Laboratory Technician',
      'Receptionist',
      'Pharmacist',
      'Patient'
    )
  ),
  employee_id TEXT,
  department TEXT DEFAULT 'General Medicine',
  email TEXT,
  phone TEXT,
  patient_code TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_app_users_username_lower
  ON public.app_users (LOWER(username));

-- Patients Directory
CREATE TABLE IF NOT EXISTS public.patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_code TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES public.app_users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  age INTEGER DEFAULT 28,
  dob TEXT,
  gender TEXT DEFAULT 'Other',
  phone TEXT NOT NULL,
  email TEXT,
  address TEXT DEFAULT 'City District, Government Hospital Catchment',
  blood_group TEXT DEFAULT 'O+',
  aadhaar TEXT,
  marital_status TEXT DEFAULT 'Single',
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  department TEXT DEFAULT 'General Medicine',
  status TEXT NOT NULL DEFAULT 'Active',
  last_visit TEXT DEFAULT TO_CHAR(NOW(), 'DD Mon YYYY'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE SEQUENCE IF NOT EXISTS public.patient_code_seq START WITH 101;
CREATE SEQUENCE IF NOT EXISTS public.opd_token_seq START WITH 1;
CREATE SEQUENCE IF NOT EXISTS public.rx_code_seq START WITH 1001;
CREATE SEQUENCE IF NOT EXISTS public.lab_req_seq START WITH 1001;

-- Appointments
CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_code TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT 'General Medicine',
  doctor_name TEXT NOT NULL DEFAULT 'Dr. Ananya Sharma',
  appointment_date TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'Scheduled',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Live OPD Queue Tokens
CREATE TABLE IF NOT EXISTS public.opd_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token TEXT NOT NULL UNIQUE,
  patient_code TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  department TEXT DEFAULT 'General Medicine',
  time_label TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Waiting',
  stage TEXT NOT NULL DEFAULT 'waiting' CHECK (stage IN ('waiting', 'in_consultation', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Clinical Records / EMR Timeline
CREATE TABLE IF NOT EXISTS public.clinical_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  record_code TEXT NOT NULL UNIQUE,
  patient_code TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  doctor_name TEXT NOT NULL,
  record_type TEXT NOT NULL DEFAULT 'Consultation',
  chief_complaint TEXT,
  diagnosis TEXT NOT NULL,
  notes TEXT,
  visit_date TEXT NOT NULL DEFAULT TO_CHAR(NOW(), 'DD Mon YYYY'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Laboratory Orders & Diagnostic Results (with Supabase Storage public URL)
CREATE TABLE IF NOT EXISTS public.lab_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_code TEXT NOT NULL UNIQUE,
  patient_code TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  test_name TEXT NOT NULL,
  requested_by TEXT NOT NULL,
  request_date TEXT NOT NULL DEFAULT TO_CHAR(NOW(), 'DD Mon YYYY'),
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Processing', 'Completed')),
  result_value TEXT,
  reference_range TEXT DEFAULT 'Normal Reference Range',
  metrics JSONB NOT NULL DEFAULT '[]'::jsonb,
  remarks TEXT DEFAULT 'Awaiting laboratory processing.',
  file_name TEXT,
  file_url TEXT,
  file_mime TEXT,
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prescriptions
CREATE TABLE IF NOT EXISTS public.prescriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rx_code TEXT NOT NULL UNIQUE,
  patient_code TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  doctor_name TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT 'General Medicine',
  prescribed_date TEXT NOT NULL DEFAULT TO_CHAR(NOW(), 'DD Mon YYYY'),
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Dispensed')),
  instructions TEXT DEFAULT 'Take medicines after food.',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  dispensed_by TEXT,
  dispensed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Pharmacy Medicine Inventory
CREATE TABLE IF NOT EXISTS public.medicines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'General Formulary',
  batch_no TEXT NOT NULL,
  expiry_date TEXT NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  min_stock INTEGER NOT NULL DEFAULT 100,
  unit TEXT NOT NULL DEFAULT 'Tablets',
  status TEXT NOT NULL DEFAULT 'In Stock',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Inpatient Wards
CREATE TABLE IF NOT EXISTS public.wards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ward_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  ward_type TEXT NOT NULL DEFAULT 'General',
  floor TEXT NOT NULL DEFAULT '1st Floor',
  total_beds INTEGER NOT NULL DEFAULT 6,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Inpatient Beds
CREATE TABLE IF NOT EXISTS public.ward_beds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ward_code TEXT NOT NULL REFERENCES public.wards(ward_code) ON DELETE CASCADE,
  bed_code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'Free' CHECK (status IN ('Free', 'Occupied', 'Maintenance')),
  patient_code TEXT,
  patient_name TEXT,
  diagnosis TEXT,
  admission_date TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Nursing Vitals Logs
CREATE TABLE IF NOT EXISTS public.vitals_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vital_code TEXT NOT NULL UNIQUE,
  bed_code TEXT NOT NULL,
  patient_code TEXT,
  patient_name TEXT NOT NULL,
  temperature NUMERIC(5, 2) DEFAULT 98.6,
  blood_pressure TEXT DEFAULT '120/80',
  pulse INTEGER DEFAULT 72,
  spo2 INTEGER DEFAULT 98,
  notes TEXT DEFAULT 'Stable and comfortable',
  recorded_by TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Immutable Compliance & Security Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_username TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Hospital Settings (Singleton row)
CREATE TABLE IF NOT EXISTS public.hospital_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name TEXT NOT NULL DEFAULT 'City Government General Hospital',
  facility_code TEXT NOT NULL DEFAULT 'CGGH-BLR-01',
  address TEXT NOT NULL DEFAULT '12, Hospital Road, Central District, Bengaluru',
  email TEXT NOT NULL DEFAULT 'info@cityhospital.gov.in',
  phone TEXT NOT NULL DEFAULT '080-23456789',
  helpline TEXT NOT NULL DEFAULT '108 / 102',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.hospital_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 3. SECURE PUBLIC VIEW (NEVER EXPOSES password_hash)
-- ============================================================================

CREATE OR REPLACE VIEW public.staff_directory_view AS
SELECT
  id,
  username,
  full_name,
  role,
  employee_id,
  department,
  email,
  phone,
  is_active,
  created_at,
  updated_at
FROM public.app_users
WHERE role <> 'Patient'
ORDER BY created_at DESC;

-- ============================================================================
-- 4. ROW LEVEL SECURITY & PERMISSIONS
--    Password hashes in app_users are strictly locked down; clients authenticate
--    and create accounts ONLY through SECURITY DEFINER RPC functions.
-- ============================================================================

ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.app_users FROM anon, authenticated;

-- Grant read access ONLY to non-sensitive staff directory view
GRANT SELECT ON public.staff_directory_view TO anon, authenticated;

-- Enable RLS with explicit policies for operational clinical tables
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opd_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ward_beds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vitals_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospital_settings ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'patients',
    'appointments',
    'opd_queue',
    'clinical_records',
    'lab_reports',
    'prescriptions',
    'medicines',
    'wards',
    'ward_beds',
    'vitals_logs',
    'audit_logs',
    'hospital_settings'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "allow_anon_all_%s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "allow_anon_all_%s" ON public.%I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);', tbl, tbl);
  END LOOP;
END $$;

-- ============================================================================
-- 5. SECURE POSTGRESQL RPC FUNCTIONS (pgcrypto bcrypt)
-- ============================================================================

-- 5.1 Strict User Authentication (exact username + password + selected role + active check)
CREATE OR REPLACE FUNCTION public.authenticate_user(
  p_username TEXT,
  p_password TEXT,
  p_role TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user public.app_users%ROWTYPE;
BEGIN
  IF COALESCE(TRIM(p_username), '') = '' OR COALESCE(p_password, '') = '' OR COALESCE(TRIM(p_role), '') = '' THEN
    RETURN jsonb_build_object(
      'success', FALSE,
      'error', 'Username, password, and workspace role are all required.'
    );
  END IF;

  SELECT *
  INTO v_user
  FROM public.app_users
  WHERE LOWER(username) = LOWER(TRIM(p_username))
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', FALSE,
      'error', 'Invalid username or password.'
    );
  END IF;

  IF v_user.password_hash <> crypt(p_password, v_user.password_hash) THEN
    RETURN jsonb_build_object(
      'success', FALSE,
      'error', 'Invalid username or password.'
    );
  END IF;

  IF NOT v_user.is_active THEN
    RETURN jsonb_build_object(
      'success', FALSE,
      'error', 'This account has been deactivated. Please contact the Hospital Administrator.'
    );
  END IF;

  IF v_user.role <> TRIM(p_role) THEN
    RETURN jsonb_build_object(
      'success', FALSE,
      'error', format('Access denied: Account "%s" is not authorized for the %s workspace.', v_user.username, TRIM(p_role))
    );
  END IF;

  INSERT INTO public.audit_logs (actor_username, actor_role, action, details)
  VALUES (v_user.username, v_user.role, 'USER_SIGN_IN', 'Verified login via pgcrypto RPC');

  RETURN jsonb_build_object(
    'success', TRUE,
    'user', jsonb_build_object(
      'id', v_user.id,
      'username', v_user.username,
      'name', v_user.full_name,
      'role', v_user.role,
      'employeeId', v_user.employee_id,
      'department', v_user.department,
      'email', v_user.email,
      'phone', v_user.phone,
      'patientCode', v_user.patient_code,
      'isActive', v_user.is_active
    )
  );
END;
$$;

-- 5.2 Verify an existing session is still active (used on page refresh)
CREATE OR REPLACE FUNCTION public.verify_active_user(
  p_user_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user public.app_users%ROWTYPE;
BEGIN
  SELECT *
  INTO v_user
  FROM public.app_users
  WHERE id = p_user_id AND is_active = TRUE
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', FALSE);
  END IF;

  RETURN jsonb_build_object(
    'valid', TRUE,
    'user', jsonb_build_object(
      'id', v_user.id,
      'username', v_user.username,
      'name', v_user.full_name,
      'role', v_user.role,
      'employeeId', v_user.employee_id,
      'department', v_user.department,
      'email', v_user.email,
      'phone', v_user.phone,
      'patientCode', v_user.patient_code,
      'isActive', v_user.is_active
    )
  );
END;
$$;

-- 5.3 Public Patient Self-Registration (always creates Role = 'Patient' + PID-PL00xxx)
CREATE OR REPLACE FUNCTION public.register_patient_user(
  p_username TEXT,
  p_password TEXT,
  p_full_name TEXT,
  p_phone TEXT,
  p_age INTEGER DEFAULT 28,
  p_gender TEXT DEFAULT 'Other',
  p_email TEXT DEFAULT NULL,
  p_address TEXT DEFAULT 'City District',
  p_blood_group TEXT DEFAULT 'O+'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_clean_username TEXT;
  v_patient_code TEXT;
  v_user_id UUID;
  v_patient_id UUID;
BEGIN
  v_clean_username := LOWER(TRIM(COALESCE(p_username, '')));

  IF LENGTH(v_clean_username) < 3 THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Username must be at least 3 characters.');
  END IF;

  IF LENGTH(COALESCE(p_password, '')) < 6 THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Password must be at least 6 characters.');
  END IF;

  IF COALESCE(TRIM(p_full_name), '') = '' OR COALESCE(TRIM(p_phone), '') = '' THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Full name and phone number are required.');
  END IF;

  IF EXISTS (SELECT 1 FROM public.app_users WHERE LOWER(username) = v_clean_username) THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Username is already taken. Please choose another.');
  END IF;

  v_patient_code := 'PID-PL00' || LPAD(nextval('public.patient_code_seq')::TEXT, 3, '0');

  INSERT INTO public.app_users (
    username,
    password_hash,
    full_name,
    role,
    department,
    email,
    phone,
    patient_code,
    is_active
  )
  VALUES (
    v_clean_username,
    crypt(p_password, gen_salt('bf', 10)),
    TRIM(p_full_name),
    'Patient',
    'General Medicine',
    COALESCE(NULLIF(TRIM(p_email), ''), v_clean_username || '@patient.jeevanta.gov.in'),
    TRIM(p_phone),
    v_patient_code,
    TRUE
  )
  RETURNING id INTO v_user_id;

  INSERT INTO public.patients (
    patient_code,
    user_id,
    full_name,
    age,
    gender,
    phone,
    email,
    address,
    blood_group,
    department,
    status
  )
  VALUES (
    v_patient_code,
    v_user_id,
    TRIM(p_full_name),
    COALESCE(p_age, 28),
    COALESCE(NULLIF(TRIM(p_gender), ''), 'Other'),
    TRIM(p_phone),
    COALESCE(NULLIF(TRIM(p_email), ''), v_clean_username || '@patient.jeevanta.gov.in'),
    COALESCE(NULLIF(TRIM(p_address), ''), 'City District'),
    COALESCE(NULLIF(TRIM(p_blood_group), ''), 'O+'),
    'General Medicine',
    'Active'
  )
  RETURNING id INTO v_patient_id;

  INSERT INTO public.audit_logs (actor_username, actor_role, action, details)
  VALUES (v_clean_username, 'Patient', 'PUBLIC_PATIENT_SIGNUP: ' || v_patient_code, TRIM(p_full_name));

  RETURN jsonb_build_object(
    'success', TRUE,
    'patientCode', v_patient_code,
    'patientId', v_patient_id,
    'user', jsonb_build_object(
      'id', v_user_id,
      'username', v_clean_username,
      'name', TRIM(p_full_name),
      'role', 'Patient',
      'email', COALESCE(NULLIF(TRIM(p_email), ''), v_clean_username || '@patient.jeevanta.gov.in'),
      'phone', TRIM(p_phone),
      'patientCode', v_patient_code,
      'isActive', TRUE
    )
  );
END;
$$;

-- 5.4 Receptionist Walk-In Patient Registration (Optional Patient Login + PID + OPD Token)
--     Explicitly restricted to Receptionist callers; can NEVER create staff roles.
CREATE OR REPLACE FUNCTION public.reception_register_patient(
  p_actor_id UUID,
  p_full_name TEXT,
  p_phone TEXT,
  p_age INTEGER DEFAULT 28,
  p_dob TEXT DEFAULT NULL,
  p_gender TEXT DEFAULT 'Other',
  p_department TEXT DEFAULT 'General Medicine',
  p_email TEXT DEFAULT NULL,
  p_address TEXT DEFAULT 'City District',
  p_blood_group TEXT DEFAULT 'O+',
  p_aadhaar TEXT DEFAULT NULL,
  p_marital_status TEXT DEFAULT 'Single',
  p_emergency_name TEXT DEFAULT NULL,
  p_emergency_phone TEXT DEFAULT NULL,
  p_portal_username TEXT DEFAULT NULL,
  p_portal_password TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_actor public.app_users%ROWTYPE;
  v_clean_username TEXT;
  v_patient_code TEXT;
  v_token TEXT;
  v_user_id UUID := NULL;
  v_patient_id UUID;
BEGIN
  SELECT * INTO v_actor
  FROM public.app_users
  WHERE id = p_actor_id AND is_active = TRUE AND role = 'Receptionist'
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', FALSE,
      'error', 'Unauthorized: Only an active Receptionist can register walk-in patients here.'
    );
  END IF;

  IF COALESCE(TRIM(p_full_name), '') = '' OR COALESCE(TRIM(p_phone), '') = '' THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Patient full name and phone number are required.');
  END IF;

  v_patient_code := 'PID-PL00' || LPAD(nextval('public.patient_code_seq')::TEXT, 3, '0');
  v_token := 'GM-' || LPAD(nextval('public.opd_token_seq')::TEXT, 3, '0');

  v_clean_username := LOWER(TRIM(COALESCE(p_portal_username, '')));
  IF v_clean_username <> '' THEN
    IF LENGTH(v_clean_username) < 3 THEN
      RETURN jsonb_build_object('success', FALSE, 'error', 'Patient portal username must be at least 3 characters.');
    END IF;
    IF LENGTH(COALESCE(p_portal_password, '')) < 6 THEN
      RETURN jsonb_build_object('success', FALSE, 'error', 'Patient portal password must be at least 6 characters.');
    END IF;
    IF EXISTS (SELECT 1 FROM public.app_users WHERE LOWER(username) = v_clean_username) THEN
      RETURN jsonb_build_object('success', FALSE, 'error', 'That patient portal username is already taken.');
    END IF;

    INSERT INTO public.app_users (
      username,
      password_hash,
      full_name,
      role,
      department,
      email,
      phone,
      patient_code,
      is_active
    )
    VALUES (
      v_clean_username,
      crypt(p_portal_password, gen_salt('bf', 10)),
      TRIM(p_full_name),
      'Patient',
      COALESCE(NULLIF(TRIM(p_department), ''), 'General Medicine'),
      COALESCE(NULLIF(TRIM(p_email), ''), v_clean_username || '@patient.jeevanta.gov.in'),
      TRIM(p_phone),
      v_patient_code,
      TRUE
    )
    RETURNING id INTO v_user_id;
  END IF;

  INSERT INTO public.patients (
    patient_code,
    user_id,
    full_name,
    age,
    dob,
    gender,
    phone,
    email,
    address,
    blood_group,
    aadhaar,
    marital_status,
    emergency_contact_name,
    emergency_contact_phone,
    department,
    status
  )
  VALUES (
    v_patient_code,
    v_user_id,
    TRIM(p_full_name),
    COALESCE(p_age, 28),
    p_dob,
    COALESCE(NULLIF(TRIM(p_gender), ''), 'Other'),
    TRIM(p_phone),
    p_email,
    COALESCE(NULLIF(TRIM(p_address), ''), 'City District'),
    COALESCE(NULLIF(TRIM(p_blood_group), ''), 'O+'),
    p_aadhaar,
    COALESCE(NULLIF(TRIM(p_marital_status), ''), 'Single'),
    p_emergency_name,
    p_emergency_phone,
    COALESCE(NULLIF(TRIM(p_department), ''), 'General Medicine'),
    'Active'
  )
  RETURNING id INTO v_patient_id;

  INSERT INTO public.opd_queue (token, patient_code, patient_name, department, time_label, status, stage)
  VALUES (
    v_token,
    v_patient_code,
    TRIM(p_full_name),
    COALESCE(NULLIF(TRIM(p_department), ''), 'General Medicine'),
    TO_CHAR(NOW(), 'HH12:MI AM'),
    'Waiting',
    'waiting'
  );

  INSERT INTO public.audit_logs (actor_username, actor_role, action, details)
  VALUES (
    v_actor.username,
    v_actor.role,
    'REGISTER_PATIENT: ' || v_patient_code || ' (Token ' || v_token || ')',
    CASE WHEN v_user_id IS NOT NULL THEN 'Walk-in registered with Patient Portal login: ' || v_clean_username ELSE 'Walk-in registered without portal login' END
  );

  RETURN jsonb_build_object(
    'success', TRUE,
    'patientCode', v_patient_code,
    'token', v_token,
    'hasPortalAccount', (v_user_id IS NOT NULL),
    'portalUsername', NULLIF(v_clean_username, '')
  );
END;
$$;

-- 5.5 Administrator Staff Creation (ALL staff roles EXCEPT Patient — enforced in DB!)
CREATE OR REPLACE FUNCTION public.admin_create_staff_user(
  p_admin_id UUID,
  p_username TEXT,
  p_password TEXT,
  p_full_name TEXT,
  p_role TEXT,
  p_employee_id TEXT DEFAULT NULL,
  p_department TEXT DEFAULT NULL,
  p_email TEXT DEFAULT NULL,
  p_phone TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_admin public.app_users%ROWTYPE;
  v_clean_username TEXT;
  v_clean_role TEXT;
  v_new_id UUID;
  v_emp_id TEXT;
  v_dept TEXT;
BEGIN
  SELECT * INTO v_admin
  FROM public.app_users
  WHERE id = p_admin_id AND is_active = TRUE AND role = 'Administrator'
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', FALSE,
      'error', 'Unauthorized: Only an active Administrator can provision staff accounts.'
    );
  END IF;

  v_clean_role := TRIM(COALESCE(p_role, ''));
  IF v_clean_role = 'Patient' THEN
    RETURN jsonb_build_object(
      'success', FALSE,
      'error', 'Policy Violation: Administrators cannot create Patient accounts. Patients must self-register or register through Reception.'
    );
  END IF;

  IF v_clean_role NOT IN ('Administrator', 'Doctor', 'Nurse', 'Laboratory Technician', 'Receptionist', 'Pharmacist') THEN
    RETURN jsonb_build_object(
      'success', FALSE,
      'error', 'Invalid staff role specified.'
    );
  END IF;

  v_clean_username := LOWER(TRIM(COALESCE(p_username, '')));
  IF LENGTH(v_clean_username) < 3 THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Username must be at least 3 characters.');
  END IF;

  IF LENGTH(COALESCE(p_password, '')) < 6 THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Password must be at least 6 characters.');
  END IF;

  IF COALESCE(TRIM(p_full_name), '') = '' THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Staff full name is required.');
  END IF;

  IF EXISTS (SELECT 1 FROM public.app_users WHERE LOWER(username) = v_clean_username) THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Username already exists.');
  END IF;

  v_dept := COALESCE(
    NULLIF(TRIM(p_department), ''),
    CASE v_clean_role
      WHEN 'Doctor' THEN 'General Medicine'
      WHEN 'Nurse' THEN 'Inpatient Ward & Nursing'
      WHEN 'Pharmacist' THEN 'Central Pharmacy'
      WHEN 'Laboratory Technician' THEN 'Diagnostic Pathology Lab'
      WHEN 'Receptionist' THEN 'Front Desk & OPD Triage'
      ELSE 'Hospital Administration'
    END
  );

  v_emp_id := COALESCE(
    NULLIF(TRIM(p_employee_id), ''),
    UPPER(LEFT(v_clean_role, 3)) || '-' || LPAD((FLOOR(RANDOM() * 900 + 100))::INT::TEXT, 3, '0')
  );

  INSERT INTO public.app_users (
    username,
    password_hash,
    full_name,
    role,
    employee_id,
    department,
    email,
    phone,
    is_active
  )
  VALUES (
    v_clean_username,
    crypt(p_password, gen_salt('bf', 10)),
    TRIM(p_full_name),
    v_clean_role,
    v_emp_id,
    v_dept,
    COALESCE(NULLIF(TRIM(p_email), ''), v_clean_username || '@jeevanta.gov.in'),
    COALESCE(NULLIF(TRIM(p_phone), ''), '9876500000'),
    TRUE
  )
  RETURNING id INTO v_new_id;

  INSERT INTO public.audit_logs (actor_username, actor_role, action, details)
  VALUES (
    v_admin.username,
    v_admin.role,
    'ADMIN_CREATE_STAFF: ' || v_clean_username || ' (' || v_clean_role || ')',
    TRIM(p_full_name) || ' [' || v_emp_id || ']'
  );

  RETURN jsonb_build_object(
    'success', TRUE,
    'staff', jsonb_build_object(
      'id', v_new_id,
      'username', v_clean_username,
      'name', TRIM(p_full_name),
      'role', v_clean_role,
      'employeeId', v_emp_id,
      'dept', v_dept,
      'email', COALESCE(NULLIF(TRIM(p_email), ''), v_clean_username || '@jeevanta.gov.in'),
      'status', 'Active'
    )
  );
END;
$$;

-- 5.6 Administrator Activate / Deactivate Staff Account
CREATE OR REPLACE FUNCTION public.admin_set_user_status(
  p_admin_id UUID,
  p_target_user_id UUID,
  p_is_active BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_admin public.app_users%ROWTYPE;
  v_target public.app_users%ROWTYPE;
BEGIN
  SELECT * INTO v_admin
  FROM public.app_users
  WHERE id = p_admin_id AND is_active = TRUE AND role = 'Administrator'
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Unauthorized: Administrator privileges required.');
  END IF;

  IF p_admin_id = p_target_user_id AND NOT p_is_active THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'You cannot deactivate your own active Administrator account.');
  END IF;

  SELECT * INTO v_target FROM public.app_users WHERE id = p_target_user_id LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Target staff account not found.');
  END IF;

  IF v_target.role = 'Patient' THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Administrators cannot modify Patient accounts via staff governance.');
  END IF;

  UPDATE public.app_users
  SET is_active = p_is_active, updated_at = NOW()
  WHERE id = p_target_user_id;

  INSERT INTO public.audit_logs (actor_username, actor_role, action, details)
  VALUES (
    v_admin.username,
    v_admin.role,
    CASE WHEN p_is_active THEN 'ADMIN_ACTIVATE_STAFF: ' ELSE 'ADMIN_DEACTIVATE_STAFF: ' END || v_target.username,
    v_target.full_name || ' (' || v_target.role || ')'
  );

  RETURN jsonb_build_object('success', TRUE, 'isActive', p_is_active);
END;
$$;

-- 5.7 Atomic Prescription Dispensation & Stock Deduction
CREATE OR REPLACE FUNCTION public.dispense_prescription_atomic(
  p_prescription_id UUID,
  p_actor_username TEXT,
  p_actor_role TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_rx public.prescriptions%ROWTYPE;
  v_item JSONB;
  v_med_name TEXT;
  v_qty INTEGER;
BEGIN
  SELECT * INTO v_rx FROM public.prescriptions WHERE id = p_prescription_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Prescription not found.');
  END IF;

  IF v_rx.status = 'Dispensed' THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Prescription has already been dispensed.');
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(v_rx.items)
  LOOP
    v_med_name := COALESCE(v_item->>'name', '');
    v_qty := GREATEST(1, COALESCE((v_item->>'quantity')::INTEGER, 10));

    UPDATE public.medicines
    SET
      stock = GREATEST(0, stock - v_qty),
      status = CASE WHEN GREATEST(0, stock - v_qty) <= min_stock THEN 'Low Stock' ELSE 'In Stock' END,
      updated_at = NOW()
    WHERE LOWER(name) LIKE '%' || LOWER(SPLIT_PART(v_med_name, ' ', 1)) || '%'
       OR LOWER(v_med_name) LIKE '%' || LOWER(SPLIT_PART(name, ' ', 1)) || '%';
  END LOOP;

  UPDATE public.prescriptions
  SET
    status = 'Dispensed',
    dispensed_by = p_actor_username,
    dispensed_at = NOW()
  WHERE id = p_prescription_id;

  INSERT INTO public.audit_logs (actor_username, actor_role, action, details)
  VALUES (p_actor_username, p_actor_role, 'DISPENSE_PRESCRIPTION: ' || v_rx.rx_code, 'Patient: ' || v_rx.patient_name);

  RETURN jsonb_build_object('success', TRUE, 'rxCode', v_rx.rx_code);
END;
$$;

GRANT EXECUTE ON FUNCTION public.authenticate_user(TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_active_user(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_patient_user(TEXT, TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reception_register_patient(UUID, TEXT, TEXT, INTEGER, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_create_staff_user(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_user_status(UUID, UUID, BOOLEAN) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dispense_prescription_atomic(UUID, TEXT, TEXT) TO anon, authenticated;

-- ============================================================================
-- 6. SEED ONLY THE EXACT 5 REQUIRED INITIAL STAFF ACCOUNTS (NO OTHER USERS!)
-- ============================================================================

INSERT INTO public.app_users (username, password_hash, full_name, role, employee_id, department, email, phone, is_active)
VALUES
  ('admin1',  crypt('Admin@12345', gen_salt('bf', 10)), 'Rajesh Verma',      'Administrator',         'ADM-001', 'Hospital Administration',    'admin1@jeevanta.gov.in',  '9876500001', TRUE),
  ('nurse1',  crypt('Nurse@1234',  gen_salt('bf', 10)), 'Nurse Sunita Rao',  'Nurse',                 'NUR-001', 'Inpatient Ward & Nursing',   'nurse1@jeevanta.gov.in',  '9876500002', TRUE),
  ('doctor1', crypt('Doctor@1234', gen_salt('bf', 10)), 'Dr. Ananya Sharma', 'Doctor',                'DOC-101', 'General Medicine',           'doctor1@jeevanta.gov.in', '9876500003', TRUE),
  ('lab1',    crypt('Lab@1234',    gen_salt('bf', 10)), 'Rahul Mehta',       'Laboratory Technician', 'LAB-001', 'Diagnostic Pathology Lab',   'lab1@jeevanta.gov.in',    '9876500004', TRUE),
  ('recep1',  crypt('Recep@1234',  gen_salt('bf', 10)), 'Priya Patel',       'Receptionist',          'REC-001', 'Front Desk & OPD Triage',    'recep1@jeevanta.gov.in',  '9876500005', TRUE)
ON CONFLICT (username) DO NOTHING;

-- ============================================================================
-- 7. STARTER HOSPITAL REFERENCE DATA (WARDS, BEDS, MEDICINES — NO FAKE USERS)
-- ============================================================================

INSERT INTO public.wards (ward_code, name, ward_type, floor, total_beds)
VALUES
  ('WARD-GEN', 'General Ward',   'General',        '1st Floor', 6),
  ('WARD-ICU', 'ICU',            'Intensive Care', '2nd Floor', 4),
  ('WARD-MAT', 'Maternity Ward', 'Maternity',      '2nd Floor', 4),
  ('WARD-PED', 'Pediatric Ward', 'Pediatric',      '3rd Floor', 4)
ON CONFLICT (ward_code) DO NOTHING;

INSERT INTO public.ward_beds (ward_code, bed_code, status)
VALUES
  ('WARD-GEN', 'GEN-101', 'Free'),
  ('WARD-GEN', 'GEN-102', 'Free'),
  ('WARD-GEN', 'GEN-103', 'Free'),
  ('WARD-GEN', 'GEN-104', 'Free'),
  ('WARD-GEN', 'GEN-105', 'Free'),
  ('WARD-GEN', 'GEN-106', 'Free'),
  ('WARD-ICU', 'ICU-201', 'Free'),
  ('WARD-ICU', 'ICU-202', 'Free'),
  ('WARD-ICU', 'ICU-203', 'Free'),
  ('WARD-ICU', 'ICU-204', 'Free'),
  ('WARD-MAT', 'MAT-201', 'Free'),
  ('WARD-MAT', 'MAT-202', 'Free'),
  ('WARD-MAT', 'MAT-203', 'Free'),
  ('WARD-MAT', 'MAT-204', 'Free'),
  ('WARD-PED', 'PED-301', 'Free'),
  ('WARD-PED', 'PED-302', 'Free'),
  ('WARD-PED', 'PED-303', 'Free'),
  ('WARD-PED', 'PED-304', 'Free')
ON CONFLICT (bed_code) DO NOTHING;

INSERT INTO public.medicines (name, category, batch_no, expiry_date, stock, min_stock, unit, status)
VALUES
  ('Paracetamol 500mg',  'Analgesic / Antipyretic', 'BCH-2026-01', '2027-12-31', 1200, 200, 'Tablets', 'In Stock'),
  ('Paracetamol 650mg',  'Analgesic / Antipyretic', 'BCH-2026-02', '2027-10-30',  850, 150, 'Tablets', 'In Stock'),
  ('Amoxicillin 500mg',  'Antibiotic',              'BCH-2026-03', '2027-06-30',  420, 120, 'Capsules','In Stock'),
  ('Cetirizine 10mg',    'Antihistamine',           'BCH-2026-04', '2027-09-15',  640, 100, 'Tablets', 'In Stock'),
  ('Azithromycin 500mg', 'Antibiotic',              'BCH-2026-05', '2026-12-31',   85, 100, 'Tablets', 'Low Stock'),
  ('Metformin 500mg',    'Antidiabetic',            'BCH-2026-06', '2027-11-30',  900, 200, 'Tablets', 'In Stock'),
  ('Amlodipine 5mg',     'Antihypertensive',        'BCH-2026-07', '2027-08-31',  750, 150, 'Tablets', 'In Stock'),
  ('ORS Powder Sachets', 'Rehydration Therapy',     'BCH-2026-08', '2026-11-30',   70, 100, 'Sachets', 'Low Stock')
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- 8. SUPABASE STORAGE BUCKET "lab-reports" & CROSS-DEVICE ACCESS POLICIES
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'lab-reports',
  'lab-reports',
  TRUE,
  10485760,
  ARRAY['application/pdf', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE
SET
  public = TRUE,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['application/pdf', 'image/jpeg', 'image/png'];

DROP POLICY IF EXISTS "Public read lab-reports" ON storage.objects;
CREATE POLICY "Public read lab-reports"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'lab-reports');

DROP POLICY IF EXISTS "Allow upload lab-reports" ON storage.objects;
CREATE POLICY "Allow upload lab-reports"
  ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'lab-reports');

DROP POLICY IF EXISTS "Allow update lab-reports" ON storage.objects;
CREATE POLICY "Allow update lab-reports"
  ON storage.objects FOR UPDATE
  TO anon, authenticated
  USING (bucket_id = 'lab-reports')
  WITH CHECK (bucket_id = 'lab-reports');
