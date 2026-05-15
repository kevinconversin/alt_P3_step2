import { parseTimeRange } from "../functions.js";
import { Resource } from "./Resource.js";
import type types = require("../types.js");

export class Equipment extends Resource {
  constructor(public data: types.Equipment) {
    super(data.capacity);

    const { start, end } = parseTimeRange(data.maintenanceWindow);
    this.addBlockedSlot(start, end);
  }
}