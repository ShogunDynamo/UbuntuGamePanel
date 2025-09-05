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
        const cooldown = 1800000; // 30 minutes
        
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
            return message.reply('❌ You must start cultivating first! Use `!cultivate`');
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
                'You haven\'t started cultivating yet! Use `!cultivate` to begin.' : 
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

// Cultivation shop system
async function handleShopCommand(message, db) {
    const embed = new EmbedBuilder()
        .setTitle('🏪 Cultivation Shop')
        .setColor('#ffd700')
        .setDescription('Exchange spiritual stones for powerful items!')
        .addFields(
            { name: '🧪 Qi Restoration Pill', value: '50 Stones - Restore 200 Qi', inline: true },
            { name: '💊 Breakthrough Pill', value: '100 Stones - +10% breakthrough success', inline: true },
            { name: '⚔️ Sect Token', value: '500 Stones - Join a cultivation sect', inline: true }
        );
    
    message.reply({ embeds: [embed] });
}

module.exports = {
    handleCultivateCommand,
    handleBreakthroughCommand,
    handleProfileCommand,
    handleShopCommand,
    getCurrentRealm,
    CULTIVATION_REALMS
};