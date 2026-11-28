const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

const DATA_FILE = path.join(__dirname, 'data.json');

// Initialize local DB file if not exists
function loadData() {
  if (!fs.existsSync(DATA_FILE)) {
    const initialData = {
      profiles: [],
      sessions: [],
      leaderboard: [
        { name: "CoffeeNinja", gender: "male", timeTaken: 38.4, coins: 850, date: "2026-11-28" },
        { name: "ByteRider", gender: "female", timeTaken: 42.1, coins: 780, date: "2026-11-28" },
        { name: "BugHunter", gender: "male", timeTaken: 49.5, coins: 690, date: "2026-11-28" }
      ]
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
    return initialData;
  }
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (e) {
    return { profiles: [], sessions: [], leaderboard: [] };
  }
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', game: 'Bug and Brew', phase: 1, timestamp: new Date() });
});

// 1. Create or update profile
app.post('/api/profile', (req, res) => {
  const { name, gender, outfitColor, helmetColor } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Player name is required' });
  }

  const db = loadData();
  const profileId = 'prof_' + Date.now();
  const newProfile = {
    id: profileId,
    name: name.trim(),
    gender: gender === 'female' ? 'female' : 'male',
    outfitColor: outfitColor || '#38bdf8',
    helmetColor: helmetColor || '#f97316',
    coins: 0,
    gamesPlayed: 0,
    createdAt: new Date().toISOString()
  };

  db.profiles.push(newProfile);
  saveData(db);

  res.status(201).json({
    message: 'Profile created successfully',
    profile: newProfile
  });
});

// 2. Start Bike Commute Session
app.post('/api/game/start-ride', (req, res) => {
  const { profileId } = req.body;
  const sessionId = 'session_' + Date.now();
  const maxTimeLimit = 60; // 1 minute limit

  const session = {
    sessionId,
    profileId,
    startTime: Date.now(),
    maxTimeLimit,
    status: 'riding',
    distanceNeeded: 1000 // 1000 meters
  };

  const db = loadData();
  db.sessions.push(session);
  saveData(db);

  res.json({
    message: 'Commute started. Reach office in 60 seconds!',
    session
  });
});

// 3. Complete Bike Ride & Reach Office Lobby
app.post('/api/game/finish-ride', (req, res) => {
  const { sessionId, timeElapsed, distanceCovered, collisions, coffeesCollected } = req.body;
  const db = loadData();

  const session = db.sessions.find(s => s.sessionId === sessionId);
  if (!session) {
    // Graceful fallback if session expired
    return res.json({
      status: 'success',
      reachedOffice: true,
      message: 'Reached office entrance! Proceed to the elevator.',
      timeElapsed: Math.min(timeElapsed || 45, 60),
      canTakeLift: true
    });
  }

  const isSuccess = (timeElapsed <= 60 && distanceCovered >= 950);
  session.rideTime = timeElapsed;
  session.collisions = collisions || 0;
  session.coffeesCollected = coffeesCollected || 0;
  session.status = isSuccess ? 'at_lobby' : 'failed_timeout';
  saveData(db);

  if (!isSuccess) {
    return res.status(200).json({
      status: 'failed',
      reachedOffice: false,
      message: 'Time expired or did not reach office in time. You were late to standup!',
      timeElapsed
    });
  }

  res.json({
    status: 'success',
    reachedOffice: true,
    message: 'Awesome ride! You reached the Bug & Brew tower. Call the elevator!',
    session
  });
});

// 4. Call Lift and Reach Office Penthouse
app.post('/api/game/reach-office', (req, res) => {
  const { sessionId, profileId, totalRideTime, coffeesCollected, collisions } = req.body;
  const db = loadData();

  const actualTime = Number(totalRideTime) || 45;
  const withinTime = actualTime <= 60;

  // Reward calculation
  // Base reward: 300 coins
  // Time bonus: 10 coins per second remaining (60 - actualTime)
  // Coffee bonus: 50 coins per coffee cup collected
  // Clean ride bonus: 100 coins if zero collisions
  let earnedCoins = 0;
  let breakdown = {
    base: 0,
    timeBonus: 0,
    coffeeBonus: 0,
    cleanRideBonus: 0
  };

  if (withinTime) {
    breakdown.base = 350;
    const remainingSeconds = Math.max(0, Math.floor(60 - actualTime));
    breakdown.timeBonus = remainingSeconds * 10;
    breakdown.coffeeBonus = (coffeesCollected || 0) * 40;
    if ((collisions || 0) === 0) {
      breakdown.cleanRideBonus = 100;
    }
    earnedCoins = breakdown.base + breakdown.timeBonus + breakdown.coffeeBonus + breakdown.cleanRideBonus;
  }

  // Update profile
  let playerProfile = db.profiles.find(p => p.id === profileId);
  if (playerProfile) {
    playerProfile.coins = (playerProfile.coins || 0) + earnedCoins;
    playerProfile.gamesPlayed = (playerProfile.gamesPlayed || 0) + 1;
  }

  // Add to leaderboard if success
  if (withinTime) {
    const playerName = playerProfile ? playerProfile.name : (req.body.name || 'Anonymous Dev');
    const playerGender = playerProfile ? playerProfile.gender : (req.body.gender || 'male');
    
    db.leaderboard.push({
      name: playerName,
      gender: playerGender,
      timeTaken: Number(actualTime.toFixed(1)),
      coins: earnedCoins,
      date: new Date().toISOString().split('T')[0]
    });
    // Sort leaderboard by coins desc, then timeTaken asc
    db.leaderboard.sort((a, b) => b.coins - a.coins || a.timeTaken - b.timeTaken);
    db.leaderboard = db.leaderboard.slice(0, 15);
  }

  saveData(db);

  res.json({
    status: withinTime ? 'success' : 'timeout',
    officeReached: true,
    withinTime,
    earnedCoins,
    breakdown,
    totalCoins: playerProfile ? playerProfile.coins : earnedCoins,
    message: withinTime 
      ? `Congratulations! You arrived at Bug & Brew HQ on time and earned ${earnedCoins} Coins!` 
      : `You reached the office but were late. Better luck next commute!`
  });
});

// 5. Leaderboard
app.get('/api/leaderboard', (req, res) => {
  const db = loadData();
  res.json({ leaderboard: db.leaderboard });
});

app.listen(PORT, () => {
  console.log(`☕ Bug and Brew Backend running on http://localhost:${PORT}`);
});
