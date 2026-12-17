import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  isStaffRole,
  isElevatedAdminRole,
  isSuperAdminRole,
} from "@/types/enums";

export { isElevatedAdminRole, isSuperAdminRole };

export async function requireStaffSession() {
  const session = await auth();
  if (!session?.user?.email || !isStaffRole(session.user.role)) {
    return {
      session: null,
      unauthorizedResponse: NextResponse.json(
        { error: "Access restricted to authenticated staff personnel." },
        { status: 403 }
      ),
    };
  }
  return { session, unauthorizedResponse: null };
}

export function revalidateTemplatesCache(slug?: string) {
  revalidateTag("templates", { expire: 0 });
  revalidatePath("/templates");
  revalidatePath("/templates/all-templates-access");
  if (slug) {
    revalidatePath(`/templates/${slug}`);
    revalidatePath(`/templates/checkout/${slug}`);
  }
}
