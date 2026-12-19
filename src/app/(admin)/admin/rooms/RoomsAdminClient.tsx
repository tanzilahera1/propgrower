"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  App,
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Tabs,
  Tag,
} from "antd";
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  CopyOutlined,
  DeleteOutlined,
  EyeOutlined,
  HomeOutlined,
  MessageOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  SendOutlined,
  TeamOutlined,
  VideoCameraOutlined,
} from "@ant-design/icons";
import AdminCardGrid from "@/components/admin/AdminCardGrid";
import AdminSubShell from "@/components/admin/AdminSubShell";

interface AssignedLeadItem {
  leadRef: string;
  tenantName: string;
  tenantWhatsapp: string;
  notes?: string;
  outcome: "viewing_sent" | "not_closed" | "deal_closed";
  assignedAt: string;
  closedAt?: string;
}

interface RoomListingRow {
  _id: string;
  listingCode: string;
  submittedByRole?: "coordinator" | "owner" | "admin";
  coordinatorName?: string;
  coordinatorEmail?: string;
  coordinatorWhatsapp?: string;
  ownerUserId?: string;
  ownerName?: string;
  ownerEmail?: string;
  ownerWhatsapp?: string;
  city: "doha" | "madeira" | "dubai";
  neighborhood: string;
  title: string;
  roomType: string;
  description?: string;
  features?: string[];
  images?: string[];
  videoUrl?: string;
  monthlyRent: number;
  currency: "QAR" | "EUR" | "AED" | "USD";
  commissionAgreed: string;
  commissionAmount: number;
  coordinatorShare70Amount?: number;
  platformShare30Amount?: number;
  commissionStatus: "unpaid" | "invoiced" | "paid";
  settlementStatus?: "pending" | "due_from_coordinator" | "settled";
  marketingStage?:
    | "pending_review"
    | "marketing_organic"
    | "marketing_paid_ads"
    | "lead_filtered"
    | "viewing_assigned"
    | "deal_closed"
    | "archived";
  status: "pending_review" | "available" | "matched" | "closed";
  matchedSeekerName?: string;
  matchedSeekerWhatsapp?: string;
  assignedLeads?: AssignedLeadItem[];
  notionPageId?: string;
  notes?: string;
  createdAt: string;
}

const MARKETING_STAGE_OPTIONS = [
  { value: "pending_review", label: "Pending Review" },
  { value: "marketing_organic", label: "Organic Marketing" },
  { value: "marketing_paid_ads", label: "Paid Meta Ads" },
  { value: "lead_filtered", label: "Lead Filtered" },
  { value: "viewing_assigned", label: "Viewing Assigned" },
  { value: "deal_closed", label: "Deal Closed (70/30)" },
  { value: "archived", label: "Archived" },
];

function waClean(phone?: string): string {
  return String(phone || "").replace(/[^0-9]/g, "");
}

interface RoomSeekerLead {
  _id: string;
  ticketId?: string;
  fullName: string;
  whatsapp: string;
  email?: string;
  territory: string;
  propertyType: string;
  budget: string;
  moveInTimeframe: string;
  status: string;
  createdAt: string;
}

export default function RoomsAdminClient() {
  const { message } = App.useApp();
  const [listings, setListings] = useState<RoomListingRow[]>([]);
  const [seekers, setSeekers] = useState<RoomSeekerLead[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    dohaCount: 0,
    available: 0,
    matched: 0,
    pendingReview: 0,
    openSeekers: 0,
    commissionEarned: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [refreshKey, setRefreshKey] = useState(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createForm] = Form.useForm();

  const [matchTarget, setMatchTarget] = useState<RoomListingRow | null>(null);
  const [matching, setMatching] = useState(false);
  const [matchForm] = Form.useForm();

  const [detailTarget, setDetailTarget] = useState<RoomListingRow | null>(null);
  const [dispatchingLead, setDispatchingLead] = useState(false);

  const triggerRefresh = useCallback(() => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (cityFilter !== "all") params.set("city", cityFilter);
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (search.trim()) params.set("search", search.trim());

    fetch(`/api/admin/rooms?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (controller.signal.aborted) return;
        if (!ok) throw new Error(d.error || "Failed to load Find-Room data");
        setListings(d.listings || []);
        setSeekers(d.seekerDemands || []);
        if (d.summary) setSummary(d.summary);
      })
      .catch((err) => {
        if (err instanceof Error && err.name === "AbortError") return;
        message.error(err instanceof Error ? err.message : "Load failed.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [cityFilter, statusFilter, search, refreshKey, message]);

  const handleQuickPatch = async (
    row: RoomListingRow,
    patch: Record<string, unknown>,
    successMsg: string
  ) => {
    try {
      const res = await fetch("/api/admin/rooms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row._id, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      message.success(successMsg);
      setListings((prev) =>
        prev.map((l) => (l._id === row._id ? { ...l, ...data.listing } : l))
      );
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Update failed.");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/rooms?id=${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      message.success("Room listing deleted");
      setListings((prev) => prev.filter((l) => l._id !== id));
    } catch {
      message.error("Could not delete room listing.");
    }
  };

  const handleCreateListing = async (values: Record<string, unknown>) => {
    setCreating(true);
    try {
      const res = await fetch("/api/admin/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Create failed");
      message.success(`Room listing ${data.listing?.listingCode} created!`);
      setCreateOpen(false);
      createForm.resetFields();
      triggerRefresh();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Create failed.");
    } finally {
      setCreating(false);
    }
  };

  const openMatchModal = (row: RoomListingRow) => {
    setMatchTarget(row);
    matchForm.setFieldsValue({
      status: row.status === "pending_review" ? "matched" : row.status,
      marketingStage: row.marketingStage || "viewing_assigned",
      matchedSeekerName: row.matchedSeekerName || "",
      matchedSeekerWhatsapp: row.matchedSeekerWhatsapp || "",
      coordinatorWhatsapp: row.coordinatorWhatsapp || "",
      commissionAmount:
        row.commissionAmount > 0
          ? row.commissionAmount
          : Math.round(row.monthlyRent * 0.5),
      commissionStatus: row.commissionStatus || "invoiced",
      settlementStatus: row.settlementStatus || "due_from_coordinator",
      matchedLeadId: "",
      notes: row.notes || "",
    });
  };

  const watchedTenantName = Form.useWatch("matchedSeekerName", matchForm);
  const watchedTenantWa = Form.useWatch("matchedSeekerWhatsapp", matchForm);
  const watchedCoordWa = Form.useWatch("coordinatorWhatsapp", matchForm);
  const watchedCommAmount = Form.useWatch("commissionAmount", matchForm);

  const handleSaveMatch = async (values: Record<string, unknown>) => {
    if (!matchTarget) return;
    setMatching(true);
    try {
      const res = await fetch("/api/admin/rooms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: matchTarget._id, ...values }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Match save failed");
      message.success(`Updated match & commission for ${matchTarget.listingCode}`);
      setMatchTarget(null);
      triggerRefresh();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setMatching(false);
    }
  };

  const renderListingCard = (r: RoomListingRow) => {
    const comm = Number(r.commissionAmount || 0);
    const share70 = r.coordinatorShare70Amount || Math.round(comm * 0.7);
    const share30 = r.platformShare30Amount || Math.max(0, comm - share70);

    return (
      <article className="h-full flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs hover:border-amber-300 transition-colors space-y-3">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-mono font-bold text-xs text-slate-900">
                {r.listingCode}
              </span>
              <Tag
                color={r.city === "doha" ? "gold" : r.city === "madeira" ? "green" : "blue"}
                className="uppercase m-0 text-[10px] font-bold"
              >
                {r.city}
              </Tag>
            </div>
            <Tag
              color={
                r.status === "available"
                  ? "blue"
                  : r.status === "matched"
                  ? "success"
                  : r.status === "pending_review"
                  ? "warning"
                  : "default"
              }
              className="uppercase font-semibold m-0 text-[10px]"
            >
              {r.status.replace("_", " ")}
            </Tag>
          </div>

          <div className="flex items-start gap-2.5 text-xs">
            {r.images && r.images[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={r.images[0]}
                alt={r.title}
                className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
              />
            ) : null}
            <div className="space-y-0.5 min-w-0">
              <div className="font-bold text-slate-900 line-clamp-2">{r.title}</div>
              <div className="text-slate-500">
                {r.neighborhood} • {r.roomType}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                {r.images && r.images.length > 0 && (
                  <Tag className="m-0 text-[10px]">{r.images.length} photo(s)</Tag>
                )}
                {r.videoUrl && (
                  <a
                    href={r.videoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-amber-700 font-semibold hover:underline"
                  >
                    <VideoCameraOutlined /> Video Tour
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5 text-xs space-y-1">
            {r.submittedByRole === "coordinator" && (
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Tag color="purple" className="m-0 text-[10px] font-bold">
                  COORD: {r.coordinatorName || "Partner"}
                </Tag>
                {r.coordinatorWhatsapp && (
                  <span className="font-mono text-[10px] text-purple-700">
                    WA: {r.coordinatorWhatsapp}
                  </span>
                )}
              </div>
            )}
            <div className="font-semibold text-slate-800">
              {r.ownerName || "Protected Reference"}
            </div>
            {r.ownerWhatsapp ? (
              <div className="font-mono text-[11px] text-slate-500">
                {r.ownerWhatsapp}
              </div>
            ) : r.submittedByRole === "coordinator" ? (
              <Tag className="m-0 text-[10px]" color="green">
                Owner Contact Protected (Coordinator Held)
              </Tag>
            ) : null}
            {r.ownerEmail && (
              <div className="text-[11px] text-slate-400 truncate">{r.ownerEmail}</div>
            )}
          </div>

          <div className="rounded-lg border border-slate-100 bg-white px-2.5 py-2 text-xs space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-bold text-slate-900">
                {r.monthlyRent.toLocaleString()} {r.currency}/mo
              </span>
              <span className="text-[11px] text-slate-500">{r.commissionAgreed}</span>
            </div>
            {comm > 0 && (
              <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                <Tag
                  color={
                    r.commissionStatus === "paid"
                      ? "success"
                      : r.commissionStatus === "invoiced"
                      ? "processing"
                      : "default"
                  }
                  className="m-0 text-[10px]"
                >
                  Total: {comm.toLocaleString()} {r.currency} ({r.commissionStatus})
                </Tag>
                <span className="text-[10px] font-mono text-slate-600">
                  70%: {share70.toLocaleString()} | 30%: {share30.toLocaleString()}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <div className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold">
              Marketing Stage
            </div>
            <Select
              size="small"
              value={r.marketingStage || "pending_review"}
              options={MARKETING_STAGE_OPTIONS}
              getPopupContainer={() => document.body}
              onChange={(val) =>
                handleQuickPatch(
                  r,
                  { marketingStage: val },
                  `${r.listingCode} stage -> ${val}`
                )
              }
              className="w-full text-[11px]"
            />
            {r.matchedSeekerName && (
              <div className="text-[11px] text-emerald-700 font-medium">
                Tenant: {r.matchedSeekerName}
              </div>
            )}
          </div>
        </div>

        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
          <Space size="small" wrap>
            <Button
              size="small"
              icon={<EyeOutlined />}
              onClick={() => setDetailTarget(r)}
            >
              Media
            </Button>
            {r.status === "pending_review" && (
              <Button
                size="small"
                type="primary"
                icon={<CheckCircleOutlined />}
                onClick={() =>
                  handleQuickPatch(
                    r,
                    { status: "available" },
                    `${r.listingCode} approved & published`
                  )
                }
                className="bg-emerald-600 hover:bg-emerald-500"
              >
                Approve
              </Button>
            )}
            <Button size="small" onClick={() => openMatchModal(r)}>
              Dispatch / Split
            </Button>
          </Space>
          <Popconfirm
            title="Remove listing?"
            onConfirm={() => handleDelete(r._id)}
            okButtonProps={{ danger: true }}
            getPopupContainer={() => document.body}
          >
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </div>
      </article>
    );
  };

  const renderSeekerCard = (r: RoomSeekerLead) => (
    <article className="h-full flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs hover:border-amber-300 transition-colors space-y-3">
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="font-mono font-bold text-xs text-slate-900">
              {r.ticketId || r._id.slice(-6)}
            </div>
            <div className="text-[11px] text-slate-500">
              {new Date(r.createdAt).toLocaleDateString()}
            </div>
          </div>
          <Tag
            color={r.status === "closed" ? "success" : "processing"}
            className="m-0 font-semibold"
          >
            {r.status.toUpperCase()}
          </Tag>
        </div>

        <div className="text-xs space-y-0.5">
          <div className="font-bold text-slate-900">{r.fullName}</div>
          <div className="font-mono text-slate-600">{r.whatsapp}</div>
          {r.email && <div className="text-slate-400 truncate">{r.email}</div>}
        </div>

        <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5 text-xs space-y-1">
          <div className="font-semibold text-slate-800">{r.territory}</div>
          <div className="text-slate-600">
            {r.propertyType} • {r.budget}
          </div>
          <div className="text-[11px] text-slate-500">
            Move-In: <span className="font-medium text-slate-700">{r.moveInTimeframe}</span>
          </div>
        </div>
      </div>
    </article>
  );

  return (
    <AdminSubShell
      title="Find-Room Marketplace Ops"
      subtitle="Owner room inventory, Doha primary launch, tenant demand tickets, and commission tracking"
      headerExtra={
        <Space>
          <Button icon={<ReloadOutlined />} onClick={triggerRefresh}>
            Refresh
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              createForm.setFieldsValue({
                city: "doha",
                currency: "QAR",
                roomType: "Private Room",
                commissionAgreed: "50% First Month Rent",
                status: "available",
              });
              setCreateOpen(true);
            }}
          >
            Add Owner Room
          </Button>
        </Space>
      }
    >
      <div className="space-y-5">
        <Row gutter={[14, 14]}>
          <Col xs={12} lg={4}>
            <Card size="small" className="shadow-xs border-amber-200 bg-amber-50/40">
              <div className="text-xs text-amber-800 font-semibold">
                Doha Rooms
              </div>
              <div className="text-2xl font-black text-amber-700 mt-1">
                {summary.dohaCount}
              </div>
            </Card>
          </Col>
          <Col xs={12} lg={4}>
            <Card size="small" className="shadow-xs">
              <div className="text-xs text-slate-500">Total Listings</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {summary.total}
              </div>
            </Card>
          </Col>
          <Col xs={12} lg={4}>
            <Card size="small" className="shadow-xs">
              <div className="text-xs text-slate-500">Available Now</div>
              <div className="text-2xl font-black text-blue-600 mt-1">
                {summary.available}
              </div>
            </Card>
          </Col>
          <Col xs={12} lg={4}>
            <Card size="small" className="shadow-xs">
              <div className="text-xs text-slate-500">Pending Review</div>
              <div className="text-2xl font-black text-orange-600 mt-1">
                {summary.pendingReview}
              </div>
            </Card>
          </Col>
          <Col xs={12} lg={4}>
            <Card size="small" className="shadow-xs">
              <div className="text-xs text-slate-500">Matched Deals</div>
              <div className="text-2xl font-black text-emerald-700 mt-1">
                {summary.matched}
              </div>
            </Card>
          </Col>
          <Col xs={12} lg={4}>
            <Card size="small" className="shadow-xs">
              <div className="text-xs text-slate-500">Open Seekers</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {summary.openSeekers}
              </div>
            </Card>
          </Col>
        </Row>

        <Card className="shadow-xs">
          <Tabs
            items={[
              {
                key: "listings",
                label: (
                  <span className="flex items-center gap-1.5">
                    <HomeOutlined />
                    <span>Owner Room Inventory ({listings.length})</span>
                  </span>
                ),
                children: (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="w-full sm:w-72 shrink-0">
                        <Input
                          placeholder="Search code, neighborhood, owner..."
                          prefix={<SearchOutlined className="text-slate-400" />}
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          allowClear
                        />
                      </div>
                      <Select
                        value={cityFilter}
                        onChange={setCityFilter}
                        className="w-40"
                        getPopupContainer={() => document.body}
                        options={[
                          { value: "all", label: "All Cities" },
                          { value: "doha", label: "Doha (Qatar)" },
                          { value: "madeira", label: "Madeira" },
                          { value: "dubai", label: "Dubai" },
                        ]}
                      />
                      <Select
                        value={statusFilter}
                        onChange={setStatusFilter}
                        className="w-44"
                        getPopupContainer={() => document.body}
                        options={[
                          { value: "all", label: "All Status" },
                          { value: "pending_review", label: "Pending Review" },
                          { value: "available", label: "Available" },
                          { value: "matched", label: "Matched" },
                          { value: "closed", label: "Closed" },
                        ]}
                      />
                    </div>

                    <AdminCardGrid
                      items={listings}
                      rowKey={(r) => r._id}
                      renderCard={renderListingCard}
                      loading={loading}
                      emptyDescription="No owner room listings found"
                      defaultPageSize={12}
                    />
                  </div>
                ),
              },
              {
                key: "seekers",
                label: (
                  <span className="flex items-center gap-1.5">
                    <TeamOutlined />
                    <span>Seeker Demand Tickets ({seekers.length})</span>
                  </span>
                ),
                children: (
                  <AdminCardGrid
                    items={seekers}
                    rowKey={(r) => r._id}
                    renderCard={renderSeekerCard}
                    loading={loading}
                    emptyDescription="No seeker demand tickets yet"
                    defaultPageSize={12}
                  />
                ),
              },
            ]}
          />
        </Card>
      </div>

      {/* Add Owner Room Modal */}
      <Modal
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={() => createForm.submit()}
        confirmLoading={creating}
        title="Add Property Owner Room Listing"
        okText="Publish Room"
        width={620}
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={handleCreateListing}
          className="pt-2"
        >
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="city" label="City Hub" rules={[{ required: true }]}>
                <Select
                  onChange={(c) =>
                    createForm.setFieldValue(
                      "currency",
                      c === "doha" ? "QAR" : c === "madeira" ? "EUR" : "AED"
                    )
                  }
                  options={[
                    { value: "doha", label: "Doha (Qatar - Primary)" },
                    { value: "madeira", label: "Madeira (Portugal)" },
                    { value: "dubai", label: "Dubai (UAE)" },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="neighborhood"
                label="Area / Neighborhood"
                rules={[{ required: true }]}
              >
                <Input placeholder="e.g. Najma, Al Sadd, Lusail" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="title" label="Room Title" rules={[{ required: true }]}>
            <Input placeholder="e.g. Master Bedroom near Najma Metro Station" />
          </Form.Item>

          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="roomType" label="Room Type">
                <Select
                  options={[
                    { value: "Master Bedroom", label: "Master Bedroom" },
                    { value: "Private Room", label: "Private Room" },
                    { value: "Studio", label: "Studio" },
                    { value: "Partition", label: "Partition" },
                    { value: "Bedspace", label: "Bedspace" },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="monthlyRent"
                label="Monthly Rent"
                rules={[{ required: true }]}
              >
                <InputNumber className="w-full" min={100} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="currency" label="Currency">
                <Select
                  options={[
                    { value: "QAR", label: "QAR (Doha)" },
                    { value: "EUR", label: "EUR (Madeira)" },
                    { value: "AED", label: "AED (Dubai)" },
                    { value: "USD", label: "USD" },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={8}>
              <Form.Item
                name="ownerName"
                label="Owner Name"
                rules={[{ required: true }]}
              >
                <Input placeholder="Owner full name" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="ownerEmail" label="Owner Email (Links User)">
                <Input placeholder="owner@example.com" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="ownerWhatsapp"
                label="Owner WhatsApp"
                rules={[{ required: true }]}
              >
                <Input placeholder="+974..." />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="commissionAgreed" label="Commission Agreement">
                <Input placeholder="50% First Month Rent" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="status" label="Initial Status">
                <Select
                  options={[
                    { value: "available", label: "Available Immediately" },
                    { value: "pending_review", label: "Pending Review" },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* Match & Commission Modal */}
      <Modal
        open={Boolean(matchTarget)}
        onCancel={() => setMatchTarget(null)}
        onOk={() => matchForm.submit()}
        confirmLoading={matching}
        title={`Match Tenant & Track Commission (${matchTarget?.listingCode || ""})`}
        okText="Save Match & Commission"
        width={560}
      >
        <Form
          form={matchForm}
          layout="vertical"
          onFinish={handleSaveMatch}
          className="pt-2"
        >
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="status" label="Listing Status">
                <Select
                  getPopupContainer={() => document.body}
                  options={[
                    { value: "pending_review", label: "Pending Review" },
                    { value: "available", label: "Available" },
                    { value: "matched", label: "Matched with Tenant" },
                    { value: "closed", label: "Closed" },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="marketingStage" label="Marketing Pipeline Stage">
                <Select
                  getPopupContainer={() => document.body}
                  options={MARKETING_STAGE_OPTIONS}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="matchedLeadId" label="Link Filtered Seeker Ticket (Optional)">
            <Select
              allowClear
              showSearch
              getPopupContainer={() => document.body}
              placeholder="Select matching seeker ticket..."
              optionFilterProp="label"
              onChange={(leadId) => {
                const found = seekers.find((s) => s._id === leadId);
                if (found) {
                  matchForm.setFieldsValue({
                    matchedSeekerName: found.fullName,
                    matchedSeekerWhatsapp: found.whatsapp,
                    marketingStage: "viewing_assigned",
                    status: "matched",
                  });
                }
              }}
              options={seekers.map((s) => ({
                value: s._id,
                label: `${s.ticketId || s._id.slice(-6)} — ${s.fullName} (${s.territory})`,
              }))}
            />
          </Form.Item>

          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="matchedSeekerName" label="Filtered Tenant Name">
                <Input placeholder="Tenant name" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="matchedSeekerWhatsapp" label="Tenant WhatsApp">
                <Input placeholder="+974..." />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="coordinatorWhatsapp" label="Coordinator WA">
                <Input placeholder="+974..." />
              </Form.Item>
            </Col>
          </Row>

          {/* Dispatched Leads History for Multi-Lead Tracking */}
          {matchTarget?.assignedLeads && matchTarget.assignedLeads.length > 0 && (
            <div className="mb-4 p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
              <div className="text-xs font-bold text-slate-700">
                Dispatched Tenant Leads ({matchTarget.assignedLeads.length})
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {matchTarget.assignedLeads.map((ld) => (
                  <div
                    key={ld.leadRef}
                    className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-slate-500 mr-1.5">
                        {ld.leadRef}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {ld.tenantName}
                      </span>{" "}
                      <span className="font-mono text-slate-500">
                        ({ld.tenantWhatsapp})
                      </span>
                    </div>
                    <Space size="small">
                      <Tag
                        color={
                          ld.outcome === "deal_closed"
                            ? "success"
                            : ld.outcome === "not_closed"
                            ? "default"
                            : "gold"
                        }
                        className="m-0 text-[10px]"
                      >
                        {ld.outcome === "deal_closed"
                          ? "Booking Closed"
                          : ld.outcome === "not_closed"
                          ? "Ended (No Deal)"
                          : "Viewing Sent"}
                      </Tag>
                      {ld.outcome === "viewing_sent" && (
                        <Button
                          size="small"
                          icon={<CloseCircleOutlined />}
                          onClick={async () => {
                            const res = await fetch("/api/admin/rooms", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                id: matchTarget._id,
                                action: "updateLeadOutcome",
                                leadRef: ld.leadRef,
                                outcome: "not_closed",
                              }),
                            });
                            if (res.ok) {
                              const json = await res.json();
                              setMatchTarget(json.listing);
                              triggerRefresh();
                              message.success(`${ld.leadRef} marked Ended`);
                            }
                          }}
                        >
                          End Lead
                        </Button>
                      )}
                    </Space>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 1-Click Dispatch Lead & WhatsApp Handoff Buttons */}
          {(waClean(watchedTenantWa) || waClean(watchedCoordWa)) && matchTarget && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex flex-wrap gap-2 items-center justify-between">
              <span className="text-xs font-semibold text-emerald-900">
                Dispatch Lead & 2-Way WhatsApp Handoff:
              </span>
              <Space size="small" wrap>
                {watchedTenantName && watchedTenantWa && (
                  <Button
                    size="small"
                    type="primary"
                    loading={dispatchingLead}
                    icon={<SendOutlined />}
                    onClick={async () => {
                      setDispatchingLead(true);
                      try {
                        const res = await fetch("/api/admin/rooms", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            id: matchTarget._id,
                            action: "dispatchLead",
                            tenantName: watchedTenantName,
                            tenantWhatsapp: watchedTenantWa,
                            coordinatorWhatsapp: watchedCoordWa,
                            matchedLeadId: matchForm.getFieldValue("matchedLeadId"),
                          }),
                        });
                        const json = await res.json();
                        if (!res.ok) throw new Error(json.error || "Dispatch failed");
                        setMatchTarget(json.listing);
                        triggerRefresh();
                        message.success(
                          `Dispatched ${watchedTenantName} to ${matchTarget.listingCode}`
                        );
                      } catch (err) {
                        message.error(
                          err instanceof Error ? err.message : "Dispatch failed"
                        );
                      } finally {
                        setDispatchingLead(false);
                      }
                    }}
                  >
                    + Dispatch Lead to {matchTarget.listingCode}
                  </Button>
                )}
                {waClean(watchedTenantWa) && (
                  <Button
                    size="small"
                    type="primary"
                    icon={<MessageOutlined />}
                    className="bg-emerald-600 hover:bg-emerald-500"
                    onClick={() => {
                      const msg = `Assalamu Alaikum ${watchedTenantName || "there"}, our ${matchTarget.city.toUpperCase()} Field Coordinator (${matchTarget.coordinatorName || "Guide"}) will arrange your viewing for [${matchTarget.listingCode}] "${matchTarget.title}" in ${matchTarget.neighborhood} (${matchTarget.monthlyRent} ${matchTarget.currency}/mo). Coordinator WhatsApp: ${watchedCoordWa || matchTarget.coordinatorWhatsapp || "+97431468133"}`;
                      window.open(
                        `https://wa.me/${waClean(watchedTenantWa)}?text=${encodeURIComponent(msg)}`,
                        "_blank"
                      );
                    }}
                  >
                    Send Coord WA to Tenant
                  </Button>
                )}
                {waClean(watchedCoordWa) && (
                  <Button
                    size="small"
                    icon={<MessageOutlined />}
                    onClick={() => {
                      const msg = `Viewing Assigned [${matchTarget.listingCode}]: ${matchTarget.title} (${matchTarget.neighborhood}). Filtered Tenant: ${watchedTenantName || "Lead"} — WA: ${watchedTenantWa || "N/A"}. Please coordinate showing & closing.`;
                      window.open(
                        `https://wa.me/${waClean(watchedCoordWa)}?text=${encodeURIComponent(msg)}`,
                        "_blank"
                      );
                    }}
                  >
                    Send Tenant WA to Coord
                  </Button>
                )}
              </Space>
            </div>
          )}

          <Row gutter={12}>
            <Col span={8}>
              <Form.Item
                name="commissionAmount"
                label={`Owner Fee (${matchTarget?.currency || "QAR"})`}
              >
                <InputNumber className="w-full" min={0} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="commissionStatus" label="Commission Status">
                <Select
                  getPopupContainer={() => document.body}
                  options={[
                    { value: "unpaid", label: "Unpaid" },
                    { value: "invoiced", label: "Invoiced to Owner" },
                    { value: "paid", label: "Paid / Collected" },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="settlementStatus" label="70/30 Settlement">
                <Select
                  getPopupContainer={() => document.body}
                  options={[
                    { value: "pending", label: "Pending Deal" },
                    { value: "due_from_coordinator", label: "30% Due from Coord" },
                    { value: "settled", label: "70/30 Settled" },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          {Number(watchedCommAmount || 0) > 0 && (
            <div className="mb-3 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs flex justify-between font-mono">
              <span>
                Coord 70%:{" "}
                <strong>
                  {Math.round(Number(watchedCommAmount) * 0.7).toLocaleString()}{" "}
                  {matchTarget?.currency || "QAR"}
                </strong>
              </span>
              <span>
                Platform 30%:{" "}
                <strong>
                  {(
                    Number(watchedCommAmount) -
                    Math.round(Number(watchedCommAmount) * 0.7)
                  ).toLocaleString()}{" "}
                  {matchTarget?.currency || "QAR"}
                </strong>
              </span>
            </div>
          )}

          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Media, Ad Copy & Details Modal */}
      <Modal
        open={Boolean(detailTarget)}
        onCancel={() => setDetailTarget(null)}
        footer={null}
        width={680}
        title={
          detailTarget
            ? `Room Details & Ad Kit — ${detailTarget.listingCode}`
            : "Room Details"
        }
      >
        {detailTarget && (
          <div className="space-y-4 pt-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>
                <div className="font-mono font-bold text-sm text-slate-900">
                  {detailTarget.listingCode}
                </div>
                <div className="text-slate-500">
                  {detailTarget.city.toUpperCase()} • {detailTarget.neighborhood} •{" "}
                  {detailTarget.monthlyRent.toLocaleString()} {detailTarget.currency}/mo
                </div>
              </div>
              <Button
                size="small"
                type="primary"
                icon={<CopyOutlined />}
                onClick={() => {
                  const featText =
                    detailTarget.features && detailTarget.features.length > 0
                      ? `✅ ${detailTarget.features.join(" • ")}`
                      : "";
                  const adCopy = `🏡 ${detailTarget.title}\n📍 Location: ${detailTarget.neighborhood}, ${detailTarget.city.toUpperCase()}\n💰 Rent: ${detailTarget.monthlyRent.toLocaleString()} ${detailTarget.currency}/month\n🛏️ Type: ${detailTarget.roomType}\n${featText}\n${detailTarget.description ? `\n${detailTarget.description}\n` : ""}\n📲 DM or WhatsApp now to schedule your private viewing!\n🔖 Ref ID: ${detailTarget.listingCode}`;
                  navigator.clipboard?.writeText(adCopy);
                  message.success(`Copied FB / Meta Ad caption for ${detailTarget.listingCode}`);
                }}
              >
                Copy FB / Meta Ad Text
              </Button>
            </div>

            {detailTarget.features && detailTarget.features.length > 0 && (
              <div>
                <div className="font-bold text-slate-700 mb-1.5">Features:</div>
                <div className="flex flex-wrap gap-1">
                  {detailTarget.features.map((f) => (
                    <Tag key={f} className="m-0">
                      {f}
                    </Tag>
                  ))}
                </div>
              </div>
            )}

            {detailTarget.description && (
              <div>
                <div className="font-bold text-slate-700 mb-1">Full Description:</div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 whitespace-pre-line text-slate-700">
                  {detailTarget.description}
                </div>
              </div>
            )}

            {detailTarget.videoUrl && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between">
                <span className="font-semibold text-amber-900">
                  <VideoCameraOutlined className="mr-1.5" />
                  Walkthrough Video URL
                </span>
                <a
                  href={detailTarget.videoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-amber-800 underline"
                >
                  Open Video →
                </a>
              </div>
            )}

            <div>
              <div className="font-bold text-slate-700 mb-2">
                Photos ({detailTarget.images?.length || 0})
              </div>
              {detailTarget.images && detailTarget.images.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {detailTarget.images.map((url, idx) => (
                    <a
                      key={`${url}-${idx}`}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-lg overflow-hidden border border-slate-200 hover:border-amber-500"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`${detailTarget.listingCode} photo ${idx + 1}`}
                        className="w-full h-32 object-cover"
                      />
                    </a>
                  ))}
                </div>
              ) : (
                <div className="text-slate-400">No photos attached.</div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </AdminSubShell>
  );
}
