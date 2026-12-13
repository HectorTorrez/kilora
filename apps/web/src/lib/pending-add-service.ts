let pendingAddServiceVehicleId: string | null = null;

export function consumePendingAddService(vehicleId: string): boolean {
	if (pendingAddServiceVehicleId === vehicleId) {
		pendingAddServiceVehicleId = null;
		return true;
	}
	return false;
}
