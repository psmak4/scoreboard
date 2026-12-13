import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl border-3 border-ink bg-clip-padding font-extrabold whitespace-nowrap shadow-[4px_4px_0_var(--ink)] transition-[transform,box-shadow,background-color] duration-100 outline-none select-none hover:-translate-x-px hover:-translate-y-px hover:shadow-[5px_5px_0_var(--ink)] focus-visible:ring-4 focus-visible:ring-ring/60 active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0_var(--ink)] disabled:pointer-events-none disabled:opacity-45 disabled:shadow-none aria-invalid:ring-4 aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: "bg-ink text-sun",
        outline: "bg-white text-ink hover:bg-butter aria-expanded:bg-butter",
        secondary: "bg-sun text-ink",
        ghost:
          "border-transparent bg-transparent shadow-none hover:translate-0 hover:bg-ink/8 hover:shadow-none active:translate-0 active:shadow-none",
        destructive: "bg-tomato text-ink",
        link: "border-transparent bg-transparent text-ink underline-offset-4 shadow-none hover:underline hover:shadow-none",
      },
      size: {
        default: "h-11 gap-2 px-4 text-base",
        xs: "h-8 gap-1 rounded-lg border-2 px-2 text-xs shadow-[2px_2px_0_var(--ink)] [&_svg:not([class*='size-'])]:size-3.5",
        sm: "h-9 gap-1.5 rounded-lg border-2 px-3 text-sm shadow-[3px_3px_0_var(--ink)] [&_svg:not([class*='size-'])]:size-4",
        lg: "h-14 gap-2 rounded-2xl px-6 font-heading text-xl font-normal tracking-wide",
        icon: "size-11",
        "icon-xs":
          "size-8 rounded-lg border-2 shadow-[2px_2px_0_var(--ink)] [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-9 rounded-lg border-2 shadow-[2px_2px_0_var(--ink)]",
        "icon-lg": "size-14",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
