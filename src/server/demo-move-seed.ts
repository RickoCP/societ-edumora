import crypto from 'node:crypto';
import type { RelationalDatabase } from './db.ts';
import { schoolDay } from './move-model.ts';
import type { PickupRequest, ShuttleTrip } from './move-model.ts';
import type { MoveDevice, MoveDeviceEvent, MoveFare, MovePayment } from './move-advanced-model.ts';

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function jakartaDay(offsetDays: number): string {
  return schoolDay(new Date(Date.now() + offsetDays * 86400000));
}

function isoOffsetMinutes(minutesAgo: number): string {
  return new Date(Date.now() - minutesAgo * 60000).toISOString();
}

function histTimestamp(daysAgo: number, wibHour: number, wibMinute: number): string {
  const day = jakartaDay(-daysAgo);
  const hh = String(wibHour).padStart(2, '0');
  const mm = String(wibMinute).padStart(2, '0');
  return new Date(`${day}T${hh}:${mm}:00+07:00`).toISOString();
}

/**
 * Seeds comprehensive, realistic, schema-v13-compliant demo data for Edumora Move
 * across Smart Pickup, School Shuttle, Midtrans Shuttle Subscription, AI Analytics,
 * and IoT Smart School Gate. Runs ONLY inside isolated demo mode.
 */
export function enrichMoveDemoData(db: RelationalDatabase): void {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const today = schoolDay(new Date(nowMs));
  const yesterday = jakartaDay(-1);
  const currentMonth = today.slice(0, 7);
  const prevDate = new Date(nowMs);
  prevDate.setUTCMonth(prevDate.getUTCMonth() - 1);
  const prevMonth = prevDate.toISOString().slice(0, 7);
  const passHash = db.users[0]?.passwordHash || db.hashPassword('password123');

  const tenantA = 'tnt_yayasan_nusantara';
  const tenantB = 'tnt_mandiri_harapan';
  const sdId = 'sch_sd_nusantara';
  const smpId = 'sch_smp_nusantara';
  const smaId = 'sch_sma_nusantara';
  const mandiriId = 'sch_mandiri_utama';

  // ---------------------------------------------------------------------------
  // 1. Dedicated Edumora Move Operational Staff & Additional Parent Accounts
  // ---------------------------------------------------------------------------
  const moveUsers = [
    { id: 'usr_move_officer', email: 'satpam.move@yayasannusantara.org', name: 'Bambang Suryono (Petugas Gerbang)', phone: '081211990001' },
    { id: 'usr_driver_slamet', email: 'supir.slamet@yayasannusantara.org', name: 'Pak Slamet Riyadi', phone: '081299887711' },
    { id: 'usr_driver_agus', email: 'supir.agus@yayasannusantara.org', name: 'Pak Agus Supriadi', phone: '081299887722' },
    { id: 'usr_driver_darto', email: 'supir.darto@yayasannusantara.org', name: 'Pak Darto Wahyudi', phone: '081299887733' },
    { id: 'usr_assistant_rini', email: 'pendamping.rini@yayasannusantara.org', name: 'Ibu Rini Susanti', phone: '081299887744' },
    { id: 'usr_assistant_sari', email: 'pendamping.sari@yayasannusantara.org', name: 'Ibu Sari Dewi', phone: '081299887755' },
    { id: 'usr_parent_kirana', email: 'ortu.kirana@gmail.com', name: 'Dwi Santoso', phone: '081288990033' },
    { id: 'usr_parent_rafi', email: 'ortu.rafi@gmail.com', name: 'Rudi Hakim', phone: '081288990044' },
    { id: 'usr_parent_danendra', email: 'ortu.danendra@gmail.com', name: 'Haryo Mahesa', phone: '081288990055' },
    { id: 'usr_parent_calista', email: 'ortu.calista@gmail.com', name: 'Dewi Anjani', phone: '081288990066' },
    { id: 'usr_driver_asep', email: 'supir.asep@mandiriharapan.sch.id', name: 'Kang Asep Sunandar', phone: '081322446688' },
  ];
  for (const u of moveUsers) {
    if (!db.users.some(e => e.id === u.id)) {
      db.users.push({ ...u, passwordHash: passHash, emailVerifiedAt: nowIso, isActive: true, createdAt: nowIso });
    }
  }

  const moveMemberships = [
    { id: 'mem_move_1', userId: 'usr_move_officer', tenantId: tenantA, schoolId: sdId, role: 'PICKUP_OFFICER' },
    { id: 'mem_move_2', userId: 'usr_driver_slamet', tenantId: tenantA, schoolId: sdId, role: 'SHUTTLE_DRIVER' },
    { id: 'mem_move_3', userId: 'usr_driver_agus', tenantId: tenantA, schoolId: sdId, role: 'SHUTTLE_DRIVER' },
    { id: 'mem_move_4', userId: 'usr_driver_darto', tenantId: tenantA, schoolId: sdId, role: 'SHUTTLE_DRIVER' },
    { id: 'mem_move_5', userId: 'usr_assistant_rini', tenantId: tenantA, schoolId: sdId, role: 'SHUTTLE_ASSISTANT' },
    { id: 'mem_move_6', userId: 'usr_assistant_sari', tenantId: tenantA, schoolId: sdId, role: 'SHUTTLE_ASSISTANT' },
    { id: 'mem_move_7', userId: 'usr_parent_kirana', tenantId: tenantA, schoolId: sdId, role: 'PARENT_GUARDIAN' },
    { id: 'mem_move_8', userId: 'usr_parent_rafi', tenantId: tenantA, schoolId: sdId, role: 'PARENT_GUARDIAN' },
    { id: 'mem_move_9', userId: 'usr_parent_danendra', tenantId: tenantA, schoolId: sdId, role: 'PARENT_GUARDIAN' },
    { id: 'mem_move_10', userId: 'usr_parent_calista', tenantId: tenantA, schoolId: sdId, role: 'PARENT_GUARDIAN' },
    { id: 'mem_move_11', userId: 'usr_driver_asep', tenantId: tenantB, schoolId: mandiriId, role: 'SHUTTLE_DRIVER' },
  ];
  for (const m of moveMemberships) {
    if (!db.memberships.some(e => e.id === m.id)) {
      db.memberships.push({ ...m, status: 'ACTIVE', createdAt: nowIso });
    }
  }

  // Additional guardians for std_004..std_008 (keep grd_sarah strictly linked only to std_001)
  const extraGuardians: Array<{ id: string; tenantId: string; userId: string; fullName: string; relationship: 'AYAH' | 'IBU' | 'WALI'; phone: string }> = [
    { id: 'grd_dwi', tenantId: tenantA, userId: 'usr_parent_kirana', fullName: 'Dwi Santoso', relationship: 'AYAH', phone: '081288990033' },
    { id: 'grd_rudi', tenantId: tenantA, userId: 'usr_parent_rafi', fullName: 'Rudi Hakim', relationship: 'WALI', phone: '081288990044' },
    { id: 'grd_haryo', tenantId: tenantA, userId: 'usr_parent_danendra', fullName: 'Haryo Mahesa', relationship: 'AYAH', phone: '081288990055' },
    { id: 'grd_dewi', tenantId: tenantA, userId: 'usr_parent_calista', fullName: 'Dewi Anjani', relationship: 'IBU', phone: '081288990066' },
  ];
  for (const g of extraGuardians) {
    if (!db.guardians.some(e => e.id === g.id)) db.guardians.push(g);
  }
  const extraLinks = [
    { id: 'sg_4', studentId: 'std_004', guardianId: 'grd_dwi', isPrimary: true },
    { id: 'sg_5', studentId: 'std_005', guardianId: 'grd_rudi', isPrimary: true },
    { id: 'sg_6', studentId: 'std_006', guardianId: 'grd_rudi', isPrimary: true },
    { id: 'sg_7', studentId: 'std_007', guardianId: 'grd_haryo', isPrimary: true },
    { id: 'sg_8', studentId: 'std_008', guardianId: 'grd_dewi', isPrimary: true },
  ];
  for (const l of extraLinks) {
    if (!db.studentGuardians.some(e => e.id === l.id)) db.studentGuardians.push(l);
  }

  // ---------------------------------------------------------------------------
  // 2. Move Geofence & School Location Settings
  // ---------------------------------------------------------------------------
  if (!db.moveSettings.some(s => s.schoolId === sdId)) {
    db.moveSettings.push(
      {
        id: 'mset_sd_001',
        tenantId: tenantA,
        schoolId: sdId,
        schoolLocation: { latitude: -6.175392, longitude: 106.827153 },
        radiusMeters: 250,
        averageSpeedKmh: 24,
        trafficEnabled: true,
      },
      {
        id: 'mset_smp_001',
        tenantId: tenantA,
        schoolId: smpId,
        schoolLocation: { latitude: -6.17642, longitude: 106.82834 },
        radiusMeters: 250,
        averageSpeedKmh: 24,
        trafficEnabled: true,
      },
      {
        id: 'mset_sma_001',
        tenantId: tenantA,
        schoolId: smaId,
        schoolLocation: { latitude: -6.17758, longitude: 106.82941 },
        radiusMeters: 300,
        averageSpeedKmh: 26,
        trafficEnabled: true,
      },
      {
        id: 'mset_mnd_001',
        tenantId: tenantB,
        schoolId: mandiriId,
        schoolLocation: { latitude: -6.87941, longitude: 107.61862 },
        radiusMeters: 250,
        averageSpeedKmh: 22,
        trafficEnabled: true,
      }
    );
  }

  // ---------------------------------------------------------------------------
  // 3. Pickup Zones & Parking Capacity
  // ---------------------------------------------------------------------------
  if (!db.pickupZones.some(z => z.schoolId === sdId)) {
    db.pickupZones.push(
      { id: 'mpz_sd_utara', tenantId: tenantA, schoolId: sdId, name: 'Zona Utara — Gerbang Utama', capacity: 4, active: true },
      { id: 'mpz_sd_selatan', tenantId: tenantA, schoolId: sdId, name: 'Zona Selatan — Selasar Drop-Off', capacity: 3, active: true },
      { id: 'mpz_sd_timur', tenantId: tenantA, schoolId: sdId, name: 'Zona Timur — Parkir Ekspres', capacity: 3, active: true },
      { id: 'mpz_smp_utama', tenantId: tenantA, schoolId: smpId, name: 'Gerbang Utama SMP', capacity: 4, active: true },
      { id: 'mpz_smp_barat', tenantId: tenantA, schoolId: smpId, name: 'Zona Barat — Lapangan', capacity: 3, active: true },
      { id: 'mpz_sma_utama', tenantId: tenantA, schoolId: smaId, name: 'Gerbang Utama SMA', capacity: 5, active: true },
      { id: 'mpz_mnd_dago', tenantId: tenantB, schoolId: mandiriId, name: 'Zona Dago Utama', capacity: 4, active: true },
      { id: 'mpz_mnd_timur', tenantId: tenantB, schoolId: mandiriId, name: 'Zona Parkir Timur', capacity: 3, active: true }
    );
  }

  // ---------------------------------------------------------------------------
  // 4. Pickup Time Slots
  // ---------------------------------------------------------------------------
  if (!db.pickupSlots.some(s => s.schoolId === sdId)) {
    db.pickupSlots.push(
      { id: 'mps_sd_g1', tenantId: tenantA, schoolId: sdId, label: 'Gelombang 1 (Kelas 1–2)', start: '12:30', end: '13:00', capacity: 12, active: true },
      { id: 'mps_sd_g2', tenantId: tenantA, schoolId: sdId, label: 'Gelombang 2 (Kelas 3–4)', start: '13:30', end: '14:00', capacity: 14, active: true },
      { id: 'mps_sd_g3', tenantId: tenantA, schoolId: sdId, label: 'Gelombang 3 (Kelas 5–6)', start: '14:30', end: '15:00', capacity: 16, active: true },
      { id: 'mps_sd_ekskul', tenantId: tenantA, schoolId: sdId, label: 'Ekstrakurikuler Sore', start: '15:30', end: '16:15', capacity: 10, active: true },
      { id: 'mps_smp_g1', tenantId: tenantA, schoolId: smpId, label: 'Pulang Reguler SMP', start: '14:30', end: '15:15', capacity: 18, active: true },
      { id: 'mps_sma_g1', tenantId: tenantA, schoolId: smaId, label: 'Pulang Reguler SMA', start: '15:00', end: '15:45', capacity: 20, active: true },
      { id: 'mps_mnd_g1', tenantId: tenantB, schoolId: mandiriId, label: 'Sesi Pulang Sore', start: '15:00', end: '15:45', capacity: 15, active: true }
    );
  }

  // ---------------------------------------------------------------------------
  // 5. Smart Pickup Requests — Active Live Queue + 14-Day Historical SLA Dataset
  //    (std_001 / Kenji intentionally left free today so ortu.sarah can test live check-in)
  // ---------------------------------------------------------------------------
  if (!db.pickupRequests.some(r => r.schoolId === sdId)) {
    const todayPickups: PickupRequest[] = [
      {
        id: 'mpr_sd_done_today',
        tenantId: tenantA,
        schoolId: sdId,
        studentIds: ['std_008'],
        readyIds: ['std_008'],
        guardianUserId: 'usr_parent_calista',
        collectorName: 'Dewi Anjani (Ibu Kandung)',
        plate: 'B 5109 CLS',
        date: today,
        slotId: 'mps_sd_g2',
        zoneId: 'mpz_sd_selatan',
        status: 'COMPLETED',
        createdAt: isoOffsetMinutes(45),
        arrivedAt: isoOffsetMinutes(32),
        calledAt: isoOffsetMinutes(28),
        completedAt: isoOffsetMinutes(24),
        codeHash: '',
        codeExpiresAt: 0,
        attempts: 0,
      },
      {
        id: 'mpr_sd_called_1',
        tenantId: tenantA,
        schoolId: sdId,
        studentIds: ['std_003'],
        readyIds: ['std_003'],
        guardianUserId: 'usr_parent_bagas',
        collectorName: 'Lestari Handayani (Ibu Kandung)',
        plate: 'B 1945 NST',
        date: today,
        slotId: 'mps_sd_g3',
        zoneId: 'mpz_sd_utara',
        status: 'CALLED',
        createdAt: isoOffsetMinutes(25),
        arrivedAt: isoOffsetMinutes(12),
        calledAt: isoOffsetMinutes(3),
        codeHash: sha256('DEMO1234ABCD'),
        codeExpiresAt: nowMs + 2 * 3600000,
        attempts: 0,
      },
      {
        id: 'mpr_sd_arrived_1',
        tenantId: tenantA,
        schoolId: sdId,
        studentIds: ['std_004'],
        readyIds: [],
        guardianUserId: 'usr_parent_kirana',
        collectorName: 'Dwi Santoso (Ayah)',
        plate: 'B 2480 KRN',
        date: today,
        slotId: 'mps_sd_g3',
        status: 'ARRIVED',
        createdAt: isoOffsetMinutes(20),
        arrivedAt: isoOffsetMinutes(8),
        codeHash: sha256('DEMO5678EFGH'),
        codeExpiresAt: nowMs + 2 * 3600000,
        attempts: 0,
      },
      {
        id: 'mpr_sd_arrived_2',
        tenantId: tenantA,
        schoolId: sdId,
        studentIds: ['std_005', 'std_006'],
        readyIds: ['std_005'],
        guardianUserId: 'usr_parent_rafi',
        collectorName: 'Rudi Hakim (Paman / Delegasi)',
        plate: 'B 8821 RFZ',
        date: today,
        slotId: 'mps_sd_g3',
        status: 'ARRIVED',
        createdAt: isoOffsetMinutes(16),
        arrivedAt: isoOffsetMinutes(5),
        codeHash: sha256('DEMO9012IJKL'),
        codeExpiresAt: nowMs + 2 * 3600000,
        attempts: 0,
      },
      {
        id: 'mpr_sd_req_1',
        tenantId: tenantA,
        schoolId: sdId,
        studentIds: ['std_007'],
        readyIds: [],
        guardianUserId: 'usr_parent_danendra',
        collectorName: 'Haryo Mahesa (Ayah)',
        plate: 'B 7710 DNM',
        date: today,
        slotId: 'mps_sd_g3',
        status: 'REQUESTED',
        createdAt: isoOffsetMinutes(10),
        arrivalRequestedAt: isoOffsetMinutes(2),
        codeHash: sha256('DEMO3456MNOP'),
        codeExpiresAt: nowMs + 2 * 3600000,
        attempts: 0,
      },
    ];

    // 16 historical completed pickups across the last 12 days so AI Queue Forecast = HIGH
    // and SLA Report displays rich waiting/handover averages & daily trends.
    const histSpecs: Array<{
      daysAgo: number; hour: number; min: number; waitMin: number; callMin: number;
      studentId: string; guardianUserId: string; collector: string; plate: string; zoneId: string; slotId: string;
    }> = [
      { daysAgo: 1, hour: 12, min: 40, waitMin: 4, callMin: 3, studentId: 'std_002', guardianUserId: 'usr_parent_nadia', collector: 'Hendra Gunawan', plate: 'B 1122 NDG', zoneId: 'mpz_sd_utara', slotId: 'mps_sd_g1' },
      { daysAgo: 1, hour: 13, min: 35, waitMin: 6, callMin: 3, studentId: 'std_003', guardianUserId: 'usr_parent_bagas', collector: 'Lestari Handayani', plate: 'B 1945 NST', zoneId: 'mpz_sd_selatan', slotId: 'mps_sd_g2' },
      { daysAgo: 1, hour: 14, min: 35, waitMin: 8, callMin: 4, studentId: 'std_004', guardianUserId: 'usr_parent_kirana', collector: 'Dwi Santoso', plate: 'B 2480 KRN', zoneId: 'mpz_sd_utara', slotId: 'mps_sd_g3' },
      { daysAgo: 1, hour: 14, min: 45, waitMin: 7, callMin: 3, studentId: 'std_005', guardianUserId: 'usr_parent_rafi', collector: 'Rudi Hakim', plate: 'B 8821 RFZ', zoneId: 'mpz_sd_timur', slotId: 'mps_sd_g3' },
      { daysAgo: 2, hour: 12, min: 45, waitMin: 5, callMin: 2, studentId: 'std_007', guardianUserId: 'usr_parent_danendra', collector: 'Haryo Mahesa', plate: 'B 7710 DNM', zoneId: 'mpz_sd_utara', slotId: 'mps_sd_g1' },
      { daysAgo: 2, hour: 13, min: 40, waitMin: 6, callMin: 3, studentId: 'std_008', guardianUserId: 'usr_parent_calista', collector: 'Dewi Anjani', plate: 'B 5109 CLS', zoneId: 'mpz_sd_selatan', slotId: 'mps_sd_g2' },
      { daysAgo: 2, hour: 14, min: 32, waitMin: 9, callMin: 4, studentId: 'std_003', guardianUserId: 'usr_parent_bagas', collector: 'Lestari Handayani', plate: 'B 1945 NST', zoneId: 'mpz_sd_utara', slotId: 'mps_sd_g3' },
      { daysAgo: 3, hour: 14, min: 38, waitMin: 11, callMin: 5, studentId: 'std_004', guardianUserId: 'usr_parent_kirana', collector: 'Dwi Santoso', plate: 'B 2480 KRN', zoneId: 'mpz_sd_timur', slotId: 'mps_sd_g3' },
      { daysAgo: 3, hour: 14, min: 48, waitMin: 6, callMin: 3, studentId: 'std_006', guardianUserId: 'usr_parent_rafi', collector: 'Rudi Hakim', plate: 'B 8821 RFZ', zoneId: 'mpz_sd_utara', slotId: 'mps_sd_g3' },
      { daysAgo: 4, hour: 13, min: 42, waitMin: 5, callMin: 3, studentId: 'std_002', guardianUserId: 'usr_parent_nadia', collector: 'Hendra Gunawan', plate: 'B 1122 NDG', zoneId: 'mpz_sd_selatan', slotId: 'mps_sd_g2' },
      { daysAgo: 4, hour: 14, min: 40, waitMin: 7, callMin: 3, studentId: 'std_007', guardianUserId: 'usr_parent_danendra', collector: 'Haryo Mahesa', plate: 'B 7710 DNM', zoneId: 'mpz_sd_utara', slotId: 'mps_sd_g3' },
      { daysAgo: 5, hour: 14, min: 35, waitMin: 6, callMin: 2, studentId: 'std_008', guardianUserId: 'usr_parent_calista', collector: 'Dewi Anjani', plate: 'B 5109 CLS', zoneId: 'mpz_sd_utara', slotId: 'mps_sd_g3' },
      { daysAgo: 5, hour: 15, min: 40, waitMin: 4, callMin: 2, studentId: 'std_003', guardianUserId: 'usr_parent_bagas', collector: 'Lestari Handayani', plate: 'B 1945 NST', zoneId: 'mpz_sd_timur', slotId: 'mps_sd_ekskul' },
      { daysAgo: 6, hour: 14, min: 30, waitMin: 8, callMin: 3, studentId: 'std_004', guardianUserId: 'usr_parent_kirana', collector: 'Dwi Santoso', plate: 'B 2480 KRN', zoneId: 'mpz_sd_utara', slotId: 'mps_sd_g3' },
      { daysAgo: 8, hour: 14, min: 42, waitMin: 5, callMin: 3, studentId: 'std_005', guardianUserId: 'usr_parent_rafi', collector: 'Rudi Hakim', plate: 'B 8821 RFZ', zoneId: 'mpz_sd_selatan', slotId: 'mps_sd_g3' },
      { daysAgo: 10, hour: 14, min: 36, waitMin: 6, callMin: 3, studentId: 'std_007', guardianUserId: 'usr_parent_danendra', collector: 'Haryo Mahesa', plate: 'B 7710 DNM', zoneId: 'mpz_sd_utara', slotId: 'mps_sd_g3' },
    ];

    const histPickups: PickupRequest[] = histSpecs.map((h, idx) => {
      const arrivedIso = histTimestamp(h.daysAgo, h.hour, h.min);
      const createdIso = new Date(Date.parse(arrivedIso) - 12 * 60000).toISOString();
      const calledIso = new Date(Date.parse(arrivedIso) + h.waitMin * 60000).toISOString();
      const completedIso = new Date(Date.parse(calledIso) + h.callMin * 60000).toISOString();
      return {
        id: `mpr_sd_hist_${String(idx + 1).padStart(2, '0')}`,
        tenantId: tenantA,
        schoolId: sdId,
        studentIds: [h.studentId],
        readyIds: [h.studentId],
        guardianUserId: h.guardianUserId,
        collectorName: h.collector,
        plate: h.plate,
        date: jakartaDay(-h.daysAgo),
        slotId: h.slotId,
        zoneId: h.zoneId,
        status: 'COMPLETED',
        createdAt: createdIso,
        arrivedAt: arrivedIso,
        calledAt: calledIso,
        completedAt: completedIso,
        codeHash: '',
        codeExpiresAt: 0,
        attempts: 0,
      };
    });

    // Multi-school sample pickups for SMP, SMA & Mandiri Harapan
    const otherSchoolPickups: PickupRequest[] = [
      {
        id: 'mpr_smp_active_1',
        tenantId: tenantA,
        schoolId: smpId,
        studentIds: ['std_smp_001'],
        readyIds: ['std_smp_001'],
        guardianUserId: 'usr_smp_principal',
        collectorName: 'Wali Alvaro Bintang',
        plate: 'B 4412 SMP',
        date: today,
        slotId: 'mps_smp_g1',
        zoneId: 'mpz_smp_utama',
        status: 'CALLED',
        createdAt: isoOffsetMinutes(18),
        arrivedAt: isoOffsetMinutes(9),
        calledAt: isoOffsetMinutes(2),
        codeHash: sha256('SMP123456789'),
        codeExpiresAt: nowMs + 2 * 3600000,
        attempts: 0,
      },
      {
        id: 'mpr_mnd_active_1',
        tenantId: tenantB,
        schoolId: mandiriId,
        studentIds: ['std_mandiri_001'],
        readyIds: ['std_mandiri_001'],
        guardianUserId: 'usr_mandiri_principal',
        collectorName: 'Wali Farhan Maulana',
        plate: 'D 1789 MND',
        date: today,
        slotId: 'mps_mnd_g1',
        zoneId: 'mpz_mnd_dago',
        status: 'ARRIVED',
        createdAt: isoOffsetMinutes(14),
        arrivedAt: isoOffsetMinutes(6),
        codeHash: sha256('MND123456789'),
        codeExpiresAt: nowMs + 2 * 3600000,
        attempts: 0,
      },
    ];

    db.pickupRequests.push(...todayPickups, ...histPickups, ...otherSchoolPickups);
  }

  // ---------------------------------------------------------------------------
  // 6. Enrich Bus Passengers with Real Jakarta/Bandung GPS Stop Coordinates
  // ---------------------------------------------------------------------------
  const stopCoordsByStudent: Record<string, { latitude: number; longitude: number }> = {
    std_001: { latitude: -6.2654, longitude: 106.7836 }, // Pondok Indah Mall 1
    std_002: { latitude: -6.2738, longitude: 106.7445 }, // Bintaro Sektor 1
    std_003: { latitude: -6.1965, longitude: 106.8294 }, // Taman Menteng
    std_004: { latitude: -6.1984, longitude: 106.8414 }, // Stasiun Cikini
    std_005: { latitude: -6.1573, longitude: 106.9052 }, // Boulevard Kelapa Gading
    std_006: { latitude: -6.2442, longitude: 106.7981 }, // Blok M / Kebayoran Baru
    std_007: { latitude: -6.1682, longitude: 106.8511 }, // Kemayoran Selatan
    std_008: { latitude: -6.1438, longitude: 106.8764 }, // Sunter Danau Agung
    std_mandiri_001: { latitude: -6.8615, longitude: 107.5944 }, // Setiabudi Bandung
  };
  for (const bp of db.busPassengers) {
    if (!bp.stopLocation && stopCoordsByStudent[bp.studentId]) {
      bp.stopLocation = stopCoordsByStudent[bp.studentId];
    }
  }
  const extraBusPassengers = [
    {
      id: 'bpax_006',
      tenantId: tenantA,
      schoolId: sdId,
      routeId: 'trp_003',
      studentId: 'std_006',
      pickupPoint: 'Danau Sunter Selatan Blok B',
      dropoffPoint: 'Danau Sunter Selatan Blok B',
      stopLocation: stopCoordsByStudent.std_008,
      status: 'WAITING' as const,
    },
  ];
  for (const bp of extraBusPassengers) {
    if (!db.busPassengers.some(e => e.id === bp.id)) db.busPassengers.push(bp);
  }

  // ---------------------------------------------------------------------------
  // 7. Shuttle Trips — 2 Live Active GPS Trips, 1 Scheduled (VRP-Ready), 1 Completed
  // ---------------------------------------------------------------------------
  if (!db.shuttleTrips.some(t => t.schoolId === sdId)) {
    const trips: ShuttleTrip[] = [
      {
        id: 'trip_sd_live_1',
        tenantId: tenantA,
        schoolId: sdId,
        routeId: 'trp_001',
        driverId: 'usr_driver_slamet',
        assistantId: 'usr_assistant_rini',
        date: today,
        direction: 'TO_SCHOOL',
        status: 'ACTIVE',
        createdAt: isoOffsetMinutes(60),
        startedAt: isoOffsetMinutes(28),
        location: { latitude: -6.2385, longitude: 106.7998, accuracy: 8, at: nowMs - 15000 },
        passengers: [
          {
            studentId: 'std_001',
            pickupPoint: 'Pondok Indah Mall 1 (Halte Selatan)',
            dropoffPoint: 'SD Nusantara Jakarta',
            stopLocation: stopCoordsByStudent.std_001,
            status: 'BOARDED',
            boardedAt: isoOffsetMinutes(18),
            timeWindow: { start: '06:10', end: '06:25' },
          },
          {
            studentId: 'std_002',
            pickupPoint: 'Bintaro Sektor 1 (Halte Utama)',
            dropoffPoint: 'SD Nusantara Jakarta',
            stopLocation: stopCoordsByStudent.std_002,
            status: 'WAITING',
            approachingNotifiedAt: isoOffsetMinutes(2),
            timeWindow: { start: '06:25', end: '06:40' },
          },
        ],
      },
      {
        id: 'trip_sd_live_2',
        tenantId: tenantA,
        schoolId: sdId,
        routeId: 'trp_002',
        driverId: 'usr_driver_agus',
        assistantId: 'usr_assistant_sari',
        date: today,
        direction: 'TO_SCHOOL',
        status: 'ACTIVE',
        createdAt: isoOffsetMinutes(55),
        startedAt: isoOffsetMinutes(24),
        incident: '[DELAY] Kepadatan lalu lintas di Simpang Cikini (~8 menit).',
        location: { latitude: -6.1972, longitude: 106.8364, accuracy: 11, at: nowMs - 22000 },
        passengers: [
          {
            studentId: 'std_003',
            pickupPoint: 'Taman Menteng Sisi Timur',
            dropoffPoint: 'SD Nusantara Jakarta',
            stopLocation: stopCoordsByStudent.std_003,
            status: 'BOARDED',
            boardedAt: isoOffsetMinutes(14),
            timeWindow: { start: '06:15', end: '06:30' },
          },
          {
            studentId: 'std_004',
            pickupPoint: 'Stasiun Cikini Pintu Selatan',
            dropoffPoint: 'SD Nusantara Jakarta',
            stopLocation: stopCoordsByStudent.std_004,
            status: 'WAITING',
            timeWindow: { start: '06:25', end: '06:40' },
          },
        ],
      },
      {
        id: 'trip_sd_sched_3',
        tenantId: tenantA,
        schoolId: sdId,
        routeId: 'trp_003',
        driverId: 'usr_driver_darto',
        assistantId: 'usr_assistant_rini',
        date: today,
        direction: 'TO_HOME',
        status: 'SCHEDULED',
        createdAt: isoOffsetMinutes(90),
        passengers: [
          {
            studentId: 'std_005',
            pickupPoint: 'SD Nusantara Jakarta',
            dropoffPoint: 'Boulevard Kelapa Gading Blok M',
            stopLocation: stopCoordsByStudent.std_005,
            status: 'WAITING',
            timeWindow: { start: '14:45', end: '15:15' },
          },
          {
            studentId: 'std_006',
            pickupPoint: 'SD Nusantara Jakarta',
            dropoffPoint: 'Danau Sunter Selatan Blok B',
            stopLocation: stopCoordsByStudent.std_008,
            status: 'WAITING',
            timeWindow: { start: '14:35', end: '15:00' },
          },
        ],
      },
      {
        id: 'trip_sd_done_prev',
        tenantId: tenantA,
        schoolId: sdId,
        routeId: 'trp_001',
        driverId: 'usr_driver_slamet',
        assistantId: 'usr_assistant_rini',
        date: yesterday,
        direction: 'TO_HOME',
        status: 'COMPLETED',
        createdAt: histTimestamp(1, 14, 15),
        startedAt: histTimestamp(1, 14, 35),
        endedAt: histTimestamp(1, 15, 22),
        passengers: [
          {
            studentId: 'std_001',
            pickupPoint: 'SD Nusantara Jakarta',
            dropoffPoint: 'Pondok Indah Mall 1 (Halte Selatan)',
            stopLocation: stopCoordsByStudent.std_001,
            status: 'DROPPED_OFF',
            boardedAt: histTimestamp(1, 14, 36),
            droppedAt: histTimestamp(1, 15, 18),
          },
          {
            studentId: 'std_002',
            pickupPoint: 'SD Nusantara Jakarta',
            dropoffPoint: 'Bintaro Sektor 1 (Halte Utama)',
            stopLocation: stopCoordsByStudent.std_002,
            status: 'DROPPED_OFF',
            boardedAt: histTimestamp(1, 14, 37),
            droppedAt: histTimestamp(1, 15, 21),
          },
        ],
      },
      {
        id: 'trip_mnd_live_1',
        tenantId: tenantB,
        schoolId: mandiriId,
        routeId: 'trp_mnd_001',
        driverId: 'usr_driver_asep',
        date: today,
        direction: 'TO_SCHOOL',
        status: 'ACTIVE',
        createdAt: isoOffsetMinutes(40),
        startedAt: isoOffsetMinutes(20),
        location: { latitude: -6.8712, longitude: 107.6061, accuracy: 9, at: nowMs - 18000 },
        passengers: [
          {
            studentId: 'std_mandiri_001',
            pickupPoint: 'Terminal Ledeng / Setiabudi',
            dropoffPoint: 'SMA Mandiri Harapan Bandung',
            stopLocation: stopCoordsByStudent.std_mandiri_001,
            status: 'BOARDED',
            boardedAt: isoOffsetMinutes(12),
          },
        ],
      },
    ];
    db.shuttleTrips.push(...trips);
  }

  // ---------------------------------------------------------------------------
  // 8. Shuttle Subscription Fares & Midtrans Payment History
  //    (std_001 intentionally has no current-month invoice so parent can test checkout)
  // ---------------------------------------------------------------------------
  if (!db.moveFares.some(f => f.schoolId === sdId)) {
    const fares: MoveFare[] = [
      { id: 'mfare_sd_001', tenantId: tenantA, schoolId: sdId, routeId: 'trp_001', monthlyAmount: 450000, active: true, updatedAt: nowIso },
      { id: 'mfare_sd_002', tenantId: tenantA, schoolId: sdId, routeId: 'trp_002', monthlyAmount: 375000, active: true, updatedAt: nowIso },
      { id: 'mfare_sd_003', tenantId: tenantA, schoolId: sdId, routeId: 'trp_003', monthlyAmount: 420000, active: true, updatedAt: nowIso },
      { id: 'mfare_mnd_001', tenantId: tenantB, schoolId: mandiriId, routeId: 'trp_mnd_001', monthlyAmount: 400000, active: true, updatedAt: nowIso },
    ];
    db.moveFares.push(...fares);
  }

  if (!db.movePayments.some(p => p.schoolId === sdId)) {
    const payments: MovePayment[] = [
      // Previous month (all settled)
      { id: 'mpay_sd_prev_01', tenantId: tenantA, schoolId: sdId, studentId: 'std_001', guardianUserId: 'usr_parent_sarah', routeId: 'trp_001', period: prevMonth, amount: 450000, status: 'PAID', checkoutState: 'READY', providerStatus: 'settlement', createdAt: histTimestamp(32, 9, 0), paidAt: histTimestamp(31, 10, 15), checkedAt: histTimestamp(31, 10, 15) },
      { id: 'mpay_sd_prev_02', tenantId: tenantA, schoolId: sdId, studentId: 'std_002', guardianUserId: 'usr_parent_nadia', routeId: 'trp_001', period: prevMonth, amount: 450000, status: 'PAID', checkoutState: 'READY', providerStatus: 'settlement', createdAt: histTimestamp(32, 9, 5), paidAt: histTimestamp(30, 14, 20), checkedAt: histTimestamp(30, 14, 20) },
      { id: 'mpay_sd_prev_03', tenantId: tenantA, schoolId: sdId, studentId: 'std_003', guardianUserId: 'usr_parent_bagas', routeId: 'trp_002', period: prevMonth, amount: 375000, status: 'PAID', checkoutState: 'READY', providerStatus: 'settlement', createdAt: histTimestamp(32, 9, 10), paidAt: histTimestamp(29, 11, 5), checkedAt: histTimestamp(29, 11, 5) },
      { id: 'mpay_sd_prev_04', tenantId: tenantA, schoolId: sdId, studentId: 'std_004', guardianUserId: 'usr_parent_kirana', routeId: 'trp_002', period: prevMonth, amount: 375000, status: 'PAID', checkoutState: 'READY', providerStatus: 'settlement', createdAt: histTimestamp(32, 9, 15), paidAt: histTimestamp(28, 16, 40), checkedAt: histTimestamp(28, 16, 40) },
      { id: 'mpay_sd_prev_05', tenantId: tenantA, schoolId: sdId, studentId: 'std_005', guardianUserId: 'usr_parent_rafi', routeId: 'trp_003', period: prevMonth, amount: 420000, status: 'PAID', checkoutState: 'READY', providerStatus: 'settlement', createdAt: histTimestamp(32, 9, 20), paidAt: histTimestamp(27, 8, 50), checkedAt: histTimestamp(27, 8, 50) },
      // Current month (diverse states: PAID, PENDING, REVIEW, CANCELLED/expire)
      { id: 'mpay_sd_cur_02', tenantId: tenantA, schoolId: sdId, studentId: 'std_002', guardianUserId: 'usr_parent_nadia', routeId: 'trp_001', period: currentMonth, amount: 450000, status: 'PAID', checkoutState: 'READY', providerStatus: 'settlement', createdAt: histTimestamp(5, 8, 0), paidAt: histTimestamp(4, 13, 10), checkedAt: histTimestamp(4, 13, 10) },
      { id: 'mpay_sd_cur_03', tenantId: tenantA, schoolId: sdId, studentId: 'std_003', guardianUserId: 'usr_parent_bagas', routeId: 'trp_002', period: currentMonth, amount: 375000, status: 'PENDING', checkoutState: 'READY', providerStatus: 'pending', createdAt: histTimestamp(3, 8, 10) },
      { id: 'mpay_sd_cur_04', tenantId: tenantA, schoolId: sdId, studentId: 'std_004', guardianUserId: 'usr_parent_kirana', routeId: 'trp_002', period: currentMonth, amount: 225000, status: 'PAID', checkoutState: 'READY', providerStatus: 'settlement', createdAt: histTimestamp(4, 9, 0), paidAt: histTimestamp(3, 15, 25), checkedAt: histTimestamp(3, 15, 25) },
      { id: 'mpay_sd_cur_05', tenantId: tenantA, schoolId: sdId, studentId: 'std_005', guardianUserId: 'usr_parent_rafi', routeId: 'trp_003', period: currentMonth, amount: 420000, status: 'REVIEW', checkoutState: 'READY', providerStatus: 'refund', createdAt: histTimestamp(6, 10, 0), checkedAt: histTimestamp(1, 11, 30) },
      { id: 'mpay_sd_cur_06', tenantId: tenantA, schoolId: sdId, studentId: 'std_006', guardianUserId: 'usr_parent_rafi', routeId: 'trp_003', period: currentMonth, amount: 252000, status: 'PENDING', checkoutState: 'READY', providerStatus: 'INVOICE_GENERATED', createdAt: histTimestamp(2, 8, 0) },
      { id: 'mpay_sd_cur_07', tenantId: tenantA, schoolId: sdId, studentId: 'std_003', guardianUserId: 'usr_parent_bagas', routeId: 'trp_002', period: currentMonth, amount: 375000, status: 'CANCELLED', checkoutState: 'READY', providerStatus: 'expire', createdAt: histTimestamp(7, 8, 30), checkedAt: histTimestamp(5, 8, 30) },
      // Tenant B sample
      { id: 'mpay_mnd_cur_01', tenantId: tenantB, schoolId: mandiriId, studentId: 'std_mandiri_001', guardianUserId: 'usr_mandiri_principal', routeId: 'trp_mnd_001', period: currentMonth, amount: 400000, status: 'PAID', checkoutState: 'READY', providerStatus: 'settlement', createdAt: histTimestamp(4, 9, 0), paidAt: histTimestamp(3, 11, 0), checkedAt: histTimestamp(3, 11, 0) },
    ];
    db.movePayments.push(...payments);
  }

  // ---------------------------------------------------------------------------
  // 9. IoT & Smart School Gate Devices (All 11 Kinds) + Telemetry Events
  // ---------------------------------------------------------------------------
  if (!db.moveDevices.some(d => d.schoolId === sdId)) {
    const devices: MoveDevice[] = [
      { id: 'mdev_sd_gps_01', tenantId: tenantA, schoolId: sdId, name: 'GPS Tracker Armada 01 (Teltonika FMB920)', kind: 'GPS', routeId: 'trp_001', keyHash: sha256('demo-key-gps-01'), active: true, createdAt: histTimestamp(30, 8, 0), lastSeenAt: nowMs - 15000, lastSequence: 1420 },
      { id: 'mdev_sd_native_01', tenantId: tenantA, schoolId: sdId, name: 'Android Tracking — Pak Slamet', kind: 'NATIVE', driverId: 'usr_driver_slamet', keyHash: sha256('demo-key-native-01'), active: true, createdAt: histTimestamp(25, 8, 0), lastSeenAt: nowMs - 22000, lastSequence: 865 },
      { id: 'mdev_sd_anpr_01', tenantId: tenantA, schoolId: sdId, name: 'Kamera ANPR Gerbang Utara', kind: 'ANPR', zoneId: 'mpz_sd_utara', keyHash: sha256('demo-key-anpr-01'), active: true, createdAt: histTimestamp(40, 8, 0), lastSeenAt: nowMs - 30000, lastSequence: 512 },
      { id: 'mdev_sd_rfid_01', tenantId: tenantA, schoolId: sdId, name: 'Reader RFID Kartu Siswa Gerbang Utama', kind: 'RFID', zoneId: 'mpz_sd_utara', keyHash: sha256('demo-key-rfid-01'), active: true, createdAt: histTimestamp(40, 8, 0), lastSeenAt: nowMs - 45000, lastSequence: 1290 },
      { id: 'mdev_sd_park_01', tenantId: tenantA, schoolId: sdId, name: 'Sensor Parkir Ultrasonik Zona Utara', kind: 'PARKING', zoneId: 'mpz_sd_utara', keyHash: sha256('demo-key-park-01'), active: true, createdAt: histTimestamp(35, 8, 0), lastSeenAt: nowMs - 18000, lastSequence: 3104 },
      { id: 'mdev_sd_cctv_01', tenantId: tenantA, schoolId: sdId, name: 'Kamera CCTV Selasar Drop-Off', kind: 'CCTV', zoneId: 'mpz_sd_selatan', viewerUrl: 'https://cctv.yayasannusantara.sch.id/selasar', keyHash: sha256('demo-key-cctv-01'), active: true, createdAt: histTimestamp(45, 8, 0), lastSeenAt: nowMs - 40000, lastSequence: 740 },
      { id: 'mdev_sd_nvr_01', tenantId: tenantA, schoolId: sdId, name: 'NVR / VMS Ruang Keamanan Utama', kind: 'NVR_VMS', zoneId: 'mpz_sd_utara', viewerUrl: 'https://nvr.yayasannusantara.sch.id/live', keyHash: sha256('demo-key-nvr-01'), active: true, createdAt: histTimestamp(45, 8, 0), lastSeenAt: nowMs - 50000, lastSequence: 410 },
      { id: 'mdev_sd_gate_01', tenantId: tenantA, schoolId: sdId, name: 'Palang Otomatis Gerbang Utara', kind: 'GATE_BARRIER', zoneId: 'mpz_sd_utara', keyHash: sha256('demo-key-gate-01'), active: true, createdAt: histTimestamp(38, 8, 0), lastSeenAt: nowMs - 25000, lastSequence: 932 },
      { id: 'mdev_sd_esp_01', tenantId: tenantA, schoolId: sdId, name: 'Node ESP32 Parkir Zona Timur', kind: 'ESP32', zoneId: 'mpz_sd_timur', keyHash: sha256('demo-key-esp-01'), active: true, createdAt: histTimestamp(20, 8, 0), lastSeenAt: nowMs - 240000, lastSequence: 618 },
      { id: 'mdev_sd_led_01', tenantId: tenantA, schoolId: sdId, name: 'Papan LED Digital Signage Lobby', kind: 'LED_SIGNAGE', zoneId: 'mpz_sd_utara', keyHash: sha256('demo-key-led-01'), active: true, createdAt: histTimestamp(15, 8, 0), lastSeenAt: nowMs - 12000, lastSequence: 205 },
      { id: 'mdev_sd_mqtt_01', tenantId: tenantA, schoolId: sdId, name: 'MQTT Edge Gateway Pos Satpam', kind: 'MQTT_GATEWAY', zoneId: 'mpz_sd_utara', keyHash: sha256('demo-key-mqtt-01'), active: true, createdAt: histTimestamp(30, 8, 0), lastSeenAt: nowMs - 10000, lastSequence: 4210 },
      { id: 'mdev_mnd_gps_01', tenantId: tenantB, schoolId: mandiriId, name: 'GPS Tracker Bus Dago 01', kind: 'GPS', routeId: 'trp_mnd_001', keyHash: sha256('demo-key-mnd-gps'), active: true, createdAt: histTimestamp(20, 8, 0), lastSeenAt: nowMs - 18000, lastSequence: 510 },
    ];
    db.moveDevices.push(...devices);
  }

  if (!db.moveDeviceEvents.some(e => e.schoolId === sdId)) {
    const events: MoveDeviceEvent[] = [
      { id: 'mevt_sd_01', tenantId: tenantA, schoolId: sdId, deviceId: 'mdev_sd_anpr_01', kind: 'ANPR', at: nowMs - 30000, sequence: 512, payload: { plate: 'B 1945 NST', confidence: 0.96, pickupIds: ['mpr_sd_called_1'], zoneId: 'mpz_sd_utara' } },
      { id: 'mevt_sd_02', tenantId: tenantA, schoolId: sdId, deviceId: 'mdev_sd_rfid_01', kind: 'RFID', at: nowMs - 45000, sequence: 1290, payload: { studentIds: ['std_003'], zoneId: 'mpz_sd_utara' } },
      { id: 'mevt_sd_03', tenantId: tenantA, schoolId: sdId, deviceId: 'mdev_sd_park_01', kind: 'PARKING', at: nowMs - 18000, sequence: 3104, payload: { occupied: 2, zoneId: 'mpz_sd_utara' } },
      { id: 'mevt_sd_04', tenantId: tenantA, schoolId: sdId, deviceId: 'mdev_sd_gate_01', kind: 'GATE_BARRIER', at: nowMs - 25000, sequence: 932, payload: { state: 'OPEN', trigger: 'OPERATOR', zoneId: 'mpz_sd_utara' } },
      { id: 'mevt_sd_05', tenantId: tenantA, schoolId: sdId, deviceId: 'mdev_sd_cctv_01', kind: 'CCTV', at: nowMs - 40000, sequence: 740, payload: { event: 'VEHICLE_DETECTED', zoneId: 'mpz_sd_selatan' } },
      { id: 'mevt_sd_06', tenantId: tenantA, schoolId: sdId, deviceId: 'mdev_sd_nvr_01', kind: 'NVR_VMS', at: nowMs - 50000, sequence: 410, payload: { event: 'RECORDING_OK', channel: 'CH-01', retentionHours: 336, zoneId: 'mpz_sd_utara' } },
      { id: 'mevt_sd_07', tenantId: tenantA, schoolId: sdId, deviceId: 'mdev_sd_esp_01', kind: 'ESP32', at: nowMs - 240000, sequence: 618, payload: { sensorType: 'ULTRASONIC_PARKING', value: 42, batteryPct: 18, rssi: -74, zoneId: 'mpz_sd_timur' } },
      { id: 'mevt_sd_08', tenantId: tenantA, schoolId: sdId, deviceId: 'mdev_sd_led_01', kind: 'LED_SIGNAGE', at: nowMs - 12000, sequence: 205, payload: { displayState: 'SYNCED', displayedQueueCount: 3, brightness: 80, zoneId: 'mpz_sd_utara' } },
      { id: 'mevt_sd_09', tenantId: tenantA, schoolId: sdId, deviceId: 'mdev_sd_mqtt_01', kind: 'MQTT_GATEWAY', at: nowMs - 10000, sequence: 4210, payload: { brokerStatus: 'CONNECTED', connectedNodes: 6, zoneId: 'mpz_sd_utara' } },
    ];
    db.moveDeviceEvents.push(...events);
  }
}
