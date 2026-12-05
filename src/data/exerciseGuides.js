// src/data/exerciseGuides.js
// Fearne Hub :: how-to cues for exercises, shown behind the "How to" button
// in the tracker. Kept in code rather than in programme files because built-in
// programmes are copied into the database once and never refreshed, and so
// the same cues serve every programme (including uploaded ones) by name.
//
// Each family shares setup, cues and common mistakes; `variants` maps each
// exercise name to one line about what's particular to that version. Names
// are matched loosely (case, hyphens and plurals ignored), see guideFor(),
// so "Pull-up" and "Pull up", or "Wall push-up" and "Wall pushups", share
// one entry.

const FAMILIES = [
  // ======================================================================
  // Barbell
  // ======================================================================
  {
    variants: {
      "Back squat": "Bar on the upper back, squat to at least parallel (hip crease level with the knee) or lower if your back stays neutral.",
    },
    setup: [
      "Set the bar in the rack at mid-chest height and the safety pins just below your bottom position.",
      "Duck under, bar across the upper back (on the meaty part of the traps, not the neck), hands just outside the shoulders.",
      "Stand it up, take two or three small steps back, feet about shoulder width with toes turned out slightly.",
    ],
    cues: [
      "Big breath into the belly and brace before each rep, as if about to be poked in the stomach.",
      "Sit down between your heels, knees pushed out in line with the toes.",
      "Keep the whole foot planted, weight over mid-foot.",
      "Drive up by pushing the floor away, chest and hips rising together.",
    ],
    mistakes: [
      "Knees caving in on the way up.",
      "Hips shooting up first so it turns into a good morning.",
      "Heels lifting or weight drifting onto the toes.",
    ],
  },
  {
    variants: {
      "Bench press": "Bar to the lower chest, pressed back up over the shoulders.",
    },
    setup: [
      "Lie with eyes under the bar, feet flat on the floor.",
      "Squeeze shoulder blades together and down into the bench, small natural arch in the low back.",
      "Grip slightly wider than shoulder width, wrists stacked over elbows, thumbs wrapped round the bar.",
    ],
    cues: [
      "Unrack with straight arms and bring the bar over the shoulders before starting.",
      "Lower under control to the lower chest, elbows about 45 to 70 degrees from the body.",
      "Light touch, then press up and slightly back towards the rack.",
      "Keep the shoulder blades pinned and feet pushing into the floor throughout.",
    ],
    mistakes: [
      "Bouncing the bar off the chest.",
      "Elbows flared straight out to the sides.",
      "Bum lifting off the bench.",
      "Benching heavy without safeties or a spotter.",
    ],
  },
  {
    variants: {
      "Barbell row": "Torso hinged forward, bar pulled to the lower ribs or belly.",
    },
    setup: [
      "Bar over mid-foot, grip just outside the knees, overhand.",
      "Hinge at the hips with soft knees until the torso is around 45 degrees or lower, back flat.",
    ],
    cues: [
      "Brace the trunk so the torso doesn't move.",
      "Pull the bar to the lower ribs, driving the elbows back past the body.",
      "Squeeze the shoulder blades together at the top, then lower under control.",
    ],
    mistakes: [
      "Standing more upright each rep to heave the weight.",
      "Rounding the lower back.",
      "Shrugging the bar up with the neck instead of rowing with the back.",
    ],
  },
  {
    variants: {
      "Cable or band face pull": "Rope or band at head height, pulled towards the face.",
      "Band face pull": "Band anchored to the rack at head height.",
      "Face pull": "Rope on a cable at head height, or a band anchored there.",
    },
    setup: [
      "Anchor at head height. Hold the ends with palms facing in or down.",
      "Step back until there's tension with the arms straight in front.",
    ],
    cues: [
      "Pull towards the eyes, elbows high and out to the sides.",
      "Finish with the hands beside the ears, as if showing off your biceps.",
      "Squeeze between the shoulder blades and pause for a second.",
      "Ribs down, no leaning back.",
    ],
    mistakes: [
      "Using too much weight and leaning back to move it.",
      "Elbows dropping so it becomes a row.",
      "Shrugging the shoulders up to the ears.",
    ],
  },
  {
    variants: {
      "Overhead press": "Standing barbell press from the front of the shoulders to overhead.",
    },
    setup: [
      "Bar in the rack at upper-chest height. Grip just outside the shoulders, wrists stacked over elbows.",
      "Unrack with the bar resting on the front of the shoulders, elbows slightly in front of the bar.",
      "Feet hip width, squeeze the glutes and brace the stomach.",
    ],
    cues: [
      "Tuck the chin back slightly and press straight up past the face.",
      "Once the bar passes the forehead, move the head through so the bar finishes over the middle of the foot.",
      "Lock out with the arms by the ears and shrug up a touch at the top.",
      "Lower under control back to the shoulders.",
    ],
    mistakes: [
      "Leaning back and turning it into an incline press.",
      "Pressing the bar out in front instead of straight up.",
      "Bending the knees to push it up.",
    ],
  },
  {
    variants: {
      "Deadlift": "Barbell from the floor to standing tall, then back down under control.",
    },
    setup: [
      "Bar over the middle of the foot, about an inch from the shins, feet hip width.",
      "Hinge down and grip just outside the legs.",
      "Bring the shins to the bar, chest up, back flat, shoulders slightly in front of the bar.",
    ],
    cues: [
      "Take the slack out of the bar first: pull up until it clicks without the plates leaving the floor.",
      "Big breath and brace, then push the floor away with the legs.",
      "Keep the bar dragging up the legs the whole way.",
      "Stand tall with the glutes squeezed. Don't lean back.",
      "Lower by pushing the hips back first, then bending the knees once the bar passes them.",
    ],
    mistakes: [
      "Rounding the lower back off the floor.",
      "Bar drifting away from the body.",
      "Jerking the bar off the floor without taking the slack out.",
      "Hyperextending backwards at the top.",
    ],
  },
  {
    variants: {
      "Farmer's carry": "A weight in each hand, walk tall.",
      "Farmer's carry, light dumbbells": "Around 4 to 6kg each hand.",
      "Farmer's carry, moderate dumbbells": "Around 8 to 10kg each hand.",
      "Farmer's carry, heavier dumbbells": "12kg plus each hand.",
      "Suitcase carry, one dumbbell": "Weight in one hand only, so the trunk has to stop you leaning. Do both sides.",
    },
    setup: [
      "Deadlift the weights up with a flat back. Don't bend over to grab them.",
      "Stand tall: shoulders back and down, ribs stacked over the pelvis.",
    ],
    cues: [
      "Short, quick, steady steps. Walk heel to toe.",
      "Grip hard and keep the arms long by your sides.",
      "Breathe steadily. Don't hold your breath for the whole walk.",
      "Set the weights down with the same flat back you picked them up with.",
    ],
    mistakes: [
      "Leaning towards (or away from) a weight.",
      "Shoulders creeping up to the ears.",
      "Bending over to drop the weights when the grip goes.",
    ],
  },

  // ======================================================================
  // Push-ups
  // ======================================================================
  {
    variants: {
      "Wall pushups": "Hands on a wall at shoulder height, feet a step or two back. The further back the feet, the harder it gets.",
      "Incline pushup": "Hands on a bench, table or step. The higher the hands, the easier it is.",
      "Incline push-up, rack bar at chest height": "Hands on the barbell in the rack at chest height. A wrist-friendly straight grip.",
      "Incline push-up, rack bar at hip height": "Bar lowered to hip height, so more of your body weight goes through the arms.",
      "Incline push-up, rack bar at mid-thigh height": "Bar at mid-thigh height. Keep the body line as you go lower.",
      "Incline push-up, rack bar at knee height": "Bar at knee height, nearly a floor push-up.",
      "Kneeling pushup": "From the knees, with hips in line between knees and shoulders, not bent at the hips.",
      "Half way pushup": "Full push-up position, lowering only halfway (elbows to about 90 degrees) and pressing back up.",
      "Normal pushup": "The full version: chest to a fist's height from the floor, then press to straight arms.",
      "Pushup": "The full version: chest to a fist's height from the floor, then press to straight arms.",
      "Full push-up on push-up bars": "Hands on push-up bars keeps the wrists straight and lets you go a little deeper.",
      "Full push-up on push-up bars, higher reps": "Same full push-up, chasing more clean reps. Stop the set when the body line goes.",
      "Push-up negatives on push-up bars": "From the toes, lower over 3 to 5 seconds, then drop the knees to come back up.",
      "Elbows in pushups": "Elbows brushing the ribs on the way down, shifting the work towards the triceps.",
      "Diamond pushups": "Hands together under the chest, thumbs and index fingers making a diamond. Elbows stay close.",
      "Wide grip pushup": "Hands well outside the shoulders. Shorter range, more chest.",
      "Decline pushups": "Feet raised on a bench or step, which loads the upper chest and shoulders more.",
      "Decline diamond pushup": "Diamond hand position with the feet raised.",
      "Uneven pushups": "One hand on a raised object (a book or ball), the other on the floor. Do both sides.",
      "Uneven lever pushup": "One arm bent doing the push-up, the other almost straight out to the side as a lever. Do both sides.",
    },
    setup: [
      "Hands just outside shoulder width, fingers spread, wrists under the shoulders.",
      "Body in one straight line from head to heels (or knees): squeeze the glutes, ribs down.",
    ],
    cues: [
      "Lower as one piece, elbows angled about 45 degrees from the body.",
      "Chest goes towards the floor first, not the chin or the hips.",
      "Push the floor away to straight arms, spreading the shoulder blades at the top.",
      "Exhale on the way up.",
    ],
    mistakes: [
      "Hips sagging or piking up.",
      "Elbows flared straight out to the sides.",
      "Cutting the range short at the bottom.",
      "Doming or bulging down the middle of the stomach: go back a step if you see it.",
    ],
  },
  {
    variants: {
      "Wall one arm pushup": "One-arm push-up against a wall. Learn the shape here before going lower.",
      "Incline one arm pushup": "Hand on a bench or step. Lower the surface over time.",
      "Straddle one arm pushups": "Feet very wide on the floor for a big stable base.",
      "Half one arm pushup": "Full one-arm position, lowering only halfway.",
      "One arm pushups": "The full one-arm push-up on the floor.",
      "Decline one arm pushup": "Feet raised. The hardest version.",
    },
    setup: [
      "Feet wider than for a normal push-up. The wider, the easier.",
      "Working hand under the chest (slightly towards the middle), other hand behind the back or on the hip.",
      "Body straight and slightly turned, with the shoulders square to the floor as much as you can.",
    ],
    cues: [
      "Squeeze everything: glutes, stomach and the free side's lats.",
      "Lower slowly, keeping the elbow close to the body.",
      "Resist the twist: the hips and shoulders stay level.",
      "Press up through the whole hand.",
    ],
    mistakes: [
      "Twisting open so it becomes a side plank.",
      "Hips sagging.",
      "Feet too close together before you're strong enough.",
    ],
  },

  // ======================================================================
  // Pike push-ups and handstands
  // ======================================================================
  {
    variants: {
      "Incline pike pushup": "Hands on a bench, hips high. The easiest overhead push.",
      "Incline pike diamond pushup": "Incline pike with the hands together in a diamond.",
      "Pike pushup": "Hands on the floor, hips high so the body makes an upside-down V.",
      "Pike pushup diamond": "Floor pike with a diamond hand position.",
      "Decline pike pushups": "Feet on a bench, hips stacked high over the hands. Closer to a handstand push-up.",
      "Decline pike diamond pushup": "Decline pike with a diamond hand position.",
      "Decline pike pushup shoulder taps": "Hold the decline pike, lifting one hand at a time to tap the opposite shoulder.",
    },
    setup: [
      "Hands about shoulder width, walk the feet in until the hips are high over the shoulders.",
      "Arms straight, head between the arms, looking back towards the feet.",
    ],
    cues: [
      "Lower the top of the head towards the floor in front of the hands, making a triangle with head and hands.",
      "Elbows track back, not flared out.",
      "Press back up and push the shoulders up towards the ears at the top.",
    ],
    mistakes: [
      "Hips dropping so it turns into a normal push-up.",
      "Head landing between the hands instead of in front.",
      "Elbows flaring out wide.",
    ],
  },
  {
    variants: {
      "Wall assisted head stand": "Headstand against a wall for support.",
      "Free head stand": "Headstand away from the wall, balancing on head and hands.",
      "Shoulder-stand headstand": "A move from shoulder stand into a headstand, for control.",
    },
    setup: [
      "Make a triangle: hands shoulder width, head in front of them (top of the head, slightly forward of the crown).",
      "Use a mat or folded towel under the head.",
      "Walk the feet in until the hips stack over the shoulders.",
    ],
    cues: [
      "Press the hands into the floor so most of the weight is in the hands, not the neck.",
      "Lift one knee at a time onto the elbows (tuck), then slowly straighten the legs.",
      "Squeeze the glutes and legs together once vertical.",
      "To come down, tuck the knees and lower with control.",
    ],
    mistakes: [
      "All the weight on the head and neck.",
      "Kicking up hard instead of tucking up.",
      "Over-arching the back once up.",
    ],
  },
  {
    variants: {
      "Handstand hold": "Hold a wall handstand, chest facing the wall if you can.",
      "Handstand shrugs": "In a wall handstand, shrug the shoulders up to the ears and back down without bending the arms.",
      "Handstand balance left to right shuffle": "Shift the weight from hand to hand in a wall handstand.",
      "Handstand stomach to wall straddle hold": "Stomach facing the wall, legs open into a straddle.",
      "Handstand stomach to wall straddle shoulder taps": "Stomach to the wall in a straddle, lifting one hand at a time to tap the shoulder.",
      "Switch, back to the wall shoulder taps": "Back to the wall, lifting one hand at a time.",
      "Uneven handstand": "Wall handstand with one hand raised on a block. Do both sides.",
      "Lever handstand": "Wall handstand with one arm reaching out to the side as a lever. Do both sides.",
    },
    setup: [
      "Warm up the wrists first: circles and rocking forward over the hands.",
      "Hands shoulder width, about a hand's length from the wall, fingers spread.",
      "Chest to wall: walk the feet up the wall and the hands in. Back to wall: kick up gently.",
    ],
    cues: [
      "Push the floor away so the shoulders reach towards the ears.",
      "Ribs in, glutes squeezed, body in a straight line rather than a banana.",
      "Grip the floor with the fingers to steer your balance.",
      "Breathe. Come down before your form goes.",
    ],
    mistakes: [
      "Sinking into the shoulders.",
      "Big arch in the lower back.",
      "Hands too far from the wall.",
    ],
  },
  {
    variants: {
      "Half handstand pushup": "Wall handstand, lowering only halfway.",
      "Handstand pushup": "Wall handstand, lowering until the head lightly touches the floor (use a cushion).",
      "Wall handstand diamond pushup": "Hands close together in a diamond. Much harder on the triceps.",
      "One arm half handstand pushup": "Advanced. Mostly on one arm with the other lightly assisting. Partial range.",
      "One arm handstand pushup": "Elite level. Only attempt with excellent wall handstand control.",
    },
    setup: [
      "Kick up into a wall handstand, hands a little wider than shoulders and a hand's length from the wall.",
      "Put a folded mat where the head will land.",
    ],
    cues: [
      "Lower slowly with the elbows tracking forward rather than flaring out.",
      "Head goes slightly in front of the hands, making a triangle.",
      "Press back to straight arms and push tall through the shoulders.",
      "Keep the glutes tight so the back doesn't arch as you push.",
    ],
    mistakes: [
      "Dropping fast onto the head.",
      "Elbows flaring wide.",
      "Kicking the legs to get up.",
    ],
  },

  // ======================================================================
  // Dips
  // ======================================================================
  {
    variants: {
      "Bench dips, knees bent": "Hands on a bench behind you, feet flat with knees bent. The easiest dip.",
      "Bench dips, legs straight": "Legs straight out with the heels on the floor.",
      "Foot-elevated bench dips": "Heels on a second bench or chair so more weight goes through the arms.",
    },
    setup: [
      "Sit on the edge of a bench, hands beside the hips with fingers pointing forward.",
      "Slide the bum off the bench with the arms straight.",
    ],
    cues: [
      "Lower by bending the elbows straight back (not out), keeping the back close to the bench.",
      "Stop at about 90 degrees at the elbow, or sooner if the front of the shoulder complains.",
      "Press up to straight arms, keeping the shoulders down away from the ears.",
    ],
    mistakes: [
      "Dropping too deep, which strains the front of the shoulders.",
      "Shoulders rolling forward and up.",
      "Drifting away from the bench.",
    ],
  },
  {
    variants: {
      "Between-chairs dips, assisted": "Hands on two sturdy chairs, feet on the floor to help as much as needed.",
      "Parallel bar support hold": "Just hold the top position on straight arms.",
      "Parallel bar dips, band assisted": "Band looped over the bars and under the knees or feet to take some weight.",
      "Parallel bar negative dips": "Jump or step to the top, then lower over 3 to 5 seconds.",
      "Parallel bar dips, full": "Full dip on parallel bars.",
      "Dips": "Full dip on parallel bars.",
      "Wide grip dips": "Bars wider than shoulder width. Lean forward a little more for chest.",
      "Weighted dips": "Add weight with a dip belt or backpack once 3 sets of 12 or more are easy.",
      "Ring support hold": "Hold the top position on rings, arms straight and turned slightly out. The rings will shake: fight to keep them still.",
      "Ring dips, assisted": "Feet on the floor or a band helping. Keep the rings close to the body.",
      "Ring dips, full": "Full dip on rings. Turn the rings out at the top.",
      "Bulgarian dips": "Ring dips with the rings moving wide away from the body on the way down.",
      "Straight bar dips": "Dip on a single straight bar in front of the body, leaning forward over it.",
      "Russian dips": "Lower onto the forearms at the bottom of the dip, then push back up.",
      "Korean dips": "Bar behind the body, hands behind you. Advanced shoulder mobility needed.",
    },
    setup: [
      "Grip the bars (or rings) and press up to straight arms, shoulders pushed down away from the ears.",
      "Legs together or knees bent behind you, body slightly leaning forward.",
    ],
    cues: [
      "Lower with control until the shoulders are just below the elbows.",
      "Elbows point back, not flared out.",
      "Press back up to fully straight arms and push the shoulders down.",
    ],
    mistakes: [
      "Shrugging, so the shoulders sink to the ears.",
      "Bouncing out of the bottom.",
      "Going deeper than your shoulders are happy with.",
    ],
  },

  // ======================================================================
  // Rows and front lever
  // ======================================================================
  {
    variants: {
      "Vertical pulls": "Stand facing a sturdy upright (door frame or pole), hold it, lean back on straight arms and pull your chest to it.",
      "Wall pullups": "Facing a sturdy upright with the feet close to its base, lean back and pull yourself in. The further the lean, the harder.",
      "Horizontal pulls, legs bent": "Lie under a sturdy table or low bar, knees bent, and pull your chest up to it.",
      "Horizontal pulls": "Under a table or low bar with the legs straight.",
      "Inverted rows, legs bent": "Under a bar or rings at waist height, knees bent and feet flat.",
      "Inverted row": "Under a bar or rings at waist height, body straight, pulling the chest up.",
      "Inverted rows, legs straight": "Legs straight with the heels on the floor.",
      "Inverted rows, one leg extended": "One leg straight in the air. Swap legs each set.",
      "Inverted rows, legs elevated": "Feet on a bench so the body is horizontal or lower.",
      "Inverted rows, legs elevated one leg extended": "Feet up, then one leg lifted off the bench.",
      "Seated band row": "Sit with legs out, band round the feet, and row the handles to the stomach.",
      "Ring row, almost standing": "Rings at chest height, feet close to the anchor so you're nearly upright.",
      "Ring row, body at 45 degrees": "Walk the feet forward until the body is about 45 degrees.",
      "Ring row, body at 30 degrees": "Feet further forward, body at about 30 degrees to the floor.",
      "Ring row, rings at hip height, knees bent": "Rings lowered to hip height, knees bent with the feet flat.",
      "Ring row, rings at hip height, legs straight": "Rings at hip height, legs straight with the heels down.",
      "Ring row, feet on bench": "Feet raised on a bench, the hardest ring row.",
    },
    setup: [
      "Body rigid like a plank: glutes and stomach tight, ribs down.",
      "Start with straight arms and the shoulders set back, not hanging forward.",
    ],
    cues: [
      "Pull the elbows back past the body, aiming the handles (or bar) at the lower ribs.",
      "Squeeze the shoulder blades together and pause for a second at the top.",
      "Lower slowly all the way to straight arms.",
      "Exhale as you pull.",
    ],
    mistakes: [
      "Hips sagging so only the chest moves.",
      "Shrugging the shoulders up to the ears.",
      "Half reps that never reach straight arms.",
    ],
  },
  {
    variants: {
      "Tuck knees front lever rows": "Hang, then row with the body horizontal and knees tucked to the chest.",
      "Flat back front lever": "Tucked front lever hold with the back flat and horizontal (advanced tuck).",
      "One tuck knee one leg extended rows": "Front lever row with one knee tucked and the other leg straight.",
      "Straddle legs front rows": "Front lever row with the legs straight and wide apart.",
      "Front lever rows": "Rows from a full front lever with the legs together.",
      "Front lever pulls": "Pull from a dead hang up into a front lever position.",
      "Horizontal front lever pull-up to rings": "From a front lever, pull the rings to the body while staying horizontal.",
      "Ice cream maker": "From a pull-up at the top, swing the body out into a front lever and back.",
      "One-arm front lever": "Elite level. A front lever held on one arm.",
    },
    setup: [
      "Hang from a bar or rings, hands shoulder width.",
      "Pull the shoulders down and back so the arms stay straight and locked.",
    ],
    cues: [
      "Think about pushing the bar down towards your hips with straight arms.",
      "Tuck the pelvis under and squeeze the stomach to keep the body flat.",
      "Keep the body horizontal. Don't let the hips drop below the shoulders.",
      "Build up with short holds and stop before you lose the shape.",
    ],
    mistakes: [
      "Bending the arms.",
      "Hips sagging into a pike.",
      "Holding the breath for long holds.",
    ],
  },
  {
    variants: {
      "Back lever": "Hanging face down with the body horizontal, arms straight behind you. Build it with a tucked version first.",
    },
    setup: [
      "From a hang, tuck the knees and rotate backwards through the arms (skin the cat).",
      "Lower slowly until the body is horizontal and face down.",
    ],
    cues: [
      "Arms stay straight and the shoulders press down.",
      "Glutes squeezed so the hips don't pike.",
      "Start tucked, then straddle, then legs together as you get stronger.",
    ],
    mistakes: [
      "Going too deep into the shoulder stretch before the shoulders are ready.",
      "Bent arms.",
    ],
  },

  // ======================================================================
  // Pull-ups and hangs
  // ======================================================================
  {
    variants: {
      "Dead hang": "Hang on straight arms. Build grip and shoulder tolerance.",
      "Supported hang, feet on bench": "Hang with the feet resting on a bench so you take only part of your weight. Let go if the hands or wrists ache.",
      "Scapular pull-ups": "From a hang, pull the shoulders down without bending the arms, then relax back up.",
      "Kneeling band lat pulldown": "Band over the pull-up bar, kneeling underneath. Pull the elbows down to the ribs.",
      "Chin over the bar hold": "Jump or step up so the chin is over the bar, then hold.",
      "Flexed-arm hang": "Step up from a bench to chin over the bar and hold.",
      "Bent arm 90 degree hold": "Hold halfway up, elbows at 90 degrees.",
      "Negative chinup": "Palms facing you. Start at the top and lower over 3 to 5 seconds.",
      "Negative pullup": "Palms facing away. Step or jump up to the top and lower over 3 to 5 seconds.",
      "Jacknife pullup, box assisted": "Feet on a box in front of you with the legs straight, helping as much as needed.",
      "Assisted pullup, leg or bands": "Help from a band (looped under the knee or foot) or one foot on a step.",
      "Band-assisted pull-up, heavy band": "Thicker band under the knee or foot for more help.",
      "Band-assisted pull-up, light band": "Thinner band for less help.",
      "Half pullup": "Upper half only: from elbows at 90 degrees to chin over the bar.",
      "Pull up": "Full pull-up from a dead hang to chin over the bar.",
      "Chin-up": "Palms facing you, from a dead hang to chin over the bar.",
      "Close grip pullup": "Hands close together.",
      "Wide grip pullup": "Hands well outside the shoulders.",
      "Uneven pullup": "One hand on the bar, the other holding a towel or lower grip. Do both sides.",
      "Assisted one arm pullup": "One hand on the bar, the other holding a towel or band lower down to help.",
      "Assisted one arm pullup negative": "Lower on one arm, with the other hand lightly assisting.",
      "Half one arm pullup": "Upper half of a one-arm pull-up.",
      "One arm pullup": "Elite level. The full one-arm pull-up.",
    },
    setup: [
      "Grip the bar about shoulder width (or as the version says), thumbs round the bar.",
      "Hang with straight arms, then set the shoulders: pull them slightly down away from the ears.",
      "Legs together and slightly in front, glutes and stomach tight so you don't swing.",
    ],
    cues: [
      "Pull the elbows down towards the ribs, as if bending the bar.",
      "Chest up towards the bar. Chin over at the top.",
      "Lower all the way to straight arms under control.",
      "Exhale as you pull up.",
    ],
    mistakes: [
      "Kicking or swinging to get up.",
      "Half reps that never reach straight arms.",
      "Craning the neck to get the chin over.",
      "Dropping fast on the way down.",
    ],
  },

  // ======================================================================
  // Squats
  // ======================================================================
  {
    variants: {
      "Shoulderstand squat": "Lie on the back, legs up and hands supporting the hips, then bend the knees to the forehead and straighten. Teaches the squat pattern without load.",
      "Supported squat": "Hold a door frame, table or rack in front to help on the way up.",
      "Half squat": "Squat to about halfway (thighs at 45 degrees) and stand.",
      "Full squat": "Full depth: hips below the knees, heels down.",
      "Close squat": "Feet together. Harder on balance and ankles.",
      "Sit-to-stand from bench": "Stand up from a bench without rocking, sit down slowly.",
      "Box squat to bench, slow lower": "3 seconds down, a light touch on the bench, then stand.",
      "Bodyweight squat to bench height": "Tap the bench and go. Don't sit down.",
      "Bodyweight squat, full comfortable depth": "Only as deep as the back stays neutral and the heels stay down.",
      "Tempo squat, 3s down, 1s pause": "3 seconds down, pause 1 second at the bottom, then stand.",
      "Goblet squat, light dumbbell": "A light dumbbell held upright against the chest.",
      "Goblet squat": "A dumbbell or kettlebell held upright against the chest.",
      "Squat": "Bodyweight or holding a weight, down as deep as is comfortable.",
      "Goblet squat, moderate dumbbell": "Heavier dumbbell at the chest. Elbows point down between the knees.",
      "Goblet squat, heavier dumbbell": "Heavier again. Keep adding small jumps when you hit the top of the range.",
    },
    setup: [
      "Feet about shoulder width, toes turned out slightly.",
      "Stand tall, ribs stacked over the pelvis.",
    ],
    cues: [
      "Sit back and down between the heels, knees following the toes.",
      "Keep the whole foot planted and the chest tall.",
      "Exhale as you stand, pushing the floor away.",
      "Squeeze the glutes at the top.",
    ],
    mistakes: [
      "Knees caving inwards.",
      "Heels lifting.",
      "Rounding the lower back at the bottom.",
    ],
  },
  {
    variants: {
      "Bulgarian split squats": "Back foot on a bench behind you, front foot far enough forward that the knee stays over the foot.",
      "Rear-foot-elevated split squat, holding the rack": "Back foot on the bench, one hand on the rack for balance.",
      "Rear-foot-elevated split squat with dumbbells": "Back foot on the bench, a dumbbell in each hand.",
      "Split squat": "One foot forward, one back, dropping the back knee straight down. Reps are each side.",
      "Split squat holding the rack, short range": "Long stance, torso tall, lower a few inches and stand.",
      "Split squat holding the rack, full range": "Lower until the back knee nearly touches the floor.",
      "Split squat, no support": "No hand support, so balance is part of the work.",
      "Dumbbell split squat": "A dumbbell in each hand.",
      "Step-up onto low step": "Whole front foot on the step, push through it to stand up, step down slowly.",
      "Reverse lunge": "Step back into the lunge, then push through the front foot to return.",
    },
    setup: [
      "Long stance, front foot flat, back foot on its toes (or on the bench).",
      "Hips square to the front, torso tall.",
    ],
    cues: [
      "Drop straight down, back knee towards the floor.",
      "Front knee tracks over the toes. It can go forward a bit.",
      "Push through the whole front foot to come up.",
      "Exhale on the way up. Do all reps one side, then switch.",
    ],
    mistakes: [
      "Front heel lifting.",
      "Front knee caving in.",
      "Stance too short, so it's all knee and no glute.",
    ],
  },
  {
    variants: {
      "Box squat": "Single-leg squat down to a box or bench, the other leg held out in front.",
      "Single leg box squat, down from behind": "Stand on the box with one leg, lowering the other foot behind and down to tap the floor.",
      "Box squat hanging on a side": "Stand on the edge of a box with the free leg hanging off the side, and squat on the standing leg.",
      "Uneven squat": "One foot raised on a block or ball so that leg does most of the work. Do both sides.",
      "Half one legged squat": "Single-leg squat to about halfway.",
      "Assisted one legged squat": "Hold a door frame or rack to help on the way up.",
      "Balance assisted one legged squats": "Light fingertip support just for balance.",
      "Weighted one leg squat": "Holding a small weight in front helps balance the full pistol.",
      "Pistol squat": "Full single-leg squat with the other leg straight out in front.",
      "Renegade pistols": "Pistol, then jump and switch legs at the top. Advanced.",
    },
    setup: [
      "Stand on one leg, the other lifted in front (or as the version says).",
      "Arms reach forward for balance.",
    ],
    cues: [
      "Sit the hips back and down, knee tracking over the toes.",
      "Keep the standing heel flat.",
      "Lower slowly. Don't drop into the bottom.",
      "Drive up through the whole foot.",
    ],
    mistakes: [
      "Knee caving in.",
      "Heel lifting.",
      "Collapsing at the bottom and bouncing out.",
    ],
  },
  {
    variants: {
      "Beginner shrimp squat": "Hold the back foot behind you and lower the knee to a cushion, with hands on a support if needed.",
      "Intermediate shrimp squat": "No hand support. Back knee to the floor.",
      "Advanced shrimp squat": "Back knee touches down without the toes landing first.",
      "Elevated shrimp squat": "Standing on a step so you can go deeper.",
    },
    setup: [
      "Stand on one leg, bend the other knee and hold that foot behind you (or let it hang).",
    ],
    cues: [
      "Lean the chest forward a little to balance.",
      "Lower the back knee straight down towards the floor.",
      "Push through the standing foot to rise.",
    ],
    mistakes: [
      "Falling forward off the toes.",
      "Dropping onto the knee.",
    ],
  },

  // ======================================================================
  // Leg raises and hanging core
  // ======================================================================
  {
    variants: {
      "Knee tucks": "Sitting on the floor leaning back on the hands, draw the knees to the chest and extend.",
      "Flat knee raises": "Lying on the back, bring the knees from the floor to over the hips.",
      "Flat bent leg raises": "Lying down, legs bent at about 90 degrees, lower and raise.",
      "Flat frog raises": "Lying down, knees bent and turned out, raise to vertical and straighten.",
      "Flat straight leg raises": "Lying down, legs straight together, raise to vertical and lower.",
    },
    setup: [
      "Lie on the back with the hands flat under or beside the hips.",
      "Press the low back gently into the floor.",
    ],
    cues: [
      "Exhale and lift using the stomach, not a swing.",
      "Lower slowly, only as far as the low back stays on the floor.",
      "Curl the hips slightly off the floor at the top.",
    ],
    mistakes: [
      "Low back arching off the floor.",
      "Using momentum.",
    ],
  },
  {
    variants: {
      "Forearm straight leg raises": "Supported on the forearms in a dip station (captain's chair), legs straight.",
      "Hanging bent knee raises": "Hang from a bar and lift the knees to the chest.",
      "Hanging frog raises": "Hanging, knees out like a frog, raise them up.",
      "Hanging straight leg raises": "Hanging, lift straight legs to horizontal.",
      "Hanging bent leg V raises": "Bent legs lifted higher, to the chest.",
      "Hanging straight leg V raises": "Straight legs lifted past horizontal towards the bar.",
      "Hanging toes to bar": "Lift straight legs all the way to touch the bar.",
      "Hanging V raise windshield wipers": "With the legs raised up near the bar, rotate them side to side under control.",
      "One arm hanging knee raises": "Hang from one hand and raise the knees. Do both sides.",
    },
    setup: [
      "Hang with straight arms, shoulders pulled slightly down.",
      "Legs still before the first rep.",
    ],
    cues: [
      "Tilt the pelvis up as you lift, so the stomach does the work rather than the hip flexors.",
      "Lift with control, no swinging.",
      "Lower slowly to a still hang before the next rep.",
      "Exhale as you lift.",
    ],
    mistakes: [
      "Swinging back and forth.",
      "Arching the back to get the legs up.",
      "Letting go of the shoulder position.",
    ],
  },

  // ======================================================================
  // Bridges
  // ======================================================================
  {
    variants: {
      "Short bridges": "Lying on the back, knees bent, lift the hips (a glute bridge).",
      "Straight bridges": "Sitting with straight legs, hands beside the hips, lift into a straight line (reverse table).",
      "Angled bridges": "Hands on a raised surface (a bed or bench) while you push into a bridge.",
      "Head bridges": "Back bridge supported on the top of the head and the hands. Build up carefully.",
      "Half bridges": "Bridge over a ball or cushion so you only go partway.",
      "Full bridges": "Full wheel: hands and feet on the floor, arms straight, hips high.",
      "Wall walking down": "Back to a wall, reach overhead and walk the hands down the wall into a bridge.",
      "Wall walking up": "Walk the hands back up the wall out of the bridge.",
      "Closing bridge": "From standing, arch back into a full bridge without a wall.",
      "Stand to stand bridge": "From standing into a full bridge and back up to standing.",
    },
    setup: [
      "Warm up the spine and shoulders first: cat-cow and arm circles.",
      "Hands by the ears with fingers pointing towards the feet (for full bridges).",
    ],
    cues: [
      "Push through hands and feet to lift the hips high.",
      "Straighten the arms and push the chest towards the wall behind you.",
      "Squeeze the glutes to protect the lower back.",
      "Move slowly. Breathe through it.",
    ],
    mistakes: [
      "Bending only at the lower back.",
      "Elbows flaring out.",
      "Rushing the advanced versions before the earlier ones are solid.",
    ],
  },

  // ======================================================================
  // Bodyline holds and planks
  // ======================================================================
  {
    variants: {
      "Hollow hold": "Lying on the back, lift the shoulders and straight legs off the floor into a banana shape.",
      "Hollow hold, knees bent": "Only once the physio is happy with the abdominal gap. Knees bent, low back flat.",
    },
    setup: [
      "Lie on the back, arms overhead or by the sides.",
      "Press the low back into the floor before lifting anything.",
    ],
    cues: [
      "Lift the shoulder blades and legs slightly off the floor.",
      "Low back stays glued down. Bend the knees or raise the legs higher if it lifts.",
      "Ribs down, breathe steadily.",
    ],
    mistakes: [
      "Low back arching off the floor.",
      "Pulling on the neck with the chin.",
      "Doming down the middle of the stomach.",
    ],
  },
  {
    variants: {
      "Arch hold": "Lying face down, lift the arms, chest and legs off the floor (superman).",
      "Reverse plank": "Sitting with the legs straight, hands behind the hips, lift into a straight line facing up.",
    },
    setup: [
      "Get into position on a mat.",
    ],
    cues: [
      "Squeeze the glutes and the back of the legs.",
      "Keep the neck long, eyes on the floor (arch) or ceiling (reverse plank).",
      "Breathe steadily through the hold.",
    ],
    mistakes: [
      "Cranking the neck back.",
      "Hips sagging in the reverse plank.",
    ],
  },
  {
    variants: {
      "Plank": "Forearm plank on the toes.",
      "Incline forearm plank on bench": "Forearms on a bench, the easiest plank.",
      "Forearm plank from knees": "Forearms on the floor, knees down, straight line from knees to head.",
      "Forearm plank from toes": "Full forearm plank on the toes.",
      "Forearm plank, slow alternating leg lifts": "In a toes plank, lift one foot an inch at a time without the hips moving.",
    },
    setup: [
      "Elbows under the shoulders, forearms parallel.",
      "Body in one straight line, feet hip width.",
    ],
    cues: [
      "Squeeze the glutes and tuck the pelvis slightly.",
      "Ribs down, push the floor away so the upper back doesn't sag.",
      "Breathe steadily. Don't hold the breath.",
    ],
    mistakes: [
      "Hips sagging or piking up.",
      "Head dropping.",
      "Doming down the middle of the stomach: go back a step if you see it.",
    ],
  },
  {
    variants: {
      "Side plank": "On one forearm, feet stacked, hips lifted. Do both sides.",
      "Side plank from knees, on forearm": "Knees bent and down, hips pushed forward.",
      "Side plank from feet, on forearm": "Legs straight, feet stacked or staggered.",
      "Side plank from feet, top leg lifted": "Full side plank with the top leg raised.",
    },
    setup: [
      "Elbow directly under the shoulder.",
      "Body in a straight line from head to feet (or knees).",
    ],
    cues: [
      "Lift the hips and push them slightly forward.",
      "Push the floor away with the forearm so you don't sink into the shoulder.",
      "Breathe steadily. Hold each side the same time.",
    ],
    mistakes: [
      "Hips sagging or sticking back.",
      "Rolling forward or back.",
    ],
  },
  {
    variants: {
      "Single-arm dumbbell row, light": "A light dumbbell. Reps are each side.",
      "Dumbbell row": "One hand and knee on a bench, the other arm rowing. Reps are each side.",
      "Single-arm dumbbell row": "One hand on a bench, the other arm rowing. Reps are each side.",
      "Single-arm dumbbell row, moderate": "A heavier dumbbell. Reps are each side.",
    },
    setup: [
      "One hand and the same-side knee on the bench, other foot on the floor.",
      "Back flat and roughly parallel to the floor, dumbbell hanging under the shoulder.",
    ],
    cues: [
      "Row the dumbbell towards the hip, elbow close to the body.",
      "Squeeze the shoulder blade back at the top.",
      "Lower slowly to a full stretch.",
      "Keep the hips and shoulders square. Don't twist to lift.",
    ],
    mistakes: [
      "Twisting the torso open.",
      "Shrugging the weight up.",
    ],
  },
  {
    variants: {
      "Band pull-apart": "Hold a band at chest height with straight arms and pull it apart.",
    },
    setup: [
      "Hands shoulder width on the band, arms straight in front at chest height.",
    ],
    cues: [
      "Pull the band apart until it touches the chest, arms staying straight.",
      "Squeeze the shoulder blades together, shoulders down.",
      "Return slowly. Don't let the band snap back.",
    ],
    mistakes: [
      "Shrugging.",
      "Bending the elbows.",
      "Arching the back.",
    ],
  },

  // ======================================================================
  // Core (postpartum friendly)
  // ======================================================================
  {
    variants: {
      "Heel slides": "Lying on the back, knees bent, slide one heel away along the floor and back. Reps are each side.",
      "Tabletop toe taps": "Knees over hips at 90 degrees, lower one foot to tap the floor and return.",
      "Dead bug, arms only": "Legs held in tabletop while the arms reach overhead in turn.",
      "Dead bug": "Opposite arm and leg reach away in turn while the low back stays down.",
      "Dead bug, legs only": "Arms still, lower one foot at a time.",
      "Dead bug, opposite arm and leg": "Reach one arm overhead and straighten the opposite leg together.",
      "Dead bug, opposite arm and leg, leg straighter": "Same as above, with the leg extending lower and straighter.",
      "Dead bug with band pull-down": "Band anchored overhead, held pulled to the hips while the legs move.",
    },
    setup: [
      "Lie on the back, knees bent (or in tabletop), arms up towards the ceiling.",
      "Breathe into the ribs, then exhale and gently draw the lower belly in and lift the pelvic floor.",
    ],
    cues: [
      "Exhale as the arm or leg moves away, inhale as it comes back.",
      "Low back stays gently on the floor throughout.",
      "Slow and controlled. Ribs stay down.",
    ],
    mistakes: [
      "Low back arching off the floor.",
      "Holding the breath.",
      "Doming, bulging or pressure down below: go back a step and tell your physio.",
    ],
  },
  {
    variants: {
      "Bird dog": "On hands and knees, reach one arm forward and the opposite leg back. Reps are each side.",
      "Half-kneeling Pallof press": "Half kneeling side-on to a band anchored at chest height, press the band straight out and back.",
      "Standing Pallof press": "Standing side-on to the anchor, feet hip width.",
      "Pallof press": "Side-on to a band or cable, pressing the handle straight out and resisting the twist.",
    },
    setup: [
      "Get set with the spine neutral and the stomach gently braced.",
    ],
    cues: [
      "Resist the twist: the hips and shoulders stay square.",
      "Move slowly and pause for a second at the end of each rep.",
      "Exhale as you reach or press.",
    ],
    mistakes: [
      "Rotating towards the band, or tipping the hips in bird dog.",
      "Arching the low back.",
      "Rushing.",
    ],
  },

  // ======================================================================
  // Glutes and hinge
  // ======================================================================
  {
    variants: {
      "Glute bridge": "Lying on the back, knees bent, feet flat, lift the hips.",
      "Glute bridge, 3s squeeze at top": "Hold and squeeze for 3 seconds at the top of every rep.",
      "Banded glute bridge": "Band just above the knees. Push the knees gently out against it.",
      "Single-leg glute bridge": "One foot down, the other leg lifted. Reps are each side.",
      "Hip thrust, shoulders on bench": "Upper back on a bench just below the shoulder blades.",
      "Banded hip thrust": "Hip thrust with a band just above the knees.",
      "Dumbbell hip thrust": "A dumbbell resting on the hips, padded with a towel.",
      "Barbell hip thrust": "Bar padded across the hips. Start with the empty bar.",
      "Hip thrust": "Upper back on a bench, weight across the hips if you're using one.",
    },
    setup: [
      "Feet flat, hip width, close enough that the shins are vertical at the top.",
      "Chin slightly tucked, eyes forward rather than up at the ceiling.",
    ],
    cues: [
      "Exhale and drive through the heels to lift the hips.",
      "Squeeze the glutes hard at the top, ribs down.",
      "Finish with a straight line from knees to shoulders. Don't arch past it.",
      "Lower under control.",
    ],
    mistakes: [
      "Arching the lower back to get higher.",
      "Pushing through the toes.",
      "Knees falling in.",
    ],
  },
  {
    variants: {
      "Hip hinge with broomstick": "A stick along the back touching the head, upper back and tailbone the whole time.",
      "Band good morning": "Band under the feet and behind the neck. Hinge, then drive the hips forward.",
      "Dumbbell Romanian deadlift, light": "Light dumbbells sliding down the front of the thighs.",
      "Dumbbell Romanian deadlift, moderate": "Heavier dumbbells, same pattern.",
      "Supported single-leg Romanian deadlift": "One hand on the rack for balance. Reps are each side.",
      "Single-leg Romanian deadlift with dumbbell": "A dumbbell in the opposite hand to the standing leg. Reps are each side.",
    },
    setup: [
      "Feet hip width, soft knees.",
      "Stand tall with the back flat and shoulders back.",
    ],
    cues: [
      "Push the hips back, as if closing a car door with your bum.",
      "Weights (or hands) slide down close to the legs.",
      "Stop when you feel a stretch in the hamstrings or the back starts to round.",
      "Exhale and drive the hips forward to stand tall, squeezing the glutes.",
    ],
    mistakes: [
      "Rounding the back to reach lower.",
      "Bending the knees so it turns into a squat.",
      "Leaning back at the top.",
    ],
  },

  // ======================================================================
  // Pressing (dumbbells and bands)
  // ======================================================================
  {
    variants: {
      "Seated band overhead press": "Band under the bench or feet, palms facing each other.",
      "Seated dumbbell press, neutral grip": "Sitting tall on the bench, palms facing each other.",
      "Standing dumbbell press, neutral grip": "Standing, glutes squeezed so the low back doesn't arch.",
      "Half-kneeling single-arm dumbbell press": "Half kneeling, pressing with the arm on the same side as the down knee. Reps are each side.",
      "Standing dumbbell press, heavier": "Heavier dumbbells, same form.",
    },
    setup: [
      "Weights (or band handles) at shoulder height, palms facing in, elbows in front of the body.",
      "Ribs down, stomach gently braced.",
    ],
    cues: [
      "Exhale and press straight up until the arms are by the ears.",
      "Keep the ribs down. Don't lean back.",
      "Lower slowly back to the shoulders.",
    ],
    mistakes: [
      "Arching the lower back to finish the press.",
      "Shrugging the shoulders up.",
      "Pressing out in front instead of overhead.",
    ],
  },
  {
    variants: {
      "Dumbbell floor press, light, neutral grip": "Lying on the mat with knees bent, palms facing in.",
      "Dumbbell floor press, moderate": "Heavier dumbbells on the floor.",
      "Dumbbell bench press, neutral grip": "On the bench, feet flat, palms facing in.",
      "Dumbbell bench press, heavier": "Heavier dumbbells on the bench.",
    },
    setup: [
      "Dumbbells over the chest, arms straight, palms facing each other.",
      "Shoulder blades gently squeezed back into the floor or bench.",
    ],
    cues: [
      "Lower slowly, elbows about 45 degrees from the body.",
      "On the floor, pause when the upper arms touch down.",
      "Exhale and press back up over the chest.",
    ],
    mistakes: [
      "Elbows flared straight out.",
      "Dropping the weights fast.",
      "Arching the back off the bench.",
    ],
  },

  // ======================================================================
  // Gym: dumbbells, barbells, cables and machines
  // ======================================================================
  {
    variants: {
      "Bicep curl": "Dumbbells by the sides, palms facing forward, curled to the shoulders.",
      "Dumbbell bicep curl": "Both dumbbells together, palms facing forward.",
      "Alternating dumbbell curl": "One arm at a time, the other waiting straight by your side.",
      "Barbell curl": "Bar held shoulder width, palms facing forward.",
      "EZ bar curl": "Hands on the angled part of the EZ bar, which is kinder on the wrists.",
      "Wide grip bicep curl": "Hands wider than the shoulders, which works the inner (short) head more.",
      "Close grip bicep curl": "Hands closer than shoulder width, which works the outer (long) head more.",
      "Hammer curl": "Palms facing each other the whole way, like holding a hammer.",
      "Cable curl": "Bar or rope on the low pulley, standing a short step back.",
      "Band bicep curl": "Standing on the middle of a band, a handle in each hand.",
      "Concentration curl": "Seated, elbow braced against the inside of the thigh. Reps are each side.",
      "Preacher curl": "Upper arms resting flat on the preacher pad. Don't let the elbows lift.",
      "Incline dumbbell curl": "Lying back on a bench set to about 45 degrees, arms hanging straight down.",
      "Reverse curl": "Palms facing down, which works the forearms as well.",
    },
    setup: [
      "Stand tall, feet hip width, knees soft, weights hanging at arm's length.",
      "Elbows tucked in by your sides, shoulders back and down.",
      "Pick a weight you can lift for every rep without swinging.",
    ],
    cues: [
      "Curl the weight up by bending only at the elbow. The upper arm stays still.",
      "Squeeze the biceps at the top, just short of the shoulder.",
      "Lower slowly, about 2 to 3 seconds, all the way to straight arms.",
      "Breathe out on the way up.",
    ],
    mistakes: [
      "Swinging the body or leaning back to get the weight up.",
      "Elbows drifting forward or out to the sides.",
      "Only doing the top half of the movement.",
      "Dropping the weight down quickly.",
    ],
  },
  {
    variants: {
      "Tricep pushdown": "Bar or rope on the high pulley, pushed down to straight arms.",
      "Rope tricep pushdown": "Rope on the high pulley, pulled apart at the bottom.",
      "Overhead tricep extension": "One dumbbell held in both hands above the head, lowered behind it.",
      "Overhead extension": "One dumbbell held in both hands above the head, lowered behind it.",
      "Tricep extension": "Straightening the elbow against a dumbbell, cable or band, upper arm kept still.",
      "Cable overhead tricep extension": "Facing away from the low pulley, rope behind the head.",
      "Skull crusher": "Lying on a bench, bar or dumbbells lowered towards the forehead.",
      "Dumbbell tricep kickback": "Hinged forward, upper arm level with the body, straightening the elbow back. Reps are each side.",
      "Band tricep pushdown": "Band anchored high, pushed down to straight arms.",
    },
    setup: [
      "Set up so the upper arm can stay still: tucked by your side, or pointing up for overhead versions.",
      "Stomach braced, ribs down, shoulders away from the ears.",
    ],
    cues: [
      "Move only at the elbow. Straighten the arm fully and squeeze the back of the arm.",
      "Lower slowly until you feel a stretch in the triceps.",
      "Breathe out as you straighten the arm.",
    ],
    mistakes: [
      "Elbows flaring out or swinging forward.",
      "Leaning the body into it to move more weight.",
      "Arching the lower back on overhead versions.",
    ],
  },
  {
    variants: {
      "Lateral raise": "Dumbbells raised out to the sides to shoulder height.",
      "Dumbbell lateral raise": "Dumbbells raised out to the sides to shoulder height.",
      "Cable lateral raise": "Low pulley on the opposite side, one arm at a time. Reps are each side.",
      "Front raise": "Dumbbells or a plate raised straight in front to shoulder height.",
      "Rear delt fly": "Hinged forward with a flat back, arms opened out to the sides.",
      "Reverse fly": "Hinged forward with a flat back, arms opened out to the sides.",
      "Upright row": "Weights pulled up the front of the body to chest height, elbows leading.",
    },
    setup: [
      "Stand tall with light dumbbells, a slight bend in the elbows.",
      "Shoulders down and back, stomach gently braced.",
    ],
    cues: [
      "Lift with the elbows leading, no higher than shoulder height.",
      "Pause briefly at the top, then lower slowly.",
      "Keep the neck long. Don't shrug.",
    ],
    mistakes: [
      "Going too heavy and swinging the weights up.",
      "Shrugging the shoulders towards the ears.",
      "Lifting above shoulder height, which can pinch the shoulder.",
    ],
  },
  {
    variants: {
      "Shoulder press": "Pressing overhead, seated or standing.",
      "Dumbbell shoulder press": "Dumbbells pressed from the shoulders to overhead.",
      "Seated dumbbell shoulder press": "Seated with back support, dumbbells pressed overhead.",
      "Arnold press": "Start palms facing you, rotate to palms forward as you press.",
      "Machine shoulder press": "Seat set so the handles start at shoulder height.",
      "Landmine press": "One end of a bar in a corner or landmine, pressed up and forward. Reps are each side.",
    },
    setup: [
      "Weights at shoulder height, elbows slightly in front of the body.",
      "Ribs down, glutes squeezed if standing, stomach braced.",
    ],
    cues: [
      "Breathe out and press straight up until the arms are by the ears.",
      "Keep the ribs down. Don't lean back.",
      "Lower under control to shoulder height.",
    ],
    mistakes: [
      "Arching the lower back to finish the press.",
      "Shrugging the shoulders up.",
      "Bouncing out of the bottom.",
    ],
  },
  {
    variants: {
      "Incline bench press": "Bench at about 30 degrees, bar lowered to the upper chest.",
      "Incline dumbbell press": "Bench at about 30 degrees, dumbbells pressed over the upper chest.",
      "Dumbbell bench press": "On the bench, dumbbells pressed over the chest.",
      "Dumbbell chest press": "On the bench, dumbbells pressed over the chest.",
      "Machine chest press": "Seat set so the handles line up with mid-chest.",
      "Close grip bench press": "Hands about shoulder width, elbows tucked, more triceps.",
    },
    setup: [
      "Feet flat on the floor, shoulder blades squeezed back and down into the bench.",
      "Weights over the chest, wrists stacked over the elbows.",
    ],
    cues: [
      "Lower under control, elbows about 45 to 70 degrees from the body.",
      "Light touch or a stretch at the bottom, then press back up.",
      "Breathe out as you press.",
    ],
    mistakes: [
      "Elbows flared straight out to the sides.",
      "Bouncing the weight.",
      "Bum lifting off the bench.",
    ],
  },
  {
    variants: {
      "Chest fly": "Arms opened wide with a soft elbow, then hugged back together.",
      "Dumbbell fly": "Lying on a bench, dumbbells opened wide and brought back together over the chest.",
      "Cable fly": "Standing between two pulleys, hands brought together in front of the chest.",
      "Pec deck": "Seated machine fly. Seat set so the handles line up with the chest.",
    },
    setup: [
      "Weights or handles in front of the chest, a slight bend in the elbows that stays fixed.",
      "Shoulder blades gently pinned back.",
    ],
    cues: [
      "Open the arms wide in an arc until you feel a stretch across the chest.",
      "Bring them back together as if hugging a big tree.",
      "Squeeze the chest at the end and control the way back.",
    ],
    mistakes: [
      "Going too deep and straining the front of the shoulder.",
      "Bending and straightening the elbows so it turns into a press.",
      "Going too heavy.",
    ],
  },
  {
    variants: {
      "Lat pulldown": "Wide overhand grip, bar pulled to the upper chest.",
      "Close grip lat pulldown": "Close or neutral handle pulled to the upper chest.",
      "Wide grip lat pulldown": "Hands well outside the shoulders, bar pulled to the upper chest.",
      "Straight arm pulldown": "Arms straight, bar or rope swept down to the thighs.",
    },
    setup: [
      "Seat and knee pad set so your thighs are locked in.",
      "Take the bar with straight arms, sit tall with a slight lean back.",
    ],
    cues: [
      "Start by pulling the shoulders down, away from the ears.",
      "Drive the elbows down towards your back pockets.",
      "Bring the bar to the top of the chest, then let it rise slowly to straight arms.",
    ],
    mistakes: [
      "Leaning right back and yanking with the body.",
      "Pulling the bar behind the neck.",
      "Only doing half reps.",
    ],
  },
  {
    variants: {
      "Seated cable row": "Seated at the low pulley, handle pulled to the stomach.",
      "Cable row": "Seated at the low pulley, handle pulled to the stomach.",
      "Machine row": "Chest against the pad, handles pulled back.",
      "Chest supported row": "Lying face down on an incline bench, dumbbells rowed up.",
      "T-bar row": "Hinged over the bar, handles pulled to the stomach.",
      "Bent over dumbbell row": "Hinged forward with a flat back, both dumbbells rowed to the stomach.",
    },
    setup: [
      "Sit or hinge with a flat back, chest up, arms straight in front.",
      "Shoulders down and back before you start.",
    ],
    cues: [
      "Pull the elbows back past the body, squeezing the shoulder blades together.",
      "Pause, then let the arms straighten slowly with the shoulders still in control.",
      "Keep the torso still.",
    ],
    mistakes: [
      "Rocking back and forth to move the weight.",
      "Rounding the back as you reach forward.",
      "Shrugging the shoulders up.",
    ],
  },
  {
    variants: {
      "Romanian deadlift": "Bar or dumbbells sliding down the front of the legs, hips pushed back.",
      "Barbell Romanian deadlift": "Bar held just outside the thighs, sliding down to just below the knees.",
      "Dumbbell Romanian deadlift": "Dumbbells in front of the thighs, sliding down to mid-shin.",
      "Kettlebell Romanian deadlift": "One kettlebell held in both hands in front of the hips.",
      "Stiff leg deadlift": "Knees a little straighter than a Romanian deadlift. Go gently.",
      "Single leg Romanian deadlift": "Balancing on one leg, the other reaching back. Reps are each side.",
      "Good morning": "Bar across the upper back, hinge forward with a flat back.",
    },
    setup: [
      "Feet hip width, soft knees, weight held in front of the thighs.",
      "Stand tall with the back flat, chest proud and shoulders back.",
    ],
    cues: [
      "Push the hips back, as if closing a car door with your bum.",
      "Keep the weight close, sliding down the front of the legs.",
      "Stop when you feel a stretch in the hamstrings or the back starts to round.",
      "Breathe out and drive the hips forward to stand tall, squeezing the glutes.",
    ],
    mistakes: [
      "Rounding the back to reach lower.",
      "Bending the knees so it turns into a squat.",
      "Weight drifting away from the legs.",
      "Leaning back at the top.",
    ],
  },
  {
    variants: {
      "Kettlebell swing": "Hinge and snap the hips to swing the bell to chest height.",
      "Dumbbell swing": "One dumbbell held by the end, swung like a kettlebell.",
    },
    setup: [
      "Feet just wider than hip width, bell on the floor a foot in front.",
      "Hinge, grip the handle with both hands, back flat.",
    ],
    cues: [
      "Hike the bell back between the legs like a rugby snap.",
      "Snap the hips forward and squeeze the glutes. The arms just guide it.",
      "Let it float to chest height, then hinge again as it comes back.",
    ],
    mistakes: [
      "Squatting instead of hinging.",
      "Lifting with the arms.",
      "Leaning back at the top.",
    ],
  },
  {
    variants: {
      "Lunge": "Step forward and drop the back knee towards the floor.",
      "Walking lunge": "Lunge forward, then bring the back foot through into the next step.",
      "Dumbbell lunge": "A dumbbell in each hand by your sides.",
      "Lateral lunge": "Step out to the side, sitting back into that hip. Reps are each side.",
      "Curtsy lunge": "Step the back foot behind and across, like a curtsy. Reps are each side.",
      "Step-up": "Step onto a box or bench, driving through the front foot.",
      "Dumbbell step-up": "A dumbbell in each hand, stepping onto a box or bench.",
    },
    setup: [
      "Stand tall, feet hip width, weights by your sides if using them.",
      "Stomach braced, eyes forward.",
    ],
    cues: [
      "Take a long enough step that both knees reach about 90 degrees.",
      "Front knee tracks over the toes, whole front foot planted.",
      "Drive up through the front heel.",
      "Keep the torso tall.",
    ],
    mistakes: [
      "Front knee caving in.",
      "Pushing off the back foot instead of the front.",
      "Steps so short that the front heel lifts.",
    ],
  },
  {
    variants: {
      "Front squat": "Bar resting on the front of the shoulders, elbows high.",
      "Dumbbell squat": "A dumbbell in each hand by your sides or on the shoulders.",
      "Sumo squat": "Wide stance, toes out, one weight held between the legs.",
      "Hack squat": "Machine squat, back flat against the pad.",
      "Smith machine squat": "Bar on a fixed track. Feet slightly in front of you.",
      "Leg press": "Feet hip width on the platform, lowered until the knees reach about 90 degrees.",
    },
    setup: [
      "Feet about shoulder width, toes turned out slightly.",
      "Big breath into the belly and brace before each rep.",
    ],
    cues: [
      "Sit down between your heels, knees pushed out in line with the toes.",
      "Keep the whole foot planted.",
      "Go as deep as you can with a neutral back, then drive up.",
    ],
    mistakes: [
      "Knees caving in.",
      "Heels lifting.",
      "On the leg press, lowering so deep the bum curls off the seat, or locking the knees hard at the top.",
    ],
  },
  {
    variants: {
      "Leg extension": "Seated, pad on the front of the ankles, legs straightened.",
      "Leg curl": "Pad on the back of the ankles, heels pulled towards the bum.",
      "Lying leg curl": "Face down on the machine, heels curled towards the bum.",
      "Seated leg curl": "Seated, thigh pad snug, heels pulled down and under.",
      "Hamstring curl": "Heels pulled towards the bum on a machine, ball or band.",
    },
    setup: [
      "Line the knee up with the machine's pivot point.",
      "Ankle pad just above the shoes, back against the seat or hips pinned to the pad.",
    ],
    cues: [
      "Move only at the knee, smoothly.",
      "Squeeze at the end of the movement for a moment.",
      "Lower slowly. Don't let the weights crash.",
    ],
    mistakes: [
      "Swinging or using momentum.",
      "Hips lifting off the pad.",
      "Going too heavy and cutting the range short.",
    ],
  },
  {
    variants: {
      "Calf raise": "Rise up onto the toes, then lower the heels slowly.",
      "Standing calf raise": "Standing, balls of the feet on a step, heels dropping below it.",
      "Seated calf raise": "Seated, weight on the knees, rising onto the toes.",
      "Single leg calf raise": "One foot at a time on a step. Reps are each side.",
    },
    setup: [
      "Balls of the feet on a step or flat floor, hold something for balance.",
      "Knees straight but not locked (bent for seated).",
    ],
    cues: [
      "Rise as high as you can onto the big toe.",
      "Pause at the top.",
      "Lower slowly until the heels drop below the step for a stretch.",
    ],
    mistakes: [
      "Bouncing quickly through short reps.",
      "Rolling onto the little toes.",
    ],
  },
  {
    variants: {
      "Shrug": "Shoulders lifted straight up towards the ears.",
      "Dumbbell shrug": "A dumbbell in each hand by your sides.",
      "Barbell shrug": "Bar held at arm's length in front of the thighs.",
    },
    setup: [
      "Stand tall, weights at arm's length.",
      "Arms stay straight throughout.",
    ],
    cues: [
      "Lift the shoulders straight up towards the ears.",
      "Hold for a second at the top.",
      "Lower slowly all the way down.",
    ],
    mistakes: [
      "Rolling the shoulders round in circles.",
      "Bending the elbows to help.",
      "Pushing the head forward.",
    ],
  },
  {
    variants: {
      "Hip abduction": "Seated machine or banded, knees pushed apart.",
      "Hip adduction": "Seated machine, knees squeezed together.",
      "Cable kickback": "Ankle strap on the low pulley, leg pushed straight back. Reps are each side.",
      "Donkey kick": "On all fours, one bent leg pushed up towards the ceiling. Reps are each side.",
      "Fire hydrant": "On all fours, one bent leg lifted out to the side. Reps are each side.",
      "Clamshell": "Lying on your side, knees bent, top knee opened like a clam. Reps are each side.",
    },
    setup: [
      "Hips square and stomach gently braced.",
      "Start with a light weight or band.",
    ],
    cues: [
      "Move only at the hip, slowly.",
      "Squeeze the glute at the end of each rep.",
      "Control the way back.",
    ],
    mistakes: [
      "Rocking the pelvis or twisting to get more range.",
      "Arching the lower back.",
      "Rushing the reps.",
    ],
  },
  {
    variants: {
      "Crunch": "Lying on the back, knees bent, shoulders curled off the floor.",
      "Cable crunch": "Kneeling at the high pulley, rope by the head, curling down.",
      "Russian twist": "Seated, leaning back a little, rotating side to side.",
      "Bicycle crunch": "Elbow towards the opposite knee, legs pedalling.",
      "Mountain climber": "Plank position, driving the knees towards the chest in turn.",
      "Ab wheel rollout": "Kneeling, rolling the wheel out with a braced stomach, then back.",
    },
    setup: [
      "Stomach braced, lower back in control.",
      "If you are healing from diastasis or pregnancy, check with a physio first and stop if the stomach domes.",
    ],
    cues: [
      "Breathe out as you work.",
      "Move slowly and with control, not speed.",
      "Keep the neck relaxed.",
    ],
    mistakes: [
      "Pulling on the head or neck.",
      "Lower back arching off the floor.",
      "Rushing through with momentum.",
    ],
  },
];

// ---------------------------------------------------------------------------
// Lookup
// ---------------------------------------------------------------------------

/** Loose key: case, punctuation, "push-up"/"pushup" and plurals don't matter. */
export function guideKey(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/\b(push|pull|chin|sit)[\s-]+ups?\b/g, "$1up")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .map((w) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w))
    .join(" ");
}

const INDEX = new Map();
FAMILIES.forEach((family) => {
  Object.entries(family.variants).forEach(([name, focus]) => {
    INDEX.set(guideKey(name), { name, focus, setup: family.setup, cues: family.cues, mistakes: family.mistakes });
  });
});
// The part of each name before a comma ("Suitcase carry" from "Suitcase
// carry, one dumbbell"), for the looser look when it isn't a name itself.
const BASE = new Map();
INDEX.forEach((g) => {
  const k = guideKey(g.name.split(",")[0]);
  if (!INDEX.has(k) && !BASE.has(k)) BASE.set(k, g);
});
const find = (k) => (k && (INDEX.get(k) ?? BASE.get(k))) || null;

// Short forms people type, expanded before a looser second look.
const ALIASES = [
  [/\bwg\b/g, "wide grip"],
  [/\bcg\b/g, "close grip"],
  [/\bdb\b/g, "dumbbell"],
  [/\bbb\b/g, "barbell"],
  [/\bkb\b/g, "kettlebell"],
  [/\brdl\b/g, "romanian deadlift"],
  [/\bsldl\b/g, "stiff leg deadlift"],
  [/\bohp\b/g, "overhead press"],
  [/\bstiff legged\b/g, "stiff leg"],
  [/\bsingle legged\b|\bone leg(ged)?\b/g, "single leg"],
];
// Words that change the load, pace or kit but not how it's done. Dropped,
// a group at a time, when the full name has no guide of its own.
const DROP = [
  /\b(light|lighter|moderate|medium|heavy|heavier|weighted|slow|tempo|paused?|each side|per side|both side|easy|hard|warm up|working set|top set|back off)\b/g,
  /\b(dumbbell|barbell|kettlebell|cable|band|banded|machine|smith|plate|bodyweight|ez bar|ez|standing|seated|ring|trx|suspension|rope|landmine)\b/g,
  /\b(wide grip|close grip|narrow grip|neutral grip|overhand|underhand|alternating|alternate)\b/g,
];

const tidy = (k) => k.replace(/\s+/g, " ").trim();

/**
 * `{ focus, setup, cues, mistakes }` for an exercise name, or null. An
 * exact name gets its own focus line. Otherwise the name is loosened (the
 * part before a comma or bracket, short forms like RDL and DB expanded,
 * load and kit words dropped, then leading words dropped, so "Incline hammer
 * curl" finds "Hammer curl") and the family's cues are used without the
 * focus line, since that was written for a different version.
 */
export function guideFor(name) {
  const exact = INDEX.get(guideKey(name));
  if (exact) return exact;
  const raw = String(name || "");
  const tries = [];
  for (const base of [raw, raw.split(/[,(\[]/)[0]]) {
    let k = guideKey(base);
    for (const [re, to] of ALIASES) k = k.replace(re, to);
    k = tidy(k);
    tries.push(k);
    for (const re of DROP) {
      k = tidy(k.replace(re, " "));
      tries.push(k);
    }
  }
  for (let i = 0; i < tries.length; i++) {
    const hit = find(tries[i]);
    // Only a comma's worth dropped: still the same version, so its focus fits.
    if (hit) return guideKey(hit.name) === tries[i] && i === 0 ? hit : { ...hit, focus: null };
  }
  // Last go: drop leading words, keeping at least two ("Ring face pull").
  for (const t of [...new Set(tries)]) {
    const words = t.split(" ");
    for (let n = 1; words.length - n >= 2; n++) {
      const hit = find(words.slice(n).join(" "));
      if (hit) return { ...hit, focus: null };
    }
  }
  return null;
}

/** Every built-in guide, one per distinct name, for the cue library page. */
export function allGuides() {
  return [...INDEX.entries()].map(([key, g]) => ({ key, ...g }));
}
