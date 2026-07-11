export default function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}) {
  const baseStyle =
    "px-8 py-4 rounded-xl border-2 border-ink font-dela uppercase tracking-wide transition-all duration-75 active:translate-y-[4px] active:shadow-none";

  const variants = {
    primary:
      "bg-ink text-acid shadow-brutal hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-brutal-sm",
    secondary:
      "bg-acid text-ink shadow-brutal hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-brutal-sm",
    nav: "bg-paper text-ink shadow-brutal-sm hover:bg-acid py-2 px-4 rounded-lg",
  };

  return (
    <button
      className={`${baseStyle} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
