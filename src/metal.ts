import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  ShaderMaterial,
  Vector3,
} from "three";

/** A virtual studio of area lights reflected in the surface. Work in view space
 * so the light bank stays with the lens when we dolly around an object. */
export function metal(tint = "#e8bb82", grooved = false) {
  return new ShaderMaterial({
    uniforms: { tint: { value: new Color(tint) }, grooved: { value: grooved } },
    side: DoubleSide,
    vertexShader: `
  varying vec3 N,V;
  varying vec2 st;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   N=normalMatrix*normal; V=-p.xyz; st=uv;
   gl_Position=projectionMatrix*p;
  }`,
    fragmentShader: `
  varying vec3 N,V;
  varying vec2 st;
  uniform vec3 tint;
  uniform bool grooved;
  float panel(float p,float center,float width,float falloff){
    return 1.-smoothstep(width,width+falloff,abs(p-center));
  }
  void main(){
   vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
   vec3 view=normalize(V);
   vec3 r=reflect(-view,n);
   float f=pow(1.-max(0.,dot(n,view)),3.);
   float up=r.y+.23*r.x;
   float key=panel(up,.67,.045,.32)*(.64-.36*r.x);
   float soft=panel(up,.43,.022,.39);
   float edge=panel(r.x+.3*r.y,-.84,.024,.14);
   float kicker=panel(r.x-.32*r.y,.88,.008,.12);
   float strip=panel(up,-.53,.018,.105);
   float base=.003+.055*max(0.,n.y)+.012*max(0.,r.z);
   float bank=key*2.6+soft*.42+edge*1.22+kicker*2.2+strip*1.08;
   float hot=panel(up,.77,.006,.082)*1.9+panel(up,-.73,.007,.056)*.7;
   float occlusion=grooved?st.x:1.;
   vec3 albedo=mix(tint,vec3(1.),.26*f);
   vec3 c=(base+bank)*albedo + hot*mix(tint,vec3(1.),.37);
   c+=f*(.13+.6*key+.6*strip)*vec3(1.,.85,.66);
   c*=occlusion*occlusion; c=pow(c,vec3(1.22));
   c=1.-exp(-c);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`,
  });
}

const tau = Math.PI * 2;
const Z = new Vector3(0, 0, 1);
// Three closed curves. Each cross section carries a row of individually
// bevelled metal lamellae. Parallel transport in the XY frame avoids seams.
function path(t: number, id: number) {
  if (id === 1)
    return new Vector3(
      2.64 * Math.cos(t),
      1.67 * Math.sin(2 * t),
      1.07 * Math.sin(t),
    );
  if (id === 2)
    return new Vector3(
      2.18 * Math.cos(t),
      2.18 * Math.sin(t),
      0.92 * Math.cos(3 * t),
    );
  const r = 2 + 0.83 * Math.cos(3 * t);
  return new Vector3(
    r * Math.cos(2 * t),
    r * Math.sin(2 * t),
    1.09 * Math.sin(3 * t),
  );
}
export function sculpture(id: number, small: boolean) {
  const strips = small ? 15 : 19,
    steps = small ? 200 : 340;
  const vertices: number[] = [],
    normals: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const pathPoints = Array.from({ length: steps }, (_, i) =>
    path((i / steps) * tau, id),
  );
  const frames = pathPoints.map((p, i) => {
    const t = (i / steps) * tau;
    const tangent = pathPoints[(i + 1) % steps]
      .clone()
      .sub(pathPoints[(i + steps - 1) % steps])
      .normalize();
    const spin =
      id === 0
        ? 0.96 * Math.sin(3 * t + 0.34) + 0.44
        : id === 1
          ? t + 0.26
          : 2 * t + 0.4;
    const across = new Vector3()
      .crossVectors(tangent, Z)
      .normalize()
      .applyAxisAngle(tangent, spin);
    const depth = new Vector3().crossVectors(across, tangent).normalize();
    // Approximate shadow from non-adjacent stretches of the loop.
    let distance = 4;
    for (let j = 0; j < steps; j += 4) {
      const d = Math.abs(i - j);
      if (Math.min(d, steps - d) > steps * 0.12)
        distance = Math.min(distance, p.distanceTo(pathPoints[j]));
    }
    return {
      p,
      across,
      depth,
      shadow: Math.min(1, 0.34 + Math.pow(distance / 2.75, 3)),
    };
  });
  const width = id === 0 ? 1.56 : 1.96;
  const pitch = width / strips;
  const w = pitch * 0.452;
  // Cross section stores x,y offset, x,y normal and local cavity shading.
  const profile = [
    [-1, 0.68, -1, 0, 0.1],
    [-0.92, 0.94, -0.84, 0.54, 0.68],
    [-0.56, 1, -0.09, 0.98, 1],
    [0.56, 1, 0.09, 0.98, 1],
    [0.92, 0.94, 0.84, 0.54, 0.72],
    [1, 0.68, 1, 0, 0.1],
    [1, -0.68, 1, 0, 0.1],
    [0.92, -0.94, 0.84, -0.54, 0.72],
    [0.56, -1, 0.09, -0.98, 1],
    [-0.56, -1, -0.09, -0.98, 1],
    [-0.92, -0.94, -0.84, -0.54, 0.68],
    [-1, -0.68, -1, 0, 0.1],
  ];
  const count = profile.length;
  const direction = new Vector3(),
    n = new Vector3(),
    v = new Vector3();
  for (let b = 0; b < strips; b++) {
    const a = (b / (strips - 1)) * 2 - 1;
    const thickness = 0.195 + 0.18 * (1 - a * a);
    const offset = (a * (width - pitch)) / 2;
    const start = vertices.length / 3;
    frames.forEach(({ p, across, depth, shadow }, i) => {
      profile.forEach(([x, y, nx, ny, shade], k) => {
        v.copy(p)
          .addScaledVector(across, offset + x * w)
          .addScaledVector(depth, y * thickness);
        const rim = (b === 0 && nx < 0) || (b === strips - 1 && nx > 0);
        n.copy(across)
          .multiplyScalar(nx + 0.42 * a * Math.abs(ny))
          .addScaledVector(depth, ny)
          .normalize();
        const next = frames[(i + 1) % steps],
          prev = frames[(i + steps - 1) % steps];
        direction
          .copy(next.p)
          .sub(prev.p)
          .addScaledVector(next.across, offset + x * w)
          .addScaledVector(prev.across, -offset - x * w)
          .addScaledVector(next.depth, y * thickness)
          .addScaledVector(prev.depth, -y * thickness)
          .normalize();
        n.addScaledVector(direction, -direction.dot(n)).normalize();
        vertices.push(v.x, v.y, v.z);
        normals.push(n.x, n.y, n.z);
        uv.push((rim ? 1 : shade) * shadow, 0);
        const j = start + i * count,
          l = start + ((i + 1) % steps) * count,
          h = (k + 1) % count;
        indices.push(j + k, j + h, l + k, j + h, l + h, l + k);
      });
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  return new Mesh(geometry, metal(["#efbd86", "#d4d3d0", "#c69467"][id], true));
}
