import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Box,
  Building2,
  Bus,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  FileCheck2,
  FileText,
  Hourglass,
  Layers,
  Navigation,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { TabId } from '../app/navigation.ts';

interface FacilityItem {
  id: string;
  name: string;
  capacity: number;
  description?: string;
  isAvailable?: boolean;
}

interface ReservationItem {
  id: string;
  facilityId: string;
  purpose: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
}

interface TransportRouteItem {
  id: string;
  routeName: string;
  busNumber: string;
  driverName: string;
  driverPhone: string;
  capacity: number;
  activePassengers: number;
}

interface DocumentWorkflowItem {
  id: string;
  referenceNumber: string;
  title: string;
  category: string;
  content?: string;
  currentApproverRole: string;
  status: string;
  createdAt?: string;
}

export interface FacilitiesBudgetViewProps {
  section?: 'budget' | 'accreditation';
  planModules: string[];
  token: string;
  schoolId: string;
  schoolName?: string;
  userRole: string;
  notify: (msg: string, type?: 'success' | 'error') => void;
  facilities: FacilityItem[];
  reservations: ReservationItem[];
  transportRoutes: TransportRouteItem[];
  documents: DocumentWorkflowItem[];
  budgetPlans: any[];
  accreditationStandards: any[];
  canOpenCanteen?: boolean;
  canOpenLibrary?: boolean;
  canOpenMove?: boolean;
  canUseAI?: boolean;
  onRefresh: () => void | Promise<void>;
  onNavigate?: (tab: TabId) => void;
  onOpenAI?: (context: string) => void;
}

type ActiveSection = 'facilities' | 'schedule' | 'transport' | 'documents' | 'report';

function statusBadgeMeta(status: string) {
  const s = (status || '').toUpperCase();
  if (s === 'APPROVED') {
    return {
      label: 'Disetujui',
      cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900',
    };
  }
  if (s === 'PENDING' || s === 'IN_REVIEW') {
    return {
      label: s === 'IN_REVIEW' ? 'Ditinjau' : 'Menunggu',
      cls: 'bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900',
    };
  }
  if (s === 'DRAFT') {
    return {
      label: 'Draf',
      cls: 'bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    };
  }
  if (s === 'REJECTED' || s === 'CANCELLED') {
    return {
      label: 'Dibatalkan',
      cls: 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-900',
    };
  }
  return {
    label: status || 'Aktif',
    cls: 'bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-900',
  };
}

function docCategoryLabel(category: string): string {
  switch ((category || '').toUpperCase()) {
    case 'OFFICIAL_MEMO':
      return 'Memo Dinas';
    case 'PROPOSAL':
      return 'Proposal Kegiatan';
    case 'DECREE':
      return 'Surat Keputusan';
    case 'STUDENT_LEAVE_CERT':
      return 'Surat Dispensasi';
    default:
      return category || 'Dokumen';
  }
}

function approverRoleLabel(role: string): string {
  switch ((role || '').toUpperCase()) {
    case 'SCHOOL_PRINCIPAL':
      return 'Kepala Sekolah';
    case 'YAYASAN_ADMIN':
      return 'Admin Yayasan';
    case 'SCHOOL_ADMIN':
      return 'Admin Sekolah';
    default:
      return role || 'Pimpinan';
  }
}

function FacilitiesHeroIllustration() {
  return (
    <svg
      viewBox="0 0 218 112"
      className="h-20 w-36 shrink-0 select-none sm:h-24 sm:w-44"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="facRoof" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id="facBus" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      {/* Left tree */}
      <ellipse cx="22" cy="84" rx="13" ry="18" fill="#4ADE80" />
      <rect x="20" y="96" width="4" height="10" rx="2" fill="#92400E" />
      {/* School Wings */}
      <rect x="34" y="54" width="124" height="50" rx="6" fill="#E0E7FF" />
      <rect x="34" y="47" width="124" height="10" rx="4" fill="#93C5FD" />
      {/* Center Tower */}
      <rect x="68" y="34" width="56" height="70" rx="5" fill="#F8FAFC" />
      <polygon points="96,12 61,38 131,38" fill="url(#facRoof)" />
      <rect x="95" y="4" width="2" height="11" fill="#FDE047" />
      <polygon points="97,4 109,8 97,12" fill="#FDE047" />
      <circle cx="96" cy="29" r="5" fill="#FEF08A" />
      {/* Door & Windows */}
      <rect x="86" y="74" width="20" height="30" rx="9" fill="#F59E0B" />
      <rect x="77" y="48" width="12" height="14" rx="2.5" fill="#93C5FD" />
      <rect x="103" y="48" width="12" height="14" rx="2.5" fill="#93C5FD" />
      <rect x="42" y="62" width="10" height="12" rx="2" fill="#93C5FD" />
      <rect x="55" y="62" width="10" height="12" rx="2" fill="#93C5FD" />
      <rect x="42" y="80" width="10" height="12" rx="2" fill="#93C5FD" />
      <rect x="55" y="80" width="10" height="12" rx="2" fill="#93C5FD" />
      <rect x="128" y="62" width="10" height="12" rx="2" fill="#93C5FD" />
      <rect x="141" y="62" width="10" height="12" rx="2" fill="#93C5FD" />
      {/* Right tree */}
      <ellipse cx="196" cy="80" rx="13" ry="19" fill="#4ADE80" />
      <rect x="194" y="94" width="4" height="10" rx="2" fill="#92400E" />
      {/* Yellow School Bus */}
      <rect x="124" y="67" width="66" height="33" rx="9" fill="url(#facBus)" />
      <rect x="130" y="73" width="22" height="13" rx="3" fill="#BAE6FD" />
      <rect x="155" y="73" width="12" height="13" rx="2.5" fill="#BAE6FD" />
      <rect x="170" y="73" width="14" height="13" rx="2.5" fill="#BAE6FD" />
      <rect x="124" y="91" width="66" height="4" fill="#D97706" />
      <circle cx="137" cy="100" r="6.5" fill="#1E293B" />
      <circle cx="137" cy="100" r="2.6" fill="#CBD5E1" />
      <circle cx="176" cy="100" r="6.5" fill="#1E293B" />
      <circle cx="176" cy="100" r="2.6" fill="#CBD5E1" />
    </svg>
  );
}

function FacilityThumbnailSvg({ name }: { name: string }) {
  const lower = name.toLowerCase();
  if (lower.includes('auditorium') || lower.includes('aula')) {
    return (
      <svg viewBox="0 0 112 72" className="h-16 w-24 shrink-0 rounded-xl sm:h-[68px] sm:w-[104px]" aria-hidden="true">
        <defs>
          <linearGradient id="thumbAud" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#92400E" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>
        <rect width="112" height="72" rx="12" fill="url(#thumbAud)" />
        <rect x="24" y="12" width="64" height="28" rx="3" fill="#F8FAFC" />
        <rect x="28" y="16" width="56" height="20" rx="2" fill="#E0E7FF" />
        <path d="M8 52h96v20H8z" fill="#78350F" opacity="0.65" />
        <g fill="#B91C1C">
          <rect x="16" y="48" width="10" height="7" rx="2" />
          <rect x="30" y="48" width="10" height="7" rx="2" />
          <rect x="44" y="48" width="10" height="7" rx="2" />
          <rect x="58" y="48" width="10" height="7" rx="2" />
          <rect x="72" y="48" width="10" height="7" rx="2" />
          <rect x="86" y="48" width="10" height="7" rx="2" />
          <rect x="12" y="58" width="12" height="8" rx="2" />
          <rect x="28" y="58" width="12" height="8" rx="2" />
          <rect x="44" y="58" width="12" height="8" rx="2" />
          <rect x="60" y="58" width="12" height="8" rx="2" />
          <rect x="76" y="58" width="12" height="8" rx="2" />
          <rect x="92" y="58" width="12" height="8" rx="2" />
        </g>
      </svg>
    );
  }
  if (lower.includes('robot') || lower.includes('lab') || lower.includes('stem')) {
    return (
      <svg viewBox="0 0 112 72" className="h-16 w-24 shrink-0 rounded-xl sm:h-[68px] sm:w-[104px]" aria-hidden="true">
        <defs>
          <linearGradient id="thumbLab" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1E3A8A" />
            <stop offset="100%" stopColor="#0EA5E9" />
          </linearGradient>
        </defs>
        <rect width="112" height="72" rx="12" fill="url(#thumbLab)" />
        <rect x="10" y="10" width="92" height="24" rx="4" fill="#E0F2FE" opacity="0.25" />
        <rect x="14" y="44" width="38" height="16" rx="4" fill="#F8FAFC" />
        <rect x="60" y="44" width="38" height="16" rx="4" fill="#F8FAFC" />
        <rect x="22" y="26" width="22" height="15" rx="3" fill="#38BDF8" />
        <rect x="25" y="29" width="16" height="9" rx="1.5" fill="#0F172A" />
        <rect x="68" y="24" width="22" height="17" rx="4" fill="#A78BFA" />
        <circle cx="79" cy="32" r="4" fill="#FDE047" />
      </svg>
    );
  }
  if (lower.includes('lapangan') || lower.includes('basket') || lower.includes('olahraga')) {
    return (
      <svg viewBox="0 0 112 72" className="h-16 w-24 shrink-0 rounded-xl sm:h-[68px] sm:w-[104px]" aria-hidden="true">
        <rect width="112" height="72" rx="12" fill="#1E293B" />
        <polygon points="8,44 104,44 112,72 0,72" fill="#F97316" />
        <line x1="56" y1="44" x2="56" y2="72" stroke="#FFFFFF" strokeWidth="2" />
        <ellipse cx="56" cy="58" rx="12" ry="6" fill="none" stroke="#FFFFFF" strokeWidth="2" />
        <rect x="14" y="12" width="24" height="18" rx="3" fill="#38BDF8" opacity="0.55" />
        <rect x="44" y="12" width="24" height="18" rx="3" fill="#38BDF8" opacity="0.55" />
        <rect x="74" y="12" width="24" height="18" rx="3" fill="#38BDF8" opacity="0.55" />
        <rect x="48" y="28" width="16" height="10" rx="2" fill="#FFFFFF" />
        <circle cx="56" cy="35" r="2.5" fill="#EF4444" />
      </svg>
    );
  }
  if (lower.includes('perpustakaan') || lower.includes('literasi')) {
    return (
      <svg viewBox="0 0 112 72" className="h-16 w-24 shrink-0 rounded-xl sm:h-[68px] sm:w-[104px]" aria-hidden="true">
        <rect width="112" height="72" rx="12" fill="#FEF3C7" />
        <rect x="10" y="10" width="92" height="52" rx="6" fill="#B45309" />
        <rect x="14" y="15" width="84" height="12" rx="2" fill="#78350F" />
        <rect x="14" y="31" width="84" height="12" rx="2" fill="#78350F" />
        <rect x="14" y="47" width="84" height="12" rx="2" fill="#78350F" />
        <g>
          <rect x="18" y="17" width="7" height="10" rx="1" fill="#EF4444" />
          <rect x="27" y="17" width="6" height="10" rx="1" fill="#3B82F6" />
          <rect x="35" y="17" width="8" height="10" rx="1" fill="#10B981" />
          <rect x="46" y="17" width="6" height="10" rx="1" fill="#F59E0B" />
          <rect x="55" y="17" width="9" height="10" rx="1" fill="#8B5CF6" />
          <rect x="67" y="17" width="7" height="10" rx="1" fill="#EC4899" />
          <rect x="20" y="33" width="8" height="10" rx="1" fill="#6366F1" />
          <rect x="30" y="33" width="7" height="10" rx="1" fill="#F97316" />
          <rect x="40" y="33" width="6" height="10" rx="1" fill="#14B8A6" />
          <rect x="50" y="33" width="9" height="10" rx="1" fill="#EF4444" />
          <rect x="62" y="33" width="7" height="10" rx="1" fill="#EAB308" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 112 72" className="h-16 w-24 shrink-0 rounded-xl sm:h-[68px] sm:w-[104px]" aria-hidden="true">
      <rect width="112" height="72" rx="12" fill="#E2E8F0" />
      <rect x="28" y="10" width="56" height="24" rx="3" fill="#1E293B" />
      <rect x="31" y="13" width="50" height="18" rx="2" fill="#93C5FD" />
      <ellipse cx="56" cy="54" rx="36" ry="11" fill="#92400E" />
      <circle cx="26" cy="50" r="4" fill="#475569" />
      <circle cx="86" cy="50" r="4" fill="#475569" />
      <circle cx="42" cy="63" r="4" fill="#475569" />
      <circle cx="70" cy="63" r="4" fill="#475569" />
    </svg>
  );
}

function EdumoraAiBotSvg() {
  return (
    <svg viewBox="0 0 88 88" className="h-16 w-16 shrink-0 sm:h-20 sm:w-20" aria-hidden="true">
      <defs>
        <linearGradient id="facBotBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DDD6FE" />
        </linearGradient>
      </defs>
      <line x1="44" y1="10" x2="44" y2="21" stroke="#E9D5FF" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="44" cy="9" r="5" fill="#FDE047" />
      <rect x="19" y="21" width="50" height="38" rx="16" fill="url(#facBotBody)" />
      <rect x="26" y="28" width="36" height="24" rx="10" fill="#1E1B4B" />
      <circle cx="37" cy="39" r="3.6" fill="#38BDF8" />
      <circle cx="51" cy="39" r="3.6" fill="#38BDF8" />
      <path d="M39 45.5c2 2.4 8 2.4 10 0" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <rect x="12" y="33" width="7" height="14" rx="3.5" fill="#C4B5FD" />
      <rect x="69" y="33" width="7" height="14" rx="3.5" fill="#C4B5FD" />
      <path d="M27 62c0-4 6-6 17-6s17 2 17 6v14H27V62z" fill="url(#facBotBody)" />
      <path d="M74 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#FDE047" />
    </svg>
  );
}

export default function FacilitiesBudgetView({
  planModules,
  token,
  schoolId,
  schoolName,
  userRole,
  notify,
  facilities,
  reservations,
  transportRoutes,
  documents,
  canOpenCanteen = false,
  canOpenLibrary = false,
  canOpenMove = false,
  canUseAI = false,
  onRefresh,
  onNavigate,
  onOpenAI,
}: FacilitiesBudgetViewProps) {
  const hasFacilities = planModules.includes('M42');
  const hasTransport = planModules.includes('M26');
  const hasDocuments = planModules.includes('M45');

  const [activeSection, setActiveSection] = useState<ActiveSection>(
    hasFacilities ? 'facilities' : hasTransport ? 'transport' : 'documents'
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<'ALL' | 'AVAILABLE' | 'SCHEDULED'>('ALL');
  const [sortBy, setSortBy] = useState<'popular' | 'capacity' | 'name'>('popular');
  const [syncing, setSyncing] = useState(false);

  const [selectedFacility, setSelectedFacility] = useState<FacilityItem | null>(null);
  const [showReserveModal, setShowReserveModal] = useState(false);
  const [reserveForm, setReserveForm] = useState({
    facilityId: facilities[0]?.id || '',
    purpose: '',
    date: new Date().toISOString().slice(0, 10),
    startTime: '08:00',
    endTime: '11:00',
  });
  const [submittingReserve, setSubmittingReserve] = useState(false);
  const [clashError, setClashError] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const canManageAdmin = ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(userRole);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState<FacilityItem | null>(null);
  const [roomForm, setRoomForm] = useState({ name: '', capacity: '40', description: '', isAvailable: true });
  const [submittingRoom, setSubmittingRoom] = useState(false);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [showDocModal, setShowDocModal] = useState(false);
  const [docForm, setDocForm] = useState({ title: '', category: 'OFFICIAL_MEMO' as 'OFFICIAL_MEMO' | 'PROPOSAL' | 'STUDENT_LEAVE_CERT' | 'DECREE' | 'AI_DRAFT', content: '', currentApproverRole: 'SCHOOL_PRINCIPAL' });
  const [submittingDoc, setSubmittingDoc] = useState(false);

  const metrics = useMemo(() => {
    const totalFacilities = facilities.length;
    const totalCapacity = facilities.reduce((s, f) => s + (Number(f.capacity) || 0), 0);
    const activeReservations = reservations.filter(r => !['CANCELLED', 'REJECTED'].includes((r.status || '').toUpperCase()));
    const pendingReservations = reservations.filter(r => (r.status || '').toUpperCase() === 'PENDING').length;
    const pendingDocs = documents.filter(d => ['PENDING', 'IN_REVIEW'].includes((d.status || '').toUpperCase())).length;

    const bookedFacilityIds = new Set(activeReservations.map(r => r.facilityId));
    const usedCapacity = facilities
      .filter(f => bookedFacilityIds.has(f.id))
      .reduce((s, f) => s + (Number(f.capacity) || 0), 0);
    const availableCapacity = Math.max(0, totalCapacity - usedCapacity);
    const utilizationPct = totalCapacity > 0 ? Math.round((usedCapacity / totalCapacity) * 100) : 0;

    return {
      totalFacilities,
      totalCapacity,
      activeReservationCount: activeReservations.length,
      pendingCount: pendingReservations + pendingDocs,
      pendingReservations,
      pendingDocs,
      bookedFacilityIds,
      usedCapacity,
      availableCapacity,
      utilizationPct,
    };
  }, [facilities, reservations, documents]);

  const reservationCountByFacility = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of reservations) {
      if (!['CANCELLED', 'REJECTED'].includes((r.status || '').toUpperCase())) {
        map.set(r.facilityId, (map.get(r.facilityId) || 0) + 1);
      }
    }
    return map;
  }, [reservations]);

  const filteredFacilities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = facilities.filter(f => {
      const count = reservationCountByFacility.get(f.id) || 0;
      const isLimited = f.isAvailable === false || reservations.some(r => r.facilityId === f.id && r.status === 'PENDING');
      if (availabilityFilter === 'AVAILABLE' && isLimited) return false;
      if (availabilityFilter === 'SCHEDULED' && count === 0) return false;
      if (q && !`${f.name} ${f.description || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'capacity') return b.capacity - a.capacity;
      if (sortBy === 'name') return a.name.localeCompare(b.name, 'id');
      const diff = (reservationCountByFacility.get(b.id) || 0) - (reservationCountByFacility.get(a.id) || 0);
      return diff !== 0 ? diff : b.capacity - a.capacity;
    });
  }, [facilities, reservations, reservationCountByFacility, searchQuery, availabilityFilter, sortBy]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await onRefresh();
    } finally {
      setTimeout(() => setSyncing(false), 350);
    }
  };

  const openReserveForFacility = (facilityId?: string) => {
    setClashError(null);
    setReserveForm(prev => ({
      ...prev,
      facilityId: facilityId || prev.facilityId || facilities[0]?.id || '',
    }));
    setSelectedFacility(null);
    setShowReserveModal(true);
  };

  const handleCancelReservation = async (reservationId: string) => {
    setConfirmCancelId(null);
    if (!token) return;
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/facilities/reserve/${reservationId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        notify('Reservasi berhasil dibatalkan.', 'success');
        await onRefresh();
      } else {
        notify('Gagal membatalkan reservasi.', 'error');
      }
    } catch {
      notify('Koneksi server gagal.', 'error');
    }
  };

  const handleReserve = async (e: React.FormEvent) => {
    e.preventDefault();
    setClashError(null);
    if (!token) return;
    setSubmittingReserve(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/facilities/reserve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(reserveForm),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Reservasi fasilitas berhasil disimpan dan disetujui.', 'success');
        setShowReserveModal(false);
        setReserveForm({
          facilityId: facilities[0]?.id || '',
          purpose: '',
          date: new Date().toISOString().slice(0, 10),
          startTime: '08:00',
          endTime: '11:00',
        });
        await onRefresh();
      } else {
        setClashError(data.error?.message || 'Gagal mereservasi fasilitas.');
      }
    } catch {
      notify('Koneksi server gagal.', 'error');
    } finally {
      setSubmittingReserve(false);
    }
  };

  const openRoomModal = (room?: FacilityItem) => {
    setEditingRoom(room || null);
    setRoomForm({
      name: room?.name || '',
      capacity: String(room?.capacity ?? 40),
      description: room?.description || '',
      isAvailable: room ? room.isAvailable !== false : true,
    });
    setSelectedFacility(null);
    setShowRoomModal(true);
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || submittingRoom) return;
    setSubmittingRoom(true);
    try {
      const url = editingRoom
        ? `/api/v1/schools/${encodeURIComponent(schoolId)}/facilities/${encodeURIComponent(editingRoom.id)}`
        : `/api/v1/schools/${encodeURIComponent(schoolId)}/facilities`;
      const res = await fetch(url, {
        method: editingRoom ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: roomForm.name.trim(),
          capacity: Number(roomForm.capacity) || 1,
          description: roomForm.description.trim(),
          isAvailable: roomForm.isAvailable,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(editingRoom ? 'Data ruangan berhasil diperbarui.' : 'Ruangan fasilitas baru berhasil ditambahkan.', 'success');
        setShowRoomModal(false);
        setEditingRoom(null);
        await onRefresh();
      } else {
        notify(data.error?.message || 'Gagal menyimpan ruangan.', 'error');
      }
    } catch {
      notify('Koneksi server gagal.', 'error');
    } finally {
      setSubmittingRoom(false);
    }
  };

  const handleReservationStatus = async (reservationId: string, status: 'APPROVED' | 'REJECTED') => {
    if (!token) return;
    setBusyActionId(reservationId);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/facilities/reserve/${encodeURIComponent(reservationId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(status === 'APPROVED' ? 'Reservasi fasilitas disetujui.' : 'Reservasi fasilitas ditolak.', 'success');
        await onRefresh();
      } else {
        notify(data.error?.message || 'Gagal memperbarui status reservasi.', 'error');
      }
    } catch {
      notify('Koneksi server gagal.', 'error');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleCreateDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || submittingDoc) return;
    setSubmittingDoc(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(docForm),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Dokumen resmi baru berhasil dibuat dengan nomor surat otomatis.', 'success');
        setShowDocModal(false);
        setDocForm({ title: '', category: 'OFFICIAL_MEMO', content: '', currentApproverRole: 'SCHOOL_PRINCIPAL' });
        await onRefresh();
      } else {
        notify(data.error?.message || 'Gagal membuat dokumen resmi.', 'error');
      }
    } catch {
      notify('Koneksi server gagal.', 'error');
    } finally {
      setSubmittingDoc(false);
    }
  };

  const handleDocumentStatus = async (docId: string, status: 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'PUBLISHED') => {
    if (!token) return;
    setBusyActionId(docId);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/documents/${encodeURIComponent(docId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`Status dokumen diperbarui ke ${status}.`, 'success');
        await onRefresh();
      } else {
        notify(data.error?.message || 'Gagal memperbarui status dokumen.', 'error');
      }
    } catch {
      notify('Koneksi server gagal.', 'error');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleExportReportCsv = () => {
    const header = ['Fasilitas', 'Kapasitas', 'Reservasi Aktif', 'Status'];
    const rows = facilities.map(f => {
      const cnt = reservationCountByFacility.get(f.id) || 0;
      return [
        `"${f.name.replace(/"/g, '""')}"`,
        String(f.capacity),
        String(cnt),
        f.isAvailable === false ? 'Terbatas' : 'Tersedia',
      ].join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-sarana-logistik-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Rekap Sarana & Logistik CSV berhasil diunduh.', 'success');
  };

  const donutRadius = 42;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutOffset = donutCircumference * (1 - Math.min(100, Math.max(0, metrics.utilizationPct)) / 100);

  const aiContextPayload = `Analisis Sarana & Logistik ${schoolName || 'Sekolah'}: ${metrics.totalFacilities} fasilitas dengan total kapasitas ${metrics.totalCapacity} orang, tingkat pemanfaatan ${metrics.utilizationPct}% (${metrics.activeReservationCount} reservasi aktif, ${metrics.pendingCount} menunggu persetujuan), ${transportRoutes.length} rute armada transportasi, dan ${documents.length} dokumen tata naskah. Berikan rekomendasi optimasi jadwal ruangan dan kebutuhan logistik sekolah.`;

  return (
    <div className="mx-auto max-w-5xl space-y-3.5 pb-6">
      {/* 1. PURPLE GRADIENT HERO BANNER */}
      <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-r from-[#532ED2] via-[#673DE6] to-[#7B52F4] px-4 py-4 text-white shadow-[0_14px_30px_-14px_rgba(91,53,213,0.55)] sm:px-6 sm:py-5">
        <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-10 left-1/3 h-28 w-28 rounded-full bg-fuchsia-300/15 blur-2xl" />
        <div className="relative flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 shadow-inner sm:flex">
              <Building2 className="h-6 w-6 text-white" />
            </span>
            <div className="min-w-0">
              <div className="mb-1 flex items-center gap-2 sm:hidden">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
                  <Building2 className="h-4 w-4 text-white" />
                </span>
                <span className="truncate text-[11px] font-semibold text-white/90">
                  {schoolName || 'Unit Sekolah'}
                </span>
              </div>
              <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                Sarana &amp; Logistik
              </h1>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-white/90 sm:text-sm">
                Kelola reservasi, peminjaman, transportasi, dan aset sekolah secara terpadu.
              </p>
            </div>
          </div>
          <FacilitiesHeroIllustration />
        </div>
      </section>

      {/* 3. 4-CARD QUICK ACTION & SECTION SWITCHER STRIP */}
      <nav
        aria-label="Menu Sarana dan Logistik"
        className="flex gap-2 overflow-x-auto pb-0.5 sm:grid sm:grid-cols-4 sm:overflow-visible"
      >
        {hasFacilities && (
          <button
            type="button"
            onClick={() => openReserveForFacility()}
            className="flex min-h-[48px] shrink-0 items-center gap-2.5 rounded-2xl border border-indigo-100/90 bg-white px-3.5 py-2 text-left text-xs font-bold text-slate-900 shadow-xs transition hover:border-violet-300 hover:bg-violet-50/50 dark:border-slate-800 dark:bg-[#141c28] dark:text-white cursor-pointer sm:shrink"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
              <CalendarPlus className="h-4 w-4" />
            </span>
            <span className="leading-tight whitespace-nowrap sm:whitespace-normal">Reservasi Fasilitas</span>
          </button>
        )}

        {hasFacilities && (
          <button
            type="button"
            onClick={() => setActiveSection('facilities')}
            aria-current={activeSection === 'facilities' ? 'page' : undefined}
            className={`flex min-h-[48px] shrink-0 items-center gap-2.5 rounded-2xl px-3.5 py-2 text-left text-xs font-bold shadow-xs transition cursor-pointer sm:shrink ${
              activeSection === 'facilities'
                ? 'border border-violet-300 bg-violet-50/90 text-violet-900 dark:border-violet-700 dark:bg-violet-950/60 dark:text-violet-200'
                : 'border border-indigo-100/90 bg-white text-slate-900 hover:bg-indigo-50/60 dark:border-slate-800 dark:bg-[#141c28] dark:text-white'
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
              <Box className="h-4 w-4" />
            </span>
            <span className="leading-tight whitespace-nowrap sm:whitespace-normal">Peminjaman Fasilitas</span>
          </button>
        )}

        {hasTransport && (
          <button
            type="button"
            onClick={() => setActiveSection('transport')}
            aria-current={activeSection === 'transport' ? 'page' : undefined}
            className={`flex min-h-[48px] shrink-0 items-center gap-2.5 rounded-2xl px-3.5 py-2 text-left text-xs font-bold shadow-xs transition cursor-pointer sm:shrink ${
              activeSection === 'transport'
                ? 'border border-violet-300 bg-violet-50/90 text-violet-900 dark:border-violet-700 dark:bg-violet-950/60 dark:text-violet-200'
                : 'border border-indigo-100/90 bg-white text-slate-900 hover:bg-indigo-50/60 dark:border-slate-800 dark:bg-[#141c28] dark:text-white'
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300">
              <Bus className="h-4 w-4" />
            </span>
            <span className="leading-tight whitespace-nowrap sm:whitespace-normal">Transportasi</span>
          </button>
        )}

        {hasDocuments && (
          <button
            type="button"
            onClick={() => setActiveSection('documents')}
            aria-current={activeSection === 'documents' ? 'page' : undefined}
            className={`flex min-h-[48px] shrink-0 items-center gap-2.5 rounded-2xl px-3.5 py-2 text-left text-xs font-bold shadow-xs transition cursor-pointer sm:shrink ${
              activeSection === 'documents'
                ? 'border border-violet-300 bg-violet-50/90 text-violet-900 dark:border-violet-700 dark:bg-violet-950/60 dark:text-violet-200'
                : 'border border-indigo-100/90 bg-white text-slate-900 hover:bg-indigo-50/60 dark:border-slate-800 dark:bg-[#141c28] dark:text-white'
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300">
              <FileCheck2 className="h-4 w-4" />
            </span>
            <span className="leading-tight whitespace-nowrap sm:whitespace-normal">Dokumen &amp; Persetujuan</span>
          </button>
        )}
      </nav>

      {/* 4. TWO-COLUMN EXECUTIVE SUMMARY: RINGKASAN FASILITAS + TINGKAT PEMANFAATAN */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* Left: Ringkasan Fasilitas */}
        <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Ringkasan Fasilitas
              </h2>
            </div>
            <button
              type="button"
              onClick={handleSync}
              aria-label="Sinkronisasi data fasilitas"
              className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-indigo-100 bg-indigo-50/50 px-2.5 py-1 text-[11px] font-bold text-violet-800 hover:bg-indigo-100/70 dark:border-slate-700 dark:bg-slate-800 dark:text-violet-300 cursor-pointer"
            >
              <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
              <span>Sinkron</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setActiveSection('facilities')}
              className="flex items-center gap-2.5 rounded-2xl bg-[#F5F3FF] p-3 text-left transition hover:brightness-98 dark:bg-slate-900/70 cursor-pointer"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
                <Layers className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-base font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {metrics.totalFacilities}
                </p>
                <p className="truncate text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Fasilitas
                </p>
              </div>
            </button>

            <div className="flex items-center gap-2.5 rounded-2xl bg-[#EFFCF5] p-3 dark:bg-slate-900/70">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                <Users className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-base font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {metrics.totalCapacity.toLocaleString('id-ID')}
                </p>
                <p className="truncate text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Total Kapasitas
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveSection('schedule')}
              className="flex items-center gap-2.5 rounded-2xl bg-[#FFF9EB] p-3 text-left transition hover:brightness-98 dark:bg-slate-900/70 cursor-pointer"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
                <Calendar className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-base font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {metrics.activeReservationCount}
                </p>
                <p className="truncate text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Reservasi Aktif
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection(metrics.pendingReservations > 0 ? 'schedule' : 'documents')}
              className="flex items-center gap-2.5 rounded-2xl bg-[#FFF5EB] p-3 text-left transition hover:brightness-98 dark:bg-slate-900/70 cursor-pointer"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300">
                <Hourglass className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-base font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {metrics.pendingCount}
                </p>
                <p className="truncate text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Menunggu Persetujuan
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* Right: Tingkat Pemanfaatan */}
        <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="mb-3 flex items-center gap-2">
            <BarChart3 className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Tingkat Pemanfaatan
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
              <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90" aria-hidden="true">
                <defs>
                  <linearGradient id="facDonutGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#5B35D5" />
                    <stop offset="100%" stopColor="#8B5CF6" />
                  </linearGradient>
                </defs>
                <circle
                  cx="56"
                  cy="56"
                  r={donutRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="13"
                  className="text-indigo-100 dark:text-slate-800"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={donutRadius}
                  fill="none"
                  stroke="url(#facDonutGrad)"
                  strokeWidth="13"
                  strokeLinecap="round"
                  strokeDasharray={donutCircumference}
                  strokeDashoffset={donutOffset}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {metrics.utilizationPct}%
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-violet-600" />
                  Terpakai
                </span>
                <span className="font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {metrics.usedCapacity.toLocaleString('id-ID')} orang
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-indigo-200 dark:bg-slate-600" />
                  Tersedia
                </span>
                <span className="font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {metrics.availableCapacity.toLocaleString('id-ID')} orang
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection('report')}
                className="inline-flex min-h-[36px] w-full items-center justify-center gap-1 rounded-full bg-violet-100/90 px-3.5 py-1.5 text-xs font-extrabold text-violet-800 transition hover:bg-violet-200/80 dark:bg-violet-950/70 dark:text-violet-300 cursor-pointer"
              >
                <span>Detail Pemanfaatan</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* 5A. MAIN VIEW: DAFTAR FASILITAS */}
      {activeSection === 'facilities' && (
        <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
              <h2 className="text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
                Daftar Fasilitas
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Cari fasilitas"
                onClick={() => setSearchOpen(v => !v)}
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
                  searchOpen || searchQuery
                    ? 'border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                    : 'border-indigo-100 bg-white text-slate-700 hover:bg-indigo-50/70 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                <Search className="h-4 w-4" />
              </button>

              <button
                type="button"
                aria-label="Filter ketersediaan fasilitas"
                onClick={() =>
                  setAvailabilityFilter(prev =>
                    prev === 'ALL' ? 'AVAILABLE' : prev === 'AVAILABLE' ? 'SCHEDULED' : 'ALL'
                  )
                }
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
                  availabilityFilter !== 'ALL'
                    ? 'border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                    : 'border-indigo-100 bg-white text-slate-700 hover:bg-indigo-50/70 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>

              <select
                aria-label="Urutkan fasilitas"
                value={sortBy}
                onChange={e => setSortBy(e.target.value as 'popular' | 'capacity' | 'name')}
                className="min-h-[36px] rounded-full border border-indigo-100 bg-white px-3 py-1 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
              >
                <option value="popular">Urutkan: Terpopuler</option>
                <option value="capacity">Urutkan: Kapasitas</option>
                <option value="name">Urutkan: Nama A–Z</option>
              </select>

              {canManageAdmin && (
                <button
                  type="button"
                  onClick={() => openRoomModal()}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-gradient-to-r from-[#5B35D5] to-[#7448EE] px-3 py-1.5 text-xs font-bold text-white shadow-xs cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Ruang</span>
                </button>
              )}
            </div>
          </div>

          {(searchOpen || availabilityFilter !== 'ALL') && (
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              {searchOpen && (
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    aria-label="Kata kunci fasilitas"
                    placeholder="Cari nama ruangan atau perlengkapan..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-indigo-100 bg-slate-50/70 pl-9 pr-3 text-xs font-medium text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              )}
              {availabilityFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setAvailabilityFilter('ALL')}
                  className="inline-flex min-h-[34px] items-center gap-1 self-start rounded-xl bg-violet-100 px-3 py-1 text-[11px] font-bold text-violet-800 dark:bg-violet-950/70 dark:text-violet-300 cursor-pointer"
                >
                  <span>
                    Filter: {availabilityFilter === 'AVAILABLE' ? 'Tersedia Penuh' : 'Ada Jadwal Aktif'}
                  </span>
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          )}

          <div className="divide-y divide-indigo-50 dark:divide-slate-800">
            {filteredFacilities.map(fac => {
              const hasPending = reservations.some(r => r.facilityId === fac.id && (r.status || '').toUpperCase() === 'PENDING');
              const isLimited = fac.isAvailable === false || hasPending;
              return (
                <button
                  key={fac.id}
                  type="button"
                  onClick={() => setSelectedFacility(fac)}
                  className="flex w-full flex-col gap-2.5 py-3 text-left transition hover:bg-indigo-50/40 sm:flex-row sm:items-center sm:gap-3.5 dark:hover:bg-slate-800/40 rounded-xl px-1 -mx-1 cursor-pointer"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <FacilityThumbnailSvg name={fac.name} />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-xs font-extrabold leading-snug text-slate-900 sm:text-sm dark:text-white">
                        {fac.name}
                      </h3>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                        {fac.description || 'Fasilitas operasional terpadu sekolah.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pl-[108px] sm:shrink-0 sm:pl-0">
                    <div className="flex items-center gap-1.5 rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-slate-900">
                      <Users className="h-3.5 w-3.5 text-slate-500" />
                      <div className="leading-tight">
                        <span className="block text-[9px] font-semibold text-slate-500">Kapasitas</span>
                        <span className="text-[11px] font-extrabold tabular-nums text-slate-900 dark:text-white">
                          {fac.capacity} orang
                        </span>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        isLimited
                          ? 'bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900'
                      }`}
                    >
                      {isLimited ? 'Terbatas' : 'Tersedia'}
                    </span>

                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </div>
                </button>
              );
            })}
            {filteredFacilities.length === 0 && (
              <p className="py-6 text-center text-xs font-semibold text-slate-500">
                Tidak ada fasilitas yang cocok dengan pencarian Anda.
              </p>
            )}
          </div>
        </section>
      )}

      {/* 5B. VIEW: JADWAL PENGGUNAAN & RESERVASI */}
      {activeSection === 'schedule' && (
        <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
                Jadwal Penggunaan &amp; Reservasi Fasilitas
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Dilengkapi deteksi bentrok ruangan secara otomatis.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveSection('facilities')}
                className="min-h-[36px] rounded-xl border border-indigo-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-indigo-50/70 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Daftar Fasilitas
              </button>
              <button
                type="button"
                onClick={() => openReserveForFacility()}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-gradient-to-r from-[#5B35D5] to-[#7448EE] px-3 py-1.5 text-xs font-bold text-white shadow-xs cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Buat Reservasi</span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-indigo-50 dark:divide-slate-800">
            {reservations.map(res => {
              const fac = facilities.find(f => f.id === res.facilityId);
              const st = statusBadgeMeta(res.status);
              return (
                <div
                  key={res.id}
                  className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                      {fac?.name || 'Fasilitas Kampus'}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      {res.purpose}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-violet-600" />
                        {res.date}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums text-violet-700 dark:text-violet-400">
                        <Clock className="h-3.5 w-3.5" />
                        {res.startTime} – {res.endTime} WIB
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${st.cls}`}>
                      {st.label}
                    </span>
                    {canManageAdmin && (res.status || '').toUpperCase() === 'PENDING' && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busyActionId === res.id}
                          onClick={() => void handleReservationStatus(res.id, 'APPROVED')}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                        >
                          Setujui
                        </button>
                        <button
                          type="button"
                          disabled={busyActionId === res.id}
                          onClick={() => void handleReservationStatus(res.id, 'REJECTED')}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                        >
                          Tolak
                        </button>
                      </div>
                    )}
                    {confirmCancelId === res.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCancelReservation(res.id)}
                          className="min-h-[32px] rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                        >
                          Ya, Batalkan
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(null)}
                          className="min-h-[32px] rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmCancelId(res.id)}
                        aria-label={`Batalkan reservasi ${res.purpose}`}
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {reservations.length === 0 && (
              <p className="py-6 text-center text-xs font-semibold text-slate-500">
                Belum ada jadwal reservasi ruangan tercatat.
              </p>
            )}
          </div>
        </section>
      )}

      {/* 5C. VIEW: TRANSPORTASI */}
      {activeSection === 'transport' && (
        <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bus className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
              <h2 className="text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
                Manajemen Rute &amp; Armada Transportasi
              </h2>
            </div>
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
              {transportRoutes.length} Armada Aktif
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {transportRoutes.map(route => {
              const occ = route.capacity > 0 ? Math.round((route.activePassengers / route.capacity) * 100) : 0;
              return (
                <div
                  key={route.id}
                  className="rounded-2xl border border-indigo-100/90 bg-[#FAF9FF] p-3.5 space-y-2.5 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {route.routeName}
                      </p>
                      <p className="mt-0.5 text-[11px] font-bold text-violet-700 dark:text-violet-400">
                        {route.busNumber}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {occ}% Terisi
                    </span>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#5B35D5] to-[#8B5CF6]"
                      style={{ width: `${Math.min(100, occ)}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Phone className="h-3 w-3 text-slate-400" />
                      {route.driverName} · {route.driverPhone}
                    </span>
                    <span className="font-extrabold tabular-nums text-slate-900 dark:text-white">
                      {route.activePassengers} / {route.capacity} siswa
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 5D. VIEW: DOKUMEN & PERSETUJUAN */}
      {activeSection === 'documents' && (
        <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
                Tata Naskah Dinas &amp; Persetujuan Digital
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Penomoran surat otomatis dan pelacakan alur persetujuan sekolah.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
                {documents.length} Dokumen
              </span>
              {canManageAdmin && (
                <button
                  type="button"
                  onClick={() => setShowDocModal(true)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-gradient-to-r from-[#5B35D5] to-[#7448EE] px-3 py-1.5 text-xs font-bold text-white shadow-xs cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Buat Dokumen
                </button>
              )}
            </div>
          </div>

          <div className="divide-y divide-indigo-50 dark:divide-slate-800">
            {documents.map(doc => {
              const st = statusBadgeMeta(doc.status);
              const upper = (doc.status || 'DRAFT').toUpperCase();
              return (
                <div
                  key={doc.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
                        {docCategoryLabel(doc.category)}
                      </span>
                      <span className="text-[11px] font-semibold tabular-nums text-slate-500">
                        {doc.referenceNumber}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                      {doc.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      Penyetuju: <strong className="text-slate-700 dark:text-slate-200">{approverRoleLabel(doc.currentApproverRole)}</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${st.cls}`}>
                      {st.label}
                    </span>
                    {canManageAdmin && upper === 'DRAFT' && (
                      <button
                        type="button"
                        disabled={busyActionId === doc.id}
                        onClick={() => void handleDocumentStatus(doc.id, 'IN_REVIEW')}
                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100 disabled:opacity-50 cursor-pointer"
                      >
                        Ajukan Review
                      </button>
                    )}
                    {canManageAdmin && (upper === 'IN_REVIEW' || upper === 'PENDING') && (
                      <>
                        <button
                          type="button"
                          disabled={busyActionId === doc.id}
                          onClick={() => void handleDocumentStatus(doc.id, 'APPROVED')}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                        >
                          Setujui
                        </button>
                        <button
                          type="button"
                          disabled={busyActionId === doc.id}
                          onClick={() => void handleDocumentStatus(doc.id, 'REJECTED')}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                        >
                          Tolak
                        </button>
                      </>
                    )}
                    {canManageAdmin && upper === 'APPROVED' && (
                      <button
                        type="button"
                        disabled={busyActionId === doc.id}
                        onClick={() => void handleDocumentStatus(doc.id, 'PUBLISHED')}
                        className="rounded-lg bg-[#5B35D5] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#4B21C2] disabled:opacity-50 cursor-pointer"
                      >
                        Terbitkan
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 5E. VIEW: LAPORAN & REKAP */}
      {activeSection === 'report' && (
        <section className="space-y-3 rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
                Laporan &amp; Rekap Pemanfaatan Sarana
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ringkasan kapasitas, frekuensi peminjaman, dan kesiapan logistik sekolah.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveSection('facilities')}
                className="min-h-[38px] rounded-xl border border-indigo-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-indigo-50/70 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={handleExportReportCsv}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B35D5] to-[#7448EE] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh CSV</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-indigo-100 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-indigo-50/70 text-[11px] font-bold text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
                <tr>
                  <th className="px-3 py-2.5">Fasilitas</th>
                  <th className="px-3 py-2.5 text-right">Kapasitas</th>
                  <th className="px-3 py-2.5 text-right">Reservasi</th>
                  <th className="px-3 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-50 dark:divide-slate-800">
                {facilities.map(f => {
                  const cnt = reservationCountByFacility.get(f.id) || 0;
                  return (
                    <tr key={f.id}>
                      <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-white">{f.name}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-300">{f.capacity} orang</td>
                      <td className="px-3 py-2.5 text-right font-bold tabular-nums text-violet-700 dark:text-violet-400">{cnt}</td>
                      <td className="px-3 py-2.5 text-right">
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {f.isAvailable === false ? 'Terbatas' : 'Tersedia'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 6. TWO BOTTOM QUICK-ACCESS CARDS (JADWAL PENGGUNAAN & LAPORAN REKAP) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setActiveSection('schedule')}
          className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-100/90 bg-white p-3.5 text-left shadow-xs transition hover:border-violet-300 hover:bg-indigo-50/30 dark:border-slate-800 dark:bg-[#141c28] cursor-pointer"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
              <CalendarPlus className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                Jadwal Penggunaan &amp; Reservasi
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                Lihat agenda, reservasi, dan kebutuhan fasilitas.
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('report')}
          className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-100/90 bg-white p-3.5 text-left shadow-xs transition hover:border-violet-300 hover:bg-indigo-50/30 dark:border-slate-800 dark:bg-[#141c28] cursor-pointer"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
              <FileText className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                Laporan &amp; Rekap
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                Pemanfaatan, peminjaman, dan logistik.
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
        </button>
      </div>

      {/* 7. BOTTOM PURPLE EDUMORA AI CTA BANNER */}
      {canUseAI && onOpenAI && (
        <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-r from-[#532ED2] via-[#6B3EE8] to-[#865AF7] px-4 py-4 text-white shadow-[0_12px_28px_-12px_rgba(91,53,213,0.55)] sm:px-6">
          <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/15 blur-2xl" />
          <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <EdumoraAiBotSvg />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-base font-extrabold tracking-tight sm:text-lg">
                    Edumora AI
                  </h2>
                  <Sparkles className="h-4 w-4 text-amber-300" />
                </div>
                <p className="mt-0.5 max-w-md text-xs leading-relaxed text-white/90">
                  Rekomendasi pemanfaatan fasilitas, optimasi jadwal, dan perencanaan kebutuhan logistik.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenAI(aiContextPayload)}
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-5 py-2 text-xs font-extrabold text-[#4E2BC9] shadow-sm transition hover:bg-indigo-50 cursor-pointer"
            >
              <span>Coba Sekarang</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* MODAL: DETAIL FASILITAS & QUICK BOOK */}
      {selectedFacility && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Detail fasilitas sekolah"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-start justify-between gap-3 border-b border-indigo-50 pb-3 dark:border-slate-800">
              <div className="flex min-w-0 items-start gap-3">
                <FacilityThumbnailSvg name={selectedFacility.name} />
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {selectedFacility.name}
                  </h3>
                  <p className="mt-1 inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2 py-0.5 text-[11px] font-bold text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
                    <Users className="h-3 w-3" />
                    Kapasitas {selectedFacility.capacity} orang
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup detail fasilitas"
                onClick={() => setSelectedFacility(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3.5 space-y-3">
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {selectedFacility.description || 'Fasilitas kampus siap digunakan sesuai jadwal yang disetujui.'}
              </p>

              <div className="rounded-2xl bg-[#F5F3FF] p-3 dark:bg-slate-900">
                <p className="mb-2 text-[11px] font-extrabold text-violet-900 dark:text-violet-300">
                  Jadwal Terdaftar
                </p>
                {reservations.filter(r => r.facilityId === selectedFacility.id).length === 0 ? (
                  <p className="text-xs text-slate-500">Belum ada reservasi aktif pada fasilitas ini.</p>
                ) : (
                  <div className="space-y-2">
                    {reservations
                      .filter(r => r.facilityId === selectedFacility.id)
                      .map(r => (
                        <div key={r.id} className="flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-900 dark:text-white">{r.purpose}</p>
                            <p className="text-[11px] text-slate-500">
                              {r.date} · {r.startTime}–{r.endTime} WIB
                            </p>
                          </div>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${statusBadgeMeta(r.status).cls}`}>
                            {statusBadgeMeta(r.status).label}
                          </span>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {canManageAdmin && (
                  <button
                    type="button"
                    onClick={() => openRoomModal(selectedFacility)}
                    className="min-h-[42px] rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-800 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200 cursor-pointer"
                  >
                    Edit Ruang
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedFacility(null)}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => openReserveForFacility(selectedFacility.id)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B35D5] to-[#7448EE] px-4 py-2 text-xs font-bold text-white shadow-sm cursor-pointer"
                >
                  <CalendarPlus className="h-4 w-4" />
                  <span>Reservasi Ruangan</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: RESERVASI FASILITAS */}
      {showReserveModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Form reservasi fasilitas"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                <CalendarPlus className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
                <span>Reservasi Fasilitas Kampus</span>
              </h3>
              <button
                type="button"
                aria-label="Tutup form reservasi"
                onClick={() => setShowReserveModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {clashError && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <div>
                  <p className="font-bold">Tabrakan Jadwal Terdeteksi</p>
                  <p>{clashError}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleReserve} className="mt-4 space-y-3">
              <div>
                <label htmlFor="res-facility" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Pilih Fasilitas
                </label>
                <select
                  id="res-facility"
                  value={reserveForm.facilityId}
                  onChange={e => setReserveForm({ ...reserveForm, facilityId: e.target.value })}
                  className="min-h-[42px] w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {facilities.map(f => (
                    <option key={f.id} value={f.id}>
                      {f.name} (Kapasitas: {f.capacity})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="res-purpose" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Nama Agenda / Keperluan
                </label>
                <input
                  id="res-purpose"
                  type="text"
                  required
                  placeholder="Contoh: Latihan Persiapan Lomba Paduan Suara"
                  value={reserveForm.purpose}
                  onChange={e => setReserveForm({ ...reserveForm, purpose: e.target.value })}
                  className="min-h-[42px] w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 text-xs font-medium text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="res-date" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Tanggal
                </label>
                <input
                  id="res-date"
                  type="date"
                  required
                  value={reserveForm.date}
                  onChange={e => setReserveForm({ ...reserveForm, date: e.target.value })}
                  className="min-h-[42px] w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 text-xs font-semibold tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="res-start" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Jam Mulai
                  </label>
                  <input
                    id="res-start"
                    type="time"
                    required
                    value={reserveForm.startTime}
                    onChange={e => setReserveForm({ ...reserveForm, startTime: e.target.value })}
                    className="min-h-[42px] w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 text-xs font-semibold tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="res-end" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Jam Selesai
                  </label>
                  <input
                    id="res-end"
                    type="time"
                    required
                    value={reserveForm.endTime}
                    onChange={e => setReserveForm({ ...reserveForm, endTime: e.target.value })}
                    className="min-h-[42px] w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 text-xs font-semibold tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReserveModal(false)}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingReserve}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B35D5] to-[#7448EE] px-4 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{submittingReserve ? 'Memvalidasi…' : 'Simpan Reservasi'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH / EDIT RUANGAN FASILITAS (M42) */}
      {showRoomModal && (
        <div role="dialog" aria-modal="true" aria-label={editingRoom ? 'Edit Ruangan' : 'Tambah Ruangan'} className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {editingRoom ? 'Edit Ruang Fasilitas' : 'Tambah Ruang Fasilitas Baru'}
              </h3>
              <button type="button" onClick={() => setShowRoomModal(false)} className="rounded-lg p-1 text-slate-500 cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleSaveRoom} className="mt-3 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold">Nama Ruangan *</label>
                <input required minLength={2} maxLength={120} value={roomForm.name} onChange={e => setRoomForm(f => ({ ...f, name: e.target.value }))} placeholder="Contoh: Lab Komputer 2" className="w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block font-bold">Kapasitas (Orang) *</label>
                  <input required type="number" min={1} max={10000} value={roomForm.capacity} onChange={e => setRoomForm(f => ({ ...f, capacity: e.target.value }))} className="w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 rounded-xl border border-indigo-100 bg-slate-50 px-3 py-2.5 w-full dark:border-slate-700 dark:bg-slate-900">
                    <input type="checkbox" checked={roomForm.isAvailable} onChange={e => setRoomForm(f => ({ ...f, isAvailable: e.target.checked }))} />
                    <span className="font-bold">Tersedia dipakai</span>
                  </label>
                </div>
              </div>
              <div>
                <label className="mb-1 block font-bold">Deskripsi / Perlengkapan</label>
                <textarea rows={2} value={roomForm.description} onChange={e => setRoomForm(f => ({ ...f, description: e.target.value }))} placeholder="Proyektor, AC, 36 PC..." className="w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowRoomModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-bold cursor-pointer">Batal</button>
                <button type="submit" disabled={submittingRoom} className="rounded-xl bg-[#5B35D5] px-4 py-2 font-bold text-white disabled:opacity-50 cursor-pointer">{submittingRoom ? 'Menyimpan…' : 'Simpan Ruang'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: BUAT DOKUMEN RESMI (M45) */}
      {showDocModal && (
        <div role="dialog" aria-modal="true" aria-label="Buat Dokumen Resmi" className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Buat Naskah Dinas / Dokumen Resmi (M45)</h3>
              <button type="button" onClick={() => setShowDocModal(false)} className="rounded-lg p-1 text-slate-500 cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreateDocument} className="mt-3 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold">Judul Dokumen *</label>
                <input required minLength={3} maxLength={200} value={docForm.title} onChange={e => setDocForm(f => ({ ...f, title: e.target.value }))} placeholder="Contoh: Surat Edaran Pembagian Rapor Semester" className="w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
              </div>
              <div>
                <label className="mb-1 block font-bold">Kategori</label>
                <select value={docForm.category} onChange={e => setDocForm(f => ({ ...f, category: e.target.value as any }))} className="w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900 dark:text-white">
                  <option value="OFFICIAL_MEMO">Surat Edaran / Memo Dinas</option>
                  <option value="PROPOSAL">Proposal Kegiatan</option>
                  <option value="STUDENT_LEAVE_CERT">Surat Keterangan Siswa</option>
                  <option value="DECREE">Surat Keputusan (SK)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold">Isi Naskah *</label>
                <textarea required minLength={5} rows={4} value={docForm.content} onChange={e => setDocForm(f => ({ ...f, content: e.target.value }))} placeholder="Tuliskan isi surat atau keputusan resmi..." className="w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowDocModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-bold cursor-pointer">Batal</button>
                <button type="submit" disabled={submittingDoc} className="rounded-xl bg-[#5B35D5] px-4 py-2 font-bold text-white disabled:opacity-50 cursor-pointer">{submittingDoc ? 'Menyimpan…' : 'Simpan Draft'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
