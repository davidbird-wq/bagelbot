const mineflayer = require('mineflayer')

const USERNAME = process.env.MC_USERNAME
const PASSWORD = process.env.MC_PASSWORD
const HOST = process.env.MC_HOST || 'bagelsmp.com'
const PORT = parseInt(process.env.MC_PORT || '25565')
const TARGET_PLAYER = '_pizzatinker'   // the player we tphere and wait for "go"

if (!USERNAME || !PASSWORD) {
  console.error('Missing MC_USERNAME or MC_PASSWORD')
  process.exit(1)
}

let isMining = false
let miningInterval = null

function createBot() {
  const bot = mineflayer.createBot({
    host: HOST,
    port: PORT,
    username: USERNAME,
    auth: 'offline',
    hideErrors: false
  })

  bot.on('login', () => {
    console.log(`[+] Logged in as ${bot.username}`)
  })

  bot.on('spawn', () => {
    console.log('[+] Spawned')

    // Login first
    setTimeout(() => {
      bot.chat(`/login ${PASSWORD}`)
      console.log('[+] /login sent')
    }, 1200)

    // Then tphere the target player
    setTimeout(() => {
      bot.chat(`/tphere ${TARGET_PLAYER}`)
      console.log(`[+] /tphere ${TARGET_PLAYER} sent`)
    }, 2800)
  })

  // Listen for chat
  bot.on('chat', (username, message) => {
    if (username === bot.username) return

    const msg = message.toLowerCase().trim()

    // Only react to the target player saying "go"
    if (username.toLowerCase() === TARGET_PLAYER.toLowerCase() && msg === 'go') {
      if (isMining) {
        bot.chat('Already mining!')
        return
      }
      bot.chat('Starting straight line mining...')
      startMining(bot)
    }

    // Stop command (anyone can stop, or specifically the target)
    if (msg === 'stop' || msg === 'stop dig') {
      stopMining(bot)
      bot.chat('Stopped mining.')
    }
  })

  // Also catch system /login prompts
  bot.on('messagestr', (msg) => {
    const lower = msg.toLowerCase()
    if (lower.includes('/login') || lower.includes('please login') || lower.includes('type /login')) {
      bot.chat(`/login ${PASSWORD}`)
    }
  })

  bot.on('kicked', (reason) => {
    console.log('[!] Kicked:', reason)
    stopMining(bot)
    setTimeout(createBot, 10000)
  })

  bot.on('error', (err) => console.log('[!] Error:', err.message))

  bot.on('end', () => {
    console.log('[!] Disconnected, reconnecting in 10s...')
    stopMining(bot)
    setTimeout(createBot, 10000)
  })

  // Simple anti-AFK jump
  setInterval(() => {
    if (bot.entity && !isMining) {
      bot.setControlState('jump', true)
      setTimeout(() => bot.setControlState('jump', false), 250)
    }
  }, 45000)

  return bot
}

function equipBestTool(bot) {
  const tools = bot.inventory.items().filter(item =>
    item.name.includes('pickaxe') ||
    item.name.includes('shovel') ||
    item.name.includes('axe') ||
    item.name.includes('hoe')
  )

  if (tools.length === 0) return

  // Prefer diamond > iron > stone > wooden, pickaxe preferred
  const priority = ['netherite', 'diamond', 'iron', 'stone', 'golden', 'wooden']
  tools.sort((a, b) => {
    const aScore = priority.findIndex(p => a.name.includes(p)) * 10 + (a.name.includes('pickaxe') ? 0 : 5)
    const bScore = priority.findIndex(p => b.name.includes(p)) * 10 + (b.name.includes('pickaxe') ? 0 : 5)
    return aScore - bScore
  })

  bot.equip(tools[0], 'hand').catch(() => {})
}

async function digBlock(bot, block) {
  if (!block || !bot.canDigBlock(block)) return false
  try {
    await bot.dig(block)
    return true
  } catch (err) {
    return false
  }
}

async function mineOneStep(bot) {
  if (!isMining || !bot.entity) return

  equipBestTool(bot)

  // Get the direction the bot is facing
  const yaw = bot.entity.yaw
  const dirX = Math.round(-Math.sin(yaw))
  const dirZ = Math.round(Math.cos(yaw))

  const pos = bot.entity.position.floored()

  // Blocks to dig: head level and feet level in front
  const headBlock = bot.blockAt(pos.offset(dirX, 1, dirZ))
  const feetBlock = bot.blockAt(pos.offset(dirX, 0, dirZ))

  // Dig head first, then feet
  if (headBlock && headBlock.name !== 'air' && headBlock.name !== 'cave_air') {
    await digBlock(bot, headBlock)
  }
  if (feetBlock && feetBlock.name !== 'air' && feetBlock.name !== 'cave_air') {
    await digBlock(bot, feetBlock)
  }

  // Move forward a bit
  bot.setControlState('forward', true)
  await bot.waitForTicks(8)          // ~0.4 seconds
  bot.setControlState('forward', false)
  await bot.waitForTicks(2)
}

function startMining(bot) {
  if (isMining) return
  isMining = true
  console.log('[+] Mining started')

  // Make sure we face roughly the same direction we start in
  miningInterval = setInterval(async () => {
    if (!isMining) return
    try {
      await mineOneStep(bot)
    } catch (err) {
      console.log('Mining step error:', err.message)
    }
  }, 600) // every 0.6s
}

function stopMining(bot) {
  isMining = false
  if (miningInterval) {
    clearInterval(miningInterval)
    miningInterval = null
  }
  if (bot) {
    bot.clearControlStates()
  }
  console.log('[+] Mining stopped')
}

console.log(`Connecting to ${HOST} as ${USERNAME}...`)
createBot()
