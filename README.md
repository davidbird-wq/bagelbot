# BagelSMP Bot (Free Render version)

Runs on **Render Free Web Service**.

## Features
- Auto `/login`
- On join → `/tphere _pizzatinker`
- `_pizzatinker` says `go` → mines straight 1x2 tunnel
- Anyone says `stop` → stops mining
- Auto-reconnect + anti-AFK
- Tiny HTTP server so Render free tier doesn’t sleep (with keep-alive)

## Deploy on Render (100% Free)

1. Go to [render.com](https://render.com) → **New** → **Web Service**
2. Connect your GitHub repo (or upload the zip)
3. Settings:
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Add Environment Variables:
   - `MC_USERNAME` = your bot’s Minecraft username
   - `MC_PASSWORD` = the password you used with `/register`
5. Click **Create Web Service**

### Keep it from sleeping (important)
Render free web services sleep after ~15 minutes of no traffic.

Use a free uptime monitor:
1. Go to [uptimerobot.com](https://uptimerobot.com) (free)
2. Add a new **HTTP(s)** monitor
3. Put your Render URL (example: `https://your-bot.onrender.com`)
4. Set interval to **5 minutes**

This pings the bot every 5 minutes so it stays awake.

## Local test
```bash
npm install
MC_USERNAME=YourName MC_PASSWORD=YourPass npm start
```

## Commands in-game
- `_pizzatinker`: type `go` → start mining
- Anyone: type `stop` → stop mining

## Warning
BagelSMP bans bots. Use at your own risk.
