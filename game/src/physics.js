// The turkey itself: running, jumping, flapping, dashing, hiding, stumbling,
// and everything that can hurt it. Returns events for the main loop.
// v3: the dog Buster (dog.js), river streams, and the FEAST RUSH meter.
import { GAME, TURKEY, HAZARDS, POINTS, COMBO, FARMER, DOG, FEAST } from './config.js';
import { screenXOf, addParticles, addFloat } from './world.js';
import { farmerNoticesDive } from './farmer.js';
import { updateDog } from './dog.js';

export function createTurkey() {
  return {
    y: 0, // px above the ground
    vy: 0,
    grounded: true,
    flaps: 0,
    hidden: false,
    hideT: 0,
    dashT: 0,
    dashCd: 0,
    stamina: TURKEY.staminaMax,
    stumbleT: 0,
    invulnT: 0,
    squash: 0, // landing squash, 0..1
    runPhase: 0,
    shield: false,
    inMud: false,
  };
}

function nearestHaystack(G) {
  let best = null;
  for (const o of G.world.obstacles) {
    if (o.kind !== 'haystack') continue;
    const dd = Math.abs(o.dist - G.distance);
    if (dd < HAZARDS.haystack.w / 2 + 1.2 && (!best || dd < best.dd)) best = { o, dd };
  }
  return best;
}

export function updateTurkey(G, dt, input) {
  const t = G.turkey;
  const events = { hit: null, caught: false, escaped: false, hide: false, emerge: false, dashed: false, barked: false };

  // Timers.
  if (t.invulnT > 0) t.invulnT -= dt;
  if (t.stumbleT > 0) t.stumbleT -= dt;
  if (t.dashCd > 0) t.dashCd -= dt;
  if (t.squash > 0) t.squash = Math.max(0, t.squash - dt * 4);
  if (G.feastT > 0) G.feastT -= dt;

  // Buster runs his own AI every frame, hidden or not.
  const dogEvents = updateDog(G, dt);
  if (dogEvents.barked) {
    events.barked = true;
    // The farmer hears the bark and hurries up behind you.
    G.gap = Math.max(1.5, G.gap - DOG.barkGapClose);
  }

  // --- hiding ------------------------------------------------------------
  if (input.consumeHide()) {
    if (!t.hidden) {
      const near = nearestHaystack(G);
      if (near && t.grounded) {
        t.hidden = true;
        t.hideT = 0;
        events.hide = true;
        farmerNoticesDive(G);
      }
    } else {
      events.emerge = true; // pop out on demand
      t.hidden = false;
    }
  }
  if (t.hidden) {
    t.hideT += dt;
    // Popping out with jump or dash is the escape from a search.
    if (input.consumeJump() || input.consumeDash()) {
      events.emerge = true;
      t.hidden = false;
      t.dashT = TURKEY.dashTime;
      t.stamina = Math.min(TURKEY.staminaMax, t.stamina + 10);
    }
    if (events.emerge) {
      G.score += POINTS.sneak;
      addFloat(G, GAME.turkeyX, GAME.groundY - 150, `SNEAKY! +${POINTS.sneak}`, '#9ad65a', 24);
    }
    return events; // hidden: no running, no jumping, no collisions
  }

  // --- speed: sprint / ease / dash ---------------------------------------
  let speed = G.stageDef.baseSpeed;
  if (input.right) {
    speed *= TURKEY.sprintFactor;
    t.stamina = Math.max(0, t.stamina - TURKEY.staminaSprintDrain * dt);
  } else if (input.left) {
    speed *= TURKEY.easeFactor;
    t.stamina = Math.min(TURKEY.staminaMax, t.stamina + (TURKEY.staminaRegen + TURKEY.staminaEaseBonus) * dt);
  } else {
    t.stamina = Math.min(TURKEY.staminaMax, t.stamina + TURKEY.staminaRegen * dt);
  }
  if (t.dashT > 0) {
    t.dashT -= dt;
    speed += TURKEY.dashBoost;
    // A trail of loose feathers while dashing.
    if (G.rng() < 0.6) {
      addParticles(G, GAME.turkeyX - 24, GAME.groundY - t.y - 30, 1, '#fff2cf', 60, 60, 4);
    }
  }
  if (t.stumbleT > 0) speed *= 0.45;
  if (t.inMud) speed *= HAZARDS.mud.slow;
  G.speed = speed;

  if (input.consumeDash() && t.dashCd <= 0 && t.stamina >= TURKEY.dashCost && t.stumbleT <= 0) {
    t.dashT = TURKEY.dashTime;
    t.dashCd = 0.9;
    t.stamina -= TURKEY.dashCost;
    events.dashed = true;
    G.audio.dash();
    addParticles(G, GAME.turkeyX - 20, GAME.groundY - 8, 10, '#d8c49a', 160, 300, 4);
  }

  // --- jump / flap --------------------------------------------------------
  if (input.consumeJump()) {
    if (t.grounded) {
      t.vy = TURKEY.jumpVelocity;
      t.grounded = false;
      t.flaps = 1;
      t.squash = -0.25; // stretch on take-off
      G.audio.jump();
      addParticles(G, GAME.turkeyX, GAME.groundY - 4, 6, '#d8c49a', 120, 300, 4);
    } else if (t.flaps > 0) {
      t.flaps = 0;
      t.vy = TURKEY.flapVelocity;
      G.audio.flap();
      addParticles(G, GAME.turkeyX, GAME.groundY - t.y - 10, 8, '#fff2cf', 140, 60, 4);
    }
  }

  // --- vertical physics ---------------------------------------------------
  if (!t.grounded) {
    t.vy -= TURKEY.gravity * dt;
    if (t.vy < -TURKEY.maxFall) t.vy = -TURKEY.maxFall;
    t.y += t.vy * dt;
    if (t.y <= 0) {
      t.y = 0;
      t.vy = 0;
      t.grounded = true;
      t.squash = 0.3;
      addParticles(G, GAME.turkeyX, GAME.groundY - 4, 5, '#d8c49a', 100, 300, 3);
    }
  }
  t.runPhase += dt * (8 + G.speed);

  // --- advance ------------------------------------------------------------
  G.distance += G.speed * dt;
  const feastMult = G.feastT > 0 ? FEAST.rushMultiplier : 1;
  G.score += G.speed * dt * POINTS.perMetre * feastMult;

  // --- mud ----------------------------------------------------------------
  t.inMud = false;
  for (const o of G.world.obstacles) {
    if (o.kind !== 'mud') continue;
    if (Math.abs(o.dist - G.distance) < o.w / 2 && t.grounded) t.inMud = true;
  }

  // --- pickups ------------------------------------------------------------
  for (const p of G.world.pickups) {
    if (p.taken) continue;
    const dx = Math.abs(p.dist - G.distance);
    const dy = Math.abs(p.y - t.y);
    if (dx < 1.3 && dy < 48) {
      p.taken = true;
      collectPickup(G, p);
    }
  }

  // --- obstacle collisions -------------------------------------------------
  if (t.invulnT <= 0) {
    for (const o of G.world.obstacles) {
      if (o.kind === 'haystack' || o.kind === 'mud') continue;
      const dx = Math.abs(o.dist - G.distance);
      if (dx > o.w / 2 + 0.9) continue;
      // A bursting oven's flames reach higher than the oven itself.
      const effH = o.kind === 'oven' && o.phase === 'burst' ? o.h + 44 : o.h;
      if (t.y > effH - 6) continue; // cleared it in the air
      events.hit = { kind: o.kind === 'oven' && o.phase === 'burst' ? 'fire' : o.kind, at: o.dist };
      break;
    }
  }

  // --- thrown knives -------------------------------------------------------
  if (t.invulnT <= 0) {
    for (const k of G.world.thrown) {
      const dx = Math.abs(k.x - GAME.turkeyX);
      const dy = Math.abs(k.y - (GAME.groundY - t.y - 34));
      if (dx < 34 && dy < 40) {
        events.hit = { kind: 'knife', at: G.distance };
        k.x = GAME.width + 999; // spent
        break;
      }
    }
  }

  // --- falling knives -------------------------------------------------------
  if (t.invulnT <= 0) {
    for (const k of G.world.falling) {
      if (k.stuck > 0) continue;
      const dx = Math.abs(k.dist - G.distance);
      if (dx < 0.9 && k.y > GAME.groundY - 90 && t.y < 46) {
        events.hit = { kind: 'knife', at: G.distance };
        k.stuck = 1.6;
        k.y = GAME.groundY - 6;
        break;
      }
    }
  }

  // --- rolling pumpkins -----------------------------------------------------
  if (t.invulnT <= 0) {
    for (const p of G.world.pumpkins) {
      const dx = Math.abs(p.dist - G.distance);
      if (dx < 1.3 && t.y < HAZARDS.pumpkin.h - 4) {
        events.hit = { kind: 'pumpkin', at: G.distance };
        p.dist = -999;
        break;
      }
    }
  }

  // --- river streams (stage 4): grounded in the water is a soaking hit ----
  if (t.invulnT <= 0) {
    for (const o of G.world.obstacles) {
      if (o.kind !== 'stream') continue;
      if (Math.abs(o.dist - G.distance) < o.w / 2 && t.grounded) {
        events.hit = { kind: 'splash', at: G.distance };
        break;
      }
    }
  }

  // --- Buster the dog: a lunging dog bites if he reaches you on the ground -
  if (t.invulnT <= 0 && G.dog.active && G.dog.state === 'lunge' && G.dog.gap <= 0.9 && t.y < DOG.bodyH - 4) {
    events.hit = { kind: 'dog', at: G.distance };
    G.dog.state = 'tired';
    G.dog.stateT = 0;
  }

  if (events.hit) applyHit(G, events.hit);

  // --- caught / escaped -----------------------------------------------------
  if (G.hearts <= 0) events.caught = true;
  if (G.gap <= FARMER.catchGap) events.caught = true;
  if (G.distance >= GAME.goalDistance) events.escaped = true;

  return events;
}

function collectPickup(G, p) {
  const t = G.turkey;
  // Combo: pickups chained inside the window multiply the points.
  if (G.comboTimer > 0) G.combo = Math.min(COMBO.max, G.combo + 1);
  else G.combo = 1;
  G.comboTimer = COMBO.window;
  const mult = G.combo * (G.feastT > 0 ? FEAST.rushMultiplier : 1);
  if (p.kind === 'corn') {
    G.score += POINTS.corn * mult;
    G.corn++;
    G.audio.corn(mult);
    addFloat(G, GAME.turkeyX + 10, GAME.groundY - t.y - 90, `+${POINTS.corn * mult}`, '#ffd27a', 20);
    addParticles(G, GAME.turkeyX, GAME.groundY - t.y - 40, 6, '#ffd27a', 120, 100, 4);
  } else if (p.kind === 'feather') {
    t.stamina = Math.min(TURKEY.staminaMax, t.stamina + 50);
    G.score += POINTS.feather * mult;
    G.audio.feather();
    addFloat(G, GAME.turkeyX + 10, GAME.groundY - t.y - 90, 'FEATHER! +stamina', '#bfe8ff', 20);
  } else if (p.kind === 'pie') {
    if (G.hearts < TURKEY.maxHearts) G.hearts++;
    G.score += POINTS.pie * mult;
    G.audio.pie();
    addFloat(G, GAME.turkeyX + 10, GAME.groundY - t.y - 90, `PIE! +${POINTS.pie * mult}`, '#ff9a7a', 20);
  } else if (p.kind === 'wishbone') {
    t.shield = true;
    G.score += POINTS.wishbone * mult;
    G.audio.wishbone();
    addFloat(G, GAME.turkeyX + 10, GAME.groundY - t.y - 110, `WISHBONE! SHIELD +${POINTS.wishbone * mult}`, '#ffe9a8', 22);
  } else if (p.kind === 'cranberry') {
    G.score += POINTS.cranberry * mult;
    G.cranberries++;
    G.audio.cranberry();
    addParticles(G, GAME.turkeyX, GAME.groundY - t.y - 40, 8, '#d23c5e', 140, 120, 4);
    if (G.cranberries >= FEAST.cranberriesNeeded) {
      G.cranberries = 0;
      G.feastT = FEAST.rushTime;
      G.feasts++;
      G.audio.feast();
      addFloat(G, GAME.turkeyX + 10, GAME.groundY - t.y - 120, 'FEAST RUSH! x2 POINTS!', '#ff5a7a', 26);
      addParticles(G, GAME.turkeyX, GAME.groundY - t.y - 60, 22, '#ff5a7a', 240, 120, 5);
    } else {
      addFloat(G, GAME.turkeyX + 10, GAME.groundY - t.y - 90, `CRANBERRY ${G.cranberries}/${FEAST.cranberriesNeeded} +${POINTS.cranberry * mult}`, '#ff8aa8', 20);
    }
  }
}

function applyHit(G, hit) {
  const t = G.turkey;
  if (t.shield) {
    t.shield = false;
    t.invulnT = TURKEY.invulnTime;
    G.audio.hurt();
    addFloat(G, GAME.turkeyX, GAME.groundY - 160, 'SHIELD SAVED YOU!', '#ffe9a8', 22);
    addParticles(G, GAME.turkeyX, GAME.groundY - t.y - 40, 14, '#ffe9a8', 200, 200, 5);
    return;
  }
  G.hearts--;
  G.combo = 1;
  G.comboTimer = 0;
  t.invulnT = TURKEY.invulnTime;
  t.stumbleT = TURKEY.stumbleTime;
  G.gap = Math.max(1.5, G.gap - (hit.kind === 'knife' ? 6 : 8));
  G.shake = 0.5;
  G.audio.hurt();
  G.audio.stumble();
  if (hit.kind === 'splash') G.audio.splash();
  addParticles(G, GAME.turkeyX, GAME.groundY - t.y - 40, 16, '#ff6a5a', 220, 300, 5);
  addParticles(G, GAME.turkeyX, GAME.groundY - t.y - 40, 8, '#ffffff', 160, 100, 4);
  addFloat(G, GAME.turkeyX, GAME.groundY - 150, hit.kind === 'fire' ? 'BURNED!' : hit.kind === 'knife' ? 'SLICED!' : hit.kind === 'splash' ? 'SPLASHED!' : hit.kind === 'dog' ? 'BITTEN!' : 'OUCH!', '#ff6a5a', 26);
}
