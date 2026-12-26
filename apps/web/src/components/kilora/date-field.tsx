import { useFormContext } from "react-hook-form";
import { DatePicker } from "@/components/ui/date-picker";
import { FormControl, FormField } from "@/components/ui/form";
import { hasFinePointer } from "@/lib/use-media-query";
import { FieldShell, type SharedField } from "./form-fields";

export function DateField({
	name,
	label,
	description,
	optional,
	required,
	className,
	autoFocus,
	placeholder = "Elige una fecha",
	disableFuture = true,
}: SharedField & { disableFuture?: boolean }) {
	const form = useFormContext();
	return (
		<FormField
			control={form.control}
			name={name}
			render={({ field }) => (
				<FieldShell {...{ className, required, label, optional, description }}>
					<FormControl>
						<DatePicker
							name={field.name}
							ref={field.ref}
							autoFocus={autoFocus && hasFinePointer()}
							placeholder={placeholder}
							disableFuture={disableFuture}
							value={field.value ?? ""}
							onBlur={field.onBlur}
							onChange={field.onChange}
						/>
					</FormControl>
				</FieldShell>
			)}
		/>
	);
}
