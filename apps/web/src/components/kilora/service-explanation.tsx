import { MessageSquareText } from "lucide-react";
import {
	type ServiceQuestion,
	useAssistantRequest,
} from "@/components/kilora/assistant-context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ServiceExplanation({
	className,
	...service
}: ServiceQuestion & { className?: string }) {
	const assistant = useAssistantRequest();
	return (
		<Button
			type="button"
			variant="ghost"
			size="sm"
			className={cn(
				"mt-3 -ml-2 min-h-11 touch-manipulation text-seal",
				className,
			)}
			onClick={() => assistant?.askAboutService({ ...service })}
		>
			<MessageSquareText className="size-4" aria-hidden />
			¿Qué me hicieron?
		</Button>
	);
}
