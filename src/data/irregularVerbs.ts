export type IrregularGroupId =
  | '1'
  | '2.1'
  | '2.2'
  | '2.3'
  | '2.4'
  | '2.5'
  | '2.6'
  | '3'
  | '4'
  | '5'
  | '6';

export interface IrregularVerbEntry {
  stt: number;
  v1: string;
  v2: string;
  v3: string;
  meaning: string;
  group: IrregularGroupId;
  mainGroup: '1' | '2' | '3' | '4' | '5' | '6';
}

export interface IrregularGroupMeta {
  id: IrregularGroupId;
  mainGroup: '1' | '2' | '3' | '4' | '5' | '6';
  title: string;
  shortLabel: string;
  rule: string;
  subRules?: string[];
  exception?: string;
  sampleVerbs: [string, string, string, string][];
}

export const IRREGULAR_GROUP_META: IrregularGroupMeta[] = [
  {
    id: '1',
    mainGroup: '1',
    title: 'Nhóm 1: Không thay đổi (V1 = V2 = V3)',
    shortLabel: 'Nhóm 1: V1 = V2 = V3',
    rule: 'Cả 3 cột V1, V2, V3 đều giữ nguyên giống hệt nhau.',
    sampleVerbs: [
      ['beset', 'beset', 'beset', 'bao quanh, bao vây'],
      ['bet', 'bet/betted', 'bet/betted', 'đánh cược, cá cược'],
      ['hit', 'hit', 'hit', 'đụng'],
      ['hurt', 'hurt', 'hurt', 'làm đau'],
    ],
  },
  {
    id: '2.1',
    mainGroup: '2',
    title: 'Nhóm 2.1: V2, V3 giống nhau — kết thúc bằng "-ought" hoặc "-aught"',
    shortLabel: '2.1: -ought / -aught',
    rule: 'V2 và V3 giống nhau, đều tận cùng bằng "ought" hoặc "aught".',
    sampleVerbs: [
      ['bring', 'brought', 'brought', 'mang'],
      ['buy', 'bought', 'bought', 'mua'],
      ['catch', 'caught', 'caught', 'đuổi, bắt'],
      ['teach', 'taught', 'taught', 'dạy'],
    ],
  },
  {
    id: '2.2',
    mainGroup: '2',
    title: 'Nhóm 2.2: V1 tận cùng "-ay" → V2, V3 tận cùng "-aid"',
    shortLabel: '2.2: -ay → -aid',
    rule: 'Động từ V1 kết thúc bằng -ay chuyển sang V2, V3 giống nhau kết thúc bằng -aid.',
    sampleVerbs: [
      ['lay', 'laid', 'laid', 'đặt, để'],
      ['say', 'said', 'said', 'nói'],
      ['pay', 'paid', 'paid', 'thanh toán'],
      ['repay', 'repaid', 'repaid', 'hoàn lại tiền'],
    ],
  },
  {
    id: '2.3',
    mainGroup: '2',
    title: 'Nhóm 2.3: V1 có 2 âm "ee" / "oo" → rút gọn còn 1 âm ở V2, V3',
    shortLabel: '2.3: ee/oo rút gọn',
    rule: 'Trong V1 có 2 nguyên âm giống nhau (ee / oo) → chuyển sang V2, V3 giống nhau chỉ còn 1 nguyên âm (có thể thêm -t).',
    subRules: [
      'Tận cùng V1 là -eed → V2, V3 tận cùng là -ed (feed → fed, bleed → bled)',
      'Tận cùng V1 là -eet → V2, V3 tận cùng là -et (meet → met)',
      'Tận cùng V1 là -oot → V2, V3 tận cùng là -ot (shoot → shot)',
      'Tận cùng V1 là -eel / -eep → V2, V3 tận cùng là -elt / -ept (feel → felt, creep → crept, keep → kept)',
    ],
    sampleVerbs: [
      ['creep', 'crept', 'crept', 'bò, trườn, rùng mình'],
      ['feel', 'felt', 'felt', 'cảm thấy'],
      ['feed', 'fed', 'fed', 'ăn, cho ăn'],
      ['meet', 'met', 'met', 'gặp'],
    ],
  },
  {
    id: '2.4',
    mainGroup: '2',
    title: 'Nhóm 2.4: V1 kết thúc bằng "-d" → đổi sang V2, V3 kết thúc bằng "-t"',
    shortLabel: '2.4: -d → -t',
    rule: 'Động từ V1 tận cùng chữ "d" đổi trực tiếp thành "t" ở cả V2 và V3.',
    sampleVerbs: [
      ['rend', 'rent', 'rent', 'toạc ra, xé'],
      ['rebuild', 'rebuilt', 'rebuilt', 'xây dựng lại'],
      ['spend', 'spent', 'spent', 'tiêu xài'],
      ['lend', 'lent', 'lent', 'cho vay, cho mượn'],
    ],
  },
  {
    id: '2.5',
    mainGroup: '2',
    title: 'Nhóm 2.5: V1 tận cùng "-m" hoặc "-n" → giữ nguyên V1 thêm "-t"',
    shortLabel: '2.5: -m/-n + t',
    rule: 'Động từ V1 kết thúc bằng -m hoặc -n giữ nguyên gốc V1 và thêm chữ "t" ở cuối cho V2, V3.',
    sampleVerbs: [
      ['burn', 'burnt/burned', 'burnt/burned', 'đốt, cháy'],
      ['learn', 'learnt/learned', 'learnt/learned', 'học'],
      ['mean', 'meant', 'meant', 'có nghĩa là'],
      ['dream', 'dreamt/dreamed', 'dreamt/dreamed', 'mơ, ước mơ'],
    ],
  },
  {
    id: '2.6',
    mainGroup: '2',
    title: 'Nhóm 2.6: Những từ còn lại có V2 = V3',
    shortLabel: '2.6: V2 = V3 khác',
    rule: 'Các động từ bất quy tắc khác có dạng V2 và V3 giống nhau nhưng không thuộc 5 quy tắc 2.1–2.5 (bao gồm have → had, hear → heard, make → made, find → found, stand → stood...).',
    sampleVerbs: [
      ['have', 'had', 'had', 'có'],
      ['hear', 'heard', 'heard', 'nghe'],
      ['make', 'made', 'made', 'chế tạo, làm'],
      ['find', 'found', 'found', 'tìm thấy'],
    ],
  },
  {
    id: '3',
    mainGroup: '3',
    title: 'Nhóm 3: Quy tắc 1i – 2a – 3u (V1 chứa "i" → V2 "a" → V3 "u")',
    shortLabel: 'Nhóm 3: 1i - 2a - 3u',
    rule: 'Nguyên âm "i" trong V1 đổi thành "a" ở V2 và thành "u" ở V3.',
    sampleVerbs: [
      ['ring', 'rang', 'rung', 'rung chuông'],
      ['begin', 'began', 'begun', 'bắt đầu'],
      ['drink', 'drank', 'drunk', 'uống'],
      ['sink', 'sank', 'sunk', 'chìm, đắm'],
    ],
  },
  {
    id: '4',
    mainGroup: '4',
    title: 'Nhóm 4: V1 tận cùng "-ow" → V2 "-ew" → V3 "-own"',
    shortLabel: 'Nhóm 4: -ow → -ew → -own',
    rule: 'Động từ V1 kết thúc bằng -ow chuyển sang V2 kết thúc -ew và V3 kết thúc -own.',
    sampleVerbs: [
      ['blow', 'blew', 'blown', 'thổi'],
      ['know', 'knew', 'known', 'biết'],
      ['grow', 'grew', 'grown', 'lớn, phát triển'],
      ['throw', 'threw', 'thrown', 'vứt, ném, quăng'],
    ],
  },
  {
    id: '5',
    mainGroup: '5',
    title: 'Nhóm 5: V1 tận cùng "-ear" → V2 "-ore" → V3 "-orn"',
    shortLabel: 'Nhóm 5: -ear → -ore → -orn',
    rule: 'Động từ V1 tận cùng là -ear chuyển sang V2 là -ore và V3 là -orn (hoặc -orne).',
    exception: 'Ngoại trừ: Động từ hear → heard → heard KHÔNG tuân theo quy tắc này (thuộc Nhóm 2.6).',
    sampleVerbs: [
      ['bear', 'bore', 'born', 'mang, sinh đẻ, chịu đựng'],
      ['tear', 'tore', 'torn', 'xé rách'],
      ['swear', 'swore', 'sworn', 'thề thốt'],
      ['forbear', 'forbore', 'forborne', 'nhịn, kiêng cữ'],
    ],
  },
  {
    id: '6',
    mainGroup: '6',
    title: 'Nhóm 6: Những động từ bất quy tắc còn lại',
    shortLabel: 'Nhóm 6: Còn lại',
    rule: 'Các động từ bất quy tắc có biến đổi riêng (thường V1, V2, V3 khác nhau hoặc V1 = V3 như come/become/run) không thuộc 5 nhóm trên.',
    sampleVerbs: [
      ['be', 'was/were', 'been', 'thì, là, bị, ở'],
      ['go', 'went', 'gone', 'đi'],
      ['do', 'did', 'done', 'làm'],
      ['write', 'wrote', 'written', 'viết'],
    ],
  },
];

// Danh sách đầy đủ 360 động từ bất quy tắc [v1, v2, v3, meaning]
const RAW_VERBS: [string, string, string, string][] = [
  ['abide', 'abode/abided', 'abode/abided', 'lưu trú, lưu lại'],
  ['arise', 'arose', 'arisen', 'phát sinh'],
  ['awake', 'awoke', 'awoken', 'đánh thức, thức'],
  ['backslide', 'backslid', 'backslidden/backslid', 'tái phạm'],
  ['be', 'was/were', 'been', 'thì, là, bị, ở'],
  ['bear', 'bore', 'born', 'mang, chịu đựng, sinh đẻ'],
  ['beat', 'beat', 'beaten/beat', 'đánh, đập'],
  ['become', 'became', 'become', 'trở nên'],
  ['befall', 'befell', 'befallen', 'xảy đến'],
  ['begin', 'began', 'begun', 'bắt đầu'],
  ['behold', 'beheld', 'beheld', 'ngắm nhìn'],
  ['bend', 'bent', 'bent', 'bẻ cong'],
  ['beset', 'beset', 'beset', 'bao quanh, bao vây'],
  ['bespeak', 'bespoke', 'bespoken', 'chứng tỏ'],
  ['bet', 'bet/betted', 'bet/betted', 'đánh cược, cá cược'],
  ['bid', 'bid', 'bid', 'trả giá'],
  ['bind', 'bound', 'bound', 'buộc, trói'],
  ['bite', 'bit', 'bitten', 'cắn'],
  ['bleed', 'bled', 'bled', 'chảy máu'],
  ['blow', 'blew', 'blown', 'thổi'],
  ['break', 'broke', 'broken', 'đập vỡ'],
  ['breed', 'bred', 'bred', 'nuôi, dạy dỗ'],
  ['bring', 'brought', 'brought', 'mang đến'],
  ['broadcast', 'broadcast', 'broadcast', 'phát thanh'],
  ['browbeat', 'browbeat', 'browbeaten/browbeat', 'hăm dọa'],
  ['build', 'built', 'built', 'xây dựng'],
  ['burn', 'burnt/burned', 'burnt/burned', 'đốt, cháy'],
  ['burst', 'burst', 'burst', 'nổ tung, vỡ òa'],
  ['bust', 'busted/bust', 'busted/bust', 'làm bể, làm vỡ'],
  ['buy', 'bought', 'bought', 'mua'],
  ['cast', 'cast', 'cast', 'ném, tung'],
  ['catch', 'caught', 'caught', 'bắt, chụp'],
  ['chide', 'chid/chided', 'chid/chidden/chided', 'mắng, chửi'],
  ['choose', 'chose', 'chosen', 'chọn, lựa'],
  ['cleave', 'clove/cleft/cleaved', 'cloven/cleft/cleaved', 'chẻ, tách hai'],
  ['cleave', 'clave', 'cleaved', 'dính chặt'],
  ['cling', 'clung', 'clung', 'bám vào, dính vào'],
  ['clothe', 'clothed/clad', 'clothed/clad', 'che phủ'],
  ['come', 'came', 'come', 'đến, đi đến'],
  ['cost', 'cost', 'cost', 'có giá là'],
  ['creep', 'crept', 'crept', 'bò, trườn, lẻn, rùng mình'],
  ['crossbreed', 'crossbred', 'crossbred', 'cho lai giống'],
  ['crow', 'crew/crewed', 'crowed', 'gáy (gà)'],
  ['cut', 'cut', 'cut', 'cắt, chặt'],
  ['daydream', 'daydreamt/daydreamed', 'daydreamt/daydreamed', 'nghĩ vẩn vơ, mơ mộng'],
  ['deal', 'dealt', 'dealt', 'giao thiệp'],
  ['dig', 'dug', 'dug', 'đào'],
  ['disprove', 'disproved', 'disproved/disproven', 'bác bỏ'],
  ['dive', 'dove/dived', 'dived', 'lặn, lao xuống'],
  ['do', 'did', 'done', 'làm'],
  ['draw', 'drew', 'drawn', 'vẽ, kéo'],
  ['dream', 'dreamt/dreamed', 'dreamt/dreamed', 'mơ thấy'],
  ['drink', 'drank', 'drunk', 'uống'],
  ['drive', 'drove', 'driven', 'lái xe'],
  ['dwell', 'dwelt', 'dwelt', 'trú ngụ, ở'],
  ['eat', 'ate', 'eaten', 'ăn'],
  ['fall', 'fell', 'fallen', 'ngã, rơi'],
  ['feed', 'fed', 'fed', 'cho ăn, ăn, nuôi'],
  ['feel', 'felt', 'felt', 'cảm thấy'],
  ['fight', 'fought', 'fought', 'chiến đấu'],
  ['find', 'found', 'found', 'tìm thấy, thấy'],
  ['fit', 'fitted/fit', 'fitted/fit', 'làm cho vừa, làm cho hợp'],
  ['flee', 'fled', 'fled', 'chạy trốn'],
  ['fling', 'flung', 'flung', 'tung, quăng'],
  ['fly', 'flew', 'flown', 'bay'],
  ['forbear', 'forbore', 'forborne', 'nhịn, kiêng cữ'],
  ['forbid', 'forbade/forbad', 'forbidden', 'cấm, cấm đoán'],
  ['forecast', 'forecast/forecasted', 'forecast/forecasted', 'tiên đoán'],
  ['forego (forgo)', 'forewent', 'foregone', 'bỏ, kiêng'],
  ['foresee', 'foresaw', 'foreseen', 'thấy trước'],
  ['foretell', 'foretold', 'foretold', 'đoán trước'],
  ['forget', 'forgot', 'forgotten', 'quên'],
  ['forgive', 'forgave', 'forgiven', 'tha thứ'],
  ['forsake', 'forsook', 'forsaken', 'ruồng bỏ'],
  ['freeze', 'froze', 'frozen', '(làm) đông lại'],
  ['frostbite', 'frostbit', 'frostbitten', 'bỏng lạnh'],
  ['get', 'got', 'got/gotten', 'có được'],
  ['gild', 'gilt/gilded', 'gilt/gilded', 'mạ vàng'],
  ['gird', 'girt/girded', 'girt/girded', 'đeo vào'],
  ['give', 'gave', 'given', 'cho'],
  ['go', 'went', 'gone', 'đi'],
  ['grind', 'ground', 'ground', 'nghiền, xay'],
  ['grow', 'grew', 'grown', 'mọc, trồng, phát triển'],
  ['hand-feed', 'hand-fed', 'hand-fed', 'cho ăn bằng tay'],
  ['handwrite', 'handwrote', 'handwritten', 'viết tay'],
  ['hang', 'hung', 'hung', 'móc lên, treo lên'],
  ['have', 'had', 'had', 'có'],
  ['hear', 'heard', 'heard', 'nghe (Ngoại lệ của nhóm -ear)'],
  ['heave', 'hove/heaved', 'hove/heaved', 'trục lên'],
  ['hew', 'hewed', 'hewn/hewed', 'chặt, đốn'],
  ['hide', 'hid', 'hidden', 'giấu, trốn, nấp'],
  ['hit', 'hit', 'hit', 'đụng'],
  ['hurt', 'hurt', 'hurt', 'làm đau'],
  ['inbreed', 'inbred', 'inbred', 'lai giống cận huyết'],
  ['inlay', 'inlaid', 'inlaid', 'cẩn, khảm'],
  ['input', 'input', 'input', 'đưa vào'],
  ['inset', 'inset', 'inset', 'dát, ghép'],
  ['interbreed', 'interbred', 'interbred', 'giao phối, lai giống'],
  ['interweave', 'interwove/interweaved', 'interwoven/interweaved', 'trộn lẫn, xen lẫn'],
  ['interwind', 'interwound', 'interwound', 'cuộn vào, quấn vào'],
  ['jerry-build', 'jerry-built', 'jerry-built', 'xây dựng cẩu thả'],
  ['keep', 'kept', 'kept', 'giữ'],
  ['kneel', 'knelt/kneeled', 'knelt/kneeled', 'quỳ'],
  ['knit', 'knit/knitted', 'knit/knitted', 'đan'],
  ['know', 'knew', 'known', 'biết, quen biết'],
  ['lay', 'laid', 'laid', 'đặt, để'],
  ['lead', 'led', 'led', 'dẫn dắt, lãnh đạo'],
  ['lean', 'leant/leaned', 'leant/leaned', 'dựa, tựa'],
  ['leap', 'leapt', 'leapt', 'nhảy, nhảy qua'],
  ['learn', 'learnt/learned', 'learnt/learned', 'học, được biết'],
  ['leave', 'left', 'left', 'ra đi, để lại'],
  ['lend', 'lent', 'lent', 'cho mượn, cho vay'],
  ['let', 'let', 'let', 'cho phép, để cho'],
  ['lie', 'lay', 'lain', 'nằm'],
  ['light', 'lit/lighted', 'lit/lighted', 'thắp sáng'],
  ['lip-read', 'lip-read', 'lip-read', 'mấp máy môi'],
  ['lose', 'lost', 'lost', 'làm mất, mất'],
  ['make', 'made', 'made', 'chế tạo, sản xuất'],
  ['mean', 'meant', 'meant', 'có nghĩa là'],
  ['meet', 'met', 'met', 'gặp mặt'],
  ['miscast', 'miscast', 'miscast', 'chọn vai đóng không hợp'],
  ['misdeal', 'misdealt', 'misdealt', 'chia lộn bài, chia bài sai'],
  ['misdo', 'misdid', 'misdone', 'phạm lỗi'],
  ['mishear', 'misheard', 'misheard', 'nghe nhầm'],
  ['mislay', 'mislaid', 'mislaid', 'để lạc mất'],
  ['mislead', 'misled', 'misled', 'làm lạc đường'],
  ['mislearn', 'mislearnt/mislearned', 'mislearnt/mislearned', 'học nhầm'],
  ['misread', 'misread', 'misread', 'đọc sai'],
  ['misset', 'misset', 'misset', 'đặt sai chỗ'],
  ['misspeak', 'misspoke', 'misspoken', 'nói sai'],
  ['misspell', 'misspelt', 'misspelt', 'viết sai chính tả'],
  ['misspend', 'misspent', 'misspent', 'tiêu phí, bỏ phí'],
  ['mistake', 'mistook', 'mistaken', 'phạm lỗi, lầm lẫn'],
  ['misteach', 'mistaught', 'mistaught', 'dạy sai'],
  ['misunderstand', 'misunderstood', 'misunderstood', 'hiểu lầm'],
  ['miswrite', 'miswrote', 'miswritten', 'viết sai'],
  ['mow', 'mowed', 'mown/mowed', 'cắt cỏ'],
  ['offset', 'offset', 'offset', 'đền bù'],
  ['outbid', 'outbid', 'outbid', 'trả hơn giá'],
  ['outbreed', 'outbred', 'outbred', 'giao phối xa'],
  ['outdo', 'outdid', 'outdone', 'làm giỏi hơn'],
  ['outdraw', 'outdrew', 'outdrawn', 'rút súng ra nhanh hơn'],
  ['outdrink', 'outdrank', 'outdrunk', 'uống quá chén'],
  ['outdrive', 'outdrove', 'outdriven', 'lái nhanh hơn'],
  ['outfight', 'outfought', 'outfought', 'đánh giỏi hơn'],
  ['outfly', 'outflew', 'outflown', 'bay cao/xa hơn'],
  ['outgrow', 'outgrew', 'outgrown', 'lớn nhanh hơn'],
  ['outleap', 'outleaped/outleapt', 'outleaped/outleapt', 'nhảy cao/xa hơn'],
  ['outlie', 'outlied', 'outlied', 'nói dối'],
  ['output', 'output', 'output', 'cho ra (dữ kiện)'],
  ['outride', 'outrode', 'outridden', 'cưỡi ngựa giỏi hơn'],
  ['outrun', 'outran', 'outrun', 'chạy nhanh hơn, vượt giá'],
  ['outsell', 'outsold', 'outsold', 'bán nhanh hơn'],
  ['outshine', 'outshined/outshone', 'outshined/outshone', 'sáng hơn, rạng rỡ hơn'],
  ['outshoot', 'outshot', 'outshot', 'bắn giỏi hơn, nảy mầm'],
  ['outsing', 'outsang', 'outsung', 'hát hay hơn'],
  ['outsit', 'outsat', 'outsat', 'ngồi lâu hơn'],
  ['outsleep', 'outslept', 'outslept', 'ngủ lâu/muộn hơn'],
  ['outsmell', 'outsmelled/outsmelt', 'outsmelled/outsmelt', 'đánh hơi, sặc mùi'],
  ['outspeak', 'outspoke', 'outspoken', 'nói nhiều/dài/to hơn'],
  ['outspeed', 'outsped', 'outsped', 'đi/chạy nhanh hơn'],
  ['outspend', 'outspent', 'outspent', 'tiêu tiền nhiều hơn'],
  ['outswear', 'outswore', 'outsworn', 'nguyền rủa nhiều hơn'],
  ['outswim', 'outswam', 'outswum', 'bơi giỏi hơn'],
  ['outthink', 'outthought', 'outthought', 'suy nghĩ nhanh hơn'],
  ['outthrow', 'outthrew', 'outthrown', 'ném nhanh hơn'],
  ['outwrite', 'outwrote', 'outwritten', 'viết nhanh hơn'],
  ['overbid', 'overbid', 'overbid', 'trả giá/bỏ thầu cao hơn'],
  ['overbreed', 'overbred', 'overbred', 'nuôi quá nhiều'],
  ['overbuild', 'overbuilt', 'overbuilt', 'xây quá nhiều'],
  ['overbuy', 'overbought', 'overbought', 'mua quá nhiều'],
  ['overcome', 'overcame', 'overcome', 'khắc phục'],
  ['overdo', 'overdid', 'overdone', 'dùng quá mức, làm quá'],
  ['overdraw', 'overdrew', 'overdrawn', 'rút quá số tiền, phóng đại'],
  ['overdrink', 'overdrank', 'overdrunk', 'uống quá nhiều'],
  ['overeat', 'overate', 'overeaten', 'ăn quá nhiều'],
  ['overfeed', 'overfed', 'overfed', 'cho ăn quá mức'],
  ['overfly', 'overflew', 'overflown', 'bay qua'],
  ['overhang', 'overhung', 'overhung', 'nhô lên trên, treo lơ lửng'],
  ['overhear', 'overheard', 'overheard', 'nghe trộm'],
  ['overlay', 'overlaid', 'overlaid', 'phủ lên'],
  ['overpay', 'overpaid', 'overpaid', 'trả quá tiền'],
  ['override', 'overrode', 'overridden', 'lạm quyền'],
  ['overrun', 'overran', 'overrun', 'tràn ngập'],
  ['oversee', 'oversaw', 'overseen', 'trông nom'],
  ['oversell', 'oversold', 'oversold', 'bán quá mức'],
  ['oversew', 'oversewed', 'oversewn/oversewed', 'may nối vắt'],
  ['overshoot', 'overshot', 'overshot', 'đi quá đích'],
  ['oversleep', 'overslept', 'overslept', 'ngủ quên'],
  ['overspeak', 'overspoke', 'overspoken', 'nói quá nhiều, nói lấn át'],
  ['overspend', 'overspent', 'overspent', 'tiêu quá lố'],
  ['overspill', 'overspilled/overspilt', 'overspilled/overspilt', 'đổ, làm tràn'],
  ['overtake', 'overtook', 'overtaken', 'đuổi bắt kịp'],
  ['overthink', 'overthought', 'overthought', 'tính trước nhiều quá'],
  ['overthrow', 'overthrew', 'overthrown', 'lật đổ'],
  ['overwind', 'overwound', 'overwound', 'lên dây (đồng hồ) quá chặt'],
  ['overwrite', 'overwrote', 'overwritten', 'viết dài quá, viết đè lên'],
  ['partake', 'partook', 'partaken', 'tham gia, dự phần'],
  ['pay', 'paid', 'paid', 'trả (tiền), thanh toán'],
  ['plead', 'pleaded/pled', 'pleaded/pled', 'bào chữa, biện hộ'],
  ['prebuild', 'prebuilt', 'prebuilt', 'làm nhà tiền chế'],
  ['predo', 'predid', 'predone', 'làm trước'],
  ['premake', 'premade', 'premade', 'làm trước'],
  ['prepay', 'prepaid', 'prepaid', 'trả trước'],
  ['presell', 'presold', 'presold', 'bán trước thời gian rao báo'],
  ['preset', 'preset', 'preset', 'thiết lập sẵn, cài đặt sẵn'],
  ['preshrink', 'preshrank', 'preshrunk', 'ngâm cho vải co trước khi may'],
  ['proofread', 'proofread', 'proofread', 'đọc bản thảo trước khi in'],
  ['prove', 'proved', 'proven/proved', 'chứng minh'],
  ['put', 'put', 'put', 'đặt, để'],
  ['quick-freeze', 'quick-froze', 'quick-frozen', 'kết đông nhanh'],
  ['quit', 'quit/quitted', 'quit/quitted', 'bỏ'],
  ['read', 'read', 'read', 'đọc'],
  ['reawake', 'reawoke', 'reawaken', 'đánh thức 1 lần nữa'],
  ['rebid', 'rebid', 'rebid', 'trả giá, bỏ thầu lại'],
  ['rebind', 'rebound', 'rebound', 'buộc lại, đóng lại'],
  ['rebroadcast', 'rebroadcast/rebroadcasted', 'rebroadcast/rebroadcasted', 'phát thanh lại'],
  ['rebuild', 'rebuilt', 'rebuilt', 'xây dựng lại'],
  ['recast', 'recast', 'recast', 'đúc lại'],
  ['recut', 'recut', 'recut', 'cắt lại, băm lại'],
  ['redeal', 'redealt', 'redealt', 'phát bài lại'],
  ['redo', 'redid', 'redone', 'làm lại'],
  ['redraw', 'redrew', 'redrawn', 'vẽ lại, kéo ngược lại'],
  ['refit', 'refitted/refit', 'refitted/refit', 'lắp lại, trang bị lại'],
  ['regrind', 'reground', 'reground', 'mài sắc lại'],
  ['regrow', 'regrew', 'regrown', 'trồng lại'],
  ['rehang', 'rehung', 'rehung', 'treo lại'],
  ['rehear', 'reheard', 'reheard', 'nghe trình bày lại'],
  ['reknit', 'reknitted/reknit', 'reknitted/reknit', 'đan lại'],
  ['relay', 'relaid', 'relaid', 'đặt lại'],
  ['relay', 'relayed', 'relayed', 'truyền âm lại'],
  ['relearn', 'relearnt/relearned', 'relearnt/relearned', 'học lại'],
  ['relight', 'relit/relighted', 'relit/relighted', 'thắp sáng lại'],
  ['remake', 'remade', 'remade', 'làm lại, chế tạo lại'],
  ['rend', 'rent', 'rent', 'toạc ra, xé'],
  ['repay', 'repaid', 'repaid', 'hoàn tiền lại'],
  ['reread', 'reread', 'reread', 'đọc lại'],
  ['rerun', 'reran', 'rerun', 'chiếu lại, phát lại'],
  ['resell', 'resold', 'resold', 'bán lại'],
  ['resend', 'resent', 'resent', 'gửi lại'],
  ['reset', 'reset', 'reset', 'đặt lại, lắp lại'],
  ['resew', 'resewed', 'resewn/resewed', 'may/khâu lại'],
  ['retake', 'retook', 'retaken', 'chiếm lại, tái chiếm'],
  ['reteach', 'retaught', 'retaught', 'dạy lại'],
  ['retear', 'retore', 'retorn', 'xé lại'],
  ['retell', 'retold', 'retold', 'kể lại'],
  ['rethink', 'rethought', 'rethought', 'suy tính lại'],
  ['retread', 'retread', 'retread', 'đạp lại, bọc lại lốp'],
  ['retrofit', 'retrofitted/retrofit', 'retrofitted/retrofit', 'trang bị thêm bộ phận mới'],
  ['rewake', 'rewoke/rewaked', 'rewaken/rewaked', 'đánh thức lại'],
  ['rewear', 'rewore', 'reworn', 'mặc lại'],
  ['reweave', 'rewove/reweaved', 'rewoven/reweaved', 'dệt lại'],
  ['rewed', 'rewed/rewedded', 'rewed/rewedded', 'kết hôn lại'],
  ['rewet', 'rewet/rewetted', 'rewet/rewetted', 'làm ướt lại'],
  ['rewin', 'rewon', 'rewon', 'thắng lại'],
  ['rewind', 'rewound', 'rewound', 'cuốn lại, lên dây lại'],
  ['rewrite', 'rewrote', 'rewritten', 'viết lại'],
  ['rid', 'rid', 'rid', 'giải thoát'],
  ['ride', 'rode', 'ridden', 'cưỡi'],
  ['ring', 'rang', 'rung', 'rung chuông'],
  ['rise', 'rose', 'risen', 'đứng dậy, mọc'],
  ['roughcast', 'roughcast', 'roughcast', 'tạo hình phỏng chừng'],
  ['run', 'ran', 'run', 'chạy'],
  ['sand-cast', 'sand-cast', 'sand-cast', 'đúc bằng khuôn cát'],
  ['saw', 'sawed', 'sawn', 'cưa'],
  ['say', 'said', 'said', 'nói'],
  ['see', 'saw', 'seen', 'nhìn thấy'],
  ['seek', 'sought', 'sought', 'tìm kiếm'],
  ['sell', 'sold', 'sold', 'bán'],
  ['send', 'sent', 'sent', 'gửi'],
  ['set', 'set', 'set', 'đặt, thiết lập'],
  ['sew', 'sewed', 'sewn/sewed', 'may'],
  ['shake', 'shook', 'shaken', 'lay, lắc'],
  ['shave', 'shaved', 'shaved/shaven', 'cạo (râu, mặt)'],
  ['shear', 'sheared', 'shorn', 'xén lông (cừu)'],
  ['shed', 'shed', 'shed', 'rơi, rụng'],
  ['shine', 'shone', 'shone', 'chiếu sáng'],
  ['shit', 'shit/shat/shitted', 'shit/shat/shitted', 'đi đại tiện'],
  ['shoot', 'shot', 'shot', 'bắn'],
  ['show', 'showed', 'shown/showed', 'cho xem'],
  ['shrink', 'shrank', 'shrunk', 'co rút'],
  ['shut', 'shut', 'shut', 'đóng lại'],
  ['sight-read', 'sight-read', 'sight-read', 'đọc/chơi nhạc không cần xem trước'],
  ['sing', 'sang', 'sung', 'ca hát'],
  ['sink', 'sank', 'sunk', 'chìm, lặn'],
  ['sit', 'sat', 'sat', 'ngồi'],
  ['slay', 'slew', 'slain', 'sát hại, giết hại'],
  ['sleep', 'slept', 'slept', 'ngủ'],
  ['slide', 'slid', 'slid', 'trượt, lướt'],
  ['sling', 'slung', 'slung', 'ném mạnh'],
  ['slink', 'slunk', 'slunk', 'lẻn đi'],
  ['slit', 'slit', 'slit', 'rạch, khứa'],
  ['smell', 'smelt', 'smelt', 'ngửi'],
  ['smite', 'smote', 'smitten', 'đập mạnh'],
  ['sneak', 'sneaked/snuck', 'sneaked/snuck', 'trốn, lén'],
  ['speak', 'spoke', 'spoken', 'nói'],
  ['speed', 'sped/speeded', 'sped/speeded', 'chạy vụt'],
  ['spell', 'spelt/spelled', 'spelt/spelled', 'đánh vần'],
  ['spend', 'spent', 'spent', 'tiêu xài'],
  ['spill', 'spilt/spilled', 'spilt/spilled', 'tràn, đổ ra'],
  ['spin', 'spun/span', 'spun', 'quay sợi'],
  ['spoil', 'spoilt/spoiled', 'spoilt/spoiled', 'làm hỏng'],
  ['spread', 'spread', 'spread', 'lan truyền'],
  ['stand', 'stood', 'stood', 'đứng'],
  ['steal', 'stole', 'stolen', 'đánh cắp'],
  ['stick', 'stuck', 'stuck', 'ghim vào, đính'],
  ['sting', 'stung', 'stung', 'châm, chích, đốt'],
  ['stink', 'stank/stunk', 'stunk', 'bốc mùi hôi'],
  ['stride', 'strode', 'stridden', 'bước sải'],
  ['strike', 'struck', 'struck', 'đánh đập'],
  ['string', 'strung', 'strung', 'gắn dây vào'],
  ['sunburn', 'sunburnt/sunburned', 'sunburnt/sunburned', 'cháy nắng'],
  ['swear', 'swore', 'sworn', 'tuyên thệ, thề thốt'],
  ['sweat', 'sweat/sweated', 'sweat/sweated', 'đổ mồ hôi'],
  ['sweep', 'swept', 'swept', 'quét'],
  ['swell', 'swelled', 'swollen/swelled', 'phồng, sưng'],
  ['swim', 'swam', 'swum', 'bơi lội'],
  ['swing', 'swung', 'swung', 'đong đưa'],
  ['take', 'took', 'taken', 'cầm, lấy'],
  ['teach', 'taught', 'taught', 'dạy, giảng dạy'],
  ['tear', 'tore', 'torn', 'xé, rách'],
  ['telecast', 'telecast', 'telecast', 'phát đi bằng truyền hình'],
  ['tell', 'told', 'told', 'kể, bảo'],
  ['think', 'thought', 'thought', 'suy nghĩ'],
  ['throw', 'threw', 'thrown', 'ném, liệng, quăng'],
  ['thrust', 'thrust', 'thrust', 'thọc, nhấn'],
  ['tread', 'trod', 'trodden/trod', 'giẫm, đạp'],
  ['typewrite', 'typewrote', 'typewritten', 'đánh máy'],
  ['unbend', 'unbent', 'unbent', 'làm thẳng lại'],
  ['unbind', 'unbound', 'unbound', 'mở, tháo ra'],
  ['unclothe', 'unclothed/unclad', 'unclothed/unclad', 'cởi áo, lột trần'],
  ['undercut', 'undercut', 'undercut', 'ra giá rẻ hơn'],
  ['underfeed', 'underfed', 'underfed', 'cho ăn đói, thiếu ăn'],
  ['undergo', 'underwent', 'undergone', 'kinh qua'],
  ['underlie', 'underlay', 'underlain', 'nằm dưới'],
  ['understand', 'understood', 'understood', 'hiểu'],
  ['undertake', 'undertook', 'undertaken', 'đảm nhận'],
  ['underwrite', 'underwrote', 'underwritten', 'bảo hiểm'],
  ['undo', 'undid', 'undone', 'tháo ra'],
  ['unfreeze', 'unfroze', 'unfrozen', 'làm tan đông'],
  ['unhang', 'unhung', 'unhung', 'hạ xuống, bỏ xuống'],
  ['unhide', 'unhid', 'unhidden', 'hiển thị, không ẩn'],
  ['unlearn', 'unlearnt/unlearned', 'unlearnt/unlearned', 'gạt bỏ, quên'],
  ['unspin', 'unspun', 'unspun', 'quay ngược'],
  ['unwind', 'unwound', 'unwound', 'tháo ra'],
  ['uphold', 'upheld', 'upheld', 'ủng hộ'],
  ['upset', 'upset', 'upset', 'đánh đổ, lật đổ'],
  ['wake', 'woke/waked', 'woken/waked', 'thức giấc'],
  ['wear', 'wore', 'worn', 'mặc'],
  ['wed', 'wed/wedded', 'wed/wedded', 'kết hôn'],
  ['weep', 'wept', 'wept', 'khóc'],
  ['wet', 'wet/wetted', 'wet/wetted', 'làm ướt'],
  ['win', 'won', 'won', 'thắng, chiến thắng'],
  ['wind', 'wound', 'wound', 'quấn'],
  ['withdraw', 'withdrew', 'withdrawn', 'rút lui'],
  ['withhold', 'withheld', 'withheld', 'từ khước'],
  ['withstand', 'withstood', 'withstood', 'cầm cự'],
  ['work', 'worked/wrought', 'worked/wrought', 'rèn, nhào nặn đất'],
  ['wring', 'wrung', 'wrung', 'vặn, siết chặt'],
  ['write', 'wrote', 'written', 'viết'],
];

function classifyVerb(v1Raw: string, v2Raw: string, v3Raw: string): IrregularGroupId {
  const v1 = v1Raw.toLowerCase().trim();
  const v2Forms = v2Raw.toLowerCase().split('/').map((s) => s.trim());
  const v3Forms = v3Raw.toLowerCase().split('/').map((s) => s.trim());
  const v2 = v2Forms[0];
  const v3 = v3Forms[0];

  // Nhóm 1: V1 = V2 = V3 (tồn tại dạng trùng cả 3 cột và V2 === V3)
  if (v2Raw === v3Raw && v2Forms.includes(v1) && v3Forms.includes(v1)) {
    return '1';
  }

  // Nhóm 3: 1i - 2a - 3u
  if (
    v1.includes('i') &&
    v2 !== v3 &&
    v2.replace(/a(?!.*a)/, 'i') === v1 &&
    v3.replace(/u(?!.*u)/, 'i') === v1
  ) {
    return '3';
  }

  // Nhóm 4: -ow -> -ew -> -own
  if (v1.endsWith('ow') && v2.endsWith('ew') && v3.endsWith('own')) {
    return '4';
  }

  // Nhóm 5: -ear -> -ore -> -orn / -orne (loại trừ hear -> heard -> heard)
  if (v1.endsWith('ear') && v2.endsWith('ore') && (v3.endsWith('orn') || v3.endsWith('orne'))) {
    return '5';
  }

  // Nhóm 2: V2 === V3
  if (v2Raw.toLowerCase() === v3Raw.toLowerCase()) {
    // 2.1: -ought / -aught
    if (v2.endsWith('ought') || v2.endsWith('aught')) {
      return '2.1';
    }
    // 2.2: -ay -> -aid
    if (v1.endsWith('ay') && v2.endsWith('aid')) {
      return '2.2';
    }
    // 2.3: ee/oo rút gọn (eed->ed, eet->et, oot->ot, eel->elt, eep->ept, flee->fled)
    if (
      (v1.endsWith('eed') && v2.endsWith('ed')) ||
      (v1.endsWith('eet') && v2.endsWith('et')) ||
      (v1.endsWith('oot') && v2.endsWith('ot')) ||
      (v1.endsWith('eel') && v2.endsWith('elt')) ||
      (v1.endsWith('eep') && v2.endsWith('ept')) ||
      (v1 === 'flee' && v2 === 'fled')
    ) {
      return '2.3';
    }
    // 2.4: -d -> -t
    if (v1.endsWith('d') && v2.endsWith('t') && v1.slice(0, -1) === v2.slice(0, -1)) {
      return '2.4';
    }
    // 2.5: -m / -n -> giữ nguyên V1 + t
    if ((v1.endsWith('m') || v1.endsWith('n')) && v2Forms.includes(`${v1}t`)) {
      return '2.5';
    }
    // 2.6: V2 = V3 còn lại
    return '2.6';
  }

  // Nhóm 6: Các động từ bất quy tắc còn lại
  return '6';
}

export const FULL_IRREGULAR_VERBS: IrregularVerbEntry[] = RAW_VERBS.map(
  ([v1, v2, v3, meaning], idx) => {
    const group = classifyVerb(v1, v2, v3);
    const mainGroup = group.startsWith('2')
      ? '2'
      : (group as '1' | '2' | '3' | '4' | '5' | '6');
    return {
      stt: idx + 1,
      v1,
      v2,
      v3,
      meaning,
      group,
      mainGroup,
    };
  }
);
