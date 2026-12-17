import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { requireStaffSession } from "@/lib/adminAuth";
import { TemplateOrder } from "@/models/TemplateOrder";
import UserModel from "@/models/User";
import AuditLog from "@/models/AuditLog";
import { generateUserId } from "@/lib/generateUserId";
import { AccountType, UserRole } from "@/types/enums";

export async function POST(request: NextRequest) {
  await connection();
  const { session, unauthorizedResponse } = await requireStaffSession();
  if (unauthorizedResponse || !session) return unauthorizedResponse;

  try {
    const body = await request.json();
    const orderIdParam =
      typeof body.id === "string"
        ? body.id.trim()
        : typeof body.orderId === "string"
        ? body.orderId.trim()
        : "";
    const action = body.action === "reject" ? "reject" : "approve";
    const rejectionReason =
      typeof body.rejectionReason === "string"
        ? body.rejectionReason.trim()
        : "";

    if (!orderIdParam) {
      return NextResponse.json(
        { error: "Order identifier is required." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const order = await TemplateOrder.findOne({
      $or: [{ _id: orderIdParam.match(/^[0-9a-fA-F]{24}$/) ? orderIdParam : undefined }, { orderId: orderIdParam }].filter(
        (cond) => Object.values(cond)[0] !== undefined
      ),
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const email = order.customerInfo.email.toLowerCase().trim();

    if (action === "approve") {
      let customer = await UserModel.findOne({ email });
      if (!customer) {
        const userId = await generateUserId();
        const existingPhone = await UserModel.findOne({
          mobile: order.customerInfo.phone,
        }).select("_id");

        customer = await UserModel.create({
          userId,
          fullname: order.customerInfo.name,
          email,
          mobile: existingPhone ? undefined : order.customerInfo.phone,
          role: UserRole.USER,
          accountType:
            order.orderType === "all-templates-pass"
              ? AccountType.PRO
              : AccountType.VERIFIED,
          hasAllTemplatesAccessPass: order.orderType === "all-templates-pass",
          templateAccessGrantedAt:
            order.orderType === "all-templates-pass" ? new Date() : undefined,
          status: "Active",
        });
      } else {
        if (order.orderType === "all-templates-pass") {
          customer.hasAllTemplatesAccessPass = true;
          customer.templateAccessGrantedAt = new Date();
          if (customer.accountType === AccountType.FREE) {
            customer.accountType = AccountType.PRO;
          }
        } else if (customer.accountType === AccountType.FREE) {
          customer.accountType = AccountType.VERIFIED;
        }
        await customer.save();
      }

      order.userId = String(customer._id);
      order.status = "verified";
      order.verifiedBy = session.user.email;
      order.verifiedAt = new Date();
      order.rejectionReason = undefined;
      await order.save();

      await AuditLog.create({
        title: "Template Order Approved",
        detail: `Order ${order.orderId} (${order.productTitle}) verified for ${email}.`,
        tag: "ORDER_APPROVED",
        color: "green",
        actorEmail: session.user.email,
      });

      return NextResponse.json({
        success: true,
        order: JSON.parse(JSON.stringify(order)),
      });
    }

    // Reject path
    order.status = "rejected";
    order.verifiedBy = session.user.email;
    order.verifiedAt = new Date();
    order.rejectionReason =
      rejectionReason || "Payment could not be verified by staff.";
    await order.save();

    if (order.orderType === "all-templates-pass") {
      const otherVerifiedPass = await TemplateOrder.findOne({
        _id: { $ne: order._id },
        "customerInfo.email": email,
        orderType: "all-templates-pass",
        status: "verified",
      }).select("_id");
      if (!otherVerifiedPass) {
        await UserModel.updateOne(
          { email },
          { $set: { hasAllTemplatesAccessPass: false } }
        );
      }
    }

    await AuditLog.create({
      title: "Template Order Rejected",
      detail: `Order ${order.orderId} (${order.productTitle}) marked rejected for ${email}. Reason: ${order.rejectionReason}`,
      tag: "ORDER_REJECTED",
      color: "red",
      actorEmail: session.user.email,
    });

    return NextResponse.json({
      success: true,
      order: JSON.parse(JSON.stringify(order)),
    });
  } catch (error) {
    console.error("POST /api/admin/purchases/verify error:", error);
    return NextResponse.json(
      { error: "Failed to verify template order." },
      { status: 500 }
    );
  }
}
