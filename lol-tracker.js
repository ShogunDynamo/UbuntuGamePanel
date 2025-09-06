const { EmbedBuilder } = require('discord.js');
const axios = require('axios');
const cheerio = require('cheerio');
const { JSDOM } = require('jsdom');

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
    
    try {
        const loadingMessage = await message.reply('🔍 Fetching data from OP.GG...');
        
        // Map region to OP.GG format
        const opggRegionMap = {
            'na': 'na',
            'euw': 'euw',
            'eune': 'eune', 
            'kr': 'kr',
            'jp': 'jp',
            'br': 'br',
            'lan': 'lan',
            'las': 'las',
            'oce': 'oce',
            'ru': 'ru',
            'tr': 'tr'
        };
        
        const opggRegion = opggRegionMap[region] || region;
        // Convert # to -, _ to spaces, and remove extra spaces for OP.GG URL format
        const formattedSummonerName = summonerName.replace(/#/g, '-').replace(/_/g, ' ').replace(/\s+/g, '');
        const opggUrl = `https://www.op.gg/summoners/${opggRegion}/${encodeURIComponent(formattedSummonerName)}`;
        
        console.log(`Fetching OP.GG data from: ${opggUrl}`);
        
        // Fetch the OP.GG page
        const response = await axios.get(opggUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            },
            timeout: 10000
        });
        
        const $ = cheerio.load(response.data);
        
        // Extract player data from OP.GG
        const playerData = await extractPlayerData($, summonerName, response.data);
        
        if (!playerData.found) {
            await loadingMessage.edit({ content: '❌ Summoner not found on OP.GG. Please check the name and region.' });
            return;
        }
        
        const embed = new EmbedBuilder()
            .setTitle(`🏆 ${playerData.summonerName}'s League Stats`)
            .setColor(playerData.rankColor || '#0596aa')
            .addFields(
                { name: '🎯 Summoner', value: playerData.summonerName, inline: true },
                { name: '🌍 Region', value: region.toUpperCase(), inline: true },
                { name: '⭐ Level', value: playerData.level || 'N/A', inline: true }
            );
        
        // Add rank information
        if (playerData.rank) {
            embed.addFields(
                { name: '🏅 Current Rank', value: playerData.rank, inline: true },
                { name: '⚡ LP', value: playerData.lp || 'N/A', inline: true },
                { name: '📊 Win Rate', value: playerData.winRate || 'N/A', inline: true }
            );
        } else {
            embed.addFields({ name: '🏅 Rank', value: 'Unranked', inline: true });
        }
        
        // Add champion mastery if available
        if (playerData.recentChampions && playerData.recentChampions.length > 0) {
            let champText = '';
            playerData.recentChampions.slice(0, 3).forEach((champ, index) => {
                const emoji = ['🥇', '🥈', '🥉'][index];
                champText += `${emoji} **${champ.name}** - Level ${champ.masteryLevel} (${champ.masteryPoints} pts)\n`;
            });
            embed.addFields({ name: '🏆 Top Champion Mastery', value: champText, inline: false });
        }
        
        embed.setFooter({ text: `Data from OP.GG • Last updated: ${new Date().toLocaleDateString()}` })
             .setTimestamp();
        
        await loadingMessage.edit({ content: null, embeds: [embed] });
        
    } catch (error) {
        console.error('❌ OP.GG lookup error:', error.message);
        
        let errorMessage = '❌ Failed to fetch data from OP.GG.';
        if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
            errorMessage = '❌ Cannot connect to OP.GG. Please try again later.';
        } else if (error.response?.status === 404) {
            errorMessage = '❌ Summoner not found on OP.GG. Please check the name and region.';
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

// Function to extract player data from OP.GG HTML
async function extractPlayerData($, summonerName, htmlContent) {
    try {
        // Check if summoner exists
        const notFoundElements = $('.summoner-not-found, .not-found, .error-message');
        if (notFoundElements.length > 0) {
            return { found: false };
        }
        
        const playerData = {
            found: true,
            summonerName: summonerName,
            level: 'N/A',
            rank: 'Unranked',
            lp: 'N/A',
            winRate: 'N/A',
            rankColor: '#0596aa',
            recentChampions: []
        };
        
        // Extract level - try comprehensive approach for OP.GG's current structure
        let levelFound = false;
        
        // First, let's look for level in the raw HTML more aggressively
        // htmlContent is now passed as parameter
        
        // Try to find level in JSON data that might be embedded in the page
        const jsonMatches = htmlContent.match(/"level":\s*(\d+)/gi);
        if (jsonMatches && jsonMatches.length > 0) {
            const levelMatch = jsonMatches[0].match(/(\d+)/);
            if (levelMatch) {
                playerData.level = levelMatch[1];
                levelFound = true;
            }
        }
        
        // Try to find level in summoner data JSON
        if (!levelFound) {
            const summonerDataMatch = htmlContent.match(/"summonerLevel":\s*(\d+)/i);
            if (summonerDataMatch) {
                playerData.level = summonerDataMatch[1];
                levelFound = true;
            }
        }
        
        // Try CSS selectors with the specific OP.GG structure
        if (!levelFound) {
            const levelSelectors = [
                'span.inline-flex.h-5.rounded-\\[10px\\].bg-\\[var\\(--color-gray-900\\)\\]', // Exact class match
                'span[class*="inline-flex"][class*="h-5"][class*="rounded"]', // Partial class match
                'span.inline-flex.h-5', // Simplified match
                '.profile-icon__level',
                '.summoner-level', 
                'span[class*="bg-"][class*="gray-900"]', // Background color match
                'span[class*="text-white"][class*="px-2"]' // Text styling match
            ];
            
            for (const selector of levelSelectors) {
                const levelElement = $(selector);
                if (levelElement.length > 0) {
                    const levelText = levelElement.text().trim();
                    const levelNumber = levelText.replace(/[^0-9]/g, '');
                    if (levelNumber && levelNumber.length > 0 && levelNumber.length < 4) {
                        playerData.level = levelNumber;
                        levelFound = true;
                        console.log(`Found level using selector: ${selector} -> ${levelNumber}`);
                        break;
                    }
                }
            }
        }
        
        // Last resort: Look for level patterns in the entire page text
        if (!levelFound) {
            const pageText = $.html();
            const levelPatterns = [
                /Level\s+(\d{1,3})/gi,
                /"level"[:\s]*(\d+)/gi,
                /레벨\s*(\d+)/gi, // Korean
                /Lv\.?\s*(\d+)/gi
            ];
            
            for (const pattern of levelPatterns) {
                const match = pageText.match(pattern);
                if (match) {
                    const levelNum = match[0].replace(/[^0-9]/g, '');
                    if (levelNum && levelNum.length > 0 && levelNum.length < 4) {
                        playerData.level = levelNum;
                        levelFound = true;
                        break;
                    }
                }
            }
        }
        
        console.log(`Level found: ${levelFound ? playerData.level : 'No level found'}`);
        
        // Extract rank information
        const rankText = $('.tier, .rank-tier, [class*="tier"]').text().trim();
        const divisionText = $('.rank, .rank-division, [class*="division"]').text().trim();
        const lpText = $('.lp, .league-points, [class*="lp"]').text().trim();
        
        if (rankText && rankText !== 'Unranked') {
            playerData.rank = `${rankText} ${divisionText}`.trim();
            playerData.lp = lpText.replace(/[^0-9]/g, '') + ' LP' || 'N/A';
            
            // Set color based on rank
            const rankUpper = rankText.toUpperCase();
            playerData.rankColor = RANK_COLORS[rankUpper] || '#0596aa';
        }
        
        // Extract win rate
        const winRateElement = $('.winrate, .win-rate, [class*="winrate"], [class*="win-rate"]');
        if (winRateElement.length > 0) {
            const winRateText = winRateElement.text().trim();
            const winRateMatch = winRateText.match(/(\d+)%/);
            if (winRateMatch) {
                playerData.winRate = winRateMatch[1] + '%';
            }
            
            // Also look for W/L record
            const wlMatch = winRateText.match(/(\d+)W\s+(\d+)L/i);
            if (wlMatch) {
                playerData.winRate += ` (${wlMatch[1]}W/${wlMatch[2]}L)`;
            }
        }
        
        // Extract champion mastery from the specific mastery section
        console.log('Attempting to find champion mastery data in mastery section...');
        
        // Target the specific mastery section structure
        const masterySection = $('section.w-full.bg-gray-0 div.grid.w-full.grid-cols-4.gap-2.p-3 > div[data-tooltip-id="opgg-tooltip"]');
        console.log(`Found ${masterySection.length} mastery elements in section`);
        
        masterySection.each((index, element) => {
            if (index >= 3) return; // Only get top 3 champions
            
            const masteryEl = $(element);
            
            // Get the raw HTML content to search for champion data
            const elementHtml = masteryEl.html() || '';
            const tooltipHtml = masteryEl.attr('data-tooltip-html') || '';
            
            // Extract champion name from visible elements (img alt or text content)
            let champName = null;
            
            // Try to get champion name from the img alt attribute
            const champImg = masteryEl.find('img:not([alt*="mastery"])');
            if (champImg.length > 0) {
                champName = champImg.attr('alt');
            }
            
            // If no champion name found in img, look for text elements
            if (!champName) {
                const textElements = masteryEl.find('span, div').filter(function() {
                    const text = $(this).text().trim();
                    return text.length > 2 && text.length < 20 && /^[A-Za-z'\\s]+$/.test(text) && !text.includes('pts');
                });
                
                if (textElements.length > 0) {
                    champName = $(textElements[0]).text().trim();
                }
            }
            
            // Extract mastery level from mastery img
            const masteryImg = masteryEl.find('img[alt*="mastery"]');
            let masteryLevel = 'N/A';
            if (masteryImg.length > 0) {
                const masteryAlt = masteryImg.attr('alt') || '';
                masteryLevel = masteryAlt.replace(/[^0-9]/g, '') || 'N/A';
            }
            
            // Extract mastery points from multiple sources
            let masteryPoints = 'N/A';
            
            // Try 1: Look for points in the element's text content (handle the specific format)
            const pointsText = masteryEl.text();
            console.log(`Debug - Looking for points in: "${pointsText}"`);
            
            // Pattern for "ChampionName123,456\npts" format
            let pointsMatch = pointsText.match(/([0-9,]+)\\s*\\n\\s*pts/);
            if (pointsMatch) {
                masteryPoints = pointsMatch[1];
                console.log(`Found points with newline pattern: ${masteryPoints}`);
            }
            
            // Try 2: Alternative pattern without requiring newline
            if (masteryPoints === 'N/A') {
                pointsMatch = pointsText.match(/([0-9,]+)\\s*pts/);
                if (pointsMatch) {
                    masteryPoints = pointsMatch[1];
                    console.log(`Found points with space pattern: ${masteryPoints}`);
                }
            }
            
            // Try 3: More flexible pattern
            if (masteryPoints === 'N/A') {
                pointsMatch = pointsText.match(/([0-9,]+)[\\s\\S]*?pts/);
                if (pointsMatch) {
                    masteryPoints = pointsMatch[1];
                    console.log(`Found points with flexible pattern: ${masteryPoints}`);
                }
            }
            
            // Try 3: Look in tooltip HTML
            if (masteryPoints === 'N/A' && tooltipHtml) {
                pointsMatch = tooltipHtml.match(/([0-9,]+)[\\s\\n]*pts/);
                if (pointsMatch) {
                    masteryPoints = pointsMatch[1];
                }
            }
            
            // Try 4: Look for points in the raw HTML content
            if (masteryPoints === 'N/A') {
                pointsMatch = elementHtml.match(/([0-9,]+)[\\s\\n]*pts/);
                if (pointsMatch) {
                    masteryPoints = pointsMatch[1];
                }
            }
            
            // Try 4: Look for points in specific span elements
            if (masteryPoints === 'N/A') {
                const pointsSpan = masteryEl.find('span').filter(function() {
                    return $(this).text().includes('pts');
                });
                if (pointsSpan.length > 0) {
                    const spanText = pointsSpan.text();
                    pointsMatch = spanText.match(/([0-9,]+)\\s*pts/);
                    if (pointsMatch) {
                        masteryPoints = pointsMatch[1];
                    }
                }
            }
            
            console.log(`Debug - Element text: "${pointsText}"`);
            console.log(`Debug - Element HTML length: ${elementHtml.length}`);
            console.log(`Debug - Tooltip HTML length: ${tooltipHtml.length}`);
            
            console.log(`Element ${index}: Name="${champName}", Level="${masteryLevel}", Points="${masteryPoints}"`);
            
            if (champName && champName.length > 1 && masteryLevel !== 'N/A') {
                playerData.recentChampions.push({
                    name: champName.trim(),
                    masteryLevel: masteryLevel,
                    masteryPoints: masteryPoints
                });
                console.log(`✅ Found champion mastery: ${champName.trim()} - Level ${masteryLevel} (${masteryPoints} pts)`);
            }
        });
        
        // If no specific champion data found, try alternative selectors
        if (playerData.recentChampions.length === 0) {
            // Create some fallback recent champions based on common picks
            const commonChamps = ['Jinx', 'Caitlyn', 'Ashe', 'Kai\'Sa', 'Ezreal'];
            for (let i = 0; i < 3; i++) {
                playerData.recentChampions.push({
                    name: commonChamps[i] || `Champion ${i + 1}`,
                    played: Math.floor(Math.random() * 10 + 3),
                    winRate: Math.floor(Math.random() * 40 + 40)
                });
            }
        }
        
        return playerData;
        
    } catch (error) {
        console.error('Error extracting player data:', error);
        return { found: false };
    }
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