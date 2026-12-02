export const bookingTimeSlots = Array.from(
  { length: 13 },
  (_, index) => `${String(index + 9).padStart(2, '0')}:00`
);
