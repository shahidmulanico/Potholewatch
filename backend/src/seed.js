const bcrypt = require('bcryptjs');
const db = require('./db');
const { detectState, loadGeoJSON } = require('./geo');

// 62 realistic pothole coordinates along real road corridors in 5 Indian states/UTs
// Status distribution: mix of Reported, In progress, and Fixed
const SEED_POTHOLES = [
  // --- Maharashtra (16 potholes: Panvel / Navi Mumbai / Mumbai / Pune / Nagpur) ---
  { lat: 18.9894, lng: 73.1175, status: 'Reported', daysAgo: 1, carIndex: 0 }, // Panvel
  { lat: 18.9918, lng: 73.1204, status: 'Reported', daysAgo: 2, carIndex: 0 }, // Panvel Old Highway
  { lat: 19.0195, lng: 73.0952, status: 'In progress', daysAgo: 4, carIndex: 0 }, // Kamothe MGMCET area
  { lat: 19.0330, lng: 73.0297, status: 'Reported', daysAgo: 3, carIndex: 0 }, // Kharghar
  { lat: 19.0442, lng: 73.0696, status: 'Fixed', daysAgo: 10, carIndex: 0 }, // Belapur
  { lat: 19.0760, lng: 72.8777, status: 'Reported', daysAgo: 5, carIndex: 1 }, // Mumbai Sion-Panvel
  { lat: 19.1136, lng: 72.8697, status: 'Fixed', daysAgo: 14, carIndex: 1 }, // Andheri WEH
  { lat: 19.2183, lng: 72.9781, status: 'In progress', daysAgo: 6, carIndex: 1 }, // Thane Ghodbunder
  { lat: 18.5204, lng: 73.8567, status: 'Reported', daysAgo: 2, carIndex: 1 }, // Pune Shivajinagar
  { lat: 18.5590, lng: 73.7868, status: 'In progress', daysAgo: 7, carIndex: 1 }, // Pune Baner
  { lat: 18.5089, lng: 73.9260, status: 'Fixed', daysAgo: 12, carIndex: 1 }, // Pune Hadapsar
  { lat: 19.9975, lng: 73.7898, status: 'Reported', daysAgo: 3, carIndex: 0 }, // Nashik
  { lat: 21.1458, lng: 79.0882, status: 'Fixed', daysAgo: 15, carIndex: 1 }, // Nagpur
  { lat: 19.8762, lng: 75.3433, status: 'Reported', daysAgo: 8, carIndex: 0 }, // Chhatrapati Sambhajinagar
  { lat: 16.7050, lng: 74.2433, status: 'In progress', daysAgo: 9, carIndex: 0 }, // Kolhapur
  { lat: 17.6599, lng: 75.9064, status: 'Reported', daysAgo: 11, carIndex: 1 }, // Solapur

  // --- Kerala (12 potholes: Kochi / Thiruvananthapuram / Kozhikode / Thrissur / Kollam) ---
  { lat: 9.9312, lng: 76.2673, status: 'Reported', daysAgo: 1, carIndex: 2 }, // Kochi MG Road
  { lat: 9.9816, lng: 76.2999, status: 'In progress', daysAgo: 3, carIndex: 2 }, // Edappally
  { lat: 10.0159, lng: 76.3419, status: 'Reported', daysAgo: 4, carIndex: 2 }, // Kakkanad Infopark
  { lat: 8.5241, lng: 76.9366, status: 'Fixed', daysAgo: 13, carIndex: 2 }, // Thiruvananthapuram
  { lat: 8.5567, lng: 76.8812, status: 'Reported', daysAgo: 2, carIndex: 2 }, // Kazhakkoottam
  { lat: 11.2588, lng: 75.7804, status: 'In progress', daysAgo: 6, carIndex: 2 }, // Kozhikode
  { lat: 10.5276, lng: 76.2144, status: 'Fixed', daysAgo: 16, carIndex: 2 }, // Thrissur
  { lat: 8.8932, lng: 76.6141, status: 'Reported', daysAgo: 5, carIndex: 2 }, // Kollam
  { lat: 9.4981, lng: 76.3388, status: 'Reported', daysAgo: 7, carIndex: 2 }, // Alappuzha
  { lat: 9.5916, lng: 76.5222, status: 'In progress', daysAgo: 8, carIndex: 2 }, // Kottayam
  { lat: 10.7867, lng: 76.6548, status: 'Fixed', daysAgo: 18, carIndex: 2 }, // Palakkad
  { lat: 11.8745, lng: 75.3704, status: 'Reported', daysAgo: 9, carIndex: 2 }, // Kannur

  // --- Delhi (11 potholes: Central / South / North / East / West Delhi) ---
  { lat: 28.6139, lng: 77.2090, status: 'Fixed', daysAgo: 12, carIndex: 1 }, // Connaught Place / Central
  { lat: 28.6304, lng: 77.2177, status: 'Reported', daysAgo: 1, carIndex: 1 }, // Paharganj
  { lat: 28.5355, lng: 77.2410, status: 'In progress', daysAgo: 3, carIndex: 1 }, // Kalkaji
  { lat: 28.5672, lng: 77.2100, status: 'Reported', daysAgo: 2, carIndex: 1 }, // AIIMS Ring Road
  { lat: 28.6692, lng: 77.2295, status: 'Fixed', daysAgo: 14, carIndex: 1 }, // Civil Lines
  { lat: 28.7041, lng: 77.1025, status: 'Reported', daysAgo: 4, carIndex: 1 }, // Rohini
  { lat: 28.6289, lng: 77.0819, status: 'In progress', daysAgo: 5, carIndex: 1 }, // Janakpuri
  { lat: 28.5921, lng: 77.0460, status: 'Reported', daysAgo: 6, carIndex: 1 }, // Dwarka
  { lat: 28.6219, lng: 77.2912, status: 'Fixed', daysAgo: 17, carIndex: 1 }, // Laxmi Nagar
  { lat: 28.6862, lng: 77.2738, status: 'In progress', daysAgo: 7, carIndex: 1 }, // Shahdara
  { lat: 28.5494, lng: 77.1960, status: 'Reported', daysAgo: 3, carIndex: 1 }, // Hauz Khas

  // --- Gujarat (11 potholes: Ahmedabad / Surat / Vadodara / Rajkot / Gandhinagar) ---
  { lat: 23.0225, lng: 72.5714, status: 'Reported', daysAgo: 2, carIndex: 0 }, // Ahmedabad Ashram Rd
  { lat: 23.0469, lng: 72.5317, status: 'Fixed', daysAgo: 11, carIndex: 0 }, // SG Highway
  { lat: 23.0056, lng: 72.6012, status: 'In progress', daysAgo: 5, carIndex: 0 }, // Maninagar
  { lat: 21.1702, lng: 72.8311, status: 'Reported', daysAgo: 1, carIndex: 0 }, // Surat
  { lat: 21.2021, lng: 72.7908, status: 'Fixed', daysAgo: 13, carIndex: 0 }, // Surat Adajan
  { lat: 22.3072, lng: 73.1812, status: 'In progress', daysAgo: 4, carIndex: 0 }, // Vadodara
  { lat: 22.2916, lng: 73.1510, status: 'Reported', daysAgo: 6, carIndex: 0 }, // Alkapuri
  { lat: 22.3039, lng: 70.8022, status: 'Reported', daysAgo: 3, carIndex: 0 }, // Rajkot
  { lat: 23.2156, lng: 72.6369, status: 'Fixed', daysAgo: 15, carIndex: 0 }, // Gandhinagar
  { lat: 21.7645, lng: 72.1519, status: 'Reported', daysAgo: 8, carIndex: 0 }, // Bhavnagar
  { lat: 22.4707, lng: 70.0577, status: 'In progress', daysAgo: 9, carIndex: 0 }, // Jamnagar

  // --- Karnataka (12 potholes: Bengaluru / Mysuru / Mangaluru / Hubballi / Belagavi) ---
  { lat: 12.9716, lng: 77.5946, status: 'Reported', daysAgo: 1, carIndex: 2 }, // Bengaluru MG Road
  { lat: 12.9352, lng: 77.6245, status: 'In progress', daysAgo: 2, carIndex: 2 }, // Koramangala
  { lat: 12.9698, lng: 77.7499, status: 'Reported', daysAgo: 3, carIndex: 2 }, // Whitefield
  { lat: 12.9141, lng: 77.6412, status: 'Fixed', daysAgo: 12, carIndex: 2 }, // HSR Layout
  { lat: 13.0285, lng: 77.5896, status: 'Reported', daysAgo: 4, carIndex: 2 }, // Hebbal
  { lat: 12.9279, lng: 77.5937, status: 'Fixed', daysAgo: 16, carIndex: 2 }, // Jayanagar
  { lat: 12.2958, lng: 76.6394, status: 'In progress', daysAgo: 5, carIndex: 2 }, // Mysuru
  { lat: 12.9141, lng: 74.8560, status: 'Reported', daysAgo: 6, carIndex: 2 }, // Mangaluru
  { lat: 15.3647, lng: 75.1240, status: 'Fixed', daysAgo: 14, carIndex: 2 }, // Hubballi
  { lat: 15.8497, lng: 74.4977, status: 'Reported', daysAgo: 7, carIndex: 2 }, // Belagavi
  { lat: 13.3409, lng: 74.7421, status: 'In progress', daysAgo: 8, carIndex: 2 }, // Udupi
  { lat: 14.4644, lng: 75.9218, status: 'Reported', daysAgo: 10, carIndex: 2 }, // Davanagere
];

async function runSeed({ force = false } = {}) {
  await db.initDatabase();
  loadGeoJSON();

  const existingUsers = db.get('SELECT COUNT(*) AS count FROM users').count;
  const existingPotholes = db.get('SELECT COUNT(*) AS count FROM potholes').count;

  if (!force && existingUsers > 0 && existingPotholes > 0) {
    console.log(
      `[seed] Database already seeded (${existingUsers} users, ${existingPotholes} potholes). Skipping.`
    );
    return;
  }

  console.log('[seed] Seeding PotholeWatch India database...');

  const adminHash = await bcrypt.hash('admin123', 10);
  const demoHash = await bcrypt.hash('demo123', 10);

  db.transaction(() => {
    if (force) {
      db.run('DELETE FROM potholes', [], { persist: false });
      db.run('DELETE FROM cars', [], { persist: false });
      db.run('DELETE FROM contact_messages', [], { persist: false });
      db.run('DELETE FROM users', [], { persist: false });
    }

    // 1. Ensure admin account exists
    let admin = db.get('SELECT id FROM users WHERE email = ?', ['admin@potholewatch.in']);
    if (!admin) {
      const r = db.run(
        'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
        ['PotholeWatch Admin', 'admin@potholewatch.in', adminHash, 'admin'],
        { persist: false }
      );
      admin = { id: r.lastInsertRowid };
    }

    // 2. Ensure demo user account exists
    let demoUser = db.get('SELECT id FROM users WHERE email = ?', ['demo@potholewatch.in']);
    if (!demoUser) {
      const r = db.run(
        'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
        ['MGMCET Robotics Team', 'demo@potholewatch.in', demoHash, 'user'],
        { persist: false }
      );
      demoUser = { id: r.lastInsertRowid };
    }

    // 3. Seed 3 robot cars
    const carDefs = [
      {
        user_id: demoUser.id,
        name: 'MGMCET Rover Mk-I (ESP32)',
        device_id: 'ESP32-PANVEL-01',
        api_key: 'pw_demo_mgmcet_panvel_rover_001',
      },
      {
        user_id: demoUser.id,
        name: 'CivicScout Beta (NEO-6M)',
        device_id: 'ESP32-METRO-02',
        api_key: 'pw_demo_civicscout_metro_002',
      },
      {
        user_id: admin.id,
        name: 'SurveyBot South-India',
        device_id: 'ESP32-SOUTH-03',
        api_key: 'pw_demo_surveybot_south_003',
      },
    ];

    const carIds = carDefs.map((c) => {
      const existing = db.get('SELECT id FROM cars WHERE api_key = ?', [c.api_key]);
      if (existing) return existing.id;
      const r = db.run(
        'INSERT INTO cars (user_id, name, device_id, api_key) VALUES (?, ?, ?, ?)',
        [c.user_id, c.name, c.device_id, c.api_key],
        { persist: false }
      );
      return r.lastInsertRowid;
    });

    // 4. Seed 62 potholes with GeoJSON-detected states
    if (force || existingPotholes === 0) {
      const stateCounter = {};
      const now = Date.now();
      for (const item of SEED_POTHOLES) {
        const state = detectState(item.lat, item.lng);
        stateCounter[state] = (stateCounter[state] || 0) + 1;
        const recordedAt = new Date(
          now - item.daysAgo * 86400000 - Math.floor(Math.random() * 36000000)
        ).toISOString();
        const carId = carIds[item.carIndex % carIds.length];

        db.run(
          `INSERT INTO potholes (car_id, latitude, longitude, state, status, photo_url, recorded_at)
           VALUES (?, ?, ?, ?, ?, NULL, ?)`,
          [carId, item.lat, item.lng, state, item.status, recordedAt],
          { persist: false }
        );
      }
      console.log('[seed] Inserted potholes by detected state:', stateCounter);
    }

    // 5. Seed 2 realistic contact messages
    const msgCount = db.get('SELECT COUNT(*) AS count FROM contact_messages').count;
    if (force || msgCount === 0) {
      db.run(
        'INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)',
        [
          'Rohan Deshmukh',
          'rohan.d@example.in',
          'Connecting college rover in Pune',
          'Hi team, our engineering club built an ESP32 road scanner and would love to contribute pothole data for Pune highways.',
        ],
        { persist: false }
      );
      db.run(
        'INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)',
        [
          'Ananya Nair',
          'ananya.nair@example.in',
          'CSV data request for municipal review',
          'Great initiative by MGMCET Panvel! Can ward engineers access monthly summaries of reported vs fixed potholes in Kochi?',
        ],
        { persist: false }
      );
    }
  });

  console.log('[seed] Done.');
  console.log('  Admin login: admin@potholewatch.in / admin123');
  console.log('  Demo user:   demo@potholewatch.in / demo123');
  console.log('  Demo API key: pw_demo_mgmcet_panvel_rover_001');
}

// Allow running directly via `npm run seed` or `node src/seed.js --force`
if (require.main === module) {
  const force = process.argv.includes('--force');
  runSeed({ force })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[seed] Failed:', err);
      process.exit(1);
    });
}

module.exports = { runSeed };
