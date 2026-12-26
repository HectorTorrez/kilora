import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";
import PhoneInput, {
	type Country,
	getCountryCallingCode,
} from "react-phone-number-input";
import es from "react-phone-number-input/locale/es";
import { FormControl, FormField } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { hasFinePointer } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";
import { FieldShell, type SharedField } from "./form-fields";

const phoneCountryOrder: ("|" | "..." | Country)[] = [
	"SV",
	"GT",
	"HN",
	"NI",
	"CR",
	"PA",
	"MX",
	"US",
	"|",
	"...",
];

type Flags = typeof import("react-phone-number-input/flags")["default"];
let loadedFlags: Flags | undefined;

function useFlags() {
	const [flags, setFlags] = useState(loadedFlags);
	useEffect(() => {
		if (loadedFlags) return;
		let cancelled = false;
		const load = async () => {
			try {
				const module = await import("react-phone-number-input/flags");
				loadedFlags = module.default;
				if (!cancelled) setFlags(loadedFlags);
			} catch {
				loadedFlags = undefined;
			}
		};
		void load();
		return () => {
			cancelled = true;
		};
	}, []);
	return flags;
}

function PhoneCountrySelect({
	value,
	onChange,
	options,
	disabled,
	readOnly,
	iconComponent: _iconComponent,
	...props
}: {
	value?: Country;
	onChange: (country?: Country) => void;
	options: { value?: Country; label: string; divider?: boolean }[];
	disabled?: boolean;
	readOnly?: boolean;
	iconComponent?: unknown;
} & Omit<React.ComponentProps<"select">, "value" | "onChange">) {
	const flags = useFlags();
	const Flag = value ? flags?.[value] : undefined;
	return (
		<div className="relative flex shrink-0 items-center gap-1.5 border-r border-input bg-muted px-3 text-sm text-ink-3 focus-within:text-foreground">
			{value ? (
				<span className="flex h-3.5 w-5 overflow-hidden rounded-[2px] shadow-[0_0_0_1px_rgb(0_0_0/0.1)] [&_svg]:size-full">
					{Flag && <Flag title={es[value] ?? value} />}
				</span>
			) : null}
			<span className="tabular-nums">
				{value ? `+${getCountryCallingCode(value)}` : "+"}
			</span>
			<ChevronDown aria-hidden className="size-3.5" />
			<select
				{...props}
				className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
				value={value ?? ""}
				disabled={disabled || readOnly}
				onChange={(event) =>
					onChange((event.target.value || undefined) as Country | undefined)
				}
			>
				{options.map((option) =>
					option.divider ? (
						<option key="divider" disabled>
							──────────
						</option>
					) : (
						<option key={option.value ?? "ZZ"} value={option.value ?? ""}>
							{option.label}
							{option.value ? ` (+${getCountryCallingCode(option.value)})` : ""}
						</option>
					),
				)}
			</select>
		</div>
	);
}

export function PhoneNumberInput({
	value,
	onChange,
	...props
}: {
	value: string;
	onChange: (value: string) => void;
} & Omit<
	React.ComponentProps<typeof PhoneInput>,
	"value" | "onChange" | "inputComponent" | "countrySelectComponent"
>) {
	return (
		<PhoneInput
			defaultCountry="SV"
			labels={es}
			addInternationalOption={false}
			countryOptionsOrder={phoneCountryOrder}
			countrySelectComponent={PhoneCountrySelect}
			inputComponent={Input}
			className={cn(
				"flex h-10 w-full items-stretch overflow-hidden rounded-md border border-input bg-transparent shadow-xs",
				"focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
				"has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-[3px] has-[[aria-invalid=true]]:ring-destructive/20",
				"dark:bg-input/30 dark:has-[[aria-invalid=true]]:ring-destructive/40",
				"[&_input]:h-full [&_input]:flex-1 [&_input]:rounded-none [&_input]:border-0 [&_input]:bg-transparent [&_input]:shadow-none [&_input]:focus-visible:ring-0 dark:[&_input]:bg-transparent",
			)}
			autoComplete="tel"
			{...props}
			value={value || undefined}
			onChange={(next) => onChange(next ?? "")}
		/>
	);
}

export function PhoneField({
	name,
	label,
	description,
	optional,
	required,
	className,
	autoFocus,
	placeholder,
}: SharedField) {
	const form = useFormContext();
	return (
		<FormField
			control={form.control}
			name={name}
			render={({ field }) => (
				<FieldShell {...{ className, required, label, optional, description }}>
					<FormControl>
						<PhoneNumberInput
							autoFocus={autoFocus && hasFinePointer()}
							placeholder={placeholder}
							name={field.name}
							ref={field.ref}
							onBlur={field.onBlur}
							value={field.value}
							onChange={field.onChange}
						/>
					</FormControl>
				</FieldShell>
			)}
		/>
	);
}
