import { computeVibeScore } from '../services/vibeEngine';
import type { PromptAnswer, PromptQuestion } from '../types';

const QUESTIONS: PromptQuestion[] = [
  { id: 1, question_text: '요즘 가장 몰두하고 있는 것은?', category: 'interest' },
  { id: 2, question_text: '상대방과의 갈등에서 나의 방식은?', category: 'communication' },
  { id: 3, question_text: '주말에 에너지가 채워지는 순간은?', category: 'lifestyle' },
  { id: 4, question_text: '내 인생에서 절대 타협 못하는 가치는?', category: 'values' },
  { id: 5, question_text: '가장 창피했던 순간을 한 문장으로?', category: 'depth' },
  { id: 6, question_text: '5년 후 이상적인 일요일 아침은?', category: 'lifestyle' },
];

function makeAnswer(userId: string, questionId: number, text: string): PromptAnswer {
  return {
    id: `ans-${userId}-${questionId}`,
    user_id: userId,
    question_id: questionId,
    answer_text: text,
    keywords: [],
    sentiment_score: null,
  };
}

describe('computeVibeScore', () => {
  it('returns a total between 0 and 100', () => {
    const a = [makeAnswer('a', 1, '요즘 러닝에 몰두하고 있어요. 운동이 취미!')];
    const b = [makeAnswer('b', 1, '카페에서 독서하는 게 요즘 관심사')];

    const result = computeVibeScore(a, b, QUESTIONS);

    expect(result.total).toBeGreaterThanOrEqual(0);
    expect(result.total).toBeLessThanOrEqual(100);
  });

  it('returns all 5 dimensions', () => {
    const a = [makeAnswer('a', 4, '존중과 신뢰가 가장 중요해요')];
    const b = [makeAnswer('b', 4, '정직하고 배려하는 관계를 원해요')];

    const result = computeVibeScore(a, b, QUESTIONS);

    expect(result).toHaveProperty('values');
    expect(result).toHaveProperty('lifestyle');
    expect(result).toHaveProperty('communication');
    expect(result).toHaveProperty('interest');
    expect(result).toHaveProperty('depth');
  });

  it('scores higher for similar answers with shared keywords', () => {
    const sharedA = [
      makeAnswer('a', 3, '주말에 운동하고 산책하면서 카페에서 쉬어요'),
      makeAnswer('a', 1, '요즘 러닝에 몰두하고 있어요'),
    ];
    const sharedB = [
      makeAnswer('b', 3, '운동 끝나고 산책하면서 카페 가는 게 최고'),
      makeAnswer('b', 1, '러닝크루에서 같이 뛰는 게 요즘 관심사'),
    ];

    const diffA = [
      makeAnswer('a', 3, '집에서 게임하면서 혼자 쉬어요'),
      makeAnswer('a', 1, '요즘 코딩에 빠져있어요'),
    ];
    const diffB = [
      makeAnswer('b', 3, '밖에서 등산하고 캠핑하는 걸 좋아해요'),
      makeAnswer('b', 1, '요리에 몰두하고 있어요'),
    ];

    const highScore = computeVibeScore(sharedA, sharedB, QUESTIONS);
    const lowScore = computeVibeScore(diffA, diffB, QUESTIONS);

    expect(highScore.total).toBeGreaterThan(lowScore.total);
  });

  it('each dimension is capped at 100', () => {
    const a = [
      makeAnswer('a', 4, '존중 신뢰 정직 자유 독립 가족 성장 도전 안정 타협 원칙 배려 공정 진정성 책임 소신 가치'),
    ];
    const b = [
      makeAnswer('b', 4, '존중 신뢰 정직 자유 독립 가족 성장 도전 안정 타협 원칙 배려 공정 진정성 책임 소신 가치'),
    ];

    const result = computeVibeScore(a, b, QUESTIONS);

    expect(result.values).toBeLessThanOrEqual(100);
    expect(result.lifestyle).toBeLessThanOrEqual(100);
    expect(result.communication).toBeLessThanOrEqual(100);
    expect(result.interest).toBeLessThanOrEqual(100);
    expect(result.depth).toBeLessThanOrEqual(100);
  });

  it('handles empty answers gracefully', () => {
    const result = computeVibeScore([], [], QUESTIONS);

    expect(result.total).toBeGreaterThanOrEqual(0);
    expect(result.total).toBeLessThanOrEqual(100);
  });

  it('weighted total follows 30/25/20/15/10 formula', () => {
    const a = [makeAnswer('a', 1, '운동 러닝 여행 카페')];
    const b = [makeAnswer('b', 1, '운동 러닝 여행 카페')];

    const result = computeVibeScore(a, b, QUESTIONS);

    const expected = Math.round(
      result.values * 0.30 +
      result.lifestyle * 0.25 +
      result.communication * 0.20 +
      result.interest * 0.15 +
      result.depth * 0.10
    );

    expect(result.total).toBe(expected);
  });

  it('sentiment alignment adds bonus', () => {
    // Both positive
    const posA = [makeAnswer('a', 3, '행복하고 즐기는 게 좋아요! 사랑해')];
    const posB = [makeAnswer('b', 3, '행복하고 재미있는 일상이 좋아요')];

    // One positive, one negative
    const negA = [makeAnswer('a', 3, '행복하고 즐기는 게 좋아요!')];
    const negB = [makeAnswer('b', 3, '힘들고 싫어하는 게 많아요 걱정')];

    const aligned = computeVibeScore(posA, posB, QUESTIONS);
    const misaligned = computeVibeScore(negA, negB, QUESTIONS);

    expect(aligned.total).toBeGreaterThanOrEqual(misaligned.total);
  });
});
