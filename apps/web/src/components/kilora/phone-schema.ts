import { isValidPhoneNumber } from "react-phone-number-input";
import { z } from "zod";

export const optionalPhone = z
	.string()
	.trim()
	.refine(
		(value) => !value || isValidPhoneNumber(value),
		"Ingresa un teléfono válido para el país elegido",
	);
