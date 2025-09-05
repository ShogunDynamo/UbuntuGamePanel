const { EmbedBuilder } = require('discord.js');
const axios = require('axios');

// League regions mapping
const REGIONS = {
    'na': 'na1',
    'euw': 'euw1',
    'eune': 'eun1',
    'kr': 'kr',
    'jp': 'jp1',
    'br': 'br1',
    'lan': 'la1',
    'las': 'la2',
    'oce': 'oc1',
    'ru': 'ru',
    'tr': 'tr1'
};

const RANK_COLORS = {
    'IRON': '#CD7F32',
    'BRONZE': '#CD7F32',
    'SILVER': '#C0C0C0',
    'GOLD': '#FFD700',
    'PLATINUM': '#00CED1',
    'EMERALD': '#50C878',
    'DIAMOND': '#B9F2FF',
    'MASTER': '#FF69B4',
    'GRANDMASTER': '#FF4500',
    'CHALLENGER': '#FF1493'
};

async function handleLolCommand(message, args, db) {
    if (args.length < 2) {
        const embed = new EmbedBuilder()
            .setTitle('🎮 League of Legends Lookup')
            .setColor('#0596aa')
            .addFields(
                { name: 'Check Rank', value: '`*lol <summoner_name> <region>`', inline: false },
                { name: 'Supported Regions', value: 'na, euw, eune, kr, jp, br, lan, las, oce, ru, tr', inline: false },
                { name: 'Example', value: '`*lol Faker kr`', inline: false }
            );
        return message.reply({ embeds: [embed] });
    }
    
    const summonerName = args[0];
    const region = args[1].toLowerCase();
    
    await lookupSummoner(message, summonerName, region, db);
}

async function lookupSummoner(message, summonerName, region, db) {
    if (!REGIONS[region]) {
        return message.reply('❌ Invalid region! Supported: na, euw, eune, kr, jp, br, lan, las, oce, ru, tr');
    }
    
    try {
        // Note: This would require Riot API key - for now it's simulated
        
        // Simulated rank data (would come from Riot API)
        const simulatedRanks = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND'];
        const randomRank = simulatedRanks[Math.floor(Math.random() * simulatedRanks.length)];
        const randomDivision = ['IV', 'III', 'II', 'I'][Math.floor(Math.random() * 4)];
        const randomLP = Math.floor(Math.random() * 100);
        const winRate = Math.floor(Math.random() * 40 + 40);
        
        const embed = new EmbedBuilder()
            .setTitle(`🏆 ${summonerName}'s League Stats`)
            .setColor(RANK_COLORS[randomRank] || '#0596aa')
            .addFields(
                { name: '🎯 Summoner', value: summonerName, inline: true },
                { name: '🌍 Region', value: region.toUpperCase(), inline: true },
                { name: '🏅 Current Rank', value: `${randomRank} ${randomDivision}`, inline: true },
                { name: '⚡ LP', value: `${randomLP} LP`, inline: true },
                { name: '📊 Win Rate', value: `${winRate}%`, inline: true },
                { name: '🎮 Games Played', value: `${Math.floor(Math.random() * 200 + 50)}`, inline: true }
            )
            .setFooter({ text: '⚠️ Demo data - Real stats require Riot API key' })
            .setTimestamp();
        
        message.reply({ embeds: [embed] });
    } catch (error) {
        console.error('❌ LoL lookup error:', error);
        message.reply('❌ Failed to lookup summoner. Please check the name and region.');
    }
}

async function handleRankCommand(message, args, db) {
    const targetUser = message.mentions.users.first() || message.author;
    const userId = targetUser.id;
    
    db.get(`SELECT * FROM lol_users WHERE user_id = ?`, [userId], async (err, user) => {
        if (err || !user) {
            return message.reply(targetUser === message.author ? 
                'You haven\'t linked your League account yet! Use `!lol link <summoner> <region>`' : 
                'This user hasn\'t linked their League account yet.');
        }
        
        // Simulated rank data (would come from Riot API)
        const simulatedRanks = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND'];
        const randomRank = simulatedRanks[Math.floor(Math.random() * simulatedRanks.length)];
        const randomDivision = ['IV', 'III', 'II', 'I'][Math.floor(Math.random() * 4)];
        const randomLP = Math.floor(Math.random() * 100);
        
        const embed = new EmbedBuilder()
            .setTitle(`🏆 ${targetUser.username}'s League Rank`)
            .setColor(RANK_COLORS[randomRank] || '#0596aa')
            .setThumbnail(targetUser.displayAvatarURL())
            .addFields(
                { name: '🎯 Summoner', value: user.summoner_name, inline: true },
                { name: '🌍 Region', value: user.region.toUpperCase(), inline: true },
                { name: '🏅 Rank', value: `${randomRank} ${randomDivision}`, inline: true },
                { name: '⚡ LP', value: `${randomLP} LP`, inline: true },
                { name: '📊 Win Rate', value: `${Math.floor(Math.random() * 40 + 40)}%`, inline: true },
                { name: '🔄 Last Updated', value: new Date(user.last_updated).toLocaleDateString(), inline: true }
            )
            .setFooter({ text: '⚠️ Demo data - Real rank tracking requires Riot API key' });
        
        message.reply({ embeds: [embed] });
    });
}

async function updateAllLolRanks() {
    // This would fetch all linked accounts and update their ranks
    console.log('🎮 LoL rank update task - would update all linked accounts');
    // Implementation would go here with real Riot API calls
}

module.exports = {
    handleLolCommand,
    handleRankCommand,
    updateAllLolRanks,
    REGIONS,
    RANK_COLORS
};