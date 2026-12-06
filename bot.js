const http = require('http');
const net = require('net');
const WebSocket = require('ws');
const mineflayer = require('mineflayer');
const toolPlugin = require('mineflayer-tool').plugin;
const { Vec3 } = require('vec3');

// --- CONFIGURATION ---
const EAGLER_WSS_URL = process.env.EAGLER_WSS_URL || 'wss://your-server-address-here';
const BOT_USERNAME = process.env.BOT_USERNAME || 'MinerBot01';
const BOT_PASSWORD = process.env.BOT_PASSWORD || 'YourBotPassword';
const OWNER_NAME = process.env.OWNER_NAME || '_pizzatinker';
const MC_VERSION = process.env.MC_VERSION || '1.8.8';
const LOCAL_PORT = 25565;

// 1. Keep-Alive HTTP Server (for Render / PaaS hosting)
const HTTP_PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Eaglercraft Miner Bot is running');
}).listen(HTTP_PORT, () => {
  console.log(`Keep-alive HTTP server listening on port ${HTTP_PORT}`);
});

// 2. Local TCP <-> WebSocket Bridge
const tcpServer = net.createServer((socket) => {
  const ws = new WebSocket(EAGLER_WSS_URL, {
    headers: { 'Origin': 'https://eaglercraft.com' }
  });

  ws.on('open', () => {
    socket.on('data', (data) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(data);
    });
  });

  ws.on('message', (data) => {
    if (!socket.destroyed) socket.write(Buffer.from(data));
  });

  ws.on('close', () => socket.destroy());
  ws.on('error', (err) => {
    console.error('WebSocket error:', err.message);
    socket.destroy();
  });
  socket.on('close', () => ws.close());
});

tcpServer.listen(LOCAL_PORT, '127.0.0.1', () => {
  console.log(`Bridge listening on 127.0.0.1:${LOCAL_PORT} -> ${EAGLER_WSS_URL}`);
  startBot();
});

// 3. Mineflayer Bot Logic
function startBot() {
  const bot = mineflayer.createBot({
    host: '127.0.0.1',
    port: LOCAL_PORT,
    username: BOT_USERNAME,
    version: MC_VERSION
  });

  bot.loadPlugin(toolPlugin);

  let isMining = false;

  bot.once('spawn', () => {
    console.log('Bot spawned!');
    setTimeout(() => {
      bot.chat(`/login ${BOT_PASSWORD}`);
    }, 1500);
  });

  bot.on('chat', async (username, message) => {
    if (username !== OWNER_NAME) return;
    const msg = message.toLowerCase().trim();

    if (msg === 'tphere') {
      bot.chat(`/tphere ${OWNER_NAME}`);
    }

    if (msg === 'go mine in a straight line' || msg === 'go mine in a straght line') {
      if (isMining) return;
      isMining = true;
      bot.chat('Starting straight-line tunnel...');
      mineStraightLine(bot, () => isMining);
    }

    if (msg === 'stop') {
      isMining = false;
      bot.clearControlStates();
      bot.chat('Stopped mining.');
    }
  });

  bot.on('kicked', (reason) => console.log('Kicked:', reason));
  bot.on('error', (err) => console.log('Bot Error:', err));
}

// 4. Straight-Line 1x2 Tunnel Function (Best Tool)
async function mineStraightLine(bot, shouldContinue) {
  const cardinalYaw = Math.round(bot.entity.yaw / (Math.PI / 2)) * (Math.PI / 2);
  await bot.look(cardinalYaw, 0, true);

  const dx = -Math.round(Math.sin(cardinalYaw));
  const dz = -Math.round(Math.cos(cardinalYaw));

  while (shouldContinue()) {
    const basePos = bot.entity.position.floored();
    const frontFeet = basePos.offset(dx, 0, dz);
    const frontHead = basePos.offset(dx, 1, dz);
    const floorAhead = basePos.offset(dx, -1, dz);

    const floorBlock = bot.blockAt(floorAhead);
    if (!floorBlock || floorBlock.boundingBox === 'empty' || floorBlock.name.includes('lava')) {
      bot.chat('Stopping: gap or lava ahead!');
      break;
    }

    for (const targetPos of [frontHead, frontFeet]) {
      if (!shouldContinue()) break;
      const block = bot.blockAt(targetPos);
      if (block && block.boundingBox !== 'empty' && bot.canDigBlock(block)) {
        await bot.tool.equipForBlock(block, {});
        await bot.dig(block);
      }
    }

    if (!shouldContinue()) break;

    bot.setControlState('forward', true);
    await new Promise((r) => setTimeout(r, 300));
    bot.setControlState('forward', false);
  }
}
