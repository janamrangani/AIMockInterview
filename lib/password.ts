// lib/password.ts — password rules shared by sign-up and password reset
export const PASSWORD_RULES: { label: string; pass: (p: string) => boolean }[] = [
  { label: "At least 8 characters",           pass: (p) => p.length >= 8 },
  { label: "One uppercase letter",             pass: (p) => /[A-Z]/.test(p) },
  { label: "One lowercase letter",             pass: (p) => /[a-z]/.test(p) },
  { label: "One number",                       pass: (p) => /[0-9]/.test(p) },
  { label: "One special character (!@#$…)",   pass: (p) => /[^A-Za-z0-9]/.test(p) },
];
