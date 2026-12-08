import Image from "next/image";
import Slider from "@/components/ui/Slider";
import { photoUrl } from "@/lib/photoUrl";
import { resolvePhotoAlt } from "@/lib/alt";
import type { Photo } from "@/types";
import styles from "./PhotoSlider.module.scss";

type PhotoSliderProps = {
  photos: Photo[];
  autoPlay?: boolean;
  aspectRatio?: string;
  profileName?: string;
};

export default function PhotoSlider({
  photos,
  autoPlay = false,
  aspectRatio = "4 / 5",
  profileName,
}: PhotoSliderProps) {
  if (photos.length === 0) {
    return (
      <div className={styles.placeholder} style={{ aspectRatio }}>
        Фото пока не добавлены
      </div>
    );
  }

  const slides = photos.map((photo, index) => {
    const suffix = photos.length > 1 ? `, фото ${index + 1}` : "";
    const fallbackAlt = profileName
      ? `Фотография профиля: ${profileName}${suffix}`
      : `Фотография профиля${suffix}`;

    return (
      <div
        className={photos.length > 1 ? `${styles.slideItem} ${styles.withDots}` : styles.slideItem}
        key={photo.id}
      >
        <div className={styles.imageWrap} style={{ aspectRatio }}>
          <Image
            src={photoUrl(photo.url)}
            alt={resolvePhotoAlt(photo.alt, fallbackAlt)}
            fill
            quality={90}
            priority={index === 0}
            sizes="(max-width: 768px) 100vw, 50vw"
            className={styles.image}
          />
        </div>
      </div>
    );
  });

  return (
    <Slider
      items={slides}
      autoPlay={autoPlay}
      ariaLabel="Фотографии профиля"
    />
  );
}