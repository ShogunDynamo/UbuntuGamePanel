const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

// Cultivation realms and requirements
const CULTIVATION_REALMS = {
    1: { name: 'Mortal', maxLevel: 10, qiCost: 50, stoneReward: 1 },
    11: { name: 'Body Refining', maxLevel: 20, qiCost: 100, stoneReward: 2 },
    21: { name: 'Qi Condensation', maxLevel: 30, qiCost: 200, stoneReward: 5 },
    31: { name: 'Foundation Building', maxLevel: 40, qiCost: 400, stoneReward: 10 },
    41: { name: 'Core Formation', maxLevel: 50, qiCost: 800, stoneReward: 20 },
    51: { name: 'Nascent Soul', maxLevel: 60, qiCost: 1600, stoneReward: 50 },
    61: { name: 'Soul Transformation', maxLevel: 70, qiCost: 3200, stoneReward: 100 },
    71: { name: 'Void Refinement', maxLevel: 80, qiCost: 6400, stoneReward: 200 },
    81: { name: 'Integration', maxLevel: 90, qiCost: 12800, stoneReward: 500 },
    91: { name: 'Mahayana', maxLevel: 100, qiCost: 25600, stoneReward: 1000 },
    101: { name: 'True Immortal', maxLevel: 999, qiCost: 50000, stoneReward: 2000 }
};

function getCurrentRealm(level) {
    const realmKeys = Object.keys(CULTIVATION_REALMS).map(Number).sort((a, b) => b - a);
    for (const key of realmKeys) {
        if (level >= key) {
            return CULTIVATION_REALMS[key];
        }
    }
    return CULTIVATION_REALMS[1];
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
        
        if (lastCultivation && (now - lastCultivation) < cooldown) {
            const timeLeft = Math.ceil((cooldown - (now - lastCultivation)) / 60000);
            return message.reply(`⏰ You must wait ${timeLeft} more minutes before cultivating again!`);
        }
        
        if (user.qi_points < 20) {
            return message.reply('💧 You need at least 20 Qi points to cultivate! Wait for natural regeneration.');
        }
        
        // Cultivation attempt with manhwa-style encounters
        const cultivationRoll = Math.random();
        const qiUsed = Math.min(user.qi_points, 20 + Math.floor(user.cultivation_level / 10) * 5);
        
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
            let stonesGained = 0;
            let specialReward = null;
            let encounterMessage = '';
            
            // Apply encounter bonuses
            switch (encounterType) {
                case 'divine_enlightenment':
                    expGained *= 10;
                    stonesGained = 100;
                    specialReward = 'Divine comprehension flooded your mind!';
                    encounterMessage = '✨ **DIVINE ENLIGHTENMENT** ✨\n*The heavens themselves opened before you, revealing profound truths of the dao!*';
                    break;
                case 'ancient_inheritance':
                    expGained *= 5;
                    stonesGained = 50;
                    specialReward = 'You discovered an ancient cultivation technique!';
                    encounterMessage = '🏛️ **ANCIENT INHERITANCE** 🏛️\n*You stumbled upon the tomb of an ancient cultivator and inherited their legacy!*';
                    break;
                case 'spiritual_encounter':
                    expGained *= 3;
                    stonesGained = 25;
                    specialReward = 'A spiritual beast shared its wisdom!';
                    encounterMessage = '🦋 **SPIRITUAL ENCOUNTER** 🦋\n*A mysterious spiritual creature appeared and granted you its blessing!*';
                    break;
                case 'fortunate_insight':
                    expGained *= 2;
                    stonesGained = 10;
                    specialReward = 'You gained sudden insight into cultivation!';
                    encounterMessage = '💡 **FORTUNATE INSIGHT** 💡\n*A flash of inspiration illuminated your path forward!*';
                    break;
                case 'qi_surge':
                    expGained = Math.floor(expGained * 1.5);
                    stonesGained = 5;
                    specialReward = 'Your qi surged with unusual power!';
                    encounterMessage = '⚡ **QI SURGE** ⚡\n*Your cultivation session was blessed with abundant spiritual energy!*';
                    break;
                default:
                    // Normal success - random stone chance
                    const stoneChance = Math.random();
                    if (stoneChance < 0.1) stonesGained = 3;
                    else if (stoneChance < 0.3) stonesGained = 1;
                    encounterMessage = '*You steadily absorb spiritual energy from the surrounding heaven and earth...*';
                    break;
            }
            
            db.run(`UPDATE cultivation_users 
                    SET qi_points = qi_points - ?, 
                        spiritual_stones = spiritual_stones + ?,
                        last_cultivation = CURRENT_TIMESTAMP
                    WHERE user_id = ?`, 
                   [qiUsed, stonesGained, userId]);
            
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
                    { name: '💫 Experience Gained', value: `+${expGained} EXP`, inline: true },
                    { name: '💧 Qi Consumed', value: `-${qiUsed} points`, inline: true },
                    { name: '💎 Spiritual Stones', value: `+${stonesGained}`, inline: true },
                    { name: '🏮 Current Realm', value: `${currentRealm.name} (Level ${user.cultivation_level})`, inline: false }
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
        
        // Check if at realm boundary
        const isRealmBreakthrough = nextRealm.name !== currentRealm.name;
        const requiredStones = isRealmBreakthrough ? currentRealm.stoneReward * 5 : currentRealm.stoneReward;
        
        if (user.spiritual_stones < requiredStones) {
            return message.reply(`💎 You need ${requiredStones} spiritual stones for breakthrough! Current: ${user.spiritual_stones}`);
        }
        
        // Breakthrough attempt
        const baseSuccessRate = isRealmBreakthrough ? 0.4 : 0.7;
        const success = Math.random() < baseSuccessRate;
        
        if (success) {
            db.run(`UPDATE cultivation_users 
                    SET cultivation_level = cultivation_level + 1,
                        spiritual_stones = spiritual_stones - ?,
                        breakthrough_attempts = 0
                    WHERE user_id = ?`, 
                   [requiredStones, userId]);
            
            const embed = new EmbedBuilder()
                .setTitle('🌟 Breakthrough Success!')
                .setColor('#ffd700')
                .setDescription(`Congratulations! You've advanced to the next level!`)
                .addFields(
                    { name: '📈 New Level', value: `${nextLevel}`, inline: true },
                    { name: '🏮 Realm', value: nextRealm.name, inline: true },
                    { name: '💎 Stones Used', value: `${requiredStones}`, inline: true }
                );
            
            if (isRealmBreakthrough) {
                embed.setDescription(`🎉 **REALM BREAKTHROUGH!** 🎉\nYou've ascended to the ${nextRealm.name} realm!`);
                embed.setThumbnail('https://i.imgur.com/breakthrough.gif');
            }
            
            message.reply({ embeds: [embed] });
        } else {
            db.run(`UPDATE cultivation_users 
                    SET spiritual_stones = spiritual_stones - ?,
                        breakthrough_attempts = breakthrough_attempts + 1
                    WHERE user_id = ?`, 
                   [Math.floor(requiredStones / 2), userId]);
            
            const embed = new EmbedBuilder()
                .setTitle('💥 Breakthrough Failed!')
                .setColor('#ff0000')
                .setDescription(`Your breakthrough attempt failed! The heavens reject your advancement.`)
                .addFields(
                    { name: '💎 Stones Lost', value: `${Math.floor(requiredStones / 2)}`, inline: true },
                    { name: '🔄 Attempts', value: `${user.breakthrough_attempts + 1}`, inline: true }
                )
                .setFooter({ text: 'Gather more spiritual stones and try again!' });
            
            message.reply({ embeds: [embed] });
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
        
        // Calculate time since last cultivation
        const lastCult = user.last_cultivation ? new Date(user.last_cultivation) : null;
        const timeSince = lastCult ? Math.floor((Date.now() - lastCult.getTime()) / 60000) : 'Never';
        
        const embed = new EmbedBuilder()
            .setTitle(`🧙‍♂️ ${targetUser.username}'s Cultivation Profile`)
            .setColor('#9932cc')
            .setThumbnail(targetUser.displayAvatarURL())
            .addFields(
                { name: '🏮 Current Realm', value: currentRealm.name, inline: true },
                { name: '📊 Level', value: `${user.cultivation_level}`, inline: true },
                { name: '💧 Qi Points', value: `${user.qi_points}/1000`, inline: true },
                { name: '💎 Spiritual Stones', value: `${user.spiritual_stones}`, inline: true },
                { name: '🏛️ Sect', value: user.sect, inline: true },
                { name: '⚡ Breakthrough Attempts', value: `${user.breakthrough_attempts}`, inline: true },
                { name: '🕐 Last Cultivation', value: typeof timeSince === 'number' ? `${timeSince} minutes ago` : timeSince, inline: true },
                { name: '🎯 Next Realm', value: nextRealm.name !== currentRealm.name ? nextRealm.name : 'Same Realm', inline: true }
            )
            .setFooter({ text: 'Continue your cultivation journey to reach immortality!' });
        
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
    'Mortal': { multiplier: 1.0, color: '#808080', rarity: 0.6 },
    'Earth': { multiplier: 1.2, color: '#8B4513', rarity: 0.25 },
    'Heaven': { multiplier: 1.5, color: '#FFD700', rarity: 0.1 },
    'Divine': { multiplier: 2.0, color: '#FF1493', rarity: 0.04 },
    'Primordial': { multiplier: 3.0, color: '#9400D3', rarity: 0.01 }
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
    'barrier_pill': { name: '🟠 Barrier Breaking Pill', rank: 'Epic', price: 75, currency: 'stones', effects: { breakthrough_chance: 0.3 }, description: '• Increases breakthrough success by 30%\n• Shatters bottlenecks like morning frost' },
    'soul_pill': { name: '🟣 Soul Strengthening Pill', rank: 'Legendary', price: 150, currency: 'stones', effects: { soul_power: 1.8 }, description: '• Permanently increases soul power\n• Forged in the depths of the soul realm' },
    'immortal_essence': { name: '✨ Drop of Immortal Essence', rank: 'Mythic', price: 2000, currency: 'stones', effects: { instant_breakthrough: 1 }, description: '• Guarantees next breakthrough attempt\n• A single drop contains eons of cultivation' }
};

const ARTIFACT_SHOP = {
    'spirit_sword': { name: '⚔️ Ethereal Spirit Sword', rank: 'Epic', price: 500, currency: 'stones', effects: { attack_power: 2.0 }, description: '• Ancient sword that channels spiritual energy\n• Forged in celestial flames' },
    'cultivation_robe': { name: '👘 Heavenly Cultivation Robe', rank: 'Epic', price: 400, currency: 'stones', effects: { qi_efficiency: 1.6 }, description: '• Robes worn by ancient cultivators\n• Enhances qi flow through meridians' },
    'spirit_ring': { name: '💍 Ring of Endless Qi', rank: 'Legendary', price: 800, currency: 'stones', effects: { qi_regeneration: 2.5 }, description: '• Legendary ring that endlessly generates Qi\n• Contains a micro spirit vein' },
    'phoenix_feather': { name: '🪶 Phoenix Rebirth Feather', rank: 'Mythic', price: 1500, currency: 'stones', effects: { rebirth_protection: 1 }, description: '• Prevents cultivation level loss on failure\n• Blessed by the immortal phoenix' }
};

const TECHNIQUE_SHOP = {
    'dragon_fist': { name: '🐉 Nine Dragons Fist Technique', rank: 'Legendary', price: 600, currency: 'stones', effects: { combat_power: 2.2 }, description: '• Legendary fighting technique of the dragon clan\n• Each strike carries draconic might' },
    'void_step': { name: '👤 Void Step Movement Art', rank: 'Epic', price: 450, currency: 'stones', effects: { agility: 2.0 }, description: '• Movement technique that bends space\n• Step through dimensions like shadows' },
    'heaven_cultivation': { name: '📜 Heavenly Dao Cultivation Manual', rank: 'Mythic', price: 1200, currency: 'stones', effects: { enlightenment: 3.0 }, description: '• Supreme cultivation manual\n• Contains secrets of the heavenly dao' },
    'world_tree_fruit': { name: '🌳 World Tree Sacred Fruit', rank: 'Divine', price: 5000, currency: 'stones', effects: { realm_skip: 1 }, description: '• Allows skipping to next major realm\n• Bears fruit once every thousand years' }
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
    getCurrentRealm,
    CULTIVATION_REALMS,
    SPIRITUAL_ROOTS,
    CULTIVATION_SECTS,
    SHOP_ITEMS,
    PILL_SHOP,
    ARTIFACT_SHOP,
    TECHNIQUE_SHOP,
    pendingTrades
};