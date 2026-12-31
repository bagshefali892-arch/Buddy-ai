import * as THREE from 'three';

export interface ArticulatedPlayerRig {
  root: THREE.Group;
  hipsPivot: THREE.Group;
  spinePivot: THREE.Group;
  chestGroup: THREE.Group;
  neckPivot: THREE.Group;
  headGroup: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftAnkle: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightAnkle: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  footRing: THREE.Mesh;
  contactShadow: THREE.Mesh;
  // Runtime physics state for frame-rate independent kinematics
  phys: {
    x: number;
    z: number;
    vx: number;
    vz: number;
    prevVx: number;
    prevVz: number;
    yaw: number;
    stridePhase: number;
    leanX: number;
    leanZ: number;
    hipDrop: number;
    twistY: number;
    breathPhase: number;
  };
}

function createLatheLimb(
  profile: Array<[number, number]>,
  segments: number,
  material: THREE.Material,
  scaleX = 1,
  scaleZ = 1,
): THREE.Mesh {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.scale(scaleX, 1, scaleZ);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createBackNumberTexture(numberText: string, bgHex: string, fgHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = fgHex;
    ctx.font = 'bold 156px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(numberText, 128, 134);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSculptedBoot(bootMat: THREE.Material, soleMat: THREE.Material, accentMat: THREE.Material): THREE.Group {
  const boot = new THREE.Group();

  // Soleplate with sculpted arch
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.024, 0.275), soleMat);
  sole.position.set(0, 0.018, 0.075);
  sole.castShadow = true;
  boot.add(sole);

  // Subtle cleat studs under heel and forefoot (sit flush at y = 0)
  const studGeo = new THREE.CylinderGeometry(0.011, 0.008, 0.014, 8);
  const studPositions: Array<[number, number]> = [
    [-0.036, -0.04],
    [0.036, -0.04],
    [-0.038, 0.12],
    [0.038, 0.12],
    [-0.026, 0.18],
    [0.026, 0.18],
  ];
  for (const [sx, sz] of studPositions) {
    const stud = new THREE.Mesh(studGeo, soleMat);
    stud.position.set(sx, 0.007, sz);
    boot.add(stud);
  }

  // Sculpted leather upper
  const upperGeo = new THREE.CapsuleGeometry(0.056, 0.14, 8, 14);
  upperGeo.rotateX(Math.PI / 2);
  upperGeo.scale(0.98, 0.72, 1.15);
  const upper = new THREE.Mesh(upperGeo, bootMat);
  upper.position.set(0, 0.058, 0.09);
  upper.castShadow = true;
  boot.add(upper);

  // Heel counter cup
  const heel = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), bootMat);
  heel.scale.set(0.98, 1.05, 0.92);
  heel.position.set(0, 0.068, -0.015);
  heel.castShadow = true;
  boot.add(heel);

  // Classic diagonal boot stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.022, 0.07), accentMat);
  stripe.position.set(0, 0.062, 0.08);
  stripe.rotation.x = 0.25;
  boot.add(stripe);

  return boot;
}

export function buildArticulatedPlayer(
  role: 'attacker' | 'defender',
  initialX: number,
  initialZ: number,
): ArticulatedPlayerRig {
  const isAttacker = role === 'attacker';
  const root = new THREE.Group();
  root.position.set(initialX, 0, initialZ);

  // Calibrated PBR materials with realistic fabric vs leather vs skin roughness contrast
  const jerseyMat = new THREE.MeshStandardMaterial({
    color: isAttacker ? 0xf6f3ec : 0x7a1c1d,
    roughness: 0.84,
    metalness: 0.02,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: isAttacker ? 0x14532d : 0xf4c7c3,
    roughness: 0.7,
    metalness: 0.04,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: isAttacker ? 0x14532d : 0x2f0d10,
    roughness: 0.86,
    metalness: 0.02,
  });
  const sockMat = new THREE.MeshStandardMaterial({
    color: isAttacker ? 0xf6f3ec : 0x7a1c1d,
    roughness: 0.88,
    metalness: 0.01,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: isAttacker ? 0xcf946d : 0xb27b56,
    roughness: 0.58,
    metalness: 0.02,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: isAttacker ? 0x1b1916 : 0x232120,
    roughness: 0.3,
    metalness: 0.16,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0x101010,
    roughness: 0.65,
    metalness: 0.1,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: isAttacker ? 0x211811 : 0x171412,
    roughness: 0.9,
    metalness: 0.0,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x151412,
    roughness: 0.25,
    metalness: 0.1,
  });

  // Ground tactical ring (subtle, seated above turf to avoid Z-fighting)
  const ringGeo = new THREE.RingGeometry(0.42, 0.5, 36);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: isAttacker ? 0xffffff : 0xfca5a5,
    transparent: true,
    opacity: isAttacker ? 0.72 : 0.56,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const footRing = new THREE.Mesh(ringGeo, ringMat);
  footRing.position.y = 0.022;
  root.add(footRing);

  // Soft ground contact shadow under the player's stance
  const shadowGeo = new THREE.CircleGeometry(0.42, 24);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x0b1f13,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.014;
  root.add(contactShadow);

  // Pelvis / Hips root (~0.95m tall for realistic 1.80m human athlete proportions)
  const hipsPivot = new THREE.Group();
  hipsPivot.position.y = 0.95;
  root.add(hipsPivot);

  // Sculpted athletic shorts pelvis
  const pelvis = createLatheLimb(
    [
      [0.12, -0.06],
      [0.175, -0.02],
      [0.185, 0.07],
      [0.165, 0.16],
      [0.145, 0.19],
    ],
    20,
    shortsMat,
    1.16,
    0.84,
  );
  hipsPivot.add(pelvis);

  // Drawstring / waistband trim
  const waistBand = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 8, 22), trimMat);
  waistBand.rotation.x = Math.PI / 2;
  waistBand.scale.set(1.06, 0.78, 1);
  waistBand.position.y = 0.18;
  hipsPivot.add(waistBand);

  // Spine -> Ribcage / Chest pivot for athletic leaning & counter-twist
  const spinePivot = new THREE.Group();
  spinePivot.position.y = 0.18;
  hipsPivot.add(spinePivot);

  const chestGroup = new THREE.Group();
  spinePivot.add(chestGroup);

  // Sculpted athletic torso via LatheGeometry (tapered waist → broad lats/chest → shoulder cap)
  const torso = createLatheLimb(
    [
      [0.142, 0.0],
      [0.136, 0.09],
      [0.148, 0.21],
      [0.176, 0.34],
      [0.192, 0.45],
      [0.165, 0.51],
      [0.09, 0.54],
    ],
    22,
    jerseyMat,
    1.16,
    0.76,
  );
  chestGroup.add(torso);

  // Subtle heritage chest hoop stripe
  const chestStripe = createLatheLimb(
    [
      [0.171, 0.30],
      [0.183, 0.36],
      [0.19, 0.41],
    ],
    22,
    trimMat,
    1.165,
    0.77,
  );
  chestGroup.add(chestStripe);

  // Kit back number decal (10 for Attacker, 4 for Defender)
  const numTex = createBackNumberTexture(
    isAttacker ? '10' : '4',
    isAttacker ? '#f6f3ec' : '#7a1c1d',
    isAttacker ? '#14532d' : '#f4c7c3',
  );
  const numPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.22, 0.22),
    new THREE.MeshStandardMaterial({
      map: numTex,
      roughness: 0.82,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  numPlate.position.set(0, 0.32, -0.138);
  numPlate.rotation.y = Math.PI;
  chestGroup.add(numPlate);

  // Classic rib collar ring
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.019, 10, 22), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.52;
  chestGroup.add(collar);

  // Neck + Sculpted Head (brow, jawline, nose bridge, ears, hair)
  const neckPivot = new THREE.Group();
  neckPivot.position.y = 0.53;
  chestGroup.add(neckPivot);

  const neck = createLatheLimb(
    [
      [0.068, 0.0],
      [0.056, 0.055],
      [0.054, 0.11],
      [0.058, 0.14],
    ],
    14,
    skinMat,
  );
  neckPivot.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.125;
  neckPivot.add(headGroup);

  // Cranium + tapered athletic jawline
  const skull = createLatheLimb(
    [
      [0.01, 0.0],
      [0.056, 0.022],
      [0.082, 0.068],
      [0.095, 0.12],
      [0.102, 0.175],
      [0.096, 0.22],
      [0.068, 0.25],
      [0.01, 0.262],
    ],
    20,
    skinMat,
    0.96,
    1.12,
  );
  headGroup.add(skull);

  // Subtle nose bridge for crisp forward facing readability
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.048, 8), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 0.128, 0.118);
  headGroup.add(nose);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.022, 8, 8);
  earGeo.scale(0.45, 1.1, 0.72);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.094, 0.132, 0.0);
  const earR = new THREE.Mesh(earGeo, skinMat);
  earR.position.set(0.094, 0.132, 0.0);
  headGroup.add(earL, earR);

  // Eyes (subtle dots)
  const eyeGeo = new THREE.SphereGeometry(0.009, 8, 8);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.033, 0.148, 0.098);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.033, 0.148, 0.098);
  headGroup.add(eyeL, eyeR);

  // Sculpted hairstyle crown
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.108, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hairCrown.position.set(0, 0.155, -0.015);
  hairCrown.rotation.x = -0.34;
  hairCrown.scale.set(0.97, 1.05, 1.12);
  hairCrown.castShadow = true;
  headGroup.add(hairCrown);

  // Side/back hair taper
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), hairMat);
  hairBack.position.set(0, 0.13, -0.045);
  hairBack.scale.set(0.96, 0.9, 0.78);
  headGroup.add(hairBack);

  // Build articulated 2-segment legs: Hip → Thigh → Knee → Calf/Shin → Ankle → Cleat
  const buildLeg = (sideX: number) => {
    const hip = new THREE.Group();
    hip.position.set(sideX, 0.0, 0);

    // Shorts leg hem
    const shortHem = createLatheLimb(
      [
        [0.095, -0.2],
        [0.108, -0.1],
        [0.116, 0.0],
        [0.11, 0.06],
      ],
      16,
      shortsMat,
      1.02,
      1.05,
    );
    hip.add(shortHem);

    // Sculpted quad/hamstring thigh (local -0.45m to knee)
    const thigh = createLatheLimb(
      [
        [0.058, -0.46],
        [0.072, -0.34],
        [0.092, -0.2],
        [0.102, -0.04],
      ],
      16,
      skinMat,
      0.98,
      1.08,
    );
    hip.add(thigh);

    // Knee joint pivot
    const knee = new THREE.Group();
    knee.position.set(0, -0.45, 0);
    hip.add(knee);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), skinMat);
    kneeCap.castShadow = true;
    knee.add(kneeCap);

    // Upper calf/shin skin just below knee
    const calfTop = createLatheLimb(
      [
        [0.056, -0.07],
        [0.06, -0.02],
        [0.056, 0.0],
      ],
      14,
      skinMat,
    );
    knee.add(calfTop);

    // Tall football sock with sculpted calf muscle taper
    const sock = createLatheLimb(
      [
        [0.042, -0.42],
        [0.048, -0.33],
        [0.068, -0.19],
        [0.074, -0.11],
        [0.064, -0.05],
      ],
      16,
      sockMat,
      0.96,
      1.08,
    );
    knee.add(sock);

    // Contrast sock turnover cuff
    const sockBand = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.065, 0.045, 14), trimMat);
    sockBand.position.y = -0.08;
    knee.add(sockBand);

    // Ankle joint pivot (bottom of boot sits at local y = -0.08, so total leg = 0.45 + 0.42 + 0.08 = 0.95m)
    const ankle = new THREE.Group();
    ankle.position.set(0, -0.42, 0);
    knee.add(ankle);

    const ankleJoint = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), sockMat);
    ankleJoint.castShadow = true;
    ankle.add(ankleJoint);

    const boot = createSculptedBoot(bootMat, soleMat, trimMat);
    boot.position.y = -0.08;
    ankle.add(boot);

    return { hip, knee, ankle };
  };

  const leftLeg = buildLeg(-0.118);
  const rightLeg = buildLeg(0.118);
  hipsPivot.add(leftLeg.hip, rightLeg.hip);

  // Build articulated 2-segment arms: Shoulder → Biceps/Sleeve → Elbow → Forearm → Hand
  const buildArm = (sideX: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sideX, 0.46, 0);

    // Rounded deltoid cap + jersey short sleeve
    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.076, 14, 12), jerseyMat);
    deltoid.castShadow = true;
    shoulder.add(deltoid);

    const sleeve = createLatheLimb(
      [
        [0.062, -0.17],
        [0.069, -0.08],
        [0.075, 0.0],
      ],
      14,
      jerseyMat,
    );
    shoulder.add(sleeve);

    const sleeveTrim = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.01, 8, 16), trimMat);
    sleeveTrim.rotation.x = Math.PI / 2;
    sleeveTrim.position.y = -0.17;
    shoulder.add(sleeveTrim);

    // Exposed upper arm to elbow
    const upperArm = createLatheLimb(
      [
        [0.046, -0.31],
        [0.056, -0.22],
        [0.06, -0.15],
      ],
      14,
      skinMat,
    );
    shoulder.add(upperArm);

    // Elbow joint pivot
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.305, 0);
    shoulder.add(elbow);

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), skinMat);
    elbow.add(elbowJoint);

    // Sculpted forearm
    const forearm = createLatheLimb(
      [
        [0.032, -0.26],
        [0.042, -0.16],
        [0.05, -0.06],
        [0.045, 0.0],
      ],
      12,
      skinMat,
    );
    elbow.add(forearm);

    // Sculpted hand silhouette
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.09, 0.064), skinMat);
    hand.position.set(0, -0.3, 0.008);
    hand.castShadow = true;
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-0.235);
  const rightArm = buildArm(0.235);
  chestGroup.add(leftArm.shoulder, rightArm.shoulder);

  return {
    root,
    hipsPivot,
    spinePivot,
    chestGroup,
    neckPivot,
    headGroup,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    leftAnkle: leftLeg.ankle,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    rightAnkle: rightLeg.ankle,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    footRing,
    contactShadow,
    phys: {
      x: initialX,
      z: initialZ,
      vx: 0,
      vz: 0,
      prevVx: 0,
      prevVz: 0,
      yaw: isAttacker ? Math.PI / 2 : -Math.PI / 2,
      stridePhase: 0,
      leanX: 0,
      leanZ: 0,
      hipDrop: 0,
      twistY: 0,
      breathPhase: isAttacker ? 0 : 1.7,
    },
  };
}

// Drive full anatomical biomechanics from real velocity, acceleration, and ball target
export function updatePlayerBiomechanics(
  rig: ArticulatedPlayerRig,
  targetX: number,
  targetZ: number,
  faceTargetX: number,
  faceTargetZ: number,
  lookAtX: number,
  lookAtZ: number,
  dt: number,
  isMovingSequence: boolean,
  contactFoot: 'L' | 'R' | null,
  kickAmount: number,
): { speed: number; hardCut: boolean } {
  const p = rig.phys;

  // Real physical position & velocity derived from motion delta
  const prevX = p.x;
  const prevZ = p.z;
  const kPos = 1 - Math.exp(-18 * dt);
  p.x += (targetX - p.x) * kPos;
  p.z += (targetZ - p.z) * kPos;

  p.prevVx = p.vx;
  p.prevVz = p.vz;
  p.vx = (p.x - prevX) / dt;
  p.vz = (p.z - prevZ) / dt;

  const speed = Math.hypot(p.vx, p.vz);
  const ax = THREE.MathUtils.clamp((p.vx - p.prevVx) / dt, -22, 22);
  const az = THREE.MathUtils.clamp((p.vz - p.prevVz) / dt, -22, 22);
  const accelMag = Math.hypot(ax, az);

  // Smooth heading toward facing target (or velocity when moving fast)
  const lookDx = faceTargetX - p.x;
  const lookDz = faceTargetZ - p.z;
  const desiredYaw = Math.hypot(lookDx, lookDz) > 0.08 ? Math.atan2(lookDx, lookDz) : p.yaw;
  let yawDiff = desiredYaw - p.yaw;
  while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
  while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
  p.yaw += yawDiff * (1 - Math.exp(-10 * dt));

  // Project acceleration into player's local forward/lateral frame for realistic leaning & banking
  const sinY = Math.sin(p.yaw);
  const cosY = Math.cos(p.yaw);
  const forwardAccel = ax * sinY + az * cosY;
  const lateralAccel = ax * cosY - az * sinY;

  const targetLeanX = THREE.MathUtils.clamp(
    0.04 + speed * 0.042 + forwardAccel * 0.022,
    -0.22,
    0.42,
  );
  const targetLeanZ = THREE.MathUtils.clamp(-lateralAccel * 0.026, -0.34, 0.34);

  p.leanX = THREE.MathUtils.damp(p.leanX, targetLeanX, 8, dt);
  p.leanZ = THREE.MathUtils.damp(p.leanZ, targetLeanZ, 8, dt);

  // Advance real stride phase proportional to actual ground speed
  const runNorm = THREE.MathUtils.clamp(speed / 5.5, 0, 1.35);
  if (speed > 0.12) {
    p.stridePhase += speed * dt * 2.15;
  }
  p.breathPhase += dt * (1.8 + runNorm * 1.4);

  // Athletic knee-bend crouch when accelerating, cutting, or defending
  const phaseWave = Math.sin(p.stridePhase);
  const phaseCos = Math.cos(p.stridePhase);
  const activeBob = speed > 0.15 ? Math.abs(Math.sin(p.stridePhase)) * 0.068 * Math.min(1, runNorm) : 0;
  const targetDrop = (isMovingSequence ? 0.045 : 0.02) + Math.min(0.06, accelMag * 0.004) - activeBob;
  p.hipDrop = THREE.MathUtils.damp(p.hipDrop, targetDrop, 12, dt);

  // Place player root flush on turf
  rig.root.position.set(p.x, 0, p.z);
  rig.root.rotation.y = p.yaw;

  // Pelvis height & subtle counter-tilt
  rig.hipsPivot.position.y = 0.95 - p.hipDrop;
  rig.hipsPivot.rotation.y = phaseWave * 0.12 * Math.min(1, runNorm);
  rig.hipsPivot.rotation.z = p.leanZ * 0.4;

  // Spine lean, banking, counter-rotation & subtle breathing rise
  const targetTwist = -phaseWave * 0.18 * Math.min(1, runNorm);
  p.twistY = THREE.MathUtils.damp(p.twistY, targetTwist, 10, dt);
  rig.spinePivot.rotation.x = p.leanX;
  rig.spinePivot.rotation.z = p.leanZ;
  rig.spinePivot.rotation.y = p.twistY;
  rig.chestGroup.scale.set(
    1 + Math.sin(p.breathPhase) * 0.014,
    1,
    1 + Math.sin(p.breathPhase) * 0.02,
  );

  // Head tracks the ball / immediate space calmly
  const headDx = lookAtX - p.x;
  const headDz = lookAtZ - p.z;
  const worldLookYaw = Math.hypot(headDx, headDz) > 0.08 ? Math.atan2(headDx, headDz) : p.yaw;
  let relHeadYaw = worldLookYaw - p.yaw;
  while (relHeadYaw > Math.PI) relHeadYaw -= Math.PI * 2;
  while (relHeadYaw < -Math.PI) relHeadYaw += Math.PI * 2;
  rig.neckPivot.rotation.y = THREE.MathUtils.clamp(relHeadYaw, -0.58, 0.58) * 0.65;
  rig.headGroup.rotation.x = THREE.MathUtils.clamp(0.14 - speed * 0.012, -0.05, 0.24);

  // Realistic 2-bone leg running cycle + kick whip override on contact foot
  const swingAmp = 0.16 + 0.62 * Math.min(1.05, runNorm);
  const idleStance = speed <= 0.15 ? 0.08 : 0;

  let lHipRot = -phaseWave * swingAmp + idleStance;
  let rHipRot = phaseWave * swingAmp - idleStance;

  // Knee bends naturally on backward recovery & lift (never hyper-extends forward!)
  let lKneeRot = Math.max(0.08, (phaseCos * 0.5 + 0.5) * 0.92 * Math.min(1, runNorm) + 0.12);
  let rKneeRot = Math.max(0.08, (-phaseCos * 0.5 + 0.5) * 0.92 * Math.min(1, runNorm) + 0.12);

  // Ankle plantarflexes on push-off, dorsiflexes on swing
  let lAnkleRot = -lHipRot * 0.28 - lKneeRot * 0.3;
  let rAnkleRot = -rHipRot * 0.28 - rKneeRot * 0.3;

  // Contact-foot strike whip when interacting with the ball
  if (contactFoot && kickAmount > 0.01) {
    const k = Math.sin(kickAmount * Math.PI);
    if (contactFoot === 'R') {
      rHipRot = -0.78 * k;
      rKneeRot = 0.25 + (1 - k) * 0.45;
      rAnkleRot = 0.28 * k;
      // Planted left leg stabilizes
      lHipRot = 0.12;
      lKneeRot = 0.28;
      lAnkleRot = -0.18;
    } else {
      lHipRot = -0.78 * k;
      lKneeRot = 0.25 + (1 - k) * 0.45;
      lAnkleRot = 0.28 * k;
      rHipRot = 0.12;
      rKneeRot = 0.28;
      rAnkleRot = -0.18;
    }
  }

  rig.leftHip.rotation.x = THREE.MathUtils.damp(rig.leftHip.rotation.x, lHipRot, 14, dt);
  rig.rightHip.rotation.x = THREE.MathUtils.damp(rig.rightHip.rotation.x, rHipRot, 14, dt);
  rig.leftKnee.rotation.x = THREE.MathUtils.damp(rig.leftKnee.rotation.x, lKneeRot, 14, dt);
  rig.rightKnee.rotation.x = THREE.MathUtils.damp(rig.rightKnee.rotation.x, rKneeRot, 14, dt);
  rig.leftAnkle.rotation.x = THREE.MathUtils.damp(rig.leftAnkle.rotation.x, lAnkleRot, 14, dt);
  rig.rightAnkle.rotation.x = THREE.MathUtils.damp(rig.rightAnkle.rotation.x, rAnkleRot, 14, dt);

  // Subtle lateral balance step during feints
  rig.leftHip.rotation.z = THREE.MathUtils.damp(rig.leftHip.rotation.z, p.leanZ * 0.22 - 0.03, 10, dt);
  rig.rightHip.rotation.z = THREE.MathUtils.damp(rig.rightHip.rotation.z, p.leanZ * 0.22 + 0.03, 10, dt);

  // Opposite athletic arm swing with natural elbow bend & balance flare
  const armAmp = 0.14 + 0.58 * Math.min(1, runNorm);
  const balanceFlare = Math.min(0.45, Math.abs(lateralAccel) * 0.028 + (isMovingSequence ? 0.14 : 0.1));

  rig.leftShoulder.rotation.x = THREE.MathUtils.damp(
    rig.leftShoulder.rotation.x,
    phaseWave * armAmp,
    12,
    dt,
  );
  rig.rightShoulder.rotation.x = THREE.MathUtils.damp(
    rig.rightShoulder.rotation.x,
    -phaseWave * armAmp,
    12,
    dt,
  );
  rig.leftShoulder.rotation.z = THREE.MathUtils.damp(
    rig.leftShoulder.rotation.z,
    -balanceFlare,
    10,
    dt,
  );
  rig.rightShoulder.rotation.z = THREE.MathUtils.damp(
    rig.rightShoulder.rotation.z,
    balanceFlare,
    10,
    dt,
  );

  // Natural athletic elbow flexion (~0.6–1.35 rad)
  const lElbowTarget = -(0.55 + Math.max(0, -phaseWave) * 0.72 * Math.min(1, runNorm));
  const rElbowTarget = -(0.55 + Math.max(0, phaseWave) * 0.72 * Math.min(1, runNorm));
  rig.leftElbow.rotation.x = THREE.MathUtils.damp(rig.leftElbow.rotation.x, lElbowTarget, 12, dt);
  rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, rElbowTarget, 12, dt);

  const hardCut = accelMag > 11.5 && speed > 1.2;
  return { speed, hardCut };
}
