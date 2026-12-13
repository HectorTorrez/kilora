import { type ReactNode, useState } from "react";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	Drawer,
	DrawerBody,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
} from "@/components/ui/drawer";
import { phoneQuery, useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";

export function FormDialog({
	open,
	onOpenChange,
	title,
	description,
	children,
	className,
	titleClassName,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: ReactNode;
	description?: ReactNode;
	children: ReactNode;
	className?: string;
	titleClassName?: string;
}) {
	const isPhone = useMediaQuery(phoneQuery);
	const [cachedContent, setCachedContent] = useState<ReactNode>(
		open ? children : null,
	);
	if (open && cachedContent !== children) {
		setCachedContent(children);
	}
	const content = open ? children : cachedContent;

	if (isPhone) {
		return (
			<Drawer open={open} onOpenChange={(next) => onOpenChange(next)}>
				<DrawerContent>
					<DrawerHeader>
						<DrawerTitle className={titleClassName}>{title}</DrawerTitle>
						{description ? (
							<DrawerDescription>{description}</DrawerDescription>
						) : null}
					</DrawerHeader>
					<DrawerBody>{content}</DrawerBody>
				</DrawerContent>
			</Drawer>
		);
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				className={cn(
					"max-h-[90dvh] overflow-y-auto overscroll-contain",
					className,
				)}
				onInteractOutside={(event) => {
					const target = event.target;
					if (
						target instanceof Element &&
						target.closest("[data-slot=popover-content]")
					)
						event.preventDefault();
				}}
			>
				<DialogHeader>
					<DialogTitle className={titleClassName}>{title}</DialogTitle>
					{description ? (
						<DialogDescription>{description}</DialogDescription>
					) : null}
				</DialogHeader>
				{content}
			</DialogContent>
		</Dialog>
	);
}
