"use client";
import { useStore } from "./store";
import { useCurrentUser } from "./auth";

/** Customer milik akun pelanggan yang sedang login */
export function useMyCustomer() {
  const user = useCurrentUser();
  return useStore((s) => s.customers.find((c) => c.id === user?.customerId) ?? null);
}

/** Vendor milik akun vendor yang sedang login */
export function useMyVendor() {
  const user = useCurrentUser();
  return useStore((s) => s.vendors.find((v) => v.id === user?.vendorId) ?? null);
}
