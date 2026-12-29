export type Point = { x: number; z: number };
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.z - b.z);
export function streets() {
  const terrain: { height: (x: number, z: number) => number } = {
    height: () => 0,
  };
  const obstacles: (Point & { r: number })[] = [];
  const block = (x: number, z: number, r: number) =>
    obstacles.push({ x, z, r: r + 0.35 });
  const free = (x: number, z: number) =>
    Math.abs(x) <= 11 &&
    z >= -11 &&
    z <= 13 &&
    terrain.height(x, z) < 0.15 &&
    !obstacles.some((o) => Math.hypot(x - o.x, z - o.z) < o.r);
  // Half-unit grid. Clamp a tap on scenery to the closest reachable cell.
  function route(start: Point, end: Point) {
    type Cell = Point & { g: number; f: number; prev?: Cell };
    const queue: Cell[] = [{ ...start, g: 0, f: 0 }],
      costs = new Map<number, number>();
    let best = queue[0];
    while (queue.length) {
      queue.sort((a, b) => b.f - a.f);
      const p = queue.pop()!;
      if (distance(p, end) < distance(best, end)) best = p;
      if (distance(p, end) < 0.36) break;
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const x = Math.round(p.x * 2 + i) / 2,
            z = Math.round(p.z * 2 + j) / 2;
          const g = p.g + distance(p, { x, z }),
            key = x * 200 + z;
          if (
            g >= (costs.get(key) ?? Infinity) ||
            !free(x, z) ||
            !free((x + p.x) / 2, (z + p.z) / 2)
          )
            continue;
          costs.set(key, g);
          queue.push({ x, z, g, f: g + distance({ x, z }, end), prev: p });
        }
    }
    const path: Point[] = [];
    for (let p: Cell | undefined = best; p?.prev; p = p.prev) path.unshift(p);
    return path;
  }
  return Object.assign(terrain, { block, free, route });
}
