import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertTriangle, HelpCircle, PencilLine } from "lucide-react";

/**
 * In-site replacements for window.confirm / window.prompt.
 * Call confirmDialog() / promptDialog() anywhere; <AppDialogHost /> in the root renders them.
 */
type ConfirmOpts = { title: string; description?: ReactNode; confirmText?: string; cancelText?: string; destructive?: boolean };
type PromptOpts = ConfirmOpts & { defaultValue?: string; placeholder?: string; inputType?: "text" | "number"; required?: boolean };
type Req =
  | { kind: "confirm"; opts: ConfirmOpts; resolve: (v: boolean) => void }
  | { kind: "prompt"; opts: PromptOpts; resolve: (v: string | null) => void };

const queue: Req[] = [];
let notify: (() => void) | null = null;

export function confirmDialog(opts: ConfirmOpts | string): Promise<boolean> {
  const o = typeof opts === "string" ? { title: opts } : opts;
  return new Promise((resolve) => { queue.push({ kind: "confirm", opts: o, resolve }); notify?.(); });
}

export function promptDialog(opts: PromptOpts): Promise<string | null> {
  return new Promise((resolve) => { queue.push({ kind: "prompt", opts, resolve }); notify?.(); });
}

export function AppDialogHost() {
  const [current, setCurrent] = useState<Req | null>(null);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    notify = () => setCurrent((c) => c ?? queue.shift() ?? null);
    notify();
    return () => { notify = null; };
  }, []);

  useEffect(() => {
    if (!current) return;
    setValue(current.kind === "prompt" ? current.opts.defaultValue ?? "" : "");
    setOpen(true);
  }, [current]);

  const finish = (ok: boolean) => {
    if (!current) return;
    if (current.kind === "confirm") current.resolve(ok);
    else current.resolve(ok ? value : null);
    setOpen(false);
    // let the close animation play before showing the next queued dialog
    setTimeout(() => setCurrent(queue.shift() ?? null), 180);
  };

  const o = current?.opts;
  const isPrompt = current?.kind === "prompt";
  const p = isPrompt ? (current.opts as PromptOpts) : null;
  const blocked = !!p && (p.required ?? true) && !value.trim();
  const Icon = o?.destructive ? AlertTriangle : isPrompt ? PencilLine : HelpCircle;

  return (
    <AlertDialog open={open} onOpenChange={(v) => { if (!v) finish(false); }}>
      <AlertDialogContent
        className="w-[calc(100%-2rem)] max-w-md rounded-2xl border-border/60 bg-card/95 backdrop-blur-md font-anime sm:rounded-2xl"
        onOpenAutoFocus={(e) => { if (isPrompt) { e.preventDefault(); setTimeout(() => inputRef.current?.focus(), 0); } }}
      >
        <AlertDialogHeader className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 space-y-0 text-left">
          <span className={`flex h-10 w-10 items-center justify-center rounded-full ${o?.destructive ? "bg-destructive/15 text-destructive" : "bg-sakura/20 text-sakura"}`}>
            <Icon className="h-5 w-5" />
          </span>
          <div className="min-w-0 space-y-1">
            <AlertDialogTitle className="text-base font-bold leading-snug break-words">{o?.title}</AlertDialogTitle>
            <AlertDialogDescription className={o?.description ? "text-sm break-words" : "sr-only"}>
              {o?.description ?? o?.title}
            </AlertDialogDescription>
          </div>
        </AlertDialogHeader>
        {p && (
          <form onSubmit={(e) => { e.preventDefault(); if (!blocked) finish(true); }}>
            <Input
              ref={inputRef}
              type={p.inputType ?? "text"}
              value={value}
              placeholder={p.placeholder}
              onChange={(e) => setValue(e.target.value)}
              className="glass border-border/50"
            />
          </form>
        )}
        <AlertDialogFooter className="flex-row justify-end gap-2 sm:space-x-0">
          <Button variant="outline" onClick={() => finish(false)}>{o?.cancelText ?? "Hủy"}</Button>
          <Button
            disabled={blocked}
            variant={o?.destructive ? "destructive" : "default"}
            className={o?.destructive ? "" : "bg-gradient-sakura hover:opacity-90"}
            onClick={() => finish(true)}
          >
            {o?.confirmText ?? "Đồng ý"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
