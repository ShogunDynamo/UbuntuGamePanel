const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

// Calculate qi requirement for level using exponential formula (similar to Black Desert Online)
function calculateQiRequirement(level) {
    if (level <= 10) return 100 + (level * 50);  // Early levels: 150-600
    if (level <= 30) return Math.floor(500 + Math.pow(level - 10, 2.2) * 25);  // Mid levels: exponential growth
    if (level <= 100) return Math.floor(Math.pow(level - 29, 2.8) * 100);  // High levels: steep exponential
    if (level <= 500) return Math.floor(Math.pow(level - 99, 3.2) * 1000);  // Divine levels: extreme growth
    return Math.floor(Math.pow(level - 499, 3.8) * 50000);  // Ultimate levels: astronomical requirements
}

// Calculate max qi capacity based on level
function calculateMaxQi(level) {
    const baseQi = 100;
    const qiPerLevel = 50 + Math.floor(level / 10) * 25;  // Scaling qi capacity
    return baseQi + (level * qiPerLevel);
}

// Apotheosis Cultivation Realms (Authentic from manga) with qi requirements
const APOTHEOSIS_REALMS = {
    1: { name: 'Innate Realm', maxLevel: 10, qiCost: calculateQiRequirement, stoneReward: 1, healthBonus: 100, description: 'Gang Energy flows through meridians' },
    11: { name: 'Spirit Illumination', maxLevel: 20, qiCost: calculateQiRequirement, stoneReward: 2, healthBonus: 200, description: 'Control over genuine and gang energy' },
    21: { name: 'Spirit Core', maxLevel: 30, qiCost: calculateQiRequirement, stoneReward: 5, healthBonus: 400, description: 'Laws of the World up to 2nd layer' },
    31: { name: 'Void Tribulation', maxLevel: 40, qiCost: calculateQiRequirement, stoneReward: 10, healthBonus: 800, description: 'Laws up to 3rd layer, transcended being' },
    41: { name: 'Life and Death', maxLevel: 50, qiCost: calculateQiRequirement, stoneReward: 20, healthBonus: 1600, description: 'Understanding of life and death cycle' },
    51: { name: 'Divine Sea', maxLevel: 60, qiCost: calculateQiRequirement, stoneReward: 50, healthBonus: 3200, description: 'Divine consciousness awakening' },
    61: { name: 'Divine Extremity', maxLevel: 70, qiCost: calculateQiRequirement, stoneReward: 100, healthBonus: 6400, description: 'Peak of divine understanding' },
    71: { name: 'Divine Transformation', maxLevel: 80, qiCost: calculateQiRequirement, stoneReward: 200, healthBonus: 12800, description: 'Body becomes divine vessel' },
    81: { name: 'World Lord', maxLevel: 90, qiCost: calculateQiRequirement, stoneReward: 500, healthBonus: 25600, description: 'Ruler of worlds' },
    91: { name: 'Heavenly Venerable', maxLevel: 100, qiCost: calculateQiRequirement, stoneReward: 1000, healthBonus: 51200, description: 'Venerated by the heavens' },
    101: { name: 'True God', maxLevel: 150, qiCost: calculateQiRequirement, stoneReward: 2000, healthBonus: 102400, description: 'Ascended to true godhood' },
    151: { name: 'Saint', maxLevel: 200, qiCost: calculateQiRequirement, stoneReward: 5000, healthBonus: 204800, description: 'Sacred being of immense power' },
    201: { name: 'Paramita', maxLevel: 300, qiCost: calculateQiRequirement, stoneReward: 10000, healthBonus: 409600, description: 'Beyond mortal comprehension' },
    301: { name: 'Immortal', maxLevel: 500, qiCost: calculateQiRequirement, stoneReward: 25000, healthBonus: 819200, description: 'Eternal existence achieved' },
    501: { name: 'Origin', maxLevel: 750, qiCost: calculateQiRequirement, stoneReward: 50000, healthBonus: 1638400, description: 'Source of all creation' },
    751: { name: 'Chaos Ancient God', maxLevel: 1000, qiCost: calculateQiRequirement, stoneReward: 100000, healthBonus: 3276800, description: 'Ancient being from primordial chaos' },
    1001: { name: 'Source', maxLevel: 1500, qiCost: calculateQiRequirement, stoneReward: 250000, healthBonus: 6553600, description: 'The fundamental source' },
    1501: { name: 'Ultimate Lord', maxLevel: 2000, qiCost: calculateQiRequirement, stoneReward: 500000, healthBonus: 13107200, description: 'Ultimate sovereign' },
    2001: { name: 'Absolute God', maxLevel: 3000, qiCost: calculateQiRequirement, stoneReward: 1000000, healthBonus: 26214400, description: 'Absolute divine being' },
    3001: { name: 'World Master', maxLevel: 9999, qiCost: calculateQiRequirement, stoneReward: 2000000, healthBonus: 52428800, description: 'Master of all worlds and realities' }
};

// Weapon Tiers from Apotheosis
const WEAPON_TIERS = {
    'Huang': { 
        name: 'Yellow Grade', color: 0xFFD700, power: 1, 
        description: 'Basic mortal weapons',
        challenge: 'None - Starting weapon',
        unlocked: true
    },
    'Xuan': { 
        name: 'Black Grade', color: 0x2F2F2F, power: 2, 
        description: 'Mysterious grade weapons',
        challenge: 'Complete 10 successful missions',
        requirement: { missions: 10 }
    },
    'Ling': { 
        name: 'Spirit Grade', color: 0x9932CC, power: 5, 
        description: 'Soul infused weapons',
        challenge: 'Reach Spirit Core realm (Level 21)',
        requirement: { level: 21 }
    },
    'Xian': { 
        name: 'Immortal Grade', color: 0x00CED1, power: 10, 
        description: 'Heavenly tier weapons',
        challenge: 'Defeat the Heavenly Tribulation Trial',
        requirement: { level: 41, trial: 'heavenly_tribulation' }
    },
    'Sheng': { 
        name: 'Saint Grade', color: 0xFFFFFF, power: 25, 
        description: 'Holy relics of immense power',
        challenge: 'Complete the Sacred Temple Trial',
        requirement: { level: 101, trial: 'sacred_temple', stones: 10000 }
    },
    'Shen': { 
        name: 'Divine Grade', color: 0xFF6347, power: 50, 
        description: 'Divine artifacts',
        challenge: 'Survive the Divine Ascension Trial',
        requirement: { level: 201, trial: 'divine_ascension', qi: 100000 }
    },
    'Supreme': { 
        name: 'Supreme Divine', color: 0xFF1493, power: 100, 
        description: 'Ultimate divine weapons',
        challenge: 'Conquer the Chaos Void Trial',
        requirement: { level: 501, trial: 'chaos_void', missions: 100 }
    },
    'Primordial': { 
        name: 'Primordial Chaos', color: 0x8A2BE2, power: 250, 
        description: 'Weapons from primordial chaos',
        challenge: 'Master the Origin Trial - Ultimate Test',
        requirement: { level: 1001, trial: 'origin_mastery', root_grade: 'Chaos' }
    }
};

// Cultivation Styles
const CULTIVATION_STYLES = {
    'Body': { 
        name: 'Body Cultivation', 
        description: 'Strengthening physical body with spiritual energy',
        healthMultiplier: 2.0,
        qiEfficiency: 0.8,
        specialAbility: 'Physical Invincibility'
    },
    'Mind': { 
        name: 'Mental Cultivation', 
        description: 'Comprehending the Dao and natural laws',
        healthMultiplier: 1.2,
        qiEfficiency: 1.5,
        specialAbility: 'Dao Understanding'
    },
    'Qi': { 
        name: 'Spiritual Energy Cultivation', 
        description: 'Gathering and refining vital spiritual energy',
        healthMultiplier: 1.0,
        qiEfficiency: 1.0,
        specialAbility: 'Energy Mastery'
    },
    'Sword': { 
        name: 'Sword Cultivation', 
        description: 'Dedicated path of the sword with Sword Intent',
        healthMultiplier: 1.3,
        qiEfficiency: 1.2,
        specialAbility: 'Sword Intent Manifestation'
    }
};

function getCurrentRealm(level) {
    const realmKeys = Object.keys(APOTHEOSIS_REALMS).map(Number).sort((a, b) => b - a);
    for (const key of realmKeys) {
        if (level >= key) {
            return APOTHEOSIS_REALMS[key];
        }
    }
    return APOTHEOSIS_REALMS[1];
}

// Calculate total strength in catties (power level)
function calculateCatties(user) {
    const level = user.cultivation_level || 1;
    const weaponTier = WEAPON_TIERS[user.weapon_tier || 'Huang'];
    const style = CULTIVATION_STYLES[user.cultivation_style || 'Qi'];
    const rootGrade = user.root_grade || 'Mortal';
    const health = user.health_points || 1000;
    const maxHealth = user.max_health || 1000;
    
    // Base power from cultivation level (exponential scaling)
    let basePower = Math.pow(level, 2.5) * 100;
    
    // Weapon multiplier
    basePower *= weaponTier.power;
    
    // Cultivation style multiplier
    basePower *= style.qiEfficiency;
    
    // Root grade bonus
    const rootBonuses = {
        'Mortal': 1.0,
        'Earth': 1.2,
        'Heaven': 1.5,
        'Divine': 2.0,
        'Chaos': 3.0,
        'Supreme': 5.0
    };
    basePower *= (rootBonuses[rootGrade] || 1.0);
    
    // Health factor (reduced power when injured)
    const healthRatio = health / maxHealth;
    basePower *= (0.5 + (healthRatio * 0.5)); // 50% to 100% power based on health
    
    // Mission experience bonus
    const missions = user.missions_completed || 0;
    const missionBonus = 1 + (missions * 0.01); // 1% per mission
    basePower *= missionBonus;
    
    // Convert to catties (1 catty ≈ 0.5 kg, used as power unit)
    const catties = Math.floor(basePower);
    
    return catties;
}

// Get strength description based on catties
function getStrengthDescription(catties) {
    if (catties < 1000) return "Mortal Strength";
    if (catties < 10000) return "Enhanced Mortal";
    if (catties < 100000) return "Superhuman Power";
    if (catties < 1000000) return "Spirit Warrior";
    if (catties < 10000000) return "Mountain Crusher";
    if (catties < 100000000) return "Earth Shaker";
    if (catties < 1000000000) return "Heaven Piercer";
    if (catties < 10000000000) return "World Destroyer";
    if (catties < 100000000000) return "Galaxy Breaker";
    return "Universe Splitter";
}

async function handleCultivateCommand(message, db) {
    const userId = message.author.id;
    
    db.get(`SELECT * FROM cultivation_users WHERE user_id = ?`, [userId], async (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return message.reply('❌ Database error occurred!');
        }
        
        if (!user) {
            // Initialize new cultivator
            db.run(`INSERT INTO cultivation_users (user_id) VALUES (?)`, [userId], function(err) {
                if (err) {
                    console.error('Insert error:', err);
                    return message.reply('❌ Failed to initialize cultivation data!');
                }
                // Retry with default values
                handleCultivateCommand(message, db);
            });
            return;
        }
        
        const currentRealm = getCurrentRealm(user.cultivation_level);
        const now = Date.now();
        const lastCultivation = new Date(user.last_cultivation).getTime();
        const cooldown = 900000; // 15 minutes
        
        // Calculate required qi for breakthrough
        const requiredQi = calculateQiRequirement(user.cultivation_level + 1);
        const currentMaxQi = calculateMaxQi(user.cultivation_level);
        
        // Check if user has excess qi (can bypass cooldown for small breakthroughs)
        const hasExcessQi = user.qi_points > currentMaxQi;
        const nextRealm = getCurrentRealm(user.cultivation_level + 1);
        const isAtRealmBoundary = (user.cultivation_level + 1) > currentRealm.maxLevel;
        
        // Apply cooldown only if no excess qi available for small breakthrough
        if (lastCultivation && (now - lastCultivation) < cooldown && (!hasExcessQi || isAtRealmBoundary)) {
            const timeLeft = Math.ceil((cooldown - (now - lastCultivation)) / 60000);
            return message.reply(`⏰ You must wait ${timeLeft} more minutes before cultivating again!`);
        }
        
        if (user.qi_points < Math.min(requiredQi * 0.1, 100)) {
            return message.reply(`💧 You need at least ${Math.min(requiredQi * 0.1, 100)} Qi points to cultivate! Current: ${user.qi_points}/${currentMaxQi}`);
        }
        
        // Cultivation attempt with manhwa-style encounters
        const cultivationRoll = Math.random();
        const qiUsed = Math.min(user.qi_points, Math.min(requiredQi * 0.1, 100));
        
        // Check if player has enough qi for breakthrough
        const canBreakthrough = user.qi_points >= requiredQi;
        
        // Determine cultivation outcome
        let encounterType = 'normal';
        let success = cultivationRoll > 0.3; // Base 70% success
        
        // Fortuitous encounters (manhwa style)
        if (cultivationRoll < 0.001) { // 0.1% - Divine Enlightenment
            encounterType = 'divine_enlightenment';
            success = true;
        } else if (cultivationRoll < 0.005) { // 0.4% - Ancient Inheritance
            encounterType = 'ancient_inheritance';
            success = true;
        } else if (cultivationRoll < 0.015) { // 1.0% - Spiritual Encounter
            encounterType = 'spiritual_encounter';
            success = true;
        } else if (cultivationRoll < 0.05) { // 3.5% - Fortunate Insight
            encounterType = 'fortunate_insight';
            success = true;
        } else if (cultivationRoll < 0.1) { // 5% - Qi Surge
            encounterType = 'qi_surge';
            success = true;
        }

        if (success) {
            let expGained = Math.floor(Math.random() * 10) + 5;
            let qiGained = Math.floor(qiUsed * 0.5) + Math.floor(Math.random() * 20) + 10;  // Gain qi on success!
            let stonesGained = 0;
            let specialReward = null;
            let encounterMessage = '';
            let levelUp = false;
            let smallBreakthrough = false;
            
            // Apply encounter bonuses
            switch (encounterType) {
                case 'divine_enlightenment':
                    expGained *= 10;
                    qiGained *= 5;
                    stonesGained = 100;
                    specialReward = 'Divine comprehension flooded your mind!';
                    encounterMessage = '✨ **DIVINE ENLIGHTENMENT** ✨\n*The heavens themselves opened before you, revealing profound truths of the dao!*';
                    break;
                case 'ancient_inheritance':
                    expGained *= 5;
                    qiGained *= 3;
                    stonesGained = 50;
                    specialReward = 'You discovered an ancient cultivation technique!';
                    encounterMessage = '🏛️ **ANCIENT INHERITANCE** 🏛️\n*You stumbled upon the tomb of an ancient cultivator and inherited their legacy!*';
                    break;
                case 'spiritual_encounter':
                    expGained *= 3;
                    qiGained *= 2;
                    stonesGained = 25;
                    specialReward = 'A spiritual beast shared its wisdom!';
                    encounterMessage = '🦋 **SPIRITUAL ENCOUNTER** 🦋\n*A mysterious spiritual creature appeared and granted you its blessing!*';
                    break;
                case 'fortunate_insight':
                    expGained *= 2;
                    qiGained = Math.floor(qiGained * 1.5);
                    stonesGained = 10;
                    specialReward = 'You gained sudden insight into cultivation!';
                    encounterMessage = '💡 **FORTUNATE INSIGHT** 💡\n*A flash of inspiration illuminated your path forward!*';
                    break;
                case 'qi_surge':
                    expGained = Math.floor(expGained * 1.5);
                    qiGained *= 3;  // Triple qi gain!
                    stonesGained = 5;
                    specialReward = 'Your qi surged with unusual power!';
                    encounterMessage = '⚡ **QI SURGE** ⚡\n*Your cultivation session was blessed with abundant spiritual energy!*';
                    break;
                default:
                    // Normal success - random stone chance
                    const stoneChance = Math.random();
                    if (stoneChance < 0.1) stonesGained = 3;
                    else if (stoneChance < 0.3) stonesGained = 1;
                    if (!levelUp) encounterMessage = '*You steadily absorb spiritual energy from the surrounding heaven and earth...*';
                    break;
            }
            
            // Calculate new qi after cultivation
            let potentialQi = user.qi_points - qiUsed + qiGained;
            let newLevel = user.cultivation_level;
            
            // Check for breakthrough logic (considering realm suppression)
            const currentLevelMaxQi = calculateMaxQi(user.cultivation_level);
            const nextRealm = getCurrentRealm(user.cultivation_level + 1);
            const isAtRealmBoundary = (user.cultivation_level + 1) > currentRealm.maxLevel;
            const isRealmSuppressed = user.realm_suppression === 1;
            
            if (!isRealmSuppressed && potentialQi > currentLevelMaxQi && !isAtRealmBoundary) {
                // Check for potential multi-breakthrough first
                let levelsToSkip = 1;
                let totalQiNeeded = calculateQiRequirement(user.cultivation_level + 1);
                
                // Calculate how many levels they could potentially skip
                while (!isAtRealmBoundary && levelsToSkip < 5) { // Max 5 levels
                    const nextLevelQiReq = calculateQiRequirement(user.cultivation_level + levelsToSkip + 1);
                    totalQiNeeded += nextLevelQiReq;
                    
                    // Check if they have enough qi for the next level too
                    const checkLevel = user.cultivation_level + levelsToSkip + 1;
                    const checkRealm = getCurrentRealm(checkLevel);
                    const wouldBeAtBoundary = checkLevel > checkRealm.maxLevel;
                    
                    if (potentialQi >= totalQiNeeded && !wouldBeAtBoundary) {
                        levelsToSkip++;
                    } else {
                        break;
                    }
                }
                
                // Multi-breakthrough attempt (need 1.5x qi and 20% chance)
                if (levelsToSkip > 1 && potentialQi >= totalQiNeeded * 1.5) {
                    const multiBreakthroughChance = Math.random();
                    if (multiBreakthroughChance < 0.2) { // 20% chance
                        // SUCCESS: Multi-level breakthrough!
                        smallBreakthrough = true;
                        newLevel = user.cultivation_level + levelsToSkip;
                        encounterMessage = `🚀 **MULTI-BREAKTHROUGH!** 🚀\n*Your accumulated qi erupted, skipping ${levelsToSkip} levels at once!*\n*Your profound foundation has paid off!*\n\n`;
                        stonesGained += levelsToSkip * 5; // Bonus stones for multi-breakthrough
                    } else {
                        // FAILED: Normal single breakthrough
                        smallBreakthrough = true;
                        newLevel = user.cultivation_level + 1;
                        encounterMessage = '⬆️ **SMALL BREAKTHROUGH!** ⬆️\n*Your qi cultivation has naturally advanced to the next level!*\n*The accumulated qi wasn\'t quite enough for a multi-breakthrough...*\n\n';
                    }
                } else {
                    // Normal single breakthrough
                    smallBreakthrough = true;
                    newLevel = user.cultivation_level + 1;
                    encounterMessage = '⬆️ **SMALL BREAKTHROUGH!** ⬆️\n*Your qi cultivation has naturally advanced to the next level!*\n\n';
                }
            } else if (!isRealmSuppressed && potentialQi > currentLevelMaxQi && isAtRealmBoundary) {
                // Reached realm boundary - cap qi and require manual breakthrough
                potentialQi = currentLevelMaxQi;
                encounterMessage += '🚫 **REALM BOUNDARY REACHED!** 🚫\n*You must use `*breakthrough` to advance to the next realm!*\n\n';
            } else if (isRealmSuppressed) {
                // Realm suppression active - allow qi to accumulate beyond normal limits
                encounterMessage += '🔒 **REALM SUPPRESSED** 🔒\n*You suppress your breakthrough, building a stronger foundation...*\n\n';
            }
            
            // Calculate final values
            const newMaxQi = calculateMaxQi(newLevel);
            let finalQi;
            
            if (isRealmSuppressed) {
                // When realm is suppressed, allow qi to accumulate beyond normal limits
                finalQi = potentialQi;
            } else {
                finalQi = Math.min(potentialQi, newMaxQi);
            }
            
            if (smallBreakthrough) {
                // Small breakthrough - increase max health
                const newMaxHealth = user.max_health + currentRealm.healthBonus;
                db.run(`UPDATE cultivation_users 
                        SET cultivation_level = ?,
                            qi_points = ?, 
                            max_health = ?,
                            health_points = ?,
                            spiritual_stones = spiritual_stones + ?,
                            last_cultivation = CURRENT_TIMESTAMP
                        WHERE user_id = ?`, 
                       [newLevel, finalQi, newMaxHealth, newMaxHealth, stonesGained, userId]);
            } else {
                db.run(`UPDATE cultivation_users 
                        SET qi_points = ?, 
                            spiritual_stones = spiritual_stones + ?,
                            last_cultivation = CURRENT_TIMESTAMP
                        WHERE user_id = ?`, 
                       [finalQi, stonesGained, userId]);
            }
            
            let embedColor = encounterType === 'divine_enlightenment' ? '#ffd700' : 
                           encounterType === 'ancient_inheritance' ? '#9370db' :
                           encounterType === 'spiritual_encounter' ? '#00ced1' :
                           encounterType === 'fortunate_insight' ? '#ff69b4' : 
                           encounterType === 'qi_surge' ? '#32cd32' : '#00ff00';
            
            let embedTitle = encounterType !== 'normal' ? '🌟 Extraordinary Cultivation!' : '🧘‍♂️ Cultivation Success!';
            
            const embed = new EmbedBuilder()
                .setTitle(embedTitle)
                .setColor(embedColor)
                .setDescription(encounterMessage)
                .addFields(
                    { name: '🔥 Level', value: levelUp ? `${user.cultivation_level} → ${newLevel}` : `${user.cultivation_level}`, inline: true },
                    { name: '💧 Qi Change', value: `${user.qi_points} → ${finalQi} (+${qiGained - qiUsed})`, inline: true },
                    { name: '💎 Spiritual Stones', value: `+${stonesGained}`, inline: true },
                    { name: '🏮 Current Realm', value: `${currentRealm.name}`, inline: true },
                    { name: '💪 Max Qi Capacity', value: `${newMaxQi} points`, inline: true },
                    { name: '🎯 Next Level Requirement', value: `${calculateQiRequirement(newLevel + 1)} qi`, inline: true }
                );
                
            if (specialReward) {
                embed.addFields({ name: '🎁 Special Reward', value: specialReward, inline: false });
            }
            
            embed.setFooter({ text: '⏰ Next cultivation available in 15 minutes' });
            message.reply({ embeds: [embed] });
            
        } else {
            // Cultivation failed with manhwa-style consequences
            const failureRoll = Math.random();
            let failureType = 'minor_setback';
            let qiLost = Math.floor(qiUsed * 0.5);
            let failureMessage = '*Your cultivation session was disrupted by wandering thoughts...*';
            
            if (failureRoll < 0.02) { // 2% - Qi deviation
                failureType = 'qi_deviation';
                qiLost = Math.floor(qiUsed * 0.8);
                failureMessage = '⚠️ **QI DEVIATION** ⚠️\n*Your qi went berserk! Chaotic energy coursed through your meridians!*';
            } else if (failureRoll < 0.1) { // 8% - Bottleneck
                failureType = 'bottleneck';
                qiLost = Math.floor(qiUsed * 0.3);
                failureMessage = '🚧 **CULTIVATION BOTTLENECK** 🚧\n*You feel the invisible barrier preventing your advancement...*';
            }
            
            db.run(`UPDATE cultivation_users 
                    SET qi_points = qi_points - ?, 
                        last_cultivation = CURRENT_TIMESTAMP
                    WHERE user_id = ?`, 
                   [qiLost, userId]);
            
            const embed = new EmbedBuilder()
                .setTitle('🌪️ Cultivation Disrupted')
                .setColor(failureType === 'qi_deviation' ? '#8b0000' : failureType === 'bottleneck' ? '#ff8c00' : '#ff6600')
                .setDescription(failureMessage)
                .addFields(
                    { name: '💧 Qi Lost', value: `-${qiLost} points`, inline: true },
                    { name: '🏮 Current Realm', value: `${currentRealm.name} (Level ${user.cultivation_level})`, inline: true }
                )
                .setFooter({ text: 'Stabilize your foundation before attempting cultivation again.' });
            
            message.reply({ embeds: [embed] });
        }
    });
}

async function handleBreakthroughCommand(message, db) {
    const userId = message.author.id;
    
    db.get(`SELECT * FROM cultivation_users WHERE user_id = ?`, [userId], async (err, user) => {
        if (err || !user) {
            return message.reply('❌ You must start cultivating first! Use `*cultivate`');
        }
        
        const currentRealm = getCurrentRealm(user.cultivation_level);
        const nextLevel = user.cultivation_level + 1;
        const nextRealm = getCurrentRealm(nextLevel);
        
        // Only allow breakthrough at realm boundaries
        const isAtRealmBoundary = nextLevel > currentRealm.maxLevel;
        if (!isAtRealmBoundary) {
            return message.reply('❌ You can only breakthrough at realm boundaries! Small breakthroughs happen automatically when cultivating.');
        }
        
        const currentMaxQi = calculateMaxQi(user.cultivation_level);
        if (user.qi_points < currentMaxQi) {
            return message.reply(`💧 You need maximum qi capacity (${currentMaxQi}) to attempt a realm breakthrough! Current: ${user.qi_points}/${currentMaxQi}`);
        }
        
        const requiredStones = currentRealm.stoneReward * 10; // Increased cost for realm breakthroughs
        if (user.spiritual_stones < requiredStones) {
            return message.reply(`💎 You need ${requiredStones} spiritual stones for major realm breakthrough! Current: ${user.spiritual_stones}`);
        }
        
        // Major breakthrough attempt with failure consequences
        const attempts = (user.breakthrough_attempts || 0) + 1;
        const baseSuccessRate = Math.max(0.3, 0.6 - (attempts * 0.05)); // Decreases with each failure
        const success = Math.random() < baseSuccessRate;
        
        if (success) {
            // Successful breakthrough to next realm
            const newMaxHealth = user.max_health + nextRealm.healthBonus;
            db.run(`UPDATE cultivation_users 
                    SET cultivation_level = ?,
                        qi_points = ?,
                        max_health = ?,
                        health_points = ?,
                        spiritual_stones = spiritual_stones - ?,
                        breakthrough_attempts = 0,
                        last_cultivation = CURRENT_TIMESTAMP
                    WHERE user_id = ?`, 
                   [nextLevel, calculateMaxQi(nextLevel), newMaxHealth, newMaxHealth, requiredStones, userId]);
            
            const embed = new EmbedBuilder()
                .setTitle('🌟 Major Breakthrough Success!')
                .setDescription(`**CONGRATULATIONS!** You have transcended to **${nextRealm.name}**!`)
                .addFields(
                    { name: '🏮 New Realm', value: nextRealm.name, inline: true },
                    { name: '📊 New Level', value: nextLevel.toString(), inline: true },
                    { name: '💎 Stones Used', value: requiredStones.toString(), inline: true },
                    { name: '⚡ New Qi Capacity', value: calculateMaxQi(nextLevel).toString(), inline: true },
                    { name: '❤️ Health Bonus', value: `+${nextRealm.healthBonus}`, inline: true },
                    { name: '🎯 Attempts', value: `${attempts} (Reset to 0)`, inline: true }
                )
                .setColor(0xFFD700)
                .setImage('attachment://Cultivation_realm_landscape_742615ac.png');
            
            message.reply({ 
                embeds: [embed],
                files: ['./static/images/Cultivation_realm_landscape_742615ac.png']
            });
        } else {
            // Failed breakthrough with level regression
            const levelRegression = Math.min(3, Math.floor(user.cultivation_level * 0.05)); // Lose 5% of current level, max 3
            const newLevel = Math.max(currentRealm.maxLevel - currentRealm.maxLevel + 1, user.cultivation_level - levelRegression); // Stay in current realm
            const newMaxQi = calculateMaxQi(newLevel);
            const newQi = Math.min(user.qi_points, newMaxQi);
            
            db.run(`UPDATE cultivation_users 
                    SET cultivation_level = ?,
                        qi_points = ?,
                        spiritual_stones = spiritual_stones - ?,
                        breakthrough_attempts = ?,
                        last_cultivation = CURRENT_TIMESTAMP
                    WHERE user_id = ?`, 
                   [newLevel, newQi, requiredStones, attempts, userId]);
            
            const embed = new EmbedBuilder()
                .setTitle('💥 Major Breakthrough Failed!')
                .setDescription(`**CULTIVATION DEVIATION!** Your attempt to transcend realms has backfired!`)
                .addFields(
                    { name: '❌ Attempt', value: `${attempts} (${Math.round(baseSuccessRate * 100)}% success rate)`, inline: true },
                    { name: '💎 Stones Lost', value: requiredStones.toString(), inline: true },
                    { name: '📉 Level Regression', value: `${user.cultivation_level} → ${newLevel} (-${levelRegression})`, inline: true },
                    { name: '💧 Qi Lost', value: `${user.qi_points} → ${newQi}`, inline: true },
                    { name: '⚠️ Consequence', value: 'Your foundation was damaged by the failed breakthrough!', inline: false },
                    { name: '💡 Advice', value: 'Rebuild your cultivation base before attempting again.', inline: false }
                )
                .setColor(0xFF4444)
                .setImage('attachment://Cultivation_realm_landscape_742615ac.png');
            
            message.reply({ 
                embeds: [embed],
                files: ['./static/images/Cultivation_realm_landscape_742615ac.png']
            });
        }
    });
}

async function handleProfileCommand(message, db, args) {
    const targetUser = message.mentions.users.first() || message.author;
    const userId = targetUser.id;
    
    db.get(`SELECT * FROM cultivation_users WHERE user_id = ?`, [userId], async (err, user) => {
        if (err || !user) {
            return message.reply(targetUser === message.author ? 
                'You haven\'t started cultivating yet! Use `*cultivate` to begin.' : 
                'This user hasn\'t started cultivating yet.');
        }
        
        const currentRealm = getCurrentRealm(user.cultivation_level);
        const nextRealm = getCurrentRealm(user.cultivation_level + 1);
        
        // Calculate total strength in catties
        const totalCatties = calculateCatties(user);
        const strengthDesc = getStrengthDescription(totalCatties);
        
        // Calculate time since last cultivation
        const lastCult = user.last_cultivation ? new Date(user.last_cultivation) : null;
        const timeSince = lastCult ? Math.floor((Date.now() - lastCult.getTime()) / 60000) : 'Never';
        
        // Calculate qi capacity
        const maxQi = calculateMaxQi(user.cultivation_level);
        
        const embed = new EmbedBuilder()
            .setTitle(`🧙‍♂️ ${targetUser.username}'s Cultivation Profile`)
            .setColor('#9932cc')
            .setThumbnail(targetUser.displayAvatarURL())
            .addFields(
                { name: '🏮 Current Realm', value: currentRealm.name, inline: true },
                { name: '📊 Level', value: `${user.cultivation_level}`, inline: true },
                { name: '🧘 Style', value: (CULTIVATION_STYLES[user.cultivation_style || 'Qi']).name, inline: true },
                { name: '💪 Strength', value: `${totalCatties.toLocaleString()} catties\n*${strengthDesc}*`, inline: true },
                { name: '💧 Qi Points', value: `${user.qi_points}/${maxQi}`, inline: true },
                { name: '💎 Spiritual Stones', value: `${user.spiritual_stones}`, inline: true },
                { name: '❤️ Health', value: `${user.health_points || 1000}/${user.max_health || 1000}`, inline: true },
                { name: '⚔️ Weapon', value: `${user.weapon_name || 'Basic Sword'}\n(${(WEAPON_TIERS[user.weapon_tier || 'Huang']).name})`, inline: true },
                { name: '🎯 Missions', value: `${user.missions_completed || 0} completed`, inline: true }
            )
            .setFooter({ text: `Power Factors: Level, Weapon (${WEAPON_TIERS[user.weapon_tier || 'Huang'].power}x), Style, Root Grade, Health, Missions` });
        
        message.reply({ embeds: [embed] });
    });
}

// Spiritual Roots System
const SPIRITUAL_ROOTS = {
    'Fire': { 
        name: 'Fire Root', 
        color: '#FF4500', 
        bonuses: { cultivation_speed: 1.2, breakthrough_chance: 0.1 },
        description: 'Grants mastery over flames and increases cultivation speed'
    },
    'Water': { 
        name: 'Water Root', 
        color: '#4169E1', 
        bonuses: { qi_regen: 1.5, healing: 0.2 },
        description: 'Enhances qi regeneration and provides healing abilities'
    },
    'Earth': { 
        name: 'Earth Root', 
        color: '#8B4513', 
        bonuses: { defense: 1.3, resource_find: 0.15 },
        description: 'Increases defensive power and resource discovery'
    },
    'Wood': { 
        name: 'Wood Root', 
        color: '#228B22', 
        bonuses: { growth: 1.4, poison_resist: 1.0 },
        description: 'Accelerates growth and grants poison immunity'
    },
    'Metal': { 
        name: 'Metal Root', 
        color: '#C0C0C0', 
        bonuses: { weapon_mastery: 1.5, crit_chance: 0.1 },
        description: 'Enhances weapon skills and critical strike chance'
    },
    'Lightning': { 
        name: 'Lightning Root', 
        color: '#9400D3', 
        bonuses: { speed: 1.8, breakthrough_chance: 0.15 },
        description: 'Legendary root granting incredible speed and power'
    },
    'Ice': { 
        name: 'Ice Root', 
        color: '#00CED1', 
        bonuses: { control: 1.6, qi_efficiency: 1.3 },
        description: 'Rare root providing exceptional qi control'
    },
    'Void': { 
        name: 'Void Root', 
        color: '#4B0082', 
        bonuses: { all_stats: 1.5, legendary_luck: 0.05 },
        description: 'Mythical root that enhances all aspects of cultivation'
    }
};

const ROOT_GRADES = {
    'Mortal': { multiplier: 1.0, color: '#808080', rarity: 0.6, description: 'Basic spiritual affinity' },
    'Earth': { multiplier: 1.3, color: '#8B4513', rarity: 0.25, description: 'Enhanced spiritual connection' },
    'Heaven': { multiplier: 1.7, color: '#4169E1', rarity: 0.1, description: 'Superior spiritual talent' },
    'Divine': { multiplier: 2.5, color: '#FF4500', rarity: 0.04, description: 'Exceptional spiritual genius' },
    'Immortal': { multiplier: 4.0, color: '#FFD700', rarity: 0.009, description: 'Legendary spiritual prodigy' },
    'Chaos': { multiplier: 6.0, color: '#8A2BE2', rarity: 0.001, description: 'Mythical chaos-touched soul' }
};

// Root Enhancement Potions
const ROOT_POTIONS = {
    'Root Cleansing Pill': {
        name: 'Root Cleansing Pill',
        description: 'Purifies spiritual roots, upgrading Mortal → Earth grade',
        fromGrade: 'Mortal',
        toGrade: 'Earth',
        cost: 500,
        materials: ['Spirit Grass', 'Purification Crystal'],
        rarity: 'Common',
        color: 0x8B4513
    },
    'Heaven Ascension Elixir': {
        name: 'Heaven Ascension Elixir',
        description: 'Elevates spiritual potential, upgrading Earth → Heaven grade',
        fromGrade: 'Earth',
        toGrade: 'Heaven',
        cost: 2000,
        materials: ['Cloud Essence', 'Celestial Dew', 'Thunder Stone'],
        rarity: 'Rare',
        color: 0x4169E1
    },
    'Divine Transformation Pill': {
        name: 'Divine Transformation Pill',
        description: 'Unlocks divine potential, upgrading Heaven → Divine grade',
        fromGrade: 'Heaven',
        toGrade: 'Divine',
        cost: 8000,
        materials: ['Divine Fragment', 'Phoenix Feather', 'Dragon Scale'],
        rarity: 'Epic',
        color: 0xFF4500
    },
    'Immortal Soul Elixir': {
        name: 'Immortal Soul Elixir',
        description: 'Achieves immortal-grade roots, upgrading Divine → Immortal grade',
        fromGrade: 'Divine',
        toGrade: 'Immortal',
        cost: 25000,
        materials: ['Immortal Qi', 'Soul Crystal', 'Eternal Flame'],
        rarity: 'Legendary',
        color: 0xFFD700
    },
    'Chaos Origin Pill': {
        name: 'Chaos Origin Pill',
        description: 'Ultimate root enhancement, upgrading Immortal → Chaos grade',
        fromGrade: 'Immortal',
        toGrade: 'Chaos',
        cost: 100000,
        materials: ['Chaos Fragment', 'Origin Essence', 'World Heart'],
        rarity: 'Mythical',
        color: 0x8A2BE2
    }
};

// Cultivation Sects
const CULTIVATION_SECTS = {
    'Azure Dragon Sect': {
        description: 'Masters of water and ice techniques, known for their defensive prowess',
        benefits: { qi_regen: 1.3, defense_bonus: 1.2, breakthrough_bonus: 0.05 },
        requirements: { level: 20, stones: 100 },
        element_affinity: ['Water', 'Ice']
    },
    'Crimson Phoenix Clan': {
        description: 'Fire cultivators with explosive offensive capabilities',
        benefits: { attack_power: 1.4, cultivation_speed: 1.2, stone_bonus: 0.1 },
        requirements: { level: 20, stones: 100 },
        element_affinity: ['Fire', 'Lightning']
    },
    'Jade Mountain Sect': {
        description: 'Earth element masters focused on stability and growth',
        benefits: { resource_bonus: 1.5, stability: 1.3, longevity: 1.1 },
        requirements: { level: 20, stones: 100 },
        element_affinity: ['Earth', 'Wood']
    },
    'Void Palace': {
        description: 'Elite sect for those with rare void affinities',
        benefits: { all_bonuses: 1.3, legendary_luck: 0.1, prestige: 2.0 },
        requirements: { level: 50, stones: 500, root: 'Void' },
        element_affinity: ['Void']
    },
    'Wandering Immortals': {
        description: 'Independent cultivators who forge their own path',
        benefits: { freedom: 1.5, unique_techniques: 1.2, solo_bonus: 1.4 },
        requirements: { level: 10, stones: 50 },
        element_affinity: ['Any']
    }
};

// Cultivation Shop Items - Organized by type
const PILL_SHOP = {
    'qi_pill': { name: '🔵 Qi Recovery Pill', rank: 'Common', price: 5, currency: 'stones', effects: { qi_restore: 50 }, description: '• Restores 50 Qi points instantly\n• Essential for continuous cultivation' },
    'breakthrough_pill': { name: '🟡 Breakthrough Pill', rank: 'Rare', price: 20, currency: 'stones', effects: { breakthrough_chance: 0.2 }, description: '• Increases breakthrough success by 20%\n• Refined by ancient alchemists' },
    'foundation_pill': { name: '🟠 Foundation Strengthening Pill', rank: 'Epic', price: 50, currency: 'stones', effects: { foundation_boost: 1.5 }, description: '• Strengthens cultivation foundation permanently\n• Made from thousand-year spirit herbs' },
    'meditation_mat': { name: '🔷 Spiritual Meditation Mat', rank: 'Rare', price: 100, currency: 'stones', effects: { cultivation_speed: 1.3 }, description: '• Increases cultivation efficiency by 30%\n• Woven from thousand-year silk worms' },
    'qi_crystal': { name: '💎 Qi Gathering Crystal', rank: 'Epic', price: 200, currency: 'stones', effects: { qi_capacity: 1.5 }, description: '• Increases maximum Qi capacity by 50%\n• Naturally formed in ancient spirit veins' },
    'void_pendant': { name: '🌌 Void Pendant', rank: 'Legendary', price: 1000, currency: 'stones', effects: { void_mastery: 1.8 }, description: '• Legendary artifact enhancing void cultivation\n• Contains fragments of primordial void' },
    'swift_cultivation': { name: '🌪️ Swift Cultivation Technique', rank: 'Rare', price: 300, currency: 'stones', effects: { speed_bonus: 1.4 }, description: '• Advanced technique for faster cultivation\n• Based on wind element principles' },
    'iron_body': { name: '🛡️ Iron Body Method', rank: 'Rare', price: 250, currency: 'stones', effects: { defense: 1.6 }, description: '• Body strengthening technique\n• Hardens skin like divine metal' },
    'spirit_pill': { name: '🔵 Spirit Enhancement Pill', rank: 'Common', price: 15, currency: 'stones', effects: { qi_restore: 100 }, description: '• Restores 100 Qi points instantly\n• Enhanced version of basic recovery pill' },
    'cultivation_pill': { name: '🟡 Cultivation Acceleration Pill', rank: 'Rare', price: 35, currency: 'stones', effects: { exp_boost: 1.5 }, description: '• Increases cultivation experience by 50%\n• Condensed from pure spiritual essence' },
    
    // Root Enhancement Materials  
    'spirit_grass': { name: '🌿 Spirit Grass', rank: 'Common', price: 50, currency: 'stones', effects: { material: true }, description: '• Basic material for root enhancement\n• Grows in spiritual energy rich areas' },
    'purification_crystal': { name: '💠 Purification Crystal', rank: 'Common', price: 100, currency: 'stones', effects: { material: true }, description: '• Cleanses spiritual impurities\n• Essential for root purification' },
    'cloud_essence': { name: '☁️ Cloud Essence', rank: 'Rare', price: 200, currency: 'stones', effects: { material: true }, description: '• Essence of heavenly clouds\n• Used in Heaven grade enhancements' },
    'celestial_dew': { name: '💧 Celestial Dew', rank: 'Rare', price: 300, currency: 'stones', effects: { material: true }, description: '• Dew from celestial realms\n• Contains pure spiritual essence' },
    'thunder_stone': { name: '⚡ Thunder Stone', rank: 'Rare', price: 400, currency: 'stones', effects: { material: true }, description: '• Stone infused with thunder law\n• Enhances spiritual conductivity' },
    'divine_fragment': { name: '✨ Divine Fragment', rank: 'Epic', price: 1000, currency: 'stones', effects: { material: true }, description: '• Fragment of divine realm energy\n• Extremely rare enhancement material' },
    'phoenix_feather_material': { name: '🦅 Phoenix Feather', rank: 'Epic', price: 1500, currency: 'stones', effects: { material: true }, description: '• Feather from immortal phoenix\n• Contains rebirth essence' },
    'dragon_scale': { name: '🐉 Dragon Scale', rank: 'Epic', price: 2000, currency: 'stones', effects: { material: true }, description: '• Scale from ancient dragon\n• Holds immense spiritual power' },
    
    // Root Enhancement Potions (Now integrated into shop!)
    'root_cleansing_pill': { name: '🟫 Root Cleansing Pill', rank: 'Common', price: 500, currency: 'stones', effects: { root_enhancement: 'Mortal→Earth' }, description: '• Upgrades Mortal grade roots to Earth\n• Materials: Spirit Grass + Purification Crystal' },
    'earthen_foundation_pill': { name: '🟤 Earthen Foundation Pill', rank: 'Rare', price: 2000, currency: 'stones', effects: { root_enhancement: 'Earth→Heaven' }, description: '• Upgrades Earth grade roots to Heaven\n• Materials: Cloud Essence + Celestial Dew' },
    'heavenly_ascension_pill': { name: '🔵 Heavenly Ascension Pill', rank: 'Epic', price: 10000, currency: 'stones', effects: { root_enhancement: 'Heaven→Divine' }, description: '• Upgrades Heaven grade roots to Divine\n• Materials: Thunder Stone + Divine Fragment' },
    'divine_transcendence_pill': { name: '🟣 Divine Transcendence Pill', rank: 'Legendary', price: 50000, currency: 'stones', effects: { root_enhancement: 'Divine→Chaos' }, description: '• Upgrades Divine grade roots to Chaos\n• Materials: Phoenix Feather + Dragon Scale' },
    'chaos_origin_pill': { name: '⚫ Chaos Origin Pill', rank: 'Mythic', price: 100000, currency: 'stones', effects: { root_enhancement: 'Chaos→Supreme' }, description: '• Ultimate root enhancement to Supreme grade\n• Materials: All legendary materials combined' },
    'barrier_pill': { name: '🟠 Barrier Breaking Pill', rank: 'Epic', price: 75, currency: 'stones', effects: { breakthrough_chance: 0.3 }, description: '• Increases breakthrough success by 30%\n• Shatters bottlenecks like morning frost' },
    'soul_pill': { name: '🟣 Soul Strengthening Pill', rank: 'Legendary', price: 150, currency: 'stones', effects: { soul_power: 1.8 }, description: '• Permanently increases soul power\n• Forged in the depths of the soul realm' },
    'immortal_essence': { name: '✨ Drop of Immortal Essence', rank: 'Mythic', price: 2000, currency: 'stones', effects: { instant_breakthrough: 1 }, description: '• Guarantees next breakthrough attempt\n• A single drop contains eons of cultivation' }
};

const ARTIFACT_SHOP = {
    // Early Stage Artifacts (Levels 1-30)
    'basic_sword': { name: '⚔️ Basic Spirit Sword', rank: 'Common', price: 50, requiredLevel: 1, currency: 'stones', effects: { attack_power: 1.2 }, description: '• Simple sword infused with spiritual energy\n• Good for novice cultivators' },
    'meditation_mat': { name: '🔷 Spiritual Meditation Mat', rank: 'Rare', price: 100, requiredLevel: 10, currency: 'stones', effects: { cultivation_speed: 1.3 }, description: '• Increases cultivation efficiency by 30%\n• Woven from thousand-year silk worms' },
    'qi_crystal': { name: '💎 Qi Gathering Crystal', rank: 'Epic', price: 200, requiredLevel: 20, currency: 'stones', effects: { qi_capacity: 1.5 }, description: '• Increases maximum Qi capacity by 50%\n• Naturally formed in ancient spirit veins' },
    'spirit_sword': { name: '⚔️ Ethereal Spirit Sword', rank: 'Epic', price: 500, requiredLevel: 30, currency: 'stones', effects: { attack_power: 2.0 }, description: '• Ancient sword that channels spiritual energy\n• Forged in celestial flames' },
    
    // Mid Stage Artifacts (Levels 31-60)
    'cultivation_robe': { name: '👘 Heavenly Cultivation Robe', rank: 'Epic', price: 400, requiredLevel: 31, currency: 'stones', effects: { qi_efficiency: 1.6 }, description: '• Robes worn by ancient cultivators\n• Enhances qi flow through meridians' },
    'void_pendant': { name: '🌌 Void Pendant', rank: 'Legendary', price: 1000, requiredLevel: 40, currency: 'stones', effects: { void_mastery: 1.8 }, description: '• Legendary artifact enhancing void cultivation\n• Contains fragments of primordial void' },
    'spirit_ring': { name: '💍 Ring of Endless Qi', rank: 'Legendary', price: 800, requiredLevel: 50, currency: 'stones', effects: { qi_regeneration: 2.5 }, description: '• Legendary ring that endlessly generates Qi\n• Contains a micro spirit vein' },
    
    // High Stage Artifacts (Levels 61-100)
    'divine_armor': { name: '🛡️ Divine Protection Armor', rank: 'Legendary', price: 2000, requiredLevel: 61, currency: 'stones', effects: { divine_protection: 3.0 }, description: '• Armor blessed by divine beings\n• Provides protection from tribulations' },
    'world_breaker_sword': { name: '⚡ World Breaker Sword', rank: 'Mythic', price: 5000, requiredLevel: 71, currency: 'stones', effects: { world_cutting: 5.0 }, description: '• Legendary sword that can cut through worlds\n• Forged in the heart of a dying star' },
    'phoenix_feather': { name: '🪶 Phoenix Rebirth Feather', rank: 'Mythic', price: 1500, requiredLevel: 80, currency: 'stones', effects: { rebirth_protection: 1 }, description: '• Prevents cultivation level loss on failure\n• Blessed by the immortal phoenix' },
    
    // Supreme Stage Artifacts (Levels 101+)
    'chaos_crown': { name: '👑 Crown of Primordial Chaos', rank: 'Divine', price: 25000, requiredLevel: 101, currency: 'stones', effects: { chaos_mastery: 10.0 }, description: '• Crown forged from primordial chaos\n• Grants mastery over chaotic forces' },
    'reality_gauntlet': { name: '✊ Reality Shaping Gauntlet', rank: 'Divine', price: 50000, requiredLevel: 201, currency: 'stones', effects: { reality_control: 25.0 }, description: '• Allows manipulation of reality itself\n• Artifact of ultimate power' },
    'source_crystal': { name: '💫 Source Realm Crystal', rank: 'Divine', price: 100000, requiredLevel: 1001, currency: 'stones', effects: { source_connection: 50.0 }, description: '• Direct connection to the source realm\n• Beyond mortal comprehension' }
};

const TECHNIQUE_SHOP = {
    // Basic Techniques (Levels 1-30)
    'basic_fist': { name: '👊 Basic Iron Fist', rank: 'Common', price: 100, requiredLevel: 1, currency: 'stones', effects: { combat_power: 1.3 }, description: '• Fundamental martial arts technique\n• Strengthens fists through qi circulation' },
    'swift_cultivation': { name: '🌪️ Swift Cultivation Technique', rank: 'Rare', price: 300, requiredLevel: 10, currency: 'stones', effects: { speed_bonus: 1.4 }, description: '• Advanced technique for faster cultivation\n• Based on wind element principles' },
    'iron_body': { name: '🛡️ Iron Body Method', rank: 'Rare', price: 250, requiredLevel: 15, currency: 'stones', effects: { defense: 1.6 }, description: '• Body strengthening technique\n• Hardens skin like divine metal' },
    'qi_gathering': { name: '💨 Qi Gathering Method', rank: 'Epic', price: 400, requiredLevel: 25, currency: 'stones', effects: { qi_efficiency: 1.8 }, description: '• Improves qi absorption from environment\n• Ancient breathing technique' },
    
    // Intermediate Techniques (Levels 31-60)
    'void_step': { name: '👤 Void Step Movement Art', rank: 'Epic', price: 450, requiredLevel: 31, currency: 'stones', effects: { agility: 2.0 }, description: '• Movement technique that bends space\n• Step through dimensions like shadows' },
    'dragon_fist': { name: '🐉 Nine Dragons Fist Technique', rank: 'Legendary', price: 600, requiredLevel: 41, currency: 'stones', effects: { combat_power: 2.2 }, description: '• Legendary fighting technique of the dragon clan\n• Each strike carries draconic might' },
    'phoenix_flight': { name: '🦅 Phoenix Flight Technique', rank: 'Legendary', price: 800, requiredLevel: 51, currency: 'stones', effects: { flight_mastery: 2.5 }, description: '• Allows sustained flight like the phoenix\n• Master the skies with divine grace' },
    
    // Advanced Techniques (Levels 61-100)
    'heaven_cultivation': { name: '📜 Heavenly Dao Cultivation Manual', rank: 'Mythic', price: 1200, requiredLevel: 61, currency: 'stones', effects: { enlightenment: 3.0 }, description: '• Supreme cultivation manual\n• Contains secrets of the heavenly dao' },
    'world_splitting_palm': { name: '🌍 World Splitting Palm', rank: 'Mythic', price: 2000, requiredLevel: 71, currency: 'stones', effects: { world_power: 4.0 }, description: '• Palm technique capable of splitting worlds\n• Ultimate offensive martial art' },
    'time_freeze': { name: '⏰ Time Freeze Technique', rank: 'Mythic', price: 3000, requiredLevel: 81, currency: 'stones', effects: { time_mastery: 5.0 }, description: '• Allows manipulation of time flow\n• Stop time itself with this technique' },
    
    // Supreme Techniques (Levels 101+)
    'reality_weaving': { name: '🌟 Reality Weaving Art', rank: 'Divine', price: 10000, requiredLevel: 101, currency: 'stones', effects: { reality_manipulation: 10.0 }, description: '• Weave the fabric of reality itself\n• Divine tier reality manipulation' },
    'chaos_dominion': { name: '🌀 Chaos Dominion Technique', rank: 'Divine', price: 25000, requiredLevel: 301, currency: 'stones', effects: { chaos_control: 25.0 }, description: '• Complete mastery over chaotic forces\n• Command the primordial chaos' },
    'source_communion': { name: '💫 Source Communion Method', rank: 'Divine', price: 100000, requiredLevel: 1001, currency: 'stones', effects: { source_mastery: 100.0 }, description: '• Direct communion with the source\n• Ultimate cultivation technique' },
    'world_tree_fruit': { name: '🌳 World Tree Sacred Fruit', rank: 'Divine', price: 5000, requiredLevel: 91, currency: 'stones', effects: { realm_skip: 1 }, description: '• Allows skipping to next major realm\n• Bears fruit once every thousand years' }
};

// Combined shop for backward compatibility
const SHOP_ITEMS = { ...PILL_SHOP, ...ARTIFACT_SHOP, ...TECHNIQUE_SHOP };

// Spiritual Root Assignment
async function handleSpiritualRootCommand(message, db) {
    const userId = message.author.id;
    
    db.get(`SELECT * FROM cultivation_users WHERE user_id = ?`, [userId], async (err, user) => {
        if (err || !user) {
            return message.reply('❌ You must start cultivating first! Use `*cultivate`');
        }
        
        if (user.spiritual_root !== 'None') {
            const root = SPIRITUAL_ROOTS[user.spiritual_root];
            const grade = ROOT_GRADES[user.root_grade];
            
            // Handle missing root data gracefully
            if (!root) {
                console.log(`Fixing corrupted root for user ${userId}: ${user.spiritual_root}`);
                // Reset corrupted spiritual root data
                db.run(`UPDATE cultivation_users SET spiritual_root = 'None', root_grade = 'Mortal' WHERE user_id = ?`, [userId], (updateErr) => {
                    if (updateErr) {
                        console.error('Failed to fix corrupted root:', updateErr);
                        return message.reply('❌ Error: Spiritual root data corrupted. Please contact admin.');
                    }
                    return message.reply('🔧 Your corrupted spiritual root data has been reset. Use `*root` again to get a new spiritual root!');
                });
                return;
            }
            
            const embed = new EmbedBuilder()
                .setTitle('🌟 Your Spiritual Root')
                .setColor(root.color || '#ffffff')
                .addFields(
                    { name: '🔮 Root Type', value: root.name, inline: true },
                    { name: '⭐ Grade', value: user.root_grade, inline: true },
                    { name: '📈 Multiplier', value: `${grade.multiplier}x`, inline: true },
                    { name: '📜 Description', value: root.description, inline: false }
                );
            
            return message.reply({ embeds: [embed] });
        }
        
        // Assign new spiritual root
        const rootTypes = Object.keys(SPIRITUAL_ROOTS);
        const gradeTypes = Object.keys(ROOT_GRADES);
        
        // Determine root rarity
        let selectedGrade = 'Mortal';
        const luckRoll = Math.random();
        
        for (const [grade, data] of Object.entries(ROOT_GRADES)) {
            if (luckRoll <= data.rarity) {
                selectedGrade = grade;
                break;
            }
        }
        
        // Higher grade = better chance for rare roots
        const gradeMultiplier = ROOT_GRADES[selectedGrade].multiplier;
        let selectedRoot;
        
        if (gradeMultiplier >= 2.0 && Math.random() < 0.3) {
            selectedRoot = ['Lightning', 'Ice', 'Void'][Math.floor(Math.random() * 3)];
        } else {
            selectedRoot = rootTypes[Math.floor(Math.random() * 5)]; // First 5 are common
        }
        
        db.run(`UPDATE cultivation_users SET spiritual_root = ?, root_grade = ? WHERE user_id = ?`, 
               [selectedRoot, selectedGrade, userId]);
        
        const root = SPIRITUAL_ROOTS[selectedRoot];
        const grade = ROOT_GRADES[selectedGrade];
        
        const embed = new EmbedBuilder()
            .setTitle('🌟 Spiritual Root Awakened!')
            .setColor(root.color)
            .setDescription('Your spiritual root has been awakened by the heavens!')
            .addFields(
                { name: '🔮 Root Type', value: root.name, inline: true },
                { name: '⭐ Grade', value: selectedGrade, inline: true },
                { name: '📈 Power Multiplier', value: `${grade.multiplier}x`, inline: true },
                { name: '🎯 Special Abilities', value: root.description, inline: false }
            )
            .setFooter({ text: 'Your cultivation path is now determined by your spiritual root!' });
        
        message.reply({ embeds: [embed] });
    });
}

// Sect System
async function handleSectCommand(message, args, db) {
    const userId = message.author.id;
    
    if (!args.length) {
        const embed = new EmbedBuilder()
            .setTitle('🏛️ Cultivation Sects')
            .setColor('#FFD700')
            .setDescription('Available sects for cultivation disciples:')
            .setFooter({ text: 'Use `*sect join <sect_name>` to join a sect' });
        
        for (const [name, sect] of Object.entries(CULTIVATION_SECTS)) {
            embed.addFields({
                name: `⚔️ ${name}`,
                value: `${sect.description}\nRequirements: Level ${sect.requirements.level}, ${sect.requirements.stones} stones`,
                inline: false
            });
        }
        
        return message.reply({ embeds: [embed] });
    }
    
    const subcommand = args[0].toLowerCase();
    
    if (subcommand === 'join') {
        const sectName = args.slice(1).join(' ');
        const sect = CULTIVATION_SECTS[sectName];
        
        if (!sect) {
            return message.reply('❌ Sect not found! Use `*sect` to see available sects.');
        }
        
        db.get(`SELECT * FROM cultivation_users WHERE user_id = ?`, [userId], async (err, user) => {
            if (err || !user) {
                return message.reply('❌ You must start cultivating first! Use `*cultivate`');
            }
            
            if (user.sect !== 'None') {
                return message.reply('❌ You are already a member of a sect! Leave your current sect first.');
            }
            
            if (user.cultivation_level < sect.requirements.level) {
                return message.reply(`❌ You need to reach level ${sect.requirements.level} to join this sect!`);
            }
            
            if (user.spiritual_stones < sect.requirements.stones) {
                return message.reply(`❌ You need ${sect.requirements.stones} spiritual stones to join this sect!`);
            }
            
            if (sect.requirements.root && user.spiritual_root !== sect.requirements.root) {
                return message.reply(`❌ This sect requires a ${sect.requirements.root} spiritual root!`);
            }
            
            db.run(`UPDATE cultivation_users SET sect = ?, spiritual_stones = spiritual_stones - ? WHERE user_id = ?`,
                   [sectName, sect.requirements.stones, userId]);
            
            const embed = new EmbedBuilder()
                .setTitle('🏛️ Sect Joined!')
                .setColor('#00ff00')
                .setDescription(`Welcome to ${sectName}!`)
                .addFields(
                    { name: '📜 Description', value: sect.description, inline: false },
                    { name: '🎁 Benefits', value: Object.keys(sect.benefits).join(', '), inline: false }
                )
                .setFooter({ text: 'Your cultivation journey begins anew with your sect!' });
            
            message.reply({ embeds: [embed] });
        });
    }
}

// Enhanced Cultivation Shop
async function handleShopCommand(message, args, db) {
    const userId = message.author.id;
    
    if (!args.length) {
        // Show main shop selection with reactions
        const embed = new EmbedBuilder()
            .setTitle('🏯 Sacred Cultivation Pavilion')
            .setColor('#ffd700')
            .setDescription('*The ancient pavilion stands majestically, its three floors each containing different treasures...*\n\n**Choose your destination:**')
            .addFields(
                { name: '💊 Pill Pavilion', value: '• Medicinal pills and elixirs\n• Recovery and enhancement items\n• React with 💊 to enter', inline: true },
                { name: '⚔️ Artifact Hall', value: '• Spiritual weapons and tools\n• Cultivation aids and accessories\n• React with ⚔️ to enter', inline: true },
                { name: '📜 Technique Vault', value: '• Ancient cultivation methods\n• Combat and movement arts\n• React with 📜 to enter', inline: true }
            )
            .setFooter({ text: 'React below to browse different shops, or use *shop buy <item> to purchase directly' });
            
        const shopMessage = await message.reply({ embeds: [embed] });
        await shopMessage.react('💊');
        await shopMessage.react('⚔️');
        await shopMessage.react('📜');
        
        const filter = (reaction, user) => {
            return ['💊', '⚔️', '📜'].includes(reaction.emoji.name) && user.id === message.author.id;
        };
        
        shopMessage.createReactionCollector({ filter, time: 60000, max: 1 })
            .on('collect', (reaction) => {
                const shopType = reaction.emoji.name === '💊' ? 'pills' : 
                               reaction.emoji.name === '⚔️' ? 'artifacts' : 'techniques';
                showShopCategory(message, shopType, db);
            })
            .on('end', () => {
                shopMessage.reactions.removeAll().catch(() => {});
            });
        
        return;
    }
    
    const subcommand = args[0].toLowerCase();
    
    if (subcommand === 'buy') {
        const itemId = args[1];
        const item = SHOP_ITEMS[itemId];
        
        if (!item) {
            return message.reply('❌ Item not found! Use `*shop` to see available items.');
        }
        
        db.get(`SELECT * FROM cultivation_users WHERE user_id = ?`, [userId], async (err, user) => {
            if (err || !user) {
                return message.reply('❌ You must start cultivating first! Use `*cultivate`');
            }
            
            if (user.spiritual_stones < item.price) {
                return message.reply(`❌ You need ${item.price} spiritual stones to buy ${item.name}!`);
            }
            
            let inventory = {};
            try {
                inventory = JSON.parse(user.inventory || '{}');
            } catch (e) {
                inventory = {};
            }
            
            inventory[itemId] = (inventory[itemId] || 0) + 1;
            
            db.run(`UPDATE cultivation_users SET spiritual_stones = spiritual_stones - ?, inventory = ? WHERE user_id = ?`,
                   [item.price, JSON.stringify(inventory), userId]);
            
            const embed = new EmbedBuilder()
                .setTitle('🛒 Purchase Successful!')
                .setColor('#00ff00')
                .addFields(
                    { name: '📦 Item', value: item.name, inline: true },
                    { name: '💰 Cost', value: `${item.price} ${item.currency}`, inline: true },
                    { name: '📜 Description', value: item.description, inline: false }
                );
            
            message.reply({ embeds: [embed] });
        });
    }
}

// Show specific shop category
async function showShopCategory(message, category, db) {
    const shopData = {
        'pills': { title: '💊 Pill Pavilion', items: PILL_SHOP, color: '#ff69b4', desc: '*Rows of jade bottles line the shelves, each containing precious medicinal pills...*' },
        'artifacts': { title: '⚔️ Artifact Hall', items: ARTIFACT_SHOP, color: '#4169e1', desc: '*Ancient weapons and mystical artifacts radiate spiritual energy...*' },
        'techniques': { title: '📜 Technique Vault', items: TECHNIQUE_SHOP, color: '#9370db', desc: '*Sacred scrolls contain the wisdom of countless generations of cultivators...*' }
    };
    
    const shop = shopData[category];
    if (!shop) return;
    
    const embed = new EmbedBuilder()
        .setTitle(shop.title)
        .setColor(shop.color)
        .setDescription(shop.desc + '\n\n**Available Items:**\n');
    
    let itemList = '';
    for (const [id, item] of Object.entries(shop.items)) {
        const rankEmoji = {
            'Common': '🔵', 'Rare': '🟡', 'Epic': '🟠', 
            'Legendary': '🟣', 'Mythic': '⚫', 'Divine': '⚪'
        }[item.rank] || '⚪';
        
        itemList += `${rankEmoji} **${item.name}**\n${item.description}\n**Price:** ${item.price} 💎 Stones | **ID:** \`${id}\`\n\n`;
    }
    
    embed.setDescription(embed.data.description + itemList);
    embed.setFooter({ text: `Use *shop buy <item_id> to purchase | React 🔙 to return to main shop` });
    
    const categoryMessage = await message.reply({ embeds: [embed] });
    await categoryMessage.react('🔙');
    
    const filter = (reaction, user) => reaction.emoji.name === '🔙' && user.id === message.author.id;
    
    categoryMessage.createReactionCollector({ filter, time: 60000, max: 1 })
        .on('collect', () => {
            handleShopCommand(message, [], db);
        })
        .on('end', () => {
            categoryMessage.reactions.removeAll().catch(() => {});
        });
}

// Leaderboard commands
async function handleStrongestCommand(message, db) {
    db.all(`SELECT user_id, cultivation_level FROM cultivation_users ORDER BY cultivation_level DESC LIMIT 10`, (err, users) => {
        if (err) {
            console.error('Database error:', err);
            return message.reply('❌ Database error occurred!');
        }
        
        if (users.length === 0) {
            return message.reply('📊 No cultivators found! Be the first to start cultivating!');
        }
        
        const embed = new EmbedBuilder()
            .setTitle('🏆 Strongest Cultivators Leaderboard')
            .setDescription('*The most powerful cultivators in the realm*')
            .setColor(0xFFD700)
            .setImage('attachment://Cultivation_leaderboard_celestial_743a2174.png');
        
        let description = '';
        for (let i = 0; i < users.length; i++) {
            const user = users[i];
            const currentRealm = getCurrentRealm(user.cultivation_level);
            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
            
            try {
                const discordUser = message.client.users.cache.get(user.user_id);
                const username = discordUser ? discordUser.username : 'Unknown Cultivator';
                description += `${medal} **${username}** - ${currentRealm.name} Realm (Level ${user.cultivation_level})\n`;
            } catch (error) {
                description += `${medal} **Unknown Cultivator** - ${currentRealm.name} Realm (Level ${user.cultivation_level})\n`;
            }
        }
        
        embed.setDescription(description);
        message.reply({ 
            embeds: [embed],
            files: ['./static/images/Cultivation_leaderboard_celestial_743a2174.png']
        });
    });
}

async function handleRichestCommand(message, db) {
    db.all(`SELECT user_id, spiritual_stones FROM cultivation_users ORDER BY spiritual_stones DESC LIMIT 10`, (err, users) => {
        if (err) {
            console.error('Database error:', err);
            return message.reply('❌ Database error occurred!');
        }
        
        if (users.length === 0) {
            return message.reply('📊 No cultivators found! Be the first to start cultivating!');
        }
        
        const embed = new EmbedBuilder()
            .setTitle('💎 Richest Cultivators Leaderboard')
            .setDescription('*The wealthiest cultivators in the realm*')
            .setColor(0x00CED1)
            .setImage('attachment://Cultivation_leaderboard_celestial_743a2174.png');
        
        let description = '';
        for (let i = 0; i < users.length; i++) {
            const user = users[i];
            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
            
            try {
                const discordUser = message.client.users.cache.get(user.user_id);
                const username = discordUser ? discordUser.username : 'Unknown Cultivator';
                description += `${medal} **${username}** - ${user.spiritual_stones.toLocaleString()} Spiritual Stones\n`;
            } catch (error) {
                description += `${medal} **Unknown Cultivator** - ${user.spiritual_stones.toLocaleString()} Spiritual Stones\n`;
            }
        }
        
        embed.setDescription(description);
        message.reply({ 
            embeds: [embed],
            files: ['./static/images/Cultivation_leaderboard_celestial_743a2174.png']
        });
    });
}

// Inventory command
async function handleInventoryCommand(message, db) {
    const userId = message.author.id;
    
    db.get(`SELECT * FROM cultivation_users WHERE user_id = ?`, [userId], (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return message.reply('❌ Database error occurred!');
        }
        
        if (!user) {
            return message.reply('🌱 You need to start cultivating first! Use `!cultivate` to begin your journey.');
        }
        
        let inventory = {};
        try {
            inventory = JSON.parse(user.inventory || '{}');
        } catch (error) {
            console.error('Error parsing inventory:', error);
            inventory = {};
        }
        
        const embed = new EmbedBuilder()
            .setTitle('🎒 Your Cultivation Inventory')
            .setColor(0x8B4513)
            .setImage('attachment://Cultivation_artifacts_treasure_7d36164a.png');
        
        if (Object.keys(inventory).length === 0) {
            embed.setDescription('*Your inventory is empty. Visit the shop to acquire cultivation items!*');
        } else {
            let description = '';
            for (const [itemName, quantity] of Object.entries(inventory)) {
                if (quantity > 0) {
                    description += `**${itemName}** x${quantity}\n`;
                }
            }
            if (description === '') {
                description = '*Your inventory is empty. Visit the shop to acquire cultivation items!*';
            }
            embed.setDescription(description);
        }
        
        embed.setFooter({ text: `💎 ${user.spiritual_stones.toLocaleString()} Spiritual Stones` });
        message.reply({ 
            embeds: [embed],
            files: ['./static/images/Cultivation_artifacts_treasure_7d36164a.png']
        });
    });
}

// Trading system
const pendingTrades = new Map(); // In-memory storage for pending trades

async function handleTradeCommand(message, args, db) {
    if (args.length < 4) {
        return message.reply('⚖️ **Trading System**\n\n**Usage:** `!trade @user [item_name] [quantity]`\n**Example:** `!trade @Friend Spirit Recovery Pill 2`\n\n**Commands:**\n• `!trade @user item quantity` - Initiate a trade\n• `!accept` - Accept pending trade\n• `!decline` - Decline pending trade\n• `!inventory` - View your items');
    }
    
    const targetUser = message.mentions.users.first();
    if (!targetUser) {
        return message.reply('❌ Please mention a valid user to trade with!');
    }
    
    if (targetUser.id === message.author.id) {
        return message.reply('❌ You cannot trade with yourself!');
    }
    
    const itemName = args.slice(1, -1).join(' '); // Everything except last arg
    const quantity = parseInt(args[args.length - 1]);
    
    if (isNaN(quantity) || quantity <= 0) {
        return message.reply('❌ Please specify a valid quantity!');
    }
    
    const userId = message.author.id;
    
    // Check if user has the item
    db.get(`SELECT inventory FROM cultivation_users WHERE user_id = ?`, [userId], (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return message.reply('❌ Database error occurred!');
        }
        
        if (!user) {
            return message.reply('🌱 You need to start cultivating first!');
        }
        
        let inventory = {};
        try {
            inventory = JSON.parse(user.inventory || '{}');
        } catch (error) {
            inventory = {};
        }
        
        if (!inventory[itemName] || inventory[itemName] < quantity) {
            return message.reply(`❌ You don't have enough **${itemName}** to trade! You have: ${inventory[itemName] || 0}`);
        }
        
        // Create trade offer
        const tradeId = `${userId}_${targetUser.id}_${Date.now()}`;
        pendingTrades.set(tradeId, {
            sender: userId,
            receiver: targetUser.id,
            item: itemName,
            quantity: quantity,
            timestamp: Date.now()
        });
        
        const embed = new EmbedBuilder()
            .setTitle('⚖️ Trade Offer')
            .setDescription(`**${message.author.username}** wants to trade with **${targetUser.username}**`)
            .addFields(
                { name: '📦 Offering', value: `**${itemName}** x${quantity}`, inline: true },
                { name: '⏰ Status', value: 'Pending Response', inline: true }
            )
            .setColor(0xFFA500)
            .setImage('attachment://Cultivation_trading_scene_1cd20d58.png')
            .setFooter({ text: `${targetUser.username}, use !accept or !decline to respond` });
        
        message.reply({ 
            content: `${targetUser}`, 
            embeds: [embed],
            files: ['./static/images/Cultivation_trading_scene_1cd20d58.png']
        });
        
        // Auto-expire trade after 5 minutes
        setTimeout(() => {
            if (pendingTrades.has(tradeId)) {
                pendingTrades.delete(tradeId);
            }
        }, 300000);
    });
}

async function handleAcceptCommand(message, db) {
    const userId = message.author.id;
    
    // Find pending trade for this user
    let tradeId = null;
    let trade = null;
    
    for (const [id, tradeData] of pendingTrades.entries()) {
        if (tradeData.receiver === userId) {
            tradeId = id;
            trade = tradeData;
            break;
        }
    }
    
    if (!trade) {
        return message.reply('❌ You have no pending trade offers!');
    }
    
    // Execute the trade
    db.serialize(() => {
        db.run('BEGIN TRANSACTION');
        
        // Remove item from sender
        db.get(`SELECT inventory FROM cultivation_users WHERE user_id = ?`, [trade.sender], (err, senderData) => {
            if (err) {
                db.run('ROLLBACK');
                console.error('Database error:', err);
                return message.reply('❌ Trade failed due to database error!');
            }
            
            let senderInventory = {};
            try {
                senderInventory = JSON.parse(senderData.inventory || '{}');
            } catch (error) {
                senderInventory = {};
            }
            
            // Verify sender still has the items
            if (!senderInventory[trade.item] || senderInventory[trade.item] < trade.quantity) {
                db.run('ROLLBACK');
                pendingTrades.delete(tradeId);
                return message.reply('❌ Trade failed! The sender no longer has enough items.');
            }
            
            // Remove from sender
            senderInventory[trade.item] -= trade.quantity;
            if (senderInventory[trade.item] === 0) {
                delete senderInventory[trade.item];
            }
            
            // Add to receiver
            db.get(`SELECT inventory FROM cultivation_users WHERE user_id = ?`, [userId], (err, receiverData) => {
                if (err) {
                    db.run('ROLLBACK');
                    console.error('Database error:', err);
                    return message.reply('❌ Trade failed due to database error!');
                }
                
                let receiverInventory = {};
                try {
                    receiverInventory = JSON.parse(receiverData?.inventory || '{}');
                } catch (error) {
                    receiverInventory = {};
                }
                
                receiverInventory[trade.item] = (receiverInventory[trade.item] || 0) + trade.quantity;
                
                // Update both inventories
                db.run(`UPDATE cultivation_users SET inventory = ? WHERE user_id = ?`, 
                    [JSON.stringify(senderInventory), trade.sender], (err) => {
                    if (err) {
                        db.run('ROLLBACK');
                        console.error('Database error:', err);
                        return message.reply('❌ Trade failed due to database error!');
                    }
                    
                    db.run(`UPDATE cultivation_users SET inventory = ? WHERE user_id = ?`, 
                        [JSON.stringify(receiverInventory), userId], (err) => {
                        if (err) {
                            db.run('ROLLBACK');
                            console.error('Database error:', err);
                            return message.reply('❌ Trade failed due to database error!');
                        }
                        
                        db.run('COMMIT');
                        pendingTrades.delete(tradeId);
                        
                        const embed = new EmbedBuilder()
                            .setTitle('✅ Trade Completed!')
                            .setDescription(`**${message.author.username}** received **${trade.item}** x${trade.quantity}`)
                            .setColor(0x00FF00)
                            .setImage('attachment://Cultivation_trading_scene_1cd20d58.png');
                        
                        message.reply({ 
                            embeds: [embed],
                            files: ['./static/images/Cultivation_trading_scene_1cd20d58.png']
                        });
                        
                        // Notify sender
                        try {
                            const senderUser = message.client.users.cache.get(trade.sender);
                            if (senderUser) {
                                senderUser.send(`✅ Your trade with **${message.author.username}** was completed! They received your **${trade.item}** x${trade.quantity}.`);
                            }
                        } catch (error) {
                            console.log('Could not DM sender about completed trade');
                        }
                    });
                });
            });
        });
    });
}

async function handleDeclineCommand(message) {
    const userId = message.author.id;
    
    // Find pending trade for this user
    let tradeId = null;
    let trade = null;
    
    for (const [id, tradeData] of pendingTrades.entries()) {
        if (tradeData.receiver === userId) {
            tradeId = id;
            trade = tradeData;
            break;
        }
    }
    
    if (!trade) {
        return message.reply('❌ You have no pending trade offers!');
    }
    
    pendingTrades.delete(tradeId);
    
    const embed = new EmbedBuilder()
        .setTitle('❌ Trade Declined')
        .setDescription(`**${message.author.username}** declined the trade offer`)
        .setColor(0xFF0000)
        .setImage('attachment://Cultivation_trading_scene_1cd20d58.png');
    
    message.reply({ 
        embeds: [embed],
        files: ['./static/images/Cultivation_trading_scene_1cd20d58.png']
    });
    
    // Notify sender
    try {
        const senderUser = message.client.users.cache.get(trade.sender);
        if (senderUser) {
            senderUser.send(`❌ **${message.author.username}** declined your trade offer for **${trade.item}** x${trade.quantity}.`);
        }
    } catch (error) {
        console.log('Could not DM sender about declined trade');
    }
}

// Cultivation Style Selection
async function handleStyleCommand(message, args, db) {
    const userId = message.author.id;
    
    if (args.length === 0) {
        // Show current style and available options
        db.get(`SELECT cultivation_style FROM cultivation_users WHERE user_id = ?`, [userId], (err, user) => {
            if (err) {
                console.error('Database error:', err);
                return message.reply('❌ Database error occurred!');
            }
            
            const currentStyle = user ? user.cultivation_style : 'Qi';
            
            const embed = new EmbedBuilder()
                .setTitle('🌟 Cultivation Styles')
                .setDescription('Choose your path of cultivation. Each style offers unique benefits and abilities.')
                .setColor(0x9932CC)
                .setImage('attachment://Meditating_cultivation_character_64235464.png')
                .addFields(
                    { 
                        name: '💪 Body Cultivation', 
                        value: `**${CULTIVATION_STYLES.Body.description}**\n• Health: +100%\n• Qi Efficiency: -20%\n• Special: ${CULTIVATION_STYLES.Body.specialAbility}`, 
                        inline: true 
                    },
                    { 
                        name: '🧠 Mind Cultivation', 
                        value: `**${CULTIVATION_STYLES.Mind.description}**\n• Health: +20%\n• Qi Efficiency: +50%\n• Special: ${CULTIVATION_STYLES.Mind.specialAbility}`, 
                        inline: true 
                    },
                    { 
                        name: '⚡ Qi Cultivation', 
                        value: `**${CULTIVATION_STYLES.Qi.description}**\n• Health: Normal\n• Qi Efficiency: Normal\n• Special: ${CULTIVATION_STYLES.Qi.specialAbility}`, 
                        inline: true 
                    },
                    { 
                        name: '⚔️ Sword Cultivation', 
                        value: `**${CULTIVATION_STYLES.Sword.description}**\n• Health: +30%\n• Qi Efficiency: +20%\n• Special: ${CULTIVATION_STYLES.Sword.specialAbility}`, 
                        inline: true 
                    }
                )
                .setFooter({ text: `Current Style: ${CULTIVATION_STYLES[currentStyle].name} | Use !style [type] to change` });
            
            message.reply({ 
                embeds: [embed],
                files: ['./static/images/Meditating_cultivation_character_64235464.png']
            });
        });
        return;
    }
    
    const newStyle = args[0].charAt(0).toUpperCase() + args[0].slice(1).toLowerCase();
    
    if (!CULTIVATION_STYLES[newStyle]) {
        return message.reply('❌ Invalid cultivation style! Choose from: Body, Mind, Qi, or Sword');
    }
    
    db.run(`UPDATE cultivation_users SET cultivation_style = ? WHERE user_id = ?`, 
        [newStyle, userId], function(err) {
        if (err) {
            console.error('Database error:', err);
            return message.reply('❌ Failed to update cultivation style!');
        }
        
        const style = CULTIVATION_STYLES[newStyle];
        const embed = new EmbedBuilder()
            .setTitle('🌟 Cultivation Style Changed!')
            .setDescription(`You have chosen the path of **${style.name}**\n\n*${style.description}*`)
            .addFields(
                { name: '✨ Special Ability', value: style.specialAbility, inline: true },
                { name: '❤️ Health Modifier', value: `${Math.round((style.healthMultiplier - 1) * 100)}%`, inline: true },
                { name: '⚡ Qi Efficiency', value: `${Math.round((style.qiEfficiency - 1) * 100)}%`, inline: true }
            )
            .setColor(0x9932CC)
            .setImage('attachment://Cultivation_breakthrough_energy_776494e7.png');
        
        message.reply({ 
            embeds: [embed],
            files: ['./static/images/Cultivation_breakthrough_energy_776494e7.png']
        });
    });
}

// Weapon Management
async function handleWeaponCommand(message, args, db) {
    const userId = message.author.id;
    
    if (args.length === 0) {
        // Show current weapon and available tiers with challenge requirements
        db.get(`SELECT weapon_tier, weapon_name, cultivation_level, missions_completed, spiritual_stones, qi_points, root_grade FROM cultivation_users WHERE user_id = ?`, [userId], (err, user) => {
            if (err) {
                console.error('Database error:', err);
                return message.reply('❌ Database error occurred!');
            }
            
            const currentTier = user ? user.weapon_tier : 'Huang';
            const currentName = user ? user.weapon_name : 'Basic Sword';
            const userLevel = user ? user.cultivation_level : 1;
            const userMissions = user ? user.missions_completed : 0;
            const userStones = user ? user.spiritual_stones : 0;
            const userQi = user ? user.qi_points : 100;
            const userRootGrade = user ? user.root_grade : 'Mortal';
            
            let description = `**Current Weapon:** ${currentName} (${WEAPON_TIERS[currentTier].name})\n\n**Weapon Trials & Requirements:**\n\n`;
            
            for (const [tier, info] of Object.entries(WEAPON_TIERS)) {
                let status = '🔓'; // Unlocked
                let challengeText = '';
                
                if (tier === 'Huang' || info.unlocked) {
                    status = '✅'; // Available
                } else if (info.requirement) {
                    const req = info.requirement;
                    let canUnlock = true;
                    let missingReqs = [];
                    
                    if (req.level && userLevel < req.level) {
                        canUnlock = false;
                        missingReqs.push(`Level ${req.level}`);
                    }
                    if (req.missions && userMissions < req.missions) {
                        canUnlock = false;
                        missingReqs.push(`${req.missions} missions`);
                    }
                    if (req.stones && userStones < req.stones) {
                        canUnlock = false;
                        missingReqs.push(`${req.stones} stones`);
                    }
                    if (req.qi && userQi < req.qi) {
                        canUnlock = false;
                        missingReqs.push(`${req.qi} qi`);
                    }
                    if (req.root_grade && userRootGrade !== req.root_grade) {
                        canUnlock = false;
                        missingReqs.push(`${req.root_grade} root grade`);
                    }
                    
                    if (canUnlock) {
                        status = '🔥'; // Ready for trial
                        challengeText = ` - **Ready for Trial!**`;
                    } else {
                        status = '🔒'; // Locked
                        challengeText = ` - Missing: ${missingReqs.join(', ')}`;
                    }
                }
                
                description += `${status} **${info.name}** (${info.power}x power)\n`;
                description += `*${info.challenge}*${challengeText}\n\n`;
            }
            
            const embed = new EmbedBuilder()
                .setTitle('⚔️ Weapon Trials System')
                .setDescription(description)
                .setColor(WEAPON_TIERS[currentTier].color)
                .addFields(
                    { name: '🔥 Ready for Trial', value: 'Use `*weapon-trial [tier]` to attempt', inline: true },
                    { name: '🔒 Locked', value: 'Complete requirements first', inline: true },
                    { name: '✅ Unlocked', value: 'Use `*weapon [tier] [name]` to equip', inline: true }
                )
                .setImage('attachment://Cultivation_artifacts_treasure_7d36164a.png')
                .setFooter({ text: 'Weapons must be earned through trials and challenges!' });
            
            message.reply({ 
                embeds: [embed],
                files: ['./static/images/Cultivation_artifacts_treasure_7d36164a.png']
            });
        });
        return;
    }
    
    if (args.length < 2) {
        return message.reply('❌ Usage: `*weapon [tier] [weapon name]`\nExample: `*weapon Xuan Shadow Blade`\nNote: Weapons must be unlocked through trials first!');
    }
    
    const tierInput = args[0].charAt(0).toUpperCase() + args[0].slice(1).toLowerCase();
    const weaponName = args.slice(1).join(' ');
    
    // Handle alternative tier names
    let tier = tierInput;
    if (tierInput === 'Yellow') tier = 'Huang';
    if (tierInput === 'Black') tier = 'Xuan';
    if (tierInput === 'Spirit') tier = 'Ling';
    if (tierInput === 'Immortal') tier = 'Xian';
    if (tierInput === 'Saint') tier = 'Sheng';
    if (tierInput === 'Divine') tier = 'Shen';
    
    if (!WEAPON_TIERS[tier]) {
        return message.reply('❌ Invalid weapon tier! Available tiers: Huang, Xuan, Ling, Xian, Sheng, Shen, Supreme, Primordial');
    }
    
    // Check if user has unlocked this weapon tier
    db.get(`SELECT unlocked_weapons, cultivation_level, missions_completed, spiritual_stones, qi_points, root_grade FROM cultivation_users WHERE user_id = ?`, [userId], (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return message.reply('❌ Database error occurred!');
        }
        
        if (!user) {
            return message.reply('❌ You must start cultivating first! Use `*cultivate`');
        }
        
        // Parse unlocked weapons (stored as JSON)
        let unlockedWeapons = [];
        try {
            unlockedWeapons = JSON.parse(user.unlocked_weapons || '["Huang"]'); // Huang is unlocked by default
        } catch (e) {
            unlockedWeapons = ['Huang'];
        }
        
        // Check if weapon tier is unlocked
        if (!unlockedWeapons.includes(tier)) {
            return message.reply(`🔒 **${WEAPON_TIERS[tier].name}** weapons are locked!\n\n**Challenge Required:** ${WEAPON_TIERS[tier].challenge}\n\nUse \`*weapon-trial ${tier}\` to attempt the trial and unlock this weapon tier.`);
        }
        
        // Weapon is unlocked, allow equipping
        db.run(`UPDATE cultivation_users SET weapon_tier = ?, weapon_name = ? WHERE user_id = ?`, 
            [tier, weaponName, userId], function(err) {
            if (err) {
                console.error('Database error:', err);
                return message.reply('❌ Failed to update weapon!');
            }
        
        const weaponInfo = WEAPON_TIERS[tier];
            const embed = new EmbedBuilder()
                .setTitle('⚔️ Weapon Acquired!')
                .setDescription(`You have equipped **${weaponName}**!`)
                .addFields(
                    { name: '🗡️ Weapon', value: weaponName, inline: true },
                    { name: '⭐ Tier', value: weaponInfo.name, inline: true },
                    { name: '💪 Power', value: `${weaponInfo.power}x`, inline: true }
                )
                .setColor(weaponInfo.color)
                .setImage('attachment://Cultivation_artifacts_treasure_7d36164a.png');
            
            message.reply({ 
                embeds: [embed],
                files: ['./static/images/Cultivation_artifacts_treasure_7d36164a.png']
            });
        });
    });
}

// Weapon Trial System
async function handleWeaponTrialCommand(message, args, db) {
    const userId = message.author.id;
    
    if (args.length === 0) {
        return message.reply('❌ Usage: `*weapon-trial [tier]`\nExample: `*weapon-trial Xuan`\nAttempt a trial to unlock higher tier weapons!');
    }
    
    const tierInput = args[0].charAt(0).toUpperCase() + args[0].slice(1).toLowerCase();
    
    // Handle alternative tier names
    let tier = tierInput;
    if (tierInput === 'Yellow') tier = 'Huang';
    if (tierInput === 'Black') tier = 'Xuan';
    if (tierInput === 'Spirit') tier = 'Ling';
    if (tierInput === 'Immortal') tier = 'Xian';
    if (tierInput === 'Saint') tier = 'Sheng';
    if (tierInput === 'Divine') tier = 'Shen';
    
    if (!WEAPON_TIERS[tier] || tier === 'Huang') {
        return message.reply('❌ Invalid weapon tier! Available trials: Xuan, Ling, Xian, Sheng, Shen, Supreme, Primordial');
    }
    
    const weaponInfo = WEAPON_TIERS[tier];
    
    db.get(`SELECT * FROM cultivation_users WHERE user_id = ?`, [userId], (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return message.reply('❌ Database error occurred!');
        }
        
        if (!user) {
            return message.reply('❌ You must start cultivating first! Use `*cultivate`');
        }
        
        // Parse unlocked weapons
        let unlockedWeapons = [];
        try {
            unlockedWeapons = JSON.parse(user.unlocked_weapons || '["Huang"]');
        } catch (e) {
            unlockedWeapons = ['Huang'];
        }
        
        // Check if already unlocked
        if (unlockedWeapons.includes(tier)) {
            return message.reply(`✅ **${weaponInfo.name}** weapons are already unlocked!\nUse \`*weapon ${tier} [name]\` to equip one.`);
        }
        
        // Check requirements
        const req = weaponInfo.requirement;
        let canAttempt = true;
        let missingReqs = [];
        
        if (req.level && user.cultivation_level < req.level) {
            canAttempt = false;
            missingReqs.push(`Level ${req.level}`);
        }
        if (req.missions && user.missions_completed < req.missions) {
            canAttempt = false;
            missingReqs.push(`${req.missions} missions completed`);
        }
        if (req.stones && user.spiritual_stones < req.stones) {
            canAttempt = false;
            missingReqs.push(`${req.stones} spiritual stones`);
        }
        if (req.qi && user.qi_points < req.qi) {
            canAttempt = false;
            missingReqs.push(`${req.qi} qi points`);
        }
        if (req.root_grade && user.root_grade !== req.root_grade) {
            canAttempt = false;
            missingReqs.push(`${req.root_grade} grade spiritual root`);
        }
        
        if (!canAttempt) {
            return message.reply(`🔒 **${weaponInfo.name} Trial** - Requirements not met!\n\n**Missing:** ${missingReqs.join(', ')}\n\n**Challenge:** ${weaponInfo.challenge}`);
        }
        
        // Attempt the trial!
        const trialSuccess = Math.random() > 0.3; // 70% success rate base
        
        if (trialSuccess) {
            // Add weapon tier to unlocked list
            unlockedWeapons.push(tier);
            
            // Consume resources if required
            let consumedStones = 0;
            let consumedQi = 0;
            
            if (req.stones) {
                consumedStones = req.stones;
            }
            if (req.qi) {
                consumedQi = req.qi;
            }
            
            db.run(`UPDATE cultivation_users SET 
                    unlocked_weapons = ?,
                    spiritual_stones = spiritual_stones - ?,
                    qi_points = qi_points - ?
                    WHERE user_id = ?`,
                   [JSON.stringify(unlockedWeapons), consumedStones, consumedQi, userId], (updateErr) => {
                if (updateErr) {
                    console.error('Database error:', updateErr);
                    return message.reply('❌ Failed to update trial results!');
                }
                
                const embed = new EmbedBuilder()
                    .setTitle('🏆 Trial Successful!')
                    .setDescription(`**${weaponInfo.challenge}** - COMPLETED!`)
                    .addFields(
                        { name: '⚔️ Unlocked', value: `${weaponInfo.name} Weapons`, inline: true },
                        { name: '💪 Power', value: `${weaponInfo.power}x multiplier`, inline: true },
                        { name: '💎 Cost', value: consumedStones > 0 ? `${consumedStones} stones` : 'None', inline: true },
                        { name: '🎯 Next Step', value: `Use \`*weapon ${tier} [name]\` to equip!`, inline: false }
                    )
                    .setColor(weaponInfo.color)
                    .setImage('attachment://Cultivation_artifacts_treasure_7d36164a.png');
                
                message.reply({ 
                    embeds: [embed],
                    files: ['./static/images/Cultivation_artifacts_treasure_7d36164a.png']
                });
            });
        } else {
            // Trial failed
            const embed = new EmbedBuilder()
                .setTitle('💥 Trial Failed!')
                .setDescription(`**${weaponInfo.challenge}** - You were not worthy...`)
                .addFields(
                    { name: '🔥 Trial', value: `${weaponInfo.name} Weapon Trial`, inline: true },
                    { name: '📉 Result', value: 'Failed - Try again!', inline: true },
                    { name: '💡 Advice', value: 'Train harder and attempt the trial again!', inline: false }
                )
                .setColor(0xFF4444)
                .setImage('attachment://Cultivation_artifacts_treasure_7d36164a.png');
            
            message.reply({ 
                embeds: [embed],
                files: ['./static/images/Cultivation_artifacts_treasure_7d36164a.png']
            });
        }
    });
}

// Health Regeneration Function
function regenerateHealth(user) {
    // Don't regenerate health if user is dead (under death penalty)
    if (checkDeathPenalty(user)) {
        return user;
    }
    
    if (!user.last_health_regen) {
        user.last_health_regen = new Date().toISOString();
        return user;
    }
    
    const now = Date.now();
    const lastRegen = new Date(user.last_health_regen).getTime();
    const minutesPassed = Math.floor((now - lastRegen) / 60000); // Minutes since last regen
    
    if (minutesPassed > 0 && user.health_points < user.max_health && user.health_points > 0) {
        // Base regeneration rate: 1% per minute
        let regenRate = 0.01;
        
        // Strength (Body) cultivators regenerate 50% faster
        const style = CULTIVATION_STYLES[user.cultivation_style || 'Qi'];
        if (user.cultivation_style === 'Body') {
            regenRate *= 1.5; // 1.5% per minute for Body cultivators
        }
        
        // Higher realms regenerate faster based on cultivation level
        const currentRealm = getCurrentRealm(user.cultivation_level);
        const realmBonus = 1 + (Math.floor(user.cultivation_level / 20) * 0.1); // +10% every 20 levels
        regenRate *= realmBonus;
        
        const regenAmount = Math.floor(user.max_health * regenRate) * minutesPassed;
        user.health_points = Math.min(user.max_health, user.health_points + regenAmount);
        user.last_health_regen = new Date().toISOString();
    }
    
    return user;
}

// Check Death Penalty
function checkDeathPenalty(user) {
    if (!user.death_penalty_until) return false;
    
    const now = Date.now();
    const penaltyEnd = new Date(user.death_penalty_until).getTime();
    
    return now < penaltyEnd;
}

// Mission System
async function handleMissionCommand(message, db, args) {
    const userId = message.author.id;
    
    // Parse optional arguments: multiplier and difficulty
    let missionMultiplier = 1;
    let forcedDifficulty = null;
    
    if (args.length > 0) {
        // First arg could be multiplier (number) or difficulty (1-7)
        for (let i = 0; i < args.length; i++) {
            const arg = args[i].toLowerCase();
            const num = parseInt(args[i]);
            
            // Check for multiplier (positive number, usually 1-10)
            if (!isNaN(num) && num > 0 && num <= 10 && !forcedDifficulty) {
                if (num >= 1 && num <= 7 && args[i-1] !== 'x' && !args[i].includes('x')) {
                    // This looks like difficulty (1-7)
                    forcedDifficulty = Math.max(1, Math.min(7, num));
                } else if (num > 7 || args[i].includes('x') || args[i-1] === 'x') {
                    // This looks like multiplier
                    missionMultiplier = Math.max(1, Math.min(10, num));
                }
            }
        }
    }
    
    db.get(`SELECT * FROM cultivation_users WHERE user_id = ?`, [userId], (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return message.reply('❌ Database error occurred!');
        }
        
        if (!user) {
            return message.reply('🌱 You need to start cultivating first! Use `!cultivate` to begin your journey.');
        }
        
        // Check death penalty
        if (checkDeathPenalty(user)) {
            const penaltyEnd = new Date(user.death_penalty_until);
            const timeLeft = Math.ceil((penaltyEnd.getTime() - Date.now()) / 60000); // Minutes left
            const hoursLeft = Math.floor(timeLeft / 60);
            const minutesLeft = timeLeft % 60;
            return message.reply(`💀 You are still dead! Revival in ${hoursLeft}h ${minutesLeft}m. You cannot take missions until you revive.`);
        }
        
        // Regenerate health
        user = regenerateHealth(user);
        
        // Update health in database if it changed
        if (user.health_points !== parseInt(user.health_points)) {
            db.run(`UPDATE cultivation_users SET health_points = ?, last_health_regen = ? WHERE user_id = ?`, 
                [user.health_points, user.last_health_regen, userId]);
        }
        
        
        const style = CULTIVATION_STYLES[user.cultivation_style];
        const currentRealm = getCurrentRealm(user.cultivation_level);
        
        // Mission danger levels with random selection
        const dangerLevels = [
            {
                name: 'Safe',
                emoji: '🟢',
                multiplier: 0.5,
                chance: 0.4,
                description: 'Low risk mission',
                level: 1
            },
            {
                name: 'Moderate',
                emoji: '🟡',
                multiplier: 1.0,
                chance: 0.3,
                description: 'Standard difficulty',
                level: 2
            },
            {
                name: 'Dangerous',
                emoji: '🟠',
                multiplier: 1.5,
                chance: 0.2,
                description: 'High risk, high reward',
                level: 3
            },
            {
                name: 'Risky',
                emoji: '🟠',
                multiplier: 2.0,
                chance: 0.05,
                description: 'Very risky endeavor',
                level: 4
            },
            {
                name: 'Extreme',
                emoji: '🔴',
                multiplier: 2.5,
                chance: 0.04,
                description: 'Extremely perilous',
                level: 5
            },
            {
                name: 'Deadly',
                emoji: '🔴',
                multiplier: 3.0,
                chance: 0.02,
                description: 'Life-threatening danger',
                level: 6
            },
            {
                name: 'Legendary',
                emoji: '🟣',
                multiplier: 4.0,
                chance: 0.01,
                description: 'Legendary danger level',
                level: 7
            }
        ];
        
        // Choose danger level based on forced difficulty or chances
        let selectedDanger;
        
        if (forcedDifficulty) {
            // Use forced difficulty level
            selectedDanger = dangerLevels.find(d => d.level === forcedDifficulty) || dangerLevels[0];
        } else {
            // Select random danger level based on weighted chance
            selectedDanger = dangerLevels[0]; // Default to Safe
            const dangerRoll = Math.random();
            let cumulativeChance = 0;
            
            for (const danger of dangerLevels) {
                cumulativeChance += danger.chance;
                if (dangerRoll <= cumulativeChance) {
                    selectedDanger = danger;
                    break;
                }
            }
        }
        
        // Base mission types
        // Calculate qi requirement for current level
        const currentLevelQiCost = calculateQiRequirement(user.cultivation_level);
        
        const baseMissionTypes = [
            { name: 'Herb Gathering', baseHealthCost: 50, reward: 'Spiritual Stones', baseAmount: Math.floor(currentRealm.stoneReward * 0.5) },
            { name: 'Beast Hunting', baseHealthCost: 100, reward: 'Cultivation Experience', baseAmount: Math.floor(currentLevelQiCost * 0.3) },
            { name: 'Dao Comprehension', baseHealthCost: 30, reward: 'Qi Points', baseAmount: Math.floor(user.qi_points * 0.2) },
            { name: 'Sect Protection', baseHealthCost: 150, reward: 'Rare Pills', baseAmount: 1 },
            { name: 'Ancient Ruins Exploration', baseHealthCost: 200, reward: 'Weapon Materials', baseAmount: 1 },
            { name: 'Demonic Beast Extermination', baseHealthCost: 180, reward: 'Spiritual Stones', baseAmount: Math.floor(currentRealm.stoneReward * 0.8) },
            { name: 'Treasure Hunt', baseHealthCost: 120, reward: 'Random Materials', baseAmount: 2 },
            { name: 'Escort Mission', baseHealthCost: 80, reward: 'Qi Points', baseAmount: Math.floor(user.qi_points * 0.15) }
        ];
        
        const baseMission = baseMissionTypes[Math.floor(Math.random() * baseMissionTypes.length)];
        
        // Apply danger level modifiers and mission multiplier
        const totalMultiplier = selectedDanger.multiplier * missionMultiplier;
        const mission = {
            name: `${selectedDanger.emoji} ${baseMission.name}${missionMultiplier > 1 ? ` x${missionMultiplier}` : ''}`,
            healthCost: Math.floor(baseMission.baseHealthCost * totalMultiplier),
            reward: baseMission.reward,
            amount: Math.floor(baseMission.baseAmount * totalMultiplier),
            danger: selectedDanger.name,
            dangerDescription: selectedDanger.description,
            dangerEmoji: selectedDanger.emoji
        };
        const adjustedHealthCost = Math.floor(mission.healthCost * style.healthMultiplier);
        
        // Check if user has enough health (minimum 5% of max health)
        const minHealth = Math.floor(user.max_health * 0.05);
        const healthAfterMission = user.health_points - adjustedHealthCost;
        
        if (healthAfterMission < minHealth) {
            return message.reply(`💀 This mission would bring your health below 5%! You need at least ${adjustedHealthCost + minHealth} health points for this mission.\nCurrent health: ${user.health_points}/${user.max_health} (Minimum: ${minHealth})`);
        }
        
        // Mission success calculation based on danger level
        const baseSuccessRate = 0.85; // 85% base success rate
        const dangerPenalty = {
            'Safe': 0.1,      // 95% success rate
            'Moderate': 0.0,  // 85% success rate  
            'Dangerous': -0.15, // 70% success rate
            'Risky': -0.25,    // 60% success rate
            'Extreme': -0.3,   // 55% success rate
            'Deadly': -0.4,    // 45% success rate
            'Legendary': -0.45  // 40% success rate
        };
        
        const successRate = baseSuccessRate + dangerPenalty[mission.danger];
        const missionSuccess = Math.random() <= successRate;
        
        // Calculate health costs based on success/failure
        let actualHealthCost;
        let missionOutcome;
        
        if (missionSuccess) {
            // Success: lose normal health cost
            actualHealthCost = adjustedHealthCost;
            missionOutcome = 'success';
        } else {
            // Failure: lose more health (150% of original cost)
            actualHealthCost = Math.floor(adjustedHealthCost * 1.5);
            missionOutcome = 'failure';
        }
        
        // Execute mission with actual health cost
        const newHealth = user.health_points - actualHealthCost;
        const newMissions = missionSuccess ? user.missions_completed + 1 : user.missions_completed;
        
        // Check if user dies (health drops to 0 or below)
        const actualNewHealth = Math.max(0, newHealth);
        let deathPenalty = null;
        
        if (actualNewHealth === 0) {
            // Set 4-hour death penalty
            deathPenalty = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(); // 4 hours from now
            missionOutcome = 'death';
        }
        
        let updateQuery, updateParams;
        
        if (deathPenalty) {
            updateQuery = `UPDATE cultivation_users SET health_points = ?, missions_completed = ?, last_mission = ?, death_penalty_until = ? WHERE user_id = ?`;
            updateParams = [actualNewHealth, newMissions, new Date().toISOString(), deathPenalty, userId];
        } else {
            updateQuery = `UPDATE cultivation_users SET health_points = ?, missions_completed = ?, last_mission = ? WHERE user_id = ?`;
            updateParams = [actualNewHealth, newMissions, new Date().toISOString(), userId];
        }
        
        // Apply mission rewards (only if successful and not dead)
        if (!deathPenalty && missionSuccess) {
            if (mission.reward === 'Spiritual Stones') {
                updateQuery = `UPDATE cultivation_users SET health_points = ?, missions_completed = ?, last_mission = ?, spiritual_stones = spiritual_stones + ? WHERE user_id = ?`;
                updateParams = [actualNewHealth, newMissions, new Date().toISOString(), mission.amount, userId];
            } else if (mission.reward === 'Qi Points') {
                updateQuery = `UPDATE cultivation_users SET health_points = ?, missions_completed = ?, last_mission = ?, qi_points = qi_points + ? WHERE user_id = ?`;
                updateParams = [actualNewHealth, newMissions, new Date().toISOString(), mission.amount, userId];
            } else if (mission.reward === 'Cultivation Experience') {
                // Grant additional qi points as cultivation experience
                const expReward = Math.floor(mission.amount * 2); // Double the base amount for experience
                updateQuery = `UPDATE cultivation_users SET health_points = ?, missions_completed = ?, last_mission = ?, qi_points = qi_points + ? WHERE user_id = ?`;
                updateParams = [actualNewHealth, newMissions, new Date().toISOString(), expReward, userId];
                mission.amount = expReward; // Update display amount
                mission.reward = 'Qi Points (Experience)';
            } else if (mission.reward === 'Rare Pills' || mission.reward === 'Weapon Materials' || mission.reward === 'Random Materials') {
                // Add actual items to inventory
                let inventory = {};
                try {
                    inventory = JSON.parse(user.inventory || '{}');
                } catch (error) {
                    inventory = {};
                }
                
                // Add items to inventory
                const itemName = mission.reward;
                inventory[itemName] = (inventory[itemName] || 0) + mission.amount;
                
                updateQuery = `UPDATE cultivation_users SET health_points = ?, missions_completed = ?, last_mission = ?, inventory = ? WHERE user_id = ?`;
                updateParams = [actualNewHealth, newMissions, new Date().toISOString(), JSON.stringify(inventory), userId];
            }
        }
        
        db.run(updateQuery, updateParams, function(err) {
            if (err) {
                console.error('Database error:', err);
                return message.reply('❌ Mission failed due to database error!');
            }
            
            let embed;
            
            if (deathPenalty) {
                // Death message
                embed = new EmbedBuilder()
                    .setTitle('💀 Mission Failed - Death!')
                    .setDescription(`**${mission.name}** - You pushed too hard and perished!`)
                    .addFields(
                        { name: '⚠️ Danger Level', value: `${mission.dangerEmoji} ${mission.danger}`, inline: true },
                        { name: '❤️ Health Lost', value: `${actualHealthCost} HP`, inline: true },
                        { name: '💀 Status', value: 'Dead', inline: true },
                        { name: '⏰ Revival Time', value: '4 hours', inline: true },
                        { name: '❌ Mission Outcome', value: 'Critical Failure - Death', inline: true },
                        { name: '📉 Success Rate', value: `${Math.round(successRate * 100)}%`, inline: true },
                        { name: '🚫 Death Penalty', value: 'Cannot take missions, cultivate, or perform actions until revival', inline: false }
                    )
                    .setColor(0xFF0000)
                    .setImage('attachment://Cultivation_realm_landscape_742615ac.png')
                    .setFooter({ text: 'The mission failure cost you everything!' });
            } else if (missionSuccess) {
                // Success message
                embed = new EmbedBuilder()
                    .setTitle('🎯 Mission Completed!')
                    .setDescription(`**${mission.name}** - Success!`)
                    .addFields(
                        { name: '⚠️ Danger Level', value: `${mission.dangerEmoji} ${mission.danger}`, inline: true },
                        { name: '💰 Reward', value: `${mission.amount} ${mission.reward}`, inline: true },
                        { name: '❤️ Health Cost', value: `${actualHealthCost} HP (-30% for success)`, inline: true },
                        { name: '📊 Missions Completed', value: newMissions.toString(), inline: true },
                        { name: '❤️ Current Health', value: `${actualNewHealth}/${user.max_health}`, inline: true },
                        { name: '📈 Success Rate', value: `${Math.round(successRate * 100)}%`, inline: true }
                    )
                    .setColor(actualNewHealth < user.max_health * 0.2 ? 0xFFD700 : 0x00FF00)
                    .setImage('attachment://Cultivation_realm_landscape_742615ac.png')
                    .setFooter({ text: `Excellent work! Reduced health cost due to success.` });
            } else {
                // Failure message (but not death)
                embed = new EmbedBuilder()
                    .setTitle('❌ Mission Failed!')
                    .setDescription(`**${mission.name}** - Failed!`)
                    .addFields(
                        { name: '⚠️ Danger Level', value: `${mission.dangerEmoji} ${mission.danger}`, inline: true },
                        { name: '💰 Reward', value: 'None (Failed)', inline: true },
                        { name: '❤️ Health Cost', value: `${actualHealthCost} HP (+30% for failure)`, inline: true },
                        { name: '📊 Missions Completed', value: newMissions.toString(), inline: true },
                        { name: '❤️ Current Health', value: `${actualNewHealth}/${user.max_health}`, inline: true },
                        { name: '📉 Success Rate', value: `${Math.round(successRate * 100)}%`, inline: true },
                        { name: '💡 Lesson', value: 'Failure costs more health but teaches valuable lessons', inline: false }
                    )
                    .setColor(0xFF8C00)
                    .setImage('attachment://Cultivation_realm_landscape_742615ac.png')
                    .setFooter({ text: `Mission failed. Higher health cost due to complications.` });
            }
            
            message.reply({ 
                embeds: [embed],
                files: ['./static/images/Cultivation_realm_landscape_742615ac.png']
            });
        });
    });
}

// Health Management
async function handleHealthCommand(message, db) {
    const userId = message.author.id;
    
    db.get(`SELECT * FROM cultivation_users WHERE user_id = ?`, [userId], (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return message.reply('❌ Database error occurred!');
        }
        
        if (!user) {
            return message.reply('🌱 You need to start cultivating first! Use `!cultivate` to begin your journey.');
        }
        
        // Check if user is dead
        if (checkDeathPenalty(user)) {
            const penaltyEnd = new Date(user.death_penalty_until);
            const timeLeft = Math.ceil((penaltyEnd.getTime() - Date.now()) / 60000);
            const hoursLeft = Math.floor(timeLeft / 60);
            const minutesLeft = timeLeft % 60;
            
            const embed = new EmbedBuilder()
                .setTitle('💀 Death Status')
                .setDescription('You have perished from overexertion!')
                .addFields(
                    { name: '💀 Status', value: 'Dead', inline: true },
                    { name: '⏰ Revival Time', value: `${hoursLeft}h ${minutesLeft}m`, inline: true },
                    { name: '❤️ Health', value: '0/1000 (Dead)', inline: true },
                    { name: '🚫 Restrictions', value: 'Cannot cultivate, take missions, or perform actions until revival', inline: false }
                )
                .setColor(0x000000)
                .setImage('attachment://Meditating_cultivation_character_64235464.png');
            
            return message.reply({ 
                embeds: [embed],
                files: ['./static/images/Meditating_cultivation_character_64235464.png']
            });
        }
        
        // Regenerate health
        const originalHealth = user.health_points;
        user = regenerateHealth(user);
        
        // Update health in database if it changed
        if (user.health_points !== originalHealth) {
            db.run(`UPDATE cultivation_users SET health_points = ?, last_health_regen = ? WHERE user_id = ?`, 
                [user.health_points, user.last_health_regen, userId]);
        }
        
        const healthPercent = Math.round((user.health_points / user.max_health) * 100);
        const style = CULTIVATION_STYLES[user.cultivation_style];
        const currentRealm = getCurrentRealm(user.cultivation_level);
        
        // Calculate regeneration rate for display
        let baseRegenRate = 1.0; // 1% per minute base
        if (user.cultivation_style === 'Body') {
            baseRegenRate *= 1.5; // Body cultivators regenerate 50% faster
        }
        const realmBonus = 1 + (Math.floor(user.cultivation_level / 20) * 0.1);
        const totalRegenRate = baseRegenRate * realmBonus;
        
        let healthBar = '';
        const barLength = 20;
        const filledBars = Math.round((user.health_points / user.max_health) * barLength);
        
        for (let i = 0; i < barLength; i++) {
            if (i < filledBars) {
                healthBar += '█';
            } else {
                healthBar += '░';
            }
        }
        
        const embed = new EmbedBuilder()
            .setTitle('❤️ Health Status')
            .setDescription(`**${style.name}** provides +${Math.round((style.healthMultiplier - 1) * 100)}% health bonus`)
            .addFields(
                { name: '💖 Current Health', value: `${user.health_points}/${user.max_health} (${healthPercent}%)`, inline: true },
                { name: '⚡ Regen Rate', value: `${totalRegenRate.toFixed(1)}% per minute (${Math.floor(user.max_health * totalRegenRate / 100)} HP/min)`, inline: true },
                { name: '🔄 Status', value: originalHealth !== user.health_points ? `+${user.health_points - originalHealth} HP restored!` : user.health_points < user.max_health ? 'Regenerating...' : 'Full Health', inline: true },
                { name: '📊 Health Bar', value: `\`${healthBar}\``, inline: false },
                { name: '💡 Recovery Bonuses', value: `${user.cultivation_style === 'Body' ? '🥊 Body Style: +50% regeneration\n' : ''}${realmBonus > 1 ? `🏮 Realm Bonus: +${Math.round((realmBonus - 1) * 100)}% regeneration\n` : ''}💊 Use healing pills for instant recovery\n⚠️ Avoid missions when below 20% health`, inline: false }
            )
            .setColor(healthPercent > 70 ? 0x00FF00 : healthPercent > 30 ? 0xFFD700 : 0xFF0000)
            .setImage('attachment://Meditating_cultivation_character_64235464.png');
        
        message.reply({ 
            embeds: [embed],
            files: ['./static/images/Meditating_cultivation_character_64235464.png']
        });
    });
}

// Root Potions Shop
async function handleRootPotionsCommand(message, db) {
    const userId = message.author.id;
    
    db.get(`SELECT spiritual_stones, root_grade FROM cultivation_users WHERE user_id = ?`, [userId], (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return message.reply('❌ Database error occurred!');
        }
        
        if (!user) {
            return message.reply('🌱 You need to start cultivating first! Use `!cultivate` to begin your journey.');
        }
        
        const currentGrade = user.root_grade || 'Mortal';
        let description = `**Your Current Root Grade:** ${currentGrade} (${ROOT_GRADES[currentGrade].description})\n`;
        description += `**Your Spiritual Stones:** ${user.spiritual_stones}\n\n`;
        description += `**Available Enhancement Potions:**\n\n`;
        
        for (const [potionName, potion] of Object.entries(ROOT_POTIONS)) {
            const canUpgrade = currentGrade === potion.fromGrade;
            const statusIcon = canUpgrade ? '✅' : '❌';
            const materials = potion.materials.join(', ');
            
            description += `${statusIcon} **${potion.name}** (${potion.rarity})\n`;
            description += `${potion.description}\n`;
            description += `💎 Cost: ${potion.cost} stones | 🧪 Materials: ${materials}\n\n`;
        }
        
        const embed = new EmbedBuilder()
            .setTitle('🧪 Root Enhancement Potions')
            .setDescription(description)
            .setColor(ROOT_GRADES[currentGrade].color)
            .setImage('attachment://Cultivation_realm_landscape_742615ac.png')
            .setFooter({ text: 'Use *upgrade-root [potion name] to enhance your spiritual roots' });
        
        message.reply({ 
            embeds: [embed],
            files: ['./static/images/Cultivation_realm_landscape_742615ac.png']
        });
    });
}

// Upgrade Spiritual Root
async function handleUpgradeRootCommand(message, args, db) {
    const userId = message.author.id;
    
    if (args.length === 0) {
        return message.reply('❌ Usage: `!upgrade-root [potion name]`\nExample: `!upgrade-root Root Cleansing Pill`');
    }
    
    const potionName = args.join(' ');
    const potion = ROOT_POTIONS[potionName];
    
    if (!potion) {
        return message.reply('❌ Invalid potion name! Use `!root-potions` to see available potions.');
    }
    
    db.get(`SELECT * FROM cultivation_users WHERE user_id = ?`, [userId], (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return message.reply('❌ Database error occurred!');
        }
        
        if (!user) {
            return message.reply('🌱 You need to start cultivating first! Use `!cultivate` to begin your journey.');
        }
        
        const currentGrade = user.root_grade || 'Mortal';
        
        // Check if user can upgrade with this potion
        if (currentGrade !== potion.fromGrade) {
            return message.reply(`❌ You cannot use ${potion.name}! Your current grade is ${currentGrade}, but this potion requires ${potion.fromGrade} grade.`);
        }
        
        // Check if user has enough spiritual stones
        if (user.spiritual_stones < potion.cost) {
            return message.reply(`❌ You need ${potion.cost} spiritual stones but only have ${user.spiritual_stones}!`);
        }
        
        // Check materials in inventory
        const inventory = JSON.parse(user.inventory || '{}');
        const missingMaterials = [];
        
        for (const material of potion.materials) {
            if (!inventory[material] || inventory[material] < 1) {
                missingMaterials.push(material);
            }
        }
        
        if (missingMaterials.length > 0) {
            return message.reply(`❌ You are missing required materials: ${missingMaterials.join(', ')}\nYou can find these through missions or purchase them from the shop!`);
        }
        
        // Perform upgrade
        const newStones = user.spiritual_stones - potion.cost;
        const newInventory = { ...inventory };
        
        // Remove materials from inventory
        for (const material of potion.materials) {
            newInventory[material] = (newInventory[material] || 0) - 1;
            if (newInventory[material] <= 0) {
                delete newInventory[material];
            }
        }
        
        db.run(`UPDATE cultivation_users SET root_grade = ?, spiritual_stones = ?, inventory = ? WHERE user_id = ?`, 
            [potion.toGrade, newStones, JSON.stringify(newInventory), userId], function(err) {
            if (err) {
                console.error('Database error:', err);
                return message.reply('❌ Failed to upgrade spiritual root!');
            }
            
            const newGrade = ROOT_GRADES[potion.toGrade];
            const oldGrade = ROOT_GRADES[potion.fromGrade];
            
            const embed = new EmbedBuilder()
                .setTitle('🌟 Spiritual Root Enhanced!')
                .setDescription(`Your spiritual root has been successfully upgraded!`)
                .addFields(
                    { name: '📈 Grade Upgrade', value: `${potion.fromGrade} → ${potion.toGrade}`, inline: true },
                    { name: '⚡ Power Multiplier', value: `${oldGrade.multiplier}x → ${newGrade.multiplier}x`, inline: true },
                    { name: '💰 Cost', value: `${potion.cost} stones`, inline: true },
                    { name: '✨ New Description', value: newGrade.description, inline: false },
                    { name: '💎 Remaining Stones', value: newStones.toString(), inline: true }
                )
                .setColor(potion.color)
                .setImage('attachment://Cultivation_breakthrough_energy_776494e7.png')
                .setFooter({ text: 'Your cultivation potential has increased dramatically!' });
            
            message.reply({ 
                embeds: [embed],
                files: ['./static/images/Cultivation_breakthrough_energy_776494e7.png']
            });
        });
    });
}

// Suppress Command - Toggle Realm Suppression
async function handleSuppressCommand(message, db) {
    const userId = message.author.id;
    
    db.get(`SELECT * FROM cultivation_users WHERE user_id = ?`, [userId], (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return message.reply('❌ Database error occurred!');
        }
        
        if (!user) {
            return message.reply('🌱 You need to start cultivating first! Use `*cultivate` to begin your journey.');
        }
        
        const currentRealm = getCurrentRealm(user.cultivation_level);
        const currentSuppression = user.realm_suppression === 1;
        const newSuppression = currentSuppression ? 0 : 1;
        
        db.run(`UPDATE cultivation_users SET realm_suppression = ? WHERE user_id = ?`, 
               [newSuppression, userId], (updateErr) => {
            if (updateErr) {
                console.error('Database error:', updateErr);
                return message.reply('❌ Failed to toggle realm suppression!');
            }
            
            const { EmbedBuilder } = require('discord.js');
            const embed = new EmbedBuilder()
                .setTitle(newSuppression ? '🔒 Realm Suppression Activated' : '🔓 Realm Suppression Deactivated')
                .setDescription(newSuppression ? 
                    '**You have chosen to suppress your cultivation realm!**\n\n*You will no longer automatically breakthrough when your qi exceeds your level capacity. This allows you to build a stronger foundation by accumulating more qi, potentially enabling multi-level breakthroughs later.*' :
                    '**You have released your realm suppression!**\n\n*Your cultivation will now proceed normally. Automatic small breakthroughs will occur when your qi exceeds your level capacity.*')
                .addFields(
                    { name: '🧘 Current Level', value: user.cultivation_level.toString(), inline: true },
                    { name: '🏮 Current Realm', value: currentRealm.name, inline: true },
                    { name: '💧 Current Qi', value: `${user.qi_points}/${calculateMaxQi(user.cultivation_level)}`, inline: true },
                    { name: '🔒 Suppression Status', value: newSuppression ? 'Active' : 'Inactive', inline: true },
                    { name: '💡 Benefits', value: newSuppression ? 
                        'Build stronger foundation\nAccumulate excess qi\nChance for multi-breakthrough' :
                        'Normal progression\nAutomatic small breakthroughs\nStandard cultivation path', 
                        inline: true },
                    { name: '⚠️ Note', value: newSuppression ? 
                        'With 1.5x qi and luck (20%), you can skip multiple levels at once!' :
                        'You will breakthrough naturally when qi exceeds capacity.',
                        inline: false }
                )
                .setColor(newSuppression ? 0x8B0000 : 0x32CD32)
                .setImage('attachment://Meditating_cultivation_character_64235464.png');
            
            message.reply({ 
                embeds: [embed],
                files: ['./static/images/Meditating_cultivation_character_64235464.png']
            });
        });
    });
}

module.exports = {
    handleCultivateCommand,
    handleBreakthroughCommand,
    handleProfileCommand,
    handleSpiritualRootCommand,
    handleSectCommand,
    handleShopCommand,
    showShopCategory,
    handleStrongestCommand,
    handleRichestCommand,
    handleInventoryCommand,
    handleTradeCommand,
    handleAcceptCommand,
    handleDeclineCommand,
    handleStyleCommand,
    handleWeaponCommand,
    handleWeaponTrialCommand,
    handleMissionCommand,
    handleHealthCommand,
    handleRootPotionsCommand,
    handleUpgradeRootCommand,
    handleSuppressCommand,
    getCurrentRealm,
    APOTHEOSIS_REALMS,
    WEAPON_TIERS,
    CULTIVATION_STYLES,
    ROOT_POTIONS,
    SPIRITUAL_ROOTS,
    CULTIVATION_SECTS,
    SHOP_ITEMS,
    PILL_SHOP,
    ARTIFACT_SHOP,
    TECHNIQUE_SHOP,
    pendingTrades
};