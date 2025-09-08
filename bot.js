const { Client, GatewayIntentBits, Collection, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, SelectMenuBuilder, StringSelectMenuBuilder } = require('discord.js');
const sqlite3 = require('sqlite3').verbose();
const axios = require('axios');
const cron = require('cron');
const { spawn } = require('child_process');
const fs = require('fs').promises;

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessageReactions
    ]
});

// Initialize collections for commands and data
client.commands = new Collection();
client.reactionRoles = new Collection();
client.polls = new Collection();
client.musicQueues = new Collection();

// Database initialization
const db = new sqlite3.Database('./bot_database.db');

// Initialize database tables
db.serialize(() => {
    // Users table for general bot data
    db.run(`CREATE TABLE IF NOT EXISTS users (
        user_id TEXT PRIMARY KEY,
        username TEXT,
        joined_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Cultivation game data
    db.run(`CREATE TABLE IF NOT EXISTS cultivation_users (
        user_id TEXT PRIMARY KEY,
        cultivation_level INTEGER DEFAULT 1,
        qi_points INTEGER DEFAULT 100,
        spiritual_stones INTEGER DEFAULT 0,
        health_points INTEGER DEFAULT 1000,
        max_health INTEGER DEFAULT 1000,
        cultivation_style TEXT DEFAULT 'Qi',
        weapon_tier TEXT DEFAULT 'Huang',
        weapon_name TEXT DEFAULT 'Basic Sword',
        last_cultivation DATETIME,
        last_mission DATETIME,
        death_penalty_until DATETIME,
        last_health_regen DATETIME DEFAULT CURRENT_TIMESTAMP,
        breakthrough_attempts INTEGER DEFAULT 0,
        sect TEXT DEFAULT 'None',
        spiritual_root TEXT DEFAULT 'None',
        root_grade TEXT DEFAULT 'Mortal',
        inventory TEXT DEFAULT '{}',
        sect_contribution INTEGER DEFAULT 0,
        achievements TEXT DEFAULT '[]',
        missions_completed INTEGER DEFAULT 0,
        body_cultivation INTEGER DEFAULT 0,
        mind_cultivation INTEGER DEFAULT 0,
        qi_cultivation INTEGER DEFAULT 0,
        sword_cultivation INTEGER DEFAULT 0,
        unlocked_weapons TEXT DEFAULT '["Huang"]'
    )`);
    
    // Add missing columns to existing tables
    db.run(`ALTER TABLE cultivation_users ADD COLUMN death_penalty_until DATETIME`, (err) => {
        if (err && !err.message.includes('duplicate column')) {
            console.log('Column death_penalty_until already exists or other error:', err.message);
        }
    });
    
    db.run(`ALTER TABLE cultivation_users ADD COLUMN last_health_regen DATETIME`, (err) => {
        if (err && !err.message.includes('duplicate column')) {
            console.log('Column last_health_regen already exists or other error:', err.message);
        } else if (!err) {
            // Set default value for existing records
            db.run(`UPDATE cultivation_users SET last_health_regen = CURRENT_TIMESTAMP WHERE last_health_regen IS NULL`);
        }
    });
    
    db.run(`ALTER TABLE cultivation_users ADD COLUMN unlocked_weapons TEXT DEFAULT '["Huang"]'`, (err) => {
        if (err && !err.message.includes('duplicate column')) {
            console.log('Column unlocked_weapons already exists or other error:', err.message);
        }
    });
    
    db.run(`ALTER TABLE cultivation_users ADD COLUMN realm_suppression INTEGER DEFAULT 0`, (err) => {
        if (err && !err.message.includes('duplicate column')) {
            console.log('Column realm_suppression already exists or other error:', err.message);
        }
    });

    // League of Legends tracking
    db.run(`CREATE TABLE IF NOT EXISTS lol_users (
        user_id TEXT PRIMARY KEY,
        summoner_name TEXT,
        region TEXT,
        rank_tier TEXT,
        rank_division TEXT,
        lp INTEGER DEFAULT 0,
        last_updated DATETIME
    )`);

    // Reaction roles
    db.run(`CREATE TABLE IF NOT EXISTS reaction_roles (
        message_id TEXT,
        emoji TEXT,
        role_id TEXT,
        PRIMARY KEY (message_id, emoji)
    )`);

    // Server settings
    db.run(`CREATE TABLE IF NOT EXISTS server_settings (
        guild_id TEXT PRIMARY KEY,
        prefix TEXT DEFAULT '!',
        mod_log_channel TEXT,
        welcome_channel TEXT,
        music_channel TEXT
    )`);

    // Polls
    db.run(`CREATE TABLE IF NOT EXISTS polls (
        poll_id TEXT PRIMARY KEY,
        guild_id TEXT,
        channel_id TEXT,
        message_id TEXT,
        title TEXT,
        options TEXT,
        votes TEXT,
        created_by TEXT,
        expires_at DATETIME
    )`);
    
    // Cultivation sects
    db.run(`CREATE TABLE IF NOT EXISTS cultivation_sects (
        sect_name TEXT PRIMARY KEY,
        description TEXT,
        benefits TEXT DEFAULT '{}',
        requirements TEXT DEFAULT '{}',
        member_count INTEGER DEFAULT 0
    )`);
    
    // Shop items
    db.run(`CREATE TABLE IF NOT EXISTS cultivation_shop (
        item_id TEXT PRIMARY KEY,
        item_name TEXT,
        item_type TEXT,
        price INTEGER,
        currency TEXT DEFAULT 'stones',
        effects TEXT DEFAULT '{}',
        description TEXT
    )`);
});

// Bot event handlers
client.once('ready', () => {
    console.log(`🤖 Bot is ready! Logged in as ${client.user.tag}`);
    console.log(`📊 Serving ${client.guilds.cache.size} servers`);
    
    // Set bot status
    client.user.setActivity('Cultivating spiritual energy | *help', { type: 'PLAYING' });
    
    // Start background tasks
    startBackgroundTasks();
});

client.on('guildCreate', guild => {
    console.log(`✅ Joined new server: ${guild.name} (${guild.id})`);
    
    // Initialize server settings
    db.run(`INSERT OR IGNORE INTO server_settings (guild_id) VALUES (?)`, [guild.id]);
});

client.on('messageCreate', async message => {
    if (message.author.bot) return;
    
    // Register user in database
    db.run(`INSERT OR IGNORE INTO users (user_id, username) VALUES (?, ?)`, 
           [message.author.id, message.author.username]);
    
    // Command handling
    const prefix = '*';
    if (!message.content.startsWith(prefix)) return;
    
    const args = message.content.slice(prefix.length).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();
    
    // Route commands
    try {
        switch(commandName) {
            case 'help':
                await handleHelpCommand(message);
                break;
            case 'ping':
                await handlePingCommand(message);
                break;
            case 'kick':
                await handleKickCommand(message, args);
                break;
            case 'ban':
                await handleBanCommand(message, args);
                break;
            case 'mute':
                await handleMuteCommand(message, args);
                break;
            case 'unmute':
                await handleUnmuteCommand(message, args);
                break;
            case 'poll':
                await polls.handlePollCommand(message, args, db);
                break;
            case 'reactionrole':
                await polls.handleReactionRoleCommand(message, args, db);
                break;
            case 'play':
            case 'skip':
            case 'volume':
            case 'disconnect':
            case 'leave':
            case 'loop':
            case 'shuffle':
            case 'remove':
            case 'nowplaying':
            case 'np':
            case 'stop':
            case 'queue':
                const devHellEmbed = new EmbedBuilder()
                    .setTitle('🚧 Under Development')
                    .setColor('#ff6b35')
                    .setDescription('**This feature is stuck in development hell**')
                    .addFields({
                        name: '🎵 Music Commands',
                        value: 'Voice functionality requires UDP networking which isn\'t reliable in cloud environments.',
                        inline: false
                    })
                    .setFooter({ text: 'All other bot features work perfectly!' });
                
                await message.reply({ embeds: [devHellEmbed] });
                break;
            case 'audio':
                const audioHelp = new EmbedBuilder()
                    .setTitle('🎵 Audio Sources Guide')
                    .setColor('#3498db')
                    .setDescription('Here are the audio sources that work:')
                    .addFields(
                        { name: '🎧 Direct Audio URLs', value: '`*play https://example.com/song.mp3`\nSupports: .mp3, .wav, .ogg, .m4a, .aac, .flac', inline: false },
                        { name: '🌊 SoundCloud', value: '`*play https://soundcloud.com/artist/track`\nDirect SoundCloud links', inline: false },
                        { name: '🎵 Local Files', value: 'Upload audio files to the server and use file paths', inline: false },
                        { name: '🔊 Test Audio', value: 'Use any search term to hear a test tone (440Hz)', inline: false }
                    )
                    .setFooter({ text: 'YouTube is blocked, but these alternatives work great!' });
                
                await message.reply({ embeds: [audioHelp] });
                break;
            case 'permissions':
            case 'perms':
                if (!message.member.voice.channel) {
                    return message.reply('❌ Join a voice channel first to check permissions!');
                }
                
                const voiceChannel = message.member.voice.channel;
                const botMember = message.guild.members.me;
                const permissions = voiceChannel.permissionsFor(botMember);
                
                const permissionEmbed = new EmbedBuilder()
                    .setTitle('🔐 Bot Voice Permissions Check')
                    .setColor(permissions.has('Connect') && permissions.has('Speak') ? '#00ff00' : '#ff0000')
                    .addFields(
                        { 
                            name: '🔌 Connect Permission', 
                            value: permissions.has('Connect') ? '✅ Granted' : '❌ Missing',
                            inline: true 
                        },
                        { 
                            name: '🎤 Speak Permission', 
                            value: permissions.has('Speak') ? '✅ Granted' : '❌ Missing',
                            inline: true 
                        },
                        { 
                            name: '🔊 Use Voice Activity', 
                            value: permissions.has('UseVAD') ? '✅ Granted' : '❌ Missing',
                            inline: true 
                        },
                        {
                            name: '📍 Voice Channel',
                            value: `${voiceChannel.name} (${voiceChannel.id})`,
                            inline: false
                        },
                        {
                            name: '🔧 Troubleshooting',
                            value: permissions.has('Connect') && permissions.has('Speak') 
                                ? 'Permissions look good! Check your Discord audio settings.'
                                : 'Missing permissions! Ask a server admin to grant voice permissions.',
                            inline: false
                        }
                    )
                    .setFooter({ text: 'If permissions are OK but no audio, check Discord client volume settings' });
                
                await message.reply({ embeds: [permissionEmbed] });
                break;
            case 'testfile':
                // Create a test audio file that users can download and verify
                const { spawn } = require('child_process');
                const path = require('path');
                const fs = require('fs');
                
                const testAudioPath = path.join(__dirname, 'bot_audio_test.mp3');
                
                const ffmpeg = spawn('ffmpeg', [
                    '-f', 'lavfi',
                    '-i', 'sine=frequency=440:duration=3',
                    '-f', 'mp3',
                    '-y',
                    testAudioPath
                ]);
                
                ffmpeg.on('close', (code) => {
                    if (code === 0 && fs.existsSync(testAudioPath)) {
                        message.reply({
                            content: '🎵 **Audio Test File Created!**\nThis 440Hz tone proves audio generation works. Discord voice connections may not work in this environment, but the audio system is functional.',
                            files: [testAudioPath]
                        }).then(() => {
                            // Clean up after sending
                            setTimeout(() => {
                                if (fs.existsSync(testAudioPath)) {
                                    fs.unlinkSync(testAudioPath);
                                }
                            }, 5000);
                        });
                    } else {
                        message.reply('❌ Failed to create test audio file.');
                    }
                });
                
                ffmpeg.stderr.on('data', () => {}); // Suppress output
                break;
            case 'cultivate':
                await cultivation.handleCultivateCommand(message, db);
                break;
            case 'breakthrough':
                await cultivation.handleBreakthroughCommand(message, db);
                break;
            case 'profile':
                await cultivation.handleProfileCommand(message, db, args);
                break;
            case 'root':
                await cultivation.handleSpiritualRootCommand(message, db);
                break;
            case 'sect':
                await cultivation.handleSectCommand(message, args, db);
                break;
            case 'shop':
                await cultivation.handleShopCommand(message, args, db);
                break;
            case 'strongest':
                await cultivation.handleStrongestCommand(message, db);
                break;
            case 'richest':
                await cultivation.handleRichestCommand(message, db);
                break;
            case 'inventory':
                await cultivation.handleInventoryCommand(message, db);
                break;
            case 'trade':
                await cultivation.handleTradeCommand(message, args, db);
                break;
            case 'accept':
                await cultivation.handleAcceptCommand(message, db);
                break;
            case 'decline':
                await cultivation.handleDeclineCommand(message);
                break;
            case 'style':
                await cultivation.handleStyleCommand(message, args, db);
                break;
            case 'weapon':
                await cultivation.handleWeaponCommand(message, args, db);
                break;
            case 'mission':
                await cultivation.handleMissionCommand(message, db, args);
                break;
            case 'health':
                await cultivation.handleHealthCommand(message, db);
                break;
            case 'root-potions':
                await cultivation.handleRootPotionsCommand(message, db);
                break;
            case 'upgrade-root':
                await cultivation.handleUpgradeRootCommand(message, args, db);
                break;
            case 'weapon-trial':
                await cultivation.handleWeaponTrialCommand(message, args, db);
                break;
            case 'suppress':
                await cultivation.handleSuppressCommand(message, db);
                break;
            case 'admin-heal':
                // Hidden admin command - not in help
                if (!message.member.permissions.has('Administrator')) {
                    return message.reply('❌ Unknown command. Use `*help` to see available commands.');
                }
                await handleAdminHealCommand(message, args, db);
                break;
            case 'fix-qi':
                // Hidden fix command for null qi issues
                await handleFixQiCommand(message, args, db);
                break;
            case 'test-rewards':
                // Debug command to test mission rewards
                await handleTestRewardsCommand(message, args, db);
                break;
            case 'debug-profile':
                // Debug command to check cultivation data
                await handleDebugProfileCommand(message, args, db);
                break;
            case 'lol':
                await lolTracker.handleLolCommand(message, args, db);
                break;
            case 'rank':
                await lolTracker.handleRankCommand(message, args, db);
                break;
            default:
                // Check for custom commands or ignore
                break;
        }
    } catch (error) {
        console.error(`❌ Error executing command ${commandName}:`, error);
        message.reply('❌ An error occurred while executing this command!');
    }
});

// Reaction role handling
client.on('messageReactionAdd', async (reaction, user) => {
    if (user.bot) return;
    
    const messageId = reaction.message.id;
    const emoji = reaction.emoji.name;
    
    db.get(`SELECT role_id FROM reaction_roles WHERE message_id = ? AND emoji = ?`, 
           [messageId, emoji], async (err, row) => {
        if (row) {
            const guild = reaction.message.guild;
            const member = guild.members.cache.get(user.id);
            const role = guild.roles.cache.get(row.role_id);
            
            if (member && role) {
                try {
                    await member.roles.add(role);
                    console.log(`✅ Added role ${role.name} to ${user.username}`);
                } catch (error) {
                    console.error('❌ Error adding role:', error);
                }
            }
        }
    });
});

client.on('messageReactionRemove', async (reaction, user) => {
    if (user.bot) return;
    
    const messageId = reaction.message.id;
    const emoji = reaction.emoji.name;
    
    db.get(`SELECT role_id FROM reaction_roles WHERE message_id = ? AND emoji = ?`, 
           [messageId, emoji], async (err, row) => {
        if (row) {
            const guild = reaction.message.guild;
            const member = guild.members.cache.get(user.id);
            const role = guild.roles.cache.get(row.role_id);
            
            if (member && role) {
                try {
                    await member.roles.remove(role);
                    console.log(`➖ Removed role ${role.name} from ${user.username}`);
                } catch (error) {
                    console.error('❌ Error removing role:', error);
                }
            }
        }
    });
});

// Import additional modules
const cultivation = require('./cultivation.js');
const lolTracker = require('./lol-tracker.js');
const polls = require('./polls.js');
const music = require('./music.js');

// Command handlers
async function handleHelpCommand(message) {
    const embed = new EmbedBuilder()
        .setTitle('🤖 Bot Commands')
        .setColor('#00ff00')
        .addFields(
            { name: '🛡️ Moderation', value: '`*kick @user reason`\n`*ban @user reason`\n`*mute @user duration`\n`*unmute @user`', inline: true },
            { name: '🎵 Music', value: '`*play <song>`\n`*skip`\n`*volume [0-100]`\n`*queue`\n`*nowplaying`\n`*loop`\n`*shuffle`\n`*remove <position>`\n`*disconnect`\n`*stop`', inline: true },
            { name: '📊 Polls', value: '`*poll "Question" "Option1" "Option2"`\n`*reactionrole <emoji> <@role>`', inline: true },
            { name: '⚔️ Cultivation Game', value: '`*cultivate`\n`*profile`\n`*shop`\n`*strongest`\n`*richest`\n`*inventory`\n`*trade @user item qty`\n`*style [body/mind/qi/sword]`\n`*weapon [tier] [name]`\n`*mission`\n`*health`\n`*root-potions`\n`*upgrade-root [potion]`', inline: true },
            { name: '🎮 League of Legends', value: '`*lol <summoner> <region>`\n`*rank [@user]`', inline: true },
            { name: '⚙️ Utility', value: '`*ping`\n`*help`', inline: true }
        )
        .setFooter({ text: 'More features coming soon!' });
    
    await message.reply({ embeds: [embed] });
}

async function handlePingCommand(message) {
    const embed = new EmbedBuilder()
        .setTitle('🏓 Pong!')
        .setColor('#00ff00')
        .setDescription(`Latency: ${Date.now() - message.createdTimestamp}ms\nAPI Latency: ${client.ws.ping}ms`);
    
    await message.reply({ embeds: [embed] });
}

// Moderation commands
async function handleKickCommand(message, args) {
    if (!message.member.permissions.has('KICK_MEMBERS')) {
        return message.reply('❌ You need the "Kick Members" permission to use this command!');
    }
    
    const user = message.mentions.users.first();
    if (!user) return message.reply('❌ Please mention a user to kick!');
    
    const member = message.guild.members.cache.get(user.id);
    if (!member) return message.reply('❌ User not found in this server!');
    
    const reason = args.slice(1).join(' ') || 'No reason provided';
    
    try {
        await member.kick(reason);
        
        const embed = new EmbedBuilder()
            .setTitle('👢 Member Kicked')
            .setColor('#ff6600')
            .addFields(
                { name: 'User', value: `${user.tag} (${user.id})`, inline: true },
                { name: 'Moderator', value: message.author.tag, inline: true },
                { name: 'Reason', value: reason, inline: false }
            );
        
        await message.reply({ embeds: [embed] });
    } catch (error) {
        console.error('❌ Kick error:', error);
        message.reply('❌ Failed to kick the user!');
    }
}

async function handleBanCommand(message, args) {
    if (!message.member.permissions.has('BAN_MEMBERS')) {
        return message.reply('❌ You need the "Ban Members" permission to use this command!');
    }
    
    const user = message.mentions.users.first();
    if (!user) return message.reply('❌ Please mention a user to ban!');
    
    const member = message.guild.members.cache.get(user.id);
    const reason = args.slice(1).join(' ') || 'No reason provided';
    
    try {
        if (member) {
            await member.ban({ reason });
        } else {
            await message.guild.members.ban(user.id, { reason });
        }
        
        const embed = new EmbedBuilder()
            .setTitle('🔨 Member Banned')
            .setColor('#ff0000')
            .addFields(
                { name: 'User', value: `${user.tag} (${user.id})`, inline: true },
                { name: 'Moderator', value: message.author.tag, inline: true },
                { name: 'Reason', value: reason, inline: false }
            );
        
        await message.reply({ embeds: [embed] });
    } catch (error) {
        console.error('❌ Ban error:', error);
        message.reply('❌ Failed to ban the user!');
    }
}

async function handleMuteCommand(message, args) {
    if (!message.member.permissions.has('MANAGE_ROLES')) {
        return message.reply('❌ You need the "Manage Roles" permission to use this command!');
    }
    
    const user = message.mentions.users.first();
    if (!user) return message.reply('❌ Please mention a user to mute!');
    
    const member = message.guild.members.cache.get(user.id);
    if (!member) return message.reply('❌ User not found in this server!');
    
    // Create or find muted role
    let muteRole = message.guild.roles.cache.find(role => role.name === 'Muted');
    if (!muteRole) {
        try {
            muteRole = await message.guild.roles.create({
                name: 'Muted',
                color: '#818386',
                permissions: []
            });
            
            // Set permissions for muted role in all channels
            message.guild.channels.cache.forEach(async channel => {
                await channel.permissionOverwrites.edit(muteRole, {
                    SEND_MESSAGES: false,
                    ADD_REACTIONS: false,
                    SPEAK: false
                });
            });
        } catch (error) {
            console.error('❌ Error creating mute role:', error);
            return message.reply('❌ Failed to create mute role!');
        }
    }
    
    try {
        await member.roles.add(muteRole);
        
        const duration = args[1] || 'indefinite';
        
        const embed = new EmbedBuilder()
            .setTitle('🔇 Member Muted')
            .setColor('#9d9d9d')
            .addFields(
                { name: 'User', value: `${user.tag} (${user.id})`, inline: true },
                { name: 'Moderator', value: message.author.tag, inline: true },
                { name: 'Duration', value: duration, inline: true }
            );
        
        await message.reply({ embeds: [embed] });
    } catch (error) {
        console.error('❌ Mute error:', error);
        message.reply('❌ Failed to mute the user!');
    }
}

async function handleUnmuteCommand(message, args) {
    if (!message.member.permissions.has('MANAGE_ROLES')) {
        return message.reply('❌ You need the "Manage Roles" permission to use this command!');
    }
    
    const user = message.mentions.users.first();
    if (!user) return message.reply('❌ Please mention a user to unmute!');
    
    const member = message.guild.members.cache.get(user.id);
    if (!member) return message.reply('❌ User not found in this server!');
    
    const muteRole = message.guild.roles.cache.find(role => role.name === 'Muted');
    if (!muteRole) return message.reply('❌ No mute role found!');
    
    try {
        await member.roles.remove(muteRole);
        
        const embed = new EmbedBuilder()
            .setTitle('🔊 Member Unmuted')
            .setColor('#00ff00')
            .addFields(
                { name: 'User', value: `${user.tag} (${user.id})`, inline: true },
                { name: 'Moderator', value: message.author.tag, inline: true }
            );
        
        await message.reply({ embeds: [embed] });
    } catch (error) {
        console.error('❌ Unmute error:', error);
        message.reply('❌ Failed to unmute the user!');
    }
}

async function handleAdminHealCommand(message, args, db) {
    const targetUser = message.mentions.users.first() || message.author;
    const userId = targetUser.id;
    
    db.get(`SELECT * FROM cultivation_users WHERE user_id = ?`, [userId], (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return message.reply('❌ Database error occurred!');
        }
        
        if (!user) {
            return message.reply('❌ User not found in cultivation database.');
        }
        
        // Reset health to maximum and clear death penalty
        db.run(`UPDATE cultivation_users SET 
                health_points = max_health,
                death_penalty_until = NULL
                WHERE user_id = ?`, [userId], (updateErr) => {
            if (updateErr) {
                console.error('Database error:', updateErr);
                return message.reply('❌ Failed to reset health!');
            }
            
            const { EmbedBuilder } = require('discord.js');
            const embed = new EmbedBuilder()
                .setTitle('⚡ Admin Heal')
                .setDescription('Health has been fully restored')
                .addFields(
                    { name: '👤 Target', value: targetUser.username, inline: true },
                    { name: '❤️ Health', value: `${user.max_health}/${user.max_health}`, inline: true },
                    { name: '💀 Death Penalty', value: 'Cleared', inline: true }
                )
                .setColor(0x00FF00);
            
            message.reply({ embeds: [embed] });
        });
    });
}

async function handleFixQiCommand(message, args, db) {
    const userId = message.author.id;
    
    db.get(`SELECT * FROM cultivation_users WHERE user_id = ?`, [userId], (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return message.reply('❌ Database error occurred!');
        }
        
        if (!user) {
            return message.reply('❌ You need to start cultivating first! Use `*cultivate` to begin.');
        }
        
        // Fix null qi points and other potential issues
        const maxQi = 100 + (user.cultivation_level * (50 + Math.floor(user.cultivation_level / 10) * 25));
        const fixedQi = user.qi_points || 100; // Default to 100 if null
        const fixedStones = user.spiritual_stones || 0;
        const fixedHealth = user.health_points || 1000;
        const fixedMaxHealth = user.max_health || 1000;
        
        db.run(`UPDATE cultivation_users SET 
                qi_points = ?,
                spiritual_stones = ?,
                health_points = ?,
                max_health = ?,
                last_health_regen = CURRENT_TIMESTAMP
                WHERE user_id = ?`, [fixedQi, fixedStones, fixedHealth, fixedMaxHealth, userId], (updateErr) => {
            if (updateErr) {
                console.error('Database error:', updateErr);
                return message.reply('❌ Failed to fix cultivation data!');
            }
            
            const { EmbedBuilder } = require('discord.js');
            const embed = new EmbedBuilder()
                .setTitle('🔧 Cultivation Data Fixed')
                .setDescription('Your cultivation profile has been repaired!')
                .addFields(
                    { name: '💧 Qi Points', value: `${fixedQi}/${maxQi}`, inline: true },
                    { name: '💎 Spiritual Stones', value: `${fixedStones}`, inline: true },
                    { name: '❤️ Health', value: `${fixedHealth}/${fixedMaxHealth}`, inline: true }
                )
                .setColor(0x00FF00);
            
            message.reply({ embeds: [embed] });
        });
    });
}

async function handleTestRewardsCommand(message, args, db) {
    const userId = message.author.id;
    
    db.get(`SELECT * FROM cultivation_users WHERE user_id = ?`, [userId], (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return message.reply('❌ Database error occurred!');
        }
        
        if (!user) {
            return message.reply('❌ You need to start cultivating first! Use `*cultivate` to begin.');
        }
        
        // Add test items to inventory
        let inventory = {};
        try {
            inventory = JSON.parse(user.inventory || '{}');
        } catch (error) {
            inventory = {};
        }
        
        // Add test rewards
        inventory['Rare Pills'] = (inventory['Rare Pills'] || 0) + 3;
        inventory['Weapon Materials'] = (inventory['Weapon Materials'] || 0) + 2;
        inventory['Random Materials'] = (inventory['Random Materials'] || 0) + 1;
        
        db.run(`UPDATE cultivation_users SET inventory = ? WHERE user_id = ?`, 
               [JSON.stringify(inventory), userId], (updateErr) => {
            if (updateErr) {
                console.error('Database error:', updateErr);
                return message.reply('❌ Failed to add test rewards!');
            }
            
            const { EmbedBuilder } = require('discord.js');
            const embed = new EmbedBuilder()
                .setTitle('🎁 Test Rewards Added')
                .setDescription('Added test items to your inventory!')
                .addFields(
                    { name: '💊 Rare Pills', value: '+3', inline: true },
                    { name: '⚔️ Weapon Materials', value: '+2', inline: true },
                    { name: '🔮 Random Materials', value: '+1', inline: true }
                )
                .setColor(0x00FF00);
            
            message.reply({ embeds: [embed] });
        });
    });
}

async function handleDebugProfileCommand(message, args, db) {
    const userId = message.author.id;
    
    db.get(`SELECT * FROM cultivation_users WHERE user_id = ?`, [userId], (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return message.reply('❌ Database error occurred!');
        }
        
        if (!user) {
            return message.reply('❌ You need to start cultivating first! Use `*cultivate` to begin.');
        }
        
        const { EmbedBuilder } = require('discord.js');
        const embed = new EmbedBuilder()
            .setTitle('🔍 Debug Profile Data')
            .setDescription('Raw cultivation data from database:')
            .addFields(
                { name: '🆔 User ID', value: user.user_id, inline: true },
                { name: '📊 Level', value: `${user.cultivation_level || 'NULL'}`, inline: true },
                { name: '💧 Qi Points', value: `${user.qi_points || 'NULL'}`, inline: true },
                { name: '💎 Spiritual Stones', value: `${user.spiritual_stones || 'NULL'}`, inline: true },
                { name: '❤️ Health', value: `${user.health_points || 'NULL'}/${user.max_health || 'NULL'}`, inline: true },
                { name: '🧘 Style', value: `${user.cultivation_style || 'NULL'}`, inline: true },
                { name: '🎯 Missions', value: `${user.missions_completed || 'NULL'}`, inline: true },
                { name: '⚔️ Weapon', value: `${user.weapon_name || 'NULL'}`, inline: true },
                { name: '🎒 Inventory', value: `${user.inventory || 'NULL'}`, inline: false }
            )
            .setColor(0x0099FF);
        
        message.reply({ embeds: [embed] });
    });
}

// Start background tasks
function startBackgroundTasks() {
    // Cultivation energy regeneration (every hour)
    const energyRegen = new cron.CronJob('0 * * * *', () => {
        db.run(`UPDATE cultivation_users SET qi_points = MIN(qi_points + 10, 1000)`);
        console.log('🌟 Regenerated cultivation energy for all users');
    });
    energyRegen.start();
    
    // League rank updates (every 6 hours)
    const rankUpdater = new cron.CronJob('0 */6 * * *', async () => {
        console.log('🎮 Updating League of Legends ranks...');
        await lolTracker.updateAllLolRanks();
    });
    rankUpdater.start();
    
    // Keepalive system (every 5 minutes)
    const keepalive = new cron.CronJob('*/5 * * * *', () => {
        const fs = require('fs');
        const timestamp = new Date().toISOString();
        fs.appendFileSync('keepalive.txt', '.\n');
        console.log(`🟢 Keepalive: ${timestamp}`);
    });
    keepalive.start();
}


// Export for external use
module.exports = { client, db };

// Start the bot
console.log('🚀 Starting Discord bot...');
client.login(process.env.DISCORD_BOT_TOKEN).catch(console.error);