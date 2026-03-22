// ============================================================
// VIBE SCORE ENGINE (순수 로직 - DB 의존성 없음)
// Core matching algorithm: 5-dimension compatibility scoring
// Weights: values(30%) lifestyle(25%) communication(20%) interest(15%) depth(10%)
// ============================================================

import type { VibeDimensions, PromptAnswer, PromptQuestion } from '../types';

// Keyword dictionaries for each dimension (Korean NLP simplified)
const DIMENSION_KEYWORDS: Record<string, string[]> = {
  values: [
    '존중', '신뢰', '정직', '자유', '독립', '가족', '성장', '도전', '안정',
    '타협', '원칙', '배려', '공정', '진정성', '책임', '소신', '가치',
    '연인', '중요', '미래', '사람', '돈', '시간', '의미', '소중',
  ],
  lifestyle: [
    '운동', '요리', '여행', '독서', '카페', '산책', '음악', '영화', '게임',
    '러닝', '등산', '요가', '캠핑', '맛집', '주말', '취미', '일상',
    '아침', '저녁', '집', '밖', '혼자', '같이', '느긋', '부지런',
    '퇴근', '계획', '즉흥', '도시', '자연', '에너지', '충전', '음식',
  ],
  communication: [
    '솔직', '차분', '대화', '경청', '공감', '이해', '표현', '시간',
    '감정', '정리', '직접', '대면', '문자', '전화', '돌려', '직설',
    '갈등', '해결', '대응', '반응', '논리', '감성', '연락', '답장',
    '서운', '침묵', '수다', '매력', '편한',
  ],
  interest: [
    '몰두', '관심', '빠져', '좋아', '즐기', '취미', '배우', '도전',
    '요즘', '최근', '시작', '계속', '열정', '재미', '흥미', '발견',
    '드라마', '책', '추천', '버킷리스트', '꿈', '목표',
  ],
  depth: [
    '순간', '기억', '감동', '눈물', '웃음', '깨달', '성장', '변화',
    '사람', '관계', '인생', '삶', '의미', '소중', '감사', '행복',
    '창피', '부끄', '후회', '용기', '두려', '극복', '전환점', '경험',
    '친구', '표현',
  ],
};

export function extractKeywords(text: string): string[] {
  const allKeywords = Object.values(DIMENSION_KEYWORDS).flat();
  const found: string[] = [];
  for (const keyword of allKeywords) {
    if (text.includes(keyword)) found.push(keyword);
  }
  return [...new Set(found)];
}

export function analyzeDimension(text: string, dimension: string): number {
  const keywords = DIMENSION_KEYWORDS[dimension] || [];
  let matchCount = 0;
  for (const keyword of keywords) {
    if (text.includes(keyword)) matchCount++;
  }
  return Math.min(100, Math.round((matchCount / 3) * 100));
}

export function analyzeSentiment(text: string): number {
  const positive = ['좋아', '행복', '즐기', '사랑', '감사', '재미', '웃', '성공', '매력', '소중'];
  const negative = ['싫어', '힘들', '슬프', '무서', '걱정', '불안', '후회', '창피', '짜증', '스트레스'];

  let score = 0;
  for (const w of positive) if (text.includes(w)) score += 0.2;
  for (const w of negative) if (text.includes(w)) score -= 0.15;

  return Math.max(-1, Math.min(1, score));
}

export function computeVibeScore(
  myAnswers: PromptAnswer[],
  theirAnswers: PromptAnswer[],
  questions: PromptQuestion[]
): VibeDimensions & { total: number } {
  const myText = myAnswers.map(a => a.answer_text).join(' ');
  const theirText = theirAnswers.map(a => a.answer_text).join(' ');

  const dimensions: VibeDimensions = {
    values: 50, lifestyle: 50, communication: 50, interest: 50, depth: 50,
  };

  for (const dim of Object.keys(dimensions) as (keyof VibeDimensions)[]) {
    const myScore = analyzeDimension(myText, dim);
    const theirScore = analyzeDimension(theirText, dim);
    const diff = Math.abs(myScore - theirScore);
    const avgEngagement = (myScore + theirScore) / 2;
    const similarity = Math.max(0, 100 - diff) * 0.6 + avgEngagement * 0.4;
    dimensions[dim] = Math.round(Math.min(100, similarity));
  }

  // Question category bonus
  for (const myAns of myAnswers) {
    const myQ = questions.find(q => q.id === myAns.question_id);
    for (const theirAns of theirAnswers) {
      const theirQ = questions.find(q => q.id === theirAns.question_id);
      if (myQ && theirQ && myQ.category === theirQ.category) {
        const sharedWords = extractKeywords(myAns.answer_text)
          .filter(k => theirAns.answer_text.includes(k));
        const bonus = Math.min(15, sharedWords.length * 5);
        const dim = myQ.category as keyof VibeDimensions;
        dimensions[dim] = Math.min(100, dimensions[dim] + bonus);
      }
    }
  }

  // Sentiment alignment bonus
  const mySentiment = analyzeSentiment(myText);
  const theirSentiment = analyzeSentiment(theirText);
  const sentimentAlignment = 1 - Math.abs(mySentiment - theirSentiment);
  const sentimentBonus = Math.round(sentimentAlignment * 8);

  for (const dim of Object.keys(dimensions) as (keyof VibeDimensions)[]) {
    dimensions[dim] = Math.min(100, dimensions[dim] + sentimentBonus);
  }

  const total = Math.round(
    dimensions.values * 0.30 +
    dimensions.lifestyle * 0.25 +
    dimensions.communication * 0.20 +
    dimensions.interest * 0.15 +
    dimensions.depth * 0.10
  );

  return { ...dimensions, total };
}

// Distance calculation (Haversine)
export function getDistanceKm(
  lat1: number, lon1: number, lat2: number, lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
