/* eslint-disable @next/next/no-img-element */
import type { Competitor } from "@/lib/types";
import { cn } from "@/lib/utils";

export function initials(name: string | null | undefined): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
}

export function Flag({ code, className }: { code?: string | null; className?: string }) {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return null;
  const c = code.toLowerCase();
  return (
    <img
      src={`https://flagcdn.com/w40/${c}.png`}
      srcSet={`https://flagcdn.com/w80/${c}.png 2x`}
      alt={code.toUpperCase()}
      width={20}
      height={15}
      className={cn("inline-block h-[15px] w-5 rounded-[2px] object-cover ring-1 ring-zinc-200", className)}
    />
  );
}

export function Avatar({
  competitor,
  size = "md",
  tone = "dark",
}: {
  competitor: Pick<Competitor, "name"> | null | undefined;
  size?: "sm" | "md" | "lg" | "xl";
  tone?: "dark" | "brand" | "light";
}) {
  const sizes = { sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-14 w-14 text-lg", xl: "h-20 w-20 text-2xl sm:h-24 sm:w-24 sm:text-3xl" };
  const tones = {
    dark: "bg-zinc-950 text-white",
    brand: "bg-brand text-zinc-950",
    light: "bg-white text-zinc-950 ring-1 ring-zinc-200",
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-display font-extrabold tracking-tight",
        sizes[size],
        tones[tone],
      )}
    >
      {initials(competitor?.name)}
    </span>
  );
}
