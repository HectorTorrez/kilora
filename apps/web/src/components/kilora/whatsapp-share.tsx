import { useId, useState } from "react";
import { isValidPhoneNumber } from "react-phone-number-input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PhoneNumberInput } from "./phone-field";
import { WhatsappIcon } from "./whatsapp-icon";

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
				aria-describedby={invalid ? `${scope}-hint` : undefined}
			/>
			{invalid && (
				<p id={`${scope}-hint`} className="text-xs text-destructive">
					Revisa el número: parece incompleto.
				</p>
			)}
			<Button asChild={!invalid} disabled={invalid} className="w-full sm:w-fit">
				{invalid ? (
					<>
						<WhatsappIcon className="size-4" />
						{label}
					</>
				) : (
					<a href={href} target="_blank" rel="noopener noreferrer">
						<WhatsappIcon className="size-4" />
						{label}
					</a>
				)}
			</Button>
		</div>
	);
}
