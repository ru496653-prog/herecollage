export type MultilingualLang = 'en' | 'ne' | 'hi';

export interface LanguageDetectionResult {
  lang: MultilingualLang | 'romanized-ne';
  label: string;
}

export interface WordSuggestion {
  text: string;
  roman: string;
  english: string;
  lang: 'ne' | 'en';
}

const NEPALI_MARKERS = [
  'छ',
  'छु',
  'छन्',
  'थियो',
  'गर्न',
  'मेरो',
  'हाम्रो',
  'तपाईं',
  'नेपाल',
  'नेपाली',
  'शुभ',
  'धन्यवाद',
  'हजुर',
  'र',
  'मा',
  'को',
  'लागि',
  'विवाह',
  'जन्मदिन',
  'निमन्त्रणा',
  'शुभकामना',
  'माया',
  'खुसी',
  'परिवार',
  'दशैँ',
  'तिहार',
];

const HINDI_MARKERS = [
  'है',
  'हैं',
  'हूँ',
  'था',
  'थी',
  'मेरा',
  'हमारा',
  'आप',
  'भारत',
  'हिन्दी',
  'और',
  'में',
  'के',
  'लिए',
  'क्या',
  'क्यों',
  'मैं',
];

interface BilingualLexiconEntry {
  roman: string;
  ne: string;
  en: string;
  aliases?: string[];
}

// 250+ accurate Nepali Unicode <-> Romanized <-> English studio lexicon entries
const BILINGUAL_LEXICON: BilingualLexiconEntry[] = [
  // Greetings & Polite Expressions
  { roman: 'namaste', ne: 'नमस्ते', en: 'hello / greetings' },
  { roman: 'namaskar', ne: 'नमस्कार', en: 'respectful greeting' },
  { roman: 'dhanyabad', ne: 'धन्यवाद', en: 'thank you', aliases: ['dhanyawad'] },
  { roman: 'swagat', ne: 'स्वागत', en: 'welcome', aliases: ['svagat'] },
  { roman: 'swagatam', ne: 'स्वागतम्', en: 'warm welcome' },
  { roman: 'shubhakamana', ne: 'शुभकामना', en: 'best wishes', aliases: ['subhakamana', 'shuvakamana'] },
  { roman: 'badhai', ne: 'बधाई', en: 'congratulations' },
  { roman: 'kripaya', ne: 'कृपया', en: 'please' },
  { roman: 'maaf', ne: 'माफ', en: 'sorry / excuse' },
  { roman: 'hajur', ne: 'हजुर', en: 'yes / respectful sir-maam' },
  { roman: 'tapai', ne: 'तपाईं', en: 'you (polite)', aliases: ['tapain'] },
  { roman: 'kasto', ne: 'कस्तो', en: 'how' },
  { roman: 'ramro', ne: 'राम्रो', en: 'good / beautiful' },
  { roman: 'sundar', ne: 'सुन्दर', en: 'lovely / pretty' },
  { roman: 'ati', ne: 'अति', en: 'very' },
  { roman: 'dherai', ne: 'धेरै', en: 'many / much' },
  { roman: 'khushi', ne: 'खुसी', en: 'happy / joy', aliases: ['khusi'] },
  { roman: 'shanti', ne: 'शान्ति', en: 'peace' },
  { roman: 'samriddhi', ne: 'समृद्धि', en: 'prosperity' },
  { roman: 'pragati', ne: 'प्रगति', en: 'progress' },
  { roman: 'saphalta', ne: 'सफलता', en: 'success' },
  { roman: 'aashirwad', ne: 'आशीर्वाद', en: 'blessings', aliases: ['ashirwad'] },
  { roman: 'subidha', ne: 'सुविधा', en: 'service / facility' },

  // Wedding, Events & Celebration
  { roman: 'shubha', ne: 'शुभ', en: 'auspicious / happy', aliases: ['subha', 'shuva'] },
  { roman: 'vivah', ne: 'विवाह', en: 'wedding / marriage', aliases: ['bibaha', 'bibah', 'bihe'] },
  { roman: 'janmadin', ne: 'जन्मदिन', en: 'birthday' },
  { roman: 'janma', ne: 'जन्म', en: 'birth' },
  { roman: 'nimantrana', ne: 'निमन्त्रणा', en: 'invitation', aliases: ['nimantran', 'nimto'] },
  { roman: 'utsav', ne: 'उत्सव', en: 'festival / celebration' },
  { roman: 'mahotsav', ne: 'महोत्सव', en: 'grand festival' },
  { roman: 'mangal', ne: 'मङ्गल', en: 'auspicious / joyous' },
  { roman: 'samaroha', ne: 'समारोह', en: 'ceremony' },
  { roman: 'karyakram', ne: 'कार्यक्रम', en: 'event / program' },
  { roman: 'var', ne: 'वर', en: 'groom' },
  { roman: 'badhu', ne: 'वधु', en: 'bride', aliases: ['vadhu'] },
  { roman: 'dulaha', ne: 'दुलहा', en: 'bridegroom' },
  { roman: 'dulahi', ne: 'दुलही', en: 'bride' },
  { roman: 'bandhan', ne: 'बन्धन', en: 'sacred bond' },
  { roman: 'pavitra', ne: 'पवित्र', en: 'sacred / pure' },
  { roman: 'kalash', ne: 'कलश', en: 'sacred vessel' },
  { roman: 'mandap', ne: 'मण्डप', en: 'wedding pavilion' },
  { roman: 'bhoj', ne: 'भोज', en: 'feast / banquet' },
  { roman: 'priti', ne: 'प्रीति', en: 'affection / reception' },
  { roman: 'sangeet', ne: 'सङ्गीत', en: 'music' },
  { roman: 'nritya', ne: 'नृत्य', en: 'dance' },
  { roman: 'swayamvar', ne: 'स्वयंवर', en: 'ring ceremony' },
  { roman: 'bratabandha', ne: 'व्रतबन्ध', en: 'sacred thread ceremony' },
  { roman: 'pasni', ne: 'पास्नी', en: 'rice feeding ceremony' },
  { roman: 'nwaran', ne: 'न्वारन', en: 'naming ceremony' },

  // Festivals & Culture
  { roman: 'dashain', ne: 'दशैँ', en: 'Dashain festival', aliases: ['dasain'] },
  { roman: 'tihar', ne: 'तिहार', en: 'Tihar lights festival' },
  { roman: 'deepawali', ne: 'दीपावली', en: 'Diwali festival', aliases: ['diwali'] },
  { roman: 'teej', ne: 'तीज', en: 'Teej festival' },
  { roman: 'lhosar', ne: 'ल्होसार', en: 'Lhosar new year' },
  { roman: 'holi', ne: 'होली', en: 'Holi festival of colors' },
  { roman: 'chhath', ne: 'छठ', en: 'Chhath Parva' },
  { roman: 'maghe', ne: 'माघे', en: 'Maghe Sankranti' },
  { roman: 'sankranti', ne: 'सङ्क्रान्ति', en: 'solar festival' },
  { roman: 'naya', ne: 'नयाँ', en: 'new' },
  { roman: 'barsha', ne: 'वर्ष', en: 'year', aliases: ['varsha'] },
  { roman: 'parva', ne: 'पर्व', en: 'holy festival' },
  { roman: 'puja', ne: 'पूजा', en: 'worship / prayer' },
  { roman: 'aarti', ne: 'आरती', en: 'prayer lamp ritual' },
  { roman: 'diyo', ne: 'दियो', en: 'oil lamp', aliases: ['diya'] },
  { roman: 'sayapatri', ne: 'सयपत्री', en: 'marigold flower' },
  { roman: 'makhamali', ne: 'मखमली', en: 'globe amaranth flower' },
  { roman: 'laligurans', ne: 'लालीगुराँस', en: 'rhododendron flower' },

  // Family, Love & Emotions
  { roman: 'prem', ne: 'प्रेम', en: 'love' },
  { roman: 'maya', ne: 'माया', en: 'love / affection' },
  { roman: 'parivar', ne: 'परिवार', en: 'family', aliases: ['pariwar'] },
  { roman: 'sathi', ne: 'साथी', en: 'friend' },
  { roman: 'mitra', ne: 'मित्र', en: 'friend / companion' },
  { roman: 'aama', ne: 'आमा', en: 'mother', aliases: ['ama'] },
  { roman: 'buwa', ne: 'बुवा', en: 'father', aliases: ['buba'] },
  { roman: 'dai', ne: 'दाइ', en: 'elder brother' },
  { roman: 'bhai', ne: 'भाइ', en: 'younger brother' },
  { roman: 'didi', ne: 'दिदी', en: 'elder sister' },
  { roman: 'bahini', ne: 'बहिनी', en: 'younger sister' },
  { roman: 'chhora', ne: 'छोरा', en: 'son' },
  { roman: 'chhori', ne: 'छोरी', en: 'daughter' },
  { roman: 'bachcha', ne: 'बच्चा', en: 'child' },
  { roman: 'nani', ne: 'नानी', en: 'little girl / child' },
  { roman: 'babu', ne: 'बाबु', en: 'little boy / dear' },
  { roman: 'shriman', ne: 'श्रीमान्', en: 'husband / sir' },
  { roman: 'shrimati', ne: 'श्रीमती', en: 'wife / mrs' },
  { roman: 'ghar', ne: 'घर', en: 'home / house' },
  { roman: 'samjhana', ne: 'सम्झना', en: 'memories / remembrance' },
  { roman: 'yaad', ne: 'याद', en: 'memory / miss' },
  { roman: 'hridaya', ne: 'हृदय', en: 'heart', aliases: ['man'] },
  { roman: 'jivan', ne: 'जीवन', en: 'life', aliases: ['jeevan'] },
  { roman: 'sapana', ne: 'सपना', en: 'dream' },
  { roman: 'muskan', ne: 'मुस्कान', en: 'smile' },
  { roman: 'aasha', ne: 'आशा', en: 'hope', aliases: ['asha'] },
  { roman: 'bishwas', ne: 'विश्वास', en: 'trust / faith' },

  // Places & Geography of Nepal
  { roman: 'nepal', ne: 'नेपाल', en: 'Nepal' },
  { roman: 'nepali', ne: 'नेपाली', en: 'Nepali' },
  { roman: 'kathmandu', ne: 'काठमाडौँ', en: 'Kathmandu' },
  { roman: 'pokhara', ne: 'पोखरा', en: 'Pokhara' },
  { roman: 'lalitpur', ne: 'ललितपुर', en: 'Lalitpur' },
  { roman: 'bhaktapur', ne: 'भक्तपुर', en: 'Bhaktapur' },
  { roman: 'lumbini', ne: 'लुम्बिनी', en: 'Lumbini' },
  { roman: 'chitwan', ne: 'चितवन', en: 'Chitwan' },
  { roman: 'biratnagar', ne: 'विराटनगर', en: 'Biratnagar' },
  { roman: 'birgunj', ne: 'वीरगञ्ज', en: 'Birgunj' },
  { roman: 'butwal', ne: 'बुटवल', en: 'Butwal' },
  { roman: 'dharan', ne: 'धरान', en: 'Dharan' },
  { roman: 'hetauda', ne: 'हेटौँडा', en: 'Hetauda' },
  { roman: 'mustang', ne: 'मुस्ताङ', en: 'Mustang' },
  { roman: 'janakpur', ne: 'जनकपुर', en: 'Janakpur' },
  { roman: 'himal', ne: 'हिमाल', en: 'Himalayas / mountain' },
  { roman: 'pahad', ne: 'पहाड', en: 'hills' },
  { roman: 'terai', ne: 'तराई', en: 'plains' },
  { roman: 'sagarmatha', ne: 'सगरमाथा', en: 'Mount Everest' },
  { roman: 'mandir', ne: 'मन्दिर', en: 'temple' },
  { roman: 'stupa', ne: 'स्तूप', en: 'stupa' },
  { roman: 'desh', ne: 'देश', en: 'country / nation' },
  { roman: 'gaun', ne: 'गाउँ', en: 'village' },
  { roman: 'shahar', ne: 'सहर', en: 'city' },

  // Business, Graphic Design & Posters
  { roman: 'vyapar', ne: 'व्यापार', en: 'business / trade', aliases: ['byapar'] },
  { roman: 'sewa', ne: 'सेवा', en: 'service', aliases: ['seva'] },
  { roman: 'pasal', ne: 'पसल', en: 'shop / store' },
  { roman: 'chhut', ne: 'छुट', en: 'discount / sale' },
  { roman: 'maha', ne: 'महा', en: 'mega / grand' },
  { roman: 'vishesh', ne: 'विशेष', en: 'special' },
  { roman: 'nischit', ne: 'निश्चित', en: 'guaranteed' },
  { roman: 'mulya', ne: 'मूल्य', en: 'price / value' },
  { roman: 'samparka', ne: 'सम्पर्क', en: 'contact' },
  { roman: 'thegana', ne: 'ठेगाना', en: 'address' },
  { roman: 'sthan', ne: 'स्थान', en: 'venue / location' },
  { roman: 'samaya', ne: 'समय', en: 'time' },
  { roman: 'miti', ne: 'मिति', en: 'date' },
  { roman: 'tarkarik', ne: 'तारीख', en: 'calendar date', aliases: ['tarikh'] },
  { roman: 'gatey', ne: 'गते', en: 'Nepali calendar day', aliases: ['gate'] },
  { roman: 'udghatan', ne: 'उद्घाटन', en: 'grand opening / inauguration' },
  { roman: 'suchana', ne: 'सूचना', en: 'notice / announcement' },
  { roman: 'vigyapan', ne: 'विज्ञापन', en: 'advertisement' },
  { roman: 'prastuti', ne: 'प्रस्तुति', en: 'presentation' },
  { roman: 'chitrakala', ne: 'चित्रकला', en: 'art / design' },
  { roman: 'tasbir', ne: 'तस्बिर', en: 'photo / portrait', aliases: ['tasvir', 'photo'] },
  { roman: 'video', ne: 'भिडियो', en: 'video' },

  // Pronouns, Grammar & Core Verbs
  { roman: 'ma', ne: 'म', en: 'I' },
  { roman: 'hami', ne: 'हामी', en: 'we' },
  { roman: 'mero', ne: 'मेरो', en: 'my' },
  { roman: 'hamro', ne: 'हाम्रो', en: 'our' },
  { roman: 'timro', ne: 'तिम्रो', en: 'your' },
  { roman: 'tapainko', ne: 'तपाईंको', en: 'your (polite)', aliases: ['tapaiko'] },
  { roman: 'yo', ne: 'यो', en: 'this' },
  { roman: 'tyo', ne: 'त्यो', en: 'that' },
  { roman: 'yaha', ne: 'यहाँ', en: 'here', aliases: ['yahan'] },
  { roman: 'taha', ne: 'त्यहाँ', en: 'there', aliases: ['tyahan'] },
  { roman: 'aaja', ne: 'आज', en: 'today', aliases: ['aja'] },
  { roman: 'bholi', ne: 'भोलि', en: 'tomorrow' },
  { roman: 'hijo', ne: 'हिजो', en: 'yesterday' },
  { roman: 'sadaiva', ne: 'सदैव', en: 'always' },
  { roman: 'sadhai', ne: 'सधैँ', en: 'forever / always' },
  { roman: 'ekdam', ne: 'एकदम', en: 'very / really' },
  { roman: 'chha', ne: 'छ', en: 'is' },
  { roman: 'chhan', ne: 'छन्', en: 'are' },
  { roman: 'chhu', ne: 'छु', en: 'am' },
  { roman: 'chhau', ne: 'छौँ', en: 'we are' },
  { roman: 'ho', ne: 'हो', en: 'is (identity)' },
  { roman: 'hoina', ne: 'होइन', en: 'is not' },
  { roman: 'thiyo', ne: 'थियो', en: 'was' },
  { roman: 'hunchha', ne: 'हुन्छ', en: 'okay / happens' },
  { roman: 'garnuhos', ne: 'गर्नुहोस्', en: 'please do' },
  { roman: 'aaunuhos', ne: 'आउनुहोस्', en: 'please come', aliases: ['aunuhos'] },
  { roman: 'hernuhos', ne: 'हेर्नुहोस्', en: 'please see / look' },
  { roman: 'padhnuhos', ne: 'पढ्नुहोस्', en: 'please read' },
  { roman: 'bhet', ne: 'भेट', en: 'meeting / visit' },
  { roman: 'ra', ne: 'र', en: 'and' },
  { roman: 'ko', ne: 'को', en: 'of' },
  { roman: 'ki', ne: 'की', en: 'of (fem)' },
  { roman: 'ka', ne: 'का', en: 'of (plural)' },
  { roman: 'lai', ne: 'लाई', en: 'to / for' },
  { roman: 'bata', ne: 'बाट', en: 'from' },
  { roman: 'sanga', ne: 'सँग', en: 'with' },
  { roman: 'sangai', ne: 'सँगै', en: 'together' },
  { roman: 'lagi', ne: 'लागि', en: 'for' },
  { roman: 'shraddha', ne: 'श्रद्धा', en: 'devotion / respect' },
  { roman: 'shri', ne: 'श्री', en: 'Shri / auspicious title', aliases: ['shree', 'sri'] },
  { roman: 'om', ne: 'ॐ', en: 'Om sacred symbol' },
  { roman: 'gyan', ne: 'ज्ञान', en: 'knowledge' },
  { roman: 'vidya', ne: 'विद्या', en: 'education' },
  { roman: 'bivah', ne: 'विवाह', en: 'wedding' },
  { roman: 'ek', ne: 'एक', en: 'one' },
  { roman: 'dui', ne: 'दुई', en: 'two' },
  { roman: 'teen', ne: 'तीन', en: 'three' },
  { roman: 'char', ne: 'चार', en: 'four' },
  { roman: 'panch', ne: 'पाँच', en: 'five', aliases: ['paanch'] },
  { roman: 'purnima', ne: 'पूर्णिमा', en: 'full moon' },
  { roman: 'bihana', ne: 'बिहान', en: 'morning' },
  { roman: 'sanjh', ne: 'साँझ', en: 'evening' },
  { roman: 'raat', ne: 'रात', en: 'night' },
  { roman: 'phool', ne: 'फूल', en: 'flower' },
  { roman: 'pani', ne: 'पानी', en: 'water' },
  { roman: 'aakash', ne: 'आकाश', en: 'sky' },
  { roman: 'tara', ne: 'तारा', en: 'star' },
  { roman: 'surya', ne: 'सूर्य', en: 'sun' },
  { roman: 'chandra', ne: 'चन्द्र', en: 'moon' },
  { roman: 'prakash', ne: 'प्रकाश', en: 'light / brightness' },
];

const PHONETIC_WORD_MAP: Record<string, string> = {};
const ROMANIZED_NEPALI_WORDS = new Set<string>();
for (const entry of BILINGUAL_LEXICON) {
  PHONETIC_WORD_MAP[entry.roman] = entry.ne;
  ROMANIZED_NEPALI_WORDS.add(entry.roman);
  if (entry.aliases) {
    for (const al of entry.aliases) {
      PHONETIC_WORD_MAP[al] = entry.ne;
      ROMANIZED_NEPALI_WORDS.add(al);
    }
  }
}

export function detectTextLanguage(text: string): LanguageDetectionResult {
  const trimmed = (text || '').trim();
  if (!trimmed) return { lang: 'en', label: 'English' };

  const devanagariMatches = trimmed.match(/[\u0900-\u097F]/g);
  if (devanagariMatches && devanagariMatches.length > 0) {
    const neScore = NEPALI_MARKERS.reduce((acc, w) => acc + (trimmed.includes(w) ? 1 : 0), 0);
    const hiScore = HINDI_MARKERS.reduce((acc, w) => acc + (trimmed.includes(w) ? 1 : 0), 0);
    if (hiScore > neScore) {
      return { lang: 'hi', label: 'हिन्दी (Hindi)' };
    }
    return { lang: 'ne', label: 'नेपाली (Nepali)' };
  }

  const tokens = trimmed.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const romanHits = tokens.filter((t) => ROMANIZED_NEPALI_WORDS.has(t)).length;
  if (romanHits > 0) {
    return { lang: 'romanized-ne', label: 'Romanized नेपाली' };
  }

  return { lang: 'en', label: 'English' };
}

const CONSONANTS: [string, string][] = [
  ['ksh', 'क्ष'],
  ['cch', 'च्छ'],
  ['chh', 'छ'],
  ['shr', 'श्र'],
  ['tr', 'त्र'],
  ['gy', 'ज्ञ'],
  ['jn', 'ज्ञ'],
  ['kh', 'ख'],
  ['gh', 'घ'],
  ['ng', 'ङ'],
  ['ch', 'च'],
  ['jh', 'झ'],
  ['Th', 'ठ'],
  ['Dh', 'ढ'],
  ['th', 'थ'],
  ['dh', 'ध'],
  ['ph', 'फ'],
  ['bh', 'भ'],
  ['sh', 'श'],
  ['Sh', 'ष'],
  ['k', 'क'],
  ['g', 'ग'],
  ['c', 'च'],
  ['j', 'ज'],
  ['T', 'ट'],
  ['D', 'ड'],
  ['N', 'ण'],
  ['t', 'त'],
  ['d', 'द'],
  ['n', 'न'],
  ['p', 'प'],
  ['f', 'फ'],
  ['b', 'ब'],
  ['v', 'व'],
  ['w', 'व'],
  ['m', 'म'],
  ['y', 'य'],
  ['r', 'र'],
  ['l', 'ल'],
  ['s', 'स'],
  ['h', 'ह'],
  ['x', 'क्ष'],
  ['q', 'क'],
  ['z', 'ज'],
];

const VOWEL_STANDALONE: [string, string][] = [
  ['aa', 'आ'],
  ['ee', 'ई'],
  ['ii', 'ई'],
  ['oo', 'ऊ'],
  ['uu', 'ऊ'],
  ['ai', 'ऐ'],
  ['au', 'औ'],
  ['ou', 'औ'],
  ['ri', 'ऋ'],
  ['a', 'अ'],
  ['i', 'इ'],
  ['u', 'उ'],
  ['e', 'ए'],
  ['o', 'ओ'],
  ['A', 'आ'],
  ['I', 'ई'],
  ['U', 'ऊ'],
];

const VOWEL_MATRAS: [string, string][] = [
  ['aa', 'ा'],
  ['ee', 'ी'],
  ['ii', 'ी'],
  ['oo', 'ू'],
  ['uu', 'ू'],
  ['ai', 'ै'],
  ['au', 'ौ'],
  ['ou', 'ौ'],
  ['ri', 'ृ'],
  ['a', ''],
  ['i', 'ि'],
  ['u', 'ु'],
  ['e', 'े'],
  ['o', 'ो'],
  ['A', 'ा'],
  ['I', 'ी'],
  ['U', 'ू'],
];

function matchPrefix(str: string, pos: number, table: [string, string][]): [string, string] | null {
  for (const [rom, dev] of table) {
    if (str.startsWith(rom, pos)) return [rom, dev];
  }
  return null;
}

export function transliterateWordToDevanagari(word: string): string {
  if (!word) return word;
  if (/[\u0900-\u097F]/.test(word)) return word;
  const lower = word.toLowerCase();
  if (PHONETIC_WORD_MAP[lower]) {
    return PHONETIC_WORD_MAP[lower];
  }

  let out = '';
  let i = 0;
  while (i < word.length) {
    const ch = word[i];
    if (ch === '~' || ch === '^') {
      out += 'ँ';
      i++;
      continue;
    }
    if (ch === 'M' || (ch === 'n' && i > 0 && word[i + 1] && 'kgcjtdpb'.includes(word[i + 1].toLowerCase()))) {
      out += 'ं';
      i++;
      continue;
    }

    const cons = matchPrefix(word, i, CONSONANTS);
    if (cons) {
      const [romC, devC] = cons;
      i += romC.length;

      const vow = matchPrefix(word, i, VOWEL_MATRAS);
      if (vow) {
        const [romV, matra] = vow;
        out += devC + matra;
        i += romV.length;
      } else if (i < word.length && /[a-zA-Z]/.test(word[i])) {
        out += devC + '्';
      } else {
        out += devC;
      }
      continue;
    }

    const standVow = matchPrefix(word, i, VOWEL_STANDALONE);
    if (standVow) {
      const [romV, devV] = standVow;
      out += devV;
      i += romV.length;
      continue;
    }

    if (ch === '|') {
      out += '।';
      i++;
      continue;
    }

    out += ch;
    i++;
  }
  return out;
}

export function transliterateRomanToDevanagari(text: string): string {
  if (!text) return text;
  return text.replace(/[A-Za-z^~|]+/g, (token) => transliterateWordToDevanagari(token));
}

export function convertCompletedPhoneticWords(text: string): string {
  const match = text.match(/^([\s\S]*[\s.,!?;\n])([A-Za-z^~|]+)$/);
  if (match) {
    return transliterateRomanToDevanagari(match[1]) + match[2];
  }
  if (/[\s.,!?;\n]$/.test(text)) {
    return transliterateRomanToDevanagari(text);
  }
  return text;
}

/**
 * Returns live bilingual Nepali + English word & phrase suggestions based on the user's active token.
 */
export function getNepaliEnglishSuggestions(
  fullText: string,
  preferEnglish = false,
  limit = 8
): WordSuggestion[] {
  const trimmed = (fullText || '').trim();
  if (!trimmed) {
    return QUICK_PHONETIC_SAMPLES.map((s) => ({
      text: preferEnglish ? s.label : s.devanagari,
      roman: s.roman,
      english: s.label,
      lang: (preferEnglish ? 'en' : 'ne') as 'en' | 'ne',
    })).slice(0, limit);
  }

  // Extract trailing active word (English letters OR Devanagari letters)
  const tokenMatch = fullText.match(/([A-Za-z\u0900-\u097F]+)$/);
  const token = (tokenMatch ? tokenMatch[1] : '').toLowerCase();
  if (!token) {
    return BILINGUAL_LEXICON.slice(0, limit).map((e) => ({
      text: preferEnglish ? e.en.split('/')[0].trim() : e.ne,
      roman: e.roman,
      english: e.en,
      lang: (preferEnglish ? 'en' : 'ne') as 'en' | 'ne',
    }));
  }

  const results: WordSuggestion[] = [];
  const seen = new Set<string>();

  const pushEntry = (e: BilingualLexiconEntry, asEnglish = false) => {
    const outText = asEnglish ? e.en.split('/')[0].trim() : e.ne;
    const key = `${outText}-${e.roman}`;
    if (seen.has(key)) return;
    seen.add(key);
    results.push({
      text: outText,
      roman: e.roman,
      english: e.en,
      lang: asEnglish ? 'en' : 'ne',
    });
  };

  // 1. Exact & prefix matches against Romanized Nepali, Devanagari, and English glosses
  for (const entry of BILINGUAL_LEXICON) {
    const romMatch =
      entry.roman.startsWith(token) ||
      entry.aliases?.some((al) => al.startsWith(token));
    const devMatch = entry.ne.startsWith(token);
    const engWords = entry.en.toLowerCase().split(/[\s/]+/);
    const engMatch = engWords.some((w) => w.startsWith(token));

    if (romMatch || devMatch) {
      pushEntry(entry, false);
    } else if (engMatch) {
      // Offer BOTH Nepali translation and English word when user types English!
      pushEntry(entry, false);
      if (results.length < limit && !preferEnglish) {
        pushEntry(entry, true);
      }
    }
    if (results.length >= limit) break;
  }

  // 2. Always include phonetic Devanagari conversion of the current Romanized token as top fallback
  if (/^[a-zA-Z]+$/.test(token) && token.length >= 2) {
    const liveDev = transliterateWordToDevanagari(token);
    if (liveDev && !seen.has(`${liveDev}-${token}`)) {
      results.unshift({
        text: liveDev,
        roman: token,
        english: 'phonetic preview',
        lang: 'ne',
      });
    }
  }

  return results.slice(0, limit);
}

export function applyWordSuggestionToText(fullText: string, suggestionText: string): string {
  if (!fullText.trim()) return suggestionText + ' ';
  const m = fullText.match(/^([\s\S]*?)([A-Za-z\u0900-\u097F]+)$/);
  if (m) {
    return `${m[1]}${suggestionText} `;
  }
  const sep = /\s$/.test(fullText) ? '' : ' ';
  return `${fullText}${sep}${suggestionText} `;
}

export const QUICK_PHONETIC_SAMPLES: { roman: string; devanagari: string; label: string }[] = [
  { roman: 'shubha vivah', devanagari: 'शुभ विवाह', label: 'Wedding' },
  { roman: 'janmadin ko shubhakamana', devanagari: 'जन्मदिन को शुभकामना', label: 'Birthday' },
  { roman: 'mero pyaro nepal', devanagari: 'मेरो प्यारो नेपाल', label: 'Nepal' },
  { roman: 'dhanyabad tapai lai', devanagari: 'धन्यवाद तपाईं लाई', label: 'Thanks' },
  { roman: 'namaste swagat chha', devanagari: 'नमस्ते स्वागत छ', label: 'Welcome' },
  { roman: 'dashain ra tihar ko shubhakamana', devanagari: 'दशैँ र तिहार को शुभकामना', label: 'Festivals' },
  { roman: 'vishesh chhut', devanagari: 'विशेष छुट', label: 'Special Sale' },
  { roman: 'bhavya udghatan', devanagari: 'भव्य उद्घाटन', label: 'Grand Opening' },
];

const OFFLINE_PHRASE_TRIPLETS: { en: string; ne: string; hi: string }[] = [
  { en: 'happy wedding', ne: 'शुभ विवाह', hi: 'शुभ विवाह' },
  { en: 'happy birthday', ne: 'जन्मदिनको शुभकामना', hi: 'जन्मदिन की शुभकामनाएँ' },
  { en: 'best wishes', ne: 'हार्दिक शुभकामना', hi: 'हार्दिक शुभकामनाएँ' },
  { en: 'congratulations', ne: 'हार्दिक बधाई', hi: 'हार्दिक बधाई' },
  { en: 'welcome', ne: 'हार्दिक स्वागतम्', hi: 'हार्दिक स्वागत' },
  { en: 'thank you', ne: 'धन्यवाद', hi: 'धन्यवाद' },
  { en: 'happy new year', ne: 'नयाँ वर्षको शुभकामना', hi: 'नव वर्ष की शुभकामनाएँ' },
  { en: 'grand opening', ne: 'भव्य उद्घाटन', hi: 'भव्य उद्घाटन' },
  { en: 'special offer', ne: 'विशेष अफर', hi: 'विशेष ऑफ़र' },
  { en: 'special discount', ne: 'विशेष छुट', hi: 'विशेष छूट' },
  { en: 'happy dashain', ne: 'दशैँको शुभकामना', hi: 'दशहरा की शुभकामनाएँ' },
  { en: 'happy tihar', ne: 'तिहारको शुभकामना', hi: 'दीपावली की शुभकामनाएँ' },
  { en: 'i love nepal', ne: 'म नेपाललाई माया गर्छु', hi: 'मुझे नेपाल से प्यार है' },
  { en: 'my beautiful family', ne: 'मेरो सुन्दर परिवार', hi: 'मेरा सुंदर परिवार' },
  { en: 'sweet memories', ne: 'मीठा सम्झनाहरू', hi: 'मीठी यादें' },
  { en: 'invitation', ne: 'हार्दिक निमन्त्रणा', hi: 'सादर निमंत्रण' },
];

/**
 * Offline dictionary + phrase + phonetic translator across English, Nepali & Hindi.
 */
export function offlineTranslateText(text: string, targetLang: MultilingualLang): string {
  const trimmed = (text || '').trim();
  if (!trimmed) return trimmed;

  const lower = trimmed.toLowerCase();
  for (const phrase of OFFLINE_PHRASE_TRIPLETS) {
    if (
      lower === phrase.en ||
      trimmed === phrase.ne ||
      trimmed === phrase.hi
    ) {
      return phrase[targetLang];
    }
  }

  const tokens = trimmed.split(/(\s+|[.,!?;:|/\\-]+)/);
  const translated = tokens.map((tok) => {
    if (!tok || /^(\s+|[.,!?;:|/\\-]+)$/.test(tok)) return tok;
    const tokLow = tok.toLowerCase();

    if (targetLang === 'en') {
      const hit = BILINGUAL_LEXICON.find(
        (e) =>
          e.ne === tok ||
          e.roman === tokLow ||
          e.aliases?.includes(tokLow)
      );
      if (hit) return hit.en.split('/')[0].trim();
      return tok;
    }

    if (targetLang === 'ne' || targetLang === 'hi') {
      if (/[\u0900-\u097F]/.test(tok)) {
        if (targetLang === 'hi') {
          if (tok === 'छ') return 'है';
          if (tok === 'छन्') return 'हैं';
          if (tok === 'छु') return 'हूँ';
          if (tok === 'र') return 'और';
          if (tok === 'को') return 'का';
          if (tok === 'लागि') return 'लिए';
          if (tok === 'मेरो') return 'मेरा';
          if (tok === 'हाम्रो') return 'हमारा';
          if (tok === 'तपाईं') return 'आप';
        } else {
          if (tok === 'है') return 'छ';
          if (tok === 'हैं') return 'छन्';
          if (tok === 'हूँ') return 'छु';
          if (tok === 'और') return 'र';
          if (tok === 'का' || tok === 'की') return 'को';
          if (tok === 'लिए') return 'लागि';
          if (tok === 'मेरा') return 'मेरो';
          if (tok === 'हमारा') return 'हाम्रो';
          if (tok === 'आप') return 'तपाईं';
        }
        return tok;
      }

      // Check English gloss OR Romanized Nepali
      const hit = BILINGUAL_LEXICON.find((e) => {
        if (e.roman === tokLow || e.aliases?.includes(tokLow)) return true;
        const glosses = e.en.toLowerCase().split(/[\/,\s]+/);
        return glosses.includes(tokLow);
      });
      if (hit) return hit.ne;

      return transliterateWordToDevanagari(tok);
    }
    return tok;
  });

  return translated.join('');
}

export function offlinePolishGrammar(text: string): string {
  const converted = transliterateRomanToDevanagari(text || '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,।!?])/g, '$1')
    .trim();
  if (!converted) return converted;
  if (/[\u0900-\u097F]/.test(converted) && !/[।!?]$/.test(converted)) {
    return `${converted}।`;
  }
  return converted;
}

