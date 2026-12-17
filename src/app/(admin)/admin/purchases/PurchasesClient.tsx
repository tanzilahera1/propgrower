"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  App,
  Badge,
  Button,
  Card,
  Col,
  Descriptions,
  Form,
  Input,
  InputNumber,
  Modal,
  Radio,
  Row,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Tooltip,
} from "antd";
import type { TableColumnsType } from "antd";
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  CopyOutlined,
  CrownOutlined,
  EyeOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import AdminSubShell from "@/components/admin/AdminSubShell";
import { getBdPrice, getDiscountedPrice } from "@/utils/templatePrice";

interface TemplateOrderRecord {
  _id: string;
  orderId: string;
  userId?: string;
  orderType: "single-template" | "all-templates-pass";
  productSlug?: string;
  productTitle: string;
  amount: number;
  currency: "BDT" | "USD";
  paymentMethod: "manual-bkash" | "manual-nagad" | "manual-rocket";
  manualPaymentInfo: {
    paymentNumber: string;
    transactionId: string;
    accountType?: string;
  };
  customerInfo: {
    name: string;
    email: string;
    phone: string;
  };
  status: "pending" | "verified" | "rejected";
  source?: "web-checkout" | "admin-manual";
  verifiedBy?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  adminNotes?: string;
  createdAt: string;
}

interface CatalogOption {
  slug: string;
  title: string;
  regularPriceUSD: number;
  salePriceUSD?: number;
  salePriceBDT?: number;
}

interface PurchaseSummary {
  total: number;
  pending: number;
  verified: number;
  rejected: number;
  verifiedRevenueBDT: number;
  allPassCount: number;
}

export default function PurchasesClient() {
  const { message, modal } = App.useApp();
  const [orders, setOrders] = useState<TemplateOrderRecord[]>([]);
  const [catalogOptions, setCatalogOptions] = useState<CatalogOption[]>([]);
  const [summary, setSummary] = useState<PurchaseSummary>({
    total: 0,
    pending: 0,
    verified: 0,
    rejected: 0,
    verifiedRevenueBDT: 0,
    allPassCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const [detailOrder, setDetailOrder] = useState<TemplateOrderRecord | null>(null);
  const [rejectModalOrder, setRejectModalOrder] = useState<TemplateOrderRecord | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [creatingManual, setCreatingManual] = useState(false);
  const [manualForm] = Form.useForm();
  const manualOrderType = Form.useWatch("orderType", manualForm) || "single-template";

  const [refreshKey, setRefreshKey] = useState(0);

  const fetchOrders = useCallback(() => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (typeFilter !== "all") params.set("orderType", typeFilter);
    if (search.trim()) params.set("search", search.trim());

    fetch(`/api/admin/purchases?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (controller.signal.aborted) return;
        if (!ok) throw new Error(data.error || "Failed to load orders");
        setOrders(data.orders || []);
        if (data.summary) setSummary(data.summary);
        if (Array.isArray(data.catalogOptions)) {
          setCatalogOptions(data.catalogOptions);
        }
      })
      .catch((error) => {
        if (error instanceof Error && error.name === "AbortError") return;
        message.error(
          error instanceof Error
            ? error.message
            : "Could not load template orders."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [statusFilter, typeFilter, search, refreshKey, message]);

  const handleApprove = (record: TemplateOrderRecord) => {
    modal.confirm({
      title: `Approve Order ${record.orderId}?`,
      content:
        record.orderType === "all-templates-pass"
          ? `This verifies Tk ${record.amount.toLocaleString()} (${record.manualPaymentInfo?.transactionId}) and grants ${record.customerInfo.email} the Lifetime All-Templates Pass.`
          : `This verifies payment (${record.manualPaymentInfo?.transactionId}) for "${record.productTitle}" and unlocks downloads for ${record.customerInfo.email}.`,
      okText: "Approve & Unlock",
      okType: "primary",
      onOk: async () => {
        setActionLoadingId(record._id);
        try {
          const res = await fetch("/api/admin/purchases/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: record._id, action: "approve" }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Verification failed");
          message.success(`Order ${record.orderId} approved!`);
          await fetchOrders();
        } catch (err) {
          message.error(
            err instanceof Error ? err.message : "Failed to approve order."
          );
        } finally {
          setActionLoadingId(null);
        }
      },
    });
  };

  const handleRejectConfirm = async () => {
    if (!rejectModalOrder) return;
    setActionLoadingId(rejectModalOrder._id);
    try {
      const res = await fetch("/api/admin/purchases/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: rejectModalOrder._id,
          action: "reject",
          rejectionReason:
            rejectionReason.trim() || "Transaction ID not matched.",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Rejection failed");
      message.warning(`Order ${rejectModalOrder.orderId} marked rejected.`);
      setRejectModalOrder(null);
      setRejectionReason("");
      await fetchOrders();
    } catch (err) {
      message.error(
        err instanceof Error ? err.message : "Failed to reject order."
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCreateManualOrder = async (values: Record<string, unknown>) => {
    setCreatingManual(true);
    try {
      const res = await fetch("/api/admin/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create order");
      message.success(`Created order ${data.order?.orderId}!`);
      setManualModalOpen(false);
      manualForm.resetFields();
      await fetchOrders();
    } catch (err) {
      message.error(
        err instanceof Error ? err.message : "Could not create manual order."
      );
    } finally {
      setCreatingManual(false);
    }
  };

  const handleTemplateSelect = (slug: string) => {
    const found = catalogOptions.find((t) => t.slug === slug);
    if (!found) return;
    const usd = getDiscountedPrice(found.regularPriceUSD, found.salePriceUSD);
    const bdt = getBdPrice(usd, found.salePriceBDT);
    manualForm.setFieldsValue({ amount: bdt, currency: "BDT" });
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    message.success(`${label} copied`);
  };

  const formatMethodLabel = (method: string) => {
    if (method === "manual-bkash") return <Tag color="magenta">bKash</Tag>;
    if (method === "manual-nagad") return <Tag color="orange">Nagad</Tag>;
    if (method === "manual-rocket") return <Tag color="purple">Rocket</Tag>;
    return <Tag>{method}</Tag>;
  };

  const columns: TableColumnsType<TemplateOrderRecord> = [
    {
      title: "Order ID & Date",
      key: "orderId",
      width: 200,
      render: (_, record) => (
        <div className="space-y-1">
          <div className="font-mono font-bold text-xs text-slate-900 flex items-center gap-1.5">
            <span>{record.orderId}</span>
            <Tooltip title="Copy Order ID">
              <CopyOutlined
                className="text-slate-400 hover:text-amber-600 cursor-pointer"
                onClick={() => copyText(record.orderId, "Order ID")}
              />
            </Tooltip>
          </div>
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <span>
              {new Date(record.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            {record.source === "admin-manual" && (
              <Tag color="blue" className="text-[10px] m-0 px-1 py-0">
                Manual
              </Tag>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "Customer",
      key: "customer",
      width: 220,
      render: (_, record) => (
        <div className="space-y-0.5 text-xs">
          <div className="font-semibold text-slate-900">
            {record.customerInfo.name}
          </div>
          <div className="text-slate-500 truncate max-w-[200px]">
            {record.customerInfo.email}
          </div>
          <div className="font-mono text-[11px] text-slate-600">
            {record.customerInfo.phone}
          </div>
        </div>
      ),
    },
    {
      title: "Product / Access",
      key: "product",
      width: 230,
      render: (_, record) => (
        <div className="space-y-1">
          {record.orderType === "all-templates-pass" ? (
            <Tag color="gold" icon={<CrownOutlined />} className="m-0 font-bold">
              All-Templates Pass
            </Tag>
          ) : (
            <Tag color="geekblue" className="m-0">
              Single Template
            </Tag>
          )}
          <div className="text-xs font-medium text-slate-800 line-clamp-1">
            {record.productTitle}
          </div>
        </div>
      ),
    },
    {
      title: "Payment & TrxID",
      key: "payment",
      width: 210,
      render: (_, record) => (
        <div className="space-y-1 text-xs">
          <div className="flex items-center gap-1.5">
            {formatMethodLabel(record.paymentMethod)}
            <span className="font-mono text-slate-700">
              {record.manualPaymentInfo?.paymentNumber}
            </span>
          </div>
          <div className="font-mono text-[11px] bg-slate-100 px-2 py-0.5 rounded inline-flex items-center gap-1.5">
            <span className="font-bold text-slate-800">
              {record.manualPaymentInfo?.transactionId}
            </span>
            <CopyOutlined
              className="text-slate-400 hover:text-amber-600 cursor-pointer"
              onClick={() =>
                copyText(
                  record.manualPaymentInfo?.transactionId || "",
                  "Transaction ID"
                )
              }
            />
          </div>
        </div>
      ),
    },
    {
      title: "Amount",
      key: "amount",
      width: 115,
      render: (_, record) => (
        <span className="font-mono font-bold text-slate-900 text-xs">
          {record.currency === "BDT"
            ? `Tk ${record.amount.toLocaleString()}`
            : `$${record.amount.toLocaleString()}`}
        </span>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 115,
      render: (status: string) => {
        if (status === "verified") {
          return <Tag color="success">VERIFIED</Tag>;
        }
        if (status === "rejected") {
          return <Tag color="error">REJECTED</Tag>;
        }
        return <Tag color="warning">PENDING</Tag>;
      },
    },
    {
      title: "Actions",
      key: "actions",
      fixed: "right",
      width: 210,
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="Inspect Details">
            <Button
              size="small"
              icon={<EyeOutlined />}
              onClick={() => setDetailOrder(record)}
            />
          </Tooltip>
          {record.status !== "verified" && (
            <Button
              size="small"
              type="primary"
              loading={actionLoadingId === record._id}
              icon={<CheckCircleOutlined />}
              onClick={() => handleApprove(record)}
              className="bg-emerald-600 hover:bg-emerald-500"
            >
              Approve
            </Button>
          )}
          {record.status !== "rejected" && (
            <Button
              size="small"
              danger
              loading={actionLoadingId === record._id}
              icon={<CloseCircleOutlined />}
              onClick={() => {
                setRejectModalOrder(record);
                setRejectionReason("");
              }}
            >
              Reject
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <AdminSubShell
      title="Template Purchases & Verification"
      subtitle="Verify bKash, Nagad, and Rocket TrxIDs, unlock downloads, and issue All-Templates Passes"
      headerExtra={
        <Space>
          <Button icon={<ReloadOutlined />} onClick={fetchOrders}>
            Refresh
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              manualForm.setFieldsValue({
                orderType: "single-template",
                paymentMethod: "manual-bkash",
                currency: "BDT",
                amount: 2280,
                autoVerify: true,
              });
              setManualModalOpen(true);
            }}
          >
            Manual Order
          </Button>
        </Space>
      }
    >
      <div className="space-y-5">
        {/* KPI Row */}
        <Row gutter={[14, 14]}>
          <Col xs={12} lg={6}>
            <Card size="small" className="shadow-xs">
              <div className="text-xs text-slate-500 font-medium">Total Orders</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {summary.total}
              </div>
            </Card>
          </Col>
          <Col xs={12} lg={6}>
            <Card size="small" className="shadow-xs border-amber-200 bg-amber-50/40">
              <div className="text-xs text-amber-800 font-semibold flex items-center justify-between">
                <span>Pending Verification</span>
                <Badge status="processing" color="orange" />
              </div>
              <div className="text-2xl font-black text-amber-700 mt-1">
                {summary.pending}
              </div>
            </Card>
          </Col>
          <Col xs={12} lg={6}>
            <Card size="small" className="shadow-xs">
              <div className="text-xs text-slate-500 font-medium">
                Verified Revenue (BDT)
              </div>
              <div className="text-2xl font-black text-emerald-700 mt-1 font-mono">
                Tk {summary.verifiedRevenueBDT.toLocaleString()}
              </div>
            </Card>
          </Col>
          <Col xs={12} lg={6}>
            <Card size="small" className="shadow-xs">
              <div className="text-xs text-slate-500 font-medium">
                Verified All-Pass Orders
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {summary.allPassCount}
              </div>
            </Card>
          </Col>
        </Row>

        {/* Filter Bar + Table */}
        <Card className="shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="w-full sm:w-72 shrink-0">
                <Input
                  placeholder="Search Order ID, TrxID, email, phone..."
                  prefix={<SearchOutlined className="text-slate-400" />}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  allowClear
                />
              </div>
              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                className="w-36"
                options={[
                  { value: "all", label: "All Status" },
                  { value: "pending", label: "Pending" },
                  { value: "verified", label: "Verified" },
                  { value: "rejected", label: "Rejected" },
                ]}
              />
              <Select
                value={typeFilter}
                onChange={setTypeFilter}
                className="w-44"
                options={[
                  { value: "all", label: "All Order Types" },
                  { value: "single-template", label: "Single Template" },
                  { value: "all-templates-pass", label: "All-Templates Pass" },
                ]}
              />
            </div>
          </div>

          <Table
            rowKey="_id"
            columns={columns}
            dataSource={orders}
            loading={loading}
            scroll={{ x: 1120 }}
            pagination={{ pageSize: 15, showSizeChanger: true }}
          />
        </Card>
      </div>

      {/* Order Details Modal */}
      <Modal
        open={Boolean(detailOrder)}
        onCancel={() => setDetailOrder(null)}
        title={`Order Details: ${detailOrder?.orderId || ""}`}
        footer={
          detailOrder ? (
            <Space>
              <Button onClick={() => setDetailOrder(null)}>Close</Button>
              {detailOrder.status !== "verified" && (
                <Button
                  type="primary"
                  onClick={() => {
                    const target = detailOrder;
                    setDetailOrder(null);
                    handleApprove(target);
                  }}
                >
                  Approve Payment
                </Button>
              )}
            </Space>
          ) : null
        }
        width={640}
      >
        {detailOrder && (
          <Descriptions bordered column={1} size="small" className="mt-3">
            <Descriptions.Item label="Order ID">
              <span className="font-mono font-bold">{detailOrder.orderId}</span>
            </Descriptions.Item>
            <Descriptions.Item label="Product / Pass">
              {detailOrder.productTitle}
            </Descriptions.Item>
            <Descriptions.Item label="Customer">
              {detailOrder.customerInfo.name} ({detailOrder.customerInfo.email})
            </Descriptions.Item>
            <Descriptions.Item label="Contact / WhatsApp">
              {detailOrder.customerInfo.phone}
            </Descriptions.Item>
            <Descriptions.Item label="Payment Method">
              {detailOrder.paymentMethod.replace("manual-", "").toUpperCase()} •
              Sender: {detailOrder.manualPaymentInfo?.paymentNumber}
            </Descriptions.Item>
            <Descriptions.Item label="Transaction ID (TrxID)">
              <span className="font-mono font-bold">
                {detailOrder.manualPaymentInfo?.transactionId}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label="Amount">
              {detailOrder.currency === "BDT"
                ? `Tk ${detailOrder.amount.toLocaleString()}`
                : `$${detailOrder.amount.toLocaleString()}`}
            </Descriptions.Item>
            <Descriptions.Item label="Status">
              {detailOrder.status.toUpperCase()}
            </Descriptions.Item>
            {detailOrder.verifiedBy && (
              <Descriptions.Item label="Processed By">
                {detailOrder.verifiedBy}{" "}
                {detailOrder.verifiedAt
                  ? `on ${new Date(detailOrder.verifiedAt).toLocaleString()}`
                  : ""}
              </Descriptions.Item>
            )}
            {detailOrder.rejectionReason && (
              <Descriptions.Item label="Rejection Reason">
                <span className="text-red-600">{detailOrder.rejectionReason}</span>
              </Descriptions.Item>
            )}
            {detailOrder.adminNotes && (
              <Descriptions.Item label="Admin Notes">
                {detailOrder.adminNotes}
              </Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        open={Boolean(rejectModalOrder)}
        onCancel={() => setRejectModalOrder(null)}
        onOk={handleRejectConfirm}
        okText="Confirm Reject"
        okButtonProps={{ danger: true, loading: Boolean(actionLoadingId) }}
        title={`Reject Order ${rejectModalOrder?.orderId || ""}`}
      >
        <div className="space-y-3 pt-2">
          <p className="text-xs text-slate-600 m-0">
            Provide a short reason so staff and customer dashboards show why this
            TrxID was rejected:
          </p>
          <Input.TextArea
            rows={3}
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="e.g. TrxID not found or insufficient payment amount"
          />
        </div>
      </Modal>

      {/* Create Manual Order Modal */}
      <Modal
        open={manualModalOpen}
        onCancel={() => setManualModalOpen(false)}
        onOk={() => manualForm.submit()}
        confirmLoading={creatingManual}
        title="Record Manual WhatsApp / Direct Order"
        okText="Create Order"
        width={600}
      >
        <Form
          form={manualForm}
          layout="vertical"
          onFinish={handleCreateManualOrder}
          className="pt-2"
        >
          <Form.Item name="orderType" label="Order Type" rules={[{ required: true }]}>
            <Radio.Group
              onChange={(e) => {
                if (e.target.value === "all-templates-pass") {
                  manualForm.setFieldsValue({ amount: 16000, currency: "BDT" });
                }
              }}
            >
              <Radio value="single-template">Single Template</Radio>
              <Radio value="all-templates-pass">All-Templates Lifetime Pass</Radio>
            </Radio.Group>
          </Form.Item>

          {manualOrderType === "single-template" && (
            <Form.Item
              name="productSlug"
              label="Select Template"
              rules={[{ required: true, message: "Select a template" }]}
            >
              <Select
                showSearch
                placeholder="Choose template..."
                optionFilterProp="label"
                onChange={handleTemplateSelect}
                options={catalogOptions.map((c) => ({
                  value: c.slug,
                  label: `${c.title} (${c.slug})`,
                }))}
              />
            </Form.Item>
          )}

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item
                name="name"
                label="Customer Name"
                rules={[{ required: true }]}
              >
                <Input placeholder="Full name" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="email"
                label="Customer Email"
                rules={[{ required: true, type: "email" }]}
              >
                <Input placeholder="customer@example.com" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item
                name="phone"
                label="WhatsApp / Phone"
                rules={[{ required: true }]}
              >
                <Input placeholder="017XXXXXXXX" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="paymentMethod"
                label="Payment Method"
                rules={[{ required: true }]}
              >
                <Select
                  options={[
                    { value: "manual-bkash", label: "bKash" },
                    { value: "manual-nagad", label: "Nagad" },
                    { value: "manual-rocket", label: "Rocket" },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="paymentNumber" label="Sender Number">
                <Input placeholder="01XXXXXXXXX" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="transactionId" label="Transaction ID (TrxID)">
                <Input placeholder="Leave blank for auto ref" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item
                name="amount"
                label="Amount"
                rules={[{ required: true }]}
              >
                <InputNumber className="w-full" min={1} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="currency" label="Currency">
                <Select
                  options={[
                    { value: "BDT", label: "BDT (Tk)" },
                    { value: "USD", label: "USD ($)" },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="adminNotes" label="Notes (Optional)">
            <Input placeholder="e.g. Received via WhatsApp screenshot" />
          </Form.Item>

          <Form.Item
            name="autoVerify"
            label="Approve & Unlock Immediately"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </AdminSubShell>
  );
}
