# Overview

This is a multi-featured Discord bot built with Node.js that provides entertainment and utility features for Discord servers. The bot includes a cultivation game system inspired by Chinese cultivation novels, League of Legends rank tracking, music playback capabilities, and polling functionality. It's designed to engage server members with interactive gaming elements while providing practical utility features.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Core Bot Structure
- **Framework**: Built using Discord.js v14 with JavaScript
- **Event-driven Architecture**: Uses Discord.js client with gateway intents for message and guild events
- **Command System**: Collection-based command storage with modular command handlers
- **Database Layer**: SQLite3 database for persistent data storage with separate tables for different features

## Database Design
- **SQLite Database**: Local file-based database (`bot_database.db`) with multiple tables
  - `users`: General user tracking with join timestamps
  - `cultivation_users`: Game progression data including levels, resources, and achievements
  - `lol_users`: League of Legends summoner account linkage and region data
- **Data Persistence**: All user progress and settings stored locally with automatic table creation

## Feature Modules
- **Cultivation Game System**: RPG-like progression system with multiple realms, qi points, and spiritual stones
- **Music Player**: Voice channel audio playback using play-dl library with queue management
- **League of Legends Integration**: Riot Games API integration for rank tracking across multiple regions
- **Polling System**: Interactive voting system with emoji reactions and time-limited polls

## Gaming Features Architecture
- **Cultivation Realms**: Hierarchical progression system from Mortal to True Immortal with increasing requirements
- **Resource Management**: Qi points and spiritual stones as game currencies with time-based regeneration
- **Achievement System**: JSON-stored achievement tracking for cultivation milestones

## Music System Design
- **Queue Management**: Per-guild music queues with track management and playback controls
- **Audio Processing**: Integration with play-dl for YouTube and other platform support
- **Voice Channel Integration**: Automatic voice channel connection and audio streaming

# External Dependencies

## Core Libraries
- **discord.js**: Discord API wrapper for bot functionality and event handling
- **sqlite3**: Local database management and SQL operations
- **axios**: HTTP client for external API requests

## Music Dependencies
- **play-dl**: Audio streaming and YouTube content extraction
- **ytdl-core**: YouTube video download and audio extraction
- **spotify-web-api-node**: Spotify integration for music metadata

## Utility Libraries
- **cron**: Scheduled task management for automated bot functions

## External APIs
- **Riot Games API**: League of Legends summoner and rank data retrieval
- **YouTube API**: Music content search and streaming through play-dl
- **Spotify API**: Music metadata and playlist integration

## System Dependencies
- **Node.js Child Process**: Subprocess management for external command execution
- **File System**: Async file operations for data persistence and configuration management