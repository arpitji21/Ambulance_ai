export type Role = 'ems_command' | 'ambulance_staff' | 'doctor' | 'family';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  hospital?: string | null;
  specialty?: string | null;
}

export interface PatientRegistration {
  ambulance_id: string;
  name: string;
  age: number;
  gender: string;
  blood_group: string;
  phone_number?: string;
  emergency_contact?: string;
  medical_history?: string;
  allergies?: string;
  // Specialty routing
  complaint?: string;
  specialty?: string;
  assigned_doctor_name?: string;
  assigned_doctor_id?: string;
}

export type AmbulanceStatus = 'available' | 'responding' | 'critical' | 'arrived';

export interface Vitals {
  heartRate: number;
  bpSystolic: number;
  bpDiastolic: number;
  spo2: number;
  temperature: number;
  respiratoryRate: number;
}

export interface Ambulance {
  id: string;
  driver: string;
  status: AmbulanceStatus;
  lat: number;
  lng: number;
  speed: number;
  etaMinutes: number | null;
  hospital: string;
  patient: Patient | null;
  vitals: Vitals;
  route: [number, number][];
  routeIndex: number;
}

export interface Patient {
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup: string;
  medicalHistory: string;
  allergies: string;
}

export interface Hospital {
  name: string;
  lat: number;
  lng: number;
  load: 'Low' | 'Moderate' | 'High';
}

export interface ActivityEvent {
  id: string;
  time: string;
  text: string;
}

export interface DashboardStats {
  totalAmbulances: number;
  available: number;
  busy: number;
  critical: number;
  avgResponseTime: number;
  hospitalsConnected: number;
  doctorsOnline: number;
  casesToday: number;
}

export interface Booking {
  id: string;
  ambulance_id: string;
  patient_name: string;
  complaint: string;
  pickup_lat: number | null;
  pickup_lng: number | null;
  pickup_address: string | null;
  status: 'pending' | 'accepted' | 'completed' | 'cancelled';
  created_at: string;
  family_user_id: string | null;
}

export interface Doctor {
  name: string;
  specialty: string;
  hospital: string;
}
