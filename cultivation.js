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
        
        // Cultivation attempt
        const success = Math.random() > 0.3; // 70% success rate
        const qiUsed = Math.min(user.qi_points, 20 + Math.floor(user.cultivation_level / 10) * 5);
        
        if (success) {
            const expGained = Math.floor(Math.random() * 10) + 5;
            const stoneChance = Math.random();
            let stonesGained = 0;
            
            if (stoneChance < 0.1) stonesGained = 3;
            else if (stoneChance < 0.3) stonesGained = 1;
            
            db.run(`UPDATE cultivation_users 
                    SET qi_points = qi_points - ?, 
                        spiritual_stones = spiritual_stones + ?,
                        last_cultivation = CURRENT_TIMESTAMP
                    WHERE user_id = ?`, 
                   [qiUsed, stonesGained, userId]);
            
            const embed = new EmbedBuilder()
                .setTitle('🧘‍♂️ Cultivation Success!')
                .setColor('#00ff00')
                .setDescription(`You successfully cultivated and gained insights into the Dao!`)
                .addFields(
                    { name: '💫 Experience Gained', value: `${expGained} EXP`, inline: true },
                    { name: '💧 Qi Used', value: `${qiUsed} points`, inline: true },
                    { name: '💎 Spiritual Stones', value: stonesGained > 0 ? `+${stonesGained}` : 'None found', inline: true },
                    { name: '🏮 Current Realm', value: `${currentRealm.name} (Level ${user.cultivation_level})`, inline: false }
                );
            
            if (stonesGained > 0) {
                embed.setFooter({ text: 'Rare spiritual stones discovered during cultivation!' });
            }
            
            message.reply({ embeds: [embed] });
        } else {
            db.run(`UPDATE cultivation_users 
                    SET qi_points = qi_points - ?, 
                        last_cultivation = CURRENT_TIMESTAMP
                    WHERE user_id = ?`, 
                   [Math.floor(qiUsed / 2), userId]);
            
            const embed = new EmbedBuilder()
                .setTitle('💨 Cultivation Failed')
                .setColor('#ff6600')
                .setDescription(`Your cultivation session was disrupted by inner demons!`)
                .addFields(
                    { name: '💧 Qi Lost', value: `${Math.floor(qiUsed / 2)} points`, inline: true },
                    { name: '🏮 Current Realm', value: `${currentRealm.name} (Level ${user.cultivation_level})`, inline: true }
                )
                .setFooter({ text: 'Try again after meditation to stabilize your foundation.' });
            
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

// Cultivation Shop Items
const SHOP_ITEMS = {
    // Pills
    'qi_pill': { name: 'Qi Recovery Pill', type: 'consumable', price: 5, currency: 'stones', effects: { qi_restore: 50 }, description: 'Restores 50 Qi points instantly' },
    'breakthrough_pill': { name: 'Breakthrough Pill', type: 'consumable', price: 20, currency: 'stones', effects: { breakthrough_chance: 0.2 }, description: 'Increases breakthrough success chance by 20%' },
    'foundation_pill': { name: 'Foundation Strengthening Pill', type: 'consumable', price: 50, currency: 'stones', effects: { foundation_boost: 1.5 }, description: 'Strengthens cultivation foundation permanently' },
    
    // Artifacts
    'meditation_mat': { name: 'Spiritual Meditation Mat', type: 'artifact', price: 100, currency: 'stones', effects: { cultivation_speed: 1.3 }, description: 'Increases cultivation efficiency by 30%' },
    'qi_crystal': { name: 'Qi Gathering Crystal', type: 'artifact', price: 200, currency: 'stones', effects: { qi_capacity: 1.5 }, description: 'Increases maximum Qi capacity by 50%' },
    'void_pendant': { name: 'Void Pendant', type: 'artifact', price: 1000, currency: 'stones', effects: { void_mastery: 1.8 }, description: 'Legendary artifact enhancing void cultivation' },
    
    // Techniques
    'swift_cultivation': { name: 'Swift Cultivation Technique', type: 'technique', price: 300, currency: 'stones', effects: { speed_bonus: 1.4 }, description: 'Advanced technique for faster cultivation' },
    'iron_body': { name: 'Iron Body Method', type: 'technique', price: 250, currency: 'stones', effects: { defense: 1.6 }, description: 'Body strengthening technique for better defense' },
    
    // New Pills
    'spirit_pill': { name: 'Spirit Enhancement Pill', type: 'consumable', price: 15, currency: 'stones', effects: { qi_restore: 100 }, description: 'Restores 100 Qi points instantly' },
    'cultivation_pill': { name: 'Cultivation Acceleration Pill', type: 'consumable', price: 35, currency: 'stones', effects: { exp_boost: 1.5 }, description: 'Increases cultivation experience by 50%' },
    'barrier_pill': { name: 'Barrier Breaking Pill', type: 'consumable', price: 75, currency: 'stones', effects: { breakthrough_chance: 0.3 }, description: 'Increases breakthrough success by 30%' },
    'soul_pill': { name: 'Soul Strengthening Pill', type: 'consumable', price: 150, currency: 'stones', effects: { soul_power: 1.8 }, description: 'Permanently increases soul power' },
    
    // New Artifacts
    'spirit_sword': { name: 'Ethereal Spirit Sword', type: 'artifact', price: 500, currency: 'stones', effects: { attack_power: 2.0 }, description: 'Ancient sword that channels spiritual energy' },
    'cultivation_robe': { name: 'Heavenly Cultivation Robe', type: 'artifact', price: 400, currency: 'stones', effects: { qi_efficiency: 1.6 }, description: 'Robes worn by ancient cultivators' },
    'spirit_ring': { name: 'Ring of Endless Qi', type: 'artifact', price: 800, currency: 'stones', effects: { qi_regeneration: 2.5 }, description: 'Legendary ring that endlessly generates Qi' },
    'phoenix_feather': { name: 'Phoenix Rebirth Feather', type: 'artifact', price: 1500, currency: 'stones', effects: { rebirth_protection: 1 }, description: 'Prevents cultivation level loss on failure' },
    
    // New Techniques
    'dragon_fist': { name: 'Nine Dragons Fist Technique', type: 'technique', price: 600, currency: 'stones', effects: { combat_power: 2.2 }, description: 'Legendary fighting technique of the dragon clan' },
    'void_step': { name: 'Void Step Movement Art', type: 'technique', price: 450, currency: 'stones', effects: { agility: 2.0 }, description: 'Movement technique that bends space itself' },
    'heaven_cultivation': { name: 'Heavenly Dao Cultivation Manual', type: 'technique', price: 1200, currency: 'stones', effects: { enlightenment: 3.0 }, description: 'Supreme cultivation manual containing heavenly secrets' },
    
    // Rare Items
    'immortal_essence': { name: 'Drop of Immortal Essence', type: 'consumable', price: 2000, currency: 'stones', effects: { instant_breakthrough: 1 }, description: 'Guarantees next breakthrough attempt' },
    'world_tree_fruit': { name: 'World Tree Sacred Fruit', type: 'consumable', price: 5000, currency: 'stones', effects: { realm_skip: 1 }, description: 'Allows skipping to next major realm instantly' }
};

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
        const embed = new EmbedBuilder()
            .setTitle('🏪 Cultivation Shop')
            .setColor('#FFD700')
            .setDescription('Welcome to the Immortal Merchant\'s shop!')
            .setFooter({ text: 'Use `*shop buy <item_id>` to purchase items' });
        
        const categories = {
            'Pills': Object.entries(SHOP_ITEMS).filter(([id, item]) => item.type === 'consumable'),
            'Artifacts': Object.entries(SHOP_ITEMS).filter(([id, item]) => item.type === 'artifact'),
            'Techniques': Object.entries(SHOP_ITEMS).filter(([id, item]) => item.type === 'technique')
        };
        
        for (const [category, items] of Object.entries(categories)) {
            let itemText = '';
            for (const [id, item] of items) {
                itemText += `\`${id}\` - ${item.name} (${item.price} ${item.currency})\n`;
            }
            if (itemText) {
                embed.addFields({ name: `💊 ${category}`, value: itemText, inline: false });
            }
        }
        
        return message.reply({ embeds: [embed] });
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

module.exports = {
    handleCultivateCommand,
    handleBreakthroughCommand,
    handleProfileCommand,
    handleSpiritualRootCommand,
    handleSectCommand,
    handleShopCommand,
    getCurrentRealm,
    CULTIVATION_REALMS,
    SPIRITUAL_ROOTS,
    CULTIVATION_SECTS,
    SHOP_ITEMS
};