// Illustrative sample entries for Demo Mode. Have a knowledgeable zemari or debtera review real content.
const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();

export const seedQenes = [
  {
    id: 'q1', author_id: 'u1', author: 'ሳሙኤል', created_at: ago(30), is_solved: true,
    mezmur_title: 'ድንግል ሆይ', artist: 'ዓለሙ አጋ',
    verse: 'ነበልባል ሳያቃጥላት ያደረች ቍጥቋጦ፣\nድንግል ሆይ አንቺ ነሽ ለሙሴ የታየሽ።',
    context: 'ቍጥቋጦዋ ማን ናት? እሳቱስ ምንድን ነው?',
  },
  {
    id: 'q2', author_id: 'u2', author: 'ሄለን', created_at: ago(12), is_solved: false,
    mezmur_title: 'ሰላም ለኪ', artist: 'እህት ማርታ',
    verse: 'በውስጥም በውጭም በወርቅ የተለበጠች፣\nጽላተ ሙሴን የያዘች ታቦት አንቺ ነሽ።',
    context: '',
  },
  {
    id: 'q3', author_id: 'u3', author: 'ዳዊት', created_at: ago(5), is_solved: false,
    mezmur_title: 'በገናዬ', artist: '',
    verse: 'ዳዊት በበገና ሲያሞግስ ሳኦል ተፈወሰ፣\nአንተም ጌታ ሆይ በቃልህ ነፍሴን አሳርፋት።',
    context: 'የበገናው ድምፅ እና የጌታ ቃል እንዴት ይመሳሰላሉ?',
  },
  {
    id: 'q4', author_id: 'u1', author: 'ሳሙኤል', created_at: ago(2), is_solved: false,
    mezmur_title: 'አቤቱ ማረኝ', artist: 'ዘማሪ ዓለሙ አጋ',
    verse: 'ሰማይን በከዋክብት ያስጌጠ አምላክ፣\nልቤን በንስሐ ያስጌጥልኝ።',
    context: '',
  },
];

export const seedSolutions = [
  {
    id: 's1', qene_id: 'q1', author_id: 'u2', author: 'ሄለን', created_at: ago(26), upvotes_count: 7, is_accepted: true,
    sem: 'ሙሴ በሲና ተራራ ቍጥቋጦ በእሳት ሲቃጠል አየ፤ ቍጥቋጦው ግን አልተቃጠለም።',
    werq: 'ቍጥቋጦዋ ቅድስት ድንግል ማርያም ናት። እሳቱ የመለኮት ምሳሌ ነው፤ ቃል ከእርስዋ ሥጋ ነስቶ ሲወለድ ድንግልናዋ አልተለወጠም።',
    context: 'ዘፀአት 3፥2',
  },
  {
    id: 's2', qene_id: 'q1', author_id: 'u3', author: 'ዳዊት', created_at: ago(20), upvotes_count: 2, is_accepted: false,
    sem: 'ነበልባሉ ቍጥቋጦውን ሳይጎዳ በላዩ ቆየ።',
    werq: 'የእግዚአብሔር መገለጥ ፍጥረትን ሳያጠፋ በፍጥረት ውስጥ ይኖራል።',
    context: '',
  },
  {
    id: 's3', qene_id: 'q2', author_id: 'u3', author: 'ዳዊት', created_at: ago(8), upvotes_count: 3, is_accepted: false,
    sem: 'የቃል ኪዳኑ ታቦት በንጹሕ ወርቅ ከውስጥም ከውጭም ተለብጦ ነበር፤ ጽላቱም በውስጡ ተቀምጧል።',
    werq: 'ድንግል ማርያም በነፍስም በሥጋም የነጻች ናት፤ የሕጉን ሰጪ ክርስቶስን በማኅፀንዋ ተሸከመች።',
    context: 'ዘፀአት 25፥10-11',
  },
];
