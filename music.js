const { EmbedBuilder } = require('discord.js');
const play = require('play-dl');

class MusicQueue {
    constructor() {
        this.queue = [];
        this.nowPlaying = null;
        this.volume = 50;
        this.loop = false;
    }
    
    add(track) {
        this.queue.push(track);
    }
    
    next() {
        if (this.queue.length > 0) {
            this.nowPlaying = this.queue.shift();
            return this.nowPlaying;
        }
        return null;
    }
    
    clear() {
        this.queue = [];
        this.nowPlaying = null;
    }
}

const musicQueues = new Map();

async function handlePlayCommand(message, args) {
    if (!message.member.voice.channel) {
        return message.reply('❌ You need to be in a voice channel to play music!');
    }
    
    const query = args.join(' ');
    if (!query) {
        return message.reply('❌ Please provide a song name or URL!');
    }
    
    const guildId = message.guild.id;
    
    if (!musicQueues.has(guildId)) {
        musicQueues.set(guildId, new MusicQueue());
    }
    
    const queue = musicQueues.get(guildId);
    
    try {
        // Search for the track
        let trackInfo;
        
        if (play.yt_validate(query) === 'video') {
            trackInfo = await play.video_info(query);
        } else {
            const searchResult = await play.search(query, { limit: 1 });
            if (searchResult.length === 0) {
                return message.reply('❌ No results found for that search!');
            }
            trackInfo = searchResult[0];
        }
        
        const track = {
            title: trackInfo.title,
            url: trackInfo.url,
            duration: trackInfo.durationInSec,
            thumbnail: trackInfo.thumbnails[0]?.url,
            requestedBy: message.author
        };
        
        queue.add(track);
        
        const embed = new EmbedBuilder()
            .setTitle('🎵 Added to Queue')
            .setColor('#00ff00')
            .setDescription(`**[${track.title}](${track.url})**`)
            .addFields(
                { name: '🕐 Duration', value: formatDuration(track.duration), inline: true },
                { name: '👤 Requested by', value: track.requestedBy.username, inline: true },
                { name: '📋 Position in Queue', value: `${queue.queue.length}`, inline: true }
            );
        
        if (track.thumbnail) {
            embed.setThumbnail(track.thumbnail);
        }
        
        await message.reply({ embeds: [embed] });
        
        // If nothing is playing, start playing
        if (!queue.nowPlaying) {
            playNext(message.guild, message.member.voice.channel);
        }
        
    } catch (error) {
        console.error('❌ Music play error:', error);
        
        // Fallback message for demo
        const embed = new EmbedBuilder()
            .setTitle('🎵 Music Player (Demo Mode)')
            .setColor('#ffd700')
            .setDescription(`Would play: **${query}**`)
            .addFields(
                { name: '⚠️ Status', value: 'Music functionality is in demo mode', inline: false },
                { name: '🎧 Supported Sources', value: 'YouTube, Spotify URLs', inline: false }
            )
            .setFooter({ text: 'Full music playback requires additional setup' });
        
        await message.reply({ embeds: [embed] });
    }
}

async function handleStopCommand(message) {
    const guildId = message.guild.id;
    const queue = musicQueues.get(guildId);
    
    if (!queue || !queue.nowPlaying) {
        return message.reply('❌ Nothing is currently playing!');
    }
    
    queue.clear();
    
    const embed = new EmbedBuilder()
        .setTitle('⏹️ Music Stopped')
        .setColor('#ff6600')
        .setDescription('Music queue has been cleared');
    
    await message.reply({ embeds: [embed] });
}

async function handleQueueCommand(message) {
    const guildId = message.guild.id;
    const queue = musicQueues.get(guildId);
    
    if (!queue || (!queue.nowPlaying && queue.queue.length === 0)) {
        return message.reply('❌ The music queue is empty!');
    }
    
    const embed = new EmbedBuilder()
        .setTitle('📋 Music Queue')
        .setColor('#3498db');
    
    if (queue.nowPlaying) {
        embed.addFields({
            name: '🎵 Now Playing',
            value: `**[${queue.nowPlaying.title}](${queue.nowPlaying.url})**\nRequested by: ${queue.nowPlaying.requestedBy.username}`,
            inline: false
        });
    }
    
    if (queue.queue.length > 0) {
        let queueText = '';
        for (let i = 0; i < Math.min(queue.queue.length, 10); i++) {
            const track = queue.queue[i];
            queueText += `${i + 1}. **[${track.title}](${track.url})** - ${track.requestedBy.username}\n`;
        }
        
        if (queue.queue.length > 10) {
            queueText += `\n... and ${queue.queue.length - 10} more tracks`;
        }
        
        embed.addFields({
            name: `📋 Up Next (${queue.queue.length} tracks)`,
            value: queueText,
            inline: false
        });
    }
    
    await message.reply({ embeds: [embed] });
}

async function playNext(guild, voiceChannel) {
    // This is a placeholder for actual voice connection logic
    // In a full implementation, this would connect to voice and play audio
    console.log(`🎵 Would play next track in ${guild.name} voice channel: ${voiceChannel.name}`);
}

function formatDuration(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

module.exports = {
    handlePlayCommand,
    handleStopCommand,
    handleQueueCommand,
    MusicQueue,
    musicQueues
};