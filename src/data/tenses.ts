import { TenseInfo } from '../types';

export const CORE_TENSE_IDS = [
  'present-simple',
  'past-simple',
  'future-simple',
  'near-future',
  'present-continuous',
  'present-perfect',
];

export const ALL_TENSES: TenseInfo[] = [
  // ===================== 1. HIỆN TẠI ĐƠN (CORE) =====================
  {
    id: 'present-simple',
    group: 'present',
    isCore: true,
    nameEn: 'Present Simple',
    nameVi: 'Hiện tại đơn',
    shortDesc: 'Diễn tả thói quen/hành động lặp đi lặp lại ở hiện tại, chân lý, lịch trình cố định.',
    definition:
      'Thì Hiện tại đơn (Present Simple) được dùng để diễn tả một thói quen, hành động lặp đi lặp lại trong hiện tại, sự thật hiển nhiên / chân lý, lịch trình cố định và mệnh đề If của câu điều kiện loại I.',
    formulas: {
      affirmative: 'S + V(s/es)/V-inf + O  |  S + am/is/are + N/Adj',
      negative: 'S + do/does + not + V-inf  |  S + am/is/are + not + N/Adj',
      question: 'Do/Does + S + V-inf?  |  Am/Is/Are + S + N/Adj?',
      toBeNote:
        'Lưu ý: Không dùng "to be" đi cùng động từ thường ở dạng nguyên mẫu (Sai: I am go to school → Đúng: I go to school).',
    },
    detailedFormulas: [
      {
        kind: 'Khẳng định (+)',
        toBeFormula: 'S + am / is / are + N / Adj / O',
        toBeNotes: [
          'I + am',
          'He / She / It / Danh từ số ít / Danh từ không đếm được + is',
          'You / We / They / Danh từ số nhiều + are',
        ],
        toBeExamples: [
          { en: 'I am an engineer.', vi: 'Tôi là một kỹ sư.' },
          { en: 'He is a lecturer.', vi: 'Ông ấy là một giảng viên.' },
          { en: 'The car is expensive. / Cars are expensive.', vi: 'Chiếc ô tô này đắt tiền. / Những chiếc ô tô đắt tiền.' },
          { en: 'They are students.', vi: 'Họ là sinh viên.' },
        ],
        verbFormula: 'S + V(nguyên thể) / V(s/es) + O',
        verbNotes: [
          'I / We / You / They / Danh từ số nhiều + V(nguyên thể)',
          'He / She / It / Danh từ số ít / Danh từ không đếm được + V(s/es)',
          'Đặc biệt: "have" đi với chủ ngữ số ít đổi thành "has".',
        ],
        verbExamples: [
          { en: 'I go to school on foot.', vi: 'Tôi đi bộ đến trường.' },
          { en: 'She does yoga every evening.', vi: 'Cô ấy tập yoga mỗi tối.' },
          { en: 'The Sun sets in the West.', vi: 'Mặt trời lặn ở hướng Tây.' },
        ],
        warningNote:
          'Tránh dịch từng chữ kiểu Việt-Anh: "I am to school on foot" là SAI (vì am = là/thì). Hành động phải dùng động từ thường: "I go to school on foot".',
      },
      {
        kind: 'Phủ định (-)',
        toBeFormula: 'S + am / is / are + not + N / Adj',
        toBeNotes: ['Viết tắt: is not = isn\'t | are not = aren\'t (am not không viết tắt).'],
        toBeExamples: [
          { en: 'I am not an engineer.', vi: 'Tôi không phải là một kỹ sư.' },
          { en: 'He is not (isn\'t) a lecturer.', vi: 'Ông ấy không phải là một giảng viên.' },
          { en: 'The car is not expensive.', vi: 'Chiếc ô tô không đắt tiền.' },
          { en: 'They are not (aren\'t) students.', vi: 'Họ không phải là sinh viên.' },
        ],
        verbFormula: 'S + do / does + not + V(nguyên thể)',
        verbNotes: [
          'I / You / We / They / Danh từ số nhiều + do not (don\'t)',
          'He / She / It / Danh từ số ít / Danh từ không đếm được + does not (doesn\'t)',
          'Trợ động từ "do/does" KHÔNG dịch nghĩa, còn động từ chính "do" nghĩa là làm/tập (VD: I don\'t do my homework).',
        ],
        verbExamples: [
          { en: 'I do not (don\'t) often go to school on foot.', vi: 'Tôi không thường đi bộ đến trường.' },
          { en: 'I don\'t do yoga every evening.', vi: 'Tôi không tập yoga mỗi tối.' },
          { en: 'The Sun does not (doesn\'t) set in the South.', vi: 'Mặt trời không lặn ở hướng Nam.' },
        ],
        warningNote:
          'Lỗi rất hay gặp: Đã có "doesn\'t" thì động từ chính KHÔNG thêm s/es! Sai: She doesn\'t likes chocolate. → Đúng: She doesn\'t like chocolate.',
      },
      {
        kind: 'Nghi vấn Yes/No (?)',
        toBeFormula: 'Am / Is / Are (not) + S + N / Adj?',
        toBeNotes: ['Trả lời: Yes, S + am/is/are. | No, S + am not / isn\'t / aren\'t.'],
        toBeExamples: [
          { en: 'Are you an engineer? — Yes, I am. / No, I am not.', vi: 'Bạn có phải kỹ sư không? — Đúng vậy / Không phải.' },
          { en: 'Is she a teacher?', vi: 'Cô ấy có phải là giáo viên không?' },
        ],
        verbFormula: 'Do / Does (not) + S + V(nguyên thể)?',
        verbNotes: ['Trả lời: Yes, S + do/does. | No, S + don\'t/doesn\'t.'],
        verbExamples: [
          { en: 'Does your mother go to work by taxi? — Yes, she does. / No, she doesn\'t.', vi: 'Mẹ bạn đi làm bằng taxi phải không?' },
          { en: 'Do you miss me?', vi: 'Bạn có nhớ tôi không?' },
        ],
      },
      {
        kind: 'Nghi vấn Wh- (?)',
        toBeFormula: 'Wh- + am / is / are (not) + S + N / Adj?',
        toBeNotes: ['Từ để hỏi: what, why, where, when, who, whom, whose, how.'],
        toBeExamples: [
          { en: 'Where are you from?', vi: 'Bạn đến từ đâu?' },
          { en: 'Who are they?', vi: 'Họ là ai?' },
        ],
        verbFormula: 'Wh- + do / does (not) + S + V(nguyên thể)?',
        verbNotes: ['Câu trả lời chia lại theo dạng khẳng định: S + V(nguyên mẫu / s / es) + O.'],
        verbExamples: [
          { en: 'Where do you come from?', vi: 'Bạn đến từ đâu?' },
          { en: 'What do you do?', vi: 'Bạn làm nghề gì?' },
        ],
      },
    ],
    usages: [
      'Diễn tả một thói quen hoặc hành động lặp đi lặp lại trong hiện tại.',
      'Diễn tả một chân lý, sự thật hiển nhiên không đổi.',
      'Nói về một lịch trình có sẵn, chương trình, thời gian biểu cố định (tàu, máy bay, giờ học...).',
      'Sử dụng trong mệnh đề If của câu điều kiện loại I.',
    ],
    analyzedUsages: [
      {
        title: 'Chức năng 1: Thói quen hoặc hành động lặp đi lặp lại ở hiện tại',
        exampleQuestion: 'I usually (get) _____ up at 6 a.m.',
        options: ['A. get', 'B. am getting', 'C. will get'],
        correctAnswer: 'A. get',
        analysis: 'Có từ tín hiệu "usually" chỉ thói quen thường xảy ra → dùng Hiện tại đơn. Loại B và C → Chọn A. get.',
      },
      {
        title: 'Chức năng 2: Chân lý, sự thật hiển nhiên',
        exampleQuestion: 'The Earth (move) _____ around the Sun.',
        options: ['A. moved', 'B. moves', 'C. will move'],
        correctAnswer: 'B. moves',
        analysis: 'Trái Đất luôn quay quanh Mặt Trời là sự thật hiển nhiên không thay đổi. "The Earth" là số ít → Chọn B. moves.',
      },
      {
        title: 'Chức năng 3: Lịch trình có sẵn, thời gian biểu cố định',
        exampleQuestion: 'The plane (land) _____ at 10 a.m. tomorrow.',
        options: ['A. will land', 'B. landed', 'C. lands'],
        correctAnswer: 'C. lands',
        analysis: 'Tuy có "tomorrow", nhưng giờ hạ cánh máy bay là lịch trình cố định đã ấn định → dùng Hiện tại đơn → Chọn C. lands.',
      },
      {
        title: 'Chức năng 4: Dùng trong mệnh đề If của câu điều kiện loại I',
        exampleQuestion: 'If I (pass) _____ this exam, my parents will take me to London.',
        options: ['A. pass', 'B. passed', 'C. will pass'],
        correctAnswer: 'A. pass',
        analysis: 'Câu điều kiện loại I có công thức: If + Hiện tại đơn, S + will + V-inf → Chọn A. pass.',
      },
    ],
    signalWords: [
      'always',
      'constantly',
      'usually',
      'frequently',
      'often',
      'occasionally',
      'sometimes',
      'seldom',
      'rarely',
      'never',
      'every day/week/month',
      'today',
    ],
    signalDetails: [
      { word: 'always', ipa: '/ˈɔːl.weɪz/', meaning: 'luôn luôn' },
      { word: 'constantly', ipa: '/ˈkɑːn.stənt.li/', meaning: 'liên tục' },
      { word: 'usually', ipa: '/ˈjuː.ʒu.ə.li/', meaning: 'thường xuyên' },
      { word: 'frequently', ipa: '/ˈfriː.kwənt.li/', meaning: 'thường xuyên' },
      { word: 'often', ipa: '/ˈɒf.ən/', meaning: 'thường' },
      { word: 'occasionally', ipa: '/əˈkeɪ.ʒən.əl.i/', meaning: 'thỉnh thoảng' },
      { word: 'sometimes', ipa: '/ˈsʌm.taɪmz/', meaning: 'thỉnh thoảng' },
      { word: 'seldom', ipa: '/ˈsel.dəm/', meaning: 'hiếm khi' },
      { word: 'rarely', ipa: '/ˈrer.li/', meaning: 'ít khi' },
      { word: 'never', ipa: '/ˈnev.ər/', meaning: 'không bao giờ' },
    ],
    examples: [
      { en: 'Today is a beautiful day.', vi: 'Hôm nay là một ngày thật đẹp.' },
      { en: 'I am always happy.', vi: 'Tôi luôn luôn vui vẻ. (Trạng từ tần suất đứng SAU "to be")' },
      { en: 'I often read books at break time.', vi: 'Tôi thường đọc sách vào giờ giải lao. (Đứng TRƯỚC động từ thường)' },
      { en: 'I don\'t often read books at break time.', vi: 'Tôi không thường đọc sách vào giờ giải lao. (Đứng SAU trợ động từ don\'t)' },
    ],
    dialogue: [
      { speaker: 'A', en: 'Do you get up early?', vi: 'Bạn có dậy sớm không?' },
      { speaker: 'B', en: 'Yes, I do. I often get up early to jog in the park.', vi: 'Đúng vậy. Tôi thường dậy sớm để chạy bộ trong công viên.' },
      { speaker: 'A', en: 'How long do you usually jog?', vi: 'Bạn thường chạy bộ bao lâu?' },
      { speaker: 'B', en: 'I usually jog for about an hour.', vi: 'Tôi thường chạy bộ khoảng 1 giờ.' },
      { speaker: 'A', en: 'Who do you jog with?', vi: 'Bạn chạy bộ cùng ai?' },
      { speaker: 'B', en: 'I jog alone.', vi: 'Tôi chạy bộ một mình.' },
      { speaker: 'A', en: 'What do you usually do after jogging?', vi: 'Bạn thường làm gì sau khi chạy bộ?' },
      { speaker: 'B', en: 'I usually take a shower, have breakfast and then go to work.', vi: 'Tôi thường tắm rồi ăn sáng sau đó đi làm.' },
    ],
    tips: [
      'Vị trí trạng từ tần suất: Luôn đứng SAU động từ "to be" (I am always happy) và trợ động từ do/does (They don\'t always do homework), nhưng đứng TRƯỚC động từ thường (I often read books).',
      'Phân biệt: "it" (nó) — "it\'s" (= it is) — "its" (của nó).',
      'Xem thêm tab "Nền tảng & Phát âm s/es" để ôn quy tắc thêm -s/-es, 3 cách phát âm /s/, /ɪz/, /z/ và quy tắc đổi chủ ngữ câu hỏi → câu trả lời.',
    ],
    linkedExerciseIds: [
      '22222222-2222-4222-8222-222222222201',
      '22222222-2222-4222-8222-222222222202',
      '22222222-2222-4222-8222-222222222203',
    ],
  },

  // ===================== 2. QUÁ KHỨ ĐƠN (CORE) =====================
  {
    id: 'past-simple',
    group: 'past',
    isCore: true,
    nameEn: 'Past Simple',
    nameVi: 'Quá khứ đơn',
    shortDesc: 'Hành động đã xảy ra và chấm dứt hoàn toàn trong quá khứ, chuỗi hành động quá khứ.',
    definition:
      'Thì Quá khứ đơn (Past Simple) diễn tả hành động đã xảy ra và kết thúc hoàn toàn trong quá khứ, chuỗi hành động nối tiếp trong quá khứ, hành động xen vào hành động đang diễn ra, và dùng trong mệnh đề If câu điều kiện loại II.',
    formulas: {
      affirmative: 'S + V2/ed + O  |  S + was/were + N/Adj',
      negative: 'S + did not (didn\'t) + V-inf  |  S + was/were + not + N/Adj',
      question: 'Did + S + V-inf?  |  Was/Were + S + N/Adj?',
      toBeNote: 'I / He / She / It / Danh từ số ít / Không đếm được + was | We / You / They / Danh từ số nhiều + were.',
    },
    detailedFormulas: [
      {
        kind: 'Khẳng định (+)',
        toBeFormula: 'S + was / were + N / Adj',
        toBeNotes: [
          'I / He / She / It / Danh từ số ít / Danh từ không đếm được + was',
          'We / You / They / Danh từ số nhiều + were',
        ],
        toBeExamples: [
          {
            en: 'Ms. Hoa was very happy when her husband bought her a bouquet yesterday.',
            vi: 'Cô Hoa đã rất hạnh phúc khi chồng cô mua tặng cô một bó hoa vào hôm qua.',
          },
          {
            en: 'They were in Bangkok on their summer holiday 3 years ago.',
            vi: 'Họ ở Băng Cốc vào kỳ nghỉ hè 3 năm trước.',
          },
        ],
        verbFormula: 'S + V-ed / V2 + O',
        verbNotes: [
          'Động từ có quy tắc: thêm "-ed" (worked, visited, stopped).',
          'Động từ bất quy tắc: dùng cột V2 (go → went, meet → met, buy → bought).',
        ],
        verbExamples: [
          { en: 'We went to Japan last week.', vi: 'Tuần trước chúng tôi đã đến Nhật Bản.' },
          {
            en: 'I met my old friend at the shopping mall yesterday.',
            vi: 'Tôi đã gặp người bạn cũ của mình trong trung tâm mua sắm ngày hôm qua.',
          },
        ],
      },
      {
        kind: 'Phủ định (-)',
        toBeFormula: 'S + was / were + not + N / Adj',
        toBeNotes: ['Viết tắt: was not = wasn\'t | were not = weren\'t.'],
        toBeExamples: [
          {
            en: 'She wasn\'t very happy last night because of her son\'s bad behavior.',
            vi: 'Tối qua cô ấy không vui vì cách cư xử không tốt của con trai.',
          },
          { en: 'It was not (wasn\'t) rainy yesterday.', vi: 'Hôm qua trời đã không mưa.' },
        ],
        verbFormula: 'S + did not (didn\'t) + V(nguyên thể)',
        verbNotes: ['Lưu ý: Sau "did not / didn\'t" động từ PHẢI trở về nguyên thể (không chia V2/ed).'],
        verbExamples: [
          { en: 'He didn\'t go to work last week.', vi: 'Tuần trước cậu ta đã không đi làm.' },
          {
            en: 'We didn\'t get any phone calls from the HR department yesterday.',
            vi: 'Hôm qua chúng tôi không nhận được cuộc gọi nào từ phòng nhân sự cả.',
          },
        ],
      },
      {
        kind: 'Nghi vấn Yes/No (?)',
        toBeFormula: 'Was / Were + S + N / Adj?',
        toBeNotes: ['Trả lời: Yes, S + was/were. | No, S + wasn\'t/weren\'t.'],
        toBeExamples: [
          {
            en: 'Was Neil Armstrong the first person to step on the Moon? — Yes, he was.',
            vi: 'Có phải Neil Armstrong là người đầu tiên đặt chân lên Mặt Trăng không?',
          },
          {
            en: 'Were you at school yesterday? — Yes, I was. / No, I was not.',
            vi: 'Hôm qua con có đi học không?',
          },
        ],
        verbFormula: 'Did + S + V(nguyên thể)?',
        verbNotes: ['Trả lời: Yes, S + did. | No, S + didn\'t.'],
        verbExamples: [
          {
            en: 'Did you visit President Ho Chi Minh Mausoleum with your class last weekend? — Yes, I did.',
            vi: 'Bạn có đi thăm lăng Bác với lớp cuối tuần trước không?',
          },
          {
            en: 'Did he oversleep yesterday? — Yes, he did. / No, he didn\'t.',
            vi: 'Có phải hôm qua cậu ấy ngủ quên không?',
          },
        ],
      },
    ],
    usages: [
      'Diễn tả một hành động xảy ra và hoàn tất trong quá khứ.',
      'Diễn tả chuỗi các hành động xảy ra liên tiếp trong quá khứ.',
      'Diễn tả một hành động ngắn xen vào một hành động đang diễn ra trong quá khứ.',
      'Dùng trong mệnh đề If của câu điều kiện loại II (riêng "to be" dùng "were" cho mọi ngôi).',
    ],
    analyzedUsages: [
      {
        title: 'Chức năng 1: Hành động xảy ra và hoàn tất trong quá khứ',
        exampleQuestion: 'I (see) _____ Tam in the park last Sunday.',
        options: ['A. saw', 'B. see', 'C. will see'],
        correctAnswer: 'A. saw',
        analysis: 'Có từ tín hiệu "last Sunday" (hành động đã kết thúc trong quá khứ) → Chọn A. saw.',
      },
      {
        title: 'Chức năng 2: Chuỗi hành động xảy ra liên tiếp trong quá khứ',
        exampleQuestion: 'She (come) _____ to class, (open) _____ the notebook and (start) _____ to take notes.',
        options: [
          'A. comes, opened, will start',
          'B. came, opened, started',
          'C. comes, opens, starts',
        ],
        correctAnswer: 'B. came, opened, started',
        analysis: 'Một chuỗi hành động liên tiếp đều đã kết thúc trong quá khứ → chia đồng loạt Quá khứ đơn → Chọn B.',
      },
      {
        title: 'Chức năng 3: Hành động xen vào hành động đang diễn ra trong quá khứ',
        exampleQuestion: 'When I was sleeping, the phone suddenly (ring) _____.',
        options: ['A. rings', 'B. will ring', 'C. rang'],
        correctAnswer: 'C. rang',
        analysis: 'Hành động đang diễn ra (was sleeping) bị hành động ngắn xen vào → hành động xen vào chia Quá khứ đơn → Chọn C. rang.',
      },
      {
        title: 'Chức năng 4: Dùng trong câu điều kiện loại II',
        exampleQuestion: 'If I (have) _____ a wealthy husband, I would travel around the world.',
        options: ['A. had', 'B. have', 'C. had had'],
        correctAnswer: 'A. had',
        analysis: 'Câu điều kiện loại II (không có thực ở hiện tại): If + S + V2/ed (to be dùng "were"), S + would + V-inf → Chọn A. had.',
      },
    ],
    signalWords: [
      'yesterday',
      'last night / last week / last month / last year',
      '... ago (two hours ago, two weeks ago)',
      'in + năm quá khứ (in 2020)',
      'when I was young',
    ],
    examples: [
      { en: 'Yesterday, I went to the restaurant with a client.', vi: 'Hôm qua tôi đã đi ăn nhà hàng với một khách hàng.' },
      { en: 'She did not go to school yesterday.', vi: 'Hôm qua cô ấy đã không đi học.' },
      { en: 'What did you do last night? — I did my homework.', vi: 'Tối qua bạn đã làm gì? — Tôi đã làm bài tập về nhà.' },
    ],
    tips: [
      'Trong câu phủ định và nghi vấn đã có "did", động từ chính PHẢI về nguyên mẫu (didn\'t go — KHÔNG viết didn\'t went).',
      'Ôn thêm cột V2 trong tab "Động từ bất quy tắc" để chia thật nhanh.',
    ],
    linkedExerciseIds: [
      '22222222-2222-4222-8222-222222222204',
      '22222222-2222-4222-8222-222222222206',
      '22222222-2222-4222-8222-222222222207',
    ],
  },

  // ===================== 3. TƯƠNG LAI ĐƠN (CORE) =====================
  {
    id: 'future-simple',
    group: 'future',
    isCore: true,
    nameEn: 'Future Simple (will)',
    nameVi: 'Tương lai đơn',
    shortDesc: 'Quyết định ngay tại thời điểm nói, lời yêu cầu/đề nghị/mời, lời hứa, dự đoán chủ quan.',
    definition:
      'Thì Tương lai đơn (will + V-inf) dùng cho quyết định nảy sinh ngay lúc nói (không lên kế hoạch trước), dự đoán mang tính chủ quan, lời hứa hẹn, lời yêu cầu hoặc đề nghị.',
    formulas: {
      affirmative: 'S + will (\'ll) + V-inf  |  S + will + be + N/Adj',
      negative: 'S + will not (won\'t) + V-inf  |  S + won\'t + be + N/Adj',
      question: 'Will + S + V-inf?  |  Will + S + be + N/Adj?',
    },
    detailedFormulas: [
      {
        kind: 'Khẳng định (+)',
        toBeFormula: 'S + will + be + N / Adj',
        toBeNotes: ['Viết tắt: will = \'ll (She\'ll, I\'ll, You\'ll...).'],
        toBeExamples: [
          { en: 'She\'ll be fine.', vi: 'Cô ấy sẽ ổn thôi.' },
          { en: 'You will be mine soon.', vi: 'Anh sẽ sớm thuộc về em thôi.' },
        ],
        verbFormula: 'S + will + V(nguyên thể)',
        verbNotes: ['Dùng "will" giống nhau cho tất cả các ngôi chủ ngữ.'],
        verbExamples: [
          { en: 'I will always love you.', vi: 'Em sẽ luôn luôn yêu anh.' },
          { en: 'No worries, I will take care of the children for you.', vi: 'Đừng lo, em sẽ chăm sóc bọn trẻ giúp chị.' },
        ],
      },
      {
        kind: 'Phủ định (-)',
        toBeFormula: 'S + will not (won\'t) + be + N / Adj',
        toBeNotes: ['Viết tắt: will not = won\'t.'],
        toBeExamples: [
          {
            en: 'She won\'t be happy if she cannot pass the entrance exam tomorrow.',
            vi: 'Cô ấy sẽ không vui nếu ngày mai không vượt qua kỳ thi đầu vào.',
          },
          { en: 'We won\'t be friends anymore.', vi: 'Chúng ta sẽ không tiếp tục làm bạn nữa.' },
        ],
        verbFormula: 'S + will not (won\'t) + V(nguyên thể)',
        verbExamples: [
          { en: 'I won\'t bring champagne to the party tonight.', vi: 'Tớ sẽ không mang rượu sâm-panh đến bữa tiệc tối nay đâu.' },
          { en: 'I won\'t tell her the truth.', vi: 'Tôi sẽ không nói với cô ấy sự thật.' },
        ],
      },
      {
        kind: 'Nghi vấn Yes/No (?)',
        toBeFormula: 'Will + S + be + ...?',
        toBeNotes: ['Trả lời: Yes, S + will. | No, S + won\'t.'],
        toBeExamples: [
          { en: 'Will you be home tomorrow morning? — No, I won\'t.', vi: 'Sáng mai anh có ở nhà không? — Không.' },
          { en: 'Will he be the last person to leave the classroom? — Yes, he will.', vi: 'Cậu ấy sẽ là người cuối cùng rời lớp đúng không?' },
        ],
        verbFormula: 'Will + S + V(nguyên thể)?',
        verbNotes: ['Trả lời: Yes, S + will. | No, S + won\'t.'],
        verbExamples: [
          { en: 'Will you come back? — Yes, I will.', vi: 'Anh có quay lại không? — Có, anh sẽ quay lại.' },
          { en: 'Will he go to the post office to take the parcel for you? — No, he won\'t.', vi: 'Cậu ấy sẽ ra bưu điện lấy bưu kiện giúp em chứ?' },
        ],
      },
    ],
    usages: [
      'Diễn tả một quyết định ngay tại thời điểm nói (không dự định trước).',
      'Đưa ra lời yêu cầu, đề nghị, lời mời (Will you...?).',
      'Dùng cho lời hứa hẹn (I promise I will...).',
      'Dự đoán mang tính chủ quan không có bằng chứng cụ thể (I think, I believe, probably, perhaps).',
    ],
    analyzedUsages: [
      {
        title: 'Chức năng 1: Quyết định tại thời điểm nói',
        exampleQuestion: 'I miss my mom. I (drop) _____ by her house on the way to work tomorrow.',
        options: ['A. drop', 'B. dropped', 'C. will drop'],
        correctAnswer: 'C. will drop',
        analysis: 'Chợt nhớ mẹ nên quyết định ngay lúc nói sẽ ghé thăm vào ngày mai (không phải dự định từ trước) → Tương lai đơn → Chọn C. will drop.',
      },
      {
        title: 'Chức năng 2: Lời yêu cầu, đề nghị, lời mời',
        exampleQuestion: '_____ you (open) _____ the door for me please?',
        options: ['A. Do ... open', 'B. Did ... open', 'C. Will ... open'],
        correctAnswer: 'C. Will ... open',
        analysis: 'Đưa ra lời đề nghị/yêu cầu lịch sự ai đó làm gì → Tương lai đơn → Chọn C. Will ... open.',
      },
      {
        title: 'Chức năng 3: Lời hứa hẹn',
        exampleQuestion: 'I promise I (take) _____ you to the water park when I\'m not occupied.',
        options: ['A. will take', 'B. take', 'C. not use'],
        correctAnswer: 'A. will take',
        analysis: 'Có động từ "promise" (lời hứa) → chia Tương lai đơn → Chọn A. will take.',
      },
    ],
    signalWords: [
      'tomorrow',
      'in + thời gian (in 2 minutes)',
      'next day/week/month/year',
      'someday / soon / as soon as',
      'think / believe / suppose',
      'perhaps / probably',
      'promise',
    ],
    examples: [
      { en: 'Ring! Ring! I will check who rang the doorbell.', vi: 'Reng! Reng! Để tôi ra xem ai bấm chuông. (Quyết định tức thời)' },
      { en: 'I promise I will transfer the money to your bank account soon.', vi: 'Tôi hứa tôi sẽ chuyển khoản sớm cho bạn.' },
      { en: 'I think humans will explore Mars in the future.', vi: 'Tôi nghĩ con người sẽ khám phá sao Hỏa trong tương lai.' },
    ],
    tips: [
      'So sánh nhanh: Dùng "will" khi mới quyết định lúc nói hoặc dự đoán chủ quan (I think, I doubt, I\'m sure); dùng "be going to" khi đã lên kế hoạch sẵn hoặc có bằng chứng thực tế ngay trước mắt.',
    ],
    linkedExerciseIds: ['22222222-2222-4222-8222-222222222205'],
  },

  // ===================== 4. TƯƠNG LAI GẦN (CORE) =====================
  {
    id: 'near-future',
    group: 'future',
    isCore: true,
    nameEn: 'Near Future (be going to)',
    nameVi: 'Tương lai gần',
    shortDesc: 'Kế hoạch, dự định đã sắp xếp từ trước hoặc dự đoán có bằng chứng rõ ràng ở hiện tại.',
    definition:
      'Thì Tương lai gần (be going to + V-inf) diễn tả kế hoạch/dự định đã được quyết định trước thời điểm nói, hoặc lời dự đoán dựa trên bằng chứng/dấu hiệu nhìn thấy ở hiện tại.',
    formulas: {
      affirmative: 'S + am/is/are + going to + V(nguyên thể)',
      negative: 'S + am/is/are + not + going to + V(nguyên thể)',
      question: 'Am/Is/Are + S + going to + V(nguyên thể)?',
      toBeNote: 'I + am | He/She/It/Số ít/Không đếm được + is | You/We/They/Số nhiều + are.',
    },
    detailedFormulas: [
      {
        kind: 'Khẳng định (+)',
        verbFormula: 'S + am / is / are + going to + V(nguyên thể)',
        verbNotes: [
          'I + am going to + V-inf',
          'He / She / It / Danh từ số ít / Không đếm được + is going to + V-inf',
          'We / You / They / Danh từ số nhiều + are going to + V-inf',
        ],
        verbExamples: [
          { en: 'The sky is very dark. It is going to rain.', vi: 'Trời đang rất tối. Trời chuẩn bị mưa rồi.' },
          { en: 'I am going to see a film at the cinema tonight.', vi: 'Tôi dự định sẽ đi xem phim ở rạp tối nay.' },
        ],
      },
      {
        kind: 'Phủ định (-)',
        verbFormula: 'S + am / is / are + not + going to + V(nguyên thể)',
        verbNotes: ['Viết tắt: is not = isn\'t | are not = aren\'t | am not KHÔNG có dạng viết tắt.'],
        verbExamples: [
          { en: 'I am not going to attend the class tomorrow because I\'m very tired.', vi: 'Ngày mai tôi sẽ không dự lớp vì tôi rất mệt.' },
          { en: 'She isn\'t going to sell her house because she has enough money now.', vi: 'Cô ấy sẽ không bán nhà nữa vì bây giờ cô ấy có đủ tiền rồi.' },
        ],
      },
      {
        kind: 'Nghi vấn Yes/No (?)',
        verbFormula: 'Am / Is / Are + S + going to + V(nguyên thể)?',
        verbNotes: ['Trả lời: Yes, S + am/is/are. | No, S + am not / isn\'t / aren\'t.'],
        verbExamples: [
          { en: 'Are you going to fly to America this weekend? — Yes, I am. / No, I\'m not.', vi: 'Cuối tuần này bạn sẽ bay sang Mỹ à?' },
        ],
      },
      {
        kind: 'Nghi vấn Wh- (?)',
        verbFormula: 'Wh- + am / is / are + S + going to + V(nguyên thể)?',
        verbExamples: [
          { en: 'Where are you going to spend your holiday?', vi: 'Kỳ nghỉ này bạn định đi đâu?' },
        ],
      },
    ],
    usages: [
      'Diễn tả một kế hoạch, dự định đã được lên lịch/quyết định từ trước.',
      'Diễn tả lời dự đoán có căn cứ/bằng chứng rõ ràng ngay ở hiện tại.',
    ],
    analyzedUsages: [
      {
        title: 'Chức năng 1: Kế hoạch, dự định đã sắp xếp từ trước',
        exampleQuestion: 'He _____ (get) married this year.',
        options: ['A. is going to get', 'B. will get'],
        correctAnswer: 'A. is going to get',
        analysis: 'Kết hôn là kế hoạch lớn được lên lịch và chuẩn bị kỹ từ trước → dùng Tương lai gần → Chọn A. is going to get.',
      },
      {
        title: 'Chức năng 2: Dự đoán dựa vào bằng chứng ở hiện tại',
        exampleQuestion: 'Look at those dark clouds! It _____ (rain).',
        options: ['A. will rain', 'B. is going to rain'],
        correctAnswer: 'B. is going to rain',
        analysis: 'Có bằng chứng rõ ràng ở hiện tại ("Look at those dark clouds!") → dùng Tương lai gần → Chọn B. is going to rain.',
      },
    ],
    signalWords: [
      'Ngữ cảnh kế hoạch (already decided, plans, packed suitcases...)',
      'Bằng chứng ở hiện tại (Look at those dark clouds!, Look at that boy...)',
      'tonight / tomorrow / this weekend (kèm dự định)',
    ],
    examples: [
      { en: 'Their suitcases are packed. They are going to go on holiday.', vi: 'Va-li đã xếp xong. Họ sắp đi nghỉ mát rồi.' },
      { en: 'He is buying some butter and eggs because he is going to make a cake later.', vi: 'Anh ấy đang mua bơ và trứng vì lát nữa anh ấy định làm bánh.' },
      { en: 'Look at that boy at the top of that tree! He is going to fall.', vi: 'Nhìn cậu bé trên ngọn cây kia kìa! Cậu ấy sắp ngã rồi.' },
    ],
    dialogue: [
      {
        speaker: 'Tom (Tình huống 1 — dùng WILL)',
        en: 'My bicycle has a flat tyre. Can you repair it for me? — Father: Okay, I will repair it tomorrow.',
        vi: 'Bố mới biết lúc này và quyết định ngay tại lúc nói → dùng "will repair".',
      },
      {
        speaker: 'Mother (Tình huống 2 — dùng BE GOING TO)',
        en: 'Can you repair Tom\'s bicycle? — Father: Yes, I know. He told me. I am going to repair it tomorrow.',
        vi: 'Bố đã biết và quyết định/lên kế hoạch từ trước rồi → dùng "am going to repair".',
      },
    ],
    tips: [
      'Tương lai gần không có 1 từ khóa cố định duy nhất — hãy đọc ngữ cảnh xem có "kế hoạch chuẩn bị sẵn" hay "bằng chứng ngay trước mắt" không!',
      'Xem bảng so sánh đầy đủ giữa Tương lai đơn & Tương lai gần ở tab "Nền tảng & Phát âm s/es".',
    ],
    linkedExerciseIds: ['22222222-2222-4222-8222-222222222205'],
  },

  // ===================== 5. HIỆN TẠI TIẾP DIỄN (CORE) =====================
  {
    id: 'present-continuous',
    group: 'present',
    isCore: true,
    nameEn: 'Present Continuous',
    nameVi: 'Hiện tại tiếp diễn',
    shortDesc: 'Hành động đang diễn ra ngay lúc nói, xung quanh hiện tại hoặc kế hoạch gần đã chắc chắn.',
    definition:
      'Thì Hiện tại tiếp diễn (am/is/are + V-ing) diễn tả hành động đang xảy ra ngay tại thời điểm nói, hành động mang tính tạm thời xung quanh hiện tại, kế hoạch chắc chắn trong tương lai gần, hoặc lời phàn nàn với "always".',
    formulas: {
      affirmative: 'S + am/is/are + V-ing + O',
      negative: 'S + am/is/are + not + V-ing + O',
      question: 'Am/Is/Are + S + V-ing + O?',
    },
    detailedFormulas: [
      {
        kind: 'Khẳng định (+)',
        verbFormula: 'S + am / is / are + V-ing + O',
        verbNotes: [
          'I + am + V-ing',
          'He / She / It / Số ít / Không đếm được + is + V-ing',
          'You / We / They / Số nhiều + are + V-ing',
        ],
        verbExamples: [
          { en: 'Look! It is raining heavily outside.', vi: 'Nhìn kìa! Ngoài trời đang mưa rất to.' },
          { en: 'The students are studying English now.', vi: 'Các học sinh đang học tiếng Anh ngay lúc này.' },
        ],
      },
      {
        kind: 'Phủ định (-)',
        verbFormula: 'S + am / is / are + not + V-ing + O',
        verbNotes: ['Viết tắt: is not = isn\'t | are not = aren\'t.'],
        verbExamples: [
          { en: 'They are not (aren\'t) eating apples.', vi: 'Họ đang không ăn táo.' },
          { en: 'He isn\'t watching TV at the moment.', vi: 'Lúc này anh ấy không đang xem TV.' },
        ],
      },
      {
        kind: 'Nghi vấn Yes/No (?)',
        verbFormula: 'Am / Is / Are + S + V-ing + O?',
        verbNotes: ['Trả lời: Yes, S + am/is/are. | No, S + am not / isn\'t / aren\'t.'],
        verbExamples: [
          { en: 'Are you listening to me? — Yes, I am.', vi: 'Bạn có đang nghe tôi nói không?' },
        ],
      },
      {
        kind: 'Nghi vấn Wh- (?)',
        verbFormula: 'Wh- + am / is / are + S + V-ing?',
        verbExamples: [
          { en: 'What are you doing right now?', vi: 'Ngay lúc này bạn đang làm gì vậy?' },
        ],
      },
    ],
    usages: [
      'Hành động đang diễn ra ngay tại thời điểm nói.',
      'Hành động đang diễn ra xung quanh thời điểm hiện tại (chưa hoàn tất, mang tính tạm thời).',
      'Kế hoạch chắc chắn đã được sắp xếp lịch cụ thể trong tương lai gần.',
      'Phàn nàn về thói quen xấu lặp đi lặp lại (dùng với "always / constantly").',
    ],
    analyzedUsages: [
      {
        title: 'Chức năng 1: Đang diễn ra ngay lúc nói',
        exampleQuestion: 'Listen! Someone (play) _____ the piano in the next room.',
        options: ['A. plays', 'B. is playing', 'C. played'],
        correctAnswer: 'B. is playing',
        analysis: 'Có câu mệnh lệnh cảm thán "Listen!" báo hiệu hành động đang xảy ra ngay lúc nói → Hiện tại tiếp diễn. "Someone" (đại từ bất định) chia số ít → Chọn B. is playing.',
      },
      {
        title: 'Chức năng 2: Kế hoạch đã chốt lịch trong tương lai gần',
        exampleQuestion: 'We (fly) _____ to Da Nang this Friday. We already bought the tickets.',
        options: ['A. fly', 'B. are flying', 'C. flew'],
        correctAnswer: 'B. are flying',
        analysis: 'Đã mua vé và chốt lịch rõ ràng ("this Friday") → dùng Hiện tại tiếp diễn → Chọn B. are flying.',
      },
    ],
    signalWords: [
      'now',
      'right now',
      'at the moment',
      'at present',
      'Look!',
      'Listen!',
      'Be quiet! / Keep silent!',
      'today / this week',
    ],
    examples: [
      { en: 'Look! It is raining heavily outside.', vi: 'Nhìn kìa! Ngoài trời đang mưa rất to.' },
      { en: 'We are flying to Da Nang this Friday.', vi: 'Chúng tôi sẽ bay đi Đà Nẵng vào thứ Sáu này.' },
      { en: 'He is always losing his keys!', vi: 'Anh ấy lúc nào cũng làm mất chìa khóa!' },
    ],
    tips: [
      'KHÔNG dùng thì tiếp diễn với các động từ chỉ trạng thái/tri giác (stative verbs): know, understand, want, love, hate, belong, seem, own.',
      'Quy tắc thêm -ing: Tận cùng "e" câm thì bỏ e thêm -ing (make → making); tận cùng "ie" đổi thành "y + ing" (lie → lying); 1 âm tiết tận cùng 1 nguyên âm + 1 phụ âm thì gấp đôi phụ âm cuối (run → running, sit → sitting).',
    ],
    linkedExerciseIds: [
      '22222222-2222-4222-8222-222222222210',
      '22222222-2222-4222-8222-222222222208',
    ],
  },

  // ===================== 6. HIỆN TẠI HOÀN THÀNH (CORE) =====================
  {
    id: 'present-perfect',
    group: 'present',
    isCore: true,
    nameEn: 'Present Perfect',
    nameVi: 'Hiện tại hoàn thành',
    shortDesc: 'Hành động bắt đầu trong quá khứ kéo dài đến hiện tại, trải nghiệm, hoặc đã xảy ra còn kết quả ở hiện tại.',
    definition:
      'Thì Hiện tại hoàn thành (have/has + V3/ed) kết nối quá khứ với hiện tại: hành động kéo dài từ quá khứ đến nay, trải nghiệm trong đời, hành động vừa mới xong hoặc hành động đã xảy ra nhưng không nhấn mạnh mốc thời gian cụ thể.',
    formulas: {
      affirmative: 'S + have/has + V3/ed + O',
      negative: 'S + have/has + not + V3/ed + O',
      question: 'Have/Has + S + V3/ed + O?',
    },
    detailedFormulas: [
      {
        kind: 'Khẳng định (+)',
        verbFormula: 'S + have / has + V3/ed + O',
        verbNotes: [
          'I / We / You / They / Danh từ số nhiều + have (\'ve) + V3/ed',
          'He / She / It / Danh từ số ít / Không đếm được + has (\'s) + V3/ed',
        ],
        verbExamples: [
          { en: 'I have studied English for six years.', vi: 'Tôi đã học tiếng Anh được 6 năm.' },
          { en: 'She has just finished her homework.', vi: 'Cô ấy vừa mới làm xong bài tập về nhà.' },
        ],
      },
      {
        kind: 'Phủ định (-)',
        verbFormula: 'S + have / has + not + V3/ed + O',
        verbNotes: ['Viết tắt: have not = haven\'t | has not = hasn\'t. Thường đi kèm "yet" ở cuối câu.'],
        verbExamples: [
          { en: 'I haven\'t seen him since Monday.', vi: 'Tôi chưa gặp anh ấy từ thứ Hai.' },
          { en: 'She hasn\'t finished her report yet.', vi: 'Cô ấy vẫn chưa hoàn thành báo cáo.' },
        ],
      },
      {
        kind: 'Nghi vấn Yes/No (?)',
        verbFormula: 'Have / Has + S + (ever) + V3/ed + O?',
        verbNotes: ['Trả lời: Yes, S + have/has. | No, S + haven\'t/hasn\'t.'],
        verbExamples: [
          { en: 'Have you ever been to Singapore? — Yes, I have. / No, I haven\'t.', vi: 'Bạn đã bao giờ đến Singapore chưa?' },
        ],
      },
      {
        kind: 'Nghi vấn Wh- (?)',
        verbFormula: 'Wh- + have / has + S + V3/ed + O?',
        verbExamples: [
          { en: 'How long have you lived in Hanoi?', vi: 'Bạn đã sống ở Hà Nội được bao lâu rồi?' },
        ],
      },
    ],
    usages: [
      'Hành động bắt đầu trong quá khứ và vẫn tiếp tục ở hiện tại (thường có since / for).',
      'Trải nghiệm trong đời tính đến hiện tại (ever / never).',
      'Hành động vừa mới xảy ra (just) hoặc đã xảy ra và để lại kết quả rõ rệt ở hiện tại.',
      'Hành động lặp lại nhiều lần tính đến lúc nói (several times, twice, three times...).',
    ],
    analyzedUsages: [
      {
        title: 'Chức năng 1: Bắt đầu trong quá khứ và kéo dài đến hiện tại (since / for)',
        exampleQuestion: 'I (live) _____ in Hanoi for five years.',
        options: ['A. lived', 'B. have lived', 'C. live'],
        correctAnswer: 'B. have lived',
        analysis: 'Có dấu hiệu "for five years" (khoảng thời gian tính đến hiện tại) → dùng Hiện tại hoàn thành → Chọn B. have lived.',
      },
      {
        title: 'Chức năng 2: Kết quả ở hiện tại (không rõ thời điểm trong quá khứ)',
        exampleQuestion: 'She can\'t open the door because she (lose) _____ her keys.',
        options: ['A. lost', 'B. has lost', 'C. loses'],
        correctAnswer: 'B. has lost',
        analysis: 'Hành động mất chìa khóa để lại kết quả ở hiện tại ("can\'t open the door") → Chọn B. has lost.',
      },
    ],
    signalWords: [
      'just',
      'already',
      'yet (cuối câu phủ định & nghi vấn)',
      'ever / never',
      'since + mốc thời gian',
      'for + khoảng thời gian',
      'recently / lately',
      'so far / up to now',
    ],
    examples: [
      { en: 'I have studied English for six years.', vi: 'Tôi đã học tiếng Anh được 6 năm.' },
      { en: 'She has just finished her homework.', vi: 'Cô ấy vừa mới làm xong bài tập về nhà.' },
      { en: 'Have you ever been to Singapore?', vi: 'Bạn đã bao giờ đến Singapore chưa?' },
    ],
    tips: [
      'Phân biệt "since" (mốc thời gian: since 2021, since Monday) và "for" (khoảng thời gian: for 3 years, for two hours).',
      'Phân biệt với Quá khứ đơn: Có mốc thời gian quá khứ xác định đã chấm dứt (yesterday, last year, in 2019, ago) → PHẢI dùng Quá khứ đơn, KHÔNG dùng Hiện tại hoàn thành.',
    ],
    linkedExerciseIds: [
      '22222222-2222-4222-8222-222222222210',
      '22222222-2222-4222-8222-222222222209',
    ],
  },

  // ===================== 7–13. CÁC THÌ MỞ RỘNG (HOÀN THIỆN TRỌN BỘ 12 THÌ) =====================
  {
    id: 'present-perfect-continuous',
    group: 'present',
    isCore: false,
    nameEn: 'Present Perfect Continuous',
    nameVi: 'Hiện tại hoàn thành tiếp diễn',
    shortDesc: 'Nhấn mạnh tính liên tục, quá trình kéo dài của hành động từ quá khứ đến hiện tại.',
    formulas: {
      affirmative: 'S + have/has + been + V-ing + O',
      negative: 'S + have/has + not + been + V-ing + O',
      question: 'Have/Has + S + been + V-ing + O?',
    },
    usages: [
      'Nhấn mạnh khoảng thời gian liên tục của hành động bắt đầu trong quá khứ và vẫn đang diễn ra.',
      'Hành động kéo dài vừa mới dừng lại và để lại dấu hiệu rõ rệt ở hiện tại.',
    ],
    signalWords: ['all day / all morning', 'for hours / for a long time', 'since + mốc thời gian', 'How long...?'],
    examples: [
      { en: 'It has been raining all morning.', vi: 'Trời đã mưa suốt cả buổi sáng nay.' },
      { en: 'She looks tired because she has been working since 7 AM.', vi: 'Cô ấy trông mệt vì đã làm việc liên tục từ 7 giờ sáng.' },
    ],
    tips: [
      'Hiện tại hoàn thành nhấn mạnh KẾT QUẢ / SỐ LƯỢNG (I have read 3 books). Hiện tại hoàn thành tiếp diễn nhấn mạnh QUÁ TRÌNH / THỜI GIAN (I have been reading for 2 hours).',
    ],
  },
  {
    id: 'past-continuous',
    group: 'past',
    isCore: false,
    nameEn: 'Past Continuous',
    nameVi: 'Quá khứ tiếp diễn',
    shortDesc: 'Hành động đang diễn ra tại một thời điểm cụ thể trong quá khứ hoặc bị hành động khác xen vào.',
    formulas: {
      affirmative: 'S + was/were + V-ing + O',
      negative: 'S + was/were + not + V-ing + O',
      question: 'Was/Were + S + V-ing + O?',
    },
    usages: [
      'Hành động đang xảy ra tại một giờ giấc/thời điểm xác định trong quá khứ.',
      'Một hành động đang diễn ra (Quá khứ tiếp diễn) thì hành động khác xen vào (Quá khứ đơn).',
      'Hai hành động xảy ra song song đồng thời trong quá khứ (dùng với "while").',
    ],
    signalWords: ['at + giờ + quá khứ (at 8 PM yesterday)', 'at this time last week', 'while', 'when'],
    examples: [
      { en: 'At 9 PM last night, I was watching a movie.', vi: 'Lúc 9 giờ tối qua, tôi đang xem một bộ phim.' },
      { en: 'I was walking home when I met my old friend.', vi: 'Tôi đang đi bộ về nhà thì gặp bạn cũ.' },
      { en: 'While she was cooking, he was cleaning the house.', vi: 'Trong khi cô ấy đang nấu ăn thì anh ấy đang dọn nhà.' },
    ],
    tips: [
      'Mẹo nhớ When/While: Hành động dài hơn đang diễn ra → Past Continuous; Hành động ngắn xen vào → Past Simple.',
    ],
  },
  {
    id: 'past-perfect',
    group: 'past',
    isCore: false,
    nameEn: 'Past Perfect',
    nameVi: 'Quá khứ hoàn thành',
    shortDesc: 'Hành động xảy ra và hoàn tất TRƯỚC một hành động hoặc thời điểm khác trong quá khứ.',
    formulas: {
      affirmative: 'S + had + V3/ed + O',
      negative: 'S + had + not + V3/ed + O',
      question: 'Had + S + V3/ed + O?',
    },
    usages: [
      'Diễn tả hành động xảy ra trước một hành động khác trong quá khứ.',
      'Hành động hoàn thành trước một mốc thời gian trong quá khứ (by + mốc quá khứ).',
      'Dùng trong câu điều kiện loại 3 (If + S + had + V3/ed...).',
    ],
    signalWords: ['before', 'after', 'by the time', 'by + mốc quá khứ', 'already', 'until / till'],
    examples: [
      { en: 'When we arrived at the station, the train had already left.', vi: 'Khi chúng tôi tới ga, chuyến tàu đã rời đi rồi.' },
      { en: 'She had finished the project before the deadline.', vi: 'Cô ấy đã hoàn thành dự án trước hạn chót.' },
    ],
    tips: ['Before + Past Simple, Past Perfect | After + Past Perfect, Past Simple.'],
  },
  {
    id: 'past-perfect-continuous',
    group: 'past',
    isCore: false,
    nameEn: 'Past Perfect Continuous',
    nameVi: 'Quá khứ hoàn thành tiếp diễn',
    shortDesc: 'Nhấn mạnh quá trình kéo dài liên tục của một hành động trước một thời điểm trong quá khứ.',
    formulas: {
      affirmative: 'S + had + been + V-ing + O',
      negative: 'S + had + not + been + V-ing + O',
      question: 'Had + S + been + V-ing + O?',
    },
    usages: [
      'Nhấn mạnh thời lượng của hành động kéo dài liên tục cho tới một thời điểm trong quá khứ.',
      'Giải thích nguyên nhân của một sự việc xảy ra trong quá khứ.',
    ],
    signalWords: ['for + khoảng thời gian + before/when...', 'all day / all night (quá khứ)', 'until then'],
    examples: [
      { en: 'They had been waiting for two hours before the bus finally came.', vi: 'Họ đã đợi suốt hai tiếng đồng hồ trước khi xe buýt tới.' },
    ],
    tips: ['Dùng khi câu có cả bối cảnh quá khứ lẫn khoảng thời gian kéo dài liên tục.'],
  },
  {
    id: 'future-continuous',
    group: 'future',
    isCore: false,
    nameEn: 'Future Continuous',
    nameVi: 'Tương lai tiếp diễn',
    shortDesc: 'Hành động sẽ đang diễn ra tại một thời điểm cụ thể trong tương lai.',
    formulas: {
      affirmative: 'S + will + be + V-ing + O',
      negative: 'S + will not + be + V-ing + O',
      question: 'Will + S + be + V-ing + O?',
    },
    usages: [
      'Hành động sẽ đang diễn ra tại một giờ/thời điểm xác định trong tương lai.',
      'Hành động sẽ đang xảy ra trong tương lai thì một hành động khác xen vào.',
    ],
    signalWords: ['at this time tomorrow/next week', 'at + giờ + tương lai', 'this time next year'],
    examples: [
      { en: 'At this time tomorrow, I will be lying on the beach.', vi: 'Vào giờ này ngày mai, tôi sẽ đang nằm trên bãi biển.' },
    ],
    tips: ['Cụm "at this time + tương lai" hoặc "at [giờ] tomorrow" → chọn Future Continuous.'],
  },
  {
    id: 'future-perfect',
    group: 'future',
    isCore: false,
    nameEn: 'Future Perfect',
    nameVi: 'Tương lai hoàn thành',
    shortDesc: 'Hành động sẽ được hoàn tất TRƯỚC một mốc thời gian hoặc hành động khác trong tương lai.',
    formulas: {
      affirmative: 'S + will + have + V3/ed + O',
      negative: 'S + will not + have + V3/ed + O',
      question: 'Will + S + have + V3/ed + O?',
    },
    usages: [
      'Hành động sẽ hoàn thành xong trước một mốc thời gian cụ thể trong tương lai.',
      'Hành động sẽ hoàn thành trước một hành động khác trong tương lai.',
    ],
    signalWords: ['by + mốc tương lai (by 2030)', 'by the end of + tương lai', 'by the time + S + V(hiện tại đơn)'],
    examples: [
      { en: 'By the end of this year, she will have graduated from university.', vi: 'Trước cuối năm nay, cô ấy sẽ đã tốt nghiệp đại học.' },
    ],
    tips: ['Dấu hiệu cực mạnh: "By + thời gian tương lai" → Future Perfect.'],
  },
  {
    id: 'future-perfect-continuous',
    group: 'future',
    isCore: false,
    nameEn: 'Future Perfect Continuous',
    nameVi: 'Tương lai hoàn thành tiếp diễn',
    shortDesc: 'Nhấn mạnh thời lượng liên tục của hành động tính tới một mốc thời gian trong tương lai.',
    formulas: {
      affirmative: 'S + will + have + been + V-ing + O',
      negative: 'S + will not + have + been + V-ing + O',
      question: 'Will + S + have + been + V-ing + O?',
    },
    usages: ['Nhấn mạnh khoảng thời gian hành động đã diễn ra liên tục tính đến một mốc tương lai.'],
    signalWords: ['by + mốc tương lai + for + khoảng thời gian', 'by then ... for ...'],
    examples: [
      { en: 'By next month, I will have been working here for five years.', vi: 'Tính đến tháng sau, tôi sẽ đã làm việc liên tục ở đây được 5 năm.' },
    ],
    tips: ['Thường có cả mốc tương lai (by...) VÀ khoảng thời gian (for...).'],
  },
];

// Giữ export tên cũ để tương thích với các file khác
export const TWELVE_TENSES = ALL_TENSES;
export const CORE_TENSES = ALL_TENSES.filter((t) => t.isCore);
