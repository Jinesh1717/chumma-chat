export const CAMPUS_ICEBREAKERS = [
  "Would you rather take an unannounced surprise test or eat hostel mess food for a month?",
  "What is your biggest fear: zero attendance in a core subject or your laptop dying during project submission?",
  "If the college WiFi was a person, what would you say to them face to face?",
  "What is the most creative excuse you've ever given to get an attendance proxy?",
  "Hostel Maggi at 2 AM or canteen tea with hot samosas at 4 PM?",
  "Which professor's lecture is the most effective cure for severe insomnia?",
  "Have you ever nodded intensely in class having literally zero clue what was on the board?",
  "What is the most legendary hostel room cooking disaster you've witnessed?",
  "If you could permanently cancel one 8:30 AM lecture forever, which one would it be?",
  "What's the longest you've survived on a single-digit bank account balance?",
  "Are you a last bench philosopher or a front bench note-taker?",
  "Have you ever submitted an assignment where only your roll number was original?",
  "Would you rather have 8 AM labs daily or a painful 4-hour gap between two theory classes?",
  "What is your emergency go-to song before walking into an intimidating exam hall?",
  "If your current GPA was a movie title, what would it be called?",
  "How many morning alarms does it realistically take for you to wake up?",
  "Have you ever walked into the wrong classroom and sat there for 20 minutes out of embarrassment?",
  "What is the most unhinged rumor you've ever heard in the college canteen?",
  "Lab viva with an intimidating external examiner or a 5-minute impromptu stage seminar?",
  "Have you ever studied an entire semester syllabus from a 15-minute YouTube video at 4 AM?",
  "What's your signature culinary masterpiece cooked entirely inside an electric kettle?",
  "Would you rather lose your college ID card during exam week or lose your phone charger?",
  "How many backlogs are you currently emotionally detached from?",
  "What is the official midnight survival snack of your friend circle?",
  "If your engineering branch had an honest marketing slogan, what would it say?",
  "Have you ever made intense eye contact with a professor while having no idea what question was asked?",
  "What's the funniest Wi-Fi hotspot name you've spotted in the hostel corridors?",
  "Group study sessions: 10% studying, 90% gossiping or 0% studying, 100% reels?",
  "Would you rather present a project when your code crashed 2 minutes ago or write a 50-page record book?",
  "Who is the undisputed king/queen of last-minute assignment submissions in your batch?",
  "What's the most useless piece of stationery you carry in your bag every single day?",
  "Canteen credit score: clean chit or endless pending ledger entries?",
  "Have you ever studied so hard the night before an exam that you forgot your own roll number?",
  "If you could replace one semester course with a video game tournament, which game would you pick?",
  "What is the ultimate college red flag in a group project partner?",
  "How many tabs of documentation and StackOverflow are currently open on your browser?",
  "Have you ever pretended to take serious notes while actually doodling caricatures of the teacher?",
  "What is the single most chaotic thing that has ever happened in your college WhatsApp group?",
  "Would you rather survive a 3-hour power cut during submission night or run out of drinking water?",
  "What's the fastest sprint you've ever made to catch the college bus?",
  "Have you ever answered 'present sir' for someone who was visibly absent 5 seats away?",
  "What's your secret spot on campus where nobody ever bothers you?",
  "If you were granted immunity from one semester exam, which subject are you skipping?",
  "What is the weirdest question an external examiner has ever asked you in a viva?",
  "Energy drinks or 10-rupee college filter coffee for pulling an all-nighter?",
  "Have you ever lent a pen that you knew with 100% certainty you would never see again?",
  "What's your immediate reaction when the professor says 'Put all your bags in front'?",
  "Would you rather write a 100-page record by hand or debug 500 lines of spaghetti code?",
  "If campus canteen food had Yelp reviews, what would the top review say?",
  "What's the greatest campus memory you will never forget after graduation?"
];

export const FUNNY_PREFIXES = [
  "Backlog", "Canteen", "LateComer", "Proxy", "Hostel", "Maggi", "ZeroAttendance",
  "LastBench", "VadaPav", "AllNighter", "VivaSurviver", "Samosa", "Chai", "ExamGhost",
  "LabRat", "BunkMaster", "DebugDemon", "CoffeeZombie", "GossipLord", "SleeperCell"
];

export const FUNNY_SUFFIXES = [
  "Slayer", "Vada", "King", "Queen", "Wizard", "Ninja", "Overlord", "Hustler",
  "Ghost", "Specialist", "Pro", "Philosopher", "Hero", "Legend", "Bandit",
  "Sensei", "Knight", "Gremlin", "Phantom", "Racer"
];

export const DOODLE_PROMPTS = [
  "Hostel Maggi",
  "Canteen Samosa",
  "Internal Exam",
  "Strict Professor",
  "Last Bench",
  "Attendance Proxy",
  "Electric Kettle",
  "Lab Viva",
  "College Bus",
  "All-Nighter",
  "Assignment Deadline",
  "Broken Wi-Fi",
  "Library Snooze",
  "Fake Sick Note",
  "Spilled Coffee",
  "Classroom Clock",
  "Group Project",
  "Paper Airplane",
  "Bunking Class",
  "Hostel Room Disaster"
];

export const AVATAR_LIST = [
  { id: 'cat', emoji: '🐱', label: 'Cyber Cat', color: '#ff4370' },
  { id: 'rocket', emoji: '🚀', label: 'Exam Rocket', color: '#ff85a1' },
  { id: 'fox', emoji: '🦊', label: 'Cunning Fox', color: '#f59e0b' },
  { id: 'volt', emoji: '⚡', label: 'Volt Drifter', color: '#eab308' },
  { id: 'gamepad', emoji: '🎮', label: 'Pro Gamer', color: '#a855f7' },
  { id: 'alien', emoji: '👾', label: 'Alien Coder', color: '#10b981' },
  { id: 'racer', emoji: '🏎️', label: 'Speedy Rover', color: '#ef4444' },
  { id: 'cupid', emoji: '💖', label: 'Campus Cupid', color: '#ec4899' },
  { id: 'ghost', emoji: '👻', label: 'Ghost Proxy', color: '#6366f1' },
  { id: 'coffee', emoji: '☕', label: 'Caffeine Demon', color: '#8b5cf6' },
  { id: 'maggi', emoji: '🍜', label: 'Hostel Chef', color: '#f97316' },
  { id: 'sloth', emoji: '🦥', label: '8 AM Survivor', color: '#14b8a6' },
];

export function generateFunnyNickname(): string {
  const pre = FUNNY_PREFIXES[Math.floor(Math.random() * FUNNY_PREFIXES.length)];
  const suf = FUNNY_SUFFIXES[Math.floor(Math.random() * FUNNY_SUFFIXES.length)];
  const num = Math.floor(10 + Math.random() * 90);
  return `${pre}${suf}_${num}`;
}
