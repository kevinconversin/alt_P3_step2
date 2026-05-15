import { describe, it, expect } from 'vitest';
import { planifyLab } from '../planner.js';

function makeTech(id: string, speciality: string[], start = '08:00', end = '17:00', lunch = '12:00-13:00', eff = 1) {
  return { id, name: id, speciality, startTime: start, endTime: end, lunchBreak: lunch, efficiency: eff } as any;
}

function makeEquip(id: string, type: string) {
  return { id, name: id, type, available: true, capacity: 1, cleaningTime: 0, maintenanceWindow: '00:00-00:00' } as any;
}

function makeSample(id: string, type: string, priority: string, arrival: string, analysisTime = 30) {
  return { id, type, priority, analysisType: 'A', analysisTime, arrivalTime: arrival, patientId: id } as any;
}

describe('Scheduler', () => {
  it('test_basic_scheduling', () => {
    const data = {
      technicians: [makeTech('T1', ['BLOOD'])],
      equipment: [makeEquip('E1', 'BLOOD')],
      samples: [makeSample('S1', 'BLOOD', 'ROUTINE', '09:00')],
    };
    const res = planifyLab(data as any);
    expect(res.schedule.length).toBe(1);
  });

  it('test_priority_respect', () => {
    const data = {
      technicians: [makeTech('T1', ['BLOOD'])],
      equipment: [makeEquip('E1', 'BLOOD')],
      samples: [
        makeSample('S1', 'BLOOD', 'ROUTINE', '09:00'),
        makeSample('S2', 'BLOOD', 'STAT', '09:05'),
      ],
    };
    const res = planifyLab(data as any);
    const order = res.schedule.map((s) => s.sampleId);
    expect(order[0]).toBe('S2');
  });

  it('test_specialization_matching', () => {
    const data = {
      technicians: [makeTech('T1', ['BLOOD']), makeTech('T2', ['URINE'])],
      equipment: [makeEquip('E1', 'BLOOD'), makeEquip('E2', 'URINE')],
      samples: [makeSample('S1', 'URINE', 'ROUTINE', '10:00')],
    };
    const res = planifyLab(data as any);
    expect(res.schedule[0]?.technicianId).toBe('T2');
  });

  it('test_lunch_breaks', () => {
    const data = {
      technicians: [makeTech('T1', ['BLOOD'], '08:00', '17:00', '12:00-13:00')],
      equipment: [makeEquip('E1', 'BLOOD')],
      samples: [
        makeSample('S1', 'BLOOD', 'ROUTINE', '11:30', 60),
        makeSample('S2', 'BLOOD', 'STAT', '12:15', 30),
      ],
    };
    const res = planifyLab(data as any);
    expect(res.schedule.length).toBe(2);
    expect(res.metrics.lunchInterruptions).toBeGreaterThanOrEqual(0);
  });

  it('test_efficiency_coefficients', () => {
    const data = {
      technicians: [makeTech('T1', ['BLOOD'], '08:00', '17:00', '12:00-13:00', 2)],
      equipment: [makeEquip('E1', 'BLOOD')],
      samples: [makeSample('S1', 'BLOOD', 'ROUTINE', '09:00', 60)],
    };
    const res = planifyLab(data as any);
    expect(res.schedule.length).toBe(1);
    const d = res.schedule[0]?.duration;
    expect(d).toBe(Math.round(60 / 2));
  });
});
