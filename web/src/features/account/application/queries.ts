import { useQuery } from "@tanstack/react-query";
import { devices } from "@/features/session";

export const useMyDevices = () => useQuery({ queryKey: ["account", "devices"], queryFn: () => devices.myDevices() });
