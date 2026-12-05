import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";
import type * as React from "react";
import { useRef } from "react";
import { cn } from "@/lib/utils";

const layerSelector =
	"[data-radix-popper-content-wrapper], [data-slot=popover-content], [data-slot=select-content], [data-sonner-toaster]";

function isLayerTarget(target: EventTarget | null | undefined) {
	return target instanceof Element && target.closest(layerSelector) !== null;
}

function Drawer({ onOpenChange, ...props }: DrawerPrimitive.Root.Props) {
	return (
		<DrawerPrimitive.Root
			data-slot="drawer"
			onOpenChange={(open, details) => {
				if (
					!open &&
					details.reason === "outside-press" &&
					isLayerTarget(details.event?.target)
				) {
					details.cancel();
					return;
				}
				onOpenChange?.(open, details);
			}}
			{...props}
		/>
	);
}

type DrawerSide = "bottom" | "left";

const viewportBySide: Record<DrawerSide, string> = {
	bottom: "flex items-end justify-center",
	left: "flex items-stretch justify-start",
};

const popupBySide: Record<DrawerSide, string> = {
	bottom:
		"max-h-[calc(100dvh-max(1.5rem,env(safe-area-inset-top,0px)))] w-full rounded-t-[20px] pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-12px_40px_-16px_rgb(0_0_0/0.35)] after:absolute after:inset-x-0 after:top-full after:h-[50dvh] after:bg-card dark:border-t",
	left: "h-full w-[min(18rem,calc(100vw-3.5rem))] rounded-r-[20px] pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)] shadow-[12px_0_40px_-16px_rgb(0_0_0/0.35)] after:absolute after:inset-y-0 after:right-full after:w-[50vw] after:bg-card dark:border-r",
};

function DrawerContent({
	className,
	children,
	initialFocus,
	side = "bottom",
	...props
}: DrawerPrimitive.Popup.Props & { side?: DrawerSide }) {
	const popupRef = useRef<HTMLDivElement>(null);
	return (
		<DrawerPrimitive.VirtualKeyboardProvider>
			<DrawerPrimitive.Portal>
				<DrawerPrimitive.Backdrop
					data-slot="drawer-backdrop"
					className="drawer-backdrop fixed inset-0 z-50 bg-black/40"
				/>
				<DrawerPrimitive.Viewport
					className={cn("fixed inset-0 z-50", viewportBySide[side])}
				>
					<DrawerPrimitive.Popup
						ref={popupRef}
						initialFocus={
							initialFocus ??
							((openType) => (openType === "touch" ? popupRef.current : true))
						}
						data-slot="drawer-content"
						className={cn(
							"drawer-popup relative flex flex-col bg-card text-card-foreground outline-none",
							popupBySide[side],
							className,
						)}
						{...props}
					>
						{side === "bottom" ? (
							<div
								aria-hidden
								className="drawer-grip flex h-6 shrink-0 items-center justify-center"
							>
								<span className="h-[5px] w-9 rounded-full bg-muted-foreground/30" />
							</div>
						) : null}
						{children}
					</DrawerPrimitive.Popup>
				</DrawerPrimitive.Viewport>
			</DrawerPrimitive.Portal>
		</DrawerPrimitive.VirtualKeyboardProvider>
	);
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="drawer-header"
			className={cn(
				"drawer-grip flex shrink-0 flex-col gap-1 border-b border-border/70 px-5 pt-1 pb-4",
				className,
			)}
			{...props}
		/>
	);
}

function DrawerBody({ className, ...props }: DrawerPrimitive.Content.Props) {
	return (
		<DrawerPrimitive.Content
			data-slot="drawer-body"
			className={cn(
				"min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-5 pb-5",
				className,
			)}
			{...props}
		/>
	);
}

function DrawerTitle({ className, ...props }: DrawerPrimitive.Title.Props) {
	return (
		<DrawerPrimitive.Title
			data-slot="drawer-title"
			className={cn(
				"text-[1.1875rem] leading-snug font-semibold tracking-tight text-balance",
				className,
			)}
			{...props}
		/>
	);
}

function DrawerDescription({
	className,
	...props
}: DrawerPrimitive.Description.Props) {
	return (
		<DrawerPrimitive.Description
			data-slot="drawer-description"
			className={cn(
				"text-sm leading-relaxed text-pretty text-muted-foreground",
				className,
			)}
			{...props}
		/>
	);
}

const DrawerClose = DrawerPrimitive.Close;

export {
	Drawer,
	DrawerBody,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
};
