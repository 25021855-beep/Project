import { cn } from "@/lib/utils";

type SectionDividerProps = {
  variant?: "wave" | "curve" | "tilt";
  topClassName?: string;
  bottomClassName?: string;
  flip?: boolean;
};

export function SectionDivider({
  variant = "wave",
  topClassName = "bg-transparent",
  bottomClassName = "fill-card",
  flip = false,
}: SectionDividerProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative w-full overflow-hidden leading-none pointer-events-none select-none -mb-px",
        topClassName
      )}
    >
      <svg
        viewBox="0 0 1440 72"
        preserveAspectRatio="none"
        className={cn(
          "block w-full h-8 sm:h-12 lg:h-14",
          flip && "scale-x-[-1]"
        )}
      >
        {variant === "wave" && (
          <path
            d="M0,28 C240,72 480,0 720,30 C960,60 1200,12 1440,38 L1440,72 L0,72 Z"
            className={bottomClassName}
          />
        )}
        {variant === "curve" && (
          <path
            d="M0,56 Q720,0 1440,56 L1440,72 L0,72 Z"
            className={bottomClassName}
          />
        )}
        {variant === "tilt" && (
          <path d="M0,62 L1440,12 L1440,72 L0,72 Z" className={bottomClassName} />
        )}
      </svg>
    </div>
  );
}
