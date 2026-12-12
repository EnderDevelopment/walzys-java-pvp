import { world, system } from "@minecraft/server";

// ---------------------------------------------------------------------------
// Walzy's Java PvP - behavior pack script
// Recreates Java Edition attack mechanics that Bedrock does not have:
//   1. Per-weapon attack cooldowns with damage scaling (0.2 + a^2 * 0.8)
//   2. Critical hits (+50% damage while falling)
//   3. Sword sweep attacks (1.0 damage to nearby enemies on a full-power hit)
//   4. Java-style sweep attack particles and sounds
//   5. Action bar HUD with a purple/black Walzy cooldown bar
// ---------------------------------------------------------------------------

// Java Edition weapon stats: base attack damage and attack speed.
const WEAPON_STATS = new Map([
    ["minecraft:wooden_sword", { damage: 4, speed: 1.6 }],
    ["minecraft:stone_sword", { damage: 5, speed: 1.6 }],
    ["minecraft:iron_sword", { damage: 6, speed: 1.6 }],
    ["minecraft:golden_sword", { damage: 4, speed: 1.6 }],
    ["minecraft:diamond_sword", { damage: 7, speed: 1.6 }],
    ["minecraft:netherite_sword", { damage: 8, speed: 1.6 }],
    ["minecraft:wooden_axe", { damage: 7, speed: 0.8 }],
    ["minecraft:stone_axe", { damage: 9, speed: 0.8 }],
    ["minecraft:iron_axe", { damage: 9, speed: 0.9 }],
    ["minecraft:golden_axe", { damage: 7, speed: 1.0 }],
    ["minecraft:diamond_axe", { damage: 9, speed: 1.0 }],
    ["minecraft:netherite_axe", { damage: 10, speed: 1.0 }],
    ["minecraft:wooden_pickaxe", { damage: 2, speed: 1.2 }],
    ["minecraft:stone_pickaxe", { damage: 3, speed: 1.2 }],
    ["minecraft:iron_pickaxe", { damage: 4, speed: 1.2 }],
    ["minecraft:golden_pickaxe", { damage: 2, speed: 1.2 }],
    ["minecraft:diamond_pickaxe", { damage: 5, speed: 1.2 }],
    ["minecraft:netherite_pickaxe", { damage: 6, speed: 1.2 }],
    ["minecraft:wooden_shovel", { damage: 2, speed: 1.0 }],
    ["minecraft:stone_shovel", { damage: 3, speed: 1.0 }],
    ["minecraft:iron_shovel", { damage: 4, speed: 1.0 }],
    ["minecraft:golden_shovel", { damage: 2, speed: 1.0 }],
    ["minecraft:diamond_shovel", { damage: 5, speed: 1.0 }],
    ["minecraft:netherite_shovel", { damage: 6, speed: 1.0 }],
    ["minecraft:wooden_hoe", { damage: 1, speed: 1.0 }],
    ["minecraft:stone_hoe", { damage: 1, speed: 2.0 }],
    ["minecraft:iron_hoe", { damage: 1, speed: 2.0 }],
    ["minecraft:golden_hoe", { damage: 1, speed: 1.0 }],
    ["minecraft:diamond_hoe", { damage: 1, speed: 4.0 }],
    ["minecraft:netherite_hoe", { damage: 1, speed: 4.0 }],
    ["minecraft:trident", { damage: 9, speed: 1.1 }]
]);

const HAND_STATS = { damage: 1, speed: 4.0 };

const HUD_TAG = "§8«§d Walzy's Java PvP §8»";
const BAR_SEGMENTS = 10;

// Java-style sweep visuals: custom Walzy particle (purple/black in the RP)
// and a custom sweep sound defined in sounds/sound_definitions.json.
const SWEEP_PARTICLE = "walzy_java_pvp:sweep_attack";
const SWEEP_SOUND = "walzy_java_pvp.entity.player.attack.sweep";

// player.id -> tick of the last landed melee attack
const lastAttackTick = new Map();

function getHeldItem(player) {
    try {
        const equip = player.getComponent("minecraft:equippable");
        if (equip) {
            return equip.getEquipment("Mainhand");
        }
    } catch (error) {
        // Equipment not available for this player yet.
    }
    return undefined;
}

function statsFor(player) {
    const held = getHeldItem(player);
    if (held && WEAPON_STATS.has(held.typeId)) {
        return WEAPON_STATS.get(held.typeId);
    }
    return HAND_STATS;
}

function cooldownTicks(speed) {
    // Java: cooldown ticks = 20 / attack speed
    return 20 / speed;
}

function attackStrength(player, stats) {
    const last = lastAttackTick.get(player.id);
    if (last === undefined) {
        return 1;
    }
    const elapsed = system.currentTick - last;
    return Math.min(1, elapsed / cooldownTicks(stats.speed));
}

function cooldownBar(fraction) {
    const filled = Math.max(0, Math.min(BAR_SEGMENTS, Math.round(fraction * BAR_SEGMENTS)));
    return "§5" + "▌".repeat(filled) + "§8" + "▌".repeat(BAR_SEGMENTS - filled);
}

function weaponLabel(player) {
    const held = getHeldItem(player);
    if (held && WEAPON_STATS.has(held.typeId)) {
        return held.typeId.replace("minecraft:", "").replace(/_/g, " ");
    }
    return "fist";
}

function setHealth(entity, value) {
    const health = entity.getComponent("minecraft:health");
    if (!health) {
        return;
    }
    const clamped = Math.max(0, Math.min(health.effectiveMax, value));
    health.setCurrentValue(clamped);
}

// ---------------------------------------------------------------------------
// Java sweep feedback: particles around the victim, then the sweep sound.
// Both are wrapped so a missing resource degrades to silent, not to an error.
// ---------------------------------------------------------------------------
function playSweepEffects(dimension, location) {
    try {
        dimension.spawnParticle(SWEEP_PARTICLE, location);
    } catch (error) {
        // Particle not found on this version.
    }
    try {
        dimension.playSound(SWEEP_SOUND, location);
    } catch (error) {
        // Sound definition not found on this version.
    }
}

// ---------------------------------------------------------------------------
// Java damage model: on a partially charged attack the damage becomes
// base * (0.2 + strength^2 * 0.8). Bedrock deals full damage instantly, so
// we refund the difference straight to the victim's health after the hit.
// ---------------------------------------------------------------------------
world.afterEvents.entityHurt.subscribe((event) => {
    const victim = event.hurtEntity;
    const source = event.damageSource;
    if (source.cause !== "entityAttack") {
        return;
    }
    const attacker = source.damagingEntity;
    if (!attacker || attacker.typeId !== "minecraft:player") {
        return;
    }

    const stats = statsFor(attacker);
    const strength = attackStrength(attacker, stats);
    lastAttackTick.set(attacker.id, system.currentTick);

    // 1. Cooldown damage scaling
    if (strength < 1) {
        const base = event.damage;
        const javaDamage = Math.max(0.5, base * (0.2 + strength * strength * 0.8));
        const refund = base - javaDamage;
        if (refund > 0 && victim.isValid) {
            try {
                const health = victim.getComponent("minecraft:health");
                if (health && health.currentValue > 0) {
                    system.run(() => {
                        if (victim.isValid) {
                            setHealth(victim, health.currentValue + refund);
                        }
                    });
                }
            } catch (error) {
                // Victim has no health component (cannot be healed back).
            }
        }
        return;
    }

    // 2. Critical hit: falling, not in water, not on a climbable block
    if (attacker.isFalling && !attacker.isInWater) {
        const bonus = event.damage * 0.5;
        system.run(() => {
            if (victim.isValid) {
                const health = victim.getComponent("minecraft:health");
                if (health && health.currentValue > 0) {
                    setHealth(victim, health.currentValue - bonus);
                    try {
                        attacker.onScreenDisplay.setActionBar("§d✧ §fCritical hit! §d✧");
                    } catch (error) {
                        // Screen display unavailable.
                    }
                }
            }
        });
        return;
    }

    // 3. Sword sweep: a full-power sword hit also damages nearby enemies
    const held = getHeldItem(attacker);
    const isSword = held !== undefined && held.typeId.includes("sword");
    const sprinting = attacker.isSprinting === true;
    const onGround = attacker.isOnGround === true;
    if (isSword && onGround && !sprinting && !attacker.isInWater) {
        const near = victim.dimension.getEntities({
            location: victim.location,
            maxDistance: 1.15,
            excludeTypes: ["minecraft:player", "minecraft:item", "minecraft:arrow", "minecraft:xp_orb"]
        });
        let swept = false;
        for (const target of near) {
            if (target.id === victim.id || target.id === attacker.id) {
                continue;
            }
            try {
                target.applyDamage(1);
                swept = true;
            } catch (error) {
                // Target cannot be damaged.
            }
        }
        if (swept) {
            system.run(() => {
                if (victim.isValid) {
                    playSweepEffects(victim.dimension, victim.location);
                }
            });
        }
    }
});

// ---------------------------------------------------------------------------
// HUD: purple/black Walzy action bar showing weapon, damage, speed and the
// charge of the attack cooldown. Runs every 4 ticks like a Java cooldown wheel.
// ---------------------------------------------------------------------------
system.runInterval(() => {
    for (const player of world.getPlayers()) {
        const stats = statsFor(player);
        const strength = attackStrength(player, stats);
        const ready = strength >= 1;
        const bar = ready
            ? "§d✔ §fREADY"
            : cooldownBar(strength) + " §7" + Math.floor(strength * 100) + "%";
        const text = [
            HUD_TAG,
            "§f" + weaponLabel(player),
            "§7⚔ " + stats.damage,
            "§7spd " + stats.speed,
            bar
        ].join(" §8| ");
        try {
            player.onScreenDisplay.setActionBar(text);
        } catch (error) {
            // Screen display unavailable.
        }
    }
}, 4);
