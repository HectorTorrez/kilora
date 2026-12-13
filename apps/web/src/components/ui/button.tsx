import type { VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { Slot } from "radix-ui";
import type * as React from "react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "./button-variants";

function Button({
	className,
	variant = "default",
	size = "default",
	asChild = false,
	loading = false,
	loadingLabel,
	disabled,
	children,
	...props
}: React.ComponentProps<"button"> &
	VariantProps<typeof buttonVariants> & {
		asChild?: boolean;
		loading?: boolean;
		loadingLabel?: React.ReactNode;
	}) {
	const Comp = asChild ? Slot.Root : "button";
	const spinner = (
		<Loader2
			data-slot="button-spinner"
			aria-hidden="true"
			className="animate-spin motion-reduce:animate-none"
		/>
	);
	const content = asChild ? (
		children
	) : loadingLabel === undefined ? (
		<>
			{loading && spinner}
			{children}
		</>
	) : (
		<span className="inline-grid *:col-start-1 *:row-start-1">
			<span
				className={cn(
					"inline-flex items-center justify-center gap-2",
					loading && "invisible",
				)}
			>
				{children}
			</span>
			<span
				className={cn(
					"inline-flex items-center justify-center gap-2",
					!loading && "invisible",
				)}
			>
				{spinner}
				{loadingLabel}
			</span>
		</span>
	);

	return (
		<Comp
			data-slot="button"
			data-variant={variant}
			data-size={size}
			className={cn(
				buttonVariants({ variant, size, className }),
				loading && "[&>svg:not([data-slot=button-spinner])]:hidden",
			)}
			{...props}
			disabled={disabled || loading}
			aria-busy={loading || props["aria-busy"]}
		>
			{content}
		</Comp>
	);
}

export { Button };
