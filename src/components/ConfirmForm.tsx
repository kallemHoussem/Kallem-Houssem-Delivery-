"use client";

export default function ConfirmForm({
  action,
  message,
  label,
  className,
  children,
}: {
  action: (formData: FormData) => void | Promise<void>;
  message: string;
  label: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
      <button className={className}>{label}</button>
    </form>
  );
}
