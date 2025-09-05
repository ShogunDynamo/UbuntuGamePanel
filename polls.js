const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

async function handlePollCommand(message, args, db) {
    if (args.length < 3) {
        return message.reply('❌ Usage: `*poll "Question" "Option1" "Option2" ["Option3" ...]`');
    }
    
    // Parse arguments - looking for quoted strings
    const pollArgs = [];
    let currentArg = '';
    let inQuotes = false;
    
    for (let i = 0; i < args.length; i++) {
        const word = args[i];
        
        if (word.startsWith('"') && !inQuotes) {
            inQuotes = true;
            currentArg = word.slice(1);
        } else if (word.endsWith('"') && inQuotes) {
            currentArg += ' ' + word.slice(0, -1);
            pollArgs.push(currentArg);
            currentArg = '';
            inQuotes = false;
        } else if (inQuotes) {
            currentArg += ' ' + word;
        } else if (!inQuotes && word.startsWith('"') && word.endsWith('"')) {
            pollArgs.push(word.slice(1, -1));
        }
    }
    
    if (pollArgs.length < 3) {
        return message.reply('❌ Need at least a question and 2 options in quotes!');
    }
    
    const question = pollArgs[0];
    const options = pollArgs.slice(1);
    
    if (options.length > 10) {
        return message.reply('❌ Maximum 10 poll options allowed!');
    }
    
    const pollId = `poll_${Date.now()}_${message.author.id}`;
    const reactions = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
    
    const embed = new EmbedBuilder()
        .setTitle('📊 Poll')
        .setColor('#3498db')
        .setDescription(`**${question}**`)
        .setFooter({ text: `Poll ID: ${pollId} | Created by ${message.author.username}` });
    
    let optionsText = '';
    for (let i = 0; i < options.length; i++) {
        optionsText += `${reactions[i]} ${options[i]}\n`;
    }
    
    embed.addFields({ name: 'Options', value: optionsText, inline: false });
    
    try {
        const pollMessage = await message.reply({ embeds: [embed] });
        
        // Add reaction emojis
        for (let i = 0; i < options.length; i++) {
            await pollMessage.react(reactions[i]);
        }
        
        // Store poll in database
        const pollData = {
            options: options,
            votes: new Array(options.length).fill(0),
            voters: []
        };
        
        db.run(`INSERT INTO polls (poll_id, guild_id, channel_id, message_id, title, options, votes, created_by, expires_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '+24 hours'))`,
               [pollId, message.guild.id, message.channel.id, pollMessage.id, 
                question, JSON.stringify(options), JSON.stringify(pollData.votes), 
                message.author.id]);
        
        setTimeout(() => {
            endPoll(pollMessage, pollId, db);
        }, 24 * 60 * 60 * 1000); // 24 hours
        
    } catch (error) {
        console.error('❌ Poll creation error:', error);
        message.reply('❌ Failed to create poll!');
    }
}

async function endPoll(pollMessage, pollId, db) {
    db.get(`SELECT * FROM polls WHERE poll_id = ?`, [pollId], async (err, poll) => {
        if (err || !poll) return;
        
        try {
            const message = await pollMessage.fetch();
            const reactions = message.reactions.cache;
            
            const results = [];
            const options = JSON.parse(poll.options);
            const reactionEmojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
            
            for (let i = 0; i < options.length; i++) {
                const reaction = reactions.get(reactionEmojis[i]);
                const count = reaction ? reaction.count - 1 : 0; // -1 to exclude bot reaction
                results.push({ option: options[i], votes: count });
            }
            
            results.sort((a, b) => b.votes - a.votes);
            
            const embed = new EmbedBuilder()
                .setTitle('📊 Poll Results')
                .setColor('#e74c3c')
                .setDescription(`**${poll.title}**`)
                .setFooter({ text: `Poll ended • Total votes: ${results.reduce((sum, r) => sum + r.votes, 0)}` });
            
            let resultsText = '';
            for (let i = 0; i < results.length; i++) {
                const percentage = results.reduce((sum, r) => sum + r.votes, 0) > 0 ? 
                    Math.round((results[i].votes / results.reduce((sum, r) => sum + r.votes, 0)) * 100) : 0;
                
                resultsText += `${i === 0 ? '🏆' : '📍'} **${results[i].option}**: ${results[i].votes} votes (${percentage}%)\n`;
            }
            
            embed.addFields({ name: 'Results', value: resultsText || 'No votes received', inline: false });
            
            await message.edit({ embeds: [embed] });
            await message.reactions.removeAll();
            
            // Mark as completed in database
            db.run(`UPDATE polls SET expires_at = CURRENT_TIMESTAMP WHERE poll_id = ?`, [pollId]);
            
        } catch (error) {
            console.error('❌ Poll ending error:', error);
        }
    });
}

async function handleReactionRoleCommand(message, args, db) {
    if (!message.member.permissions.has('MANAGE_ROLES')) {
        return message.reply('❌ You need the "Manage Roles" permission to set up reaction roles!');
    }
    
    if (args.length < 2) {
        return message.reply('❌ Usage: `*reactionrole <emoji> <@role>`');
    }
    
    const emoji = args[0];
    const role = message.mentions.roles.first();
    
    if (!role) {
        return message.reply('❌ Please mention a valid role!');
    }
    
    const embed = new EmbedBuilder()
        .setTitle('🎭 Reaction Role Setup')
        .setColor('#9b59b6')
        .setDescription(`React with ${emoji} to get the **${role.name}** role!`)
        .setFooter({ text: 'React below to get your role automatically' });
    
    try {
        const setupMessage = await message.reply({ embeds: [embed] });
        await setupMessage.react(emoji);
        
        // Store reaction role in database
        db.run(`INSERT OR REPLACE INTO reaction_roles (message_id, emoji, role_id) VALUES (?, ?, ?)`,
               [setupMessage.id, emoji, role.id]);
        
        console.log(`✅ Reaction role setup: ${emoji} -> ${role.name}`);
        
    } catch (error) {
        console.error('❌ Reaction role setup error:', error);
        message.reply('❌ Failed to set up reaction role! Make sure the emoji is valid.');
    }
}

module.exports = {
    handlePollCommand,
    handleReactionRoleCommand,
    endPoll
};