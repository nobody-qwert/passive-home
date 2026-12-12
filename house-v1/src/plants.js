/**
 * Planting for the exterior visualisation. All coordinates in metres.
 * The trees and beds illustrate a garden, not surveyed solar obstructions.
 */
export function plantGarden(THREE, parent, orchard=false) {
  const {Vector3, Color} = THREE;
  const up = new Vector3(0, 1, 0);
  const soil = -0.16;
  let seed = 40521;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const range = (a, b) => a + random() * (b - a);
  const angle = () => random() * Math.PI * 2;
  const radial = (azimuth, radius, y = 0) =>
    new Vector3(Math.cos(azimuth) * radius, y, Math.sin(azimuth) * radius);
  const tint = (a, b) => new Color(a).lerp(new Color(b), random());

  // Batch by surface so drawing the garden has a fixed cost per frame.
  function batch() {
    const positions = [], colors = [], indices = [], uv = [];
    function vertex(p, color, value, u, v) {
      positions.push(p.x, p.y, p.z);
      colors.push(value * color.r, value * color.g, value * color.b);
      if (u !== undefined) uv.push(u, v);
    }
    function finish(name, material, shadow = true, receive = shadow) {
      const geometry = new THREE.BufferGeometry();
      const attribute = (arr, size) => new THREE.Float32BufferAttribute(arr, size);
      geometry.setAttribute('position', attribute(positions, 3));
      geometry.setAttribute('color', attribute(colors, 3));
      if (uv.length) geometry.setAttribute('uv', attribute(uv, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = name;
      mesh.castShadow = shadow;
      mesh.receiveShadow = receive;
      parent.add(mesh);
    }
    function narrowCrown(start, x) {
      // Preserve air between the gable eaves and the outermost leaves.
      for (let i = 3 * start; i < positions.length; i += 3) {
        const d = positions[i] - x;
        if (d * Math.sign(x) < -.75) positions[i] = x + Math.sign(d) *
          (.75 + .73 * Math.tanh((Math.abs(d) - .75) / .73));
      }
    }
    return {vertex, indices, next: () => positions.length / 3, finish, narrowCrown};
  }
  const bark = batch(), leaves = batch(), herbs = batch(), shade = batch();

  const flowers = batch(), meadow = batch(), beds = [];

  function texture(paint, width = 256, height = 256) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext('2d'));
    return new THREE.CanvasTexture(canvas);
  }

  // An individual twig with alternating leaves, each with a front and a shaded half.
  const sprig = texture(ctx => {
    ctx.translate(128, 256);
    ctx.strokeStyle = '#aaa185';
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-11, -95, 10, -212);
    ctx.stroke();
    for (let i = 0; i < 10; i++) {
      const sign = i % 2 ? 1 : -1;
      const scale = 1 - i * .041;
      const y = -14 - i * 21;
      ctx.save();
      ctx.translate(i * i * .19 - i * .67 - 2, y);
      ctx.rotate(i === 9 ? .08 : sign * range(.84, 1.31));
      ctx.scale(scale, scale);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(13 * side, -14, 42 * side, -44, 0, -89);
        ctx.quadraticCurveTo(-4 * side, -48, 0, 0);
        ctx.fillStyle = side < 0 ? '#ffffff' : '#cdd2bf';
        ctx.fill();
      }
      ctx.restore();
    }
  });

  // Soft occlusion at soil level is independent of the direction of sunlight.
  const occlusion = texture(ctx => {
    const grad = ctx.createRadialGradient(128, 128, 2, 128, 128, 128);
    grad.addColorStop(0, '#fff');
    grad.addColorStop(.46, '#ffffff86');
    grad.addColorStop(1, '#ffffff00');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  });
  function cushion(x, z, radius) {
    const k = shade.next(), color = new Color(0x28270f);
    beds.push([x, z, radius * .85]);
    const y = soil + range(.013, .016);
    for (let i = 0; i < 4; i++) {
      const u = i % 2, v = i >> 1;
      shade.vertex(new Vector3(x + (u * 2 - 1) * radius, y, z + (1 - 2 * v) * radius),
        color, 1, u, v);
    }
    shade.indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }

  // A tapered segment with shared normals around its circumference.
  function branch(a, b, r0, r1, color, sides = 4) {
    const k = bark.next();
    const axis = b.clone().sub(a).normalize();
    // Extend the two ends slightly so angled forks close at the crotch.
    a = a.clone().addScaledVector(axis, -r0 * .64);
    b = b.clone().addScaledVector(axis, r1 * .64);
    const side = axis.clone().cross(Math.abs(axis.y) > .95 ? new Vector3(1, 0, 0) : up).normalize();
    const radialNormal = axis.clone().cross(side);
    for (let i = 0; i < sides; i++) {
      const theta = i * Math.PI * 2 / sides;
      const d = side.clone().multiplyScalar(Math.cos(theta)).addScaledVector(radialNormal, Math.sin(theta));
      bark.vertex(a.clone().addScaledVector(d, r0), color, .86);
      bark.vertex(b.clone().addScaledVector(d, r1), color, 1.05);
      const j = k + i * 2, next = k + ((i + 1) % sides) * 2;
      bark.indices.push(j, next, j + 1, j + 1, next, next + 1);
    }
  }

  // Width can rotate about each twig so it remains volumetric from above.
  function leafyTwig(a, b, color, width, twist, surface = leaves, cell = 0) {
    const d = b.clone().sub(a).normalize();
    const across = d.clone().cross(up).normalize().applyAxisAngle(d, twist);
    const k = surface.next();
    for (let i = 0; i < 4; i++) {
      const u = i % 2, v = i >> 1;
      const pos = (v ? b : a).clone().addScaledVector(across, (u - .5) * width);
      const texU = surface === leaves ? u : (cell + u * .96 + .02) / 3;
      surface.vertex(pos, color, v ? 1.23 : .69, texU, v);
    }
    surface.indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }

  function tree(x, z, height, radius, dark, light) {
    const base = new Vector3(x, soil, z);
    const barkStart = bark.next(), leafStart = leaves.next();
    const wood = tint(0x817462, 0x746457);
    const rotation = angle();
    cushion(x, z, 1.1);
    for (let i = 0; i < 7; i++) {
      branch(base.clone().addScaledVector(up, .27), base.clone().add(radial(angle(), range(.2, .42), -.03)),
        .071, .024, wood, 7);
    }

    // One leader and four rising forks support irregular fans of lateral branches.
    const trunk = [base];
    for (let stem = 0; stem < 5; stem++) {
      let a = stem ? trunk[stem % 3 + 1] : base;
      const stemYaw = rotation + Math.PI * .5 * stem + range(-.32, .32);
      const stemTip = base.clone().add(radial(stemYaw, radius * (stem ? range(.30, .47) : .08),
        height * (stem ? range(.55, .68) : .82)));
      const start = a;
      const thickness = stem ? .048 : .107;
      const steps = stem ? 8 : 13;
      for (let j = 1; j <= steps; j++) {
        const t = j / steps;
        const b = start.clone().lerp(stemTip, t).add(radial(angle(), range(.025, .078)));
        branch(a, b, thickness * (1.14 - t + 1 / steps), thickness * (1.14 - t), wood, 8);
        if (!stem) trunk.push(b);
        a = b;
        if (j < steps - 5) continue;
        const yaw = stemYaw + (stem ? (j % 2 ? 1 : -1) * range(.05, 1.35) : j * 2.4);
        const length = radius * range(.25, .48) * (t > .91 && !stem ? .46 : .9);
        const mid = a.clone().add(radial(yaw, length * .53, range(.09, .29)));
        const tip = mid.clone().add(radial(yaw + range(-.4, .4), length * .47, range(.09, .27)));
        branch(a, mid, .024, .015, wood, 6);
        branch(mid, tip, .015, .009, wood, 5);

        for (let fork = 0; fork < 4; fork++) {
          const join = fork < 2 ? mid : tip;
          const direction = yaw + (fork % 2 ? -1 : 1) * range(.18, 1.39);
          const end = join.clone().add(radial(direction, range(.18, .4), range(.04, .42)));
          branch(join, end, .009, .004, wood);
          const hue = tint(dark, light).multiplyScalar(.50 + .62 * (end.y - soil) / height);
          for (let shoot = 0; shoot < 6; shoot++) {
            const axis = direction + (shoot - 2.5) * .78 + range(-.2, .2);
            const origin = join.clone().lerp(end, .39 + .12 * shoot);
            const apex = origin.clone().add(radial(axis, range(.12, .29), range(-.1, .32)));
            branch(origin, apex, .004, .001, wood, 3);
            for (let leaf = 0; leaf < 5; leaf++) {
              const from = origin.clone().lerp(apex, leaf / 4);
              const leafYaw = axis + (leaf % 2 ? 1 : -1) * range(.15, 1.57);
              const to = from.clone().add(radial(leafYaw, range(.17, .39), range(-.26, .29)));
              leafyTwig(from, to, hue, range(.22, .34), range(-1.54, 1.54));
            }
          }
        }
      }
    }
    bark.narrowCrown(barkStart, x);
    leaves.narrowCrown(leafStart, x);
  }

  function shrub(x, z, radius, height, dark, light) {
    const base = new Vector3(x, soil, z);
    const stemColor = new Color(0x675a38);
    cushion(x, z, radius * 1.36);
    for (let i = 0; i < 45; i++) {
      const phi = angle(), r = Math.sqrt(random());
      const apex = base.clone().add(radial(phi, radius * r * .8,
        height * Math.sqrt(1 - .84 * r * r) * range(.65, 1.03)));
      branch(base, apex, .008, .002, stemColor, 3);
      const hue = tint(dark, light).multiplyScalar(range(.74, 1));
      for (let j = 0; j < 5; j++) {
        const a = base.clone().lerp(apex, .4 + .15 * j);
        const b = a.clone().add(radial(phi + range(-1.58, 1.58), radius * range(.29, .60), range(.02, .17)));
        leafyTwig(a, b, hue, range(.14, .26), range(-1.5, 1.5));
      }
    }
  }

  // Narrow bent leaves and stems. The dim root and pale tip simulate light
  // passing through the outer edges of a clump without translucent polygons.
  function blade(a, b, bend, width, color) {
    const k = herbs.next(), off = radial(angle(), width);
    const m = a.clone().lerp(b, .54).add(bend);
    herbs.vertex(a.clone().sub(off), color, .31);
    herbs.vertex(a.clone().add(off), color, .31);
    herbs.vertex(m.clone().sub(off), color, .79);
    herbs.vertex(m.clone().add(off), color, .79);
    herbs.vertex(b, color, 1.3);
    herbs.indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4);
  }

  // One three-cell cutout atlas. Every bloom is carried on two intersecting
  // planes aligned with its stem, including when viewed from above.
  function bloomAtlas() {
    return texture(ctx => {
      function stroke(x1, y1, x2, y2, width, color) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
      }
      function fleck(x, y, w, h, rotation, color) {
        ctx.beginPath();
        ctx.ellipse(x, y, w, h, rotation, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
      // Arching oat panicle.
      stroke(128, 256, 127, 25, 5, '#d6c9ad');
      for (let i = 0; i < 140; i++) {
        const y = range(40, 246);
        const fan = Math.sin(Math.PI * (y - 30) / 235);
        const x = 128 + (i % 2 ? 1 : -1) * range(12, 88) * fan;
        const tip = Math.max(12, y - range(33, 75));
        stroke(128, y, x, tip, range(1.6, 3.8), '#e7e1d6');
        fleck(x, tip, 3, 10, (x - 128) / 105, '#fffbea');
      }
      // Lavender whorls become smaller towards the tip.
      ctx.translate(256,0);
      stroke(128,256,128,26,10,'#b4a893');
      for (let i = 0; i < 10; i++) {
        for (let j = 0; j < 11; j++) {
          const dx = range(-70,70) * Math.sin(.24 + i * .29);
          fleck(128 + dx, 222 - i * 22 + range(-9,9), range(11,21), range(8,15),
            dx / 100, ['#ebdcff','#b3a5cc','#e2c9f3','#ffffff'][j % 4]);
        }
      }
      // A branching white yarrow head.
      ctx.translate(256,0);
      for (let i = 0; i < 14; i++) {
        const x = range(32,224), y = 55 + .005 * (x-128)**2 + range(-24,17);
        stroke(128,256,x,y,4,'#a4a874');
        for (let j = 0; j < 7; j++) {
          const dx = range(-17,17), dy = range(-18,10);
          fleck(x + dx, y + dy, 9, 8, 0, '#fffeef');
          fleck(x + dx, y + dy, 3, 3, 0, '#eab95f');
        }
      }
    }, 768);
  }

  function tuft(x, z, h, species) {
    const grass = species === 'straw', violet = species === 'lavender';
    const base = new Vector3(x, soil, z);
    const width = h * (grass ? .77 : .65);
    const hue = grass ? tint(0x899244, 0xcac37f) : tint(0x506235, 0x829867);
    const drift = range(.02,.14);
    cushion(x, z, width * 1.42);
    for (let i = 0; i < 76; i++) {
      const yaw = angle(), r = Math.sqrt(random());
      const a = base.clone().add(radial(yaw, width * r * .38));
      const b = base.clone().add(radial(yaw, width * r, h * (1 - .7 * r * r) * range(.42, .93)));
      b.x += drift * h;
      const bend = radial(yaw, -.12 * r * width, h * .22 * r);
      const color = hue.clone().multiplyScalar(range(.52,1.28));
      blade(a, b, bend, grass ? range(.004,.012) : range(.007,.017), color);
    }
    const stalks = grass ? 21 : 18;
    for (let i = 0; i < stalks; i++) {
      const yaw = angle(), r = Math.sqrt(random());
      const tip = base.clone().add(radial(yaw, width * r * .82, h * range(.64, 1.08)));
      tip.x += drift * h;
      const bend = radial(yaw, -.034, .01);
      blade(base, tip, bend, .005, hue);
      const length = grass ? range(.12,.24) : violet ? range(.08,.15) : range(.065,.107);
      const extension = radial(yaw, r * length * (grass ? .58 : .25), length);
      extension.x += drift * length * 1.65;
      const tintHead = grass ? tint(0xd2b579,0xffffdc) : violet ? tint(0x745997,0xc1acdb) : tint(0xffecc4,0xfffef9);
      const end = tip.clone().add(extension);
      const spread = grass ? length * .35 : violet ? .035 : .105;
      const phase = angle();
      for (const twist of [phase, phase + Math.PI/2]) {
        leafyTwig(tip, end, tintHead, spread, twist, flowers, grass ? 0 : violet ? 1 : 2);
      }
    }
  }

  // Merge overlapping planting pockets into a single textured mulch layer.
  // Using one alpha-tested plane avoids seams between neighbouring clumps.
  function groundCover() {
    const mulch = texture(ctx => {
      ctx.translate(768,512);
      ctx.scale(60,60);
      ctx.fillStyle = '#6e563c';
      for (const [x,z,r] of beds) {
        ctx.beginPath();
        for (let i = 0; i < 35; i++) {
          const a = Math.PI * 2 * i / 35, d = r * range(.86,1.16);
          ctx.lineTo(x + Math.cos(a)*d,z + Math.sin(a)*d);
        }
        ctx.fill();
      }
      ctx.resetTransform();
      ctx.globalCompositeOperation = 'source-atop';
      const chips = ['#483825','#96805b','#483427','#ac8c68','#73604a'];
      for (let i = 0; i < 32000; i++) {
        ctx.fillStyle = chips[i % chips.length];
        ctx.fillRect(random()*1536, random()*1024, range(1,4.4), range(1,2.4));
      }
    },1536,1024);
    mulch.colorSpace = THREE.SRGBColorSpace;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(25.6,1024/60),
      new THREE.MeshLambertMaterial({map:mulch,alphaTest:.49}));
    floor.name = 'Mulched borders';
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = soil + .006;
    floor.receiveShadow = true;
    parent.add(floor);
  }

  // Single-triangle blades at lawn level. Most are grouped beside the path
  // edges and terrace. Outward from the building they blend into the turf.
  function lawn(x,z,count,strength) {
    if (Math.abs(x)<7.12 && Math.abs(z)<3.66) return;
    if (z>3.64 && x>-2.34 && x<-.72) return;
    if (z< -3.64 && x> -2.63 && x<1.23) return;
    if (z>3.64 && z<5.57 && x>-.65 && x<6.7) return;
    const color=tint(0x677a3f,0xb5b76d);
    for (let i=0;i<count;i++) {
      const k=meadow.next(), a=angle();
      const p=new Vector3(x + range(-.038,.038),soil-.004,z+range(-.038,.038));
      const edge=radial(a,range(.003,.008));
      const lean=radial(a+1.57,range(.005,.041)*strength,range(.036,.105)*strength);
      lean.x += lean.y*.18;
      meadow.vertex(p.clone().sub(edge),color,.37);
      meadow.vertex(p.clone().add(edge),color,.45);
      meadow.vertex(p.add(lean),color,range(1.07,1.9));
      meadow.indices.push(k,k+1,k+2);
    }
  }

  if(orchard){
    for(const [e,n,h,r] of [[7.2,36.8,4.6,1.86],[10.9,37.5,5.3,1.95],[15.2,37.4,4.4,1.73],
      [2.4,26.5,4.2,1.61],[2.5,30.7,5.4,1.92],[8.5,19.8,3.4,1.42],[22.8,37.46,4.33,1.52]]){
      tree(e-12.5,10.15-n,h,r,0x596c35,0xb7bf69);
    }
    bark.finish('Orchard trunks',new THREE.MeshLambertMaterial({vertexColors:true}));
    leaves.finish('Orchard leaves',new THREE.MeshLambertMaterial({
      vertexColors:true,side:THREE.DoubleSide,map:sprig,alphaTest:.39,emissive:0x151d06
    }));
    return;
  }
  tree(-9.01, 1.25, 5.85, 2.08, 0x566e38, 0xb9c275);
  tree(9.01, -3.48, 5.25, 1.97, 0x526737, 0xacba6f);
  const shrubs = [
    [-9.09,.53,.66,.83], [-9.57,1.14,.55,.44], [-8.22,1.65,.45,.61],
    [-7.85,2.62,.49,.59], [-7.68,3.54,.59,.78], [-6.87,4.07,.59,.63],
    [-6.16,4.19,.43,.38], [-3.08,4.1,.39,.49],
    [6.97,4.07,.27,.39], [7.54,3.69,.55,.72], [7.98,2.94,.39,.53],
    [8.44,-4.06,.53,.73], [9.18,-3.45,.65,.82], [9.36,-2.57,.48,.41],
    [6.23,-4.12,.47,.54], [5.36,-4.21,.41,.42], [-5.74,-4.1,.47,.65],
  ];
  for (const [x,z,r,h] of shrubs) {
    if (random() < .43) shrub(x,z,r,h,0x596547,0x96a978);
    else shrub(x,z,r,h,0x3e5727,0xa6ac56);
  }

  // Two looser groups frame the garden entrances.
  for (const [x,z,r,h] of [[-4.91,-4.13,.53,.74],[-3.63,-4.17,.43,.65],[1.92,-4.05,.41,.82],
      [3.63,-4.28,.6,.78],[4.5,-4.09,.36,.63],[7.38,-4.19,.47,.74],[8.49,3.83,.48,.62]]) {
    shrub(x,z,r,h,0x405731,0x97a771);
  }

  // Offset ribbons of mixed species on the approach and around the two trees.
  function drift(x, z, dx, dz, count, h, species) {
    for (let i = 0; i < count; i++) {
      tuft(x + dx * i + range(-.074,.074), z + dz * i + range(-.085,.085),
        range(.73,1.1) * h, species);
    }
  }
  drift(-7.74,4.15,.42,.13,5,.59,'straw');
  drift(-6.34,4.47,.31,.02,6,.47,'lavender');
  drift(-5.65,4.08,.38,0,6,.46,'white');
  drift(-4.19,4.47,.31,.04,5,.44,'straw');
  drift(-3.61,4.30,.23,.05,4,.49,'lavender');
  drift(-8.23,1.87,-.33,.12,6,.53,'lavender');
  drift(-8.65,2.37,.19,.28,5,.69,'straw');
  drift(-8.67,.67,.17,-.37,5,.62,'white');
  drift(-6.53,-4.13,.37,-.03,5,.53,'straw');
  drift(7.84,-3.61,.12,.43,6,.56,'lavender');
  drift(8.72,-2.7,.24,.31,5,.62,'white');
  drift(8.34,-4.63,.37,.09,4,.58,'straw');
  drift(7.67,2.73,.14,-.38,4,.42,'white');
  drift(8.04,3.82,-.24,.23,5,.51,'straw');
  drift(6.99,4.53,.03,.32,4,.45,'lavender');
  drift(6.29,-4.51,-.39,.02,5,.54,'lavender');
  drift(.07,5.91,.37,-.025,4,.46,'straw');
  drift(5.83,5.91,.34,0,4,.38,'white');

  drift(-7.96,4.68,.37,.09,7,.54,'white');
  drift(-5.84,4.84,.32,.018,8,.35,'straw');
  drift(-3.48,4.93,.12,.29,5,.44,'white');
  drift(-.24,6.18,.25,.055,5,.32,'lavender');
  drift(.91,6.05,.18,.04,4,.26,'white');
  drift(5.16,5.98,.24,.055,7,.39,'lavender');
  drift(6.89,6.04,.36,-.16,5,.54,'straw');
  drift(7.43,5.14,.28,-.35,6,.64,'white');
  drift(8.15,4.48,.14,-.27,8,.71,'straw');
  drift(-6.34,-4.49,.27,-.06,9,.53,'lavender');
  drift(-4.78,-4.65,.36,.013,6,.66,'white');
  drift(-3.41,-4.9,.05,-.27,4,.49,'straw');
  drift(1.68,-4.25,.25,-.16,6,.55,'lavender');
  drift(2.77,-4.27,.36,-.025,7,.73,'straw');
  drift(3.84,-4.86,.24,-.02,6,.41,'white');
  drift(6.62,-4.19,.24,-.19,7,.54,'white');

  groundCover();
  for (let i=0;i<5100;i++) {
    const x=range(-12.2,12.2),z=range(-10,10);
    lawn(x,z,7,range(.63,1.02));
  }
  for (let i=0;i<480;i++) {
    const z=range(3.72,8.4), inset=.027 + random()**2*.26;
    lawn(-2.34-inset,z,6,1.08);
    lawn(-2.63-inset,-z,6,1.08);
    lawn(1.23+inset,-z,6,1.08);
    if(z>5.57)lawn(-.72+inset,z,6,1.08);
    lawn(range(-.61,6.82),5.57+inset,8,1.19);
    lawn(6.70+inset,range(3.81,5.55),6,1.15);
  }

  const foliage = {vertexColors: true, side: THREE.DoubleSide};
  bark.finish('Tree limbs and stems', new THREE.MeshLambertMaterial({vertexColors:true}));
  leaves.finish('Broadleaf planting', new THREE.MeshLambertMaterial({
    ...foliage, map: sprig, alphaTest: .39, emissive: 0x1e210d
  }));
  herbs.finish('Border perennials', new THREE.MeshLambertMaterial({...foliage, emissive: 0x232313}));
  flowers.finish('Prairie flowers and seed heads', new THREE.MeshLambertMaterial({
    ...foliage, map: bloomAtlas(), alphaTest: .22, emissive: 0x373023
  }));
  meadow.finish('Lawn blades', new THREE.MeshLambertMaterial({...foliage, emissive: 0x20260f}), false, true);
  shade.finish('Plant contact shadows', new THREE.MeshBasicMaterial({
    ...foliage, map: occlusion, transparent: true, opacity: .56, depthWrite: false,
  }), false);
}
