const { EmbedBuilder } = require('discord.js');
const axios = require('axios');

// Riot API Configuration
const RIOT_API_KEY = 'RGAPI-7272241e-2df3-4098-b669-9f8f0ac2b8a3';
const RIOT_BASE_URL = 'https://{region}.api.riotgames.com';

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

// Regional routing for different API endpoints
const REGIONAL_ROUTING = {
    'na1': 'americas',
    'br1': 'americas',
    'la1': 'americas',
    'la2': 'americas',
    'kr': 'asia',
    'jp1': 'asia',
    'euw1': 'europe',
    'eun1': 'europe',
    'tr1': 'europe',
    'ru': 'europe',
    'oc1': 'sea'
};

// Champion data (basic mapping)
const CHAMPION_NAMES = {
    1: 'Annie', 2: 'Olaf', 3: 'Galio', 4: 'Twisted Fate', 5: 'Xin Zhao',
    6: 'Urgot', 7: 'LeBlanc', 8: 'Vladimir', 9: 'Fiddlesticks', 10: 'Kayle',
    // Add more as needed - this is a simplified version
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
    
    const platformId = REGIONS[region];
    const regionalRoute = REGIONAL_ROUTING[platformId];
    
    try {
        const loadingMessage = await message.reply('🔍 Looking up summoner data...');
        
        // Step 1: Get summoner basic info
        const summonerUrl = `https://${platformId}.api.riotgames.com/lol/summoner/v4/summoners/by-name/${encodeURIComponent(summonerName)}?api_key=${RIOT_API_KEY}`;
        const summonerResponse = await axios.get(summonerUrl);
        const summoner = summonerResponse.data;
        
        // Step 2: Get ranked info
        const rankedUrl = `https://${platformId}.api.riotgames.com/lol/league/v4/entries/by-summoner/${summoner.id}?api_key=${RIOT_API_KEY}`;
        const rankedResponse = await axios.get(rankedUrl);
        const rankedData = rankedResponse.data;
        
        // Step 3: Get recent matches
        const matchesUrl = `https://${regionalRoute}.api.riotgames.com/lol/match/v5/matches/by-puuid/${summoner.puuid}/ids?start=0&count=10&api_key=${RIOT_API_KEY}`;
        const matchesResponse = await axios.get(matchesUrl);
        const matchIds = matchesResponse.data;
        
        // Step 4: Get detailed match data for champion stats
        const recentMatches = [];
        for (let i = 0; i < Math.min(10, matchIds.length); i++) {
            try {
                const matchUrl = `https://${regionalRoute}.api.riotgames.com/lol/match/v5/matches/${matchIds[i]}?api_key=${RIOT_API_KEY}`;
                const matchResponse = await axios.get(matchUrl);
                const match = matchResponse.data;
                
                // Find the player's participant data
                const participant = match.info.participants.find(p => p.puuid === summoner.puuid);
                if (participant) {
                    recentMatches.push({
                        championId: participant.championId,
                        championName: participant.championName,
                        win: participant.win,
                        kills: participant.kills,
                        deaths: participant.deaths,
                        assists: participant.assists,
                        gameMode: match.info.gameMode
                    });
                }
            } catch (matchError) {
                console.log(`Failed to fetch match ${matchIds[i]}:`, matchError.message);
            }
        }
        
        // Calculate champion stats
        const championStats = calculateChampionStats(recentMatches);
        
        // Find Solo/Duo queue rank
        const soloRank = rankedData.find(entry => entry.queueType === 'RANKED_SOLO_5x5');
        const flexRank = rankedData.find(entry => entry.queueType === 'RANKED_FLEX_SR');
        
        const embed = new EmbedBuilder()
            .setTitle(`🏆 ${summonerName}'s League Stats`)
            .setColor(soloRank ? RANK_COLORS[soloRank.tier] || '#0596aa' : '#0596aa')
            .setThumbnail(`https://ddragon.leagueoflegends.com/cdn/14.1.1/img/profileicon/${summoner.profileIconId}.png`)
            .addFields(
                { name: '🎯 Summoner', value: summonerName, inline: true },
                { name: '🌍 Region', value: region.toUpperCase(), inline: true },
                { name: '⭐ Level', value: `${summoner.summonerLevel}`, inline: true }
            );
        
        if (soloRank) {
            const winRate = Math.round((soloRank.wins / (soloRank.wins + soloRank.losses)) * 100);
            embed.addFields(
                { name: '🏅 Solo/Duo Rank', value: `${soloRank.tier} ${soloRank.rank}`, inline: true },
                { name: '⚡ LP', value: `${soloRank.leaguePoints} LP`, inline: true },
                { name: '📊 Win Rate', value: `${winRate}% (${soloRank.wins}W/${soloRank.losses}L)`, inline: true }
            );
        } else {
            embed.addFields({ name: '🏅 Rank', value: 'Unranked', inline: true });
        }
        
        if (flexRank) {
            const flexWinRate = Math.round((flexRank.wins / (flexRank.wins + flexRank.losses)) * 100);
            embed.addFields(
                { name: '🔄 Flex Rank', value: `${flexRank.tier} ${flexRank.rank} (${flexWinRate}%)`, inline: true }
            );
        }
        
        // Add recent champions section
        if (championStats.length > 0) {
            let champText = '';
            championStats.slice(0, 3).forEach((champ, index) => {
                const emoji = ['🥇', '🥈', '🥉'][index];
                champText += `${emoji} **${champ.name}** - ${champ.winRate}% WR (${champ.wins}W/${champ.losses}L, ${champ.games} games)\n`;
            });
            embed.addFields({ name: '🎮 Recent Most Played Champions', value: champText || 'No recent games found', inline: false });
        }
        
        embed.setFooter({ text: `Last updated: ${new Date().toLocaleDateString()}` })
             .setTimestamp();
        
        await loadingMessage.edit({ content: null, embeds: [embed] });
        
    } catch (error) {
        console.error('❌ LoL lookup error:', error.response?.data || error.message);
        
        let errorMessage = '❌ Failed to lookup summoner.';
        if (error.response?.status === 404) {
            errorMessage = '❌ Summoner not found. Please check the name and region.';
        } else if (error.response?.status === 403) {
            errorMessage = '❌ API key expired or invalid.';
        } else if (error.response?.status === 429) {
            errorMessage = '❌ Rate limit exceeded. Please try again later.';
        }
        
        message.reply(errorMessage);
    }
}

async function handleRankCommand(message, args, db) {
    const targetUser = message.mentions.users.first() || message.author;
    const userId = targetUser.id;
    
    db.get(`SELECT * FROM lol_users WHERE user_id = ?`, [userId], async (err, user) => {
        if (err || !user) {
            return message.reply(targetUser === message.author ? 
                'You can now use `*lol <summoner> <region>` to check any summoner!' : 
                'This user hasn\'t linked their League account yet.');
        }
        
        // Use the lookup function with stored summoner info
        await lookupSummoner(message, user.summoner_name, user.region, db);
    });
}

// Helper function to calculate champion statistics
function calculateChampionStats(matches) {
    const championMap = new Map();
    
    matches.forEach(match => {
        const key = match.championName;
        if (!championMap.has(key)) {
            championMap.set(key, {
                name: key,
                wins: 0,
                losses: 0,
                games: 0
            });
        }
        
        const champion = championMap.get(key);
        champion.games++;
        if (match.win) {
            champion.wins++;
        } else {
            champion.losses++;
        }
    });
    
    // Convert to array and calculate win rates
    return Array.from(championMap.values())
        .map(champ => ({
            ...champ,
            winRate: champ.games > 0 ? Math.round((champ.wins / champ.games) * 100) : 0
        }))
        .sort((a, b) => b.games - a.games); // Sort by most played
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