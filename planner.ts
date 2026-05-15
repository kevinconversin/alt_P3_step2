import type types = require("./types");
import inputData from "./inputs/input4.json" with { type: "json" };
import { minutesToTime, timeToMinutes } from "./functions.js";
import { Technician } from "./classes/Technician.js";
import { Equipment } from "./classes/Equipment.js";

const priorityWeight: Record<string, number> = {
  STAT: 1,
  URGENT: 2,
  ROUTINE: 3,
};

export function planifyLab(data: {
  samples: types.Sample[];
  technicians: types.Technician[];
  equipment: types.Equipment[];
}): types.PlanningResult {
  const schedule: types.ScheduleEntry[] = [];

  let totalWorkTime = 0;
  let averageWaitTime = {
    STAT: 0,
    URGENT: 0,
    ROUTINE: 0,
  };

  const technicians = data.technicians.map((t) => new Technician(t));
  const equipment = data.equipment.map((e) => new Equipment(e));
  let lunchInterruptions = 0;

  const priorityComparedSamples = data.samples.sort((a, b) => {
    const priorityDiff =
      Number(priorityWeight[a.priority]) - Number(priorityWeight[b.priority]);
    if (priorityDiff !== 0) return priorityDiff;
    return a.arrivalTime.localeCompare(b.arrivalTime);
  });

  priorityComparedSamples.forEach((sample: types.Sample) => {
    const arrival = timeToMinutes(sample.arrivalTime);

    let compatibleEquips = equipment.filter((equipment) =>
      equipment.data.type === sample.type ||
      (Array.isArray(equipment.data.compatibleTypes) && equipment.data.compatibleTypes.includes(sample.type)),
    );
    let compatibleTechs = technicians.filter((tech) =>
      tech.data.speciality.includes(sample.type),
    );

    if (compatibleTechs.length > 0 && compatibleEquips.length > 0) {
      let bestStart = Infinity;
      let selectedTech: Technician | null = null;
      let selectedEquip: Equipment | null = null;

      let interruptedForThisSample = false;
      for (const t of compatibleTechs) {
        for (const e of compatibleEquips) {
          const duration = sample.analysisTime + e.data.cleaningTime;

          if (
            sample.priority === "STAT" &&
            compatibleTechs.length === 1 &&
            !interruptedForThisSample
          ) {
            try {
              const moved = t.tryInterruptLunch(arrival, duration);
              if (moved) {
                lunchInterruptions++;
                interruptedForThisSample = true;
              }
            } catch (e) {
              
            }
          }

          const techReady = t.nextAvailableFrom(
            arrival,
            duration,
            priorityComparedSamples.length,
          );
          const equipReady = e.nextAvailableFrom(
            arrival,
            duration,
            priorityComparedSamples.length,
          );
          const possibleStart = Math.max(techReady, equipReady);

          if (possibleStart < bestStart) {
            bestStart = possibleStart;
            selectedTech = t;
            selectedEquip = e;
          }
        }
      }

      if (selectedTech && selectedEquip) {
        const end =
          bestStart + sample.analysisTime + selectedEquip.data.cleaningTime;

        const analysisDuration = Math.round(
          sample.analysisTime / selectedTech.data.efficiency,
        );

        averageWaitTime[sample.priority] +=
          bestStart - timeToMinutes(sample.arrivalTime);

        schedule.push({
          sampleId: sample.id,
          priority: sample.priority,
          technicianId: selectedTech.data.id,
          equipmentId: selectedEquip.data.id,
          startTime: minutesToTime(bestStart),
          endTime: minutesToTime(end),
          duration: analysisDuration,
          analysisType: sample.analysisType,
          efficiency: selectedTech.data.efficiency,
        });

        totalWorkTime += analysisDuration;
        selectedTech.occupySlot(bestStart, end);
        selectedEquip.occupySlot(bestStart, end);
      }
    }
  });

  // metrics

  const startTimes = schedule.map((s) => timeToMinutes(s.startTime));
  const endTimes = schedule.map((s) => timeToMinutes(s.endTime));
  const totalSpan = startTimes.length && endTimes.length ? Math.max(...endTimes) - Math.min(...startTimes) : 0;
  averageWaitTime = {
    STAT: schedule.length ? Math.round(averageWaitTime.STAT / schedule.length) : 0,
    URGENT: schedule.length ? Math.round(averageWaitTime.URGENT / schedule.length) : 0,
    ROUTINE: schedule.length ? Math.round(averageWaitTime.ROUTINE / schedule.length) : 0,
  };

  const techUtilization = new Map<string, number>();
  for (const entry of schedule) {
    const duration =
      timeToMinutes(entry.endTime) - timeToMinutes(entry.startTime);
    techUtilization.set(
      entry.technicianId,
      (techUtilization.get(entry.technicianId) ?? 0) + duration,
    );
  }

  const totalOccupation = [...techUtilization.values()].reduce(
    (a, b) => a + b,
    0,
  );
  const nbTechnicians = data.technicians.length;

  const efficiency =
    totalSpan > 0 ? (totalOccupation / nbTechnicians / totalSpan) * 100 : 0;

  return {
    schedule,
    metrics: {
      totalTime: totalSpan,
      efficiency,
      conflicts: 0,
      averageWaitTime,
      technicianUtilization: 0,
      priorityRespectRate: 0,
      parallelEfficiency: 0,
      lunchInterruptions,
    },
  };
}
