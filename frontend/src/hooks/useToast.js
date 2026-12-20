import { useContext } from "react";
import { ToastContext } from "../components/toastContext";

/**
 * Access toast notifications from any component inside ToastProvider.
 */
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
