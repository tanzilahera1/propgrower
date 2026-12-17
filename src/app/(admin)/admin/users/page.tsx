import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import AdminUsersClient from "./AdminUsersClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Users & RBAC Management | PropGrower Admin",
  description:
    "Manage PropGrower user accounts, staff roles, All-Templates Passes, and customer purchase histories.",
  robots: { index: false, follow: false },
};

export default async function AdminUsersPage() {
  await connection();

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
          Loading Users Directory...
        </div>
      }
    >
      <AdminUsersClient />
    </Suspense>
  );
}
