type Point = { x: number; y: number };
type Motion = { dx: number; dy: number; zoom?: Point & { factor: number } };
const panThreshold = 5; // CSS pixels, measured from the start of the press

/** A tap must start and finish on the same ground. Once a press pans or
 * joins a pinch, it stays a camera gesture until every pointer lifts. */
export class BoardGesture {
  private readonly points = new Map<number, Point>();
  private tap?: Point & { cell: number };

  get active() {
    return this.points.size > 0;
  }
  ids() {
    return this.points.keys();
  }
  start(id: number, point: Point, cell: number, primary: boolean) {
    this.tap = !this.active && primary ? { ...point, cell } : undefined;
    this.points.set(id, point);
  }
  move(id: number, point: Point): Motion | undefined {
    if (!this.points.has(id)) return;
    const prev = this.tap ?? this.points.get(id)!;
    this.points.set(id, point);
    const dx = point.x - prev.x, dy = point.y - prev.y;
    if (this.tap !== undefined && Math.hypot(dx, dy) < panThreshold) return;
    this.tap = undefined;
    if (this.points.size === 1) return { dx, dy };
    if (this.points.size !== 2) return;
    const other = [...this.points].find(([key]) => key !== id)![1];
    const span = Math.hypot(prev.x - other.x, prev.y - other.y);
    const zoom = span > 1 ? {
      factor: Math.hypot(point.x - other.x, point.y - other.y) / span,
      x: (prev.x + other.x) / 2,
      y: (prev.y + other.y) / 2,
    } : undefined;
    return { dx: dx / 2, dy: dy / 2, zoom };
  }
  // -1 clears an ambiguous selection. A camera gesture yields no selection event.
  end(id: number, point: Point, cell: number) {
    if (!this.points.has(id)) return;
    const tap = this.tap;
    this.cancel(id);
    if (!tap || Math.hypot(point.x - tap.x, point.y - tap.y) >= panThreshold) return;
    return cell === tap.cell ? cell : -1;
  }
  cancel(id: number) {
    if (!this.points.delete(id)) return false;
    this.tap = undefined;
    return true;
  }
}
