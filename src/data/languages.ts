export interface AppLanguage {
  code: string;
  name: string;
  nativeName: string;
  bcp47: string;
  dir: 'ltr' | 'rtl';
  sampleGreeting: string;
}

export const SUPPORTED_LANGUAGES: AppLanguage[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    bcp47: 'en-US',
    dir: 'ltr',
    sampleGreeting: 'Subtitles & voice narration ready',
  },
  {
    code: 'bn',
    name: 'Bengali',
    nativeName: 'বাংলা',
    bcp47: 'bn-IN',
    dir: 'ltr',
    sampleGreeting: 'সাবটাইটেল এবং ভয়েস প্রশিক্ষণ প্রস্তুত',
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    bcp47: 'hi-IN',
    dir: 'ltr',
    sampleGreeting: 'सबटाइटल और वॉयस प्रशिक्षण तैयार है',
  },
  {
    code: 'te',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    bcp47: 'te-IN',
    dir: 'ltr',
    sampleGreeting: 'సబ్‌టైటిల్స్ మరియు వాయిస్ కోచింగ్ సిద్ధంగా ఉన్నాయి',
  },
  {
    code: 'ne',
    name: 'Nepali',
    nativeName: 'नेपाली',
    bcp47: 'ne-NP',
    dir: 'ltr',
    sampleGreeting: 'सबटाइटल र भ्वाइस प्रशिक्षण तयार छ',
  },
  {
    code: 'kn',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    bcp47: 'kn-IN',
    dir: 'ltr',
    sampleGreeting: 'ಉಪಶೀರ್ಷಿಕೆಗಳು ಮತ್ತು ಧ್ವನಿ ತರಬೇತಿ ಸಿದ್ಧವಾಗಿದೆ',
  },
  {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    bcp47: 'ta-IN',
    dir: 'ltr',
    sampleGreeting: 'வசன வரிகள் மற்றும் குரல் பயிற்சி தயாராக உள்ளது',
  },
  {
    code: 'as',
    name: 'Assamese',
    nativeName: 'অসমীয়া',
    bcp47: 'as-IN',
    dir: 'ltr',
    sampleGreeting: 'ছাবটাইটেল আৰু কণ্ঠ প্ৰশিক্ষণ সাজু',
  },
  {
    code: 'ur',
    name: 'Urdu',
    nativeName: 'اردو',
    bcp47: 'ur-PK',
    dir: 'rtl',
    sampleGreeting: 'سب ٹائٹلز اور آواز کی تربیت تیار ہے',
  },
  {
    code: 'or',
    name: 'Odia',
    nativeName: 'ଓଡ଼ିଆ',
    bcp47: 'or-IN',
    dir: 'ltr',
    sampleGreeting: 'ସବଟାଇଟଲ୍ ଏବଂ ଭଏସ୍ ପ୍ରଶିକ୍ଷଣ ପ୍ରସ୍ତୁତ',
  },
];

export const LANGUAGE_BY_CODE: Record<string, AppLanguage> = Object.fromEntries(
  SUPPORTED_LANGUAGES.map((l) => [l.code, l]),
);

export function getLanguage(code: string): AppLanguage {
  return LANGUAGE_BY_CODE[code] ?? SUPPORTED_LANGUAGES[0];
}
