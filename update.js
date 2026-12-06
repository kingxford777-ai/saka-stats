const fs = require('fs');

// SECURITY NOTE: Leave this as a placeholder for GitHub. 
// Replace with your real token ONLY when running locally in the terminal.
const API_KEY = process.env.BZZOIROTOKEN || "My Token";const PLAYER_ID = 455; 

// The exact numbers missing from Bzzoiro's database to reach Transfermarkt totals
const MANUAL_OFFSET = {
    club: { appearances: 21, goals: 18, assists: 26 },
    international: { appearances: 0, goals: 5, assists: 9 }
};

async function updateStats() {
    try {
        console.log("1. Reading existing saka.json...");
        const rawData = fs.readFileSync('saka.json', 'utf8');
        let saka = JSON.parse(rawData);

        console.log("2. Fetching latest stats from Bzzoiro...");
        const headers = { "Authorization": `Token ${API_KEY}` };
        
        const res = await fetch(`https://sports.bzzoiro.com/api/v2/players/${PLAYER_ID}/career/`, { headers });
        
        if (!res.ok) {
            throw new Error(`API Error: ${res.status} - Did you forget to paste your token?`);
        }

        const data = await res.json();

        let clubStats = { appearances: 0, goals: 0, assists: 0 };
        let intlStats = { appearances: 0, goals: 0, assists: 0 };

        // Loop through the seasons returned by the API
        const seasons = data.seasons || [];
        
        seasons.forEach(s => {
            if (s.team_id === 18) { // Arsenal
                clubStats.appearances += (s.matches || 0);
                clubStats.goals += (s.goals || 0);
                clubStats.assists += (s.assists || 0);
            } else if (s.team_id === 493) { // England
                intlStats.appearances += (s.matches || 0);
                intlStats.goals += (s.goals || 0);
                intlStats.assists += (s.assists || 0);
            }
        });

        console.log("3. Merging API data with manual offsets...");
        
        // Club: API + Manual Missing Data
        saka.club.appearances = clubStats.appearances + MANUAL_OFFSET.club.appearances;
        saka.club.goals = clubStats.goals + MANUAL_OFFSET.club.goals;
        saka.club.assists = clubStats.assists + MANUAL_OFFSET.club.assists;

        // International: API + Manual Missing Data
        saka.international.appearances = intlStats.appearances + MANUAL_OFFSET.international.appearances;
        saka.international.goals = intlStats.goals + MANUAL_OFFSET.international.goals;
        saka.international.assists = intlStats.assists + MANUAL_OFFSET.international.assists;

        // Update the timestamp
        saka.lastUpdated = new Date().toISOString().split('T')[0];

        // Save back to the file
        fs.writeFileSync('saka.json', JSON.stringify(saka, null, 2));
        console.log("✅ SUCCESS! True career stats updated.");
        
    } catch (error) {
        console.error("❌ ERROR:", error.message);
    }
}

updateStats();
