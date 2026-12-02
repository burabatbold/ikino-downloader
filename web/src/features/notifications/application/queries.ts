import { useQuery } from "@tanstack/react-query";
import { inbox } from "../module";

export const useInbox = () => useQuery({ queryKey: ["notifications"], queryFn: () => inbox() });
