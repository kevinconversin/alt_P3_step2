import { parseTimeRange, timeToMinutes } from "../functions.js";
import { Resource } from "./Resource.js";
import type types = require("../types.js");

export class Technician extends Resource {
  private lunchSlot: types.Interval | null = null;
  constructor(public data: types.Technician) {
    super(1);
    this.addBlockedSlot(0, timeToMinutes(data.startTime));
    this.addBlockedSlot(timeToMinutes(data.endTime), 24 * 60);

    const shiftStart = timeToMinutes(data.startTime);
    const shiftEnd = timeToMinutes(data.endTime);

    const lunchWindowStart = Math.max(720, shiftStart);
    const lunchWindowEnd = Math.min(900, shiftEnd);

    const conflicts = (start: number, end: number) =>
      this.bookedSlots.some((slot) => slot.start < end && slot.end > start) || start < shiftStart || end > shiftEnd;

    let lunchPlaced = false;
    if (data.lunchBreak) {
      try {
        const { start, end } = parseTimeRange(data.lunchBreak);
        if (end - start === 60 && start >= lunchWindowStart && end <= lunchWindowEnd && !conflicts(start, end)) {
          this.lunchSlot = { start, end };
          lunchPlaced = true;
        }
      } catch (e) {
       
      }
    }

    if (!lunchPlaced) {
      
      for (let minute = lunchWindowStart; minute <= lunchWindowEnd - 60; minute++) {
        if (!conflicts(minute, minute + 60)) {
          this.lunchSlot = { start: minute, end: minute + 60 };
          lunchPlaced = true;
          break;
        }
      }
    }

    if (!lunchPlaced) {
      const mid = Math.floor((shiftStart + shiftEnd - 60) / 2);
      if (mid > shiftStart && mid + 60 < shiftEnd && !conflicts(mid, mid + 60)) {
        this.lunchSlot = { start: mid, end: mid + 60 };
      }
    }
  }

  public nextAvailableFrom(arrival: number, duration: number, maxAnalysis: number): number {
    let candidate = super.nextAvailableFrom(arrival, duration, maxAnalysis);
    if (this.lunchSlot && candidate >= this.lunchSlot.start && candidate < this.lunchSlot.end) {
      return this.lunchSlot.end;
    }
    return candidate;
  }

  public tryInterruptLunch(arrival: number, duration: number): boolean {
    if (!this.lunchSlot) return false;
    const shiftStart = timeToMinutes(this.data.startTime);
    const shiftEnd = timeToMinutes(this.data.endTime);
    const lunchWindowStart = Math.max(720, shiftStart);
    const lunchWindowEnd = Math.min(900, shiftEnd);

    const lunch = this.lunchSlot;
    if (!(lunch.start <= arrival && arrival < lunch.end)) return false;

    const before = Math.max(0, arrival - lunch.start);
    const remaining = lunch.end - arrival; 

    const beforeSlot = before > 0 ? { start: lunch.start, end: arrival } : null;

    this.lunchSlot = beforeSlot;

    const conflicts = (start: number, end: number) =>
      this.bookedSlots.some((slot) => slot.start < end && slot.end > start) || (beforeSlot && (beforeSlot.start < end && beforeSlot.end > start));

    const earliest = Math.max(lunchWindowStart, arrival + duration);

    for (let minute = earliest; minute <= lunchWindowEnd - remaining; minute++) {
      if (!conflicts(minute, minute + remaining)) {
        this.lunchSlot = this.lunchSlot
          ? { start: this.lunchSlot.start, end: this.lunchSlot.end }
          : null;
        if (beforeSlot) {
          this.lunchSlot = beforeSlot;
          this.addBlockedSlot(minute, minute + remaining);
        } else {
          this.lunchSlot = { start: minute, end: minute + remaining };
        }
        return true;
      }
    }

    for (let minute = lunchWindowEnd; minute <= shiftEnd - remaining; minute++) {
      if (!conflicts(minute, minute + remaining)) {
        if (beforeSlot) {
          this.lunchSlot = beforeSlot;
          this.addBlockedSlot(minute, minute + remaining);
        } else {
          this.lunchSlot = { start: minute, end: minute + remaining };
        }
        return true;
      }
    }

    this.lunchSlot = lunch;
    return false;
  }
}