import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/legal/LegalPage";
import CookieSettingsButton from "@/components/legal/CookieSettingsButton";

export const metadata: Metadata = {
  title: "Файлы cookie",
  description:
    "Какие файлы cookie и данные локального хранилища использует сайт, сроки их хранения и как изменить или отозвать согласие на аналитику.",
  alternates: { canonical: "/cookies" },
  robots: { index: true, follow: true },
};

export default function CookiesPage() {
  return (
    <LegalPage title="Файлы cookie">
      <p>
        Сайт использует файлы cookie и локальное хранилище браузера
        (localStorage), чтобы запоминать ваш выбор о согласии на аналитику и
        настройку темы оформления. Ниже описано, какие данные используются и как
        ими управлять.
      </p>

      <h2>Какие данные используются</h2>
      <ul>
        <li>
          <strong>Необходимые.</strong> Файлы cookie <code>pmt-consent</code>{" "}
          (выбор согласия) и <code>ym</code> (флаг состояния), а также настройка
          темы в localStorage. Эти данные хранятся на вашем устройстве и не
          передаются третьим лицам.
        </li>
        <li>
          <strong>Аналитические.</strong> После вашего согласия Яндекс.Метрика
          может устанавливать собственные файлы cookie (например,{" "}
          <code>_ym_uid</code>, <code>_ym_d</code>, <code>_ym_isad</code>) и
          собирать обезличенные статистические данные о посещениях. До согласия
          счётчик не загружается.
        </li>
      </ul>

      <h2>Сроки хранения</h2>
      <p>
        Файлы cookie <code>pmt-consent</code> и <code>ym</code>, а также cookie
        Яндекс.Метрики (после согласия) хранятся до 1 года либо до удаления вами
        или отзыва согласия. Настройка темы хранится на устройстве до её
        удаления.
      </p>

      <h2>Как изменить или отозвать согласие</h2>
      <p>
        Вы можете в любой момент изменить или отозвать согласие на аналитику.
        После отзыва счётчик останавливается, а доступные файлы cookie Метрики
        удаляются. Также cookie и данные localStorage можно удалить в настройках
        браузера.
      </p>
      <CookieSettingsButton />

      <p>
        Подробнее об обработке данных — в{" "}
        <Link href="/privacy">Политике конфиденциальности</Link> и{" "}
        <Link href="/personal-data">Правилах обработки персональных данных</Link>
        .
      </p>
    </LegalPage>
  );
}
