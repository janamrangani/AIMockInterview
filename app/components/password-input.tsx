"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { field } from "@/lib/styles";
import { cn } from "@/lib/utils";

/** A password box with an eye button that shows or hides what was typed. */
export default function PasswordInput({ className, ...props }: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      {/* Shown as plain text, phones would otherwise capitalise and correct it. */}
      <input {...props} type={shown ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} className={cn(field, className, "pr-12")} />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        // Keeps the cursor in the box, so the phone keyboard stays open.
        onMouseDown={(e) => e.preventDefault()}
        aria-label={shown ? "Hide password" : "Show password"}
        aria-controls={props.id}
        className="absolute inset-y-0 right-0 grid place-items-center w-12 rounded-xl text-zinc-500 hover:text-foreground transition-colors"
      >
        <Icon aria-hidden="true" className="w-5 h-5" />
      </button>
    </div>
  );
}
