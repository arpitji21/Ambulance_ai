import { useEffect, useState } from 'react';
import { Stethoscope, Clock, Building2, Sparkles, ClipboardCheck, User, Droplets, Phone, Activity, AlertTriangle, CheckCircle2, RefreshCw, Ambulance as AmbulanceIcon } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import VitalsChart from '@/components/VitalsChart';
import { useAmbulanceSocket } from '@/lib/useAmbulanceSocket';
import { evaluateVitals, ALERT_STYLES } from '@/lib/vitalsAlerts';
import { useAuth } from '@/lib/AuthContext';
import api from '@/lib/api';
import type { PatientRegistration } from '@/types';

const CHECKLIST_ITEMS = ['Prepare Oxygen', 'Prepare ICU Bed', 'Prepare Trauma Team', 'Prepare ECG', 'Prepare Emergency Room'];

export default function DoctorDashboard() {
  const { ambulances, connected } = useAmbulanceSocket();
  const { user } = useAuth();
  const incoming = ambulances.filter((a) => a.status !== 'available');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checklist, setChecklist] = useState<Record<string, boolean>>({});
  const [history, setHistory] = useState<{ t: number; hr: number; spo2: number }[]>([]);
  const [registeredPatient, setRegisteredPatient] = useState<PatientRegistration | null>(null);
  const [loadingPatient, setLoadingPatient] = useState(false);

  useEffect(() => {
    if (!selectedId && incoming.length) setSelectedId(incoming[0].id);
  }, [incoming, selectedId]);

  const ambulance = ambulances.find((a) => a.id === selectedId);

  useEffect(() => {
    if (!ambulance) return;
    const id = setInterval(() => {
      setHistory((prev) =>
        [...prev, { t: Date.now(), hr: ambulance.vitals.heartRate, spo2: ambulance.vitals.spo2 }].slice(-30)
      );
    }, 1000);
    return () => clearInterval(id);
  }, [ambulance]);

  async function fetchPatient(ambId: string) {
    setLoadingPatient(true);
    setRegisteredPatient(null);
    try {
      const res = await api.get(`/api/patients/by-ambulance/${ambId}`);
      setRegisteredPatient(res.data ?? null);
    } catch {
      setRegisteredPatient(null);
    } finally {
      setLoadingPatient(false);
    }
  }

  useEffect(() => {
    setHistory([]);
    setChecklist({});
    setRegisteredPatient(null);
    if (!selectedId) return;
    fetchPatient(selectedId);
  }, [selectedId]);

  const alerts = ambulance ? evaluateVitals(ambulance.vitals) : [];
  const aiSummary = ambulance
    ? ambulance.status === 'critical'
      ? 'Patient flagged critical; hospital pre-alerted. Continue monitoring during transport.'
      : `Patient is currently ${ambulance.status === 'arrived' ? 'stable and arriving' : 'stable in transit'}. Heart rate and oxygen saturation within reasonable range. Recommend continued observation on arrival.`
    : '';

  return (
    <div className="flex h-screen overflow-hidden bg-[#F3F7FA]">
      <Sidebar />
      <main className="flex-1 min-w-0 min-h-0 flex flex-col">
        <TopBar connected={connected} />
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4">
          {/* Incoming patients list */}
          <div className="bg-white border border-line rounded-2xl shadow-card p-4 h-fit">
            <h2 className="font-display font-extrabold text-sm mb-1 flex items-center gap-2">
              <Stethoscope size={16} className="text-primary" /> Incoming Patients
            </h2>
            <p className="text-[11px] text-muted mb-3">{user?.hospital ?? 'All hospitals'}</p>
            <div className="flex flex-col gap-1.5">
              {incoming.length === 0 && <p className="text-[12px] text-muted">No active transports right now.</p>}
              {incoming.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setSelectedId(a.id)}
                  className={`text-left px-3 py-2.5 rounded-[10px] border transition-colors ${
                    selectedId === a.id ? 'border-primary bg-primary-soft' : 'border-line hover:bg-primary-soft/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AmbulanceIcon size={13} className="text-muted" />
                      <span className="font-mono font-bold text-[12.5px]">{a.id}</span>
                    </div>
                    <span
                      className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full ${
                        a.status === 'critical'
                          ? 'bg-alert-red-soft text-alert-red'
                          : a.status === 'arrived'
                          ? 'bg-primary-soft text-primary'
                          : 'bg-alert-amber-soft text-alert-amber'
                      }`}
                    >
                      {a.status}
                    </span>
                  </div>
                  <div className="text-[11.5px] text-muted mt-0.5">{a.patient?.name ?? '—'}</div>
                  {a.etaMinutes != null && (
                    <div className="text-[10.5px] text-primary font-medium mt-0.5 flex items-center gap-1">
                      <Clock size={11} /> ETA {a.etaMinutes} min
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Detail panel */}
          {ambulance ? (
            <div className="flex flex-col gap-4 min-w-0">

              {/* ─── REGISTERED PATIENT CARD (from ambulance staff) ─── */}
              <div className={`border-2 rounded-2xl shadow-card p-4 ${registeredPatient ? 'bg-white border-primary/30' : 'bg-white border-line'}`}>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display font-extrabold text-sm flex items-center gap-2">
                    <User size={16} className="text-primary" />
                    Patient Information
                    {registeredPatient && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-alert-green-soft text-alert-green flex items-center gap-1">
                        <CheckCircle2 size={11} /> Registered by Staff
                      </span>
                    )}
                  </h2>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 text-[11.5px] text-muted">
                      <Clock size={13} /> ETA {ambulance.etaMinutes ?? '—'} min
                    </div>
                    <div className="flex items-center gap-1.5 text-[11.5px] text-muted">
                      <Building2 size={13} /> {ambulance.hospital}
                    </div>
                    <button
                      onClick={() => fetchPatient(selectedId!)}
                      className="p-1.5 rounded-[7px] border border-line hover:bg-primary-soft transition-colors"
                      title="Refresh patient data"
                    >
                      <RefreshCw size={13} className={`text-muted ${loadingPatient ? 'animate-spin' : ''}`} />
                    </button>
                  </div>
                </div>

                {/* Ambulance attribution banner */}
                <div className="flex items-center gap-2 mb-4 px-3 py-2 bg-primary-soft rounded-[10px] border border-primary/20">
                  <AmbulanceIcon size={14} className="text-primary" />
                  <span className="text-[12px] font-bold text-primary">Transported by Ambulance {selectedId}</span>
                  <span className="ml-auto text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-white border border-primary/20 text-primary capitalize">
                    {ambulance.status}
                  </span>
                </div>

                {loadingPatient ? (
                  <div className="flex items-center gap-2 text-[12.5px] text-muted py-4">
                    <RefreshCw size={15} className="animate-spin" /> Loading patient record…
                  </div>
                ) : registeredPatient ? (
                  /* Full registered patient data */
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <PatientInfoCard label="Full Name" value={registeredPatient.name} icon={<User size={13} />} wide />
                    <PatientInfoCard label="Age" value={String(registeredPatient.age)} />
                    <PatientInfoCard label="Gender" value={registeredPatient.gender} />
                    <PatientInfoCard label="Blood Group" value={registeredPatient.blood_group} icon={<Droplets size={13} />} highlight />
                    {registeredPatient.phone_number && (
                      <PatientInfoCard label="Phone" value={registeredPatient.phone_number} icon={<Phone size={13} />} />
                    )}
                    {registeredPatient.emergency_contact && (
                      <PatientInfoCard label="Emergency Contact" value={registeredPatient.emergency_contact} icon={<Phone size={13} />} />
                    )}
                    {registeredPatient.medical_history && (
                      <PatientInfoCard label="Medical History" value={registeredPatient.medical_history} wide icon={<Activity size={13} />} />
                    )}
                    {registeredPatient.allergies && (
                      <PatientInfoCard label="Known Allergies" value={registeredPatient.allergies} wide icon={<AlertTriangle size={13} />} alert />
                    )}
                  </div>
                ) : (
                  /* Fallback to simulated data */
                  <div>
                    <div className="flex items-center gap-2 mb-3 p-3 bg-alert-amber-soft rounded-[10px] border border-alert-amber/20 text-[12px] text-alert-amber">
                      <AlertTriangle size={14} className="shrink-0" />
                      Patient not yet registered by ambulance staff. Showing simulated data only.
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <PatientInfoCard label="Name" value={ambulance.patient?.name ?? '—'} wide />
                      <PatientInfoCard label="Age" value={String(ambulance.patient?.age ?? '—')} />
                      <PatientInfoCard label="Gender" value={ambulance.patient?.gender ?? '—'} />
                      <PatientInfoCard label="Blood Group" value={ambulance.patient?.bloodGroup ?? '—'} />
                      <PatientInfoCard label="Medical History" value={ambulance.patient?.medicalHistory ?? '—'} wide />
                      <PatientInfoCard label="Allergies" value={ambulance.patient?.allergies ?? '—'} wide />
                    </div>
                  </div>
                )}
              </div>

              {/* Live Vitals */}
              <div className="bg-white border border-line rounded-2xl shadow-card p-4">
                <h2 className="font-display font-extrabold text-sm mb-3">Live Vitals & Charts</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                  <VitalReadout label="Heart Rate" value={`${ambulance.vitals.heartRate}`} unit="bpm" />
                  <VitalReadout label="Blood Pressure" value={`${ambulance.vitals.bpSystolic}/${ambulance.vitals.bpDiastolic}`} unit="mmHg" />
                  <VitalReadout label="SpO₂" value={`${ambulance.vitals.spo2}`} unit="%" />
                  <VitalReadout label="Temperature" value={`${ambulance.vitals.temperature}`} unit="°C" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <ChartBlock title="Heart Rate" color="#DC2626">
                    <VitalsChart data={history.map((h) => ({ t: h.t, value: h.hr }))} dataKey="value" color="#DC2626" />
                  </ChartBlock>
                  <ChartBlock title="SpO₂" color="#0F5C8C">
                    <VitalsChart data={history.map((h) => ({ t: h.t, value: h.spo2 }))} dataKey="value" color="#0F5C8C" domain={[80, 100]} />
                  </ChartBlock>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Emergency Alerts + AI */}
                <div className="bg-white border border-line rounded-2xl shadow-card p-4">
                  <h2 className="font-display font-extrabold text-sm mb-3">Emergency Alerts</h2>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {alerts.length === 0 && <span className="text-xs text-muted">All vitals nominal.</span>}
                    {alerts.map((a) => (
                      <span key={a.label} className={`text-xs font-bold px-3 py-1.5 rounded-full ${ALERT_STYLES[a.level]}`}>
                        {a.label}
                      </span>
                    ))}
                  </div>
                  <div className="p-3 bg-teal-soft rounded-[10px] text-[12.5px] text-[#0C6B60] leading-snug flex gap-2">
                    <Sparkles size={15} className="shrink-0 mt-0.5" /> {aiSummary}
                  </div>
                </div>

                {/* Preparation Checklist */}
                <div className="bg-white border border-line rounded-2xl shadow-card p-4">
                  <h2 className="font-display font-extrabold text-sm mb-3 flex items-center gap-2">
                    <ClipboardCheck size={16} className="text-primary" /> Preparation Checklist
                  </h2>
                  <div className="flex flex-col gap-2">
                    {CHECKLIST_ITEMS.map((item) => (
                      <label key={item} className="flex items-center gap-2 text-[12.5px] cursor-pointer group">
                        <input
                          type="checkbox"
                          checked={!!checklist[item]}
                          onChange={(e) => setChecklist((prev) => ({ ...prev, [item]: e.target.checked }))}
                          className="accent-primary w-3.5 h-3.5"
                        />
                        <span className={`transition-colors ${checklist[item] ? 'line-through text-muted' : 'group-hover:text-primary'}`}>
                          {item}
                        </span>
                      </label>
                    ))}
                  </div>
                  <div className="mt-3 pt-3 border-t border-line text-[11px] text-muted">
                    {Object.values(checklist).filter(Boolean).length} / {CHECKLIST_ITEMS.length} completed
                  </div>
                </div>
              </div>

              {/* Journey Timeline */}
              <div className="bg-white border border-line rounded-2xl shadow-card p-4">
                <h2 className="font-display font-extrabold text-sm mb-3">Journey Timeline</h2>
                <div className="flex flex-wrap gap-2 text-[11.5px]">
                  {['Emergency Call', 'Ambulance Dispatched', 'Patient Pickup', 'Vitals Started', 'Doctor Connected', 'Hospital Notified', 'Patient Arrived'].map(
                    (step, i, arr) => (
                      <div key={step} className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-1 rounded-full font-medium ${
                            i <= 4 || ambulance.status === 'arrived' ? 'bg-primary-soft text-primary' : 'bg-[#F0F3F6] text-muted'
                          }`}
                        >
                          {step}
                        </span>
                        {i < arr.length - 1 && <span className="text-muted">→</span>}
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-line rounded-2xl shadow-card p-8 text-center text-muted text-sm">
              Select an incoming patient to view details.
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

/* ─── Sub-components ─── */

function PatientInfoCard({
  label,
  value,
  icon,
  wide,
  highlight,
  alert,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
  wide?: boolean;
  highlight?: boolean;
  alert?: boolean;
}) {
  return (
    <div
      className={`rounded-[10px] p-2.5 border ${wide ? 'col-span-2' : ''} ${
        highlight ? 'bg-alert-red-soft/40 border-alert-red/20' :
        alert ? 'bg-alert-amber-soft border-alert-amber/20' :
        'bg-[#F8FAFC] border-line'
      }`}
    >
      <div className="flex items-center gap-1 text-[9.5px] text-muted uppercase tracking-wide mb-1">
        {icon && <span className={highlight ? 'text-alert-red' : alert ? 'text-alert-amber' : 'text-muted'}>{icon}</span>}
        {label}
      </div>
      <div className={`font-semibold text-[13px] ${highlight ? 'text-alert-red' : alert ? 'text-alert-amber' : 'text-ink'}`}>
        {value}
      </div>
    </div>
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
