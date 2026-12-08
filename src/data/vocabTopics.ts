import { CefrLevel } from '../types';

export interface VocabTopicMeta {
  id: string;
  nameVi: string;
  nameEn: string;
  description: string;
  emoji: string;
  targetCount: number; // 15 chủ đề x 200 từ = 3000 từ thông dụng
  color: string;
}

export interface VocabWord {
  id: string;
  topicId: string;
  word: string;
  ipa: string;
  pos: string; // n, v, adj, adv, phr...
  level: CefrLevel;
  meaning: string;
  exampleEn: string;
  exampleVi: string;
  source?: 'builtin' | 'ai' | 'manual';
}

export const VOCAB_TOPICS: VocabTopicMeta[] = [
  {
    id: 'family-people',
    nameVi: 'Gia đình & Con người',
    nameEn: 'Family & People',
    description: 'Mối quan hệ gia đình, bạn bè, các giai đoạn cuộc đời.',
    emoji: '👨‍👩‍👧‍👦',
    targetCount: 200,
    color: 'indigo',
  },
  {
    id: 'daily-routine',
    nameVi: 'Đời sống & Sinh hoạt hằng ngày',
    nameEn: 'Daily Life & Routine',
    description: 'Hoạt động thường nhật, thói quen, giao tiếp cơ bản.',
    emoji: '☀️',
    targetCount: 200,
    color: 'amber',
  },
  {
    id: 'work-career',
    nameVi: 'Công việc & Sự nghiệp',
    nameEn: 'Work & Career',
    description: 'Nghề nghiệp, văn phòng, tuyển dụng và kỹ năng làm việc.',
    emoji: '💼',
    targetCount: 200,
    color: 'sky',
  },
  {
    id: 'education-study',
    nameVi: 'Học tập & Giáo dục',
    nameEn: 'Education & Study',
    description: 'Trường học, thi cử, kiến thức và nghiên cứu.',
    emoji: '🎓',
    targetCount: 200,
    color: 'emerald',
  },
  {
    id: 'food-drink',
    nameVi: 'Ẩm thực & Đồ uống',
    nameEn: 'Food & Drink',
    description: 'Món ăn, nguyên liệu, nấu nướng và nhà hàng.',
    emoji: '🍜',
    targetCount: 200,
    color: 'rose',
  },
  {
    id: 'travel-transport',
    nameVi: 'Du lịch & Giao thông',
    nameEn: 'Travel & Transport',
    description: 'Phương tiện đi lại, khách sạn, sân bay và khám phá.',
    emoji: '✈️',
    targetCount: 200,
    color: 'sky',
  },
  {
    id: 'health-body',
    nameVi: 'Sức khỏe & Cơ thể',
    nameEn: 'Health & Body',
    description: 'Chăm sóc sức khỏe, bệnh viện, triệu chứng và dinh dưỡng.',
    emoji: '🩺',
    targetCount: 200,
    color: 'emerald',
  },
  {
    id: 'technology-media',
    nameVi: 'Công nghệ & Truyền thông',
    nameEn: 'Technology & Media',
    description: 'Máy tính, internet, phần mềm và mạng xã hội.',
    emoji: '💻',
    targetCount: 200,
    color: 'indigo',
  },
  {
    id: 'shopping-money',
    nameVi: 'Mua sắm & Tài chính',
    nameEn: 'Shopping & Money',
    description: 'Giá cả, thanh toán, ngân hàng, kinh doanh và tiết kiệm.',
    emoji: '🛍️',
    targetCount: 200,
    color: 'amber',
  },
  {
    id: 'home-city',
    nameVi: 'Nhà cửa & Đô thị',
    nameEn: 'Home & City',
    description: 'Không gian sống, nội thất, đường phố và cộng đồng.',
    emoji: '🏠',
    targetCount: 200,
    color: 'rose',
  },
  {
    id: 'nature-weather',
    nameVi: 'Thiên nhiên & Thời tiết',
    nameEn: 'Nature & Weather',
    description: 'Khí hậu, môi trường, động thực vật và cảnh quan.',
    emoji: '🌿',
    targetCount: 200,
    color: 'emerald',
  },
  {
    id: 'emotions-personality',
    nameVi: 'Cảm xúc & Tính cách',
    nameEn: 'Emotions & Personality',
    description: 'Tâm trạng, phẩm chất con người và thái độ sống.',
    emoji: '💬',
    targetCount: 200,
    color: 'indigo',
  },
  {
    id: 'sports-hobbies',
    nameVi: 'Thể thao & Giải trí',
    nameEn: 'Sports & Leisure',
    description: 'Sở thích, âm nhạc, điện ảnh, thể dục và du ngoạn.',
    emoji: '⚽',
    targetCount: 200,
    color: 'sky',
  },
  {
    id: 'society-law',
    nameVi: 'Xã hội & Pháp luật',
    nameEn: 'Society & Global Issues',
    description: 'Cộng đồng, văn hóa, luật pháp và vấn đề toàn cầu.',
    emoji: '🌍',
    targetCount: 200,
    color: 'amber',
  },
  {
    id: 'common-verbs-adj',
    nameVi: 'Động từ & Tính từ cốt lõi',
    nameEn: 'Core Verbs & Adjectives',
    description: 'Các động từ, tính từ, trạng từ tần suất cao nhất trong giao tiếp.',
    emoji: '⚡',
    targetCount: 200,
    color: 'rose',
  },
];

export type CompactVocabTuple = [
  topicId: string,
  word: string,
  ipa: string,
  pos: string,
  level: CefrLevel,
  meaning: string,
  exampleEn: string,
  exampleVi: string,
];
