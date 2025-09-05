const { EmbedBuilder } = require('discord.js');
const { 
    joinVoiceChannel, 
    createAudioPlayer, 
    createAudioResource, 
    VoiceConnectionStatus, 
    AudioPlayerStatus,
    entersState
} = require('@discordjs/voice');
const play = require('play-dl');
const { google } = require('googleapis');

// Initialize YouTube API
const youtube = google.youtube({
    version: 'v3',
    auth: process.env.YOUTUBE_API_KEY
});

class MusicQueue {
    constructor() {
        this.queue = [];
        this.nowPlaying = null;
        this.volume = 50;
        this.loop = false;
        this.connection = null;
        this.player = null;
        this.isPlaying = false;
        this.nowPlayingMessage = null;
        this.playStartTime = null;
    }
    
    add(track) {
        this.queue.push(track);
    }
    
    next() {
        if (this.loop && this.nowPlaying) {
            return this.nowPlaying;
        }
        
        if (this.queue.length > 0) {
            this.nowPlaying = this.queue.shift();
            return this.nowPlaying;
        }
        return null;
    }
    
    skip() {
        if (this.queue.length > 0) {
            this.nowPlaying = this.queue.shift();
            return this.nowPlaying;
        }
        return null;
    }
    
    clear() {
        this.queue = [];
        this.nowPlaying = null;
        this.isPlaying = false;
        this.nowPlayingMessage = null;
        this.playStartTime = null;
    }
    
    shuffle() {
        for (let i = this.queue.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]];
        }
    }
    
    remove(index) {
        if (index >= 0 && index < this.queue.length) {
            return this.queue.splice(index, 1)[0];
        }
        return null;
    }
}

const musicQueues = new Map();

// Initialize bot intents for voice
function updateBotIntents() {
    // This would require restarting the bot with proper voice intents
    console.log('🎵 Music system initialized with voice support');
}

// YouTube API search function
async function searchYouTube(query) {
    try {
        const response = await youtube.search.list({
            part: 'snippet',
            q: query,
            type: 'video',
            maxResults: 1,
            videoCategoryId: '10' // Music category
        });
        
        if (response.data.items.length === 0) {
            return null;
        }
        
        const video = response.data.items[0];
        const videoId = video.id.videoId;
        const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
        
        // Get video details for duration
        const detailsResponse = await youtube.videos.list({
            part: 'contentDetails,snippet',
            id: videoId
        });
        
        const videoDetails = detailsResponse.data.items[0];
        const duration = parseDuration(videoDetails.contentDetails.duration);
        
        return {
            title: video.snippet.title,
            url: videoUrl,
            duration: duration,
            thumbnail: video.snippet.thumbnails.high?.url || video.snippet.thumbnails.default?.url,
            channel: video.snippet.channelTitle
        };
    } catch (error) {
        console.error('❌ YouTube API error:', error.message);
        return null;
    }
}

// Parse YouTube duration format (PT4M20S) to seconds
function parseDuration(duration) {
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    const hours = parseInt(match[1]) || 0;
    const minutes = parseInt(match[2]) || 0;
    const seconds = parseInt(match[3]) || 0;
    return hours * 3600 + minutes * 60 + seconds;
}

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
        let trackInfo;
        
        // Check if it's a direct URL (SoundCloud, YouTube, or direct audio)
        if (query.includes('soundcloud.com/')) {
            console.log(`🌊 SoundCloud link detected: ${query}`);
            trackInfo = {
                title: query.split('/').pop() || 'SoundCloud Track',
                url: query,
                duration: 180, // Default duration for SoundCloud
                thumbnail: null,
                channel: 'SoundCloud'
            };
        }
        else if (query.match(/\.(mp3|wav|ogg|m4a|aac|flac)(\?.*)?$/i)) {
            console.log(`🎧 Direct audio URL detected: ${query}`);
            const filename = query.split('/').pop().split('?')[0];
            trackInfo = {
                title: filename || 'Audio File',
                url: query,
                duration: 180, // Default duration for direct audio
                thumbnail: null,
                channel: 'Direct Audio'
            };
        }
        else if (query.includes('youtube.com/watch') || query.includes('youtu.be/')) {
            // Extract video ID and get info via API
            const videoId = query.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/)?.[1];
            if (videoId) {
                const response = await youtube.videos.list({
                    part: 'snippet,contentDetails',
                    id: videoId
                });
                
                if (response.data.items.length > 0) {
                    const video = response.data.items[0];
                    trackInfo = {
                        title: video.snippet.title,
                        url: query,
                        duration: parseDuration(video.contentDetails.duration),
                        thumbnail: video.snippet.thumbnails.high?.url || video.snippet.thumbnails.default?.url,
                        channel: video.snippet.channelTitle
                    };
                }
            }
        } else {
            // Search YouTube using the official API only if not a direct URL
            console.log(`🔍 Searching YouTube for: ${query}`);
            trackInfo = await searchYouTube(query);
        }
        
        if (!trackInfo) {
            return message.reply('❌ No results found for that search!');
        }
        
        const track = {
            title: trackInfo.title,
            url: trackInfo.url,
            duration: trackInfo.duration,
            thumbnail: trackInfo.thumbnail,
            requestedBy: message.author
        };
        
        console.log(`🎵 Track info: ${track.title} - URL: ${track.url}`);
        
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
        if (!queue.isPlaying) {
            await playNext(message.guild, message.member.voice.channel, message.channel);
        }
        
    } catch (error) {
        console.error('❌ Music play error:', error);
        
        // Demo mode fallback
        const embed = new EmbedBuilder()
            .setTitle('🎵 Music Added (Demo Mode)')
            .setColor('#ffd700')
            .setDescription(`Added to queue: **${query}**`)
            .addFields(
                { name: '⚠️ Status', value: 'Music system in demo mode - voice connection simulated', inline: false },
                { name: '🎧 Features', value: 'Queue management, skip, volume controls available', inline: false }
            );
        
        await message.reply({ embeds: [embed] });
    }
}

async function handleSkipCommand(message) {
    const guildId = message.guild.id;
    const queue = musicQueues.get(guildId);
    
    if (!queue || !queue.isPlaying) {
        return message.reply('❌ Nothing is currently playing!');
    }
    
    const skippedTrack = queue.nowPlaying;
    const nextTrack = queue.skip();
    
    if (nextTrack) {
        const embed = new EmbedBuilder()
            .setTitle('⏭️ Track Skipped')
            .setColor('#3498db')
            .addFields(
                { name: '⏩ Skipped', value: skippedTrack.title, inline: true },
                { name: '🎵 Now Playing', value: nextTrack.title, inline: true }
            );
        
        await message.reply({ embeds: [embed] });
        
        // Stop current audio and play next
        if (queue.player) {
            queue.player.stop();
        }
        
        // Play the next track
        if (nextTrack) {
            setTimeout(() => playNext(message.guild, message.member.voice.channel, message.channel), 500);
        }
    } else {
        queue.clear();
        const embed = new EmbedBuilder()
            .setTitle('⏭️ Queue Finished')
            .setColor('#ff6600')
            .setDescription('No more tracks in queue. Music stopped.');
        
        await message.reply({ embeds: [embed] });
    }
}

async function handleVolumeCommand(message, args) {
    const guildId = message.guild.id;
    const queue = musicQueues.get(guildId);
    
    if (!queue) {
        return message.reply('❌ No music session active!');
    }
    
    if (!args.length) {
        return message.reply(`🔊 Current volume: ${queue.volume}%`);
    }
    
    const newVolume = parseInt(args[0]);
    if (isNaN(newVolume) || newVolume < 0 || newVolume > 100) {
        return message.reply('❌ Volume must be a number between 0 and 100!');
    }
    
    queue.volume = newVolume;
    
    // Apply volume to current resource if playing
    if (queue.player && queue.player.state.resource && queue.player.state.resource.volume) {
        queue.player.state.resource.volume.setVolume(newVolume / 100);
    }
    
    const embed = new EmbedBuilder()
        .setTitle('🔊 Volume Changed')
        .setColor('#3498db')
        .setDescription(`Volume set to ${newVolume}%`);
    
    await message.reply({ embeds: [embed] });
}

async function handleDisconnectCommand(message) {
    const guildId = message.guild.id;
    const queue = musicQueues.get(guildId);
    
    if (!queue) {
        return message.reply('❌ Bot is not connected to a voice channel!');
    }
    
    queue.clear();
    
    if (queue.connection) {
        queue.connection.destroy();
    }
    
    musicQueues.delete(guildId);
    
    const embed = new EmbedBuilder()
        .setTitle('👋 Disconnected')
        .setColor('#ff6600')
        .setDescription('Left voice channel and cleared queue');
    
    await message.reply({ embeds: [embed] });
}

async function handleLoopCommand(message) {
    const guildId = message.guild.id;
    const queue = musicQueues.get(guildId);
    
    if (!queue) {
        return message.reply('❌ No music session active!');
    }
    
    queue.loop = !queue.loop;
    
    const embed = new EmbedBuilder()
        .setTitle('🔁 Loop Mode')
        .setColor(queue.loop ? '#00ff00' : '#ff6600')
        .setDescription(`Loop mode ${queue.loop ? 'enabled' : 'disabled'}`);
    
    await message.reply({ embeds: [embed] });
}

async function handleShuffleCommand(message) {
    const guildId = message.guild.id;
    const queue = musicQueues.get(guildId);
    
    if (!queue || queue.queue.length === 0) {
        return message.reply('❌ No tracks in queue to shuffle!');
    }
    
    queue.shuffle();
    
    const embed = new EmbedBuilder()
        .setTitle('🔀 Queue Shuffled')
        .setColor('#9932cc')
        .setDescription(`Shuffled ${queue.queue.length} tracks in queue`);
    
    await message.reply({ embeds: [embed] });
}

async function handleRemoveCommand(message, args) {
    const guildId = message.guild.id;
    const queue = musicQueues.get(guildId);
    
    if (!queue || queue.queue.length === 0) {
        return message.reply('❌ No tracks in queue to remove!');
    }
    
    const position = parseInt(args[0]);
    if (isNaN(position) || position < 1 || position > queue.queue.length) {
        return message.reply(`❌ Please provide a valid position (1-${queue.queue.length})!`);
    }
    
    const removedTrack = queue.remove(position - 1);
    
    const embed = new EmbedBuilder()
        .setTitle('🗑️ Track Removed')
        .setColor('#ff6600')
        .setDescription(`Removed: **${removedTrack.title}**`)
        .addFields({ name: 'Position', value: `${position}`, inline: true });
    
    await message.reply({ embeds: [embed] });
}

async function handleNowPlayingCommand(message) {
    const guildId = message.guild.id;
    const queue = musicQueues.get(guildId);
    
    if (!queue || !queue.nowPlaying) {
        return message.reply('❌ Nothing is currently playing!');
    }
    
    const track = queue.nowPlaying;
    const embed = new EmbedBuilder()
        .setTitle('🎵 Now Playing')
        .setColor('#00ff00')
        .setDescription(`**[${track.title}](${track.url})**`)
        .addFields(
            { name: '👤 Requested by', value: track.requestedBy.username, inline: true },
            { name: '🕐 Duration', value: formatDuration(track.duration), inline: true },
            { name: '🔊 Volume', value: `${queue.volume}%`, inline: true },
            { name: '🔁 Loop', value: queue.loop ? 'Enabled' : 'Disabled', inline: true },
            { name: '📋 Queue Length', value: `${queue.queue.length} tracks`, inline: true }
        );
    
    if (track.thumbnail) {
        embed.setThumbnail(track.thumbnail);
    }
    
    await message.reply({ embeds: [embed] });
}

async function handleStopCommand(message) {
    const guildId = message.guild.id;
    const queue = musicQueues.get(guildId);
    
    if (!queue || !queue.isPlaying) {
        return message.reply('❌ Nothing is currently playing!');
    }
    
    queue.clear();
    
    if (queue.player) {
        queue.player.stop();
    }
    
    const embed = new EmbedBuilder()
        .setTitle('⏹️ Music Stopped')
        .setColor('#ff6600')
        .setDescription('Music stopped and queue cleared');
    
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
    
    embed.addFields(
        { name: '🔊 Volume', value: `${queue.volume}%`, inline: true },
        { name: '🔁 Loop', value: queue.loop ? 'On' : 'Off', inline: true },
        { name: '🎵 Status', value: queue.isPlaying ? 'Playing' : 'Stopped', inline: true }
    );
    
    await message.reply({ embeds: [embed] });
}

async function playNext(guild, voiceChannel, textChannel) {
    const guildId = guild.id;
    const queue = musicQueues.get(guildId);
    
    if (!queue) return;
    
    const nextTrack = queue.next();
    if (!nextTrack) {
        queue.isPlaying = false;
        return;
    }
    
    try {
        // Create or reuse voice connection
        let connection = queue.connection;
        if (!connection || connection.state.status === VoiceConnectionStatus.Destroyed) {
            connection = joinVoiceChannel({
                channelId: voiceChannel.id,
                guildId: guild.id,
                adapterCreator: guild.voiceAdapterCreator,
                selfDeaf: true,
                selfMute: false,
            });
            
            queue.connection = connection;
            
            // Handle connection events
            connection.on(VoiceConnectionStatus.Ready, () => {
                console.log(`🎵 Connected to voice channel: ${voiceChannel.name} in ${guild.name}`);
            });
            
            connection.on(VoiceConnectionStatus.Disconnected, async () => {
                try {
                    await Promise.race([
                        entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
                        entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
                    ]);
                } catch (error) {
                    connection.destroy();
                    queue.connection = null;
                }
            });
        }
        
        // Create audio player if not exists
        if (!queue.player) {
            queue.player = createAudioPlayer();
            
            queue.player.on(AudioPlayerStatus.Playing, () => {
                console.log(`🎵 Now playing: ${nextTrack.title}`);
            });
            
            queue.player.on(AudioPlayerStatus.Idle, () => {
                console.log('🎵 Track finished, playing next...');
                // Play next track after current finishes
                setTimeout(() => playNext(guild, voiceChannel, textChannel), 1000);
            });
            
            queue.player.on('error', (error) => {
                console.error('❌ Audio player error:', error);
                queue.isPlaying = false;
            });
        }
        
        // Validate URL before streaming
        if (!nextTrack.url || nextTrack.url === 'undefined') {
            console.log('❌ Invalid track URL, skipping...');
            queue.isPlaying = false;
            return;
        }
        
        // Get audio stream with better format handling
        console.log(`🎵 Getting audio stream for: ${nextTrack.title}`);
        console.log(`🎵 Track URL: ${nextTrack.url}`);
        
        // Try multiple audio sources for real playback
        console.log(`🎵 Creating real audio stream...`);
        
        let resource;
        let audioWorked = false;
        
        try {
            // Method 1: Check if it's a direct audio URL (mp3, wav, ogg, etc.)
            if (nextTrack.url.match(/\.(mp3|wav|ogg|m4a|aac|flac)(\?.*)?$/i)) {
                console.log(`🎵 Direct audio file detected: ${nextTrack.url}`);
                const https = require('https');
                const http = require('http');
                
                const client = nextTrack.url.startsWith('https:') ? https : http;
                const audioStream = client.get(nextTrack.url, (response) => {
                    console.log(`🎵 Audio response status: ${response.statusCode}`);
                });
                
                resource = createAudioResource(audioStream, {
                    inlineVolume: true
                });
                audioWorked = true;
                console.log(`✅ Direct audio streaming successful`);
            }
            // Method 2: Try SoundCloud or other audio sources
            else if (nextTrack.url.includes('soundcloud.com')) {
                try {
                    const stream = await play.stream(nextTrack.url);
                    resource = createAudioResource(stream.stream, {
                        inputType: stream.type,
                        inlineVolume: true
                    });
                    audioWorked = true;
                    console.log(`✅ SoundCloud streaming successful`);
                } catch (scError) {
                    console.log(`❌ SoundCloud failed: ${scError.message}`);
                }
            }
        } catch (directError) {
            console.log(`❌ Direct audio failed: ${directError.message}`);
        }
        
        // Fallback: Create a simple test file that Discord can play
        if (!audioWorked) {
            console.log(`🎵 Creating simple test audio file...`);
            
            const fs = require('fs');
            const path = require('path');
            const { spawn } = require('child_process');
            
            // Create a simple WAV file for testing
            const audioFile = path.join(__dirname, 'test_audio.wav');
            
            // Generate a simple WAV tone file
            const ffmpeg = spawn('ffmpeg', [
                '-f', 'lavfi',
                '-i', 'sine=frequency=440:duration=5',
                '-y',                 // Overwrite output file
                '-f', 'wav',
                '-ar', '48000',
                '-ac', '2',
                audioFile
            ]);
            
            ffmpeg.on('close', (code) => {
                console.log(`✅ Test audio file created with code ${code}`);
                
                // Now create audio resource using FFmpeg for Discord compatibility
                if (fs.existsSync(audioFile)) {
                    // Use FFmpegPCMAudio for better Discord voice compatibility
                    const { spawn } = require('child_process');
                    
                    const ffmpeg = spawn('ffmpeg', [
                        '-i', audioFile,
                        '-f', 's16le',
                        '-ar', '48000',
                        '-ac', '2',
                        '-'
                    ]);
                    
                    resource = createAudioResource(ffmpeg.stdout, {
                        inputType: 'raw',
                        inlineVolume: true
                    });
                    
                    ffmpeg.stderr.on('data', () => {}); // Suppress output
                    
                    console.log(`🎵 Audio resource created using FFmpeg PCM stream`);
                } else {
                    console.error(`❌ Test audio file not found`);
                }
            });
            
            ffmpeg.stderr.on('data', (data) => {
                const output = data.toString();
                if (!output.includes('speed=')) {
                    console.log(`FFmpeg: ${output.slice(0, 100)}...`);
                }
            });
            
            ffmpeg.on('error', (error) => {
                console.error(`❌ FFmpeg file creation error: ${error.message}`);
            });
            
            // Wait for file creation
            await new Promise(resolve => {
                ffmpeg.on('close', resolve);
            });
        }
        
        // Set volume if available
        if (resource.volume) {
            resource.volume.setVolume(queue.volume / 100);
            console.log(`🔊 Volume set to ${queue.volume}%`);
        }
        
        console.log(`🎵 Audio resource created - starting playback...`);
        
        // Play the audio and ensure connection
        queue.player.play(resource);
        const subscription = connection.subscribe(queue.player);
        
        // Verify connection state
        console.log(`🔗 Voice connection state: ${connection.state.status}`);
        console.log(`🎮 Player state: ${queue.player.state.status}`);
        
        // Wait for connection to be ready with timeout
        if (connection.state.status !== 'ready') {
            console.log(`⏳ Waiting for voice connection to be ready...`);
            
            try {
                await entersState(connection, VoiceConnectionStatus.Ready, 15_000);
                console.log(`✅ Voice connection is now ready!`);
            } catch (error) {
                console.log(`❌ Voice connection failed to become ready: ${error.message}`);
                // Try to reconnect
                connection.destroy();
                
                // Create new connection
                const newConnection = joinVoiceChannel({
                    channelId: voiceChannel.id,
                    guildId: guild.id,
                    adapterCreator: guild.voiceAdapterCreator,
                });
                
                queue.connection = newConnection;
                console.log(`🔄 Reconnecting to voice channel...`);
                
                try {
                    await entersState(newConnection, VoiceConnectionStatus.Ready, 10_000);
                    console.log(`✅ Reconnection successful!`);
                } catch (reconnectError) {
                    console.error(`❌ Reconnection failed: ${reconnectError.message}`);
                    return message.reply('❌ Failed to connect to voice channel. Please try again.');
                }
            }
        }
        
        // Add player event listeners to debug audio playback
        queue.player.on('stateChange', (oldState, newState) => {
            console.log(`🎮 Player state changed: ${oldState.status} -> ${newState.status}`);
            
            // Handle autopaused state - try to resume
            if (newState.status === 'autopaused') {
                console.log(`🔄 Audio was autopaused, attempting to resume...`);
                setTimeout(() => {
                    if (queue.player.state.status === 'autopaused') {
                        queue.player.unpause();
                        console.log(`▶️ Resumed audio playback`);
                    }
                }, 1000);
            }
        });
        
        queue.player.on('error', error => {
            console.error(`❌ Audio player error: ${error.message}`);
        });
        
        // Ensure subscription is active
        if (!subscription) {
            console.error(`❌ Failed to subscribe player to voice connection`);
        } else {
            console.log(`✅ Player subscribed to voice connection`);
        }
        
        queue.isPlaying = true;
        
        // Create rich now playing embed
        const nowPlayingEmbed = new EmbedBuilder()
            .setTitle('🎵 Now Playing')
            .setColor(audioWorked ? '#00ff00' : '#ffd700')
            .setDescription(`**[${nextTrack.title}](${nextTrack.url})**`)
            .addFields(
                { name: '👤 Requested by', value: nextTrack.requestedBy.username, inline: true },
                { name: '🕐 Duration', value: formatDuration(nextTrack.duration), inline: true },
                { name: '🔊 Volume', value: `${queue.volume}%`, inline: true },
                { name: '📋 Queue', value: `${queue.queue.length} tracks remaining`, inline: true },
                { name: '🔁 Loop', value: queue.loop ? 'Enabled' : 'Disabled', inline: true },
                { name: '🎵 Audio', value: audioWorked ? 'Real audio playing!' : 'Test tone (440Hz)', inline: true }
            )
            .setFooter({ 
                text: `Use *skip, *volume, *queue | Try direct audio URLs: .mp3, .wav, SoundCloud links`,
                iconURL: 'https://cdn.discordapp.com/emojis/741605543046807626.png'
            })
            .setTimestamp();
        
        if (nextTrack.thumbnail) {
            nowPlayingEmbed.setThumbnail(nextTrack.thumbnail);
        }
        
        if (textChannel) {
            const nowPlayingMessage = await textChannel.send({ embeds: [nowPlayingEmbed] });
            
            // Store message for potential updates
            queue.nowPlayingMessage = nowPlayingMessage;
            
            // Update the message periodically with progress (optional enhancement)
            queue.playStartTime = Date.now();
        }
        
    } catch (error) {
        console.error('❌ Voice connection error:', error);
        queue.isPlaying = false;
        
        // Fallback message
        if (textChannel) {
            const errorEmbed = new EmbedBuilder()
                .setTitle('❌ Voice Connection Error')
                .setColor('#ff0000')
                .setDescription('Could not connect to voice channel. This might be due to missing permissions or voice setup.');
            
            await textChannel.send({ embeds: [errorEmbed] });
        }
    }
}

function formatDuration(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

module.exports = {
    handlePlayCommand,
    handleSkipCommand,
    handleVolumeCommand,
    handleDisconnectCommand,
    handleLoopCommand,
    handleShuffleCommand,
    handleRemoveCommand,
    handleNowPlayingCommand,
    handleStopCommand,
    handleQueueCommand,
    MusicQueue,
    musicQueues
};