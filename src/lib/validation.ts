import { z } from "zod";
import { SOCIAL_LINKS_MAX } from "@/lib/socialLinks";

const optionalText = (max: number) => z.string().max(max).optional();

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .url("Некорректная ссылка")
  .refine((value) => {
    try {
      const protocol = new URL(value).protocol;
      return protocol === "https:" || protocol === "http:";
    } catch {
      return false;
    }
  }, "Ссылка может вести только на http/https");

/** Пустая строка из формы — это «без ссылки» (null), а не ошибка валидации. */
const projectLink = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? null : value),
  httpUrl.nullable().optional()
);

/** Обновление проекта: хотя бы одно поле, все — опциональны. */
export const ProjectUpdateSchema = z
  .object({
    title: optionalText(200).refine((v) => v === undefined || v.trim() !== "", "Введите название"),
    description: optionalText(5000).refine((v) => v === undefined || v.trim() !== "", "Введите описание"),
    link: projectLink,
  })
  .refine(
    (v) =>
      v.title !== undefined || v.description !== undefined || v.link !== undefined,
    "No fields to update provided"
  );

/** Создание проекта: title и description обязательны. */
export const ProjectCreateSchema = z.object({
  title: z.string().min(1, "Введите название").max(200),
  description: z.string().min(1, "Введите описание").max(5000),
  link: projectLink,
});

/** Запрос смены пароля из админки. */
export const PasswordChangeRequestSchema = z
  .object({
    currentPassword: z.string().min(1, "Введите текущий пароль").max(200),
    newPassword: z
      .string()
      .min(8, "Пароль должен быть не короче 8 символов")
      .max(200)
      .refine(
        (value) => Buffer.byteLength(value, "utf8") <= 72,
        "Пароль не должен быть длиннее 72 байт"
      ),
    confirmPassword: z.string().min(1, "Подтвердите пароль").max(200),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "Пароли не совпадают",
    path: ["confirmPassword"],
  });

/** Подтверждение смены пароля по токену из письма. */
export const PasswordChangeConfirmSchema = z.object({
  token: z.string().min(1, "Токен обязателен").max(512),
});

/** Обновление профиля: валидация всех полей. */
export const ProfileUpdateSchema = z.object({
  fullName: z.string().min(1, "Введите имя").max(200),
  position: z.string().min(1, "Введите должность").max(200),
  description: z.string().min(1, "Введите описание").max(10_000),
  sliderAutoPlay: z.boolean().optional(),
  siteTitle: optionalText(300),
  siteDescription: optionalText(300),
  email: optionalText(254).refine((value) => {
    if (value === undefined || value.trim() === "") return true;
    return z.email("Некорректный email").safeParse(value).success;
  }, "Некорректный email"),
  phone: optionalText(50),
  aboutExtraTitle: optionalText(200),
  aboutExtra: optionalText(10_000),
  aboutExtraVisible: z.boolean().optional(),
  privacyPolicy: optionalText(20_000),
  personalDataPolicy: optionalText(20_000),
  operatorAddress: optionalText(500),
  socialLinks: z
    .array(
      z.object({
        id: z.string().max(100).optional(),
        label: z.string().trim().min(1, "Введите название").max(100),
        url: httpUrl,
      }),
    )
    .max(SOCIAL_LINKS_MAX, "Можно добавить не больше 10 ссылок")
    .optional(),
});
