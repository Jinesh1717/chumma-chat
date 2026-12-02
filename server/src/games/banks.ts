export interface WyrQuestion {
  id: string;
  optionA: string;
  optionB: string;
}

// 42 neutral, campus-friendly Would You Rather questions
export const WYR_BANK: WyrQuestion[] = [
  { id: 'w1', optionA: '8:30 AM theory lecture every day', optionB: '4-hour gap between two classes' },
  { id: 'w2', optionA: 'Hostel Maggi at 2 AM', optionB: 'Canteen pazhampori and chai at 4 PM' },
  { id: 'w3', optionA: 'Surprise quiz with open notes', optionB: 'Scheduled exam with tough syllabus' },
  { id: 'w4', optionA: 'Write a 50-page lab record by hand', optionB: 'Debug 500 lines of legacy code' },
  { id: 'w5', optionA: 'Front bench near the projector', optionB: 'Last bench near the back door' },
  { id: 'w6', optionA: 'Free campus Wi-Fi everywhere (5 Mbps)', optionB: 'Superfast Wi-Fi only in the library' },
  { id: 'w7', optionA: 'Present a project solo', optionB: 'Present with 4 random teammates' },
  { id: 'w8', optionA: 'External viva first in alphabetical order', optionB: 'External viva very last at 5 PM' },
  { id: 'w9', optionA: 'Onam sadya in the college ground', optionB: 'Tech fest DJ night in the auditorium' },
  { id: 'w10', optionA: 'Always get a window seat on the college bus', optionB: 'Always get a charging plug in the library' },
  { id: 'w11', optionA: 'Power cut during assignment upload', optionB: 'Wi-Fi drop during online quiz' },
  { id: 'w12', optionA: 'Never miss an 8 AM class', optionB: 'Never have to write a record book' },
  { id: 'w13', optionA: 'Strict professor who gives great notes', optionB: 'Chill professor whose exam is unpredictable' },
  { id: 'w14', optionA: 'Coffee from the vending machine', optionB: 'Filter coffee from the main canteen' },
  { id: 'w15', optionA: 'Study alone in complete silence', optionB: 'Study with friends in a noisy hostel room' },
  { id: 'w16', optionA: 'Lose your pen before an exam', optionB: 'Forget your calculator for engineering math' },
  { id: 'w17', optionA: 'Extra 10% attendance buffer', optionB: 'Extra 5 grace marks in one subject' },
  { id: 'w18', optionA: 'Rainy monsoon week on campus', optionB: 'Breezy winter evening on the quad' },
  { id: 'w19', optionA: 'Watch a Malayalam classic in the hostel', optionB: 'Play cricket in the ground at 5 PM' },
  { id: 'w20', optionA: 'Do a 24-hour hackathon', optionB: 'Organize a 3-day arts fest' },
  { id: 'w21', optionA: 'Only black-and-white printed notes', optionB: 'Only tablet PDFs with stylus' },
  { id: 'w22', optionA: 'Eat mess upma for a week', optionB: 'Walk up 4 floors with a broken lift daily' },
  { id: 'w23', optionA: 'Instant assignment deadline reminder 1h before', optionB: 'No reminders, total surprise' },
  { id: 'w24', optionA: 'Have a photographic memory for formulas', optionB: 'Type at 150 WPM without errors' },
  { id: 'w25', optionA: 'Morning person who finishes work by noon', optionB: 'Night owl who peaks at 1 AM' },
  { id: 'w26', optionA: 'Learn a new programming language every sem', optionB: 'Master one language deeply' },
  { id: 'w27', optionA: 'Unlimited canteen samosas for a semester', optionB: 'Unlimited printouts at the campus shop' },
  { id: 'w28', optionA: 'Give a 5-minute impromptu stage talk', optionB: 'Lead a 2-hour workshop for juniors' },
  { id: 'w29', optionA: 'Work at a fast-paced startup after graduation', optionB: 'Join a large established tech company' },
  { id: 'w30', optionA: 'Go on an industrial visit to Bangalore', optionB: 'Go on a college trek to Munnar' },
  { id: 'w31', optionA: 'Always have 100% phone battery', optionB: 'Always have 100% laptop battery' },
  { id: 'w32', optionA: 'Play football in the rain', optionB: 'Play badminton indoors' },
  { id: 'w33', optionA: 'Read fiction books on weekends', optionB: 'Binge-watch sci-fi series' },
  { id: 'w34', optionA: 'Cook with an electric kettle', optionB: 'Order late-night parcel food' },
  { id: 'w35', optionA: 'Have Friday afternoons completely free', optionB: 'Have Monday mornings completely free' },
  { id: 'w36', optionA: 'Sit next to the class topper in exams', optionB: 'Sit next to your funniest friend in class' },
  { id: 'w37', optionA: 'Debug CSS alignment issues for 3 hours', optionB: 'Write unit tests for 3 hours' },
  { id: 'w38', optionA: 'Listen to lofi beats while studying', optionB: 'Listen to Malayalam 2000s hits' },
  { id: 'w39', optionA: 'Carry a heavy backpack everywhere', optionB: 'Carry just one notebook and a pen' },
  { id: 'w40', optionA: 'Graduate with 0 backlogs and average CGPA', optionB: 'Graduate with 9+ CGPA after clearing 1 supply' },
  { id: 'w41', optionA: 'Have a quiet rooftop study spot', optionB: 'Have a cozy corner in a cafe' },
  { id: 'w42', optionA: 'Win the college quiz competition', optionB: 'Win the inter-college coding contest' },
];

export interface EmojiCinemaItem {
  emojis: string;
  hint: string;
  accepted: string[]; // English and Manglish variants
  displayTitle: string;
}

// 42 Malayalam Cinema Emoji Clues
export const EMOJI_CINEMA_BANK: EmojiCinemaItem[] = [
  { emojis: '🌊🚢🙏', hint: '2018 disaster survival hit', accepted: ['2018', 'twenty eighteen'], displayTitle: '2018' },
  { emojis: '🕶️🔥👑', hint: 'Mohanlal political thriller', accepted: ['lucifer', 'l2'], displayTitle: 'Lucifer' },
  { emojis: '🏠🌆👨‍👦‍👦', hint: 'Three cousins in Karnataka', accepted: ['bangalore days', 'bangaloredays'], displayTitle: 'Bangalore Days' },
  { emojis: '🎸❤️🏫', hint: 'Three stages of George’s life', accepted: ['premam'], displayTitle: 'Premam' },
  { emojis: '🕵️‍♂️🔍⛰️', hint: 'Georgekutty and his family secret', accepted: ['drishyam', 'dhrishyam'], displayTitle: 'Drishyam' },
  { emojis: '⚽🏆💙', hint: 'Malappuram sevens football', accepted: ['sudani from nigeria', 'sudani'], displayTitle: 'Sudani from Nigeria' },
  { emojis: '🚗🌴👨🏽‍🤝‍👨🏽', hint: 'Four brothers in a coastal village', accepted: ['kumbalangi nights', 'kumbalangi'], displayTitle: 'Kumbalangi Nights' },
  { emojis: '⚡🦸‍♂️🌩️', hint: 'Kurukkanmoola superhero', accepted: ['minnal murali', 'minnalmurali'], displayTitle: 'Minnal Murali' },
  { emojis: '👻🏰🔑', hint: 'Nagavalli and Ganga', accepted: ['manichitrathazhu', 'manichithrathazhu'], displayTitle: 'Manichitrathazhu' },
  { emojis: '🏍️💨🏔️', hint: 'Journey to Leh with Dulquer', accepted: ['neelakasham pachakadal chuvanna bhoomi', 'npcb', 'neelakasham'], displayTitle: 'Neelakasham Pachakadal Chuvanna Bhoomi' },
  { emojis: '🦁👑🔥', hint: 'Narasimham / Induchoodan', accepted: ['narasimham'], displayTitle: 'Narasimham' },
  { emojis: '🐘🛕🎶', hint: 'Dasappan and the elephant', accepted: ['pattabishekam'], displayTitle: 'Pattabishekam' },
  { emojis: '🕳️⛰️🆘', hint: 'Subhash rescued from Guna Caves', accepted: ['manjummel boys', 'manjummelboys', 'manjummel'], displayTitle: 'Manjummel Boys' },
  { emojis: '🥊😤🎓', hint: 'Rangaannan in Bangalore hostel', accepted: ['aavesham', 'avesham'], displayTitle: 'Aavesham' },
  { emojis: '🥐☕🏙️', hint: 'Hyderabad love story with Mamitha', accepted: ['premalu'], displayTitle: 'Premalu' },
  { emojis: '👑📜⚔️', hint: 'Chanthu and Aromal Chekavar', accepted: ['oru vadakkan veeragatha', 'vadakkan veeragatha'], displayTitle: 'Oru Vadakkan Veeragatha' },
  { emojis: '🕵️👮‍♂️🌧️', hint: 'Antony Moses memory loss', accepted: ['mumbai police'], displayTitle: 'Mumbai Police' },
  { emojis: '🐯🌲🔥', hint: 'Vellimala tiger hunter', accepted: ['pulimurugan', 'puli murugan'], displayTitle: 'Pulimurugan' },
  { emojis: '🚌😂👨🏼‍🤝‍👨🏽', hint: 'Das & Vijayan in Gulf/Chennai', accepted: ['nadodikattu', 'nadodikkattu', 'pattanapravesham'], displayTitle: 'Nadodikattu' },
  { emojis: '🏫🎒🔔', hint: 'Thaneermathan and Jaichandran', accepted: ['thaneer mathan dinangal', 'thanneer mathan dinangal', 'tmd'], displayTitle: 'Thanneer Mathan Dinangal' },
  { emojis: '👑💍🐟', hint: 'Shammi is a hero!', accepted: ['kumbalangi nights'], displayTitle: 'Kumbalangi Nights' },
  { emojis: '🚔🛑👊', hint: 'Biju Menon & Prithviraj ego clash', accepted: ['ayyappanum koshiyum', 'ayyappanum koshi'], displayTitle: 'Ayyappanum Koshiyum' },
  { emojis: '📸🏔️🎒', hint: 'Mahesh clicks a photo and vows', accepted: ['maheshinte prathikaaram', 'maheshinte prathikaram'], displayTitle: 'Maheshinte Prathikaaram' },
  { emojis: '🚗💨❤️', hint: 'Charlie the wandering artist', accepted: ['charlie'], displayTitle: 'Charlie' },
  { emojis: '🌊⛵🕌', hint: 'Moideen and Kanchanamala', accepted: ['ennu ninte moideen', 'moideen'], displayTitle: 'Ennu Ninte Moideen' },
  { emojis: '🔫🦁🎭', hint: 'Bilal John Kurishingal', accepted: ['big b', 'bigb'], displayTitle: 'Big B' },
  { emojis: '🥁🎉🐘', hint: 'Thrissur Pooram & Pranchiyettan', accepted: ['pranchiyettan', 'pranchiyettan and the saint'], displayTitle: 'Pranchiyettan' },
  { emojis: '🏫📖👓', hint: 'Pavi Caretaker / Ustad Hotel', accepted: ['ustad hotel', 'usthad hotel'], displayTitle: 'Ustad Hotel' },
  { emojis: '☕🍛👨‍🍳', hint: 'Sulaimani and Kozhikode beach', accepted: ['ustad hotel', 'usthad hotel'], displayTitle: 'Ustad Hotel' },
  { emojis: '⚖️👨‍⚖️🔨', hint: 'Jana Gana Mana courtroom', accepted: ['jana gana mana', 'janaganamana'], displayTitle: 'Jana Gana Mana' },
  { emojis: '🐺🌲🔥', hint: 'Joju George police thriller', accepted: ['joseph'], displayTitle: 'Joseph' },
  { emojis: '🐍🌿👴', hint: 'Bramayugam black & white horror', accepted: ['bramayugam', 'bhramayugam'], displayTitle: 'Bramayugam' },
  { emojis: '👻🏚️🕯️', hint: 'Bhoothakaalam mother and son', accepted: ['bhoothakaalam', 'bhootakalam'], displayTitle: 'Bhoothakaalam' },
  { emojis: '🚗💍💔', hint: 'Jaya Jaya Jaya Jaya Hey', accepted: ['jaya jaya jaya jaya hey', 'jjjjh'], displayTitle: 'Jaya Jaya Jaya Jaya Hey' },
  { emojis: '🏏🏆🇮🇳', hint: '1983 Sachin fan Rameshan', accepted: ['1983'], displayTitle: '1983' },
  { emojis: '🏝️👴🏽🐪', hint: 'Najeeb in the desert', accepted: ['aadujeevitham', 'the goat life', 'adujeevitham'], displayTitle: 'Aadujeevitham' },
  { emojis: '🎭😂👴', hint: 'CID Moosa', accepted: ['cid moosa', 'moosa'], displayTitle: 'CID Moosa' },
  { emojis: '🦁💥👑', hint: 'Spadikam Aadu Thoma', accepted: ['spadikam', 'sphadikam'], displayTitle: 'Spadikam' },
  { emojis: '🚂🏫❤️', hint: 'Hridayam Darshana & Arun', accepted: ['hridayam'], displayTitle: 'Hridayam' },
  { emojis: '🎤🎶🌟', hint: 'Romancham Ouija board', accepted: ['romancham'], displayTitle: 'Romancham' },
  { emojis: '🕵️‍♂️🔍🏠', hint: 'Anjaam Pathiraa', accepted: ['anjaam pathiraa', 'anjam pathira'], displayTitle: 'Anjaam Pathiraa' },
  { emojis: '🚁⛰️🔥', hint: 'Lucifer / Empuraan helicopter', accepted: ['empuraan', 'lucifer'], displayTitle: 'Empuraan' },
];

export interface TriviaQuestion {
  id: string;
  category: 'Campus/KTU' | 'Cricket' | 'Movies' | 'GK';
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
}

// 60+ Trivia Questions across Campus/KTU, Cricket, Movies, GK
export const TRIVIA_BANK: TriviaQuestion[] = [
  // Campus / KTU & Tech (15)
  { id: 't1', category: 'Campus/KTU', question: 'What does KTU stand for in Kerala?', options: ['Kerala Technical University', 'APJ Abdul Kalam Technological University', 'Kochi Tech Union', 'Kerala Teaching University'], correctIndex: 1 },
  { id: 't2', category: 'Campus/KTU', question: 'Where is the headquarters of APJ Abdul Kalam Technological University located?', options: ['Kochi', 'Kozhikode', 'Thiruvananthapuram', 'Thrissur'], correctIndex: 2 },
  { id: 't3', category: 'Campus/KTU', question: 'In HTTP, which status code indicates "Too Many Requests"?', options: ['403', '404', '429', '503'], correctIndex: 2 },
  { id: 't4', category: 'Campus/KTU', question: 'Which data structure uses LIFO (Last In, First Out)?', options: ['Queue', 'Stack', 'Linked List', 'Hash Table'], correctIndex: 1 },
  { id: 't5', category: 'Campus/KTU', question: 'What is the time complexity of binary search on a sorted array?', options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'], correctIndex: 1 },
  { id: 't6', category: 'Campus/KTU', question: 'Which protocol is used for secure web traffic?', options: ['HTTP', 'FTP', 'HTTPS', 'SMTP'], correctIndex: 2 },
  { id: 't7', category: 'Campus/KTU', question: 'In Git, which command creates and switches to a new branch?', options: ['git branch -d', 'git checkout -b', 'git merge', 'git push -u'], correctIndex: 1 },
  { id: 't8', category: 'Campus/KTU', question: 'Which port does PostgreSQL use by default?', options: ['3306', '5432', '27017', '6379'], correctIndex: 1 },
  { id: 't9', category: 'Campus/KTU', question: 'In C, what does `sizeof(char)` return?', options: ['1 byte', '2 bytes', '4 bytes', '8 bytes'], correctIndex: 0 },
  { id: 't10', category: 'Campus/KTU', question: 'Which scheduling algorithm can cause starvation of low-priority processes?', options: ['Round Robin', 'FCFS', 'Priority Scheduling', 'FIFO'], correctIndex: 2 },
  { id: 't11', category: 'Campus/KTU', question: 'What does SQL stand for?', options: ['Structured Query Language', 'Simple Queue Logic', 'System Query Layer', 'Sequential Query List'], correctIndex: 0 },
  { id: 't12', category: 'Campus/KTU', question: 'Which OSI layer handles IP routing?', options: ['Physical', 'Data Link', 'Network', 'Transport'], correctIndex: 2 },
  { id: 't13', category: 'Campus/KTU', question: 'Who is known as the father of the World Wide Web?', options: ['Alan Turing', 'Tim Berners-Lee', 'Linus Torvalds', 'Dennis Ritchie'], correctIndex: 1 },
  { id: 't14', category: 'Campus/KTU', question: 'Which keyword declares a constant in JavaScript?', options: ['var', 'let', 'const', 'static'], correctIndex: 2 },
  { id: 't15', category: 'Campus/KTU', question: 'What is 1010 in binary converted to decimal?', options: ['8', '10', '12', '14'], correctIndex: 1 },

  // Cricket (15)
  { id: 't16', category: 'Cricket', question: 'Who holds the record for the most international centuries?', options: ['Virat Kohli', 'Sachin Tendulkar', 'Ricky Ponting', 'Kumar Sangakkara'], correctIndex: 1 },
  { id: 't17', category: 'Cricket', question: 'In which year did India win its first Cricket World Cup?', options: ['1975', '1983', '1987', '2011'], correctIndex: 1 },
  { id: 't18', category: 'Cricket', question: 'Which Kerala cricketer captains Rajasthan Royals in the IPL?', options: ['Sreesanth', 'Sanju Samson', 'Sachin Baby', 'Basil Thampi'], correctIndex: 1 },
  { id: 't19', category: 'Cricket', question: 'How many balls are in a standard cricket over?', options: ['4', '5', '6', '8'], correctIndex: 2 },
  { id: 't20', category: 'Cricket', question: 'Who hit 6 sixes in an over in the 2007 T20 World Cup?', options: ['MS Dhoni', 'Yuvraj Singh', 'Virender Sehwag', 'Rohit Sharma'], correctIndex: 1 },
  { id: 't21', category: 'Cricket', question: 'Which stadium is known as the "Home of Cricket"?', options: ['MCG', 'Eden Gardens', 'Lord’s', 'Wankhede'], correctIndex: 2 },
  { id: 't22', category: 'Cricket', question: 'What is the maximum number of overs per bowler in a 50-over ODI?', options: ['5', '8', '10', '12'], correctIndex: 2 },
  { id: 't23', category: 'Cricket', question: 'Who won the 2024 ICC Men’s T20 World Cup?', options: ['South Africa', 'Australia', 'India', 'England'], correctIndex: 2 },
  { id: 't24', category: 'Cricket', question: 'What does LBW stand for in cricket?', options: ['Leg Before Wicket', 'Left Bat Wide', 'Line Behind Wicket', 'Long Ball Win'], correctIndex: 0 },
  { id: 't25', category: 'Cricket', question: 'Who is nicknamed "Captain Cool"?', options: ['Virat Kohli', 'MS Dhoni', 'Rohit Sharma', 'Rahul Dravid'], correctIndex: 1 },
  { id: 't26', category: 'Cricket', question: 'Which country won the inaugural ICC World Test Championship (2021)?', options: ['India', 'Australia', 'New Zealand', 'England'], correctIndex: 2 },
  { id: 't27', category: 'Cricket', question: 'How many players are on the fielding side on the pitch?', options: ['9', '10', '11', '12'], correctIndex: 2 },
  { id: 't28', category: 'Cricket', question: 'Who has the highest individual score in ODI cricket (264)?', options: ['Martin Guptill', 'Rohit Sharma', 'Virender Sehwag', 'Chris Gayle'], correctIndex: 1 },
  { id: 't29', category: 'Cricket', question: 'Which IPL team has won 5 titles with MS Dhoni as captain?', options: ['Mumbai Indians', 'CSK', 'RCB', 'KKR'], correctIndex: 1 },
  { id: 't30', category: 'Cricket', question: 'What is a score of zero by a batter called?', options: ['Goose', 'Duck', 'Swan', 'Zeroed'], correctIndex: 1 },

  // Movies (15)
  { id: 't31', category: 'Movies', question: 'Who directed the Malayalam classic "Manichitrathazhu"?', options: ['Priyadarshan', 'Fazil', 'Sibi Malayil', 'Siddique-Lal'], correctIndex: 1 },
  { id: 't32', category: 'Movies', question: 'Which Malayalam film became the first to gross ₹200 crore worldwide?', options: ['Pulimurugan', 'Lucifer', '2018', 'Manjummel Boys'], correctIndex: 2 },
  { id: 't33', category: 'Movies', question: 'Who played "Ranga" in the 2024 hit "Aavesham"?', options: ['Prithviraj', 'Fahadh Faasil', 'Tovino Thomas', 'Dulquer Salmaan'], correctIndex: 1 },
  { id: 't34', category: 'Movies', question: 'In "Drishyam", what is Georgekutty’s profession?', options: ['Police Officer', 'Cable TV Operator', 'Teacher', 'Lawyer'], correctIndex: 1 },
  { id: 't35', category: 'Movies', question: 'Who composed the music for "Premam" (2015)?', options: ['Gopi Sundar', 'Rajesh Murugesan', 'Sushin Shyam', 'Shaan Rahman'], correctIndex: 1 },
  { id: 't36', category: 'Movies', question: 'Which actor starred as "Minnal Murali"?', options: ['Nivin Pauly', 'Tovino Thomas', 'Asif Ali', 'Kunchacko Boban'], correctIndex: 1 },
  { id: 't37', category: 'Movies', question: 'In "Bangalore Days", where do the three cousins reunite?', options: ['Chennai', 'Kochi', 'Bangalore', 'Mysore'], correctIndex: 2 },
  { id: 't38', category: 'Movies', question: 'Who directed "Kumbalangi Nights"?', options: ['Dileesh Pothan', 'Madhu C. Narayanan', 'Lijo Jose Pellissery', 'Aashiq Abu'], correctIndex: 1 },
  { id: 't39', category: 'Movies', question: 'Which film features the iconic character "Dasappan" and "Vijayan"?', options: ['Nadodikattu', 'Ramji Rao Speaking', 'In Harihar Nagar', 'Godfather'], correctIndex: 0 },
  { id: 't40', category: 'Movies', question: 'Which Christopher Nolan movie explores dream-sharing?', options: ['Interstellar', 'Inception', 'Tenet', 'Memento'], correctIndex: 1 },
  { id: 't41', category: 'Movies', question: 'Who directed "Maheshinte Prathikaaram"?', options: ['Dileesh Pothan', 'Amal Neerad', 'Anwar Rasheed', 'Basil Joseph'], correctIndex: 0 },
  { id: 't42', category: 'Movies', question: 'Which movie won the Oscar for Best Picture in 2020 (first non-English winner)?', options: ['Roma', 'Parasite', '1917', 'Joker'], correctIndex: 1 },
  { id: 't43', category: 'Movies', question: 'Who played "Aadu Thoma" in Spadikam?', options: ['Mammootty', 'Mohanlal', 'Suresh Gopi', 'Jayaram'], correctIndex: 1 },
  { id: 't44', category: 'Movies', question: 'Which 2024 Malayalam survival film is set in Guna Caves?', options: ['2018', 'Manjummel Boys', 'Bramayugam', 'Aadujeevitham'], correctIndex: 1 },
  { id: 't45', category: 'Movies', question: 'Who composed the background score for "Aavesham" and "Manjummel Boys"?', options: ['Sushin Shyam', 'Rex Vijayan', 'Deepak Dev', 'Jakes Bejoy'], correctIndex: 0 },

  // GK (15)
  { id: 't46', category: 'GK', question: 'Which district in Kerala is home to Munnar and Idukki Dam?', options: ['Wayanad', 'Idukki', 'Palakkad', 'Pathanamthitta'], correctIndex: 1 },
  { id: 't47', category: 'GK', question: 'What is the capital city of Australia?', options: ['Sydney', 'Melbourne', 'Canberra', 'Perth'], correctIndex: 2 },
  { id: 't48', category: 'GK', question: 'Which planet in our solar system has the most moons?', options: ['Jupiter', 'Saturn', 'Uranus', 'Neptune'], correctIndex: 1 },
  { id: 't49', category: 'GK', question: 'What is the chemical symbol for Gold?', options: ['Gd', 'Ag', 'Au', 'Go'], correctIndex: 2 },
  { id: 't50', category: 'GK', question: 'Which river is the longest in Kerala?', options: ['Bharathapuzha', 'Periyar', 'Pamba', 'Chaliyar'], correctIndex: 1 },
  { id: 't51', category: 'GK', question: 'How many districts are there in Kerala?', options: ['12', '14', '15', '16'], correctIndex: 1 },
  { id: 't52', category: 'GK', question: 'Which gas makes up ~78% of Earth’s atmosphere?', options: ['Oxygen', 'Carbon Dioxide', 'Nitrogen', 'Argon'], correctIndex: 2 },
  { id: 't53', category: 'GK', question: 'Who wrote the Indian National Anthem "Jana Gana Mana"?', options: ['Bankim Chandra Chatterjee', 'Rabindranath Tagore', 'Sarojini Naidu', 'Subramania Bharati'], correctIndex: 1 },
  { id: 't54', category: 'GK', question: 'Which is the smallest prime number?', options: ['0', '1', '2', '3'], correctIndex: 2 },
  { id: 't55', category: 'GK', question: 'What is the SI unit of electrical resistance?', options: ['Volt', 'Ampere', 'Ohm', 'Watt'], correctIndex: 2 },
  { id: 't56', category: 'GK', question: 'Which Indian space mission landed near the Moon’s south pole in 2023?', options: ['Chandrayaan-1', 'Chandrayaan-2', 'Chandrayaan-3', 'Mangalyaan'], correctIndex: 2 },
  { id: 't57', category: 'GK', question: 'Which language is officially spoken in Brazil?', options: ['Spanish', 'Portuguese', 'French', 'Italian'], correctIndex: 1 },
  { id: 't58', category: 'GK', question: 'How many bits make one byte?', options: ['4', '8', '16', '32'], correctIndex: 1 },
  { id: 't59', category: 'GK', question: 'Which festival is known as the harvest festival of Kerala?', options: ['Vishu', 'Onam', 'Thrissur Pooram', 'Theyyam'], correctIndex: 1 },
  { id: 't60', category: 'GK', question: 'What is the square root of 144?', options: ['11', '12', '13', '14'], correctIndex: 1 },
];

export const TYPING_SENTENCES: string[] = [
  'The quick brown fox jumps over the lazy dog near the college canteen.',
  'Debugging production code at two in the morning requires strong filter coffee.',
  'Heavy monsoon rain drummed against the library roof while students prepared for finals.',
  'Clean architecture and automated tests save hours of stress before project demos.',
  'Every semester begins with fresh notebooks and ends with twenty open browser tabs.',
];
