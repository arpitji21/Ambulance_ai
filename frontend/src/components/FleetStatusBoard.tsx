import { Ambulance as AmbulanceIcon, CheckCircle2, AlertTriangle, Clock, User, MapPin } from 'lucide-react';
import type { Ambulance } from '@/types';
import { useAmbulanceSocket } from '@/lib/useAmbulanceSocket';

const STATUS_CONFIG = {
  available: {
    label: 'Available',
    color: 'text-alert-green',
    bg: 'bg-alert-green-soft',
    border: 'border-alert-green/25',
    dot: 'bg-alert-green',
    pulse: true,
  },
  responding: {
    label: 'En Route to Pickup',
    color: 'text-alert-amber',
    bg: 'bg-alert-amber-soft',
    border: 'border-alert-amber/25',
    dot: 'bg-alert-amber',
    pulse: false,
  },
  critical: {
    label: 'Critical — Transporting',
    color: 'text-alert-red',
    bg: 'bg-alert-red-soft',
    border: 'border-alert-red/25',
    dot: 'bg-alert-red',
    pulse: false,
  },
  arrived: {
    label: 'At Hospital',
    color: 'text-primary',
    bg: 'bg-primary-soft',
    border: 'border-primary/20',
    dot: 'bg-primary',
    pulse: false,
  },
};

interface FleetStatusBoardProps {
  /** If provided, clicking a card calls this. Only available ambulances are clickable when onlyAvailable=true */
  onSelectAmbulance?: (id: string) => void;
  selectedId?: string;
  /** When true, only shows available ambulances and makes them bookable */
  onlyAvailable?: boolean;
  /** Compact layout for sidebar use */
  compact?: boolean;
}

export default function FleetStatusBoard({
  onSelectAmbulance,
  selectedId,
  onlyAvailable = false,
  compact = false,
}: FleetStatusBoardProps) {
  const { ambulances } = useAmbulanceSocket();

  const display = onlyAvailable ? ambulances.filter((a) => a.status === 'available') : ambulances;

  // Count summary
  const counts = {
    available: ambulances.filter((a) => a.status === 'available').length,
    busy: ambulances.filter((a) => a.status === 'responding' || a.status === 'critical').length,
    arrived: ambulances.filter((a) => a.status === 'arrived').length,
  };

  return (
    <div>
      {/* Summary pills */}
      {!onlyAvailable && !compact && (
        <div className="flex gap-2 mb-3 flex-wrap">
          <SummaryPill label="Available" count={counts.available} color="text-alert-green" bg="bg-alert-green-soft" />
          <SummaryPill label="Busy" count={counts.busy} color="text-alert-amber" bg="bg-alert-amber-soft" />
          <SummaryPill label="At Hospital" count={counts.arrived} color="text-primary" bg="bg-primary-soft" />
        </div>
      )}

      <div className="flex flex-col gap-2">
        {display.map((amb) => {
          const cfg = STATUS_CONFIG[amb.status];
          const isSelected = selectedId === amb.id;
          const isClickable = !!onSelectAmbulance && (!onlyAvailable || amb.status === 'available');

          return (
            <AmbulanceCard
              key={amb.id}
              ambulance={amb}
              cfg={cfg}
              isSelected={isSelected}
              isClickable={isClickable}
              onlyAvailable={onlyAvailable}
              compact={compact}
              onClick={() => isClickable && onSelectAmbulance?.(amb.id)}
            />
          );
        })}

        {onlyAvailable && display.length === 0 && (
          <div className="text-center py-8">
            <AmbulanceIcon size={32} className="text-muted mx-auto mb-2 opacity-40" />
            <div className="text-[13px] text-muted font-medium">No ambulances available right now</div>
            <div className="text-[11.5px] text-muted mt-1">Please wait — units will become available shortly</div>
          </div>
        )}
      </div>
    </div>
  );
}

function AmbulanceCard({
  ambulance: amb,
  cfg,
  isSelected,
  isClickable,
  onlyAvailable,
  compact,
  onClick,
}: {
  ambulance: Ambulance;
  cfg: (typeof STATUS_CONFIG)[keyof typeof STATUS_CONFIG];
  isSelected: boolean;
  isClickable: boolean;
  onlyAvailable: boolean;
  compact: boolean;
  onClick: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`rounded-[12px] border transition-all duration-200 ${cfg.bg} ${cfg.border} ${
        compact ? 'p-2.5' : 'p-3'
      } ${isClickable ? 'cursor-pointer hover:shadow-md hover:scale-[1.01]' : ''} ${
        isSelected ? 'ring-2 ring-primary shadow-md scale-[1.01]' : ''
      }`}
    >
      <div className="flex items-center gap-3">
        {/* Status dot + icon */}
        <div className="relative shrink-0">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center bg-white/60 border ${cfg.border}`}>
            <AmbulanceIcon size={16} className={cfg.color} />
          </div>
          <span
            className={`absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${cfg.dot} ${
              cfg.pulse ? 'animate-pulse' : ''
            }`}
          />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono font-extrabold text-[13.5px] text-ink">{amb.id}</span>
            <span className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-white/70 ${cfg.color}`}>
              {cfg.label}
            </span>
          </div>

          {!compact && (
            <>
              {amb.patient ? (
                <div className="flex items-center gap-1.5 text-[11px] text-muted mt-0.5 flex-wrap">
                  <User size={11} />
                  <span className="font-medium text-ink truncate">{amb.patient.name}</span>
                  {amb.etaMinutes != null && (
                    <span className="flex items-center gap-1 text-primary font-semibold">
                      <Clock size={10} /> {amb.etaMinutes}m ETA
                    </span>
                  )}
                  <span className="text-muted">→ {amb.hospital.split(' ')[0]}</span>
                </div>
              ) : (
                <div className="text-[11px] text-muted mt-0.5">
                  Driver: {amb.driver} · Ready for dispatch
                </div>
              )}
            </>
          )}
        </div>

        {/* Book CTA */}
        {onlyAvailable && amb.status === 'available' && (
          <div
            className={`shrink-0 text-[11.5px] font-bold px-3 py-1.5 rounded-[8px] transition-colors ${
              isSelected
                ? 'bg-primary text-white'
                : 'bg-white/80 text-primary border border-primary/30 hover:bg-primary hover:text-white'
            }`}
          >
            {isSelected ? '✓ Selected' : 'Book'}
          </div>
        )}

        {/* GPS pin for responding/critical */}
        {(amb.status === 'responding' || amb.status === 'critical') && !onlyAvailable && !compact && (
          <div className="shrink-0 flex items-center gap-1 text-[10.5px] text-muted">
            <MapPin size={12} />
            <span className="font-mono">{amb.lat.toFixed(3)}, {amb.lng.toFixed(3)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryPill({
  label, count, color, bg,
}: { label: string; count: number; color: string; bg: string }) {
  return (
    <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-semibold ${bg} ${color}`}>
      <span className="font-mono font-bold text-[13px]">{count}</span>
      {label}
    </div>
  );
}
