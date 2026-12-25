import { Transform } from 'class-transformer';

// Trims strings before validation, so "   " is rejected as empty with a 400.
export const Trim = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));
