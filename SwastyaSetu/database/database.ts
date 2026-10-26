import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import * as SQLite from "expo-sqlite";
import {
  fetchAssignedCasesFromBackend,
  createPatientOnBackend,
  submitVisitProofToBackend,
  fetchEarningsFromBackend,
  updateAppointmentStatusOnBackend,
} from "../lib/api";

async function getLoggedWorker() {
  try {
    const raw = await AsyncStorage.getItem("current_worker");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export type Patient = {
  id: number;
  supabaseId?: string | number | null; // Database column alias for remote backend/Neon patient ID
  remoteId?: string | number | null;
  fullName: string;
  age: string;
  gender: string;
  phone: string;
  address: string;
  village: string;
  healthId: string;
  pregnant: number;
  highRisk: number;
  notes: string;
  createdAt: string;
  synced: number;
  latitude?: number | null;
  longitude?: number | null;
  locationAccuracy?: number | null;
};

export type AppointmentRequest = {
  id: string | number;
  patientId: string | number;
  workerId: string | null;
  serviceArea: string;
  householdAddress: string | null;
  householdLatitude: number | null;
  householdLongitude: number | null;
  householdLocationAccuracy: number | null;
  requestedServices: string[];
  preferredDate: string | null;
  preferredStartTime: string | null;
  preferredEndTime: string | null;
  status:
    | 'REQUESTED'
    | 'ASSIGNED'
    | 'WORKER_CONFIRMED'
    | 'USER_CONFIRMED'
    | 'COMPLETED'
    | 'CANCELLED'
    | 'RESCHEDULE_REQUESTED';
  priority?: 'HIGH' | 'NORMAL' | string;
  patient?: any;
  workerConfirmedAt: string | null;
  userConfirmedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Visit = {
  id: number;
  patientId: number;
  appointmentId?: string | null;
  temperature: string;
  bp: string;
  pulse: string;
  spo2: string;
  weight: string;
  pregnant: number;
  vaccinationDue: number;
  malnutritionRisk: number;
  highRisk: number;
  symptoms: string;
  notes: string;
  createdAt: string;
  synced: number;
  checkInTime?: string;
  checkOutTime?: string;
  checkInLatitude?: number | null;
  checkInLongitude?: number | null;
  checkOutLatitude?: number | null;
  checkOutLongitude?: number | null;
  checkInAccuracy?: number | null;
  checkOutAccuracy?: number | null;
  distanceFromHousehold?: number | null;
  proofStatus?: "verified" | "pending" | "suspicious" | string;
  incentiveAmount?: number;
  incentiveStatus?: string;
  photoUri?: string | null;
  photoWatermark?: string | null;
  abhaVerified?: number | boolean;
  verifiedAbhaId?: string | null;
  abhaBypassReason?: string | null;
  photoBase64?: string | null;
  lengthCm?: string | null;
  muacCm?: string | null;
  feedingHistory?: string | null;
  nutritionNotes?: string | null;
  referralNeeded?: number | boolean;
  followUpDueDate?: string | null;
};

let db: SQLite.SQLiteDatabase | null = null;
let dbInitPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDatabase() {
  if (db) return db;
  if (dbInitPromise) return dbInitPromise;

  dbInitPromise = (async () => {
    const database = await SQLite.openDatabaseAsync("swasthyasetu.db");

  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS patients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supabaseId TEXT,
      fullName TEXT NOT NULL,
      age TEXT NOT NULL,
      gender TEXT NOT NULL,
      phone TEXT DEFAULT '',
      address TEXT DEFAULT '',
      village TEXT NOT NULL,
      healthId TEXT DEFAULT '',
      pregnant INTEGER DEFAULT 0,
      highRisk INTEGER DEFAULT 0,
      notes TEXT DEFAULT '',
      createdAt TEXT NOT NULL,
      synced INTEGER DEFAULT 0,
      latitude REAL,
      longitude REAL,
      locationAccuracy REAL
    );
  `);

  // Migrate older installs safely by checking the schema before adding columns.
  // This avoids duplicate-column ALTER TABLE calls, which can crash some Expo SQLite builds.
  const patientInfo = await database.getAllAsync<{ name: string; type: string }>(
    `PRAGMA table_info(patients)`
  );
  const patientColumns = new Set(patientInfo.map((column) => column.name));

  // supabaseId must be TEXT — Neon family member ids are cuid strings, not integers
  const patientMigrations = [
    ["supabaseId", "TEXT"],
    ["latitude", "REAL"],
    ["longitude", "REAL"],
    ["locationAccuracy", "REAL"],
  ] as const;

  // Older installs created supabaseId as INTEGER — recreate as TEXT if needed
  try {
    const sidCol = patientInfo.find((c) => c.name === "supabaseId");
    const sidType = String(sidCol?.type || "").toUpperCase();
    if (patientColumns.has("supabaseId") && sidType.includes("INT")) {
      await database.execAsync(`
        CREATE TABLE IF NOT EXISTS patients_id_fix (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          supabaseId TEXT,
          fullName TEXT NOT NULL,
          age TEXT NOT NULL,
          gender TEXT NOT NULL,
          phone TEXT DEFAULT '',
          address TEXT DEFAULT '',
          village TEXT NOT NULL,
          healthId TEXT DEFAULT '',
          pregnant INTEGER DEFAULT 0,
          highRisk INTEGER DEFAULT 0,
          notes TEXT DEFAULT '',
          createdAt TEXT NOT NULL,
          synced INTEGER DEFAULT 0,
          latitude REAL,
          longitude REAL,
          locationAccuracy REAL
        );
      `);
      await database.execAsync(`
        INSERT INTO patients_id_fix (
          id, supabaseId, fullName, age, gender, phone, address, village, healthId,
          pregnant, highRisk, notes, createdAt, synced, latitude, longitude, locationAccuracy
        )
        SELECT
          id, CAST(supabaseId AS TEXT), fullName, age, gender, phone, address, village, healthId,
          pregnant, highRisk, notes, createdAt, synced, latitude, longitude, locationAccuracy
        FROM patients;
      `);
      await database.execAsync(`DROP TABLE patients;`);
      await database.execAsync(`ALTER TABLE patients_id_fix RENAME TO patients;`);
    }
  } catch (migrateErr) {
    console.warn("supabaseId TEXT migration notice:", migrateErr);
  }

  for (const [name, type] of patientMigrations) {
    if (!patientColumns.has(name)) {
      await database.execAsync(`ALTER TABLE patients ADD COLUMN ${name} ${type}`);
    }
  }

  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS visits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patientId INTEGER NOT NULL,
      temperature TEXT DEFAULT '',
      bp TEXT DEFAULT '',
      pulse TEXT DEFAULT '',
      spo2 TEXT DEFAULT '',
      weight TEXT DEFAULT '',
      pregnant INTEGER DEFAULT 0,
      vaccinationDue INTEGER DEFAULT 0,
      malnutritionRisk INTEGER DEFAULT 0,
      highRisk INTEGER DEFAULT 0,
      symptoms TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      createdAt TEXT NOT NULL,
      synced INTEGER DEFAULT 0,
      checkInTime TEXT DEFAULT '',
      checkOutTime TEXT DEFAULT '',
      checkInLatitude REAL,
      checkInLongitude REAL,
      checkOutLatitude REAL,
      checkOutLongitude REAL,
      checkInAccuracy REAL,
      checkOutAccuracy REAL,
      distanceFromHousehold REAL,
      proofStatus TEXT DEFAULT 'pending',
      incentiveAmount REAL DEFAULT 0,
      incentiveStatus TEXT DEFAULT 'pending'
    );
  `);

  // Migrate visit columns using PRAGMA instead of blindly attempting ALTER TABLE.
  const visitInfo = await database.getAllAsync<{ name: string }>(`PRAGMA table_info(visits)`);
  const visitColumnNames = new Set(visitInfo.map((column) => column.name));

  const visitMigrations = [
    ["checkInTime", "TEXT DEFAULT ''"],
    ["checkOutTime", "TEXT DEFAULT ''"],
    ["checkInLatitude", "REAL"],
    ["checkInLongitude", "REAL"],
    ["checkOutLatitude", "REAL"],
    ["checkOutLongitude", "REAL"],
    ["checkInAccuracy", "REAL"],
    ["checkOutAccuracy", "REAL"],
    ["distanceFromHousehold", "REAL"],
    ["appointmentId", "TEXT DEFAULT ''"],
    ["proofStatus", "TEXT DEFAULT 'pending'"],
    ["incentiveAmount", "REAL DEFAULT 0"],
    ["incentiveStatus", "TEXT DEFAULT 'pending'"],
    ["photoUri", "TEXT DEFAULT ''"],
    ["photoWatermark", "TEXT DEFAULT ''"],
    ["abhaVerified", "INTEGER DEFAULT 0"],
    ["verifiedAbhaId", "TEXT DEFAULT ''"],
    ["abhaBypassReason", "TEXT DEFAULT ''"],
    ["photoBase64", "TEXT DEFAULT ''"],
    ["lengthCm", "TEXT DEFAULT ''"],
    ["muacCm", "TEXT DEFAULT ''"],
    ["feedingHistory", "TEXT DEFAULT ''"],
    ["nutritionNotes", "TEXT DEFAULT ''"],
    ["referralNeeded", "INTEGER DEFAULT 0"],
    ["followUpDueDate", "TEXT DEFAULT ''"],
  ] as const;

  for (const [name, definition] of visitMigrations) {
    if (!visitColumnNames.has(name)) {
      await database.execAsync(`ALTER TABLE visits ADD COLUMN ${name} ${definition}`);
    }
  }

    db = database;
    return database;
  })();

  try {
    return await dbInitPromise;
  } catch (error) {
    db = null;
    dbInitPromise = null;
    throw error;
  }
}

/**
 * Sequential execution queue to prevent concurrent NativeDatabase.prepareAsync calls.
 * This fixes the java.lang.NullPointerException in Expo SQLite on Android.
 */
let dbQueue: Promise<any> = Promise.resolve();

export function withDb<T>(operation: (database: SQLite.SQLiteDatabase) => Promise<T>): Promise<T> {
  const next = dbQueue.then(async () => {
    const database = await getDatabase();
    return operation(database);
  });
  dbQueue = next.then(() => {}, () => {});
  return next;
}

export async function addPatient(patient: {
  fullName: string;
  age: string;
  gender: string;
  phone: string;
  address: string;
  village: string;
  healthId: string;
  pregnant: boolean;
  highRisk: boolean;
  notes: string;
  latitude?: number | null;
  longitude?: number | null;
  locationAccuracy?: number | null;
  synced?: number;
  supabaseId?: string | null;
}) {
  return withDb(async (database) => {
    const result = await database.runAsync(
      `INSERT INTO patients (
        fullName, age, gender, phone, address, village, healthId,
        pregnant, highRisk, notes, createdAt, synced,
        latitude, longitude, locationAccuracy, supabaseId
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(patient.fullName || ''),
        String(patient.age || '30'),
        String(patient.gender || 'Other'),
        String(patient.phone || ''),
        String(patient.address || ''),
        String(patient.village || ''),
        String(patient.healthId || ''),
        patient.pregnant ? 1 : 0,
        patient.highRisk ? 1 : 0,
        String(patient.notes || ''),
        new Date().toISOString(),
        patient.synced !== undefined ? patient.synced : 0,
        typeof patient.latitude === 'number' ? patient.latitude : null,
        typeof patient.longitude === 'number' ? patient.longitude : null,
        typeof patient.locationAccuracy === 'number' ? patient.locationAccuracy : null,
        patient.supabaseId ? String(patient.supabaseId) : null,
      ]
    );
    return result.lastInsertRowId;
  });
}

export async function getPatients(): Promise<Patient[]> {
  return withDb(async (database) => {
    return database.getAllAsync<Patient>(
      `SELECT * FROM patients ORDER BY createdAt DESC`
    );
  });
}

export async function getPatientById(patientId: number): Promise<Patient | null> {
  return withDb(async (database) => {
    const patient = await database.getFirstAsync<Patient>(
      `SELECT * FROM patients WHERE id = ?`,
      [patientId]
    );
    return patient ?? null;
  });
}

export async function updatePatientLocation(
  patientId: number,
  latitude: number,
  longitude: number,
  locationAccuracy?: number | null
): Promise<boolean> {
  return withDb(async (database) => {
    await database.runAsync(
      `UPDATE patients SET latitude = ?, longitude = ?, locationAccuracy = ?, synced = 0 WHERE id = ?`,
      [latitude, longitude, locationAccuracy ?? null, patientId]
    );
    return true;
  });
}

export async function updatePatientHighRisk(
  patientId: number,
  highRisk: boolean
): Promise<boolean> {
  return withDb(async (database) => {
    await database.runAsync(
      `UPDATE patients SET highRisk = ?, synced = 0 WHERE id = ?`,
      [highRisk ? 1 : 0, patientId]
    );
    return true;
  });
}

export async function updatePatientPhone(
  patientId: number,
  phone: string
): Promise<boolean> {
  return withDb(async (database) => {
    await database.runAsync(
      `UPDATE patients SET phone = ?, synced = 0 WHERE id = ?`,
      [phone, patientId]
    );
    return true;
  });
}

export async function addVisit(visit: {
  patientId: number;
  temperature: string;
  bp: string;
  pulse: string;
  spo2: string;
  weight: string;
  pregnant: boolean;
  vaccinationDue: boolean;
  malnutritionRisk: boolean;
  highRisk: boolean;
  symptoms: string;
  notes: string;
  checkInTime: string;
  checkOutTime: string;
  checkInLatitude: number | null;
  checkInLongitude: number | null;
  checkOutLatitude: number | null;
  checkOutLongitude: number | null;
  checkInAccuracy: number | null;
  checkOutAccuracy: number | null;
  distanceFromHousehold: number | null;
  appointmentId?: string | null;
  proofStatus: "verified" | "pending" | "suspicious";
  incentiveAmount: number;
  incentiveStatus: "eligible" | "pending";
  photoUri?: string | null;
  photoWatermark?: string | null;
  photoBase64?: string | null;
  abhaVerified?: boolean;
  verifiedAbhaId?: string | null;
  abhaBypassReason?: string | null;
  lengthCm?: string;
  muacCm?: string;
  feedingHistory?: string;
  nutritionNotes?: string;
  referralNeeded?: boolean;
  followUpDueDate?: string;
}) {
  const patientId = Number(visit.patientId);

  if (!Number.isInteger(patientId) || patientId <= 0) {
    throw new Error(`Invalid patient ID: ${String(visit.patientId)}`);
  }

  return withDb(async (database) => {
    const result = await database.runAsync(
      `INSERT INTO visits (
        patientId, appointmentId, temperature, bp, pulse, spo2, weight,
        pregnant, vaccinationDue, malnutritionRisk, highRisk,
        symptoms, notes, createdAt, synced,
        checkInTime, checkOutTime,
        checkInLatitude, checkInLongitude,
        checkOutLatitude, checkOutLongitude,
        checkInAccuracy, checkOutAccuracy, distanceFromHousehold,
        proofStatus, incentiveAmount, incentiveStatus,
        photoUri, photoWatermark, abhaVerified, verifiedAbhaId, abhaBypassReason, photoBase64,
        lengthCm, muacCm, feedingHistory, nutritionNotes, referralNeeded, followUpDueDate
      ) VALUES (
        $patientId, $appointmentId, $temperature, $bp, $pulse, $spo2, $weight,
        $pregnant, $vaccinationDue, $malnutritionRisk, $highRisk,
        $symptoms, $notes, $createdAt, $synced,
        $checkInTime, $checkOutTime,
        $checkInLatitude, $checkInLongitude,
        $checkOutLatitude, $checkOutLongitude,
        $checkInAccuracy, $checkOutAccuracy, $distanceFromHousehold,
        $proofStatus, $incentiveAmount, $incentiveStatus,
        $photoUri, $photoWatermark, $abhaVerified, $verifiedAbhaId, $abhaBypassReason, $photoBase64,
        $lengthCm, $muacCm, $feedingHistory, $nutritionNotes, $referralNeeded, $followUpDueDate
      )`,
      {
        $patientId: patientId,
        $appointmentId: String(visit.appointmentId ?? ""),
        $temperature: String(visit.temperature ?? ""),
        $bp: String(visit.bp ?? ""),
        $pulse: String(visit.pulse ?? ""),
        $spo2: String(visit.spo2 ?? ""),
        $weight: String(visit.weight ?? ""),
        $pregnant: visit.pregnant ? 1 : 0,
        $vaccinationDue: visit.vaccinationDue ? 1 : 0,
        $malnutritionRisk: visit.malnutritionRisk ? 1 : 0,
        $highRisk: visit.highRisk ? 1 : 0,
        $symptoms: String(visit.symptoms ?? ""),
        $notes: String(visit.notes ?? ""),
        $createdAt: new Date().toISOString(),
        $synced: 0,
        $checkInTime: String(visit.checkInTime ?? ""),
        $checkOutTime: String(visit.checkOutTime ?? ""),
        $checkInLatitude: typeof visit.checkInLatitude === 'number' ? visit.checkInLatitude : null,
        $checkInLongitude: typeof visit.checkInLongitude === 'number' ? visit.checkInLongitude : null,
        $checkOutLatitude: typeof visit.checkOutLatitude === 'number' ? visit.checkOutLatitude : null,
        $checkOutLongitude: typeof visit.checkOutLongitude === 'number' ? visit.checkOutLongitude : null,
        $checkInAccuracy: typeof visit.checkInAccuracy === 'number' ? visit.checkInAccuracy : null,
        $checkOutAccuracy: typeof visit.checkOutAccuracy === 'number' ? visit.checkOutAccuracy : null,
        $distanceFromHousehold: typeof visit.distanceFromHousehold === 'number' ? visit.distanceFromHousehold : null,
        $proofStatus: String(visit.proofStatus || "pending"),
        $incentiveAmount: Number(visit.incentiveAmount ?? 0),
        $incentiveStatus: String(visit.incentiveStatus || "pending"),
        $photoUri: String(visit.photoUri ?? ""),
        $photoWatermark: String(visit.photoWatermark ?? ""),
        $photoBase64: String(visit.photoBase64 ?? ""),
        $abhaVerified: visit.abhaVerified ? 1 : 0,
        $lengthCm: String(visit.lengthCm ?? ""),
        $muacCm: String(visit.muacCm ?? ""),
        $feedingHistory: String(visit.feedingHistory ?? ""),
        $nutritionNotes: String(visit.nutritionNotes ?? ""),
        $referralNeeded: visit.referralNeeded ? 1 : 0,
        $followUpDueDate: String(visit.followUpDueDate ?? ""),
        $verifiedAbhaId: String(visit.verifiedAbhaId ?? ""),
        $abhaBypassReason: String(visit.abhaBypassReason ?? ""),
      }
    );
    return result.lastInsertRowId;
  });
}

export async function getAssignedAppointments(): Promise<AppointmentRequest[]> {
  const currentWorker = await getLoggedWorker();
  const workerId = currentWorker?.workerId || currentWorker?.id;

  try {
    const remoteCases = await fetchAssignedCasesFromBackend(workerId);
    if (remoteCases && remoteCases.length > 0) {
      await withDb(async (database) => {
        for (const item of remoteCases) {
          if (item.patient) {
            const patientName = String(item.patient.fullName || '').trim();
            const patientVillage = String(item.patient.village || item.serviceArea || '').trim();

            const rawLat = item.householdLatitude ?? item.patient?.latitude;
            const rawLng = item.householdLongitude ?? item.patient?.longitude;
            const resolvedLat = typeof rawLat === 'number' && !isNaN(rawLat) ? rawLat : (rawLat && !isNaN(Number(rawLat)) ? Number(rawLat) : null);
            const resolvedLng = typeof rawLng === 'number' && !isNaN(rawLng) ? rawLng : (rawLng && !isNaN(Number(rawLng)) ? Number(rawLng) : null);

            // Sync into memory objects as well
            if (resolvedLat !== null) {
              item.householdLatitude = resolvedLat;
              if (item.patient) item.patient.latitude = resolvedLat;
            }
            if (resolvedLng !== null) {
              item.householdLongitude = resolvedLng;
              if (item.patient) item.patient.longitude = resolvedLng;
            }

            if (patientName) {
              try {
                const existing = await database.getFirstAsync<Patient>(
                  `SELECT * FROM patients WHERE fullName = ? AND village = ?`,
                  [patientName, patientVillage]
                );
                if (!existing) {
                  const insertResult = await database.runAsync(
                    `INSERT INTO patients (supabaseId, fullName, age, gender, phone, address, village, healthId, pregnant, highRisk, notes, createdAt, synced, latitude, longitude)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
                    [
                      String(item.patient.id || item.patientId || ''),
                      patientName,
                      String(item.patient.age || '30'),
                      String(item.patient.gender || 'Other'),
                      String(item.patient.phone || ''),
                      String(item.patient.address || item.householdAddress || ''),
                      patientVillage,
                      String(item.patient.healthId || ''),
                      item.patient.pregnant ? 1 : 0,
                      item.patient.highRisk ? 1 : 0,
                      String(item.patient.notes || ''),
                      new Date().toISOString(),
                      resolvedLat,
                      resolvedLng,
                    ]
                  );
                  item.patient.localDbId = insertResult.lastInsertRowId;
                } else {
                  const remoteMemberId = String(item.patient.id || item.patientId || '');
                  // Always refresh remote cuid so visit sync attaches to the correct baby/member
                  if (remoteMemberId) {
                    await database.runAsync(
                      `UPDATE patients SET supabaseId = ? WHERE id = ?`,
                      [remoteMemberId, existing.id]
                    );
                  }
                  // Keep coordinates fresh: update SQLite if remote provides coordinates
                  if (resolvedLat !== null && resolvedLng !== null && (existing.latitude == null || existing.longitude == null)) {
                    await database.runAsync(
                      `UPDATE patients SET latitude = ?, longitude = ? WHERE id = ?`,
                      [resolvedLat, resolvedLng, existing.id]
                    );
                    existing.latitude = resolvedLat;
                    existing.longitude = resolvedLng;
                  }
                  item.patient.localDbId = existing.id;
                }
              } catch (innerErr) {
                console.warn('Error caching assigned patient locally:', innerErr);
              }
            }
          }
        }
      });

      // Query local SQLite visits table to find any appointments that were completed on this device
      const localCompletedApptIds = new Set<string>();
      await withDb(async (database) => {
        try {
          const rows = await database.getAllAsync<{ appointmentId: string }>(
            `SELECT appointmentId FROM visits WHERE appointmentId IS NOT NULL AND appointmentId != ''`
          );
          for (const r of rows) {
            if (r.appointmentId) localCompletedApptIds.add(String(r.appointmentId));
          }
        } catch {
          // Ignore
        }
      });

      // Deduplicate cases by patient / appointment ID to guarantee no duplicate cards
      const uniqueCasesMap = new Map<string, any>();

      for (const item of remoteCases) {
        const nameKey = (item.patient?.fullName || '').trim().toLowerCase();
        const villageKey = (item.patient?.village || item.serviceArea || '').trim().toLowerCase();
        const key = nameKey ? `${nameKey}::${villageKey}` : String(item.patientId || item.patient?.id || item.id);

        // If local visit exists for this appointment or it was marked completed, ensure status is COMPLETED
        const isLocallyCompleted =
          localCompletedApptIds.has(String(item.id)) ||
          item.status === 'COMPLETED';

        if (isLocallyCompleted) {
          item.status = 'COMPLETED';
        }

        const existing = uniqueCasesMap.get(key);
        if (!existing) {
          uniqueCasesMap.set(key, item);
          continue;
        }
        const ACTIVE = new Set(['REQUESTED', 'ASSIGNED', 'WORKER_CONFIRMED']);
        const itemActive = ACTIVE.has(item.status);
        const existingActive = ACTIVE.has(existing.status);
        // Never hide an active follow-up behind a completed visit
        if (itemActive && !existingActive) {
          uniqueCasesMap.set(key, item);
        } else if (itemActive && existingActive) {
          const itemDate = item.preferredDate || '9999-99-99';
          const existingDate = existing.preferredDate || '9999-99-99';
          if (itemDate < existingDate) uniqueCasesMap.set(key, item);
        } else if (!itemActive && !existingActive && item.status === 'COMPLETED') {
          uniqueCasesMap.set(key, item);
        }
      }

      const deduplicatedCases = Array.from(uniqueCasesMap.values());

      return deduplicatedCases.map((item: any, idx: number) => ({
        id: item.id || idx + 1,
        patientId: item.patientId || (item.patient?.id) || idx + 1,
        patient: item.patient,
        workerId: item.workerId,
        serviceArea: item.serviceArea,
        householdAddress: item.householdAddress,
        householdLatitude: item.householdLatitude,
        householdLongitude: item.householdLongitude,
        householdLocationAccuracy: item.householdLocationAccuracy,
        requestedServices: item.requestedServices || [],
        preferredDate: item.preferredDate,
        preferredStartTime: item.preferredStartTime,
        preferredEndTime: item.preferredEndTime,
        status: item.status,
        priority: item.priority || 'NORMAL',
        workerConfirmedAt: item.workerConfirmedAt,
        userConfirmedAt: null,
        createdAt: item.createdAt,
        updatedAt: item.createdAt,
      }));
    }
  } catch (err) {
    console.warn('Backend cases fetch error:', err);
  }

  return [];
}

export async function getAppointmentById(appointmentId: string | number): Promise<AppointmentRequest | null> {
  const appointments = await getAssignedAppointments();
  return appointments.find((a) => String(a.id) === String(appointmentId)) ?? null;
}

export async function confirmAppointmentAsWorker(appointmentId: string | number): Promise<boolean> {
  try {
    const res = await updateAppointmentStatusOnBackend(appointmentId, 'WORKER_CONFIRMED');
    return res.success;
  } catch (err) {
    console.warn('Failed to confirm appointment with backend:', err);
    return false;
  }
}

export async function getVisitsByPatient(patientId: number): Promise<Visit[]> {
  return withDb(async (database) => {
    return database.getAllAsync<Visit>(
      `SELECT * FROM visits WHERE patientId = ? ORDER BY createdAt DESC`,
      [patientId]
    );
  });
}

export async function getAllVisits(): Promise<Visit[]> {
  return withDb(async (database) => {
    return database.getAllAsync<Visit>(
      `SELECT * FROM visits ORDER BY createdAt DESC`
    );
  });
}

export async function getEarningsSummary() {
  return withDb(async (database) => {
    const result = await database.getFirstAsync<{
      verified: number;
      pending: number;
      verifiedVisits: number;
      pendingVisits: number;
    }>(`
      SELECT
        COALESCE(SUM(CASE WHEN incentiveStatus = 'eligible' THEN incentiveAmount ELSE 0 END), 0) AS verified,
        COALESCE(SUM(CASE WHEN incentiveStatus = 'pending' THEN incentiveAmount ELSE 0 END), 0) AS pending,
        COALESCE(SUM(CASE WHEN incentiveStatus = 'eligible' THEN 1 ELSE 0 END), 0) AS verifiedVisits,
        COALESCE(SUM(CASE WHEN incentiveStatus = 'pending' THEN 1 ELSE 0 END), 0) AS pendingVisits
      FROM visits
    `);
    return result ?? { verified: 0, pending: 0, verifiedVisits: 0, pendingVisits: 0 };
  });
}

export type WorkerPayment = {
  id: number;
  amount: number;
  period_start: string;
  period_end: string;
  status: string;
  transaction_reference?: string | null;
  approved_at?: string | null;
  paid_at?: string | null;
  created_at: string;
};

export async function getWorkerPayments(): Promise<WorkerPayment[]> {
  const currentWorker = await getLoggedWorker();
  const workerId = currentWorker?.workerId || currentWorker?.id;
  if (!workerId) return [];

  try {
    const res = await fetchEarningsFromBackend(workerId);
    if (res.success && Array.isArray(res.payments)) {
      return res.payments;
    }
  } catch (err) {
    console.warn("Backend earnings fetch error:", err);
  }

  return [];
}

export async function getPendingVisitCount(): Promise<number> {
  return withDb(async (database) => {
    const result = await database.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM visits WHERE synced = 0`
    );
    return result?.count ?? 0;
  });
}

export async function getPendingPatientCount(): Promise<number> {
  return withDb(async (database) => {
    const result = await database.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM patients WHERE synced = 0`
    );
    return result?.count ?? 0;
  });
}

export async function getPendingSyncCount(): Promise<number> {
  const patients = await getPendingPatientCount();
  const visits = await getPendingVisitCount();
  return patients + visits;
}

export function subscribeToNetworkChanges(callback: (online: boolean) => void) {
  return NetInfo.addEventListener((state) => {
    callback(state.isConnected === true && state.isInternetReachable !== false);
  });
}

export async function syncPatientToBackend(patientId: number): Promise<boolean> {
  const patient = await withDb((database) =>
    database.getFirstAsync<Patient>(
      `SELECT * FROM patients WHERE id = ?`,
      [patientId]
    )
  );

  if (!patient) return false;

  const currentWorker = await getLoggedWorker();

  try {
    const res = await createPatientOnBackend({
      fullName: patient.fullName,
      age: patient.age,
      gender: patient.gender,
      phone: patient.phone,
      address: patient.address,
      village: patient.village,
      healthId: patient.healthId,
      pregnant: patient.pregnant === 1,
      highRisk: patient.highRisk === 1,
      notes: patient.notes,
      latitude: patient.latitude,
      longitude: patient.longitude,
      locationAccuracy: patient.locationAccuracy,
      serviceArea: currentWorker?.serviceArea || patient.village,
      workerId: currentWorker?.workerId || currentWorker?.id,
      skipAppointment: true,
    });

    if (res.success) {
      await withDb((database) =>
        database.runAsync(
          `UPDATE patients SET synced = 1, supabaseId = ? WHERE id = ?`,
          [String(res.patientId || patientId), patientId]
        )
      );
      return true;
    }
  } catch (err) {
    console.error("Patient sync to backend error:", err);
  }

  return false;
}

export const syncPatientToSupabase = syncPatientToBackend;

export async function syncVisitToBackend(visitId: number): Promise<{
  success: boolean;
  followUpAppointmentId?: string | null;
  followUpDueDate?: string | null;
}> {
  const visit = await withDb((database) =>
    database.getFirstAsync<Visit>(
      `SELECT * FROM visits WHERE id = ?`,
      [visitId]
    )
  );
  if (!visit) return { success: false };

  let patient = await withDb((database) =>
    database.getFirstAsync<Patient>(
      `SELECT * FROM patients WHERE id = ?`,
      [visit.patientId]
    )
  );

  if (patient && !patient.supabaseId) {
    try {
      await syncPatientToBackend(patient.id);
      patient = await withDb((database) =>
        database.getFirstAsync<Patient>(
          `SELECT * FROM patients WHERE id = ?`,
          [visit.patientId]
        )
      );
    } catch (innerErr) {
      console.warn("Could not pre-sync patient before visit sync:", innerErr);
    }
  }

  const currentWorker = await getLoggedWorker();
  const workerId = currentWorker?.workerId || currentWorker?.id || 'SS-W-1024';

  try {
    const res = await submitVisitProofToBackend({
      patientId: patient?.supabaseId ? String(patient.supabaseId) : undefined,
      patientName: patient?.fullName || undefined,
      workerId: workerId,
      appointmentId: visit.appointmentId || undefined,
      temperature: visit.temperature,
      bp: visit.bp,
      pulse: visit.pulse,
      spo2: visit.spo2,
      weight: visit.weight,
      pregnant: visit.pregnant === 1,
      vaccinationDue: visit.vaccinationDue === 1,
      malnutritionRisk: visit.malnutritionRisk === 1,
      highRisk: visit.highRisk === 1,
      symptoms: visit.symptoms,
      notes: visit.notes,
      lengthCm: visit.lengthCm || undefined,
      muacCm: visit.muacCm || undefined,
      feedingHistory: visit.feedingHistory || undefined,
      nutritionNotes: visit.nutritionNotes || undefined,
      referralNeeded: visit.referralNeeded === 1,
      followUpDueDate: visit.followUpDueDate || undefined,
      feedingType: visit.feedingHistory || undefined,
      checkInTime: visit.checkInTime,
      checkOutTime: visit.checkOutTime,
      checkInLatitude: visit.checkInLatitude,
      checkInLongitude: visit.checkInLongitude,
      checkOutLatitude: visit.checkOutLatitude,
      checkOutLongitude: visit.checkOutLongitude,
      distanceFromHousehold: visit.distanceFromHousehold,
      proofStatus: visit.proofStatus,
      photoUri: visit.photoUri,
      photoBase64: visit.photoBase64 || (visit.photoUri?.startsWith('data:image') ? visit.photoUri : undefined),
      photoWatermark: visit.photoWatermark,
      abhaVerified: visit.abhaVerified === 1,
      verifiedAbhaId: visit.verifiedAbhaId,
      abhaBypassReason: visit.abhaBypassReason,
    });

    if (res.success) {
      await withDb((database) =>
        database.runAsync(`UPDATE visits SET synced = 1 WHERE id = ?`, [visitId])
      );
      return {
        success: true,
        followUpAppointmentId: res.followUpAppointmentId ?? null,
        followUpDueDate: res.followUpDueDate ?? visit.followUpDueDate ?? null,
      };
    }
  } catch (err) {
    console.error("Visit sync to backend error:", err);
  }

  return { success: false };
}

export const syncVisitToSupabase = syncVisitToBackend;
