import {
  Group,
  Mesh,
  SphereGeometry,
  MeshBasicMaterial,
  BufferGeometry,
  Vector3,
  TubeGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  Line,
  LineBasicMaterial,
  Points,
  PointsMaterial,
  BoxGeometry,
  EdgesGeometry,
  LineSegments,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { metal } from "./metal";

const pi = Math.PI;
function filament(
  parent: Group,
  points: Vector3[],
  color = "#dfbd8e",
  alpha = 0.7,
) {
  parent.add(
    new Line(
      new BufferGeometry().setFromPoints(points),
      new LineBasicMaterial({ color, transparent: true, opacity: alpha }),
    ),
  );
}
function bead(parent: Group, p: Vector3, size: number) {
  const m = new Mesh(
    new SphereGeometry(size, 12, 8),
    new MeshBasicMaterial({ color: "#ffdf9f" }),
  );
  m.position.copy(p);
  parent.add(m);
  return m;
}
function globe(small: boolean) {
  const group = new Group();
  const polar = (lon: number, lat: number, r = 2.33) => {
    const a = ((lon - 55) * pi) / 180,
      b = (lat * pi) / 180;
    return new Vector3(
      Math.sin(a) * Math.cos(b),
      Math.sin(b),
      Math.cos(a) * Math.cos(b),
    ).multiplyScalar(r);
  };
  group.add(
    new Mesh(
      new SphereGeometry(2.3, 64, 48),
      new MeshBasicMaterial({ color: "#12110f" }),
    ),
  );
  for (let i = -165; i <= 180; i += 15) {
    filament(
      group,
      Array.from({ length: 91 }, (_, j) => polar(i, j * 2 - 90)),
      "#c09e69",
      0.2,
    );
    if (Math.abs(i) < 90)
      filament(
        group,
        Array.from({ length: 181 }, (_, j) => polar(j * 2, i)),
        "#c09e69",
        0.2,
      );
  }
  const points = [];
  for (let i = 0; i < (small ? 3700 : 7000); i++) {
    const y = 1 - (2 * (i + 0.5)) / (small ? 3700 : 7000);
    points.push(polar(i * 137.5077, (Math.asin(y) * 180) / pi));
  }
  group.add(
    new Points(
      new BufferGeometry().setFromPoints(points),
      new PointsMaterial({ size: 0.025, color: "#ddba83" }),
    ),
  );
  const from = polar(77.6, 13);
  const ends = [
    [-0.12, 51.5],
    [139, 35],
    [55, 25],
    [103, 1],
    [18, -34],
    [151, -33],
    [-74, 41],
    [31, 30],
  ];
  const signals = ends.map(([lon, lat]) => {
    const to = polar(lon, lat);
    const path = Array.from({ length: 81 }, (_, i) => {
      const t = i / 80;
      return from
        .clone()
        .lerp(to, t)
        .normalize()
        .multiplyScalar(
          2.34 + (0.4 + 0.14 * from.distanceTo(to)) * Math.sin(t * pi),
        );
    });
    filament(group, path);
    bead(group, to, 0.045);
    return { dot: bead(group, path[0], 0.036), path };
  });
  bead(group, from, 0.092);
  group.rotation.z = 0.23;
  group.userData.move = (t: number) =>
    signals.forEach(({ dot, path }, i) =>
      dot.position.copy(path[Math.floor((t * 13 + i * 17) % 81)]),
    );
  return group;
}
function monolith() {
  const group = new Group();
  const geom = new RoundedBoxGeometry(3.7, 0.31, 3.7, 3, 0.085);
  const alloy = metal("#dcb57c"),
    silver = metal("#c9c8c4");
  for (let i = -5; i <= 5; i++) {
    const slab = new Mesh(geom, i === 0 ? silver : alloy);
    slab.position.y = i * 0.37;
    group.add(slab);
  }
  group.rotation.set(0.37, 0.62, 0);
  group.userData.move = (t: number) =>
    group.children.forEach(
      (slab, i) =>
        (slab.rotation.y = (i - 5) * (0.087 + 0.054 * Math.sin(t * 0.54))),
    );
  return group;
}
function iris(small: boolean) {
  const group = new Group(),
    steps = small ? 36 : 58;
  const gold = metal("#ce9f63"),
    pearl = metal("#d9d6cf");
  for (let i = 0; i < 6; i++) {
    const outer = i % 2 === 0;
    const point = (s: number, t: number) => {
      const width = Math.pow(Math.sin(Math.PI * s), 0.69) * t;
      const a = (i * pi) / 3 + 0.17 * s;
      const x = width * (outer ? 1.13 : 0.81),
        z = outer ? 2.76 * s : 1.15 * Math.sin(s * 2.5);
      const y =
        (outer ? 1.05 * Math.sin(s * 3.8) : 2.95 * s) +
        0.37 * width * t +
        0.078 * width * Math.sin(t * 17) -
        0.65;
      return new Vector3(
        Math.cos(a) * x + Math.sin(a) * z,
        y,
        -Math.sin(a) * x + Math.cos(a) * z,
      );
    };
    const verts: number[] = [],
      idx: number[] = [];
    for (let j = 0; j <= steps; j++) {
      for (let k = 0; k <= steps; k++) {
        const v = point(j / steps, (2 * k) / steps - 1);
        verts.push(v.x, v.y, v.z);
        const a = j * (steps + 1) + k,
          b = a - steps - 1;
        if (k * j) idx.push(a, a - 1, b - 1, a, b - 1, b);
      }
    }
    const surface = new BufferGeometry();
    surface.setAttribute("position", new Float32BufferAttribute(verts, 3));
    surface.setIndex(idx);
    surface.computeVertexNormals();
    group.add(new Mesh(surface, outer ? gold : pearl));
    for (let n = -7; n <= 7; n++)
      filament(
        group,
        Array.from({ length: steps + 1 }, (_, j) => point(j / steps, n / 7)),
        "#ffdf95",
        0.44,
      );
  }
  const stem = new CatmullRomCurve3([
    new Vector3(-0.5, -3.25, -0.7),
    new Vector3(-0.04, -2.1, -0.25),
    new Vector3(0, -0.61, 0),
  ]);
  group.add(new Mesh(new TubeGeometry(stem, 30, 0.055, 9, false), gold));
  group.rotation.set(0.36, 0.52, -0.23);
  return group;
}
function house() {
  const group = new Group(),
    dark = metal("#745e48"),
    champagne = metal(),
    silver = metal("#beafa1");
  const line = new LineBasicMaterial({
    color: "#ffdc9e",
    transparent: true,
    opacity: 0.55,
  });
  function volume(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat = dark,
  ) {
    const g = new BoxGeometry(w, h, d),
      m = new Mesh(g, mat);
    m.position.set(x, y, z);
    group.add(m);
    m.add(new LineSegments(new EdgesGeometry(g), line));
  }
  volume(0, -1.56, 0, 5.8, 0.14, 4.4);
  volume(-0.4, -0.8, 0, 3.6, 1.44, 3.1);
  volume(0.18, 0, 0, 5.2, 0.19, 3.85, silver);
  volume(0.35, 0.79, -0.2, 4.12, 1.44, 2.85);
  volume(0.35, 1.57, -0.1, 4.6, 0.18, 3.55, champagne);
  for (let i = 0; i < 15; i++)
    volume(-1.62 + 0.086 * i, 0.8, 1.37, 0.044, 1.4, 0.24, champagne);
  for (let i = 0; i < 6; i++)
    volume(-0.33 + i * 0.53, 0.8, 1.24, 0.023, 1.4, 0.045, silver);
  for (let i = 0; i < 6; i++)
    volume(-2.15 + i * 0.7, -0.8, 1.57, 0.045, 1.42, 0.04, silver);
  for (let i = 0; i < 2; i++)
    volume(2.4, -0.8, 1.5 - i * 3, 0.07, 1.45, 0.07, champagne);
  group.rotation.set(0.36, -0.62, 0);
  return group;
}
export function objectFor(type: string, index: number, small: boolean) {
  if (type === "venture") return index ? monolith() : globe(small);
  return index ? house() : iris(small);
}
