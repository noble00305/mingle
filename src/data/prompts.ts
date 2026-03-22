// ============================================================
// 프롬프트 질문 데이터 (25개, 5차원 × 5개)
// ============================================================

export interface Prompt {
  id: number;
  text: string;
  category: 'values' | 'lifestyle' | 'communication' | 'interest' | 'depth';
  required: boolean; // 온보딩 시 필수 답변 여부
}

export const PROMPTS: Prompt[] = [
  // ── 가치관 (values) ──────────────────────────────
  { id: 1,  text: '내 인생에서 절대 타협 못하는 가치는?',                    category: 'values',        required: true },
  { id: 2,  text: '연인에게 가장 중요하다고 생각하는 한 가지는?',             category: 'values',        required: false },
  { id: 3,  text: '10년 후 나는 어떤 사람이고 싶나요?',                       category: 'values',        required: false },
  { id: 4,  text: '돈과 시간 중 하나만 무한히 가질 수 있다면?',               category: 'values',        required: false },
  { id: 5,  text: '가족이란 나에게 어떤 의미인가요?',                         category: 'values',        required: false },

  // ── 라이프스타일 (lifestyle) ──────────────────────
  { id: 6,  text: '이상적인 주말 하루를 시간대별로 그려본다면?',               category: 'lifestyle',     required: true },
  { id: 7,  text: '퇴근 후 집에 오면 가장 먼저 하는 일은?',                   category: 'lifestyle',     required: false },
  { id: 8,  text: '여행 스타일은? (계획파 vs 즉흥파, 도시 vs 자연)',           category: 'lifestyle',     required: false },
  { id: 9,  text: '혼자만의 시간 vs 함께하는 시간, 어디에 더 에너지가 충전돼요?', category: 'lifestyle',  required: false },
  { id: 10, text: '요즘 빠져있는 음식이나 카페가 있다면?',                     category: 'lifestyle',     required: false },

  // ── 소통 (communication) ─────────────────────────
  { id: 11, text: '상대방과 갈등이 생기면 어떻게 풀어가나요?',                 category: 'communication', required: true },
  { id: 12, text: '연락 스타일은? (빈도, 전화 vs 문자, 답장 속도)',            category: 'communication', required: false },
  { id: 13, text: '상대방에게 서운할 때 바로 말하는 편인가요?',                category: 'communication', required: false },
  { id: 14, text: '대화할 때 가장 매력을 느끼는 순간은?',                      category: 'communication', required: false },
  { id: 15, text: '침묵이 편한 사이가 좋은가요, 수다스러운 사이가 좋은가요?',   category: 'communication', required: false },

  // ── 관심사 (interest) ────────────────────────────
  { id: 16, text: '요즘 가장 몰두하고 있는 것은?',                            category: 'interest',      required: true },
  { id: 17, text: '최근에 봤던 영화/드라마/책 중 추천하고 싶은 건?',            category: 'interest',      required: false },
  { id: 18, text: '배워보고 싶은 것이 있다면?',                                category: 'interest',      required: false },
  { id: 19, text: '버킷리스트 TOP 3는?',                                      category: 'interest',      required: false },
  { id: 20, text: '돈 걱정 없이 1년을 보낼 수 있다면 뭘 하고 싶어요?',         category: 'interest',      required: false },

  // ── 정서적 깊이 (depth) ──────────────────────────
  { id: 21, text: '최근 가장 감동받았던 순간은?',                              category: 'depth',         required: true },
  { id: 22, text: '인생에서 가장 큰 전환점이 된 경험은?',                      category: 'depth',         required: false },
  { id: 23, text: '가장 창피했던 순간을 한 문장으로?',                         category: 'depth',         required: false },
  { id: 24, text: '나를 가장 잘 아는 친구가 나를 한마디로 표현한다면?',         category: 'depth',         required: false },
  { id: 25, text: '살면서 가장 용기 냈던 순간은?',                             category: 'depth',         required: false },
];

// 필수 프롬프트 (온보딩 시 무조건 답변)
export const REQUIRED_PROMPTS = PROMPTS.filter(p => p.required);

// 선택 프롬프트 (온보딩 시 + 프로필 수정 시 자유 선택)
export const OPTIONAL_PROMPTS = PROMPTS.filter(p => !p.required);

// 카테고리 한글 라벨
export const CATEGORY_LABELS: Record<string, string> = {
  values: '가치관',
  lifestyle: '라이프스타일',
  communication: '소통',
  interest: '관심사',
  depth: '정서적 깊이',
};
