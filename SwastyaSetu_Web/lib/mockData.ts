/** Demo data — first names only, matches real Virar field flow */

export const mockHousehold = {
  fullName: "Pratik",
  village: "Virar East, Ward 4",
  phone: "8390432804",
};

export const mockFamily = [
  {
    id: "m1",
    fullName: "Pratik",
    relationship: "Self",
    age: "28",
    gender: "Male",
    pregnant: false,
    highRisk: false,
    healthId: "12-3456-7890-1234",
  },
  {
    id: "m2",
    fullName: "Baby",
    relationship: "Son",
    age: "0 mo",
    gender: "Male",
    pregnant: false,
    highRisk: false,
    memberCategory: "NEWBORN" as const,
    lastWeightKg: "3.2",
    lastLengthCm: "50",
    nextCheckupDue: "25 Oct",
    feedingType: "Exclusive BF",
  },
] as const;

export const mockUserVisit = {
  id: "a1",
  familyMemberName: "Baby",
  services: ["Child Nutrition / Growth Check"],
  status: "ASSIGNED" as const,
  priority: "HIGH",
  preferredDate: "25 Oct",
  preferredTimeSlot: "10:00 – 13:00",
  worker: {
    fullName: "Harsh",
    workerId: "SS-W-4934",
    designation: "ASHA",
    phone: "9876543210",
  },
};

export const mockWorker = {
  fullName: "Harsh",
  workerId: "SS-W-4934",
  serviceArea: "Virar East",
  phone: "9876543210",
};

export const mockCases = [
  {
    id: "c1",
    name: "Baby",
    household: "Pratik",
    shortCode: "#A3F2",
    status: "ASSIGNED",
    reason: "Follow-up · Nutrition / Growth",
    location: "Virar East, Ward 4",
    priority: "HIGH" as const,
    age: "0 mo",
    preferredDate: "25 Oct",
  },
  {
    id: "c2",
    name: "Pratik",
    household: "Pratik",
    shortCode: "#B91C",
    status: "WORKER_CONFIRMED",
    reason: "Vitals Screening",
    location: "Virar East, Ward 4",
    priority: "NORMAL" as const,
    age: "28",
    preferredDate: "Today",
  },
] as const;

export const mockVisitDraft = {
  temperature: "98.4",
  pulse: "72",
  bp: "118/76",
  spo2: "98",
  weight: "68",
  lengthCm: "50",
  muacCm: "11.8",
  feedingHistory: "Exclusive BF",
  followUp: "1 Week",
};
