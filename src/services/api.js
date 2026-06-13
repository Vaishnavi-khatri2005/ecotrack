// Central API Service for EcoTrack (local storage layer with Promise interfaces for future backend integration)

// Helper to generate UUIDs
function generateUUID() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback for environment compatibility
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Default Data Sets
const DEFAULT_PROFILE = {
  name: "Eco Champion",
  householdSize: 1,
  region: "Global Average",
  electricityFactor: 0.45,
  monthlyGoal: 300, // kg CO2
};

const DEFAULT_FACTORS = {
  factorVersion: "1.0",
  updatedAt: "2026-06-13T19:48:00.000Z",
  factors: {
    transportation: {
      petrol_car: { factor: 0.23, unit: "kg/km", label: "Petrol Car" },
      electric_car: { factor: 0.05, unit: "kg/km", label: "Electric Car" },
      bus_train: { factor: 0.04, unit: "kg/km", label: "Bus or Train" },
      flight_domestic: { factor: 150.0, unit: "kg/flight", label: "Domestic Flight" },
      flight_short: { factor: 300.0, unit: "kg/flight", label: "Short-Haul Flight" },
      flight_long: { factor: 800.0, unit: "kg/flight", label: "Long-Haul Flight" }
    },
    electricity: {
      standard_grid: { factor: 0.45, unit: "kg/kWh", label: "Grid Electricity" },
      renewable_solar: { factor: 0.02, unit: "kg/kWh", label: "Solar / Renewable" },
      natural_gas: { factor: 0.18, unit: "kg/kWh", label: "Natural Gas" }
    },
    food: {
      high_meat: { factor: 7.2, unit: "kg/day", label: "High Meat Diet" },
      mixed_diet: { factor: 5.0, unit: "kg/day", label: "Mixed Diet" },
      vegetarian: { factor: 3.5, unit: "kg/day", label: "Vegetarian Diet" },
      vegan: { factor: 2.5, unit: "kg/day", label: "Vegan Diet" }
    },
    shopping: {
      clothing: { factor: 15.0, unit: "kg/item", label: "New Clothing Item" },
      electronics: { factor: 80.0, unit: "kg/item", label: "Electronics Item" },
      general_spend: { factor: 0.2, unit: "kg/$ spent", label: "General Goods ($ spent)" }
    },
    waste: {
      general_trash: { factor: 1.5, unit: "kg/bag", label: "General Trash (Landfill)" },
      recycled: { factor: 0.2, unit: "kg/bag", label: "Recycled/Sorted Waste" }
    }
  }
};

const DEFAULT_RECOMMENDATIONS = [
  {
    id: "rec-carpool",
    title: "Carpool to Work or School",
    description: "Share your commute with colleagues or classmates to cut car emissions in half.",
    category: "transportation",
    difficulty: "Easy",
    impact: "High",
    estimatedReduction: 45.0, // kg CO2/month
    status: "pending", // pending | active | completed
    committedAt: null,
    completedAt: null
  },
  {
    id: "rec-bike-short",
    title: "Walk or Bike Short Trips",
    description: "Replace any car trip under 3 km with walking or cycling. Great for health and emissions!",
    category: "transportation",
    difficulty: "Medium",
    impact: "High",
    estimatedReduction: 60.0,
    status: "pending",
    committedAt: null,
    completedAt: null
  },
  {
    id: "rec-public-transit",
    title: "Use Public Transportation",
    description: "Take the train or bus instead of driving. Reduces transit footprints by up to 80%.",
    category: "transportation",
    difficulty: "Medium",
    impact: "High",
    estimatedReduction: 90.0,
    status: "pending",
    committedAt: null,
    completedAt: null
  },
  {
    id: "rec-led-bulbs",
    title: "Switch to LED Lighting",
    description: "Replace standard incandescent bulbs with energy-efficient LEDs. Uses 75% less energy.",
    category: "electricity",
    difficulty: "Easy",
    impact: "Medium",
    estimatedReduction: 15.0,
    status: "pending",
    committedAt: null,
    completedAt: null
  },
  {
    id: "rec-unplug-electronics",
    title: "Unplug Vampire Electronics",
    description: "Unplug devices, chargers, and appliances when not in use. Standby power accounts for up to 10% of home electricity use.",
    category: "electricity",
    difficulty: "Easy",
    impact: "Low",
    estimatedReduction: 8.0,
    status: "pending",
    committedAt: null,
    completedAt: null
  },
  {
    id: "rec-meatless-monday",
    title: "Meatless Mondays",
    description: "Go entirely plant-based one day per week to reduce agricultural emissions.",
    category: "food",
    difficulty: "Easy",
    impact: "Medium",
    estimatedReduction: 20.0,
    status: "pending",
    committedAt: null,
    completedAt: null
  },
  {
    id: "rec-vegan-diet",
    title: "Transition to Vegetarian/Vegan Meals",
    description: "Swap multiple meat meals per week for vegetarian or vegan alternatives.",
    category: "food",
    difficulty: "Hard",
    impact: "High",
    estimatedReduction: 75.0,
    status: "pending",
    committedAt: null,
    completedAt: null
  },
  {
    id: "rec-thrift-shopping",
    title: "Buy Secondhand or Thrifted",
    description: "Reduce manufacturing emissions by buying secondhand clothing, books, and household goods.",
    category: "shopping",
    difficulty: "Medium",
    impact: "Medium",
    estimatedReduction: 30.0,
    status: "pending",
    committedAt: null,
    completedAt: null
  },
  {
    id: "rec-minimize-waste",
    title: "Strictly Separate & Recycle",
    description: "Recycle paper, plastic, glass, and compost organic waste to reduce landfill methane emissions.",
    category: "waste",
    difficulty: "Easy",
    impact: "Medium",
    estimatedReduction: 18.0,
    status: "pending",
    committedAt: null,
    completedAt: null
  }
];

const DEFAULT_ACHIEVEMENTS = [
  {
    id: "badge-first-log",
    title: "First Step",
    description: "Log your first activity in EcoTrack.",
    icon: "🌱",
    unlockedAt: null
  },
  {
    id: "badge-green-commute",
    title: "Pedal Pioneer",
    description: "Log at least 3 transportation activities using low-impact travel (bike/walk/electric car).",
    icon: "🚲",
    unlockedAt: null
  },
  {
    id: "badge-eco-foodie",
    title: "Eco Foodie",
    description: "Log vegetarian or vegan diets 5 times.",
    icon: "🥗",
    unlockedAt: null
  },
  {
    id: "badge-watt-saver",
    title: "Grid Guardian",
    description: "Log electricity usage under solar or renewable source.",
    icon: "⚡",
    unlockedAt: null
  },
  {
    id: "badge-recycler",
    title: "Recycle Royalty",
    description: "Log recycling waste 3 times.",
    icon: "♻️",
    unlockedAt: null
  },
  {
    id: "badge-streak-5",
    title: "Committed Conservator",
    description: "Log activities on 5 consecutive days.",
    icon: "🔥",
    unlockedAt: null
  }
];

const STORAGE_KEYS = {
  PROFILE: "ecotrack_profile",
  ACTIVITIES: "ecotrack_activities",
  RECOMMENDATIONS: "ecotrack_recommendations",
  ACHIEVEMENTS: "ecotrack_achievements",
  FACTORS: "ecotrack_emission_factors",
};

// Initialize Storage if empty
export function initStorage() {
  if (!localStorage.getItem(STORAGE_KEYS.PROFILE)) {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(DEFAULT_PROFILE));
  }
  if (!localStorage.getItem(STORAGE_KEYS.FACTORS)) {
    localStorage.setItem(STORAGE_KEYS.FACTORS, JSON.stringify(DEFAULT_FACTORS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.RECOMMENDATIONS)) {
    localStorage.setItem(STORAGE_KEYS.RECOMMENDATIONS, JSON.stringify(DEFAULT_RECOMMENDATIONS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.ACHIEVEMENTS)) {
    localStorage.setItem(STORAGE_KEYS.ACHIEVEMENTS, JSON.stringify(DEFAULT_ACHIEVEMENTS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.ACTIVITIES)) {
    localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify([]));
  }
}

// API Service Layer (resolves asynchronously to emulate network delay/prepare for backend)
export const api = {
  // PROFILE
  fetchProfile: () => {
    return new Promise((resolve) => {
      initStorage();
      const profile = JSON.parse(localStorage.getItem(STORAGE_KEYS.PROFILE));
      resolve(profile);
    });
  },

  updateProfile: (updatedProfile) => {
    return new Promise((resolve) => {
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(updatedProfile));
      resolve(updatedProfile);
    });
  },

  // FACTORS
  fetchFactors: () => {
    return new Promise((resolve) => {
      initStorage();
      const factors = JSON.parse(localStorage.getItem(STORAGE_KEYS.FACTORS));
      resolve(factors);
    });
  },

  updateFactors: (updatedFactors) => {
    return new Promise((resolve) => {
      const payload = {
        factorVersion: (parseFloat(updatedFactors.factorVersion || "1.0") + 0.1).toFixed(1),
        updatedAt: new Date().toISOString(),
        factors: updatedFactors.factors
      };
      localStorage.setItem(STORAGE_KEYS.FACTORS, JSON.stringify(payload));
      resolve(payload);
    });
  },

  resetFactorsToDefault: () => {
    return new Promise((resolve) => {
      localStorage.setItem(STORAGE_KEYS.FACTORS, JSON.stringify(DEFAULT_FACTORS));
      resolve(DEFAULT_FACTORS);
    });
  },

  // ACTIVITIES
  fetchActivities: () => {
    return new Promise((resolve) => {
      initStorage();
      const activities = JSON.parse(localStorage.getItem(STORAGE_KEYS.ACTIVITIES));
      // Sort desc by timestamp
      activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      resolve(activities);
    });
  },

  addActivity: (activityInput) => {
    return new Promise((resolve) => {
      initStorage();
      const activities = JSON.parse(localStorage.getItem(STORAGE_KEYS.ACTIVITIES));
      const nowString = new Date().toISOString();
      
      const newActivity = {
        ...activityInput,
        id: generateUUID(),
        createdAt: nowString,
        updatedAt: nowString,
      };

      activities.push(newActivity);
      localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(activities));
      
      // Update achievements or streaks based on logs
      api.checkAndUnlockAchievements().then(() => {
        resolve(newActivity);
      });
    });
  },

  updateActivity: (id, activityInput) => {
    return new Promise((resolve, reject) => {
      initStorage();
      const activities = JSON.parse(localStorage.getItem(STORAGE_KEYS.ACTIVITIES));
      const idx = activities.findIndex(a => a.id === id);
      if (idx === -1) {
        return reject(new Error("Activity not found"));
      }

      const nowString = new Date().toISOString();
      activities[idx] = {
        ...activities[idx],
        ...activityInput,
        updatedAt: nowString,
      };

      localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(activities));
      resolve(activities[idx]);
    });
  },

  deleteActivity: (id) => {
    return new Promise((resolve, reject) => {
      initStorage();
      const activities = JSON.parse(localStorage.getItem(STORAGE_KEYS.ACTIVITIES));
      const idx = activities.findIndex(a => a.id === id);
      if (idx === -1) {
        return reject(new Error("Activity not found"));
      }

      const deleted = activities.splice(idx, 1)[0];
      localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(activities));
      resolve(deleted);
    });
  },

  // RECOMMENDATIONS
  fetchRecommendations: () => {
    return new Promise((resolve) => {
      initStorage();
      const recs = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECOMMENDATIONS));
      resolve(recs);
    });
  },

  updateRecommendationStatus: (id, status) => {
    return new Promise((resolve, reject) => {
      initStorage();
      const recs = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECOMMENDATIONS));
      const idx = recs.findIndex(r => r.id === id);
      if (idx === -1) {
        return reject(new Error("Recommendation not found"));
      }

      const now = new Date().toISOString();
      recs[idx].status = status;
      if (status === "active") {
        recs[idx].committedAt = now;
      } else if (status === "completed") {
        recs[idx].completedAt = now;
      } else if (status === "pending") {
        recs[idx].committedAt = null;
        recs[idx].completedAt = null;
      }

      localStorage.setItem(STORAGE_KEYS.RECOMMENDATIONS, JSON.stringify(recs));
      resolve(recs[idx]);
    });
  },

  // ACHIEVEMENTS
  fetchAchievements: () => {
    return new Promise((resolve) => {
      initStorage();
      const achievements = JSON.parse(localStorage.getItem(STORAGE_KEYS.ACHIEVEMENTS));
      resolve(achievements);
    });
  },

  // Gamification: check if any achievements need to be unlocked
  checkAndUnlockAchievements: () => {
    return new Promise((resolve) => {
      initStorage();
      const activities = JSON.parse(localStorage.getItem(STORAGE_KEYS.ACTIVITIES));
      const achievements = JSON.parse(localStorage.getItem(STORAGE_KEYS.ACHIEVEMENTS));
      let changed = false;
      const nowStr = new Date().toISOString();

      // Helper to unlock
      const unlock = (id) => {
        const ach = achievements.find(a => a.id === id);
        if (ach && !ach.unlockedAt) {
          ach.unlockedAt = nowStr;
          changed = true;
        }
      };

      // Achievement: First Step (At least 1 log)
      if (activities.length >= 1) {
        unlock("badge-first-log");
      }

      // Achievement: Pedal Pioneer (At least 3 low-impact travel logs)
      const lowImpactLogs = activities.filter(a => 
        a.category === "transportation" && 
        (a.type === "electric_car" || a.type === "bus_train" || a.co2 === 0)
      );
      if (lowImpactLogs.length >= 3) {
        unlock("badge-green-commute");
      }

      // Achievement: Eco Foodie (vegetarian or vegan diet 5 times)
      const vegLogs = activities.filter(a => 
        a.category === "food" && 
        (a.type === "vegetarian" || a.type === "vegan")
      );
      if (vegLogs.length >= 5) {
        unlock("badge-eco-foodie");
      }

      // Achievement: Grid Guardian (renewable solar electricity logged)
      const solarLogs = activities.filter(a => 
        a.category === "electricity" && a.type === "renewable_solar"
      );
      if (solarLogs.length >= 1) {
        unlock("badge-watt-saver");
      }

      // Achievement: Recycle Royalty (recycled waste 3 times)
      const recycleLogs = activities.filter(a => 
        a.category === "waste" && a.type === "recycled"
      );
      if (recycleLogs.length >= 3) {
        unlock("badge-recycler");
      }

      // Achievement: Committed Conservator (5-day streak)
      const streak = calculateStreak(activities);
      if (streak >= 5) {
        unlock("badge-streak-5");
      }

      if (changed) {
        localStorage.setItem(STORAGE_KEYS.ACHIEVEMENTS, JSON.stringify(achievements));
      }
      resolve();
    });
  },

  // PORTABILITY
  importData: (importString) => {
    return new Promise((resolve, reject) => {
      try {
        const parsed = JSON.parse(importString);
        
        // Basic schema verification
        if (!parsed.profile || typeof parsed.profile !== 'object') {
          return reject(new Error("Import failed: Missing or invalid 'profile' object."));
        }
        if (!Array.isArray(parsed.activities)) {
          return reject(new Error("Import failed: Missing or invalid 'activities' list."));
        }
        if (!parsed.emissionFactors || typeof parsed.emissionFactors !== 'object') {
          return reject(new Error("Import failed: Missing or invalid 'emissionFactors' object."));
        }

        // Validate activities structure
        for (let i = 0; i < parsed.activities.length; i++) {
          const act = parsed.activities[i];
          if (!act.id || !act.category || typeof act.value !== 'number' || typeof act.co2 !== 'number' || !act.timestamp) {
            return reject(new Error(`Import failed: Activity at index ${i} is missing required fields (id, category, value, co2, timestamp).`));
          }
        }

        // Validate factors
        if (!parsed.emissionFactors.factors || !parsed.emissionFactors.factorVersion) {
          return reject(new Error("Import failed: 'emissionFactors' is missing 'factors' or 'factorVersion'."));
        }

        // Success! Overwrite localStorage
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(parsed.profile));
        localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(parsed.activities));
        localStorage.setItem(STORAGE_KEYS.FACTORS, JSON.stringify(parsed.emissionFactors));
        
        if (parsed.recommendations && Array.isArray(parsed.recommendations)) {
          localStorage.setItem(STORAGE_KEYS.RECOMMENDATIONS, JSON.stringify(parsed.recommendations));
        }
        if (parsed.achievements && Array.isArray(parsed.achievements)) {
          localStorage.setItem(STORAGE_KEYS.ACHIEVEMENTS, JSON.stringify(parsed.achievements));
        }

        resolve(true);
      } catch (err) {
        reject(new Error("Import failed: Malformed JSON. " + err.message));
      }
    });
  },

  exportData: () => {
    return new Promise((resolve) => {
      initStorage();
      const exportObject = {
        profile: JSON.parse(localStorage.getItem(STORAGE_KEYS.PROFILE)),
        activities: JSON.parse(localStorage.getItem(STORAGE_KEYS.ACTIVITIES)),
        emissionFactors: JSON.parse(localStorage.getItem(STORAGE_KEYS.FACTORS)),
        recommendations: JSON.parse(localStorage.getItem(STORAGE_KEYS.RECOMMENDATIONS)),
        achievements: JSON.parse(localStorage.getItem(STORAGE_KEYS.ACHIEVEMENTS)),
      };
      resolve(JSON.stringify(exportObject, null, 2));
    });
  }
};

// Helper to calculate logs daily streak
export function calculateStreak(activities) {
  if (activities.length === 0) return 0;
  
  // Extract unique dates of logs sorted in descending order
  const dates = activities.map(a => a.timestamp.split('T')[0]);
  const uniqueDates = [...new Set(dates)].sort((a, b) => new Date(b) - new Date(a));
  
  const todayStr = new Date().toISOString().split('T')[0];
  const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  
  // If no log today or yesterday, streak is broken
  if (uniqueDates[0] !== todayStr && uniqueDates[0] !== yesterdayStr) {
    return 0;
  }
  
  let streak = 1;
  for (let i = 0; i < uniqueDates.length - 1; i++) {
    const current = new Date(uniqueDates[i]);
    const next = new Date(uniqueDates[i+1]);
    const diffTime = Math.abs(current - next);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
      streak++;
    } else if (diffDays > 1) {
      break; // Streak broken
    }
  }
  return streak;
}
