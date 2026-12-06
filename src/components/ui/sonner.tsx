import { useTheme } from "next-themes";
import { Toaster as Sonner, toast } from "sonner";
import { CheckCircle2, XCircle, AlertTriangle, Info, Loader2, X } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const iconWrap = "flex h-8 w-8 shrink-0 items-center justify-center rounded-full";

/** Website-styled floating notices: one look for success, error, warning, info and progress. */
const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();
  const isMobile = useIsMobile();

  return (
    <Sonner
      theme={theme as NonNullable<ToasterProps["theme"]>}
      position={isMobile ? "top-center" : "top-right"}
      visibleToasts={3}
      gap={10}
      offset={16}
      mobileOffset={{ top: 12, left: 12, right: 12 }}
      duration={4500}
      closeButton
      className="toaster group"
      icons={{
        success: <span className={`${iconWrap} bg-emerald-500/15 text-emerald-500`}><CheckCircle2 className="h-5 w-5" /></span>,
        error: <span className={`${iconWrap} bg-destructive/15 text-destructive`}><XCircle className="h-5 w-5" /></span>,
        warning: <span className={`${iconWrap} bg-amber-500/15 text-amber-500`}><AlertTriangle className="h-5 w-5" /></span>,
        info: <span className={`${iconWrap} bg-sakura/20 text-sakura`}><Info className="h-5 w-5" /></span>,
        loading: <span className={`${iconWrap} bg-primary/15 text-primary`}><Loader2 className="h-5 w-5 animate-spin" /></span>,
        close: <X className="h-3.5 w-3.5" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border border-border/60 border-l-4 bg-card/95 p-3.5 pr-9 text-card-foreground shadow-xl shadow-black/10 backdrop-blur-md font-anime sm:w-[360px]",
          title: "text-sm font-bold leading-snug break-words",
          description: "mt-0.5 text-xs leading-relaxed text-muted-foreground break-words",
          content: "min-w-0 flex-1",
          icon: "shrink-0 self-start",
          success: "border-l-emerald-500",
          error: "border-l-destructive",
          warning: "border-l-amber-500",
          info: "border-l-sakura",
          loading: "border-l-primary",
          default: "border-l-sakura",
          actionButton:
            "shrink-0 self-center rounded-full bg-linear-to-r from-pink-400 to-purple-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-opacity hover:opacity-90",
          cancelButton: "shrink-0 self-center rounded-full bg-muted px-3 py-1.5 text-xs text-muted-foreground",
          closeButton:
            "absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
        },
      }}
      {...(props as object)}
    />
  );
};

export { Toaster, toast };
