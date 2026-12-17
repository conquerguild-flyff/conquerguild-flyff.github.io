// Classes and dungeons: official Flyff Universe data. Members and schedule: placeholders to replace.
const CONQUER = {
 "classes": [
  {
   "id": "knight",
   "name": "Knight",
   "from": "mercenary",
   "next": "templar",
   "nextName": "Templar",
   "color": "deep",
   "weapon": "Two-handed sword or axe",
   "role": "Front line",
   "line": "Takes the hits so nobody else has to. Gains the most HP per level of any class.",
   "hp": 40,
   "speed": 77,
   "crit": 1,
   "block": 1
  },
  {
   "id": "blade",
   "name": "Blade",
   "from": "mercenary",
   "next": "slayer",
   "nextName": "Slayer",
   "color": "violet",
   "weapon": "A sword or axe in each hand",
   "role": "Melee damage",
   "line": "Swings as fast as a Jester and blocks better than anyone.",
   "hp": 30,
   "speed": 87,
   "crit": 1,
   "block": 1.2
  },
  {
   "id": "ranger",
   "name": "Ranger",
   "from": "acrobat",
   "next": "crackshooter",
   "nextName": "Crackshooter",
   "color": "orchid",
   "weapon": "Bow",
   "role": "Ranged damage",
   "line": "Stays out of reach and picks targets off before they arrive.",
   "hp": 32,
   "speed": 77,
   "crit": 2,
   "block": 0.6
  },
  {
   "id": "jester",
   "name": "Jester",
   "from": "acrobat",
   "next": "harlequin",
   "nextName": "Harlequin",
   "color": "deep",
   "weapon": "Yo-yo",
   "role": "Critical hits",
   "line": "The highest critical rate in the game. Gone before you turn around.",
   "hp": 30,
   "speed": 87,
   "crit": 4,
   "block": 0.8
  },
  {
   "id": "elementor",
   "name": "Elementor",
   "from": "magician",
   "next": "arcanist",
   "nextName": "Arcanist",
   "color": "violet",
   "weapon": "Staff",
   "role": "Area magic",
   "line": "Fire, water, wind, earth and electricity, dropped on a whole crowd.",
   "hp": 30,
   "speed": 67,
   "crit": 1,
   "block": 0.3
  },
  {
   "id": "psykeeper",
   "name": "Psykeeper",
   "from": "magician",
   "next": "mentalist",
   "nextName": "Mentalist",
   "color": "orchid",
   "weapon": "Wand",
   "role": "Magic and control",
   "line": "Hits hard from a distance and makes closing in a bad idea.",
   "hp": 30,
   "speed": 67,
   "crit": 1,
   "block": 0.3
  },
  {
   "id": "billposter",
   "name": "Billposter",
   "from": "assist",
   "next": "forcemaster",
   "nextName": "Forcemaster",
   "color": "deep",
   "weapon": "Knuckle",
   "role": "Close brawler",
   "line": "An Assist who decided to punch the problem instead.",
   "hp": 32,
   "speed": 82,
   "crit": 1,
   "block": 0.7
  },
  {
   "id": "ringmaster",
   "name": "Ringmaster",
   "from": "assist",
   "next": "seraph",
   "nextName": "Seraph",
   "color": "violet",
   "weapon": "Stick and shield",
   "role": "Healer and buffs",
   "line": "Keeps the party standing. Every war party wants one.",
   "hp": 34,
   "speed": 72,
   "crit": 1,
   "block": 0.6
  }
 ],
 "jobs": {
  "vagrant": {
   "name": "Vagrant",
   "tier": 0,
   "color": "deep"
  },
  "mercenary": {
   "name": "Mercenary",
   "tier": 1,
   "color": "violet",
   "next": "knight",
   "from": "vagrant"
  },
  "acrobat": {
   "name": "Acrobat",
   "tier": 1,
   "color": "orchid",
   "next": "ranger",
   "from": "vagrant"
  },
  "assist": {
   "name": "Assist",
   "tier": 1,
   "color": "deep",
   "next": "ringmaster",
   "from": "vagrant"
  },
  "magician": {
   "name": "Magician",
   "tier": 1,
   "color": "orchid",
   "next": "elementor",
   "from": "vagrant"
  },
  "knight": {
   "name": "Knight",
   "tier": 2,
   "color": "deep",
   "next": "templar",
   "from": "mercenary"
  },
  "templar": {
   "name": "Templar",
   "tier": 3,
   "color": "deep",
   "from": "knight"
  },
  "blade": {
   "name": "Blade",
   "tier": 2,
   "color": "violet",
   "next": "slayer",
   "from": "mercenary"
  },
  "slayer": {
   "name": "Slayer",
   "tier": 3,
   "color": "violet",
   "from": "blade"
  },
  "ranger": {
   "name": "Ranger",
   "tier": 2,
   "color": "orchid",
   "next": "crackshooter",
   "from": "acrobat"
  },
  "crackshooter": {
   "name": "Crackshooter",
   "tier": 3,
   "color": "orchid",
   "from": "ranger"
  },
  "jester": {
   "name": "Jester",
   "tier": 2,
   "color": "deep",
   "next": "harlequin",
   "from": "acrobat"
  },
  "harlequin": {
   "name": "Harlequin",
   "tier": 3,
   "color": "deep",
   "from": "jester"
  },
  "elementor": {
   "name": "Elementor",
   "tier": 2,
   "color": "violet",
   "next": "arcanist",
   "from": "magician"
  },
  "arcanist": {
   "name": "Arcanist",
   "tier": 3,
   "color": "violet",
   "from": "elementor"
  },
  "psykeeper": {
   "name": "Psykeeper",
   "tier": 2,
   "color": "orchid",
   "next": "mentalist",
   "from": "magician"
  },
  "mentalist": {
   "name": "Mentalist",
   "tier": 3,
   "color": "orchid",
   "from": "psykeeper"
  },
  "billposter": {
   "name": "Billposter",
   "tier": 2,
   "color": "deep",
   "next": "forcemaster",
   "from": "assist"
  },
  "forcemaster": {
   "name": "Forcemaster",
   "tier": 3,
   "color": "deep",
   "from": "billposter"
  },
  "ringmaster": {
   "name": "Ringmaster",
   "tier": 2,
   "color": "violet",
   "next": "seraph",
   "from": "assist"
  },
  "seraph": {
   "name": "Seraph",
   "tier": 3,
   "color": "violet",
   "from": "ringmaster"
  }
 },
 "dungeons": [
  {
   "name": "Clockworks War",
   "who": "guildorsolo",
   "diff": [
    "normal",
    "medium",
    "hard"
   ],
   "min": 1,
   "max": 190,
   "wait": 48
  },
  {
   "name": "Meteonyker",
   "who": "guildorsolo",
   "diff": [
    "normal",
    "medium",
    "hard"
   ],
   "min": 1,
   "max": 190,
   "wait": 48
  },
  {
   "name": "Forsaken Tower 1F",
   "who": "party",
   "diff": [
    "normal"
   ],
   "min": 86,
   "max": 95,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 1F",
   "who": "solo",
   "diff": [
    "normal"
   ],
   "min": 86,
   "max": 95,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 2F",
   "who": "party",
   "diff": [
    "normal"
   ],
   "min": 96,
   "max": 105,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 2F",
   "who": "solo",
   "diff": [
    "normal"
   ],
   "min": 96,
   "max": 105,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 3F",
   "who": "party",
   "diff": [
    "normal"
   ],
   "min": 106,
   "max": 115,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 3F",
   "who": "solo",
   "diff": [
    "normal"
   ],
   "min": 106,
   "max": 115,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 4F",
   "who": "party",
   "diff": [
    "normal"
   ],
   "min": 116,
   "max": 125,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 4F",
   "who": "solo",
   "diff": [
    "normal"
   ],
   "min": 116,
   "max": 125,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 5F",
   "who": "party",
   "diff": [
    "normal"
   ],
   "min": 126,
   "max": 135,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 5F",
   "who": "solo",
   "diff": [
    "normal"
   ],
   "min": 126,
   "max": 135,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 6F",
   "who": "party",
   "diff": [
    "normal"
   ],
   "min": 136,
   "max": 145,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 6F",
   "who": "solo",
   "diff": [
    "normal"
   ],
   "min": 136,
   "max": 145,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 7F",
   "who": "party",
   "diff": [
    "normal"
   ],
   "min": 146,
   "max": 157,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 7F",
   "who": "solo",
   "diff": [
    "normal"
   ],
   "min": 146,
   "max": 157,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 8F",
   "who": "party",
   "diff": [
    "normal"
   ],
   "min": 158,
   "max": 167,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 8F",
   "who": "solo",
   "diff": [
    "normal"
   ],
   "min": 158,
   "max": 167,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 9F",
   "who": "party",
   "diff": [
    "normal"
   ],
   "min": 168,
   "max": 177,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 9F",
   "who": "solo",
   "diff": [
    "normal"
   ],
   "min": 168,
   "max": 177,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 10F",
   "who": "party",
   "diff": [
    "normal"
   ],
   "min": 178,
   "max": 190,
   "wait": 24
  },
  {
   "name": "Forsaken Tower 10F",
   "who": "solo",
   "diff": [
    "normal"
   ],
   "min": 178,
   "max": 190,
   "wait": 24
  },
  {
   "name": "Leren Chasm",
   "who": "partyorsolo",
   "diff": [
    "story"
   ],
   "min": 16,
   "max": 190,
   "wait": 1
  },
  {
   "name": "Leren Chasm",
   "who": "partyorsolo",
   "diff": [
    "normal"
   ],
   "min": 16,
   "max": 30,
   "wait": 1
  },
  {
   "name": "Leren Chasm",
   "who": "partyorsolo",
   "diff": [
    "medium"
   ],
   "min": 31,
   "max": 60,
   "wait": 1
  },
  {
   "name": "Leren Chasm",
   "who": "partyorsolo",
   "diff": [
    "hard"
   ],
   "min": 61,
   "max": 90,
   "wait": 1
  },
  {
   "name": "Leren Chasm",
   "who": "partyorsolo",
   "diff": [
    "extra hard"
   ],
   "min": 91,
   "max": 120,
   "wait": 1
  },
  {
   "name": "Leren Chasm",
   "who": "partyorsolo",
   "diff": [
    "nightmare"
   ],
   "min": 121,
   "max": 140,
   "wait": 1
  },
  {
   "name": "Leren Chasm",
   "who": "partyorsolo",
   "diff": [
    "cursed"
   ],
   "min": 141,
   "max": 165,
   "wait": 1
  },
  {
   "name": "Leren Chasm",
   "who": "partyorsolo",
   "diff": [
    "infernal"
   ],
   "min": 166,
   "max": 190,
   "wait": 1
  },
  {
   "name": "Rhisis Catacombs",
   "who": "partyorsolo",
   "diff": [
    "story"
   ],
   "min": 31,
   "max": 190,
   "wait": 1
  },
  {
   "name": "Rhisis Catacombs",
   "who": "partyorsolo",
   "diff": [
    "normal"
   ],
   "min": 31,
   "max": 60,
   "wait": 1
  },
  {
   "name": "Rhisis Catacombs",
   "who": "partyorsolo",
   "diff": [
    "hard"
   ],
   "min": 61,
   "max": 90,
   "wait": 1
  },
  {
   "name": "Rhisis Catacombs",
   "who": "partyorsolo",
   "diff": [
    "extra hard"
   ],
   "min": 91,
   "max": 120,
   "wait": 1
  },
  {
   "name": "Rhisis Catacombs",
   "who": "partyorsolo",
   "diff": [
    "nightmare"
   ],
   "min": 121,
   "max": 140,
   "wait": 1
  },
  {
   "name": "Rhisis Catacombs",
   "who": "partyorsolo",
   "diff": [
    "cursed"
   ],
   "min": 141,
   "max": 165,
   "wait": 1
  },
  {
   "name": "Rhisis Catacombs",
   "who": "partyorsolo",
   "diff": [
    "infernal"
   ],
   "min": 166,
   "max": 190,
   "wait": 1
  },
  {
   "name": "Envy Depths",
   "who": "partyorsolo",
   "diff": [
    "story"
   ],
   "min": 61,
   "max": 190,
   "wait": 1
  },
  {
   "name": "Envy Depths",
   "who": "partyorsolo",
   "diff": [
    "normal"
   ],
   "min": 61,
   "max": 90,
   "wait": 1
  },
  {
   "name": "Envy Depths",
   "who": "partyorsolo",
   "diff": [
    "extra hard"
   ],
   "min": 91,
   "max": 120,
   "wait": 1
  },
  {
   "name": "Envy Depths",
   "who": "partyorsolo",
   "diff": [
    "nightmare"
   ],
   "min": 121,
   "max": 140,
   "wait": 1
  },
  {
   "name": "Envy Depths",
   "who": "partyorsolo",
   "diff": [
    "cursed"
   ],
   "min": 141,
   "max": 165,
   "wait": 1
  },
  {
   "name": "Envy Depths",
   "who": "partyorsolo",
   "diff": [
    "infernal"
   ],
   "min": 166,
   "max": 190,
   "wait": 1
  },
  {
   "name": "Guardiane Sanctuary",
   "who": "partyorsolo",
   "diff": [
    "story"
   ],
   "min": 91,
   "max": 190,
   "wait": 1
  },
  {
   "name": "Guardiane Sanctuary",
   "who": "partyorsolo",
   "diff": [
    "normal"
   ],
   "min": 91,
   "max": 120,
   "wait": 1
  },
  {
   "name": "Guardiane Sanctuary",
   "who": "partyorsolo",
   "diff": [
    "nightmare"
   ],
   "min": 121,
   "max": 140,
   "wait": 1
  },
  {
   "name": "Guardiane Sanctuary",
   "who": "partyorsolo",
   "diff": [
    "cursed"
   ],
   "min": 141,
   "max": 165,
   "wait": 1
  },
  {
   "name": "Guardiane Sanctuary",
   "who": "partyorsolo",
   "diff": [
    "infernal"
   ],
   "min": 166,
   "max": 190,
   "wait": 1
  },
  {
   "name": "Storm Peak",
   "who": "partyorsolo",
   "diff": [
    "story"
   ],
   "min": 121,
   "max": 190,
   "wait": 1
  },
  {
   "name": "Storm Peak",
   "who": "partyorsolo",
   "diff": [
    "normal"
   ],
   "min": 121,
   "max": 140,
   "wait": 1
  },
  {
   "name": "Storm Peak",
   "who": "partyorsolo",
   "diff": [
    "cursed"
   ],
   "min": 141,
   "max": 165,
   "wait": 1
  },
  {
   "name": "Storm Peak",
   "who": "partyorsolo",
   "diff": [
    "infernal"
   ],
   "min": 166,
   "max": 190,
   "wait": 1
  },
  {
   "name": "The Wilds",
   "who": "partyorsolo",
   "diff": [
    "story"
   ],
   "min": 141,
   "max": 190,
   "wait": 1
  },
  {
   "name": "The Wilds",
   "who": "partyorsolo",
   "diff": [
    "normal"
   ],
   "min": 141,
   "max": 165,
   "wait": 1
  },
  {
   "name": "The Wilds",
   "who": "partyorsolo",
   "diff": [
    "infernal"
   ],
   "min": 166,
   "max": 190,
   "wait": 1
  },
  {
   "name": "Ankou's Asylum",
   "who": "partyorsolo",
   "diff": [
    "story"
   ],
   "min": 166,
   "max": 190,
   "wait": 1
  },
  {
   "name": "Ankou's Asylum",
   "who": "partyorsolo",
   "diff": [
    "normal"
   ],
   "min": 166,
   "max": 190,
   "wait": 1
  },
  {
   "name": "Big Muscle",
   "who": "partyorsolo",
   "diff": [
    "normal",
    "medium",
    "hard"
   ],
   "min": 1,
   "max": 30,
   "wait": 24
  },
  {
   "name": "Krrr",
   "who": "partyorsolo",
   "diff": [
    "normal",
    "medium",
    "hard"
   ],
   "min": 1,
   "max": 40,
   "wait": 24
  },
  {
   "name": "Mushmoot",
   "who": "partyorsolo",
   "diff": [
    "normal",
    "medium",
    "hard"
   ],
   "min": 1,
   "max": 50,
   "wait": 24
  },
  {
   "name": "Iblis Leanes",
   "who": "partyorsolo",
   "diff": [
    "normal",
    "medium",
    "hard"
   ],
   "min": 1,
   "max": 75,
   "wait": 24
  },
  {
   "name": "Red Meteonyker",
   "who": "partyorsolo",
   "diff": [
    "normal",
    "medium",
    "hard"
   ],
   "min": 1,
   "max": 190,
   "wait": 24
  },
  {
   "name": "Kriton",
   "who": "partyorsolo",
   "diff": [
    "normal",
    "medium",
    "hard"
   ],
   "min": 1,
   "max": 190,
   "wait": 24
  },
  {
   "name": "Entaness",
   "who": "partyorsolo",
   "diff": [
    "normal",
    "medium",
    "hard"
   ],
   "min": 1,
   "max": 190,
   "wait": 24
  },
  {
   "name": "Secret Room",
   "who": "guild",
   "diff": [
    "normal"
   ],
   "min": 30,
   "max": 190,
   "wait": 168
  }
 ],
 "members": [
  {
   "name": "Habagat",
   "job": "templar",
   "level": 190,
   "rank": "Master"
  },
  {
   "name": "Mayari",
   "job": "seraph",
   "level": 188,
   "rank": "Kingpin"
  },
  {
   "name": "Lakan",
   "job": "slayer",
   "level": 186,
   "rank": "Kingpin"
  },
  {
   "name": "Sinag",
   "job": "arcanist",
   "level": 181,
   "rank": "Captain"
  },
  {
   "name": "Kidlat",
   "job": "crackshooter",
   "level": 178,
   "rank": "Captain"
  },
  {
   "name": "Tala",
   "job": "ringmaster",
   "level": 152,
   "rank": "Captain"
  },
  {
   "name": "Silakbo",
   "job": "forcemaster",
   "level": 171,
   "rank": "Supporter"
  },
  {
   "name": "Hiraya",
   "job": "mentalist",
   "level": 168,
   "rank": "Supporter"
  },
  {
   "name": "Anino",
   "job": "harlequin",
   "level": 167,
   "rank": "Supporter"
  },
  {
   "name": "Agila",
   "job": "ranger",
   "level": 149,
   "rank": "Supporter"
  },
  {
   "name": "Balaraw",
   "job": "jester",
   "level": 144,
   "rank": "Supporter"
  },
  {
   "name": "Apolaki",
   "job": "knight",
   "level": 141,
   "rank": "Supporter"
  },
  {
   "name": "Alon",
   "job": "psykeeper",
   "level": 118,
   "rank": "Rookie"
  },
  {
   "name": "Bagyo",
   "job": "elementor",
   "level": 109,
   "rank": "Rookie"
  },
  {
   "name": "Lilim",
   "job": "blade",
   "level": 97,
   "rank": "Rookie"
  },
  {
   "name": "Kamao",
   "job": "billposter",
   "level": 84,
   "rank": "Rookie"
  }
 ],
 "week": [
  {
   "id": "meteo",
   "day": 0,
   "h": 16,
   "title": "Meteonyker",
   "note": "Guild boss. Opens again 48 hours after a run.",
   "tag": "Guild run"
  },
  {
   "id": "rhisis",
   "day": 1,
   "h": 21,
   "title": "Rhisis Catacombs",
   "note": "Hard mode party for members on the way up.",
   "tag": "Level 61 to 90"
  },
  {
   "id": "tower",
   "day": 3,
   "h": 21,
   "title": "Forsaken Tower",
   "note": "Parties split by floor, ten levels to a floor.",
   "tag": "Level 86 and up"
  },
  {
   "id": "clock",
   "day": 4,
   "h": 21,
   "title": "Clockworks War",
   "note": "Guild boss. Opens again 48 hours after a run.",
   "tag": "Guild run"
  },
  {
   "id": "secret",
   "day": 5,
   "h": 21,
   "title": "Secret Room",
   "note": "Once a week per guild, so please be there.",
   "tag": "Level 30 and up"
  }
 ]
};
if (typeof module !== 'undefined') module.exports = CONQUER;
