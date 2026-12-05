# BagelSMP Bot

Simple mineflayer bot for BagelSMP.

## Features
- Auto `/login` with password from env
- On join: `/tphere _pizzatinker`
- When `_pizzatinker` says `go` → mines a straight 1x2 tunnel
- Type `stop` to stop mining
- Auto-reconnect + basic anti-AFK

## Setup (Render)

1. Create a **Background Worker** on Render
2. Connect this repo
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Environment variables:
   - `MC_USERNAME` = your bot username
   - `MC_PASSWORD` = the password you used with /register
   - (optional) `MC_HOST` = bagelsmp.com
   - (optional) `MC_PORT` = 25565

## Local test
```bash
npm install
MC_USERNAME=YourName MC_PASSWORD=YourPass npm start
```

## Warning
BagelSMP bans bots. Use at your own risk.
