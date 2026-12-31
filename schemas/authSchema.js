// ~/instagram-api/schemas/authSchema.js
import { z } from 'zod';
import { isValidUsername } from '../utils/username.js';

// 로그인은 로그인 칸의 값과 비밀번호를 함께 받는다 - 값은 사용자 이름 · 이메일 · 휴대폰 번호 가운데 하나다.
// 필드 이름은 처음부터 쓰던 username 그대로 둔다 - 화면의 입력칸 이름도 username 이다.
export const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE = /^010-?\d{4}-?\d{4}$/;

// bcrypt 는 비밀번호의 앞 72바이트까지만 쓴다 — 가입할 때 그보다 긴 비밀번호는 받지 않는다.
// 글자 수가 아니라 UTF-8 바이트 수로 센다 — 영문·숫자는 한 글자에 1바이트, 한글은 3바이트다.
const fitsBcrypt = (value) => new TextEncoder().encode(value).length <= 72;

// 비밀번호도 받아서 규칙을 검사한다. 저장할 때는 userService 가 해시로 바꾼다.
export const signupSchema = z.object({
  emailOrPhone: z
    .string()
    .trim()
    .refine((value) => EMAIL.test(value) || PHONE.test(value), {
      error: '이메일 주소나 휴대폰 번호를 적어 주세요',
    }),
  name: z.string().trim().min(1, { error: '성명을 적어 주세요' }),
  username: z
    .string()
    .min(1, { error: '사용자 이름을 적어 주세요' })
    .max(30, { error: '사용자 이름은 30자까지 쓸 수 있어요' })
    .regex(/^[a-zA-Z0-9._]+$/, {
      error: '사용자 이름은 영문, 숫자, 밑줄(_), 마침표(.)만 쓸 수 있어요',
    })
    // 로그인 칸은 휴대폰 번호 모양의 값을 휴대폰 번호로 찾는다 - 그런 사용자 이름은 그 이름으로 로그인할 수 없어서 가입 때 막는다.
    .refine((value) => !PHONE.test(value), { error: '휴대폰 번호 모양은 사용자 이름으로 쓸 수 없어요' })
    .refine(isValidUsername, { error: '마침표는 사용자 이름의 처음과 끝에 쓸 수 없고, 두 개를 붙여 쓸 수도 없어요' }),
  password: z
    .string()
    .min(8, { error: '비밀번호는 8자 이상이어야 해요' })
    .refine(fitsBcrypt, { error: '비밀번호가 너무 길어요. 영문은 72자, 한글은 24자까지 쓸 수 있어요' })
    .describe('8자 이상, 72바이트까지(영문 72자, 한글 24자)'),
});

// 중복 확인은 쿼리 문자열로 받는다 — 무엇을(type) 어떤 값으로(value) 찾을지.
export const checkDuplicateSchema = z.object({
  type: z.enum(['email', 'phone', 'username']),
  value: z.string().trim().min(1),
});
