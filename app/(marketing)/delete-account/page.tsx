import React from "react";
import { DeleteAccountView } from "@/components/marketing/delete-account-view";

export const metadata = {
  title: "Account & Data Deletion Request — Neurovia",
  description:
    "Request permanent deletion of your Neurovia account, patient profiles, memory files, and family telemetry.",
};

export default function DeleteAccountPage() {
  return <DeleteAccountView />;
}
