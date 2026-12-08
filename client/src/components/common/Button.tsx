
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { twMerge } from "tailwind-merge";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?:
    | "primary"
    | "danger"
    | "blurDanger"
    | "blurBlue"
    | "secondary"
    | "black"
    | "transparent"
    | "transWhite";
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = "primary",
      className = "",
      ...props
    },
    ref
  ) => {
    const baseClasses =
      "px-4 py-2 rounded-xl font-medium transition-all duration-200";

    const variants = {
      primary: "bg-blue-600 text-white hover:bg-blue-700",
      danger: "bg-red-600 text-white hover:bg-red-700",
      blurDanger: "bg-red-200 text-red-700 hover:bg-red-300",
      blurBlue: "bg-blue-200 text-blue-700 hover:bg-blue-300",
      secondary: "bg-gray-200 text-gray-800 hover:bg-gray-300",
      transparent:
        "bg-transparent text-gray-400 hover:bg-transparent hover:text-gray-500",
      black: "bg-gray-300 text-black hover:bg-blue-700 hover:text-white",
      transWhite: "bg-transparent text-black hover:bg-transparent",
    };

    return (
      <button
        ref={ref}
        className={twMerge(baseClasses, variants[variant], className)}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

export default Button;
