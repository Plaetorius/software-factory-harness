import type { ComponentProps } from "react";
export const Button = (p: ComponentProps<"button">) => (
  <button type="button" {...p} />
);
export const Input = (p: ComponentProps<"input">) => <input {...p} />;
export const Textarea = (p: ComponentProps<"textarea">) => <textarea {...p} />;
export const Select = (p: ComponentProps<"select">) => <select {...p} />;
