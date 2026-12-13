import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  Layout,
  Link2,
  List,
  Lock,
  Megaphone,
  Monitor,
  Plus,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { TabId } from '../app/navigation.ts';

export interface SchoolWebsitePageItem {
  id: string;
  title: string;
  slug: string;
  summary: string;
  sectionType: 'HOME' | 'PROFILE' | 'INFO' | 'GALLERY' | 'ADMISSIONS' | 'CONTACT' | 'CUSTOM';
  isVisible: boolean;
  updatedAt: string;
}

export interface SchoolWebsiteIntegrationsItem {
  ppdb: boolean;
  announcements: boolean;
  statistics: boolean;
  events: boolean;
}

export interface SchoolWebsiteActivityItem {
  id: string;
  action: string;
  actor: string;
  timestamp: string;
  details?: Record<string, unknown>;
}

export interface SchoolWebsiteData {
  id: string;
  domain: string;
  publicUrl?: string;
  theme: 'MODERN' | 'FORMAL' | 'MINIMALIST';
  siteTitle: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutText: string;
  contactPhone: string;
  contactEmail: string;
  seoDescription?: string;
  navItems?: string[];
  integrations?: SchoolWebsiteIntegrationsItem;
  pages?: SchoolWebsitePageItem[];
  publishedVersion: number;
  isPublished: boolean;
  updatedAt?: string;
  summary?: {
    announcementsCount: number;
    eventsCount: number;
    studentsCount: number;
    openAdmissionPeriods: number;
    recentActivities: SchoolWebsiteActivityItem[];
  };
}

export interface SchoolWebsiteBuilderViewProps {
  token: string;
  schoolId: string;
  schoolName: string;
  role: string;
  website: SchoolWebsiteData | null;
  activeStudentsCount: number;
  announcementsCount: number;
  canAccessAnalytics?: boolean;
  canAccessAccreditation?: boolean;
  canAccessMedia?: boolean;
  canAccessAnnouncements?: boolean;
  canAccessAudit?: boolean;
  canUseAI?: boolean;
  onUpdateWebsite: (next: SchoolWebsiteData) => void;
  onReloadSchool: () => Promise<void> | void;
  onNavigate: (tab: TabId) => void;
  onOpenAI: (context: string) => void;
  onOpenDomainSettings?: () => void;
  notify: (msg: string, type?: 'success' | 'error') => void;
}

type SettingsTab = 'nav' | 'integrations' | 'seo' | 'domain';

const ALL_NAV_CANDIDATES = [
  'Beranda',
  'Profil',
  'Informasi',
  'PPDB',
  'Galeri',
  'Agenda',
  'Kontak',
];

function themeLabel(theme: SchoolWebsiteData['theme']): string {
  if (theme === 'FORMAL') return 'Formal Akademik';
  if (theme === 'MINIMALIST') return 'Minimalis';
  return 'Modern';
}

function formatRelativeTimeId(iso?: string): string {
  if (!iso) return 'Baru diperbarui';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Terbaru';
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const timeStr = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return `Hari ini, ${timeStr}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate();
  if (isYesterday) return `Kemarin, ${timeStr}`;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function describeActivity(act: SchoolWebsiteActivityItem): { title: string; tone: 'purple' | 'emerald' | 'sky' | 'indigo' } {
  const details = act.details || {};
  switch (act.action) {
    case 'WEBSITE_CONFIG_UPDATED':
      return {
        title: `Memperbarui konfigurasi website (v${details.version ?? ''})`.trim(),
        tone: 'purple',
      };
    case 'WEBSITE_PAGE_CREATED':
      return {
        title: `Menambahkan halaman ${String(details.title || 'baru')}`,
        tone: 'emerald',
      };
    case 'WEBSITE_PAGE_DELETED':
      return {
        title: `Menghapus halaman ${String(details.title || 'website')}`,
        tone: 'indigo',
      };
    case 'ANNOUNCEMENT_CREATED':
      return {
        title: 'Menambahkan pengumuman sekolah terbaru',
        tone: 'emerald',
      };
    case 'EVENT_CREATED':
      return {
        title: 'Mempublikasikan agenda kegiatan sekolah',
        tone: 'sky',
      };
    case 'DOMAIN_CLAIM_DELETED':
      return {
        title: `Memperbarui domain ${String(details.domain || 'sekolah')}`,
        tone: 'indigo',
      };
    default:
      return {
        title: `Pembaruan konten oleh ${act.actor || 'Admin Sekolah'}`,
        tone: 'purple',
      };
  }
}

/* Bespoke Inline SVG Illustrations (No external image URLs) */
const WebsiteBuilderHeroIllustration: React.FC = () => (
  <svg
    viewBox="0 0 220 118"
    className="w-36 sm:w-44 md:w-52 h-auto shrink-0 select-none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="wbLapScreen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#EEF2FF" />
      </linearGradient>
      <linearGradient id="wbSchoolWall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FEF3C7" />
        <stop offset="100%" stopColor="#FDE68A" />
      </linearGradient>
      <linearGradient id="wbRoof" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FB923C" />
        <stop offset="100%" stopColor="#EA580C" />
      </linearGradient>
    </defs>
    {/* Soft clouds */}
    <ellipse cx="48" cy="24" rx="20" ry="8" fill="#FFFFFF" fillOpacity="0.16" />
    <ellipse cx="184" cy="22" rx="18" ry="7" fill="#FFFFFF" fillOpacity="0.14" />
    {/* Laptop Frame */}
    <rect x="24" y="24" width="102" height="68" rx="9" fill="#C4B5FD" />
    <rect x="29" y="29" width="92" height="58" rx="6" fill="url(#wbLapScreen)" />
    {/* Laptop Top Bar */}
    <rect x="29" y="29" width="92" height="11" rx="4" fill="#6D41F7" />
    <circle cx="36" cy="34.5" r="1.8" fill="#FDE047" />
    <circle cx="42" cy="34.5" r="1.8" fill="#4ADE80" />
    <circle cx="48" cy="34.5" r="1.8" fill="#FB7185" />
    {/* Mini Page Blocks inside Laptop */}
    <rect x="35" y="45" width="38" height="24" rx="4" fill="#93C5FD" />
    <path d="M35 65 L47 54 L56 61 L63 55 L73 69 L35 69 Z" fill="#3B82F6" />
    <circle cx="45" cy="51" r="3" fill="#FEF08A" />
    <rect x="78" y="46" width="36" height="5" rx="2.5" fill="#A5B4FC" />
    <rect x="78" y="55" width="32" height="4" rx="2" fill="#CBD5E1" />
    <rect x="78" y="63" width="24" height="4" rx="2" fill="#CBD5E1" />
    <rect x="35" y="74" width="79" height="7" rx="3.5" fill="#E0E7FF" />
    {/* Laptop Base */}
    <path d="M12 92 H136 L130 100 H18 Z" fill="#DDD6FE" />
    <rect x="61" y="92" width="26" height="3.5" rx="1.75" fill="#8B5CF6" />
    {/* School Building */}
    <rect x="130" y="56" width="64" height="46" rx="4" fill="url(#wbSchoolWall)" />
    <path d="M124 58 L162 34 L200 58 Z" fill="url(#wbRoof)" />
    {/* Flag */}
    <line x1="162" y1="21" x2="162" y2="35" stroke="#F8FAFC" strokeWidth="2" />
    <path d="M162 22 L175 25 L162 29 Z" fill="#F97316" />
    {/* Clock & Door */}
    <circle cx="162" cy="50" r="5" fill="#FFFFFF" stroke="#EA580C" strokeWidth="1.5" />
    <path d="M162 47.5 V50 L164 51" stroke="#4F46E5" strokeWidth="1.3" fill="none" strokeLinecap="round" />
    <rect x="155" y="79" width="14" height="23" rx="3" fill="#6366F1" />
    <rect x="136" y="65" width="11" height="10" rx="2" fill="#38BDF8" />
    <rect x="177" y="65" width="11" height="10" rx="2" fill="#38BDF8" />
    <rect x="136" y="81" width="11" height="10" rx="2" fill="#38BDF8" />
    <rect x="177" y="81" width="11" height="10" rx="2" fill="#38BDF8" />
    {/* Greenery */}
    <circle cx="122" cy="96" r="10" fill="#4ADE80" />
    <circle cx="198" cy="94" r="11" fill="#22C55E" />
    <circle cx="206" cy="100" r="8" fill="#86EFAC" />
    <circle cx="20" cy="98" r="8" fill="#4ADE80" />
  </svg>
);

const SchoolCampusPreviewSvg: React.FC<{ theme: SchoolWebsiteData['theme'] }> = ({ theme }) => {
  const skyTop = theme === 'FORMAL' ? '#1E3A8A' : theme === 'MINIMALIST' ? '#64748B' : '#38BDF8';
  const skyBot = theme === 'FORMAL' ? '#60A5FA' : theme === 'MINIMALIST' ? '#CBD5E1' : '#BAE6FD';
  return (
    <svg viewBox="0 0 420 190" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="campusSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="100%" stopColor={skyBot} />
        </linearGradient>
        <linearGradient id="campusLawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
      </defs>
      <rect width="420" height="190" fill="url(#campusSky)" />
      {/* Clouds */}
      <ellipse cx="75" cy="36" rx="34" ry="11" fill="#FFFFFF" fillOpacity="0.65" />
      <ellipse cx="340" cy="30" rx="38" ry="12" fill="#FFFFFF" fillOpacity="0.6" />
      {/* Sun */}
      <circle cx="215" cy="28" r="14" fill="#FEF08A" fillOpacity="0.85" />
      {/* Lawn */}
      <path d="M0 135 Q210 120 420 135 L420 190 L0 190 Z" fill="url(#campusLawn)" />
      {/* Walkway */}
      <path d="M192 140 L228 140 L256 190 L164 190 Z" fill="#E2E8F0" />
      {/* Main School Building */}
      <rect x="86" y="78" width="248" height="66" rx="4" fill="#FEF3C7" />
      <rect x="148" y="64" width="124" height="80" rx="4" fill="#FFFBEB" />
      {/* Roofs */}
      <path d="M74 82 L152 54 L268 54 L346 82 Z" fill="#EA580C" />
      <path d="M138 66 L210 34 L282 66 Z" fill="#C2410C" />
      {/* Windows */}
      {[100, 122, 276, 298].map(x => (
        <React.Fragment key={x}>
          <rect x={x} y="90" width="14" height="16" rx="2" fill="#38BDF8" stroke="#F59E0B" strokeWidth="1" />
          <rect x={x} y="114" width="14" height="16" rx="2" fill="#38BDF8" stroke="#F59E0B" strokeWidth="1" />
        </React.Fragment>
      ))}
      {[164, 186, 220, 242].map(x => (
        <rect key={x} x={x} y="78" width="14" height="18" rx="2" fill="#38BDF8" stroke="#F59E0B" strokeWidth="1" />
      ))}
      {/* Entrance Porch */}
      <rect x="192" y="106" width="36" height="38" rx="3" fill="#4F46E5" />
      <rect x="200" y="114" width="20" height="30" rx="2" fill="#1E1B4B" />
      {/* Trees Left & Right */}
      <circle cx="42" cy="112" r="28" fill="#15803D" />
      <circle cx="62" cy="126" r="22" fill="#22C55E" />
      <circle cx="24" cy="130" r="20" fill="#4ADE80" />
      <circle cx="378" cy="110" r="30" fill="#15803D" />
      <circle cx="354" cy="128" r="22" fill="#22C55E" />
      <circle cx="396" cy="132" r="20" fill="#4ADE80" />
    </svg>
  );
};

const EdumoraAiRobotSvg: React.FC = () => (
  <svg viewBox="0 0 96 96" className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 select-none" aria-hidden="true">
    <defs>
      <linearGradient id="wbAiBody" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#E0E7FF" />
      </linearGradient>
    </defs>
    {/* Glow */}
    <circle cx="48" cy="50" r="38" fill="#FFFFFF" fillOpacity="0.14" />
    {/* Antenna */}
    <line x1="48" y1="14" x2="48" y2="25" stroke="#E0E7FF" strokeWidth="3.5" strokeLinecap="round" />
    <circle cx="48" cy="12" r="4.5" fill="#FDE047" />
    {/* Head */}
    <rect x="22" y="24" width="52" height="36" rx="16" fill="url(#wbAiBody)" />
    {/* Visor */}
    <rect x="29" y="31" width="38" height="22" rx="10" fill="#1E1B4B" />
    {/* Eyes */}
    <circle cx="41" cy="41" r="3.6" fill="#38BDF8" />
    <circle cx="55" cy="41" r="3.6" fill="#38BDF8" />
    <path d="M42 47 Q48 51 54 47" stroke="#38BDF8" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    {/* Ears */}
    <rect x="16" y="36" width="6" height="12" rx="3" fill="#C4B5FD" />
    <rect x="74" y="36" width="6" height="12" rx="3" fill="#C4B5FD" />
    {/* Body & Waving Hand */}
    <rect x="30" y="62" width="36" height="22" rx="10" fill="url(#wbAiBody)" />
    <circle cx="48" cy="73" r="5" fill="#6D41F7" />
    <path d="M70 67 Q83 58 80 46" stroke="#E0E7FF" strokeWidth="7" fill="none" strokeLinecap="round" />
    <circle cx="80" cy="45" r="4" fill="#FFFFFF" />
  </svg>
);

export const SchoolWebsiteBuilderView: React.FC<SchoolWebsiteBuilderViewProps> = ({
  token,
  schoolId,
  schoolName,
  role,
  website,
  activeStudentsCount,
  announcementsCount,
  canAccessAnalytics = false,
  canAccessAccreditation = false,
  canAccessMedia = false,
  canAccessAnnouncements = false,
  canAccessAudit = false,
  canUseAI = false,
  onUpdateWebsite,
  onReloadSchool,
  onNavigate,
  onOpenAI,
  onOpenDomainSettings,
  notify,
}) => {
  const defaultWs: SchoolWebsiteData = useMemo(
    () => ({
      id: website?.id || '',
      domain: website?.domain || '',
      publicUrl: website?.publicUrl || '',
      theme: website?.theme || 'MODERN',
      siteTitle: website?.siteTitle || `${schoolName} — Website Resmi`,
      heroTitle: website?.heroTitle || `Membina Karakter & Prestasi di ${schoolName}`,
      heroSubtitle:
        website?.heroSubtitle ||
        'Sekolah cerdas, berkarakter, dan berprestasi dengan kurikulum terpadu.',
      aboutText: website?.aboutText || '',
      contactPhone: website?.contactPhone || '',
      contactEmail: website?.contactEmail || '',
      seoDescription: website?.seoDescription ?? website?.heroSubtitle ?? '',
      navItems:
        website?.navItems && website.navItems.length > 0
          ? website.navItems
          : ['Beranda', 'Profil', 'Informasi', 'Galeri', 'Kontak'],
      integrations: website?.integrations || {
        ppdb: true,
        announcements: true,
        statistics: true,
        events: true,
      },
      pages:
        website?.pages && website.pages.length > 0
          ? website.pages
          : [
              {
                id: 'pg_home',
                title: 'Beranda Utama',
                slug: 'beranda',
                summary: `Halaman depan resmi ${schoolName}.`,
                sectionType: 'HOME',
                isVisible: true,
                updatedAt: website?.updatedAt || new Date().toISOString(),
              },
              {
                id: 'pg_profile',
                title: 'Profil & Visi Misi',
                slug: 'profil-sekolah',
                summary: 'Sejarah, visi misi, dan keunggulan sekolah.',
                sectionType: 'PROFILE',
                isVisible: true,
                updatedAt: website?.updatedAt || new Date().toISOString(),
              },
            ],
      publishedVersion: website?.publishedVersion || 1,
      isPublished: Boolean(website?.isPublished),
      updatedAt: website?.updatedAt,
      summary: website?.summary,
    }),
    [website, schoolName],
  );

  const [draft, setDraft] = useState<SchoolWebsiteData>(defaultWs);
  const [saving, setSaving] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [previewSlide, setPreviewSlide] = useState(0);

  // Modals / Drawers
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorSection, setEditorSection] = useState<'general' | 'banner'>('general');
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('mobile');
  const [pagesModalOpen, setPagesModalOpen] = useState(false);
  const [addPageOpen, setAddPageOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('nav');
  const [activitiesModalOpen, setActivitiesModalOpen] = useState(false);

  // Add Page form state
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');
  const [newPageType, setNewPageType] = useState<SchoolWebsitePageItem['sectionType']>('CUSTOM');
  const [newPageSummary, setNewPageSummary] = useState('');
  const [submittingPage, setSubmittingPage] = useState(false);

  useEffect(() => {
    setDraft(defaultWs);
  }, [defaultWs]);

  const ws = defaultWs;
  const pages = ws.pages || [];
  const navItems = ws.navItems || ['Beranda', 'Profil', 'Informasi', 'Galeri', 'Kontak'];
  const integrations = ws.integrations || {
    ppdb: true,
    announcements: true,
    statistics: true,
    events: true,
  };

  const displayAddress = ws.domain
    ? `https://${ws.domain}`
    : ws.publicUrl
      ? `${typeof window !== 'undefined' ? window.location.origin : ''}${ws.publicUrl}`
      : 'URL publik Edumora siap diterbitkan';

  const openHref = ws.publicUrl || (ws.domain ? `https://${ws.domain}` : '');

  const studentsMetric = ws.summary?.studentsCount ?? activeStudentsCount;
  const announcementsMetric = ws.summary?.announcementsCount ?? announcementsCount;
  const eventsMetric = ws.summary?.eventsCount ?? 0;
  const openPpdbMetric = ws.summary?.openAdmissionPeriods ?? 0;

  // Compute real completeness score
  const checklist = useMemo(() => {
    const hasProfile = ws.aboutText.trim().length >= 20;
    const hasContact = Boolean(ws.contactPhone.trim() || ws.contactEmail.trim());
    const hasHome = Boolean(ws.heroTitle.trim() && ws.heroSubtitle.trim());
    const hasIntegration =
      ws.isPublished &&
      (integrations.ppdb || integrations.announcements || integrations.statistics || integrations.events);
    return [
      { key: 'profile', label: 'Profil Sekolah', done: hasProfile },
      { key: 'contact', label: 'Kontak & Lokasi', done: hasContact },
      { key: 'home', label: 'Halaman Utama', done: hasHome },
      { key: 'integration', label: 'Integrasi Data', done: hasIntegration },
    ];
  }, [ws, integrations]);

  const completenessPct = useMemo(() => {
    const doneCount = checklist.filter(c => c.done).length;
    return Math.round((doneCount / checklist.length) * 100);
  }, [checklist]);

  // SVG Ring Math (radius = 38, circumference = 2 * PI * 38 ≈ 238.76)
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - completenessPct / 100);

  // Recent activities list (real audit logs + live site update fallback)
  const activities = useMemo(() => {
    const raw = ws.summary?.recentActivities || [];
    if (raw.length > 0) {
      return raw.map(item => ({
        id: item.id,
        ...describeActivity(item),
        timeText: formatRelativeTimeId(item.timestamp),
      }));
    }
    return [
      {
        id: 'act_site_ver',
        title: `Konfigurasi website aktif (v${ws.publishedVersion})`,
        tone: 'purple' as const,
        timeText: formatRelativeTimeId(ws.updatedAt),
      },
      {
        id: 'act_pages',
        title: `${pages.filter(p => p.isVisible).length} halaman website siap diakses publik`,
        tone: 'emerald' as const,
        timeText: formatRelativeTimeId(ws.updatedAt),
      },
      {
        id: 'act_theme',
        title: `Tema tampilan ${themeLabel(ws.theme)} diterapkan`,
        tone: 'indigo' as const,
        timeText: formatRelativeTimeId(ws.updatedAt),
      },
    ];
  }, [ws, pages]);

  const saveConfig = async (payload: Partial<SchoolWebsiteData>, successMsg = 'Konfigurasi website berhasil disimpan!') => {
    if (!token || !schoolId || saving) return false;
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/website`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) {
        onUpdateWebsite(json.data);
        notify(successMsg);
        return true;
      }
      notify(json.error?.message || 'Gagal menyimpan konfigurasi website', 'error');
      return false;
    } catch {
      notify('Koneksi ke server gagal', 'error');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleCopyUrl = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(displayAddress);
      }
      setCopiedUrl(true);
      notify('Alamat website berhasil disalin');
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      notify('Tidak dapat menyalin alamat otomatis', 'error');
    }
  };

  const handleCreatePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPageTitle.trim() || submittingPage) return;
    setSubmittingPage(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/website/pages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: newPageTitle.trim(),
          slug: newPageSlug.trim() || undefined,
          sectionType: newPageType,
          summary: newPageSummary.trim(),
          isVisible: true,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) {
        onUpdateWebsite(json.data);
        setNewPageTitle('');
        setNewPageSlug('');
        setNewPageSummary('');
        setNewPageType('CUSTOM');
        setAddPageOpen(false);
        notify('Halaman baru berhasil ditambahkan ke website sekolah');
      } else {
        notify(json.error?.message || 'Gagal menambah halaman website', 'error');
      }
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setSubmittingPage(false);
    }
  };

  const handleDeletePage = async (pageId: string) => {
    if (saving) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/website/pages/${encodeURIComponent(pageId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) {
        onUpdateWebsite(json.data);
        notify('Halaman website dihapus');
      } else {
        notify(json.error?.message || 'Gagal menghapus halaman', 'error');
      }
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePageVisibility = async (pageId: string) => {
    const updatedPages = pages.map(p => (p.id === pageId ? { ...p, isVisible: !p.isVisible } : p));
    await saveConfig({ pages: updatedPages }, 'Status visibilitas halaman diperbarui');
  };

  const openEditor = (section: 'general' | 'banner' = 'general') => {
    setDraft(ws);
    setEditorSection(section);
    setEditorOpen(true);
  };

  const openSettings = (tab: SettingsTab) => {
    setDraft(ws);
    setSettingsTab(tab);
    setSettingsModalOpen(true);
  };

  const featureTiles = [
    {
      id: 'appearance',
      label: 'Atur Tampilan',
      icon: Layout,
      onClick: () => openEditor('general'),
    },
    {
      id: 'pages',
      label: 'Kelola Halaman',
      icon: FileText,
      onClick: () => setPagesModalOpen(true),
    },
    {
      id: 'news',
      label: 'Berita & Pengumuman',
      icon: Megaphone,
      onClick: () => (canAccessAnnouncements ? onNavigate('announcements') : openSettings('integrations')),
    },
    {
      id: 'gallery',
      label: 'Galeri Foto & Video',
      icon: ImageIcon,
      onClick: () => (canAccessMedia ? onNavigate('media') : setPagesModalOpen(true)),
    },
    {
      id: 'banner',
      label: 'Banner & Slider',
      icon: ImageIcon,
      onClick: () => openEditor('banner'),
    },
    {
      id: 'nav',
      label: 'Menu & Navigasi',
      icon: List,
      onClick: () => openSettings('nav'),
    },
    {
      id: 'insights',
      label: 'Wawasan Sekolah',
      icon: BarChart3,
      onClick: () => (canAccessAnalytics ? onNavigate('analytics') : setPreviewModalOpen(true)),
    },
    {
      id: 'integrations',
      label: 'Integrasi Data Sekolah',
      icon: Layers,
      onClick: () => openSettings('integrations'),
    },
    {
      id: 'seo',
      label: 'SEO & Keterlihatan',
      icon: Search,
      onClick: () => openSettings('seo'),
    },
    {
      id: 'domain',
      label: 'Domain & Keamanan',
      icon: Shield,
      onClick: () => openSettings('domain'),
    },
  ];

  return (
    <div className="space-y-4 pb-6 max-w-6xl mx-auto">
      {/* 1. Purple Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#5B3DF5] via-[#6D41F7] to-[#7C3AED] px-4 py-4 sm:px-6 sm:py-5 text-white shadow-md shadow-indigo-500/20">
        <div
          className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl"
          aria-hidden="true"
        />
        <div className="relative flex items-center justify-between gap-3 sm:gap-5">
          <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
            <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center shrink-0">
              <Layout className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-white leading-tight">
                Website Sekolah Builder
              </h1>
              <p className="text-xs sm:text-sm text-indigo-100 mt-1 leading-snug max-w-xl">
                Buat dan kelola website sekolah modern, informatif, dan terintegrasi dengan data Edumora.
              </p>
            </div>
          </div>
          <div className="hidden xs:block sm:block shrink-0">
            <WebsiteBuilderHeroIllustration />
          </div>
        </div>
      </section>

      {/* 3. 4-KPI Summary Strip */}
      <section aria-label="Ringkasan status website" className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-3 sm:p-3.5 border border-slate-200/70 dark:border-slate-800 shadow-2xs flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Globe className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div
              className={`text-sm sm:text-base font-bold leading-tight truncate ${
                ws.isPublished
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {ws.isPublished ? 'Online' : 'Draf'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {ws.isPublished ? 'Website Aktif' : 'Belum Publik'}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-3 sm:p-3.5 border border-slate-200/70 dark:border-slate-800 shadow-2xs flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
            <Users className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-tight tabular-nums truncate">
              {studentsMetric.toLocaleString('id-ID')}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Siswa Terintegrasi
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPagesModalOpen(true)}
          className="text-left bg-white dark:bg-slate-900 rounded-2xl p-3 sm:p-3.5 border border-slate-200/70 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 shadow-2xs flex items-center gap-2.5 min-w-0 transition-colors cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <FileText className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-tight tabular-nums truncate">
              {pages.length}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Halaman
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => (canAccessAnnouncements ? onNavigate('announcements') : openSettings('integrations'))}
          className="text-left bg-white dark:bg-slate-900 rounded-2xl p-3 sm:p-3.5 border border-slate-200/70 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 shadow-2xs flex items-center gap-2.5 min-w-0 transition-colors cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-fuchsia-50 dark:bg-fuchsia-950/60 text-fuchsia-600 dark:text-fuchsia-400 flex items-center justify-center shrink-0">
            <Megaphone className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-tight tabular-nums truncate">
              {announcementsMetric}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Pengumuman
            </div>
          </div>
        </button>
      </section>

      {/* 4. Core 2-Column Split: Address + Completeness | Live Website Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {/* Left Stack */}
        <div className="flex flex-col gap-4">
          {/* Card A: Alamat Website Sekolah */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Link2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  Alamat Website Sekolah
                </h2>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                v{ws.publishedVersion}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 min-w-0">
              <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                {displayAddress}
              </span>
              {ws.isPublished && openHref ? (
                <a
                  href={openHref}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Buka alamat website publik di tab baru"
                  className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 p-1 shrink-0"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => openSettings('domain')}
                  aria-label="Atur alamat website"
                  className="text-slate-400 hover:text-indigo-600 p-1 shrink-0 cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="min-h-[40px] px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />}
                <span>{copiedUrl ? 'Disalin' : 'Salin'}</span>
              </button>

              {ws.isPublished && openHref ? (
                <a
                  href={openHref}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[40px] px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span className="truncate">Buka Website</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setPreviewModalOpen(true)}
                  className="min-h-[40px] px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span className="truncate">Pratinjau</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => openSettings('domain')}
                className="min-h-[40px] px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span className="truncate">Pengaturan</span>
              </button>
            </div>
          </section>

          {/* Card B: Status & Kelengkapan */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 shadow-2xs flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  Status &amp; Kelengkapan
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openEditor('general')}
                aria-label="Lengkapi profil dan konfigurasi website"
                className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-4 sm:gap-6">
              {/* Circular Progress Donut */}
              <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="9"
                    className="text-slate-100 dark:text-slate-800"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="url(#wbProgressGrad)"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                  <defs>
                    <linearGradient id="wbProgressGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#10B981" />
                      <stop offset="100%" stopColor="#059669" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-lg font-extrabold text-slate-900 dark:text-white leading-none tabular-nums">
                    {completenessPct}%
                  </span>
                  <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                    Lengkap
                  </span>
                </div>
              </div>

              {/* Checklist */}
              <ul className="flex-1 space-y-2 min-w-0">
                {checklist.map(item => (
                  <li key={item.key} className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 min-w-0">
                    {item.done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                    <span className="truncate">{item.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        {/* Right Card: Tampilan Website Live Preview */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 min-w-0">
              <Monitor className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Tampilan Website
              </h2>
            </div>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
              Tema {themeLabel(ws.theme)}
            </span>
          </div>

          {/* Mini Website Frame */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 overflow-hidden bg-slate-50 dark:bg-slate-950 shadow-inner flex-1 flex flex-col">
            {/* Mini Site Header */}
            <div className="px-3 py-2 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                {schoolName}
              </span>
              <div className="flex items-center gap-2 text-[10px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                {navItems.slice(0, 4).map(nav => (
                  <span key={nav} className="hidden sm:inline">
                    {nav}
                  </span>
                ))}
                <span className="sm:hidden">{navItems.slice(0, 2).join(' · ')}</span>
              </div>
            </div>

            {/* Slide Body */}
            {previewSlide === 0 && (
              <div className="relative flex-1 min-h-[170px] sm:min-h-[195px] flex flex-col justify-end overflow-hidden">
                <div className="absolute inset-0">
                  <SchoolCampusPreviewSvg theme={ws.theme} />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/45 to-slate-900/15" />
                <div className="relative p-3.5 sm:p-4 text-white space-y-1.5">
                  <div className="text-sm sm:text-base font-bold leading-snug line-clamp-2">
                    {ws.heroTitle || schoolName}
                  </div>
                  <p className="text-[11px] text-slate-100/95 line-clamp-2 leading-relaxed">
                    {ws.heroSubtitle || 'Sekolah cerdas, berkarakter, dan berprestasi.'}
                  </p>
                  <div className="pt-2 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setPreviewModalOpen(true)}
                      className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#5B3DF5] to-[#7C3AED] hover:brightness-110 text-white text-xs font-semibold shadow-md shadow-indigo-900/30 flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Lihat Preview
                    </button>
                  </div>
                </div>
              </div>
            )}

            {previewSlide === 1 && (
              <div className="flex-1 min-h-[170px] sm:min-h-[195px] p-4 bg-white dark:bg-slate-900 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    Profil &amp; Visi Pendidikan
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-4">
                    {ws.aboutText || 'Tambahkan deskripsi profil dan visi misi sekolah pada editor konfigurasi.'}
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
                  <div>
                    <div className="text-sm font-bold text-indigo-700 dark:text-indigo-400 tabular-nums">{studentsMetric}</div>
                    <div className="text-[10px] text-slate-500">Siswa Aktif</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">{pages.filter(p => p.isVisible).length}</div>
                    <div className="text-[10px] text-slate-500">Halaman Aktif</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-800 dark:text-slate-200 tabular-nums">v{ws.publishedVersion}</div>
                    <div className="text-[10px] text-slate-500">Publikasi</div>
                  </div>
                </div>
              </div>
            )}

            {previewSlide === 2 && (
              <div className="flex-1 min-h-[170px] sm:min-h-[195px] p-4 bg-white dark:bg-slate-900 flex flex-col justify-between gap-2.5">
                <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  Integrasi Data Langsung
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <div className="font-bold text-slate-900 dark:text-white tabular-nums">{openPpdbMetric} Periode</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">PPDB {integrations.ppdb ? 'Aktif' : 'Nonaktif'}</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <div className="font-bold text-slate-900 dark:text-white tabular-nums">{announcementsMetric} Berita</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Pengumuman</div>
                  </div>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Kontak: {ws.contactPhone || '-'} · {ws.contactEmail || 'Belum diisi'}
                </div>
              </div>
            )}
          </div>

          {/* Slide Dots */}
          <div className="flex items-center justify-center gap-1.5 pt-3">
            {[
              { idx: 0, label: 'Tampilan halaman utama' },
              { idx: 1, label: 'Tampilan profil & statistik' },
              { idx: 2, label: 'Tampilan integrasi PPDB & kontak' },
            ].map(dot => (
              <button
                key={dot.idx}
                type="button"
                onClick={() => setPreviewSlide(dot.idx)}
                aria-label={dot.label}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  previewSlide === dot.idx
                    ? 'w-5 bg-[#6D41F7]'
                    : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-indigo-300'
                }`}
              />
            ))}
          </div>
        </section>
      </div>

      {/* 5. Dual Primary Action Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={() => openEditor('general')}
          className="min-h-[46px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#5B3DF5] to-[#7C3AED] hover:brightness-105 text-white text-sm font-bold shadow-md shadow-indigo-500/25 flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
        >
          <Edit3 className="w-4 h-4 shrink-0" />
          Edit Website Sekolah
        </button>
        <button
          type="button"
          onClick={() => setAddPageOpen(true)}
          className="min-h-[46px] px-5 py-3 rounded-2xl bg-white dark:bg-slate-900 hover:bg-indigo-50/70 dark:hover:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 text-sm font-bold shadow-2xs flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
        >
          <Plus className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          Tambah Halaman
        </button>
      </div>

      {/* 6. Fitur Pengelolaan Website (10-Tile Grid) */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              Fitur Pengelolaan Website
            </h2>
          </div>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
            10 alat aktif
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {featureTiles.map(tile => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={tile.onClick}
                className="min-h-[76px] p-3 rounded-xl bg-slate-50/90 dark:bg-slate-800/60 hover:bg-indigo-50/80 dark:hover:bg-indigo-950/40 border border-slate-200/70 dark:border-slate-700/70 hover:border-indigo-300 dark:hover:border-indigo-700 flex flex-col items-center justify-center text-center gap-1.5 transition-all cursor-pointer group"
              >
                <Icon className="w-5 h-5 text-indigo-600 dark:text-indigo-400 group-hover:scale-105 transition-transform shrink-0" />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 leading-tight">
                  {tile.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 7. Bottom 2-Column Row: Aktivitas Terbaru + Edumora AI Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Aktivitas Terbaru */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <Globe className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  Aktivitas Terbaru
                </h2>
              </div>
              <button
                type="button"
                onClick={() => (canAccessAudit ? onNavigate('audit') : setActivitiesModalOpen(true))}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Lihat Semua
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activities.slice(0, 4).map(act => {
                const badgeTone =
                  act.tone === 'emerald'
                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                    : act.tone === 'sky'
                      ? 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400'
                      : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400';
                return (
                  <div key={act.id} className="py-2.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${badgeTone}`}>
                        {act.tone === 'emerald' ? (
                          <Plus className="w-3.5 h-3.5" />
                        ) : act.tone === 'sky' ? (
                          <ImageIcon className="w-3.5 h-3.5" />
                        ) : (
                          <Edit3 className="w-3.5 h-3.5" />
                        )}
                      </span>
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {act.title}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                      {act.timeText}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Edumora AI Promo Card */}
        <section className="lg:col-span-5 relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#5B3DF5] via-[#6D41F7] to-[#7C3AED] p-4 sm:p-5 text-white shadow-md shadow-indigo-500/20 flex items-center justify-between gap-3">
          <div
            className="pointer-events-none absolute -right-6 -bottom-10 w-36 h-36 rounded-full bg-white/10 blur-2xl"
            aria-hidden="true"
          />
          <EdumoraAiRobotSvg />
          <div className="relative flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <h2 className="text-base font-bold text-white leading-tight">Edumora AI</h2>
            </div>
            <p className="text-xs text-indigo-100 leading-relaxed">
              Bantu menyusun konten, menulis pengumuman, dan optimasi website sekolah.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  if (canUseAI) {
                    onOpenAI(`Website Sekolah Builder (${schoolName})`);
                  } else {
                    openEditor('general');
                  }
                }}
                className="min-h-[40px] px-4 py-2 rounded-full bg-white hover:bg-indigo-50 text-[#5B3DF5] text-xs font-bold shadow-sm inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>Coba Sekarang</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* MODAL 1: EDITOR KONFIGURASI WEBSITE SEKOLAH                       */}
      {/* ================================================================= */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setEditorOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Editor konfigurasi website sekolah"
            onClick={e => e.stopPropagation()}
            className="w-full sm:max-w-xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {editorSection === 'banner' ? 'Edit Banner & Hero Website' : 'Edit Website Sekolah'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Perubahan langsung diterapkan ke portal publik {schoolName}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Tutup editor website"
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {/* Theme & Publish Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Tema Tampilan
                  </label>
                  <select
                    value={draft.theme}
                    onChange={e =>
                      setDraft({ ...draft, theme: e.target.value as SchoolWebsiteData['theme'] })
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="MODERN">Modern</option>
                    <option value="FORMAL">Formal Akademik</option>
                    <option value="MINIMALIST">Minimalis</option>
                  </select>
                </div>

                <label className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer mt-0 sm:mt-5">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Publikasikan Website
                  </span>
                  <input
                    type="checkbox"
                    checked={draft.isPublished}
                    onChange={e => setDraft({ ...draft, isPublished: e.target.checked })}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Judul Website
                </label>
                <input
                  type="text"
                  value={draft.siteTitle}
                  onChange={e => setDraft({ ...draft, siteTitle: e.target.value })}
                  className="w-full min-h-[42px] px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Hero Headline (Judul Banner Utama)
                </label>
                <input
                  type="text"
                  value={draft.heroTitle}
                  onChange={e => setDraft({ ...draft, heroTitle: e.target.value })}
                  className="w-full min-h-[42px] px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Hero Subtitle (Subjudul Banner)
                </label>
                <textarea
                  rows={2}
                  value={draft.heroSubtitle}
                  onChange={e => setDraft({ ...draft, heroSubtitle: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tentang Sekolah &amp; Visi Pendidikan
                </label>
                <textarea
                  rows={3}
                  value={draft.aboutText}
                  onChange={e => setDraft({ ...draft, aboutText: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Telepon Resmi
                  </label>
                  <input
                    type="text"
                    value={draft.contactPhone}
                    onChange={e => setDraft({ ...draft, contactPhone: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email Resmi
                  </label>
                  <input
                    type="email"
                    value={draft.contactEmail}
                    onChange={e => setDraft({ ...draft, contactEmail: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50/70 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  const ok = await saveConfig({
                    theme: draft.theme,
                    siteTitle: draft.siteTitle,
                    heroTitle: draft.heroTitle,
                    heroSubtitle: draft.heroSubtitle,
                    aboutText: draft.aboutText,
                    isPublished: draft.isPublished,
                    contactPhone: draft.contactPhone,
                    contactEmail: draft.contactEmail,
                  });
                  if (ok) setEditorOpen(false);
                }}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7C3AED] hover:brightness-105 disabled:opacity-50 text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                {saving ? 'Menyimpan…' : 'Simpan & Terapkan Website'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 2: KELOLA HALAMAN WEBSITE                                   */}
      {/* ================================================================= */}
      {pagesModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setPagesModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Kelola halaman website sekolah"
            onClick={e => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[88vh] bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Kelola Halaman Website
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {pages.length} halaman terdaftar · {pages.filter(p => p.isVisible).length} aktif
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPagesModalOpen(false)}
                aria-label="Tutup kelola halaman"
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {pages.map(pg => (
                <div key={pg.id} className="py-3 first:pt-1 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {pg.title}
                    </div>
                    <div className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 truncate">
                      /{pg.slug}
                    </div>
                    {pg.summary && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                        {pg.summary}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleTogglePageVisibility(pg.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                        pg.isVisible
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {pg.isVisible ? 'Tampil' : 'Tersembunyi'}
                    </button>
                    {pg.sectionType === 'CUSTOM' && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleDeletePage(pg.id)}
                        aria-label={`Hapus halaman ${pg.title}`}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setPagesModalOpen(false)}
                className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  setPagesModalOpen(false);
                  setAddPageOpen(true);
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7C3AED] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Halaman
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 3: TAMBAH HALAMAN BARU                                      */}
      {/* ================================================================= */}
      {addPageOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setAddPageOpen(false)}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-label="Tambah halaman website sekolah"
            onClick={e => e.stopPropagation()}
            onSubmit={handleCreatePage}
            className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Tambah Halaman Baru
              </h3>
              <button
                type="button"
                onClick={() => setAddPageOpen(false)}
                aria-label="Tutup form tambah halaman"
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Judul Halaman *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Prestasi Siswa & Ekstrakurikuler"
                  value={newPageTitle}
                  onChange={e => setNewPageTitle(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Slug URL (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="prestasi-siswa"
                    value={newPageSlug}
                    onChange={e => setNewPageSlug(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kategori Bagian
                  </label>
                  <select
                    value={newPageType}
                    onChange={e =>
                      setNewPageType(e.target.value as SchoolWebsitePageItem['sectionType'])
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="CUSTOM">Halaman Kustom</option>
                    <option value="PROFILE">Profil Sekolah</option>
                    <option value="INFO">Informasi &amp; Berita</option>
                    <option value="GALLERY">Galeri Kegiatan</option>
                    <option value="ADMISSIONS">Informasi PPDB</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Ringkasan Konten
                </label>
                <textarea
                  rows={3}
                  placeholder="Jelaskan isi utama halaman ini untuk pengunjung website sekolah..."
                  value={newPageSummary}
                  onChange={e => setNewPageSummary(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddPageOpen(false)}
                className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingPage || !newPageTitle.trim()}
                className="min-h-[40px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7C3AED] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                {submittingPage ? 'Menyimpan…' : 'Simpan Halaman'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 4: PRATINJAU WEBSITE SEKOLAH (RESPONSIVE)                   */}
      {/* ================================================================= */}
      {previewModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setPreviewModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pratinjau website sekolah"
            onClick={e => e.stopPropagation()}
            className="w-full sm:max-w-3xl max-h-[92vh] bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Globe className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {ws.siteTitle}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="hidden sm:flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                      previewDevice === 'mobile'
                        ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-2xs'
                        : 'text-slate-500'
                    }`}
                  >
                    <Smartphone className="w-3 h-3" /> Mobile
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                      previewDevice === 'desktop'
                        ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-2xs'
                        : 'text-slate-500'
                    }`}
                  >
                    <Monitor className="w-3 h-3" /> Desktop
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewModalOpen(false)}
                  aria-label="Tutup pratinjau website"
                  className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 bg-slate-100 dark:bg-slate-950 overflow-y-auto flex justify-center">
              <div
                className={`w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm transition-all ${
                  previewDevice === 'mobile' ? 'max-w-[390px]' : 'max-w-full'
                }`}
              >
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {schoolName}
                  </span>
                  <div className="flex items-center gap-2 text-[10px] font-medium text-slate-500">
                    {navItems.slice(0, previewDevice === 'mobile' ? 3 : 5).map(n => (
                      <span key={n}>{n}</span>
                    ))}
                  </div>
                </div>

                <div className="relative h-48 flex flex-col justify-end overflow-hidden">
                  <div className="absolute inset-0">
                    <SchoolCampusPreviewSvg theme={ws.theme} />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/45 to-transparent" />
                  <div className="relative p-5 text-white space-y-1">
                    <h4 className="text-lg font-bold leading-snug">{ws.heroTitle || ws.siteTitle}</h4>
                    <p className="text-xs text-slate-100">{ws.heroSubtitle}</p>
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  {integrations.statistics && (
                    <div className="grid grid-cols-3 gap-2.5 text-center">
                      <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40">
                        <div className="text-base font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                          {studentsMetric}
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-400">Siswa Aktif</div>
                      </div>
                      <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40">
                        <div className="text-base font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                          {pages.filter(p => p.isVisible).length}
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-400">Halaman</div>
                      </div>
                      <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/40">
                        <div className="text-base font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                          {announcementsMetric}
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-400">Pengumuman</div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                      Tentang {schoolName}
                    </h5>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {ws.aboutText || 'Profil resmi sekolah.'}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>
                      {ws.contactPhone || 'Telp belum diisi'} · {ws.contactEmail || 'Email belum diisi'}
                    </span>
                    {ws.isPublished && openHref && (
                      <a
                        href={openHref}
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline inline-flex items-center gap-1"
                      >
                        Buka Versi Publik <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 5: PENGATURAN LANJUTAN (MENU, INTEGRASI, SEO, DOMAIN)       */}
      {/* ================================================================= */}
      {settingsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSettingsModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pengaturan lanjutan website sekolah"
            onClick={e => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[88vh] bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Pengaturan Website Sekolah
              </h3>
              <button
                type="button"
                onClick={() => setSettingsModalOpen(false)}
                aria-label="Tutup pengaturan website"
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Settings Tabs */}
            <div className="px-4 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'nav', label: 'Menu' },
                  { id: 'integrations', label: 'Integrasi' },
                  { id: 'seo', label: 'SEO' },
                  { id: 'domain', label: 'Domain & Keamanan' },
                ] as const
              ).map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSettingsTab(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    settingsTab === t.id
                      ? 'bg-[#6D41F7] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {settingsTab === 'nav' && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Pilih menu yang ditampilkan pada bilah navigasi atas website sekolah.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {ALL_NAV_CANDIDATES.map(label => {
                      const active = (draft.navItems || []).includes(label);
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => {
                            const cur = draft.navItems || [];
                            const next = active
                              ? cur.filter(item => item !== label)
                              : [...cur, label];
                            if (next.length > 0) setDraft({ ...draft, navItems: next });
                          }}
                          className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                            active
                              ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <span>{label}</span>
                          {active ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {settingsTab === 'integrations' && (
                <div className="space-y-2.5">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Hubungkan data langsung Edumora ke halaman publik sekolah Anda.
                  </p>
                  {(
                    [
                      {
                        key: 'ppdb',
                        title: 'Formulir PPDB Online',
                        desc: `${openPpdbMetric} periode pendaftaran aktif terdeteksi.`,
                      },
                      {
                        key: 'announcements',
                        title: 'Pengumuman & Berita Sekolah',
                        desc: `${announcementsMetric} pengumuman siap ditampilkan.`,
                      },
                      {
                        key: 'statistics',
                        title: 'Statistik Siswa & Akademik',
                        desc: `${studentsMetric} siswa aktif disinkronkan otomatis.`,
                      },
                      {
                        key: 'events',
                        title: 'Agenda & Kalender Kegiatan',
                        desc: `${eventsMetric} kegiatan terjadwal di sekolah.`,
                      },
                    ] as const
                  ).map(row => {
                    const cur = draft.integrations || integrations;
                    const checked = cur[row.key];
                    return (
                      <label
                        key={row.key}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            {row.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {row.desc}
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={e =>
                            setDraft({
                              ...draft,
                              integrations: { ...cur, [row.key]: e.target.checked },
                            })
                          }
                          className="w-4 h-4 rounded text-indigo-600 shrink-0"
                        />
                      </label>
                    );
                  })}
                </div>
              )}

              {settingsTab === 'seo' && (
                <div className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Judul Meta (Title Tag)
                    </label>
                    <input
                      type="text"
                      value={draft.siteTitle}
                      onChange={e => setDraft({ ...draft, siteTitle: e.target.value })}
                      className="w-full min-h-[42px] px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Deskripsi Meta Pencarian
                    </label>
                    <textarea
                      rows={3}
                      value={draft.seoDescription || ''}
                      onChange={e => setDraft({ ...draft, seoDescription: e.target.value })}
                      placeholder="Ringkasan singkat sekolah untuk mesin pencari Google..."
                      className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>
                  <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        Izinkan Akses Publik (Online)
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Nonaktifkan jika website masih dalam tahap penyusunan draf.
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={draft.isPublished}
                      onChange={e => setDraft({ ...draft, isPublished: e.target.checked })}
                      className="w-4 h-4 rounded text-indigo-600"
                    />
                  </label>
                </div>
              )}

              {settingsTab === 'domain' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Domain Kustom Terdaftar
                    </div>
                    <div className="text-xs font-mono font-bold text-slate-900 dark:text-white break-all">
                      {ws.domain || 'Belum menggunakan domain kustom'}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900 flex items-start gap-2.5">
                    <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
                      Halaman publik dilindungi Content Security Policy (CSP), sanitasi HTML otomatis, dan isolasi data antar-sekolah.
                    </div>
                  </div>
                  {role === 'YAYASAN_ADMIN' && onOpenDomainSettings && (
                    <button
                      type="button"
                      onClick={() => {
                        setSettingsModalOpen(false);
                        onOpenDomainSettings();
                      }}
                      className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer"
                    >
                      Kelola Klaim Domain DNS Yayasan
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSettingsModalOpen(false)}
                className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Tutup
              </button>
              {settingsTab !== 'domain' && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    const ok = await saveConfig({
                      navItems: draft.navItems,
                      integrations: draft.integrations,
                      siteTitle: draft.siteTitle,
                      seoDescription: draft.seoDescription,
                      isPublished: draft.isPublished,
                    });
                    if (ok) setSettingsModalOpen(false);
                  }}
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7C3AED] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  {saving ? 'Menyimpan…' : 'Simpan Pengaturan'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 6: SEMUA AKTIVITAS WEBSITE (FALLBACK IF NO AUDIT TAB)       */}
      {/* ================================================================= */}
      {activitiesModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setActivitiesModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Riwayat aktivitas website sekolah"
            onClick={e => e.stopPropagation()}
            className="w-full sm:max-w-md max-h-[80vh] bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Riwayat Aktivitas Website
              </h3>
              <button
                type="button"
                onClick={() => setActivitiesModalOpen(false)}
                aria-label="Tutup riwayat aktivitas"
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {activities.map(act => (
                <div key={act.id} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {act.title}
                  </span>
                  <span className="text-[11px] text-slate-500 whitespace-nowrap tabular-nums">
                    {act.timeText}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SchoolWebsiteBuilderView;
