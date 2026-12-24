"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { WideCard } from "./Cards";
import Rail, { RailItem } from "./Rail";
import { useApp } from "./AppProvider";
import type { EpisodeDTO, ProgressDTO, TitleDTO } from "@/lib/types";

export type ContinueItem = { title: TitleDTO; progress: ProgressDTO; episode: EpisodeDTO | null };

export default function ContinueRail({ items }: { items: ContinueItem[] }) {
  const router = useRouter();
  const { toast } = useApp();
  const [hidden, setHidden] = useState<number[]>([]);
  const visible = items.filter((i) => !hidden.includes(i.title.id));
  if (visible.length === 0) return null;

  const remove = async (id: number, name: string) => {
    setHidden((h) => [...h, id]);
    try {
      const r = await fetch(`/api/progress?titleId=${id}`, { method: "DELETE" });
      if (!r.ok) throw new Error();
      toast(`«${name}» убран из списка`);
      router.refresh();
    } catch {
      setHidden((h) => h.filter((x) => x !== id));
      toast("Не удалось убрать из списка", "error");
    }
  };

  return (
    <Rail title="Продолжить просмотр" kicker={`${visible.length} в процессе`} href="/library" hrefLabel="Медиатека">
      {visible.map((it) => (
        <RailItem key={it.title.id} size="wide">
          <WideCard
            title={it.title}
            progress={it.progress}
            episode={it.episode}
            onRemove={() => remove(it.title.id, it.title.name)}
          />
        </RailItem>
      ))}
    </Rail>
  );
}
