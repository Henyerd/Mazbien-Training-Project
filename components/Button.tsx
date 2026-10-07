import Link from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary";

const base =
  "inline-flex items-center justify-center rounded-full px-7 py-3 text-base font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy";

const variants: Record<Variant, string> = {
  primary:
    "bg-coral text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:brightness-100",
  secondary:
    "border-2 border-navy bg-white text-navy hover:bg-navy hover:text-white disabled:cursor-not-allowed disabled:opacity-50",
};

type LinkButtonProps = { variant?: Variant } & ComponentProps<typeof Link>;
type NativeButtonProps = { variant?: Variant; href?: undefined } & ComponentProps<"button">;

export default function Button(props: LinkButtonProps | NativeButtonProps) {
  const { variant = "primary", className = "", ...rest } = props;
  const classes = `${base} ${variants[variant]} ${className}`;

  if (rest.href !== undefined) {
    return <Link {...(rest as ComponentProps<typeof Link>)} className={classes} />;
  }
  return (
    <button type="button" {...(rest as ComponentProps<"button">)} className={classes} />
  );
}
