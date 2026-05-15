// ENUMS & TYPES

export const Priority = {
  STAT: "STAT",
  URGENT: "URGENT",
  ROUTINE: "ROUTINE",
} as const;

export type Interval = { start: number; end: number };

export type PriorityType = (typeof Priority)[keyof typeof Priority];

export type SampleType =
  | "BLOOD"
  | "URINE"
  | "TISSUE"
  | "CHEMISTRY"
  | "IMMUNOLOGY"
  | "MICROBIOLOGY";
export type Speciality = SampleType[];

export interface LabData {
  samples: Sample[];
  technicians: Technician[];
  equipment: Equipment[];
}

export interface Sample {
  id: string;
  type: SampleType;
  priority: PriorityType;
  analysisType: string;
  analysisTime: number;
  arrivalTime: string;
  patientId: string;
}

export interface Technician {
  id: string;
  name: string;
  speciality: Speciality;
  startTime: string;
  endTime: string;
  lunchBreak: string;
  efficiency: number;
}

export interface Equipment {
  id: string;
  name: string;
  type: SampleType;
  available: boolean;
  capacity: number;
  cleaningTime: number;
  maintenanceWindow: string;
  compatibleTypes?: string[];
}

export interface ScheduleEntry {
  sampleId: string;
  priority: PriorityType;
  technicianId: string;
  equipmentId: string;
  startTime: string;
  endTime: string;
  duration: number;
  analysisType: string;
  efficiency: number;
}

export interface Metrics {
  totalTime: number;
  efficiency: number;
  conflicts: number;
  averageWaitTime: Record<PriorityType, number>;
  technicianUtilization: number;
  priorityRespectRate: number;
  parallelEfficiency: number;
  lunchInterruptions: number;
}

export interface MetaData {
  lunchBreaks: Technician[];
}

export interface PlanningResult {
  schedule: ScheduleEntry[];
  metrics: Metrics;
}
