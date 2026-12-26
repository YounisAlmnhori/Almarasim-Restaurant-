import { useState } from 'react';
import {
  UtensilsCrossed,
  Flame,
  Coffee,
  Croissant,
  Pizza,
  Sandwich,
  Salad,
  CakeSlice,
  Soup,
  Drumstick,
  Beef,
  Fish,
  CupSoda,
} from 'lucide-react';

interface SmartImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  categoryHint?: string;
}

function getCategoryVisual(hint = '') {
  const h = hint.toLowerCase();
  if (h.includes('قهو') || h.includes('coffee') || h.includes('ساخن') || h.includes('شاي') || h.includes('tea')) {
    return { Icon: Coffee, gradient: 'from-[#3A2214] via-[#4D2E1B] to-[#26160C]', accent: 'text-[#EBB827]' };
  }
  if (h.includes('عصير') || h.includes('عصائر') || h.includes('مشروب') || h.includes('juice') || h.includes('drink')) {
    return { Icon: CupSoda, gradient: 'from-[#2F3A26] via-[#3F4D32] to-[#20291A]', accent: 'text-[#EBB827]' };
  }
  if (h.includes('فطائر') || h.includes('معجن') || h.includes('pastr') || h.includes('croissant') || h.includes('كرواسون') || h.includes('دانيش')) {
    return { Icon: Croissant, gradient: 'from-[#4A2E17] via-[#5E3A1C] to-[#301C0E]', accent: 'text-[#F3CA52]' };
  }
  if (h.includes('بيتزا') || h.includes('pizza')) {
    return { Icon: Pizza, gradient: 'from-[#4B2318] via-[#612D1E] to-[#2F140D]', accent: 'text-[#EBB827]' };
  }
  if (h.includes('حلو') || h.includes('كيك') || h.includes('جاتو') || h.includes('كناف') || h.includes('بقلاو') || h.includes('dessert') || h.includes('cake')) {
    return { Icon: CakeSlice, gradient: 'from-[#3F2120] via-[#542C29] to-[#291413]', accent: 'text-[#F0C85D]' };
  }
  if (h.includes('شاورم') || h.includes('ساندو') || h.includes('برجر') || h.includes('burger') || h.includes('sandwich')) {
    return { Icon: Sandwich, gradient: 'from-[#3E2414] via-[#52301B] to-[#26150B]', accent: 'text-[#EBB827]' };
  }
  if (h.includes('سلط') || h.includes('مقبل') || h.includes('حمص') || h.includes('salad') || h.includes('appet')) {
    return { Icon: Salad, gradient: 'from-[#283B28] via-[#354E34] to-[#1A271A]', accent: 'text-[#EBB827]' };
  }
  if (h.includes('دجاج') || h.includes('بروست') || h.includes('chicken')) {
    return { Icon: Drumstick, gradient: 'from-[#452815] via-[#59341B] to-[#2C180C]', accent: 'text-[#EBB827]' };
  }
  if (h.includes('لحم') || h.includes('حنيذ') || h.includes('meat') || h.includes('lamb')) {
    return { Icon: Beef, gradient: 'from-[#3D1F18] via-[#52291F] to-[#25120D]', accent: 'text-[#EBB827]' };
  }
  if (h.includes('مشو') || h.includes('مظب') || h.includes('grill') || h.includes('تكا')) {
    return { Icon: Flame, gradient: 'from-[#3C1E12] via-[#562916] to-[#23110A]', accent: 'text-[#EBB827]' };
  }
  if (h.includes('سمك') || h.includes('بحر') || h.includes('fish') || h.includes('sea')) {
    return { Icon: Fish, gradient: 'from-[#1E333B] via-[#284550] to-[#132228]', accent: 'text-[#EBB827]' };
  }
  if (h.includes('شورب') || h.includes('فحس') || h.includes('إدام') || h.includes('جريش') || h.includes('soup')) {
    return { Icon: Soup, gradient: 'from-[#402615] via-[#54321B] to-[#29170C]', accent: 'text-[#EBB827]' };
  }
  return { Icon: UtensilsCrossed, gradient: 'from-[#3F2312] via-[#522E18] to-[#24140B]', accent: 'text-[#EBB827]' };
}

export function SmartImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  categoryHint,
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const { Icon, gradient, accent } = getCategoryVisual(categoryHint || alt);
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-gradient-to-br ${gradient} text-[#FAF7F2] p-5 text-center overflow-hidden ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          className="absolute inset-3 border border-[#EBB827]/25 rounded-lg pointer-events-none"
          aria-hidden="true"
        />
        <Icon className={`w-8 h-8 mb-2 ${accent} opacity-90 shrink-0`} strokeWidth={1.5} />
        {fallbackTitle && (
          <span className="text-sm font-display font-semibold text-[#FAF7F2] line-clamp-2 max-w-[200px] leading-snug">
            {fallbackTitle}
          </span>
        )}
        <span className="mt-1.5 text-[10px] tracking-wide text-[#E5DAC8]/75">
          صورة الطبق قيد الإضافة
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
