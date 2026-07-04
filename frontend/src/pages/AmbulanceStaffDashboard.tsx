import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  HeartPulse, Send, FileText, BellRing, Sparkles, CheckCircle2,
  User, Phone, AlertTriangle, ClipboardList, Droplets, ChevronDown,
  Ambulance as AmbulanceIcon,
} from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import VitalsChart from '@/components/VitalsChart';
import { useAmbulanceSocket } from '@/lib/useAmbulanceSocket';
import { evaluateVitals, ALERT_STYLES } from '@/lib/vitalsAlerts';
import api from '@/lib/api';
import type { PatientRegistration } from '@/types';

const AMBULANCE_IDS = ['A101', 'A102', 'A103', 'A104', 'A105'];
const HISTORY_LEN = 30;

export default function AmbulanceStaffDashboard() {
  const { ambulances, connected } = useAmbulanceSocket();
  const [selectedId, setSelectedId] = useState('A101');
  const ambulance = ambulances.find((a) => a.id === selectedId) ?? ambulances[0];

  const [history, setHistory] = useState<{ t: number; hr: number; spo2: number; temp: number; sys: number; dia: number }[]>([]);
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [registered, setRegistered] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting, isValid },
  } = useForm<PatientRegistration>({
    defaultValues: { ambulance_id: selectedId },
    mode: 'onChange',
  });

  // Sample vitals into a rolling history buffer
  useEffect(() => {
    if (!ambulance) return;
    const id = setInterval(() => {
      setHistory((prev) =>
        [
          ...prev,
          {
            t: Date.now(),
            hr: ambulance.vitals.heartRate,
            spo2: ambulance.vitals.spo2,
            temp: ambulance.vitals.temperature,
            sys: ambulance.vitals.bpSystolic,
            dia: ambulance.vitals.bpDiastolic,
          },
        ].slice(-HISTORY_LEN)
      );
    }, 1000);
    return () => clearInterval(id);
  }, [ambulance]);

  // Reset registration state when ambulance changes
  useEffect(() => {
    setRegistered(false);
    reset({ ambulance_id: selectedId } as PatientRegistration);
  }, [selectedId, reset]);

  const alerts = useMemo(() => (ambulance ? evaluateVitals(ambulance.vitals) : []), [ambulance]);

  function showToast(text: string, type: 'success' | 'error' = 'success') {
    setToast({ text, type });
    setTimeout(() => setToast(null), 4000);
  }

  async function onRegister(data: PatientRegistration) {
    try {
      await api.post('/api/patients', { ...data, ambulance_id: selectedId, age: Number(data.age) });
      setRegistered(true);
      showToast(`✓ Patient ${data.name} registered — now visible on the Doctor dashboard.`, 'success');
    } catch {
      showToast('Could not reach the backend — start the FastAPI server to persist registrations.', 'error');
    }
  }

  async function handleSendToHospital() {
    try {
      const { data } = await api.post(`/api/ambulances/${selectedId}/send-to-hospital`);
      showToast(data.ok ? `${selectedId} en route to ${data.hospital}.` : data.error);
    } catch {
      showToast('Backend unreachable.', 'error');
    }
  }

  async function handleNotifyHospital() {
    try {
      const { data } = await api.post(`/api/ambulances/${selectedId}/notify-hospital`);
      showToast(data.message ?? 'Hospital notified.');
    } catch {
      showToast('Backend unreachable.', 'error');
    }
  }

  async function handleAiSummary() {
    try {
      const { data } = await api.get(`/api/ambulances/${selectedId}/ai-summary`);
      setAiSummary(data.summary);
    } catch {
      setAiSummary('Backend unreachable — start the FastAPI server to generate a live summary.');
    }
  }

  async function handleGenerateReport() {
    setGenerating(true);
    try {
      const res = await api.get(`/api/reports/${selectedId}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Report-${selectedId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      showToast('Could not generate report — start the FastAPI server.', 'error');
    } finally {
      setGenerating(false);
    }
  }

  const patientName = watch('name');

  return (
    <div className="flex h-screen overflow-hidden bg-[#F3F7FA]">
      <Sidebar />
      <main className="flex-1 min-w-0 min-h-0 flex flex-col">
        <TopBar connected={connected} />
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-4">
          {/* Left: vitals + alerts + actions */}
          <div className="flex flex-col gap-4 min-w-0">
            <div className="bg-white border border-line rounded-2xl shadow-card p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display font-extrabold text-sm flex items-center gap-2">
                  <HeartPulse size={16} className="text-alert-red" /> Live Patient Monitor
                </h2>
                <div className="flex items-center gap-2">
                  <AmbulanceIcon size={15} className="text-muted" />
                  <select
                    value={selectedId}
                    onChange={(e) => setSelectedId(e.target.value)}
                    className="text-xs border border-line rounded-[8px] px-2 py-1.5 font-mono focus:border-primary outline-none"
                  >
                    {AMBULANCE_IDS.map((id) => (
                      <option key={id} value={id}>{id}</option>
                    ))}
                  </select>
                </div>
              </div>

              {ambulance ? (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-3">
                    <VitalReadout label="Heart Rate" value={`${ambulance.vitals.heartRate}`} unit="bpm" />
                    <VitalReadout label="Blood Pressure" value={`${ambulance.vitals.bpSystolic}/${ambulance.vitals.bpDiastolic}`} unit="mmHg" />
                    <VitalReadout label="SpO₂" value={`${ambulance.vitals.spo2}`} unit="%" />
                    <VitalReadout label="Temperature" value={`${ambulance.vitals.temperature}`} unit="°C" />
                    <VitalReadout label="Respiratory Rate" value={`${ambulance.vitals.respiratoryRate}`} unit="/min" />
                    <VitalReadout label="Speed" value={`${ambulance.speed}`} unit="km/h" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <ChartBlock title="Heart Rate" color="#DC2626">
                      <VitalsChart data={history.map((h) => ({ t: h.t, value: h.hr }))} dataKey="value" color="#DC2626" />
                    </ChartBlock>
                    <ChartBlock title="SpO₂" color="#0F5C8C">
                      <VitalsChart data={history.map((h) => ({ t: h.t, value: h.spo2 }))} dataKey="value" color="#0F5C8C" domain={[80, 100]} />
                    </ChartBlock>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted">No live data yet — waiting for simulation.</p>
              )}
            </div>

            {/* AI Alerts */}
            <div className="bg-white border border-line rounded-2xl shadow-card p-4">
              <h2 className="font-display font-extrabold text-sm mb-3">AI Alerts</h2>
              <div className="flex flex-wrap gap-2">
                {alerts.length === 0 && <span className="text-xs text-muted">All vitals nominal.</span>}
                {alerts.map((a) => (
                  <span key={a.label} className={`text-xs font-bold px-3 py-1.5 rounded-full ${ALERT_STYLES[a.level]}`}>
                    {a.label}
                  </span>
                ))}
              </div>
              {aiSummary && (
                <div className="mt-3 p-3 bg-teal-soft rounded-[10px] text-[12.5px] text-[#0C6B60] leading-snug flex gap-2">
                  <Sparkles size={15} className="shrink-0 mt-0.5" />
                  {aiSummary}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="bg-white border border-line rounded-2xl shadow-card p-4 flex flex-wrap gap-2.5">
              <ActionButton icon={Send} label="Send Patient to Hospital" onClick={handleSendToHospital} primary />
              <ActionButton icon={Sparkles} label="Generate AI Summary" onClick={handleAiSummary} />
              <ActionButton icon={FileText} label={generating ? 'Generating…' : 'Generate Report'} onClick={handleGenerateReport} disabled={generating} />
              <ActionButton icon={BellRing} label="Notify Hospital" onClick={handleNotifyHospital} />
            </div>
          </div>

          {/* Right: patient registration form */}
          <div className="bg-white border border-line rounded-2xl shadow-card p-5 h-fit">
            <div className="flex items-center gap-2 mb-1">
              <ClipboardList size={16} className="text-primary" />
              <h2 className="font-display font-extrabold text-sm">Patient Registration</h2>
            </div>
            <p className="text-[11.5px] text-muted mb-4">
              All fields are <span className="text-alert-red font-semibold">required</span> before submission. Data is shared with the Doctor dashboard.
            </p>

            {/* Ambulance badge */}
            <div className="flex items-center gap-2 mb-4 px-3 py-2 bg-primary-soft rounded-[10px] border border-primary/20">
              <AmbulanceIcon size={14} className="text-primary" />
              <span className="text-[12px] font-bold text-primary">Unit: {selectedId}</span>
              <span className="text-[11px] text-muted ml-auto">
                {ambulance?.status ?? '—'}
              </span>
            </div>

            {registered ? (
              /* Success State */
              <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
                <div className="w-14 h-14 rounded-full bg-alert-green-soft flex items-center justify-center">
                  <CheckCircle2 size={28} className="text-alert-green" />
                </div>
                <div>
                  <div className="font-display font-extrabold text-base text-ink">Patient Registered</div>
                  <div className="text-[12.5px] text-muted mt-1">
                    {patientName} is now visible on the Doctor dashboard under ambulance <span className="font-mono font-bold text-primary">{selectedId}</span>.
                  </div>
                </div>
                <button
                  onClick={() => {
                    setRegistered(false);
                    reset({ ambulance_id: selectedId } as PatientRegistration);
                  }}
                  className="mt-2 text-[12.5px] font-semibold text-primary hover:underline"
                >
                  Register another patient
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onRegister)} className="flex flex-col gap-3">
                {/* Patient Name */}
                <Field label="Patient Name" icon={<User size={14} />} error={errors.name?.message}>
                  <input
                    {...register('name', {
                      required: 'Patient name is required',
                      minLength: { value: 2, message: 'Name must be at least 2 characters' },
                    })}
                    placeholder="Full name"
                    className={inputClass(!!errors.name)}
                  />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  {/* Age */}
                  <Field label="Age" error={errors.age?.message}>
                    <input
                      type="number"
                      {...register('age', {
                        required: 'Age is required',
                        min: { value: 0, message: 'Invalid age' },
                        max: { value: 120, message: 'Invalid age' },
                      })}
                      placeholder="Years"
                      className={inputClass(!!errors.age)}
                    />
                  </Field>

                  {/* Gender */}
                  <Field label="Gender" error={errors.gender?.message}>
                    <div className="relative">
                      <select
                        {...register('gender', { required: 'Gender is required', validate: v => v !== '' || 'Gender is required' })}
                        defaultValue=""
                        className={`${inputClass(!!errors.gender)} appearance-none pr-7`}
                      >
                        <option value="" disabled>Select</option>
                        <option>Male</option>
                        <option>Female</option>
                        <option>Other</option>
                      </select>
                      <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                    </div>
                  </Field>
                </div>

                {/* Blood Group */}
                <Field label="Blood Group" icon={<Droplets size={14} />} error={errors.blood_group?.message}>
                  <div className="relative">
                    <select
                      {...register('blood_group', { required: 'Blood group is required', validate: v => v !== '' || 'Blood group is required' })}
                      defaultValue=""
                      className={`${inputClass(!!errors.blood_group)} appearance-none pr-7`}
                    >
                      <option value="" disabled>Select blood group</option>
                      {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                        <option key={bg}>{bg}</option>
                      ))}
                    </select>
                    <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                  </div>
                </Field>

                {/* Phone Number */}
                <Field label="Phone Number" icon={<Phone size={14} />} error={errors.phone_number?.message}>
                  <input
                    {...register('phone_number', {
                      required: 'Phone number is required',
                      pattern: { value: /^[0-9+\s\-()]{7,15}$/, message: 'Enter a valid phone number' },
                    })}
                    placeholder="+91 98765 43210"
                    className={inputClass(!!errors.phone_number)}
                  />
                </Field>

                {/* Emergency Contact */}
                <Field label="Emergency Contact" icon={<Phone size={14} />} error={errors.emergency_contact?.message}>
                  <input
                    {...register('emergency_contact', {
                      required: 'Emergency contact is required',
                      pattern: { value: /^[0-9+\s\-()]{7,15}$/, message: 'Enter a valid phone number' },
                    })}
                    placeholder="+91 98765 43210"
                    className={inputClass(!!errors.emergency_contact)}
                  />
                </Field>

                {/* Medical History */}
                <Field label="Medical History" error={errors.medical_history?.message}>
                  <textarea
                    {...register('medical_history', {
                      required: 'Medical history is required',
                      minLength: { value: 3, message: 'Please provide more detail' },
                    })}
                    rows={2}
                    placeholder="e.g. Hypertension, Type 2 Diabetes…"
                    className={inputClass(!!errors.medical_history)}
                  />
                </Field>

                {/* Allergies */}
                <Field label="Known Allergies" icon={<AlertTriangle size={14} />} error={errors.allergies?.message}>
                  <input
                    {...register('allergies', {
                      required: 'Allergies field is required (enter "None" if none)',
                    })}
                    placeholder='e.g. Penicillin, or type "None"'
                    className={inputClass(!!errors.allergies)}
                  />
                </Field>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isSubmitting || !isValid}
                  className="mt-1 bg-primary text-white text-[13px] font-semibold rounded-[10px] py-3 hover:opacity-90 transition-all disabled:opacity-40 flex items-center justify-center gap-2 shadow-[0_4px_12px_rgba(15,92,140,0.2)]"
                >
                  <CheckCircle2 size={15} />
                  {isSubmitting ? 'Submitting…' : 'Register Patient & Send to Doctor'}
                </button>

                {/* Required hint */}
                <p className="text-[10.5px] text-muted text-center">
                  All fields above are required. The button enables once all are filled.
                </p>
              </form>
            )}
          </div>
        </div>
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className={`fixed bottom-5 right-5 text-white text-[12.5px] px-4 py-3 rounded-[10px] shadow-card max-w-xs z-50 flex items-start gap-2 ${
          toast.type === 'success' ? 'bg-alert-green' : 'bg-alert-red'
        }`}>
          {toast.type === 'success' ? <CheckCircle2 size={16} className="shrink-0 mt-0.5" /> : <AlertTriangle size={16} className="shrink-0 mt-0.5" />}
          {toast.text}
        </div>
      )}
    </div>
  );
}

function inputClass(hasError: boolean) {
  return `w-full border rounded-[8px] px-2.5 py-2 text-[12.5px] outline-none transition-colors ${
    hasError ? 'border-alert-red focus:border-alert-red bg-alert-red-soft/30' : 'border-line focus:border-primary'
  }`;
}

function Field({
  label,
  icon,
  error,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="text-[11.5px] font-semibold text-ink flex flex-col gap-1">
      <span className="flex items-center gap-1.5">
        {icon && <span className="text-muted">{icon}</span>}
        {label} <span className="text-alert-red">*</span>
      </span>
      {children}
      {error && <span className="text-[10.5px] text-alert-red font-normal">{error}</span>}
    </label>
  );
}

function VitalReadout({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="border border-line rounded-[12px] p-2.5 bg-primary-soft/40">
      <div className="font-mono text-lg font-bold text-primary">{value}</div>
      <div className="text-[10px] text-muted mt-0.5">
        {label} <span className="opacity-70">{unit}</span>
      </div>
    </div>
  );
}

function ChartBlock({ title, color, children }: { title: string; color: string; children: React.ReactNode }) {
  return (
    <div className="border border-line rounded-[12px] p-2.5">
      <div className="text-[10.5px] font-semibold mb-1" style={{ color }}>
        {title}
      </div>
      {children}
    </div>
  );
}

function ActionButton({
  icon: Icon,
  label,
  onClick,
  primary,
  disabled,
}: {
  icon: typeof Send;
  label: string;
  onClick: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center gap-1.5 text-[12.5px] font-semibold px-3.5 py-2.5 rounded-[9px] transition-opacity disabled:opacity-60 ${
        primary ? 'bg-primary text-white hover:opacity-90' : 'bg-primary-soft text-primary hover:opacity-80'
      }`}
    >
      <Icon size={15} /> {label}
    </button>
  );
}
