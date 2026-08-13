"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  wrapperClassName?: string;
}

export function PasswordInput({ className, wrapperClassName, ...props }: PasswordInputProps) {
  const [show, setShow] = useState(false);

  return (
    <div className={cn("relative", wrapperClassName)}>
      <input
        {...props}
        type={show ? "text" : "password"}
        className={cn(className, "pe-10")}
      />
      <button
        type="button"
        className="absolute end-0 top-0 h-full px-3 text-muted border-0 bg-transparent"
        onClick={() => setShow((s) => !s)}
        tabIndex={-1}
        aria-label={show ? "Hide password" : "Show password"}
      >
        <i className={show ? "fa-regular fa-eye-slash" : "fa-regular fa-eye"} />
      </button>
    </div>
  );
}
