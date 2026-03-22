import { z } from 'zod';

// ============================================================
// 온보딩 입력값 검증
// ============================================================

export const phoneSchema = z
  .string()
  .regex(/^01[016789]\d{7,8}$/, '올바른 휴대폰 번호를 입력해주세요');

export const otpSchema = z
  .string()
  .length(6, '인증번호 6자리를 입력해주세요')
  .regex(/^\d+$/, '숫자만 입력해주세요');

export const nicknameSchema = z
  .string()
  .min(1, '닉네임을 입력해주세요')
  .max(10, '닉네임은 10자 이내로 입력해주세요')
  .regex(/^[가-힣a-zA-Z0-9]+$/, '한글, 영문, 숫자만 사용 가능합니다');

export const ageSchema = z
  .number()
  .int()
  .min(18, '18세 이상만 가입 가능합니다')
  .max(100, '올바른 나이를 입력해주세요');

export const genderSchema = z.enum(['male', 'female'], {
  errorMap: () => ({ message: '성별을 선택해주세요' }),
});

export const answerSchema = z
  .string()
  .min(20, '최소 20자 이상 작성해주세요')
  .max(200, '200자 이내로 작성해주세요');

export const onboardingSchema = z.object({
  phone: phoneSchema,
  nickname: nicknameSchema,
  age: ageSchema,
  gender: genderSchema,
  selectedQuestionIds: z
    .array(z.number())
    .length(3, '질문 3개를 선택해주세요'),
  answers: z.record(z.number(), answerSchema),
  datingPurpose: z.enum(['serious', 'casual', 'friends']),
});

// ============================================================
// 채팅 메시지 검증
// ============================================================

export const messageSchema = z
  .string()
  .min(1, '메시지를 입력해주세요')
  .max(500, '메시지는 500자 이내로 입력해주세요');

// ============================================================
// 신고 검증
// ============================================================

export const reportSchema = z.object({
  reason: z.enum([
    'fake_profile', 'harassment', 'spam', 'scam',
    'inappropriate', 'catfishing', 'religion_proselytize', 'other',
  ]),
  description: z.string().max(500).optional(),
});

// ============================================================
// Helpers
// ============================================================

/**
 * 검증 실행. 실패 시 첫 번째 에러 메시지 반환, 성공 시 null
 */
export function validate<T>(schema: z.ZodSchema<T>, data: unknown): string | null {
  const result = schema.safeParse(data);
  if (result.success) return null;
  return result.error.issues[0]?.message || '입력값을 확인해주세요';
}
