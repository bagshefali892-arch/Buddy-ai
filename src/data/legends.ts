export interface FootballLegend {
  id: string;
  accessionNo: string;
  name: string;
  monogram: string;
  lifespan: string;
  born: string;
  died: string;
  ageAtPassing: number;
  nationality: string;
  era: 'Early & Golden Age' | '1970s–1990s' | 'Modern Icons';
  position: string;
  clubs: string;
  honors: string;
  signatureSkill: string;
  causeOfPassing: string;
  passingSummary: string;
  passingDetails: string;
  biography: string;
  styleNote: string;
  quote: string;
  image?: string;
}

export const FOOTBALL_LEGENDS: FootballLegend[] = [
  {
    id: 'pele',
    accessionNo: 'PA-01',
    name: 'Pelé',
    monogram: 'P',
    lifespan: '1940–2022',
    born: '23 October 1940, Três Corações, Brazil',
    died: '29 December 2022, São Paulo, Brazil',
    ageAtPassing: 82,
    nationality: 'Brazil',
    era: 'Early & Golden Age',
    position: 'Forward / Inside Left',
    clubs: 'Santos · New York Cosmos',
    honors: '3× FIFA World Cup (1958, 1962, 1970)',
    signatureSkill: 'Dribbling composure at full sprint, body feint, and both-footed finishing',
    causeOfPassing: 'Multiple organ failure (colon cancer)',
    passingSummary: 'Passed away at 82 at Albert Einstein Israelite Hospital in São Paulo following a battle with colon cancer.',
    passingDetails:
      'In September 2021, Pelé underwent surgery to remove a tumor in his right colon and began regular chemotherapy. He was readmitted to Albert Einstein Israelite Hospital in São Paulo in late November 2022 as the cancer progressed, complicated by kidney and cardiac dysfunction. He passed away peacefully surrounded by family on 29 December 2022, prompting three days of national mourning in Brazil.',
    biography:
      'Edson Arantes do Nascimento transformed football into global theater before turning eighteen. Scoring twice in the 1958 World Cup final in Sweden, he combined explosive athletic balance with a calm spatial imagination rarely seen in any era.',
    styleNote:
      'Pelé dribbled with minimal ornament: a sudden drop of speed, an instinctive body sway, and explosive two-yard separation using either foot, always looking for the quickest path to goal.',
    quote: 'The more difficult the victory, the greater the happiness in winning.',
    image: '/src/assets/images/legend_archive_pele_1798697567457.jpg',
  },
  {
    id: 'diego-maradona',
    accessionNo: 'PA-02',
    name: 'Diego Maradona',
    monogram: 'DM',
    lifespan: '1960–2020',
    born: '30 October 1960, Lanús, Argentina',
    died: '25 November 2020, Dique Luján, Argentina',
    ageAtPassing: 60,
    nationality: 'Argentina',
    era: '1970s–1990s',
    position: 'Attacking Midfielder',
    clubs: 'Argentinos Juniors · Boca Juniors · Barcelona · Napoli',
    honors: 'FIFA World Cup (1986) · 2× Serie A',
    signatureSkill: 'Low-center-of-gravity close control, left-foot slalom, and shoulder feints',
    causeOfPassing: 'Cardiorespiratory arrest (acute pulmonary edema)',
    passingSummary: 'Passed away at 60 at home near Buenos Aires three weeks after brain surgery.',
    passingDetails:
      'In early November 2020, Maradona underwent successful surgery to remove a subdural hematoma (blood clot) from his brain and was discharged to recover in a rented house in Dique Luján, north of Buenos Aires. On 25 November 2020, he suffered a fatal heart attack resulting in acute pulmonary edema and secondary heart failure. Argentina declared three days of national mourning.',
    biography:
      'Raised in Villa Fiorito outside Buenos Aires, Diego Armando Maradona brought street-pitch improvisation to the grandest stadiums on earth. His 1986 World Cup campaign in Mexico—crowned by his solo dribble past five England players—remains one of sport’s defining feats.',
    styleNote:
      'Compact and virtually impossible to knock off balance, Maradona kept the ball glued to the outside and arch of his left boot, baiting challenges only to accelerate vertically between defenders.',
    quote: 'To see the ball, to run after it, makes me the happiest man in the world.',
  },
  {
    id: 'johan-cruyff',
    accessionNo: 'PA-03',
    name: 'Johan Cruyff',
    monogram: 'JC',
    lifespan: '1947–2016',
    born: '25 April 1947, Amsterdam, Netherlands',
    died: '24 March 2016, Barcelona, Spain',
    ageAtPassing: 68,
    nationality: 'Netherlands',
    era: '1970s–1990s',
    position: 'Forward / Playmaker',
    clubs: 'Ajax · Barcelona · Feyenoord',
    honors: '3× Ballon d’Or · 3× European Cup',
    signatureSkill: 'The Cruyff Turn, sudden deceleration, and spatial vision',
    causeOfPassing: 'Lung cancer',
    passingSummary: 'Passed away at 68 in Barcelona five months after being diagnosed with lung cancer.',
    passingDetails:
      'Cruyff had been a heavy smoker during his playing career before undergoing double coronary bypass surgery in 1991 and quitting permanently. In October 2015, doctors diagnosed him with lung cancer. Following months of treatment in Barcelona, he passed away peacefully at home surrounded by family on 24 March 2016.',
    biography:
      'Hendrik Johannes Cruijff reshaped how both players and coaches understood space on a football pitch. Leading Ajax and the Netherlands in the era of Total Football, he later architected Barcelona’s modern passing philosophy as manager.',
    styleNote:
      'Cruyff weaponized deceptive posture. By turning his hips and pretending to strike a cross at the 1974 World Cup, he invented the timeless hook-behind-the-heel turn that still bears his name.',
    quote: 'Playing football is very simple, but playing simple football is the hardest thing there is.',
  },
  {
    id: 'garrincha',
    accessionNo: 'PA-04',
    name: 'Garrincha',
    monogram: 'G',
    lifespan: '1933–1983',
    born: '28 October 1933, Magé, Brazil',
    died: '20 January 1983, Rio de Janeiro, Brazil',
    ageAtPassing: 49,
    nationality: 'Brazil',
    era: 'Early & Golden Age',
    position: 'Right Winger',
    clubs: 'Botafogo · Corinthians · Flamengo',
    honors: '2× FIFA World Cup (1958, 1962)',
    signatureSkill: 'Repeated feints, outside-of-the-foot burst, and joyful unpredictability',
    causeOfPassing: 'Cirrhosis of the liver',
    passingSummary: 'Passed away at 49 in Rio de Janeiro after years of severe alcoholism.',
    passingDetails:
      'Born with a spine deformity and legs of noticeably different lengths, Garrincha overcame physical adversity to become one of football’s most dazzling wingers. After his playing days ended, however, he struggled deeply with alcoholism, financial hardship, and personal tragedies. He died of cirrhosis of the liver on 20 January 1983 in Rio de Janeiro; millions lined the streets for his funeral procession.',
    biography:
      'Manuel Francisco dos Santos—known universally as Garrincha, "Little Bird"—brought pure joy and mischief to the right touchline. Alongside Pelé, Brazil never lost a match they played together, and Garrincha carried Brazil to the 1962 World Cup title when Pelé was injured.',
    styleNote:
      'Defenders knew Garrincha would almost always go to his right—and still could not stop him. He hesitated until the defender shifted an inch, then exploded past on the outside to deliver curling crosses.',
    quote: 'If you have never seen Garrincha play, you have never truly seen joy in football.',
  },
  {
    id: 'george-best',
    accessionNo: 'PA-05',
    name: 'George Best',
    monogram: 'GB',
    lifespan: '1946–2005',
    born: '22 May 1946, Belfast, Northern Ireland',
    died: '25 November 2005, London, England',
    ageAtPassing: 59,
    nationality: 'Northern Ireland',
    era: 'Early & Golden Age',
    position: 'Winger / Attacking Midfielder',
    clubs: 'Manchester United · Fulham · Fort Lauderdale Strikers',
    honors: 'Ballon d’Or (1968) · European Cup (1968)',
    signatureSkill: 'Two-footed balance, fearless close dribbling through heavy tackles',
    causeOfPassing: 'Multiple organ failure (liver disease & infection)',
    passingSummary: 'Passed away at 59 at Cromwell Hospital in London from complications linked to liver disease.',
    passingDetails:
      'Best struggled openly with alcoholism throughout and after his career. He underwent a liver transplant in 2002 but continued drinking, eventually developing severe kidney damage and a lung infection in autumn 2005 caused by immunosuppressant medications. He passed away on 25 November 2005 at Cromwell Hospital, London, leaving a candid warning in his final public message about the toll of addiction.',
    biography:
      'A prodigy from East Belfast discovered at fifteen, George Best lit up Old Trafford during Manchester United’s 1968 European Cup triumph. Blessed with both-footed agility and fearless balance, he danced past brutal era-defining challenges on mud-heavy pitches.',
    styleNote:
      'Best’s dribbling thrived on sudden tempo shifts and remarkable core strength: he absorbed lunging challenges mid-stride and emerged with the ball still tucked under his control.',
    quote: 'I want to be remembered for the football—that’s the only thing that ever truly mattered to me.',
  },
  {
    id: 'ferenc-puskas',
    accessionNo: 'PA-06',
    name: 'Ferenc Puskás',
    monogram: 'FP',
    lifespan: '1927–2006',
    born: '1 April 1927, Budapest, Hungary',
    died: '17 November 2006, Budapest, Hungary',
    ageAtPassing: 79,
    nationality: 'Hungary / Spain',
    era: 'Early & Golden Age',
    position: 'Forward',
    clubs: 'Budapest Honvéd · Real Madrid',
    honors: 'Olympic Gold (1952) · 3× European Cup',
    signatureSkill: 'Drag-back feint (Wembley 1953) and thunderous left-footed shooting',
    causeOfPassing: 'Pneumonia (following Alzheimer’s disease)',
    passingSummary: 'Passed away at 79 in Budapest from pneumonia after living with Alzheimer’s disease.',
    passingDetails:
      'Diagnosed with Alzheimer’s disease in 2000, Puskás spent his final years receiving full-time care in Budapest, including at Kútvölgyi Hospital. He died of pneumonia on 17 November 2006. Hungary gave him a state funeral at St. Stephen’s Basilica, and FIFA later named its annual goal-of-the-year honor the Puskás Award.',
    biography:
      'Captain of Hungary’s legendary "Mighty Magyars" of the 1950s and later an unstoppable scorer for Real Madrid, the "Galloping Major" possessed arguably the deadliest left foot in football history.',
    styleNote:
      'Against England at Wembley in 1953, Puskás famously froze captain Billy Wright with a crisp sole drag-back across the goalmouth before burying the shot inside the near post.',
    quote: 'We just wanted to play good football—and leave the crowd smiling.',
  },
  {
    id: 'eusebio',
    accessionNo: 'PA-07',
    name: 'Eusébio',
    monogram: 'E',
    lifespan: '1942–2014',
    born: '25 January 1942, Lourenço Marques, Mozambique',
    died: '5 January 2014, Lisbon, Portugal',
    ageAtPassing: 71,
    nationality: 'Portugal',
    era: 'Early & Golden Age',
    position: 'Striker',
    clubs: 'Benfica · Monterrey · Toronto Metros-Croatia',
    honors: 'Ballon d’Or (1965) · European Cup (1962)',
    signatureSkill: 'Explosive straight-line acceleration and fierce right-footed power',
    causeOfPassing: 'Heart failure (cardiorespiratory arrest)',
    passingSummary: 'Passed away at 71 at home in Lisbon from heart failure.',
    passingDetails:
      'Eusébio had experienced several hospitalizations in 2012 and 2013 for hypertension, cardiac issues, and pneumonia. Early on 5 January 2014, he suffered fatal heart failure at his home in Lisbon. Portugal held three days of national mourning, and his body was later interred in the National Pantheon in Lisbon.',
    biography:
      'Nicknamed the "Black Panther," Eusébio da Silva Ferreira carried Benfica to European glory and finished as top scorer of the 1966 World Cup with nine goals. Known for both immense power and deep sportsmanship, he became a symbol of Portuguese football.',
    styleNote:
      'Unlike intricate close-quarter tricksters, Eusébio overwhelmed markers with long elastic strides, sudden acceleration into open green turf, and devastating ball-striking off either leg.',
    quote: 'Without respect for your opponent, victory loses its true beauty.',
  },
  {
    id: 'alfredo-di-stefano',
    accessionNo: 'PA-08',
    name: 'Alfredo Di Stéfano',
    monogram: 'ADS',
    lifespan: '1926–2014',
    born: '4 July 1926, Buenos Aires, Argentina',
    died: '7 July 2014, Madrid, Spain',
    ageAtPassing: 88,
    nationality: 'Argentina / Spain',
    era: 'Early & Golden Age',
    position: 'Complete Forward',
    clubs: 'River Plate · Millonarios · Real Madrid',
    honors: '5× European Cup · 2× Ballon d’Or',
    signatureSkill: 'Box-to-box ball carrying, tactical intelligence, and seamless distribution',
    causeOfPassing: 'Heart attack',
    passingSummary: 'Passed away at 88 in Madrid three days after suffering a severe heart attack.',
    passingDetails:
      'On 5 July 2014, one day after his 88th birthday, Di Stéfano suffered a massive heart attack on a street near the Santiago Bernabéu stadium in Madrid. Placed in a medically induced coma at Gregorio Marañón Hospital, he passed away on 7 July 2014. More than 10,000 mourners filed past his coffin inside the Bernabéu.',
    biography:
      'The heartbeat of Real Madrid’s five consecutive European Cup triumphs (1956–1960), Di Stéfano redefined the role of a forward—defending his own penalty area one moment and scoring decisively at the other end seconds later.',
    styleNote:
      'He carried the ball with upright poise and effortless stride economy, dragging opponents out of shape to open lanes for teammates such as Puskás and Paco Gento.',
    quote: 'No player is as good as all of them together.',
  },
  {
    id: 'bobby-charlton',
    accessionNo: 'PA-09',
    name: 'Bobby Charlton',
    monogram: 'BC',
    lifespan: '1937–2023',
    born: '11 October 1937, Ashington, England',
    died: '21 October 2023, Macclesfield, England',
    ageAtPassing: 86,
    nationality: 'England',
    era: 'Early & Golden Age',
    position: 'Attacking Midfielder / Forward',
    clubs: 'Manchester United · Preston North End',
    honors: 'FIFA World Cup (1966) · Ballon d’Or (1966) · European Cup (1968)',
    signatureSkill: 'Gliding midfield carries, balanced feints, and ferocious long-range strikes',
    causeOfPassing: 'Accidental fall (with underlying dementia)',
    passingSummary: 'Passed away at 86 in hospital after an accidental fall at his care home while living with dementia.',
    passingDetails:
      'Sir Bobby Charlton was diagnosed with dementia in 2020 and resided in a specialized care facility in Cheshire. On 16 October 2023, he suffered an accidental fall at the facility, sustaining fractured ribs and complications, and was transferred to Macclesfield District General Hospital. He passed away peacefully on 21 October 2023, ten days after his 86th birthday. A coroner’s inquest ruled the death accidental.',
    biography:
      'A survivor of the 1958 Munich air disaster that claimed eight of his Manchester United teammates, Charlton rebuilt his club from grief to lift the European Cup a decade later, two years after inspiring England to the 1966 World Cup.',
    styleNote:
      'Charlton glided over heavy turf with long, fluid strides, shifting seamlessly between his right and left foot to unleash crisp shots from outside the penalty arc.',
    quote: 'You never forget the friends you shared the pitch with; you carry them in every match.',
  },
  {
    id: 'lev-yashin',
    accessionNo: 'PA-10',
    name: 'Lev Yashin',
    monogram: 'LY',
    lifespan: '1929–1990',
    born: '22 October 1929, Moscow, Soviet Union',
    died: '20 March 1990, Moscow, Soviet Union',
    ageAtPassing: 60,
    nationality: 'Soviet Union',
    era: 'Early & Golden Age',
    position: 'Goalkeeper',
    clubs: 'Dynamo Moscow',
    honors: 'Ballon d’Or (1963) · Olympic Gold (1956) · European Championship (1960)',
    signatureSkill: 'Commanding box presence, reflexes, and modern distribution',
    causeOfPassing: 'Stomach cancer',
    passingSummary: 'Passed away at 60 in Moscow from stomach cancer after severe health complications.',
    passingDetails:
      'In 1986, Yashin underwent the amputation of his right leg due to thrombophlebitis, a blood vessel condition aggravated by decades of smoking. Later diagnosed with stomach cancer, he underwent surgery in 1990 before passing away in Moscow on 20 March 1990 from complications of the disease.',
    biography:
      'The only goalkeeper ever to win the Ballon d’Or (1963), Lev Yashin revolutionized goalkeeping by refusing to remain anchored to the goal line—punching crosses, organizing defenders loudly, and launching rapid counterattacks with long throws.',
    styleNote:
      'Though famed for his black kit and acrobatic saves, Yashin’s enduring gift to outfield play was starting attacks instantly with pin-sharp ball release into space.',
    quote: 'What kind of goalkeeper is not tormented by the goal he has let in?',
  },
  {
    id: 'franz-beckenbauer',
    accessionNo: 'PA-11',
    name: 'Franz Beckenbauer',
    monogram: 'FB',
    lifespan: '1945–2024',
    born: '11 September 1945, Munich, Germany',
    died: '7 January 2024, Salzburg, Austria',
    ageAtPassing: 78,
    nationality: 'Germany',
    era: '1970s–1990s',
    position: 'Sweeper (Libero)',
    clubs: 'Bayern Munich · New York Cosmos · Hamburger SV',
    honors: 'FIFA World Cup (1974 player, 1990 manager) · 2× Ballon d’Or · 3× European Cup',
    signatureSkill: 'Composed outside-of-the-foot carrying out from defense',
    causeOfPassing: 'Natural causes following prolonged illness',
    passingSummary: 'Passed away peacefully in his sleep at 78 in Salzburg after a prolonged decline in health.',
    passingDetails:
      'In his final years, Beckenbauer endured multiple cardiac procedures, Parkinson’s disease, and an eye infarction that significantly limited his sight. His family announced that he passed away peacefully in his sleep on 7 January 2024 in Salzburg, Austria, surrounded by loved ones.',
    biography:
      'One of only three men to win the World Cup both as player and manager, "Der Kaiser" turned defending into an art form. As the attacking libero for Bayern Munich and West Germany, he stepped effortlessly from his own box into midfield.',
    styleNote:
      'Beckenbauer’s signature dribble was the upright carry—head high, chest calm, gliding past pressing forwards with crisp outside-of-the-right-foot touches before slicing a pass between the lines.',
    quote: 'The strong one doesn’t win; the one who wins is strong.',
  },
  {
    id: 'paolo-rossi',
    accessionNo: 'PA-12',
    name: 'Paolo Rossi',
    monogram: 'PR',
    lifespan: '1956–2020',
    born: '23 September 1956, Prato, Italy',
    died: '9 December 2020, Siena, Italy',
    ageAtPassing: 64,
    nationality: 'Italy',
    era: '1970s–1990s',
    position: 'Striker',
    clubs: 'Vicenza · Juventus · AC Milan',
    honors: 'FIFA World Cup (1982) · Ballon d’Or (1982) · European Cup (1985)',
    signatureSkill: 'Razor-sharp anticipation and elusive off-the-ball movement',
    causeOfPassing: 'Lung cancer',
    passingSummary: 'Passed away at 64 in Siena, Italy, following a battle with incurable lung cancer.',
    passingDetails:
      'Diagnosed with lung cancer in spring 2020, Paolo Rossi kept his illness largely private while continuing to appear as a warm, generous television pundit until late that year. He passed away on 9 December 2020 at Santa Maria alle Scotte hospital in Siena, just two weeks after Diego Maradona’s passing.',
    biography:
      'Hero of Italy’s unforgettable 1982 World Cup triumph in Spain, Paolo Rossi stunned Brazil with a clinical hat-trick before sweeping the Golden Boot, Golden Ball, and Ballon d’Or in the same magical summer.',
    styleNote:
      'Rossi proved that beating a defender often happens before the ball arrives: subtle blind-side darts, one-touch redirects, and light footwork inside a crowded six-yard box.',
    quote: 'Football is made of moments—sometimes a single evening changes your life forever.',
  },
];
