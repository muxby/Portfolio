import { patrolMaps } from "./patrolSurfaces";
import { patrol } from "./patrolMotion";
import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import { sentry } from "./sentry";
import { trail } from "./route";
import { ground } from "./valley";

export function checkpoint() {
  const group = new Group();

  function place(d: number, offset: number) {
    const x = trail(d) + offset;
    const base = new Group();
    base.position.set(x, ground(x, d), -d);
    group.add(base);
    const shadow = new Mesh(
      new CircleGeometry(0.52, 24),
      new MeshBasicMaterial({
        color: 0x07140b,
        transparent: true,
        opacity: 0.53,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.y = 0.49;
    shadow.position.y = 0.025;
    base.add(shadow);
    return base;
  }

  const maps = patrolMaps();
  const guards = [-1, 1].map((side) => {
    const base = place(side < 0 ? 29.6 : 33.5, side * 1.24);
    const guard = sentry(side < 0, maps);
    guard.scale.x = -side;
    base.rotation.y = -side * 0.42;
    base.add(guard);
    const sample = patrol(side, base);
    return (time: number) => guard.walk(time, sample(time));
  });

  const desk = place(32.2, -1.36);
  desk.rotation.y = 0.32;
  function box(w: number, h: number, l: number, x: number, y: number, z: number, color: number) {
    const part = new Mesh(new BoxGeometry(w, h, l), new MeshStandardMaterial({ color }));
    part.position.set(x, y, z);
    desk.add(part);
    return part;
  }
  box(1.06, 0.87, 0.78, 0, 0.37, 0, 0x503622);
  for (let i = 0; i < 6; i++)
    box(0.17, 0.8, 0.04, (i - 2.5) * 0.175, 0.39, 0.4, i % 2 ? 0x896039 : 0x78522f);
  for (const sign of [-1, 1]) {
    box(1.1, 0.1, 0.86, 0, 0.39 + sign * 0.38, 0, 0xa37b50);
    box(0.09, 0.7, 0.06, sign * 0.48, 0.39, 0.44, 0x956737);
  }
  box(1.06, 0.09, 0.04, 0, 0.39, 0.44, 0xa97a48).rotation.z = 0.62;
  box(0.48, 0.09, 0.41, 0, 0.86, 0, 0x807964);
  box(0.54, 0.43, 0.35, 0, 1.18, -0.14, 0xa69f85);
  box(0.74, 0.59, 0.21, 0, 1.19, 0.12, 0xd5cdb3);
  box(0.65, 0.49, 0.025, 0, 1.21, 0.23, 0x23261e);
  box(0.12, 0.028, 0.012, 0.24, 0.93, 0.23, 0x595947);
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#18291e";
  ctx.fillRect(0, 0, 512, 384);
  ctx.fillStyle = "#ffbd51";
  ctx.font = "bold 74px monospace";
  ctx.fillText("LAN 1.6", 36, 101);
  ctx.font = "bold 31px monospace";
  ctx.fillText("de_forest  /  02:00", 36, 164);
  ctx.fillStyle = "#bbf099";
  ctx.fillText("Players     02 / 16", 36, 230);
  ctx.fillText("> PRESS B TO BUY_", 36, 321);
  ctx.fillStyle = "#0004";
  for (let y = 0; y < 384; y += 4) ctx.fillRect(0, y, 512, 1);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const screen = new Mesh(new PlaneGeometry(0.61, 0.45), new MeshBasicMaterial({ map }));
  screen.position.set(0, 1.21, 0.245);
  desk.add(screen);
  return Object.assign(group, {
    dispose() {
      maps.side.dispose();
    },
    update(time: number) {
      for (const patrol of guards) patrol(time);
    },
  });
}
