import { useState } from 'react';
import { BookOpen, Coffee, Cpu, Laptop, Package, Shirt } from 'lucide-react';

interface ProductVisualProps {
  name: string;
  category: string;
  imageUrl: string | null;
  className?: string;
}

const CATEGORY_STYLES: Record<string, { gradient: string; Icon: typeof Package }> = {
  Books: { gradient: 'from-sky-500/20 via-indigo-500/15 to-slate-800/30 text-sky-500 dark:text-sky-300', Icon: BookOpen },
  Electronics: { gradient: 'from-emerald-500/20 via-teal-500/15 to-slate-800/30 text-emerald-600 dark:text-emerald-300', Icon: Cpu },
  Workspace: { gradient: 'from-violet-500/20 via-purple-500/15 to-slate-800/30 text-violet-600 dark:text-violet-300', Icon: Laptop },
  Lifestyle: { gradient: 'from-amber-500/20 via-orange-500/15 to-slate-800/30 text-amber-600 dark:text-amber-300', Icon: Coffee },
  Apparel: { gradient: 'from-rose-500/20 via-pink-500/15 to-slate-800/30 text-rose-600 dark:text-rose-300', Icon: Shirt },
};

export function ProductVisual({ name, category, imageUrl, className = 'h-44' }: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      <div className={`overflow-hidden bg-slate-100 dark:bg-slate-900 ${className}`}>
        <img
          src={imageUrl}
          alt={name}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          loading="lazy"
        />
      </div>
    );
  }

  const style = CATEGORY_STYLES[category] ?? {
    gradient: 'from-slate-400/20 via-slate-500/15 to-slate-700/20 text-slate-600 dark:text-slate-300',
    Icon: Package,
  };
  const Icon = style.Icon;

  return (
    <div
      className={`flex flex-col items-center justify-center bg-gradient-to-br ${style.gradient} ${className}`}
    >
      <Icon className="h-12 w-12 opacity-90 transition duration-300 group-hover:scale-110" />
      <span className="mt-2 text-[11px] font-semibold uppercase tracking-widest opacity-70">
        {category}
      </span>
    </div>
  );
}
