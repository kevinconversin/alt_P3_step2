import type types = require("../types.js");

export class Resource {
  protected bookedSlots: types.Interval[] = [];

  protected readonly slotCapacity: number;

  constructor(slotCapacity = 1) {
    this.slotCapacity = slotCapacity;
  }

  protected addBlockedSlot(start: number, end: number) {
    if (end > start) this.bookedSlots.push({ start, end });
  }

  protected countBookedSlotsAt(minute: number): number {
    return this.bookedSlots.filter((slot) => slot.start <= minute && minute < slot.end)
      .length;
  }

  public nextAvailableFrom(arrival: number, duration: number, maxAnalysis: number): number {
    let bestStart = arrival;
    let i = 0;

    while (i++ < maxAnalysis) {
      const blocking = this.bookedSlots.filter(
        (slot) =>
          slot.start <= bestStart &&
          bestStart < slot.end &&
          this.countBookedSlotsAt(bestStart) >= this.slotCapacity,
      );

      if (blocking.length > 0) {
        bestStart = Math.min(...blocking.map((s) => s.end));
        continue;
      }

      const overlap = this.bookedSlots.find(
        (slot) =>
          slot.start < bestStart + duration &&
          slot.end > bestStart &&
          this.countBookedSlotsAt(slot.start) >= this.slotCapacity,
      );

      if (overlap) {
        bestStart = overlap.end;
        continue;
      }

      return bestStart;
    }

    return bestStart;
  }

  public occupySlot(start: number, end: number): void {
    this.bookedSlots.push({ start, end });
  }
}