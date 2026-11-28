const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { CHALLENGES_DATABASE } = require('./challenges');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

const DATA_FILE = process.env.VERCEL ? path.join('/tmp', 'data.json') : path.join(__dirname, 'data.json');

function loadData() {
  if (!fs.existsSync(DATA_FILE)) {
    const initialData = {
      profiles: [],
      sessions: [],
      phase2Sessions: [],
      leaderboard: [
        { name: "CoffeeNinja", gender: "male", timeTaken: 38.4, coins: 850, date: "2026-11-28" },
        { name: "ByteRider", gender: "female", timeTaken: 42.1, coins: 780, date: "2026-11-28" },
        { name: "BugHunter", gender: "male", timeTaken: 49.5, coins: 690, date: "2026-11-28" }
      ],
      multiplayerRooms: [
        { id: 'ROOM-101', name: 'Sprint 42 War Room', host: 'Dave_Lead', level: 'sde3', players: ['Dave_Lead', 'Sarah_Dev'], maxPlayers: 6, status: 'Active' },
        { id: 'ROOM-204', name: 'Open Office Bug Bash', host: 'Priya_QA', level: 'sde1', players: ['Priya_QA', 'Alex_Intern'], maxPlayers: 8, status: 'Active' }
      ]
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
    return initialData;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (!parsed.multiplayerRooms) {
      parsed.multiplayerRooms = [
        { id: 'ROOM-101', name: 'Sprint 42 War Room', host: 'Dave_Lead', level: 'sde3', players: ['Dave_Lead', 'Sarah_Dev'], maxPlayers: 6, status: 'Active' },
        { id: 'ROOM-204', name: 'Open Office Bug Bash', host: 'Priya_QA', level: 'sde1', players: ['Priya_QA', 'Alex_Intern'], maxPlayers: 8, status: 'Active' }
      ];
    }
    return parsed;
  } catch (e) {
    return { profiles: [], sessions: [], phase2Sessions: [], leaderboard: [], multiplayerRooms: [] };
  }
}

function saveData(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    // Graceful fallback for read-only environments
  }
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', game: 'Bug and Brew', phase: '2+Multiplayer', timestamp: new Date() });
});

// Profile endpoints
app.post('/api/profile', (req, res) => {
  const { name, gender, outfitColor, helmetColor } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Player name is required' });

  const db = loadData();
  const profileId = 'prof_' + Date.now();
  const newProfile = {
    id: profileId,
    name: name.trim(),
    gender: gender === 'female' ? 'female' : 'male',
    outfitColor: outfitColor || '#38bdf8',
    helmetColor: helmetColor || '#f97316',
    coins: 500, // Initial onboarding bonus
    energy: 100,
    gamesPlayed: 0,
    createdAt: new Date().toISOString()
  };

  db.profiles.push(newProfile);
  saveData(db);

  res.status(201).json({ message: 'Profile created', profile: newProfile });
});

// Phase 1 Ride endpoints
app.post('/api/game/start-ride', (req, res) => {
  const { profileId } = req.body;
  const sessionId = 'session_' + Date.now();
  const session = {
    sessionId,
    profileId,
    startTime: Date.now(),
    maxTimeLimit: 60,
    status: 'riding',
    distanceNeeded: 1000
  };
  const db = loadData();
  db.sessions.push(session);
  saveData(db);
  res.json({ message: 'Commute started', session });
});

app.post('/api/game/finish-ride', (req, res) => {
  const { sessionId, timeElapsed, distanceCovered, collisions, coffeesCollected } = req.body;
  const db = loadData();
  const session = db.sessions.find(s => s.sessionId === sessionId);
  const isSuccess = (timeElapsed <= 60 && distanceCovered >= 950);
  if (session) {
    session.rideTime = timeElapsed;
    session.status = isSuccess ? 'at_lobby' : 'failed_timeout';
    saveData(db);
  }
  res.json({ status: isSuccess ? 'success' : 'failed', reachedOffice: isSuccess, canTakeLift: isSuccess });
});

app.post('/api/game/reach-office', (req, res) => {
  const { profileId, totalRideTime, coffeesCollected, collisions } = req.body;
  const db = loadData();
  const actualTime = Number(totalRideTime) || 45;
  const withinTime = actualTime <= 60;

  let earnedCoins = 0;
  const breakdown = { base: 350, timeBonus: 0, coffeeBonus: 0, cleanRideBonus: 0 };

  if (withinTime) {
    breakdown.timeBonus = Math.max(0, Math.floor(60 - actualTime)) * 10;
    breakdown.coffeeBonus = (coffeesCollected || 0) * 40;
    if ((collisions || 0) === 0) breakdown.cleanRideBonus = 100;
    earnedCoins = breakdown.base + breakdown.timeBonus + breakdown.coffeeBonus + breakdown.cleanRideBonus;
  }

  let playerProfile = db.profiles.find(p => p.id === profileId);
  if (playerProfile) {
    playerProfile.coins = (playerProfile.coins || 0) + earnedCoins;
  }
  saveData(db);

  res.json({
    status: withinTime ? 'success' : 'timeout',
    earnedCoins,
    breakdown,
    totalCoins: playerProfile ? playerProfile.coins : earnedCoins
  });
});

// Phase 2 Coding challenges
app.get('/api/phase2/challenges', (req, res) => {
  const level = (req.query.level || 'sde1').toLowerCase();
  const lang = (req.query.lang || 'javascript').toLowerCase();
  const levelConfig = CHALLENGES_DATABASE[level] || CHALLENGES_DATABASE.sde1;
  const langTasks = levelConfig.tasks[lang] || levelConfig.tasks.javascript || [];
  res.json({
    level,
    title: levelConfig.title,
    timeLimit: levelConfig.timeLimit,
    baseCoins: levelConfig.baseCoins,
    tasks: langTasks
  });
});

app.post('/api/phase2/submit-task', (req, res) => {
  const { level, language, taskId, selectedOptionId } = req.body;
  const levelConfig = CHALLENGES_DATABASE[level] || CHALLENGES_DATABASE.sde1;
  const tasks = levelConfig.tasks[language] || [];
  const targetTask = tasks.find(t => t.id === taskId);
  const selected = targetTask ? targetTask.options.find(o => o.id === selectedOptionId) : null;
  const isCorrect = selected ? selected.isCorrect : false;
  res.json({
    taskId,
    isCorrect,
    explanation: selected ? selected.explanation : '',
    tests: targetTask ? targetTask.tests.map(t => ({ name: t.name, passed: isCorrect })) : []
  });
});

app.post('/api/phase2/finish-day', (req, res) => {
  const { profileId, level, timeElapsed, tasksSolved, totalTasks, attendanceScore } = req.body;
  const db = loadData();
  const levelConfig = CHALLENGES_DATABASE[level] || CHALLENGES_DATABASE.sde1;
  const withinTime = timeElapsed <= levelConfig.timeLimit;
  const allTasksCompleted = tasksSolved >= (totalTasks || 2);
  const isSuccess = withinTime && allTasksCompleted;

  if (isSuccess) {
    const base = levelConfig.baseCoins;
    const speedBonus = Math.floor(Math.max(0, levelConfig.timeLimit - timeElapsed) * 20);
    const meetingBonus = (attendanceScore || 1) * 200;
    const earnedCoins = base + speedBonus + meetingBonus;

    let playerProfile = db.profiles.find(p => p.id === profileId);
    if (playerProfile) playerProfile.coins = (playerProfile.coins || 0) + earnedCoins;
    saveData(db);

    res.json({
      status: 'promoted',
      isSuccess: true,
      performanceTier: timeElapsed < levelConfig.timeLimit * 0.6 ? 'S' : 'A',
      earnedCoins,
      breakdown: { base, speedBonus, meetingBonus }
    });
  } else {
    res.json({
      status: 'fired',
      isSuccess: false,
      reason: 'Missed critical sprint deadline! Management decided to let you go.'
    });
  }
});

// Vending Machine & Energy API
const VENDING_PRODUCTS = [
  { id: 'tea', name: 'Hot Chai Tea', price: 15, energyRestored: 20, icon: '🍵', desc: 'Light soothing caffeine kick' },
  { id: 'coffee', name: 'Bug & Brew Espresso', price: 30, energyRestored: 45, icon: '☕', desc: 'Double shot rich roasted beans' },
  { id: 'energy_drink', name: 'Cyber Surge Nitro', price: 50, energyRestored: 80, icon: '⚡', desc: 'Maximum adrenaline & coding focus' },
  { id: 'snacks', name: 'Protein Granola Bar', price: 20, energyRestored: 25, icon: '🍫', desc: 'Quick snack to beat brain fatigue' }
];

app.get('/api/vending/products', (req, res) => {
  res.json({ products: VENDING_PRODUCTS });
});

app.post('/api/vending/buy', (req, res) => {
  const { profileId, productId, currentCoins } = req.body;
  const product = VENDING_PRODUCTS.find(p => p.id === productId);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const db = loadData();
  const player = db.profiles.find(p => p.id === profileId);
  const availableCoins = player ? player.coins : (currentCoins || 0);

  if (availableCoins < product.price) {
    return res.status(400).json({ error: 'Not enough coins to purchase this item' });
  }

  const newCoins = availableCoins - product.price;
  if (player) {
    player.coins = newCoins;
    player.energy = Math.min(100, (player.energy || 50) + product.energyRestored);
    saveData(db);
  }

  res.json({
    status: 'success',
    product,
    remainingCoins: newCoins,
    energyAdded: product.energyRestored,
    message: `Purchased ${product.name}! Restored +${product.energyRestored}% Energy.`
  });
});

// Multiplayer Sessions API
app.get('/api/multiplayer/rooms', (req, res) => {
  const db = loadData();
  res.json({ rooms: db.multiplayerRooms });
});

app.post('/api/multiplayer/create', (req, res) => {
  const { hostName, roomName, level } = req.body;
  const db = loadData();
  const newRoom = {
    id: 'ROOM-' + Math.floor(100 + Math.random() * 900),
    name: roomName || `${hostName}'s Team Sprint`,
    host: hostName || 'DevHost',
    level: level || 'sde1',
    players: [hostName || 'DevHost'],
    maxPlayers: 6,
    status: 'Active'
  };
  db.multiplayerRooms.unshift(newRoom);
  saveData(db);
  res.status(201).json({ room: newRoom });
});

app.post('/api/multiplayer/join', (req, res) => {
  const { roomId, playerName } = req.body;
  const db = loadData();
  const room = db.multiplayerRooms.find(r => r.id === roomId);
  if (!room) return res.status(404).json({ error: 'Session room not found' });

  if (!room.players.includes(playerName)) {
    room.players.push(playerName);
    saveData(db);
  }
  res.json({ status: 'joined', room });
});

// Leaderboard
app.get('/api/leaderboard', (req, res) => {
  const db = loadData();
  res.json({ leaderboard: db.leaderboard });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`☕ Bug and Brew Backend running on http://localhost:${PORT}`);
  });
}

module.exports = app;
