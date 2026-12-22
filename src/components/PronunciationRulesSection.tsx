import React, { useState } from 'react';
import {
  Volume2,
  AudioLines,
  Link2,
  VolumeX,
  Scissors,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { speakEnglish } from '../lib/speech';

type SubTab = 'stress' | 'linking' | 'silent' | 'elision';

const CONTENT_WORD_ROWS = [
  { type: 'Động từ chính (Main verbs)', examples: 'sell, give /ɡɪv/, employ, talking, listening' },
  { type: 'Danh từ (Nouns)', examples: 'car, music, desk, classroom' },
  { type: 'Tính từ (Adjectives)', examples: 'big, good, interesting, clever' },
  { type: 'Trạng từ (Adverbs)', examples: 'quickly, loudly, never, always' },
  { type: 'Trợ động từ phủ định', examples: "don't /doʊnt/, can't /kænt/, aren't /ɑːrnt/" },
  { type: 'Đại từ chỉ định', examples: 'this, that, those, these' },
  { type: 'Từ để hỏi (Wh-words)', examples: 'Who, What, Which, Where, When, Why' },
];

const STRUCTURE_WORD_ROWS = [
  { type: 'Đại từ nhân xưng (Pronouns)', examples: 'he, she, we, they, you, it' },
  { type: 'Giới từ (Prepositions)', examples: 'on, at, in, to, into, of, for' },
  { type: 'Mạo từ (Articles)', examples: 'a, an, the' },
  { type: 'Từ nối (Conjunctions)', examples: 'and, but, because, or, so' },
  { type: 'Trợ động từ khẳng định', examples: 'can, should, must, do, did, have' },
  { type: 'Động từ "to be"', examples: 'am, is, are, was, were' },
];

const SILENT_CONSONANTS = [
  { letter: 'B', rule: 'Câm sau M ở cuối từ hoặc trước T', examples: ['climb /klaɪm/', 'bomb /bɑːm/', 'debt /det/', 'doubt /daʊt/'], speak: 'climb, bomb, debt, doubt' },
  { letter: 'C', rule: 'Câm khi đi sau S hoặc gộp cùng K', examples: ['muscle /ˈmʌs.əl/', 'science /ˈsaɪ.əns/', 'black /blæk/'], speak: 'muscle, science, black' },
  { letter: 'D', rule: 'Câm trong cụm -dge hoặc một số từ quen thuộc', examples: ['edge /edʒ/', 'handsome /ˈhæn.səm/', 'Wednesday /ˈwenz.deɪ/'], speak: 'edge, handsome, Wednesday' },
  { letter: 'G', rule: 'Câm khi đứng trước N', examples: ['sign /saɪn/', 'foreign /ˈfɔːr.ən/', 'design /dɪˈzaɪn/'], speak: 'sign, foreign, design' },
  { letter: 'H', rule: 'Câm sau W hoặc đầu một số từ gốc', examples: ['what /wɑːt/', 'why /waɪ/', 'hour /ˈaʊər/', 'honest /ˈɑː.nɪst/'], speak: 'what, why, hour, honest' },
  { letter: 'K', rule: 'Câm ở đầu từ trước N', examples: ['know /noʊ/', 'knife /naɪf/', 'knowledge /ˈnɑː.lɪdʒ/'], speak: 'know, knife, knowledge' },
  { letter: 'L', rule: 'Câm trước các phụ âm F, M, K, D', examples: ['talk /tɔːk/', 'salmon /ˈsæm.ən/', 'should /ʃʊd/', 'half /hæf/'], speak: 'talk, salmon, should, half' },
  { letter: 'P', rule: 'Câm đầu từ trước N, S, T hoặc trong receipt', examples: ['psychology /saɪˈkɑː.lə.dʒi/', 'receipt /rɪˈsiːt/'], speak: 'psychology, receipt' },
  { letter: 'T', rule: 'Câm trong các cụm -sten, -stle, often', examples: ['listen /ˈlɪs.ən/', 'castle /ˈkæs.əl/', 'often /ˈɔːf.ən/'], speak: 'listen, castle, often' },
  { letter: 'W', rule: 'Câm đầu từ trước R hoặc trong answer, two', examples: ['write /raɪt/', 'wrong /rɔːŋ/', 'answer /ˈæn.sər/'], speak: 'write, wrong, answer' },
];

const SILENT_VOWELS = [
  {
    letter: 'E câm (phổ biến nhất)',
    details: [
      'Magic E cuối từ kéo dài nguyên âm trước: hope /hoʊp/, rate /reɪt/, name /neɪm/.',
      'Đuôi -le đọc thành âm tiết /əl/: apple /ˈæp.əl/, bottle /ˈbɑː.təl/, circle /ˈsɜːr.kəl/.',
      'Ngoại lệ không kéo dài âm: come /kʌm/, love /lʌv/, some /sʌm/, have /hæv/.',
    ],
    speak: 'hope, rate, name, apple, bottle, love',
  },
  {
    letter: 'U câm',
    details: [
      'Đứng sau G trước nguyên âm: guess /ɡes/, guitar /ɡɪˈtɑːr/, guard /ɡɑːrd/.',
      'Một số từ cố định: tongue /tʌŋ/, colleague /ˈkɑː.liːɡ/.',
    ],
    speak: 'guess, guitar, guard, tongue, colleague',
  },
  {
    letter: 'I, A, O câm / đọc lướt',
    details: [
      'I câm: hiếm gặp, điển hình là business /ˈbɪz.nɪs/.',
      'A trong hậu tố -ally thường nuốt nhẹ: basically /ˈbeɪ.sɪ.kli/.',
      'O câm/lướt: ít theo quy tắc cố định (VD: chocolate /ˈtʃɑːk.lət/ — nên tra IPA từng từ).',
    ],
    speak: 'business, basically, chocolate',
  },
];

export const PronunciationRulesSection: React.FC = () => {
  const [subTab, setSubTab] = useState<SubTab>('stress');

  return (
    <div className="space-y-6">
      {/* Intro Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-violet-600 via-indigo-600 to-sky-600 p-6 text-white shadow-md">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Cẩm Nang Phát Âm Tự Nhiên (American English)
          </span>
        </div>
        <h2 className="mt-2.5 text-xl font-extrabold sm:text-2xl">
          Trọng âm câu • 4 Quy tắc Nối âm • Âm câm • Nuốt âm (Elision)
        </h2>
        <p className="mt-1 text-xs text-indigo-100 sm:text-sm">
          Nắm vững 4 trụ cột này giúp bạn nghe hiểu người Mỹ ở tốc độ tự nhiên và nói mượt mà, có nhịp điệu thay vì đọc rời từng từ. Bấm biểu tượng loa ở mọi ví dụ để nghe giọng Mỹ chuẩn.
        </p>

        {/* Sub-navigation */}
        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              { id: 'stress', label: '1. Trọng âm trong câu', icon: AudioLines },
              { id: 'linking', label: '2. 4 Quy tắc Nối âm', icon: Link2 },
              { id: 'silent', label: '3. Quy tắc Âm câm', icon: VolumeX },
              { id: 'elision', label: '4. Hiện tượng Nuốt âm', icon: Scissors },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  active
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* SUBTAB 1: SENTENCE STRESS */}
      {subTab === 'stress' && (
        <div className="space-y-5">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Trọng âm trong câu là gì?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Trong tiếng Anh, không chỉ <strong>từ</strong> mang trọng âm mà cả <strong>câu</strong> cũng có trọng âm. Từ được nhấn thường đọc <strong>to hơn, rõ hơn và chậm hơn</strong>; khoảng nhịp giữa các từ nhấn tương đối đều nhau, tạo nên “giai điệu” tự nhiên của tiếng Anh. Đổi vị trí trọng âm có thể đổi hoàn toàn nghĩa hàm ý!
            </p>

            {/* Meaning-changing examples */}
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/25">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                    Đổi trọng âm từ → đổi nghĩa
                  </span>
                  <button
                    type="button"
                    onClick={() => speakEnglish('I was deserted in the desert.', 'en-US', 0.88)}
                    className="rounded-lg bg-white p-1.5 text-indigo-600 shadow-sm hover:bg-indigo-50 dark:bg-slate-900"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
                <ul className="mt-2 space-y-1 text-xs text-slate-700 dark:text-slate-200">
                  <li>
                    <strong>&apos;desert</strong> (danh từ) <code>/ˈdez.ərt/</code>: sa mạc
                  </li>
                  <li>
                    <strong>de&apos;sert</strong> (động từ) <code>/dɪˈzɜːrt/</code>: bỏ rơi
                  </li>
                  <li className="pt-1 font-bold text-indigo-800 dark:text-indigo-200">
                    → I was de&apos;serted in the &apos;desert. (Tôi bị bỏ rơi trong sa mạc)
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/25">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                    Đổi trọng âm câu → đổi hàm ý
                  </span>
                  <button
                    type="button"
                    onClick={() => speakEnglish("I'm in the classroom.", 'en-US', 0.88)}
                    className="rounded-lg bg-white p-1.5 text-emerald-600 shadow-sm hover:bg-emerald-50 dark:bg-slate-900"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                  <li>
                    <strong>I&apos;M</strong> in the classroom. → <em>Tôi</em> (chứ không phải ai khác) đang ở trong lớp.
                  </li>
                  <li>
                    I&apos;m in the <strong>CLASSROOM</strong>. → Tôi đang ở <em>trong lớp học</em> (chứ không phải nơi khác).
                  </li>
                </ul>
              </div>
            </div>

            {/* Content vs Structure examples */}
            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                Ví dụ thực hành (Các từ IN ĐẬM là Content words — được nhấn trọng âm):
              </div>
              <div className="mt-2.5 space-y-2">
                {[
                  {
                    plain: 'We want to go to work.',
                    parts: ['We ', 'WANT', ' to ', 'GO', ' to ', 'WORK', '.'],
                  },
                  {
                    plain: 'I am talking to my friends.',
                    parts: ['I am ', 'TALKING', ' to my ', 'FRIENDS', '.'],
                  },
                  {
                    plain: "You're sitting on the desk, but you aren't listening to me.",
                    parts: ["You're ", 'SITTING', ' on the ', 'DESK', ", but you ", "AREN'T", ' ', 'LISTENING', ' to me.'],
                  },
                  {
                    plain: 'What did he say to you in the garden?',
                    parts: ['WHAT', ' did he ', 'SAY', ' to you in the ', 'GARDEN', '?'],
                  },
                ].map((ex, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2 text-sm dark:bg-slate-900"
                  >
                    <div>
                      {ex.parts.map((p, i) =>
                        /^[A-Z']+$/.test(p) ? (
                          <strong key={i} className="text-indigo-700 dark:text-indigo-300">
                            {p.toLowerCase()}
                          </strong>
                        ) : (
                          <span key={i} className="text-slate-500 dark:text-slate-400">
                            {p}
                          </span>
                        )
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => speakEnglish(ex.plain, 'en-US', 0.9)}
                      className="shrink-0 rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 2 Tables: Content Words vs Structure Words */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-3xl border border-indigo-200 bg-white p-5 shadow-sm dark:border-indigo-900/50 dark:bg-slate-900">
              <div className="text-sm font-extrabold text-indigo-700 dark:text-indigo-300">
                1. Từ nội dung (Content words) — ĐƯỢC NHẤN TRỌNG ÂM
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Mang nghĩa cốt lõi của câu. Nếu bỏ từ cấu trúc chỉ giữ từ nội dung, người nghe vẫn hiểu ý chính.
              </p>
              <div className="mt-3 divide-y divide-slate-100 text-xs dark:divide-slate-800">
                {CONTENT_WORD_ROWS.map((r) => (
                  <div key={r.type} className="flex justify-between gap-3 py-2">
                    <span className="font-bold text-slate-800 dark:text-slate-100">{r.type}</span>
                    <span className="text-right font-mono text-indigo-600 dark:text-indigo-300">
                      {r.examples}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="text-sm font-extrabold text-slate-800 dark:text-white">
                2. Từ cấu trúc (Structure words) — KHÔNG NHẤN (Đọc nhẹ)
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Giúp câu đúng ngữ pháp, thường đọc nhanh, nhẹ và lướt (weak form).
              </p>
              <div className="mt-3 divide-y divide-slate-100 text-xs dark:divide-slate-800">
                {STRUCTURE_WORD_ROWS.map((r) => (
                  <div key={r.type} className="flex justify-between gap-3 py-2">
                    <span className="font-bold text-slate-800 dark:text-slate-100">{r.type}</span>
                    <span className="text-right font-mono text-slate-500 dark:text-slate-400">
                      {r.examples}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bonus Quick Note: Tell / Talk / Speak / Told */}
          <div className="rounded-3xl border border-amber-200 bg-amber-50/60 p-5 dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="flex items-center gap-2 text-sm font-extrabold text-amber-900 dark:text-amber-200">
              <BookOpen className="h-4 w-4" />
              Phân biệt nhanh: Tell • Talk • Speak • Told
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl bg-white p-3 dark:bg-slate-900">
                <strong className="text-indigo-700 dark:text-indigo-300">Tell</strong>: Cần có người nghe cụ thể + nội dung (thông tin/mệnh lệnh). VD: <em>Tell me the truth.</em>
              </div>
              <div className="rounded-xl bg-white p-3 dark:bg-slate-900">
                <strong className="text-indigo-700 dark:text-indigo-300">Talk</strong>: Giao tiếp hai chiều, trò chuyện trao đổi. VD: <em>Let&apos;s talk about your plan.</em>
              </div>
              <div className="rounded-xl bg-white p-3 dark:bg-slate-900">
                <strong className="text-indigo-700 dark:text-indigo-300">Speak</strong>: Tập trung việc phát ra lời nói hoặc khả năng ngôn ngữ. VD: <em>She speaks English well.</em>
              </div>
              <div className="rounded-xl bg-white p-3 dark:bg-slate-900">
                <strong className="text-indigo-700 dark:text-indigo-300">Told</strong>: Dạng quá khứ đơn (V2/V3) của <em>tell</em>. VD: <em>He told me yesterday.</em>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: 4 LINKING RULES */}
      {subTab === 'linking' && (
        <div className="space-y-4">
          {/* Core principles */}
          <div className="rounded-3xl border border-indigo-200 bg-indigo-50/60 p-5 text-xs dark:border-indigo-900/50 dark:bg-indigo-950/25">
            <div className="text-sm font-extrabold text-indigo-900 dark:text-indigo-200">
              3 lưu ý vàng khi luyện nối âm (Linking Sounds)
            </div>
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-slate-700 dark:text-slate-200">
              <div className="rounded-xl bg-white p-3 dark:bg-slate-900">
                <strong>1. Giữ đúng trọng âm:</strong> Dù nối âm vẫn phải nhấn vào từ mang nghĩa (VD: <em>She WANTS to go</em>).
              </div>
              <div className="rounded-xl bg-white p-3 dark:bg-slate-900">
                <strong>2. Không nói quá nhanh:</strong> Nối âm là để liền mạch, không phải nói vội nuốt chữ khó nghe.
              </div>
              <div className="rounded-xl bg-white p-3 dark:bg-slate-900">
                <strong>3. Ưu tiên rõ ràng:</strong> Tập chậm từng cụm rồi tăng dần tốc độ tự nhiên.
              </div>
            </div>
          </div>

          {/* Rule 1 */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-extrabold text-indigo-700 dark:text-indigo-300">
              Quy tắc 1: Nối Phụ âm + Nguyên âm (Phổ biến nhất)
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Từ trước kết thúc bằng <strong>phụ âm</strong>, từ sau bắt đầu bằng <strong>nguyên âm</strong> → nối phụ âm cuối sang làm âm đầu của từ sau. Riêng <code>he / him / his / her</code> khi nói nhanh thường lược <code>/h/</code> để nối thẳng nguyên âm (VD: <em>Tell him → /tɛl‿ɪm/</em>).
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[
                { en: 'He can always help us.', ipa: '/hiː kæn‿ˈɔːlweɪz help‿əs/' },
                { en: "Hold on, I'll be there in half an hour.", ipa: '/hoʊld‿ɑːn ... hæf‿ən‿aʊər/' },
                { en: 'Tell him to call me.', ipa: '/tɛl‿ɪm tə kɔːl miː/' },
                { en: 'Turn on the light, please.', ipa: '/tɜːrn‿ɑːn ðə laɪt pliːz/' },
                { en: 'I need an apple.', ipa: '/aɪ niːd‿ən‿ˈæp.əl/' },
                { en: 'Pick up that book.', ipa: '/pɪk‿ʌp ðæt bʊk/' },
              ].map((ex, i) => (
                <div key={i} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/60">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{ex.en}</div>
                    <div className="font-mono text-indigo-600 dark:text-indigo-300">{ex.ipa}</div>
                  </div>
                  <button type="button" onClick={() => speakEnglish(ex.en, 'en-US', 0.88)} className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-100 dark:hover:bg-slate-700">
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Rule 2 */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-extrabold text-violet-700 dark:text-violet-300">
              Quy tắc 2: Nối Nguyên âm + Nguyên âm (Chèn /j/ hoặc /w/)
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-violet-200/70 bg-violet-50/50 p-4 text-xs dark:border-violet-900/50 dark:bg-violet-950/20">
                <div className="font-extrabold text-violet-800 dark:text-violet-300">
                  Nguyên âm dẹt môi (/iː, ɪ, aɪ, eɪ, ɔɪ/) → Chèn âm /j/ (y)
                </div>
                <div className="mt-2 space-y-1.5">
                  {[
                    { en: 'I am', ipa: '/aɪ‿jæm/' },
                    { en: 'She eats', ipa: '/ʃiː‿jiːts/' },
                    { en: 'Say it', ipa: '/seɪ‿jɪt/' },
                    { en: 'They are', ipa: '/ðeɪ‿jɑːr/' },
                    { en: 'See Anna', ipa: '/siː‿ˈjæn.ə/' },
                  ].map((ex, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 dark:bg-slate-900">
                      <span><strong>{ex.en}</strong> → <code className="text-violet-600 dark:text-violet-300">{ex.ipa}</code></span>
                      <button type="button" onClick={() => speakEnglish(ex.en, 'en-US', 0.86)} className="text-violet-600"><Volume2 className="h-3.5 w-3.5" /></button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-sky-200/70 bg-sky-50/50 p-4 text-xs dark:border-sky-900/50 dark:bg-sky-950/20">
                <div className="font-extrabold text-sky-800 dark:text-sky-300">
                  Nguyên âm tròn môi (/uː, oʊ, aʊ/) → Chèn âm /w/
                </div>
                <div className="mt-2 space-y-1.5">
                  {[
                    { en: 'Go out', ipa: '/ɡoʊ‿waʊt/' },
                    { en: 'Too often', ipa: '/tuː‿ˈwɔːf.ən/' },
                    { en: 'Do it', ipa: '/duː‿wɪt/' },
                    { en: 'So I', ipa: '/soʊ‿waɪ/' },
                    { en: 'Go away', ipa: '/ɡoʊ‿wəˈweɪ/' },
                  ].map((ex, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 dark:bg-slate-900">
                      <span><strong>{ex.en}</strong> → <code className="text-sky-600 dark:text-sky-300">{ex.ipa}</code></span>
                      <button type="button" onClick={() => speakEnglish(ex.en, 'en-US', 0.86)} className="text-sky-600"><Volume2 className="h-3.5 w-3.5" /></button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Rule 3 */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-extrabold text-emerald-700 dark:text-emerald-300">
              Quy tắc 3: Nối Phụ âm + Phụ âm (Gộp &amp; Đồng hóa)
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Hai phụ âm giống hoặc gần giống nhau đứng cạnh nhau → giữ hơi nhẹ rồi đọc thành 1 âm nối liền, không bật rời hai lần.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
              {[
                { en: 'Big girl', ipa: '/bɪɡ‿ɜːrl/', note: 'Gộp /g/' },
                { en: 'Bad day', ipa: '/bæ‿deɪ/', note: 'Gộp /d/' },
                { en: 'Good day', ipa: '/ɡʊ‿deɪ/', note: 'Gộp /d/' },
                { en: 'Red dress', ipa: '/rɛ‿dres/', note: 'Gộp /d/' },
                { en: 'Sit down', ipa: '/sɪ‿daʊn/', note: 'Đồng hóa t→d' },
                { en: 'First time', ipa: '/fɜːrs‿taɪm/', note: 'Gộp /t/' },
              ].map((ex, i) => (
                <div key={i} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{ex.en}</div>
                    <div className="font-mono text-emerald-600 dark:text-emerald-400">{ex.ipa} • {ex.note}</div>
                  </div>
                  <button type="button" onClick={() => speakEnglish(ex.en, 'en-US', 0.86)} className="text-emerald-600"><Volume2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
          </div>

          {/* Rule 4 */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-extrabold text-rose-700 dark:text-rose-300">
              Quy tắc 4: Nối đặc biệt với /j/ &amp; Biến đổi âm /t/ tiếng Anh Mỹ
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
              <div className="space-y-2 rounded-2xl bg-rose-50/50 p-4 dark:bg-rose-950/20">
                <div className="font-extrabold text-rose-800 dark:text-rose-300">Biến âm khi gặp /j/ (you, your, yet, year)</div>
                {[
                  { rule: '/t/ + /j/ → /tʃ/ (ch)', en: "Not yet / Don't you know?", ipa: '/nɑːtʃet/ • /doʊntʃuː noʊ/' },
                  { rule: '/d/ + /j/ → /dʒ/ (tr/gi)', en: 'Could you help me?', ipa: '/kʊdʒuː help miː/' },
                  { rule: '/s/ + /j/ → /ʃ/ (sh)', en: 'Miss you / Press your button', ipa: '/mɪʃuː/ • /presʃər/' },
                  { rule: '/z/ + /j/ → /ʒ/ (zh)', en: "Who's your teacher?", ipa: '/huːʒər ˈtiːtʃər/' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 dark:bg-slate-900">
                    <div>
                      <span className="font-bold text-rose-700 dark:text-rose-300">{item.rule}: </span>
                      <span className="font-semibold text-slate-900 dark:text-white">{item.en}</span>
                      <div className="font-mono text-[11px] text-slate-500">{item.ipa}</div>
                    </div>
                    <button type="button" onClick={() => speakEnglish(item.en.split('/')[0], 'en-US', 0.88)} className="shrink-0 text-rose-600"><Volume2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>

              <div className="space-y-2 rounded-2xl bg-amber-50/60 p-4 dark:bg-amber-950/20">
                <div className="font-extrabold text-amber-800 dark:text-amber-300">Flap T (/t/ → /d/ nhẹ) &amp; Lược /t/ sau /n/</div>
                {[
                  { rule: '/t/ giữa 2 nguyên âm không nhấn → /d/', en: 'city, water, tomato', ipa: '/ˈsɪdi/, /ˈwɔːdər/, /təˈmeɪdoʊ/' },
                  { rule: 'Cụm giao tiếp phổ biến', en: 'I go to school. / What do you want?', ipa: '/aɪ ɡoʊ‿də skuːl/ • /wʌt‿də‿juː wɑːnt/' },
                  { rule: 'Lược /t/ sau /n/ (tiếng Mỹ)', en: 'interview, internet', ipa: '/ˈɪn.ər.vjuː/, /ˈɪn.ər.net/' },
                  { rule: 'Glottal stop /t/ trước /n/', en: 'important, mountain', ipa: '/ɪmˈpɔːr.ʔənt/' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 dark:bg-slate-900">
                    <div>
                      <span className="font-bold text-amber-800 dark:text-amber-300">{item.rule}: </span>
                      <span className="font-semibold text-slate-900 dark:text-white">{item.en}</span>
                      <div className="font-mono text-[11px] text-slate-500">{item.ipa}</div>
                    </div>
                    <button type="button" onClick={() => speakEnglish(item.en.split('/')[0], 'en-US', 0.88)} className="shrink-0 text-amber-700"><Volume2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: SILENT LETTERS */}
      {subTab === 'silent' && (
        <div className="space-y-5">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              10 Phụ âm câm phổ biến nhất trong tiếng Anh
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {SILENT_CONSONANTS.map((item) => (
                <div
                  key={item.letter}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-sm font-extrabold text-amber-800 dark:bg-amber-500/25 dark:text-amber-200">
                        {item.letter}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">{item.rule}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {item.examples.map((ex, i) => (
                        <span key={i} className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300">
                          {ex}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakEnglish(item.speak, 'en-US', 0.82)}
                    className="shrink-0 rounded-xl border border-slate-200 bg-white p-2 text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900"
                    title="Nghe phát âm các ví dụ"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Quy tắc Nguyên âm câm (Magic E, U, I, A, O)
            </h3>
            <div className="mt-3 space-y-3">
              {SILENT_VOWELS.map((v) => (
                <div
                  key={v.letter}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-amber-200/70 bg-amber-50/40 p-4 text-xs dark:border-amber-900/50 dark:bg-amber-950/20"
                >
                  <div>
                    <div className="text-sm font-extrabold text-amber-900 dark:text-amber-200">
                      {v.letter}
                    </div>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-700 dark:text-slate-200">
                      {v.details.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakEnglish(v.speak, 'en-US', 0.82)}
                    className="shrink-0 rounded-xl bg-white p-2 text-amber-700 shadow-sm hover:bg-amber-100 dark:bg-slate-900 dark:text-amber-300"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: ELISION (NUỐT ÂM) */}
      {subTab === 'elision' && (
        <div className="space-y-5">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Hiện tượng Nuốt âm (Elision) là gì?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Nuốt âm xảy ra khi một âm yếu hoặc phụ âm nằm kẹt trong cụm khó đọc bị lược bỏ khi nói nhanh và thân mật (VD: <em>I&apos;m going to → gonna</em>, <em>friendship → /ˈfren.ʃɪp/</em>, <em>next door → /neks‿dɔːr/</em>). Hiểu quy tắc nuốt âm giúp bạn <strong>nghe hiểu phim Mỹ &amp; hội thoại đời thực</strong> dễ hơn rất nhiều.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Vowel Elision */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h4 className="text-sm font-extrabold text-indigo-700 dark:text-indigo-300">
                1. Nuốt nguyên âm yếu /ə/ (sau /p, t, k/)
              </h4>
              <div className="mt-3 space-y-2 text-xs">
                {[
                  { word: 'potato', normal: '/pəˈteɪtoʊ/', fast: '/pˈteɪtoʊ/', vi: 'khoai tây' },
                  { word: 'polite', normal: '/pəˈlaɪt/', fast: '/pˈlaɪt/', vi: 'lịch sự' },
                  { word: 'confuse', normal: '/kənˈfjuːz/', fast: '/knˈfjuːz/', vi: 'nhầm lẫn' },
                  { word: 'tonight', normal: '/təˈnaɪt/', fast: '/tˈnaɪt/', vi: 'tối nay' },
                  { word: 'tomato', normal: '/təˈmeɪtoʊ/', fast: '/tˈmeɪdoʊ/', vi: 'cà chua' },
                ].map((r) => (
                  <div key={r.word} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                    <div>
                      <strong>{r.word}</strong> ({r.vi}):{' '}
                      <span className="font-mono text-slate-400">{r.normal}</span> →{' '}
                      <span className="font-mono font-bold text-indigo-600 dark:text-indigo-300">{r.fast}</span>
                    </div>
                    <button type="button" onClick={() => speakEnglish(r.word, 'en-US', 0.95)} className="text-indigo-600"><Volume2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
            </div>

            {/* Consonant Elision */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h4 className="text-sm font-extrabold text-rose-700 dark:text-rose-300">
                2. Nuốt phụ âm /t/ &amp; /d/ giữa cụm phụ âm
              </h4>
              <div className="mt-3 space-y-2 text-xs">
                {[
                  { word: 'friendship', normal: '/ˈfrendʃɪp/', fast: '/ˈfrenʃɪp/', vi: 'tình bạn' },
                  { word: 'next door', normal: '/nekst dɔːr/', fast: '/neks dɔːr/', vi: 'nhà bên cạnh' },
                  { word: 'accepts', normal: '/əkˈsepts/', fast: '/əkˈseps/', vi: 'chấp nhận' },
                  { word: 'kept quiet', normal: '/kept ˈkwaɪət/', fast: '/kep ˈkwaɪət/', vi: 'giữ yên lặng' },
                  { word: 'spend money', normal: '/spend ˈmʌni/', fast: '/spen ˈmʌni/', vi: 'tiêu tiền' },
                  { word: 'it seemed good', normal: '/ɪt siːmd ɡʊd/', fast: '/ɪt siːm ɡʊd/', vi: 'có vẻ rất tốt' },
                ].map((r) => (
                  <div key={r.word} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                    <div>
                      <strong>{r.word}</strong> ({r.vi}):{' '}
                      <span className="font-mono text-slate-400">{r.normal}</span> →{' '}
                      <span className="font-mono font-bold text-rose-600 dark:text-rose-300">{r.fast}</span>
                    </div>
                    <button type="button" onClick={() => speakEnglish(r.word, 'en-US', 0.95)} className="text-rose-600"><Volume2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
            </div>

            {/* Of & H elision */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
              <h4 className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
                3. Nuốt /v/ trong &quot;of&quot; trước phụ âm &amp; Nuốt /h/ trong he / him / his / her
              </h4>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                {[
                  { word: 'Both of them', normal: '/boʊθ əv ðəm/', fast: '/boʊθ ə ðəm/', vi: 'cả hai người' },
                  { word: 'A lot of candies', normal: '/ə lɑːt əv ˈkændiz/', fast: '/ə lɑːt ə ˈkændiz/', vi: 'nhiều kẹo' },
                  { word: "Where's he?", normal: '/werz hiː/', fast: '/werz‿iː/', vi: 'Anh ấy đâu rồi?' },
                  { word: 'I will call her', normal: '/aɪ wɪl kɔːl hɜːr/', fast: '/aɪ wɪl kɔːl‿ər/', vi: 'Tôi sẽ gọi cho cô ấy' },
                ].map((r) => (
                  <div key={r.word} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60">
                    <div>
                      <strong>{r.word}</strong> ({r.vi})
                      <div className="font-mono">
                        <span className="text-slate-400">{r.normal}</span> →{' '}
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">{r.fast}</span>
                      </div>
                    </div>
                    <button type="button" onClick={() => speakEnglish(r.word, 'en-US', 0.92)} className="text-emerald-600"><Volume2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
