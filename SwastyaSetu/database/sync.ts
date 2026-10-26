import NetInfo from "@react-native-community/netinfo";

import {
  getDatabase,
  withDb,
  syncPatientToBackend,
  syncVisitToBackend,
} from "./database";

export async function isOnline(): Promise<boolean> {
  try {
    const state = await NetInfo.fetch();
    return state.isConnected === true && state.isInternetReachable !== false;
  } catch {
    return false;
  }
}

/**
 * Single-flight sync lock with queued trailing pass.
 */
let syncInProgress: Promise<{
  patients: number;
  visits: number;
  followUpAppointmentId?: string | null;
  followUpDueDate?: string | null;
}> | null = null;
let syncQueued = false;

async function runSync(): Promise<{
  patients: number;
  visits: number;
  followUpAppointmentId?: string | null;
  followUpDueDate?: string | null;
}> {
  const online = await isOnline();

  if (!online) {
    return { patients: 0, visits: 0 };
  }

  let syncedPatients = 0;
  let syncedVisits = 0;
  let followUpAppointmentId: string | null | undefined;
  let followUpDueDate: string | null | undefined;

  // Sync Patients
  const pendingPatients = await withDb((database) =>
    database.getAllAsync<{ id: number }>(
      `SELECT id FROM patients WHERE synced = 0 ORDER BY createdAt ASC`
    )
  );

  console.log(`Found ${pendingPatients.length} pending patient(s).`);

  for (const patient of pendingPatients) {
    try {
      const success = await syncPatientToBackend(patient.id);
      if (success) syncedPatients++;
    } catch (err) {
      console.warn(`Patient ${patient.id} sync attempt failed:`, err);
    }
  }

  // Sync Visits
  const pendingVisits = await withDb((database) =>
    database.getAllAsync<{ id: number }>(
      `SELECT id FROM visits WHERE synced = 0 ORDER BY createdAt ASC`
    )
  );

  console.log(`Found ${pendingVisits.length} pending visit(s).`);

  for (const visit of pendingVisits) {
    try {
      const result = await syncVisitToBackend(visit.id);
      if (result.success) {
        syncedVisits++;
        if (result.followUpAppointmentId) {
          followUpAppointmentId = result.followUpAppointmentId;
          followUpDueDate = result.followUpDueDate;
        }
      }
    } catch (err) {
      console.warn(`Visit ${visit.id} sync attempt failed:`, err);
    }
  }

  console.log(
    `Sync finished. Patients: ${syncedPatients}, Visits: ${syncedVisits}`
  );

  return {
    patients: syncedPatients,
    visits: syncedVisits,
    followUpAppointmentId,
    followUpDueDate,
  };
}

/**
 * Synchronize all pending local records.
 */
export async function syncPendingData(): Promise<{
  patients: number;
  visits: number;
  followUpAppointmentId?: string | null;
  followUpDueDate?: string | null;
}> {
  if (syncInProgress) {
    syncQueued = true;
    return syncInProgress;
  }

  syncInProgress = runSync();

  try {
    return await syncInProgress;
  } finally {
    syncInProgress = null;
    if (syncQueued) {
      syncQueued = false;
      setTimeout(() => {
        syncPendingData().catch(() => {});
      }, 500);
    }
  }
}

/**
 * Returns the total number of local records waiting to sync.
 */
export async function getPendingSyncCount(): Promise<number> {
  return withDb(async (database) => {
    const patients = await database.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM patients WHERE synced = 0`
    );

    const visits = await database.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM visits WHERE synced = 0`
    );

    return (patients?.count ?? 0) + (visits?.count ?? 0);
  });
}

/**
 * Automatically attempts synchronization whenever the device comes online.
 */
export function subscribeToNetworkChanges(
  callback: (online: boolean) => void
) {
  return NetInfo.addEventListener((state) => {
    const online =
      state.isConnected === true &&
      state.isInternetReachable !== false;

    callback(online);
  });
}
