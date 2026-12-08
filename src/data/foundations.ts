export const TENSE_CONCEPTS = {
  aspects: ['Đơn (Simple)', 'Tiếp diễn (Continuous)', 'Hoàn thành (Perfect)', 'Hoàn thành tiếp diễn (Perfect Continuous)'],
  timelines: ['Quá khứ (Past)', 'Hiện tại (Present)', 'Tương lai (Future)'],
  symbols: [
    { code: 'S', name: 'Subject — Chủ ngữ', example: 'I, She, The students...' },
    { code: 'V', name: 'Verb — Động từ', example: 'go, study, am/is/are...' },
    { code: 'O', name: 'Object — Tân ngữ', example: 'English, a book, coffee...' },
    { code: 'N', name: 'Noun — Danh từ', example: 'teacher, water, banana...' },
    { code: 'Adj', name: 'Adjective — Tính từ', example: 'beautiful, expensive, happy...' },
    { code: 'Adv', name: 'Adverb — Trạng từ', example: 'always, usually, yesterday...' },
  ],
  sentenceOrderNotes: [
    {
      label: 'Cụm danh từ (Tính từ đứng TRƯỚC Danh từ)',
      wrong: 'girl beautiful',
      right: 'a beautiful girl (một cô gái đẹp)',
    },
    {
      label: 'Câu có Chủ ngữ + Động từ to be + Tính từ',
      wrong: 'Girl beautiful.',
      right: 'The girl is beautiful. (Cô gái đó đẹp.)',
    },
  ],
};

export const INDEFINITE_PRONOUNS = [
  {
    group: 'Chỉ người',
    words: ['someone', 'anyone', 'everyone', 'nobody', 'no one', 'somebody', 'anybody', 'everybody'],
    note: 'Luôn chia động từ ở dạng SỐ ÍT (VD: Someone is playing the piano).',
  },
  {
    group: 'Chỉ vật',
    words: ['something', 'anything', 'everything', 'nothing'],
    note: 'Luôn chia động từ ở dạng SỐ ÍT (VD: Everything is ready).',
  },
  {
    group: 'Chỉ nơi chốn',
    words: ['somewhere', 'anywhere', 'everywhere', 'nowhere'],
    note: 'Dùng làm trạng từ chỉ nơi chốn (VD: Let\'s go somewhere quiet).',
  },
  {
    group: 'Chỉ thời gian',
    words: ['sometime', 'anytime'],
    note: 'Chỉ một lúc nào đó / bất cứ lúc nào (VD: Call me anytime).',
  },
];

export const NOUN_GUIDE = {
  definition:
    'Danh từ (Noun — ký hiệu N) là các từ dùng để chỉ người, sự vật, sự việc, hiện tượng... (VD: banana, chickens, teacher, students, water, milk).',
  countable: {
    singular: 'Số ít: số lượng là 0 hoặc 1 — thường đi với a, an, one (a teacher, an apple, one student).',
    plural: 'Số nhiều: từ 2 trở lên — thường thêm s/es hoặc đổi dạng bất quy tắc (two bananas, students, children).',
  },
  uncountableCategories: [
    {
      title: 'Chất liệu / Thức ăn',
      items: 'water (nước), milk (sữa), bread (bánh mì), rice (gạo/cơm), meat (thịt), sugar (đường)',
    },
    {
      title: 'Khái niệm trừu tượng',
      items: 'advice (lời khuyên), information (thông tin), knowledge (kiến thức), love (tình yêu), time (thời gian)',
    },
    {
      title: 'Hiện tượng tự nhiên',
      items: 'weather (thời tiết), rain (mưa), sunshine (ánh nắng)',
    },
    {
      title: 'Tên các môn học / Lĩnh vực',
      items: 'physics (vật lý), mathematics (toán học), economics (kinh tế học)',
    },
  ],
  quantifiers: [
    { en: 'A piece of advice', vi: 'Một lời khuyên' },
    { en: 'A bottle of water', vi: 'Một chai nước' },
    { en: 'Two slices of bread', vi: 'Hai lát bánh mì' },
  ],
};

export const ADD_SES_RULES = [
  {
    title: '1. Tận cùng bằng -s, -z, -ch, -x, -sh, -ss, -zz → thêm -es',
    examples: ['watch → watches', 'miss → misses', 'buzz → buzzes', 'brush → brushes', 'mix → mixes'],
  },
  {
    title: '2. Tận cùng bằng -o và trước -o là PHỤ ÂM → thêm -es',
    examples: ['go → goes', 'do → does', 'tomato → tomatoes', 'potato → potatoes'],
    note: 'Ngoại lệ hay gặp (từ mượn/viết tắt) chỉ thêm -s: piano → pianos, photo → photos, kilo → kilos.',
  },
  {
    title: '3. Tận cùng bằng -o và trước -o là NGUYÊN ÂM (a, e, i, o, u) → thêm -s',
    examples: ['video → videos', 'studio → studios', 'radio → radios'],
  },
  {
    title: '4. Tận cùng bằng -y và trước -y là PHỤ ÂM → đổi y → i + es',
    examples: ['cry → cries', 'dry → dries', 'study → studies', 'fly → flies', 'copy → copies'],
  },
  {
    title: '5. Tận cùng bằng -y và trước -y là NGUYÊN ÂM → thêm -s',
    examples: ['buy → buys', 'say → says', 'play → plays'],
  },
  {
    title: '6. Danh từ tận cùng bằng -f / -fe → thường đổi thành -ves',
    examples: ['loaf → loaves', 'calf → calves', 'life → lives', 'thief → thieves', 'wife → wives'],
    note: 'Một số ngoại lệ giữ nguyên thêm -s: cliff → cliffs, roof → roofs, handkerchief → handkerchiefs.',
  },
  {
    title: '7. Các trường hợp còn lại → thêm -s',
    examples: ['book → books', 'work → works', 'year → years', 'The boy plays sport / The boys play sport'],
  },
];

export const IRREGULAR_PLURAL_NOUNS = [
  { singular: 'child', plural: 'children', meaning: 'đứa trẻ' },
  { singular: 'woman', plural: 'women', meaning: 'phụ nữ' },
  { singular: 'man', plural: 'men', meaning: 'đàn ông' },
  { singular: 'foot', plural: 'feet', meaning: 'bàn chân' },
  { singular: 'mouse', plural: 'mice', meaning: 'con chuột' },
  { singular: 'goose', plural: 'geese', meaning: 'con ngỗng' },
  { singular: 'cactus', plural: 'cacti', meaning: 'cây xương rồng' },
  { singular: 'analysis', plural: 'analyses', meaning: 'sự phân tích' },
  { singular: 'phenomenon', plural: 'phenomena', meaning: 'hiện tượng' },
  { singular: 'datum', plural: 'data', meaning: 'dữ liệu' },
  { singular: 'wife', plural: 'wives', meaning: 'người vợ' },
];

export const UNCHANGED_PLURAL_NOUNS = [
  { singular: 'sheep', plural: 'sheep', meaning: 'con cừu' },
  { singular: 'fish', plural: 'fish', meaning: 'con cá' },
  { singular: 'deer', plural: 'deer', meaning: 'con hươu / nai' },
  { singular: 'species', plural: 'species', meaning: 'loài (sinh vật)' },
  { singular: 'aircraft', plural: 'aircraft', meaning: 'máy bay / phi cơ' },
];

export const PRONUNCIATION_SES = [
  {
    sound: '/s/',
    color: 'indigo',
    rule: 'Khi từ kết thúc bằng âm vô thanh (thường viết tận cùng là p, pe, k, ke, f, fe, gh (/f/), t, te, th (/θ/)).',
    mnemonic: 'Mẹo nhớ nhanh: "Thời Phong Kiến Phương Tây" (/t/, /p/, /k/, /f/, /θ/)',
    words: [
      { word: 'laughs', ipa: 'UK /lɑːfs/ • US /læfs/', meaning: 'cười' },
      { word: 'hats', ipa: '/hæts/', meaning: 'mũ' },
      { word: 'walks', ipa: '/wɔːks/', meaning: 'đi bộ' },
      { word: 'maps', ipa: '/mæps/', meaning: 'bản đồ' },
      { word: 'months', ipa: '/mʌnθs/', meaning: 'tháng' },
    ],
  },
  {
    sound: '/ɪz/',
    color: 'amber',
    rule: 'Khi từ kết thúc bằng âm gió (thường viết tận cùng là s, se, ce, x, sh, ch, ge, z, ze).',
    mnemonic: 'Mẹo nhớ nhanh: "Sóng Gió Chẳng Sợ Xô Xe" (s, z, sh, ch, x, ge, ce)',
    words: [
      { word: 'kisses', ipa: '/ˈkɪs.ɪz/', meaning: 'hôn' },
      { word: 'prizes', ipa: '/ˈpraɪ.zɪz/', meaning: 'giải thưởng' },
      { word: 'wishes', ipa: '/ˈwɪʃ.ɪz/', meaning: 'mong ước' },
      { word: 'witches', ipa: '/ˈwɪtʃ.ɪz/', meaning: 'phù thủy' },
      { word: 'garages', ipa: 'UK /ˈɡær.ɪdʒ.ɪz/ • US /ɡəˈrɑːʒ.ɪz/', meaning: 'nhà để xe' },
      { word: 'boxes', ipa: 'UK /ˈbɒk.sɪz/ • US /ˈbɑːk.sɪz/', meaning: 'hộp' },
    ],
  },
  {
    sound: '/z/',
    color: 'emerald',
    rule: 'Khi từ kết thúc bằng các nguyên âm và phụ âm hữu thanh còn lại.',
    mnemonic: 'Tất cả các trường hợp không thuộc nhóm /s/ và /ɪz/ → đọc là /z/.',
    words: [
      { word: 'sees', ipa: '/siːz/', meaning: 'nhìn thấy (She sees a sea)' },
      { word: 'ends', ipa: '/endz/', meaning: 'kết thúc' },
      { word: 'bags', ipa: '/bæɡz/', meaning: 'cặp sách' },
      { word: 'calls', ipa: 'UK /kɔːlz/ • US /kɑːlz/', meaning: 'gọi điện thoại' },
      { word: 'dreams', ipa: '/driːmz/', meaning: 'giấc mơ' },
      { word: 'pens', ipa: '/penz/', meaning: 'bút bi' },
      { word: 'belongs', ipa: 'UK /bɪˈlɒŋz/ • US /bɪˈlɑːŋz/', meaning: 'thuộc sở hữu' },
      { word: 'wears', ipa: 'UK /weəz/ • US /werz/', meaning: 'mặc' },
      { word: 'gloves', ipa: '/ɡlʌvz/', meaning: 'găng tay' },
      { word: 'says', ipa: '/sez/', meaning: 'nói' },
      { word: 'breathes', ipa: '/briːðz/', meaning: 'thở' },
    ],
  },
];

export const SUBJECT_CONVERSION_RULES = [
  { questionSubject: 'you', answerSubject: 'I (hoặc we)', example: 'Are you a student? → Yes, I am.' },
  { questionSubject: 'Danh từ số nhiều', answerSubject: 'they', example: 'Do the students work hard? → No, they don\'t.' },
  { questionSubject: 'Danh từ số ít chỉ vật (không chỉ người)', answerSubject: 'it', example: 'Does the train leave at noon? → Yes, it does.' },
  { questionSubject: 'Danh từ chỉ người số ít (nam)', answerSubject: 'he', example: 'Does Jack like hamburgers? → Yes, he does.' },
  { questionSubject: 'Danh từ chỉ người số ít (nữ)', answerSubject: 'she', example: 'Does your mother go by taxi? → Yes, she does.' },
  { questionSubject: 'you and + danh từ chỉ người', answerSubject: 'we', example: 'Are you and Nam ready? → Yes, we are.' },
  { questionSubject: 'he / she / it / we / they', answerSubject: 'Giữ nguyên', example: 'Does he play guitar? → No, he doesn\'t.' },
];

export const FUTURE_COMPARISON = {
  similarity: 'Cả Tương lai đơn (will) và Tương lai gần (be going to) đều diễn tả hành động sẽ xảy ra trong tương lai.',
  rows: [
    {
      aspect: 'Quyết định & Kế hoạch',
      will: 'Quyết định nảy sinh NGAY LÚC NÓI, chưa lên kế hoạch trước.',
      goingTo: 'Kế hoạch, dự định ĐÃ QUYẾT ĐỊNH & LÊN LỊCH SẴN từ trước.',
    },
    {
      aspect: 'Dự đoán tương lai',
      will: 'Dự đoán mang tính CHỦ QUAN (I think, I believe, I doubt, I\'m sure, probably...).',
      goingTo: 'Dự đoán dựa trên BẰNG CHỨNG RÕ RÀNG ngay ở hiện tại (Look at those dark clouds!).',
    },
    {
      aspect: 'Tình huống mẫu (Tom & Bố/Mẹ)',
      will: 'Tom: "Xe con xịt lốp rồi, bố sửa giúp con nhé?" → Bố: "Okay, I will repair it tomorrow." (Bố mới nghe lần đầu và quyết định ngay).',
      goingTo: 'Mẹ: "Anh sửa xe cho Tom nhé?" → Bố: "Yes, I know. He told me. I am going to repair it tomorrow." (Bố đã biết và định sẵn từ trước).',
    },
    {
      aspect: 'Dấu hiệu nhận biết',
      will: 'tomorrow, next day/week/month, someday, soon, as soon as, until, think, believe, promise, perhaps, probably...',
      goingTo: 'Dựa vào ngữ cảnh kế hoạch sẵn (already decided, packed suitcases, bought ingredients...) hoặc bằng chứng trước mắt.',
    },
  ],
};

export const ADD_ED_RULES = [
  {
    title: '1. Động từ kết thúc bằng "-e" → chỉ thêm "-d"',
    examples: [
      'save → saved',
      'hope → hoped',
      'like → liked',
      'dance → danced',
      'love → loved',
      'smile → smiled',
    ],
  },
  {
    title: '2. Động từ 1 âm tiết tận cùng 1 nguyên âm + 1 phụ âm → gấp đôi phụ âm cuối + "-ed"',
    examples: ['stop → stopped', 'plan → planned', 'rob → robbed'],
    note: 'KHÔNG gấp đôi nếu trước đó là 2 nguyên âm (boil → boiled, complain → complained), tận cùng 2 phụ âm (hack → hacked, burn → burned), hoặc tận cùng y/w/x (play → played, bow → bowed, fix → fixed, tax → taxed).',
  },
  {
    title: '3. Động từ tận cùng phụ âm + "-y" → đổi "y" thành "i" + "-ed"',
    examples: ['study → studied', 'cry → cried', 'try → tried', 'reply → replied'],
  },
  {
    title: '4. Động từ tận cùng nguyên âm + "-y" → giữ nguyên "y" + "-ed"',
    examples: ['play → played', 'obey → obeyed', 'stay → stayed'],
    note: 'Ngoại lệ bất quy tắc cần nhớ: pay → paid (không dùng payed), say → said, lay → laid.',
  },
  {
    title: '5. Động từ tận cùng là "-c" → thêm "k" rồi thêm "-ed"',
    examples: ['picnic → picnicked', 'traffic → trafficked'],
  },
  {
    title: '6. Động từ tận cùng là "-l" (Anh-Anh) → gấp đôi "l" + "-ed"',
    examples: ['cancel → cancelled', 'travel → travelled'],
  },
  {
    title: '7. Động từ 2 âm tiết trở lên (1 nguyên âm + 1 phụ âm)',
    examples: [
      'Trọng âm rơi vào âm cuối (gấp đôi): permit /pəˈmɪt/ → permitted, omit → omitted',
      'Trọng âm KHÔNG ở âm cuối (giữ nguyên): listen /ˈlɪsn/ → listened, happen → happened',
    ],
  },
  {
    title: '8. Các động từ có quy tắc còn lại → thêm "-ed" bình thường',
    examples: ['work → worked', 'finish → finished', 'learn → learned'],
    note: 'Động từ bất quy tắc thì tra bảng Động từ bất quy tắc (V2 / V3).',
  },
];

export const PRONUNCIATION_ED = [
  {
    sound: '/ɪd/',
    rule: 'Khi âm cuối của động từ nguyên mẫu là /t/ hoặc /d/ (thường viết tận cùng là t, te, d, de).',
    mnemonic: 'Mẹo nhớ nhanh: "Tiền Đô" (/t/, /d/)',
    examples: ['wanted', 'needed', 'decided', 'started', 'waited', 'painted', 'added', 'visited'],
  },
  {
    sound: '/t/',
    rule: 'Khi âm cuối của động từ nguyên mẫu là âm vô thanh: /k/, /f/, /p/, /θ/, /s/, /ʃ/, /tʃ/ (thường viết tận cùng là k, ke, f, gh, p, pe, th, s, se, ce, x, sh, ch).',
    mnemonic: 'Mẹo nhớ nhanh: "Khi Sang Sông Phải Chờ Thu Phí" (/k/, /s/, /ʃ/, /p/, /tʃ/, /θ/, /f/)',
    examples: ['watched', 'stopped', 'walked', 'laughed', 'helped', 'washed', 'danced', 'fixed', 'kissed'],
  },
  {
    sound: '/d/',
    rule: 'Với tất cả các âm hữu thanh và nguyên âm còn lại.',
    mnemonic: 'Không thuộc /ɪd/ và /t/ → đọc ngay là /d/.',
    examples: ['played', 'cleaned', 'called', 'opened', 'lived', 'loved', 'cried', 'smiled', 'moved'],
  },
];

export const SPECIAL_ED_PRONUNCIATIONS = [
  { word: 'naked (adj)', ipa: '/ˈneɪkɪd/', meaning: 'khỏa thân' },
  { word: 'wicked (adj)', ipa: '/ˈwɪkɪd/', meaning: 'gian trá, độc ác' },
  { word: 'beloved (adj)', ipa: '/bɪˈlʌvɪd/ • /bɪˈlʌvd/', meaning: 'yêu quý' },
  { word: 'sacred (adj)', ipa: '/ˈseɪkrɪd/', meaning: 'thiêng liêng' },
  { word: 'hatred (n)', ipa: '/ˈheɪtrɪd/', meaning: 'sự căm ghét' },
  { word: 'wretched (adj)', ipa: '/ˈretʃɪd/', meaning: 'khốn khổ' },
  { word: 'rugged (adj)', ipa: '/ˈrʌɡɪd/', meaning: 'lởm chởm, gồ ghề' },
  { word: 'ragged (adj)', ipa: '/ˈræɡɪd/', meaning: 'rách rưới, tả tơi' },
  { word: 'dogged (adj)', ipa: '/ˈdɒɡɪd/', meaning: 'kiên cường, bền bỉ' },
  { word: 'aged (adj)', ipa: '/ˈeɪdʒɪd/', meaning: 'lớn tuổi, cao tuổi' },
  { word: 'blessed (adj)', ipa: '/ˈblesɪd/', meaning: 'may mắn, được ban phước' },
  { word: 'blessed (v)', ipa: '/blest/', meaning: 'ban phước lành (quá khứ)' },
  { word: 'cursed (adj)', ipa: '/ˈkɜːsɪd/', meaning: 'đáng ghét, bị nguyền rủa' },
  { word: 'cursed (v)', ipa: '/kɜːst/', meaning: 'nguyền rủa (quá khứ)' },
  { word: 'crabbed (adj)', ipa: '/ˈkræbɪd/', meaning: 'chữ nhỏ, khó đọc' },
  { word: 'crabbed (v)', ipa: '/kræbd/', meaning: 'gắt gỏng, cáu kỉnh' },
  { word: 'crooked (adj)', ipa: '/ˈkrʊkɪd/', meaning: 'xoắn, quanh co, cong queo' },
  { word: 'crooked (v)', ipa: '/krʊkt/', meaning: 'uốn cong / lừa đảo' },
  { word: 'used (adj)', ipa: '/juːst/', meaning: 'quen với (be used to)' },
  { word: 'used (v)', ipa: '/juːzd/', meaning: 'đã sử dụng' },
];

