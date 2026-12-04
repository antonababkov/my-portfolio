import { Resend } from "resend";

type PasswordChangeMailInput = {
  to: string;
  confirmUrl: string;
  expiresMinutes: number;
};

function getMailEnv() {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.MAIL_FROM?.trim();
  if (!apiKey || !from) {
    throw new Error("RESEND_API_KEY или MAIL_FROM не заданы");
  }
  return { apiKey, from };
}

export async function sendPasswordChangeEmail({
  to,
  confirmUrl,
  expiresMinutes,
}: PasswordChangeMailInput): Promise<void> {
  const { apiKey, from } = getMailEnv();
  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from,
    to,
    subject: "Подтверждение смены пароля",
    text: `Вы запросили смену пароля в админ-панели.\n\nПодтвердите смену по ссылке:\n${confirmUrl}\n\nСсылка действует ${expiresMinutes} минут. Если это были не вы, проигнорируйте письмо.`,
    html: `<p>Вы запросили смену пароля в админ-панели.</p><p><a href="${confirmUrl}">Подтвердить смену пароля</a></p><p>Ссылка действует ${expiresMinutes} минут. Если это были не вы, проигнорируйте письмо.</p>`,
  });

  if (error) {
    console.error("Resend sendPasswordChangeEmail failed:", error);
    throw new Error(error.message || "Не удалось отправить письмо");
  }
}
