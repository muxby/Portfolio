// One local coordinate system for the tower, support shaft, and rotating sails.
export const mill = {
  x: 1.06,
  z: 0.57,
  ground: 0.1,
  hubHeight: 1.02,
  towerRadius: 0.27,
  towerHeight: 1.1,
  roofRadius: 0.245,
  shaftStart: 0.17,
  shaftEnd: 0.49,
  rotorOffset: 0.451,
  rotorHalfThickness: 0.019,
  sweepRadius: 0.64,
} as const;
export function rotorTowerClearance() {
  // All swept angles have the same Z envelope. Using the tower's *maximum* radius
  // over all swept heights also covers the smaller domed roof and tapered shell.
  const front = mill.z + Math.max(mill.towerRadius, mill.roofRadius);
  const closestSail = mill.z + mill.rotorOffset - mill.rotorHalfThickness;
  return closestSail - front;
}
