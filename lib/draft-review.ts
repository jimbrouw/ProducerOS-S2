import type { DraftReceipt } from "@/lib/data-contracts";

export const APPROVED_DRAFT_LOCK_MESSAGE = "Approved drafts are locked and cannot be overwritten.";

export function approvedDraftLockMessage(approvalState: DraftReceipt["approvalState"]) {
  return approvalState === "approved" ? APPROVED_DRAFT_LOCK_MESSAGE : null;
}
