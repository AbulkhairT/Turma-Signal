"use client";

import { useRef, useState } from "react";
import type { FieldErrors } from "@/lib/submissions/schemas";

export type SubmitState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success" }
  | { status: "error"; message: string };

/** Posts JSON to an API route and maps its responses to form state. */
export function useSubmit(endpoint: string) {
  const [state, setState] = useState<SubmitState>({ status: "idle" });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const startedAt = useRef(Date.now());

  async function submit(payload: Record<string, unknown>) {
    setState({ status: "submitting" });
    setFieldErrors({});
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, startedAt: startedAt.current })
      });
      const body = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        fieldErrors?: FieldErrors;
        error?: string;
      };

      if (response.ok && body.ok) {
        setState({ status: "success" });
        return true;
      }
      if (body.fieldErrors) {
        setFieldErrors(body.fieldErrors);
        setState({ status: "error", message: "Please fix the highlighted fields." });
        return false;
      }
      setState({
        status: "error",
        message: body.message ?? "Something went wrong and nothing was sent. Please try again."
      });
      return false;
    } catch {
      setState({ status: "error", message: "We couldn't reach the server, so nothing was sent. Check your connection and try again." });
      return false;
    }
  }

  return { state, setState, fieldErrors, setFieldErrors, submit };
}
