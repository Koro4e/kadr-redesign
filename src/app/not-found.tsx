import Link from "next/link";
import { Clapperboard } from "lucide-react";

export default function NotFound() {
  return (
    <div className="grid min-h-[70vh] place-items-center px-4 text-center">
      <div className="grid place-items-center gap-5">
        <div className="grid h-20 w-20 place-items-center rounded-big border border-line2 text-fg3">
          <Clapperboard size={32} />
        </div>
        <p className="kicker">Ошибка 404</p>
        <h1 className="display text-[clamp(40px,6vw,80px)]">Кадр не найден</h1>
        <p className="max-w-md text-[15px] text-fg3">Такой страницы нет или тайтл убрали из библиотеки.</p>
        <div className="flex gap-3">
          <Link href="/" className="btn btn-primary">
            На главную
          </Link>
          <Link href="/movies" className="btn btn-soft">
            Каталог
          </Link>
        </div>
      </div>
    </div>
  );
}
