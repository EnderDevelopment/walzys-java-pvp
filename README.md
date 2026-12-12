# Walzy's Java PvP – Java Style PvP Add-on for Minecraft Bedrock Edition

Walzy's Java PvP is a Minecraft Bedrock Edition add-on – a behavior pack plus a resource pack, shipped together as one .mcaddon file – that recreates the Java Edition PvP combat system on Bedrock: per-weapon attack cooldowns with Java attack speeds, Java damage scaling for partially charged hits, Java weapon damage values, critical hits while falling, the sword sweep attack, and a purple and black Walzy action bar HUD that shows the live attack charge. The mechanics are implemented with the official Bedrock script API, so no external mods and no client changes are needed, and it works in single-player worlds and in multiplayer worlds because every player's cooldown is tracked separately.

## What it implements

- **Attack cooldowns** – every weapon uses its Java Edition attack speed (swords 1.6, axes 0.8–1.0, pickaxes 1.2, shovels 1.0, hoes up to 4.0, trident 1.1, fist 4.0). Attacks can no longer be spammed; a partially charged hit deals scaled damage.
- **Java damage scaling** – a charged attack deals base damage × (0.2 + charge² × 0.8), the same formula Java Edition uses; a fully charged attack deals the intended damage.
- **Java weapon damage values** – all swords, axes, pickaxes, shovels, hoes and the trident use their Java base attack damage (wooden sword 4 up to netherite axe 10, trident 9, fist 1).
- **Critical hits** – +50% damage when striking while falling, announced on the HUD.
- **Sword sweep** – a fully charged sword hit on the ground deals 1.0 extra damage to mobs within 1.15 blocks of the target, with sweep feedback effects.
- **HUD** – a purple/black action bar with a 10-segment cooldown bar, charge percentage, weapon name, damage and attack speed, refreshed 5 times per second, and a READY marker when fully charged.

## Install

1. Get the packaged .mcaddon file (build it from the two pack folders or download a packaged release).
2. Open the file on a device with Minecraft Bedrock Edition; Minecraft imports the behavior pack and the resource pack automatically.
3. Create or edit a world and open its behavior pack and resource pack settings.
4. Activate both "Walzy's Java PvP" packs for the world and start it.

## Use

1. Enter the world with both packs active – no further configuration is needed.
2. Hold any sword, axe, pickaxe, shovel, hoe or the trident; the HUD appears immediately and shows the current attack charge.
3. Wait for the bar to reach 100% / "READY" before attacking so every hit deals full damage, exactly like timing attacks in Java Edition.
4. Strike while falling onto a target to land a critical hit (+50% damage).
5. Use a fully charged sword hit on the ground to trigger the sweep against surrounding mobs.
6. On multiplayer worlds every player has an independent cooldown state.

## Honest limits

- Shields keep vanilla Bedrock behavior; the Java-style shield disable is not simulated.
- Knockback stays vanilla Bedrock; Java knockback, Knockback enchantment bonuses and sprint-hit knockback resets are not simulated.
- Damage scaling is applied by giving the cooldown difference back to the victim's health after Bedrock applies its full hit; armor and shields still reduce damage like vanilla Bedrock.
- The HUD is drawn through the script action bar, so it needs no texture files; the resource pack provides styling slots and hand-made PNG textures for graphical HUD art can be added to it.
- The sweep affects mobs, not other players.

---

More Minecraft Bedrock add-on projects by EnderDevelopment: https://github.com/EnderDevelopment

Project page: https://dash.enderdevelopment.com/community/3d68459a-f0bd-40e9-85c1-c531265c6e5a?utm_source=github&utm_medium=readme&utm_campaign=auto_publish&utm_content=3d68459a-f0bd-40e9-85c1-c531265c6e5a
