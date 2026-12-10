import type { Vehicle } from "@/types/facility";

type Shape = "car" | "van" | "bus";

/** Vehicle types carry no category, so the seat count picks the drawing. */
const shapeOf = (vehicle: Vehicle): Shape => (vehicle.capacity >= 20 ? "bus" : vehicle.capacity >= 10 ? "van" : "car");

// Lucide (ISC) car, van and bus.
const SHAPES: Record<Shape, string[]> = {
  car: [
    "M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2",
    "M9 17h6",
  ],
  van: [
    "M13 6v5a1 1 0 0 0 1 1h6.102a1 1 0 0 1 .712.298l.898.91a1 1 0 0 1 .288.702V17a1 1 0 0 1-1 1h-3",
    "M5 18H3a1 1 0 0 1-1-1V8a2 2 0 0 1 2-2h12c1.1 0 2.1.8 2.4 1.8l1.176 4.2",
    "M9 18h5",
  ],
  bus: [
    "M8 6v6",
    "M15 6v6",
    "M2 12h19.6",
    "M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2s-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3",
    "M9 18h5",
  ],
};

const WHEELS: Record<Shape, [number, number, number]> = { car: [7, 17, 17], van: [7, 16, 18], bus: [7, 16, 18] };

/** Lucide outline of a car, van, or bus in the current text color. */
export function VehicleIcon({ vehicle, className = "" }: { vehicle: Vehicle; className?: string }) {
  const shape = shapeOf(vehicle);
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {SHAPES[shape].map((d) => (
        <path key={d} d={d} />
      ))}
      <circle cx={WHEELS[shape][0]} cy={WHEELS[shape][2]} r="2" />
      <circle cx={WHEELS[shape][1]} cy={WHEELS[shape][2]} r="2" />
    </svg>
  );
}
