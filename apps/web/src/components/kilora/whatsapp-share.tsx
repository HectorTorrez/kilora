import { MessageCircle } from "lucide-react";
import { useId, useState } from "react";
import { isValidPhoneNumber } from "react-phone-number-input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PhoneNumberInput } from "./form-fields";

function whatsAppToNumber(whatsAppURL: string, phone: string) {
	try {
		const url = new URL(whatsAppURL);
		url.pathname = `/${phone.replace(/\D/g, "")}`;
		return url.toString();
	} catch {
		return whatsAppURL;
	}
}

export function WhatsAppShare({
	whatsAppURL,
	label = "Compartir por WhatsApp",
	phoneLabel = "Número de WhatsApp",
}: {
	whatsAppURL: string;
	label?: string;
	phoneLabel?: string;
}) {
	const scope = useId();
	const [phone, setPhone] = useState("");
	const invalid = phone !== "" && !isValidPhoneNumber(phone);
	const href =
		phone && !invalid ? whatsAppToNumber(whatsAppURL, phone) : whatsAppURL;
	return (
		<div className="grid gap-2">
			<Label htmlFor={`${scope}-phone`}>
				{phoneLabel} <span className="font-normal text-ink-3">(opcional)</span>
			</Label>
			<PhoneNumberInput
				id={`${scope}-phone`}
				placeholder="7000 0000"
				value={phone}
				onChange={setPhone}
				aria-invalid={invalid}
				aria-describedby={`${scope}-hint`}
			/>
			<p
				id={`${scope}-hint`}
				className={invalid ? "text-xs text-destructive" : "text-xs text-ink-3"}
			>
				{invalid
					? "Revisá el número: parece incompleto."
					: "Escribilo para abrir el chat directo, o dejalo vacío para elegir el contacto en WhatsApp."}
			</p>
			<Button asChild={!invalid} disabled={invalid} className="w-full sm:w-fit">
				{invalid ? (
					<>
						<MessageCircle className="size-4" />
						{label}
					</>
				) : (
					<a href={href} target="_blank" rel="noopener noreferrer">
						<MessageCircle className="size-4" />
						{label}
					</a>
				)}
			</Button>
		</div>
	);
}
