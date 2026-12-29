import "@testing-library/jest-dom/vitest";

// React 19 + Vitest needs this flag explicitly set, or async state
// updates outside an explicit act() (even ones React itself schedules,
// like effects) print spurious "not configured to support act()"
// warnings that make real issues harder to spot.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
