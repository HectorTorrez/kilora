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

function DrawerContent({
	className,
	children,
	initialFocus,
	...props
}: DrawerPrimitive.Popup.Props) {
	const popupRef = useRef<HTMLDivElement>(null);
	return (
		<DrawerPrimitive.VirtualKeyboardProvider>
			<DrawerPrimitive.Portal>
				<DrawerPrimitive.Backdrop
					data-slot="drawer-backdrop"
					className="drawer-backdrop fixed inset-0 z-50 bg-black/50"
				/>
				<DrawerPrimitive.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
					<DrawerPrimitive.Popup
						ref={popupRef}
						initialFocus={
							initialFocus ??
							((openType) => (openType === "touch" ? popupRef.current : true))
						}
						data-slot="drawer-content"
						className={cn(
							"drawer-popup relative flex max-h-[calc(100dvh-max(1.5rem,env(safe-area-inset-top,0px)))] w-full flex-col rounded-t-2xl border border-b-0 bg-card pb-[env(safe-area-inset-bottom,0px)] text-card-foreground shadow-xl outline-none after:absolute after:inset-x-0 after:top-full after:h-[50dvh] after:bg-card",
							className,
						)}
						{...props}
					>
						<div
							aria-hidden
							className="drawer-grip mx-auto mt-2.5 mb-1 h-1.5 w-10 shrink-0 rounded-full bg-border"
						/>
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
				"drawer-grip flex shrink-0 flex-col gap-1.5 px-5 pt-2 pb-4",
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
				"min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5",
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
				"text-lg leading-snug font-semibold tracking-tight",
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
			className={cn("text-sm leading-relaxed text-muted-foreground", className)}
			{...props}
		/>
	);
}

export {
	Drawer,
	DrawerBody,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
};
