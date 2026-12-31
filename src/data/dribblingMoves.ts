export interface PitchPoint {
  x: number;
  y: number;
}

export type ScriptCameraAngle = 'broadcast' | 'overhead' | 'ground';
export type ScriptAudioCue =
  | 'whistle-start'
  | 'whistle-end'
  | 'whistle-pip'
  | 'strike-soft'
  | 'strike-snap'
  | 'strike-firm'
  | 'none';

export interface DribblePhase {
  index: number;
  title: string;
  timing: string;
  footSurface: string;
  bodyLean: string;
  defenderTrigger: string;
  cue: string;
  player: PitchPoint;
  ball: PitchPoint;
  defender: PitchPoint;
  playerPath: PitchPoint[];
  ballPath: PitchPoint[];
  defenderPath: PitchPoint[];
  contactMarker: PitchPoint;
  footLabel: 'L' | 'R';
  durationSec?: number;
  camera?: ScriptCameraAngle;
  audioCue?: ScriptAudioCue;
}

export interface DribbleMove {
  id: string;
  name: string;
  signatureOf: string;
  difficulty: 'Foundational' | 'Intermediate' | 'Advanced';
  primarySpace: string;
  summary: string;
  commonMistake: string;
  drillRecommendation: string;
  defaultSpeed?: number;
  isCustom?: boolean;
  phases: DribblePhase[];
}

// Pitch SVG coordinate space: width 560, height 340
// Attacking direction: left (x=0) -> right (x=560)
export const DRIBBLING_MOVES: DribbleMove[] = [
  {
    id: 'la-croqueta',
    name: 'La Croqueta',
    signatureOf: 'Andrés Iniesta · Michael Laudrup',
    difficulty: 'Foundational',
    primarySpace: 'Tight midfield pockets & 1v1 edge of box',
    summary:
      'A rapid two-touch lateral shift from the inside of one foot to the inside of the other, sliding the ball past a lunging defender on a slightly diagonal forward line.',
    commonMistake:
      'Pushing the ball directly sideways instead of 45 degrees forward, giving the defender time to reset and block.',
    drillRecommendation:
      'Place two cones 1.5 yards apart. Attack at a jog, shift ball cleanly right-to-left inside the gate, and accelerate 5 yards out.',
    phases: [
      {
        index: 1,
        title: 'Commit the Defender',
        timing: '0.0 – 0.35s',
        footSurface: 'Sole / Inside R',
        bodyLean: 'Upright, slight right-shoulder drop',
        defenderTrigger: 'Defender squares hips and slows down',
        cue: 'Carry the ball directly at the defender’s front foot to freeze their stance before initiating the shift.',
        player: { x: 130, y: 175 },
        ball: { x: 158, y: 186 },
        defender: { x: 325, y: 170 },
        playerPath: [
          { x: 130, y: 175 },
          { x: 215, y: 175 },
        ],
        ballPath: [
          { x: 158, y: 186 },
          { x: 242, y: 186 },
        ],
        defenderPath: [
          { x: 325, y: 170 },
          { x: 300, y: 172 },
        ],
        contactMarker: { x: 242, y: 186 },
        footLabel: 'R',
      },
      {
        index: 2,
        title: 'Lateral Slide Transfer',
        timing: '0.35 – 0.55s',
        footSurface: 'Inside Right → Inside Left',
        bodyLean: 'Compact, knees bent low',
        defenderTrigger: 'Defender steps forward with right foot',
        cue: 'Tap the ball cleanly across your body with the inside of your right foot while springing lightly onto your right plant foot.',
        player: { x: 225, y: 172 },
        ball: { x: 256, y: 185 },
        defender: { x: 295, y: 175 },
        playerPath: [
          { x: 225, y: 172 },
          { x: 270, y: 138 },
        ],
        ballPath: [
          { x: 256, y: 185 },
          { x: 282, y: 134 },
        ],
        defenderPath: [
          { x: 295, y: 175 },
          { x: 274, y: 185 },
        ],
        contactMarker: { x: 272, y: 146 },
        footLabel: 'L',
      },
      {
        index: 3,
        title: 'Forward Cushion Push',
        timing: '0.55 – 0.80s',
        footSurface: 'Inside Left Foot',
        bodyLean: 'Angled 45° toward open lane',
        defenderTrigger: 'Defender overcommits laterally',
        cue: 'Meet the ball with the inside of your left foot and cushion it diagonally forward through the newly opened seam.',
        player: { x: 278, y: 132 },
        ball: { x: 312, y: 120 },
        defender: { x: 272, y: 186 },
        playerPath: [
          { x: 278, y: 132 },
          { x: 356, y: 122 },
        ],
        ballPath: [
          { x: 312, y: 120 },
          { x: 392, y: 118 },
        ],
        defenderPath: [
          { x: 272, y: 186 },
          { x: 288, y: 176 },
        ],
        contactMarker: { x: 312, y: 120 },
        footLabel: 'L',
      },
      {
        index: 4,
        title: 'Exit Acceleration',
        timing: '0.80 – 1.25s',
        footSurface: 'Laces / Outside Left',
        bodyLean: 'Chest forward into sprint',
        defenderTrigger: 'Defender turns back to chase',
        cue: 'Explode off the ball into the space behind the defender’s hip to shield the recovery line and look up for the pass or shot.',
        player: { x: 382, y: 122 },
        ball: { x: 428, y: 120 },
        defender: { x: 300, y: 172 },
        playerPath: [
          { x: 382, y: 122 },
          { x: 455, y: 122 },
        ],
        ballPath: [
          { x: 428, y: 120 },
          { x: 478, y: 122 },
        ],
        defenderPath: [
          { x: 300, y: 172 },
          { x: 332, y: 156 },
        ],
        contactMarker: { x: 428, y: 120 },
        footLabel: 'L',
      },
    ],
  },
  {
    id: 'cruyff-turn',
    name: 'Cruyff Turn',
    signatureOf: 'Johan Cruyff (1974 World Cup)',
    difficulty: 'Foundational',
    primarySpace: 'Wide channels & under back-pressure',
    summary:
      'Disguise a full cross or long pass to send a closing defender leaping past you, then hook the ball sharply behind your standing leg with the inside of your kicking foot.',
    commonMistake:
      'Dropping the head too early before selling the backswing, which lets the defender read the turn instantly.',
    drillRecommendation:
      'Dribble diagonally at a single cone, plant non-kicking foot beside the ball, fake a hard cross, tuck 180°, and sprint 6 yards away.',
    phases: [
      {
        index: 1,
        title: 'Approach the Touchline',
        timing: '0.0 – 0.40s',
        footSurface: 'Outside Right',
        bodyLean: 'Side-on, eyes up toward penalty box',
        defenderTrigger: 'Defender sprints to block the cross',
        cue: 'Drive slightly across the defender while glancing toward the far post so they anticipate a whipped delivery.',
        player: { x: 150, y: 130 },
        ball: { x: 180, y: 138 },
        defender: { x: 335, y: 170 },
        playerPath: [
          { x: 150, y: 130 },
          { x: 255, y: 145 },
        ],
        ballPath: [
          { x: 180, y: 138 },
          { x: 282, y: 152 },
        ],
        defenderPath: [
          { x: 335, y: 170 },
          { x: 312, y: 152 },
        ],
        contactMarker: { x: 282, y: 152 },
        footLabel: 'R',
      },
      {
        index: 2,
        title: 'Plant & Fake Backswing',
        timing: '0.40 – 0.65s',
        footSurface: 'Plant L beside ball',
        bodyLean: 'Open chest, raised right knee',
        defenderTrigger: 'Defender widens stance or lunges to block',
        cue: 'Plant your left foot firmly ahead-side of the ball and raise your right leg high as if striking a long pass.',
        player: { x: 268, y: 148 },
        ball: { x: 294, y: 158 },
        defender: { x: 326, y: 148 },
        playerPath: [
          { x: 268, y: 148 },
          { x: 262, y: 156 },
        ],
        ballPath: [
          { x: 294, y: 158 },
          { x: 266, y: 196 },
        ],
        defenderPath: [
          { x: 326, y: 148 },
          { x: 368, y: 138 },
        ],
        contactMarker: { x: 294, y: 158 },
        footLabel: 'R',
      },
      {
        index: 3,
        title: 'Hook Behind Standing Leg',
        timing: '0.65 – 0.90s',
        footSurface: 'Inside Right Big Toe',
        bodyLean: 'Swivel hips sharply on left ball of foot',
        defenderTrigger: 'Defender slides past empty air',
        cue: 'Snap the inside of your right foot around the front edge of the ball and drag it sharply behind your left heel.',
        player: { x: 264, y: 164 },
        ball: { x: 236, y: 198 },
        defender: { x: 372, y: 136 },
        playerPath: [
          { x: 264, y: 164 },
          { x: 206, y: 215 },
        ],
        ballPath: [
          { x: 236, y: 198 },
          { x: 170, y: 230 },
        ],
        defenderPath: [
          { x: 372, y: 136 },
          { x: 392, y: 146 },
        ],
        contactMarker: { x: 236, y: 198 },
        footLabel: 'R',
      },
      {
        index: 4,
        title: 'Pivot & Accelerate Clear',
        timing: '0.90 – 1.35s',
        footSurface: 'Laces Left Foot',
        bodyLean: 'Drop hips into new forward direction',
        defenderTrigger: 'Defender trapped off-balance behind',
        cue: 'Rotate your shoulders straight into the opposite lane and accelerate cleanly into the vacated pocket.',
        player: { x: 190, y: 222 },
        ball: { x: 154, y: 238 },
        defender: { x: 374, y: 156 },
        playerPath: [
          { x: 190, y: 222 },
          { x: 118, y: 248 },
        ],
        ballPath: [
          { x: 154, y: 238 },
          { x: 96, y: 256 },
        ],
        defenderPath: [
          { x: 374, y: 156 },
          { x: 325, y: 184 },
        ],
        contactMarker: { x: 154, y: 238 },
        footLabel: 'L',
      },
    ],
  },
  {
    id: 'elastico',
    name: 'Elastico (Flip Flap)',
    signatureOf: 'Rivelino · Ronaldinho',
    difficulty: 'Advanced',
    primarySpace: 'Static 1v1 isolation on the wing or half-space',
    summary:
      'One fluid whip of the ankle pushes the ball outward with the outside of the boot, then snaps back around it with the inside before the defender can shift weight.',
    commonMistake:
      'Turning it into two separate stops rather than one continuous elastic ankle motion.',
    drillRecommendation:
      'Start stationary with the ball slightly ahead of your right toe. Practice 30 crisp outside-inside snaps before moving to a walking defender.',
    phases: [
      {
        index: 1,
        title: 'Isolate & Relax Ankles',
        timing: '0.0 – 0.30s',
        footSurface: 'Ball poised on right instep',
        bodyLean: 'Upright, balanced on left knee',
        defenderTrigger: 'Defender stays flat-footed watching feet',
        cue: 'Slow your approach right in front of the defender so they pause on their heels waiting to react.',
        player: { x: 155, y: 170 },
        ball: { x: 192, y: 182 },
        defender: { x: 318, y: 172 },
        playerPath: [
          { x: 155, y: 170 },
          { x: 215, y: 172 },
        ],
        ballPath: [
          { x: 192, y: 182 },
          { x: 244, y: 184 },
        ],
        defenderPath: [
          { x: 318, y: 172 },
          { x: 300, y: 172 },
        ],
        contactMarker: { x: 244, y: 184 },
        footLabel: 'R',
      },
      {
        index: 2,
        title: 'Outside Whip Outward',
        timing: '0.30 – 0.48s',
        footSurface: 'Outside Right (Pinky Toe)',
        bodyLean: 'Sell shoulder dip to your right',
        defenderTrigger: 'Defender bites outward toward sideline',
        cue: 'Brush the ball diagonally outward with the outside of your boot while keeping the foot directly beside it — never drop your heel.',
        player: { x: 222, y: 175 },
        ball: { x: 266, y: 218 },
        defender: { x: 300, y: 180 },
        playerPath: [
          { x: 222, y: 175 },
          { x: 238, y: 182 },
        ],
        ballPath: [
          { x: 266, y: 218 },
          { x: 292, y: 232 },
        ],
        defenderPath: [
          { x: 300, y: 180 },
          { x: 306, y: 222 },
        ],
        contactMarker: { x: 278, y: 226 },
        footLabel: 'R',
      },
      {
        index: 3,
        title: 'Instant Inside Snap-Back',
        timing: '0.48 – 0.68s',
        footSurface: 'Inside Right Arch',
        bodyLean: 'Re-center torso over plant leg',
        defenderTrigger: 'Defender shifts weight wrong way',
        cue: 'Whip your ankle inward around the outer rim of the ball in one motion, pulling it sharply across the defender’s front toe.',
        player: { x: 244, y: 174 },
        ball: { x: 290, y: 158 },
        defender: { x: 308, y: 224 },
        playerPath: [
          { x: 244, y: 174 },
          { x: 304, y: 138 },
        ],
        ballPath: [
          { x: 290, y: 158 },
          { x: 344, y: 128 },
        ],
        defenderPath: [
          { x: 308, y: 224 },
          { x: 318, y: 205 },
        ],
        contactMarker: { x: 290, y: 158 },
        footLabel: 'R',
      },
      {
        index: 4,
        title: 'Burst Into Inside Lane',
        timing: '0.68 – 1.15s',
        footSurface: 'Outside Right / Laces',
        bodyLean: 'Low driving stride away from pressure',
        defenderTrigger: 'Defender stranded sideways',
        cue: 'Push cleanly past the defender’s blind side with your next touch, sealing them behind your trailing shoulder.',
        player: { x: 342, y: 128 },
        ball: { x: 392, y: 120 },
        defender: { x: 320, y: 196 },
        playerPath: [
          { x: 342, y: 128 },
          { x: 445, y: 118 },
        ],
        ballPath: [
          { x: 392, y: 120 },
          { x: 472, y: 118 },
        ],
        defenderPath: [
          { x: 320, y: 196 },
          { x: 356, y: 176 },
        ],
        contactMarker: { x: 392, y: 120 },
        footLabel: 'R',
      },
    ],
  },
  {
    id: 'step-over',
    name: 'Step-Over (Pedalada)',
    signatureOf: 'Ronaldo Nazário · Garrincha',
    difficulty: 'Intermediate',
    primarySpace: 'Full-speed counterattacks & wide isolation',
    summary:
      'Circle your foot swiftly around the front of the ball at pace, dropping the shoulder aggressively to freeze the defender before exploding past the opposite side.',
    commonMistake:
      'Swinging the leg high and stiffly without selling the upper-body drop toward the fake side.',
    drillRecommendation:
      'Attack a cone at 70% speed, perform one crisp inward-to-outward circle 2 yards before the cone, then drive out with the outside foot.',
    phases: [
      {
        index: 1,
        title: 'Drive Direct at Pace',
        timing: '0.0 – 0.35s',
        footSurface: 'Laces Right',
        bodyLean: 'Dynamic forward lean, ball rolling ahead',
        defenderTrigger: 'Defender backpedals toward goal',
        cue: 'Attack with enough speed that the defender fears being beaten directly before you drop your hips.',
        player: { x: 115, y: 170 },
        ball: { x: 158, y: 170 },
        defender: { x: 332, y: 170 },
        playerPath: [
          { x: 115, y: 170 },
          { x: 222, y: 170 },
        ],
        ballPath: [
          { x: 158, y: 170 },
          { x: 265, y: 170 },
        ],
        defenderPath: [
          { x: 332, y: 170 },
          { x: 312, y: 170 },
        ],
        contactMarker: { x: 255, y: 170 },
        footLabel: 'R',
      },
      {
        index: 2,
        title: 'Low Circle & Shoulder Drop',
        timing: '0.35 – 0.60s',
        footSurface: 'Hover L over ball',
        bodyLean: 'Deep dip toward left sideline',
        defenderTrigger: 'Defender shifts center of gravity right',
        cue: 'Sweep your left foot tightly inside-to-out around the ball while aggressively dipping your left shoulder and bending your knee.',
        player: { x: 236, y: 170 },
        ball: { x: 274, y: 170 },
        defender: { x: 318, y: 152 },
        playerPath: [
          { x: 236, y: 170 },
          { x: 256, y: 152 },
        ],
        ballPath: [
          { x: 274, y: 170 },
          { x: 280, y: 174 },
        ],
        defenderPath: [
          { x: 318, y: 152 },
          { x: 330, y: 122 },
        ],
        contactMarker: { x: 274, y: 148 },
        footLabel: 'L',
      },
      {
        index: 3,
        title: 'Opposite Outside Cut',
        timing: '0.60 – 0.85s',
        footSurface: 'Outside Right Boot',
        bodyLean: 'Push hard off fake-side plant foot',
        defenderTrigger: 'Defender weight stuck going opposite way',
        cue: 'Load off your grounded left foot and flick the ball decisively forward-right with the outside of your right boot.',
        player: { x: 262, y: 172 },
        ball: { x: 306, y: 204 },
        defender: { x: 332, y: 118 },
        playerPath: [
          { x: 262, y: 172 },
          { x: 356, y: 214 },
        ],
        ballPath: [
          { x: 306, y: 204 },
          { x: 398, y: 226 },
        ],
        defenderPath: [
          { x: 332, y: 118 },
          { x: 342, y: 138 },
        ],
        contactMarker: { x: 306, y: 204 },
        footLabel: 'R',
      },
      {
        index: 4,
        title: 'Accelerate Across Line',
        timing: '0.85 – 1.30s',
        footSurface: 'Laces Right',
        bodyLean: 'Sprint angle across defender path',
        defenderTrigger: 'Defender trailing by two strides',
        cue: 'Cut across the defender’s recovery line immediately after clearing their shoulder so they cannot step back across you.',
        player: { x: 390, y: 218 },
        ball: { x: 436, y: 222 },
        defender: { x: 346, y: 162 },
        playerPath: [
          { x: 390, y: 218 },
          { x: 472, y: 218 },
        ],
        ballPath: [
          { x: 436, y: 222 },
          { x: 492, y: 220 },
        ],
        defenderPath: [
          { x: 346, y: 162 },
          { x: 382, y: 186 },
        ],
        contactMarker: { x: 436, y: 222 },
        footLabel: 'R',
      },
    ],
  },
  {
    id: 'marseille-roulette',
    name: 'Marseille Roulette',
    signatureOf: 'Zinedine Zidane · Diego Maradona',
    difficulty: 'Intermediate',
    primarySpace: 'Central midfield under frontal or diagonal press',
    summary:
      'A continuous 360-degree shield turn using both soles: step on the ball to stop momentum, spin your back into the defender, and drag the ball forward with the opposite sole.',
    commonMistake:
      'Leaving the ball too far out in front during the spin so the defender pokes it away from behind.',
    drillRecommendation:
      'Jog toward a marker cone. Sole-stop with right foot, pivot 180° keeping knees tight, drag clear with left sole, and exit at pace.',
    phases: [
      {
        index: 1,
        title: 'Measure Closing Distance',
        timing: '0.0 – 0.35s',
        footSurface: 'Inside / Laces control',
        bodyLean: 'Balanced upright midfield posture',
        defenderTrigger: 'Defender rushes straight in',
        cue: 'Wait until the defender is roughly 1.5 yards away — close enough to commit, far enough to keep the ball shielded.',
        player: { x: 145, y: 170 },
        ball: { x: 182, y: 170 },
        defender: { x: 332, y: 170 },
        playerPath: [
          { x: 145, y: 170 },
          { x: 238, y: 170 },
        ],
        ballPath: [
          { x: 182, y: 170 },
          { x: 266, y: 170 },
        ],
        defenderPath: [
          { x: 332, y: 170 },
          { x: 294, y: 170 },
        ],
        contactMarker: { x: 266, y: 170 },
        footLabel: 'R',
      },
      {
        index: 2,
        title: 'Sole Trap & Start Spin',
        timing: '0.35 – 0.58s',
        footSurface: 'Sole Right Foot',
        bodyLean: 'Pivot hips clockwise, back to defender',
        defenderTrigger: 'Defender reaches for the front of ball',
        cue: 'Place your right sole gently on top of the ball to arrest its roll while rotating your body clockwise to place your back between ball and defender.',
        player: { x: 248, y: 170 },
        ball: { x: 266, y: 172 },
        defender: { x: 298, y: 170 },
        playerPath: [
          { x: 248, y: 170 },
          { x: 274, y: 158 },
        ],
        ballPath: [
          { x: 266, y: 172 },
          { x: 266, y: 172 },
        ],
        defenderPath: [
          { x: 298, y: 170 },
          { x: 292, y: 180 },
        ],
        contactMarker: { x: 266, y: 172 },
        footLabel: 'R',
      },
      {
        index: 3,
        title: 'Opposite Sole Drag-Back',
        timing: '0.58 – 0.85s',
        footSurface: 'Sole Left Foot',
        bodyLean: 'Low spin, arms balanced wide for shield',
        defenderTrigger: 'Defender lunges past your shoulder',
        cue: 'As you complete the 360° pivot, catch the ball with the sole of your left foot and roll it cleanly forward past the defender’s hip.',
        player: { x: 280, y: 158 },
        ball: { x: 298, y: 158 },
        defender: { x: 282, y: 192 },
        playerPath: [
          { x: 280, y: 158 },
          { x: 356, y: 162 },
        ],
        ballPath: [
          { x: 298, y: 158 },
          { x: 382, y: 160 },
        ],
        defenderPath: [
          { x: 282, y: 192 },
          { x: 278, y: 196 },
        ],
        contactMarker: { x: 298, y: 158 },
        footLabel: 'L',
      },
      {
        index: 4,
        title: 'Drive Out of Pressure',
        timing: '0.85 – 1.25s',
        footSurface: 'Laces Right / Left',
        bodyLean: 'Square eyes back upfield',
        defenderTrigger: 'Defender caught facing wrong way',
        cue: 'Re-establish your forward stride smoothly and scan immediately for the progressive pass into space.',
        player: { x: 378, y: 164 },
        ball: { x: 422, y: 164 },
        defender: { x: 286, y: 190 },
        playerPath: [
          { x: 378, y: 164 },
          { x: 460, y: 164 },
        ],
        ballPath: [
          { x: 422, y: 164 },
          { x: 486, y: 164 },
        ],
        defenderPath: [
          { x: 286, y: 190 },
          { x: 320, y: 184 },
        ],
        contactMarker: { x: 422, y: 164 },
        footLabel: 'R',
      },
    ],
  },
  {
    id: 'body-feint',
    name: 'Body Feint & Drop',
    signatureOf: 'Lionel Messi · Diego Maradona',
    difficulty: 'Foundational',
    primarySpace: 'Every zone of the pitch at any tempo',
    summary:
      'The purest 1v1 weapon in football: drop your torso and step sharply toward one side without touching the ball, read the defender’s hip commit, and burst away the other way.',
    commonMistake:
      'Rushing the second touch before actually seeing the defender shift their center of gravity.',
    drillRecommendation:
      'Set a cone 5 yards ahead. Jog straight toward it, take one sharp exaggerated step right with knees bent, then immediately push left past the cone.',
    phases: [
      {
        index: 1,
        title: 'Micro-Touches on Approach',
        timing: '0.0 – 0.35s',
        footSurface: 'Outside / Inside Left',
        bodyLean: 'Low center of gravity, knees athletic',
        defenderTrigger: 'Defender gets close enough to tackle',
        cue: 'Keep the ball under every-stride control so you can explode either direction on half a step’s notice.',
        player: { x: 140, y: 170 },
        ball: { x: 172, y: 174 },
        defender: { x: 322, y: 170 },
        playerPath: [
          { x: 140, y: 170 },
          { x: 224, y: 170 },
        ],
        ballPath: [
          { x: 172, y: 174 },
          { x: 256, y: 174 },
        ],
        defenderPath: [
          { x: 322, y: 170 },
          { x: 298, y: 170 },
        ],
        contactMarker: { x: 256, y: 174 },
        footLabel: 'L',
      },
      {
        index: 2,
        title: 'Load & Drop the Shoulder',
        timing: '0.35 – 0.55s',
        footSurface: 'No ball touch — pure step R',
        bodyLean: 'Aggressive lean down and right',
        defenderTrigger: 'Defender plants back foot to mirror right',
        cue: 'Step wide with your right foot and drop your right shoulder low as though bursting down the right channel.',
        player: { x: 236, y: 196 },
        ball: { x: 262, y: 170 },
        defender: { x: 300, y: 196 },
        playerPath: [
          { x: 236, y: 196 },
          { x: 260, y: 158 },
        ],
        ballPath: [
          { x: 262, y: 170 },
          { x: 266, y: 162 },
        ],
        defenderPath: [
          { x: 300, y: 196 },
          { x: 312, y: 218 },
        ],
        contactMarker: { x: 236, y: 196 },
        footLabel: 'R',
      },
      {
        index: 3,
        title: 'Coil Push to Open Side',
        timing: '0.55 – 0.78s',
        footSurface: 'Outside Left Foot',
        bodyLean: 'Spring diagonally left off loaded leg',
        defenderTrigger: 'Defender hips locked facing wrong side',
        cue: 'Push powerfully off your planted right foot like a sprinter out of blocks, sweeping the ball smoothly forward-left.',
        player: { x: 274, y: 148 },
        ball: { x: 314, y: 128 },
        defender: { x: 314, y: 218 },
        playerPath: [
          { x: 274, y: 148 },
          { x: 368, y: 118 },
        ],
        ballPath: [
          { x: 314, y: 128 },
          { x: 410, y: 112 },
        ],
        defenderPath: [
          { x: 314, y: 218 },
          { x: 326, y: 204 },
        ],
        contactMarker: { x: 314, y: 128 },
        footLabel: 'L',
      },
      {
        index: 4,
        title: 'Change of Pace Separation',
        timing: '0.78 – 1.20s',
        footSurface: 'Laces / Outside Left',
        bodyLean: 'Full forward drive',
        defenderTrigger: 'Defender beaten purely by tempo',
        cue: 'The move only succeeds if the exit speed contrasts sharply with the slow setup — accelerate fiercely for three full strides.',
        player: { x: 388, y: 116 },
        ball: { x: 438, y: 112 },
        defender: { x: 332, y: 186 },
        playerPath: [
          { x: 388, y: 116 },
          { x: 468, y: 112 },
        ],
        ballPath: [
          { x: 438, y: 112 },
          { x: 492, y: 112 },
        ],
        defenderPath: [
          { x: 332, y: 186 },
          { x: 368, y: 158 },
        ],
        contactMarker: { x: 438, y: 112 },
        footLabel: 'L',
      },
    ],
  },
];
