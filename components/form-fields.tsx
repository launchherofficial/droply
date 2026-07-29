import React from "react";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className = "", ...props }, ref) => (
  <input
    ref={ref}
    className={`w-full border border-droply-border rounded-xl px-3 py-2 text-sm text-droply-espresso placeholder:text-droply-muted focus:outline-none focus:ring-2 focus:ring-droply-pink/30 ${className}`}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className = "", ...props }, ref) => (
  <textarea
    ref={ref}
    className={`w-full border border-droply-border rounded-xl px-3 py-2 text-sm text-droply-espresso placeholder:text-droply-muted focus:outline-none focus:ring-2 focus:ring-droply-pink/30 ${className}`}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className = "", children, ...props }, ref) => (
  <select
    ref={ref}
    className={`w-full border border-droply-border rounded-xl px-3 py-2 text-sm text-droply-espresso focus:outline-none focus:ring-2 focus:ring-droply-pink/30 ${className}`}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";
