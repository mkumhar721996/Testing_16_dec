export class DoseNotFoundError extends Error {
  constructor() {
    super('Dose is not scheduled for this patient');
  }
}

export class DoseDayPassedError extends Error {
  constructor() {
    super('The scheduled day of this dose has passed');
  }
}
