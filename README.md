bagshefali892-arch/Buddy-ai
MOVE "La Croqueta"
SIGNATURE "Andrés Iniesta · Michael Laudrup"
LEVEL Foundational
SCENE "Tight midfield pockets & 1v1 edge of box"
SPEED 1.00
MISTAKE "Pushing the ball directly sideways instead of 45 degrees forward, giving the defender time to reset and block."
DRILL "Place two cones 1.5 yards apart. Attack at a jog, shift ball cleanly right-to-left inside the gate, and accelerate 5 yards out."

BEAT "Commit the Defender" DURATION 1.75s FOOT R CAMERA broadcast
  PLAYER (130, 175) -> (215, 175)
  BALL   (158, 186) -> (242, 186)
  DEF    (325, 170) -> (300, 172)
  SURFACE "Sole / Inside R"
  LEAN "Upright, slight right-shoulder drop"
  TRIGGER "Defender squares hips and slows down"
  AUDIO strike-soft
  CUE "Carry the ball directly at the defender’s front foot to freeze their stance before initiating the shift."

BEAT "Lateral Slide Transfer" DURATION 1.75s FOOT L CAMERA ground
  PLAYER (225, 172) -> (270, 138)
  BALL   (256, 185) -> (282, 134)
  DEF    (295, 175) -> (274, 185)
  SURFACE "Inside Right → Inside Left"
  LEAN "Compact, knees bent low"
  TRIGGER "Defender steps forward with right foot"
  AUDIO strike-snap
  CUE "Tap the ball cleanly across your body with the inside of your right foot while springing lightly onto your right plant foot."

BEAT "Forward Cushion Push" DURATION 1.75s FOOT L CAMERA overhead
  PLAYER (278, 132) -> (356, 122)
  BALL   (312, 120) -> (392, 118)
  DEF    (272, 186) -> (288, 176)
  SURFACE "Inside Left Foot"
  LEAN "Angled 45° toward open lane"
  TRIGGER "Defender overcommits laterally"
  AUDIO strike-snap
  CUE "Meet the ball with the inside of your left foot and cushion it diagonally forward through the newly opened seam."

BEAT "Exit Acceleration" DURATION 1.75s FOOT L CAMERA broadcast
  PLAYER (382, 122) -> (455, 122)
  BALL   (428, 120) -> (478, 122)
  DEF    (300, 172) -> (332, 156)
  SURFACE "Laces / Outside Left"
  LEAN "Chest forward into sprint"
  TRIGGER "Defender turns back to chase"
  AUDIO strike-firm
  CUE "Explode off the ball into the space behind the defender’s hip to shield the recovery line and look up for the pass or shot."v1.0.0
