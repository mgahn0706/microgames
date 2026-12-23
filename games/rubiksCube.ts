export type Axis = 0 | 1 | 2;
export type Vector = readonly [number, number, number];
export type Turn = Readonly<{ axis: Axis; layer: number; angle: number }>;
export type Sticker = Readonly<{
  position: Vector;
  normal: Vector;
  color: string;
}>;
export const axes = [0, 1, 2] as const;
const planes = [-1, 0, 1];
export const positions = planes.flatMap((x) =>
  planes.flatMap((y) => planes.map((z) => [x, y, z] as const)),
);
const colors = [
  ["#ff8126", "#fc3452"],
  ["#f5faff", "#ffdd26"],
  ["#0ad690", "#118bff"],
] as const;

function unit(axis: Axis, sign: number): Vector {
  return [axis === 0 ? sign : 0, axis === 1 ? sign : 0, axis === 2 ? sign : 0];
}

export const faces = axes.flatMap((axis) =>
  [-1, 1].map((sign) => ({
    axis,
    sign,
    normal: unit(axis, sign),
    color: colors[axis][sign === 1 ? 1 : 0],
    transform:
      axis === 0
        ? `rotateY(${sign * 90}deg)`
        : axis === 1
          ? `rotateX(${-sign * 90}deg)`
          : `rotateY(${sign === 1 ? 0 : 180}deg)`,
  })),
);

export const solvedCube = positions.flatMap((position) =>
  faces
    .filter((face) => position[face.axis] === face.sign)
    .map(({ normal, color }) => ({ position, normal, color })),
);

function quarterTurn([x, y, z]: Vector, axis: Axis, sign: number): Vector {
  if (axis === 0) return [x, -sign * z, sign * y];
  if (axis === 1) return [sign * z, y, -sign * x];
  return [-sign * y, sign * x, z];
}

export function applyTurn(cube: readonly Sticker[], turn: Turn): Sticker[] {
  const { axis, layer, angle } = turn;
  const sign = Math.sign(angle);
  return cube.map((sticker) =>
    sticker.position[axis] === layer
      ? {
          color: sticker.color,
          position: quarterTurn(sticker.position, axis, sign),
          normal: quarterTurn(sticker.normal, axis, sign),
        }
      : sticker,
  );
}

export function solved(cube: readonly Sticker[]) {
  return faces.every(({ normal }) => {
    const side = cube.filter((s) => s.normal.toString() === normal.toString());
    return side.every((s) => s.color === side[0].color);
  });
}

export function scramble() {
  const axis = axes[Math.floor(Math.random() * axes.length)];
  const solution = {
    axis,
    layer: axis === 1 ? -1 : 1,
    angle: Math.random() < 0.5 ? 90 : -90,
  };
  return {
    solution,
    cube: applyTurn(solvedCube, { ...solution, angle: -solution.angle }),
  };
}

export const pitch = -26;
export const yaw = -33;

// Use the front face for X/Y turns and the right face for Z turns.
export function isHandle(position: Vector, normal: Vector, solution: Turn) {
  const faceAxis = solution.axis === 2 ? 0 : 2;
  return (
    position[solution.axis] === solution.layer &&
    position[faceAxis] === 1 &&
    normal[faceAxis] === 1
  );
}
