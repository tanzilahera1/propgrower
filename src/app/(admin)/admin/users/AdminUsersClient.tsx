"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  App,
  Avatar,
  Button,
  Card,
  Col,
  Form,
  Input,
  Modal,
  Popconfirm,
  Row,
  Segmented,
  Select,
  Space,
  Switch,
  Tag,
} from "antd";
import {
  CrownOutlined,
  DeleteOutlined,
  EyeOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import AdminCardGrid from "@/components/admin/AdminCardGrid";
import AdminSubShell from "@/components/admin/AdminSubShell";
import User360Drawer, { User360Summary } from "@/components/admin/User360Drawer";
import {
  AccountType,
  ServiceVertical,
  UserRole,
  formatUserRole,
  isElevatedAdminRole,
  isSuperAdminRole,
} from "@/types/enums";

interface UserServiceSummary {
  activeServices: ServiceVertical[];
  templates: {
    totalOrders: number;
    verifiedOrders: number;
    verifiedSpentBDT: number;
    hasPass: boolean;
  };
  agency: {
    campaignCount: number;
    totalGmv: number;
    totalAdBudget: number;
  };
  leads: {
    planTier: string;
    status: string;
    dailyQuota: number;
    monthlyQuota: number;
    leadsDeliveredToday: number;
  } | null;
  coordinators: {
    partnerStatus: string | null;
    agreedSplit: string;
    dealsClosed: number;
    escrowCount: number;
  };
  findRoom: {
    listingsCount: number;
    matchedCount: number;
    requestsCount: number;
    primaryCity?: string | null;
  };
}

interface UserRow extends User360Summary {
  lastLogin?: string;
  createdAt: string;
  serviceSummary: UserServiceSummary;
}

const ROLE_OPTIONS = [
  { value: UserRole.USER, label: "Registered User" },
  { value: UserRole.BROKER, label: "Licensed Broker (/leads)" },
  { value: UserRole.CLIENT, label: "Agency Ads Client (/agency)" },
  { value: UserRole.COORDINATOR, label: "Coordinator 70/30" },
  { value: UserRole.PROPERTY_OWNER, label: "Property / Room Owner" },
  { value: UserRole.OPERATOR, label: "Operations Staff" },
  { value: UserRole.ADMIN, label: "Platform Admin" },
  { value: UserRole.SUPER_ADMIN, label: "Super Admin" },
];

export default function AdminUsersClient() {
  const { message } = App.useApp();
  const { data: session } = useSession();
  const currentEmail = session?.user?.email?.toLowerCase() || "";
  const actorIsAdmin = isElevatedAdminRole(session?.user?.role);
  const actorIsSuper = isSuperAdminRole(session?.user?.role);

  const [users, setUsers] = useState<UserRow[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    allPassHolders: 0,
    templatesUsers: 0,
    agencyClients: 0,
    leadSubscribers: 0,
    coordinators: 0,
    findRoomUsers: 0,
    staff: 0,
  });
  const [loading, setLoading] = useState(true);
  const [updatingKey, setUpdatingKey] = useState<string | null>(null);

  const [serviceTab, setServiceTab] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [territoryFilter, setTerritoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [passFilter, setPassFilter] = useState("all");

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createForm] = Form.useForm();

  const [drawerUser, setDrawerUser] = useState<UserRow | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [refreshKey, setRefreshKey] = useState(0);

  const fetchUsers = useCallback(() => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  }, []);

  const silentReloadUsers = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (roleFilter !== "all") params.set("role", roleFilter);
    if (territoryFilter !== "all") params.set("territory", territoryFilter);
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (passFilter !== "all") params.set("pass", passFilter);
    if (serviceTab !== "all") params.set("service", serviceTab);

    fetch(`/api/admin/users?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (controller.signal.aborted) return;
        if (!ok) throw new Error(data.error || "Failed to load users");
        setUsers(data.users || []);
        if (data.summary) setSummary(data.summary);
      })
      .catch((error) => {
        if (error instanceof Error && error.name === "AbortError") return;
        message.error(
          error instanceof Error ? error.message : "Could not load users."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [
    search,
    roleFilter,
    territoryFilter,
    statusFilter,
    passFilter,
    serviceTab,
    refreshKey,
    message,
  ]);

  const handlePatchUser = async (
    user: UserRow,
    patch: Record<string, unknown>,
    successLabel: string
  ) => {
    const key = `${user._id}-${Object.keys(patch).join(",")}`;
    setUpdatingKey(key);
    try {
      const res = await fetch(`/api/admin/users/${user._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      message.success(successLabel);
      setUsers((prev) =>
        prev.map((row) => (row._id === user._id ? { ...row, ...patch } : row))
      );
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : "Failed to update user."
      );
    } finally {
      setUpdatingKey(null);
    }
  };

  const handleDeleteUser = async (user: UserRow) => {
    try {
      const res = await fetch(`/api/admin/users/${user._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      message.success(`Removed account ${user.email}`);
      setUsers((prev) => prev.filter((row) => row._id !== user._id));
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : "Failed to remove user."
      );
    }
  };

  const handleCreateUser = async (values: Record<string, unknown>) => {
    setCreating(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Create failed");
      message.success(`User ${data.user?.email} created!`);
      setCreateOpen(false);
      createForm.resetFields();
      fetchUsers();
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : "Failed to create user."
      );
    } finally {
      setCreating(false);
    }
  };

  const renderServiceMatrix = (record: UserRow) => {
    const s = record.serviceSummary;
    const badges: React.ReactNode[] = [];

    if (s.templates.hasPass) {
      badges.push(
        <Tag key="tmpl-pass" color="gold" icon={<CrownOutlined />} className="m-0 text-[10px]">
          Templates: All-Pass
        </Tag>
      );
    } else if (s.templates.totalOrders > 0) {
      badges.push(
        <Tag key="tmpl" color="blue" className="m-0 text-[10px]">
          Templates ({s.templates.verifiedOrders}/{s.templates.totalOrders})
        </Tag>
      );
    }

    if (s.agency.campaignCount > 0 || record.role === UserRole.CLIENT) {
      badges.push(
        <Tag key="agency" color="purple" className="m-0 text-[10px]">
          Agency Ads ({s.agency.campaignCount})
        </Tag>
      );
    }

    if (s.leads || record.role === UserRole.BROKER) {
      badges.push(
        <Tag
          key="leads"
          color={s.leads?.status === "active" ? "green" : "default"}
          className="m-0 text-[10px] uppercase"
        >
          Leads: {s.leads ? s.leads.planTier : "Broker"}
        </Tag>
      );
    }

    if (
      s.coordinators.partnerStatus ||
      s.coordinators.escrowCount > 0 ||
      record.role === UserRole.COORDINATOR ||
      record.role === UserRole.PARTNER
    ) {
      badges.push(
        <Tag key="coord" color="cyan" className="m-0 text-[10px]">
          Coord ({s.coordinators.agreedSplit})
        </Tag>
      );
    }

    if (
      s.findRoom.listingsCount > 0 ||
      s.findRoom.requestsCount > 0 ||
      record.role === UserRole.PROPERTY_OWNER
    ) {
      badges.push(
        <Tag key="room" color="orange" className="m-0 text-[10px]">
          Find-Room ({s.findRoom.listingsCount}L / {s.findRoom.requestsCount}R)
        </Tag>
      );
    }

    if (badges.length === 0) {
      return (
        <span className="text-[11px] text-slate-400">No active service</span>
      );
    }

    return <div className="flex flex-wrap gap-1">{badges}</div>;
  };

  const renderUserCard = (record: UserRow) => {
    const isSelf = record.email.toLowerCase() === currentEmail;
    const targetIsSuper = isSuperAdminRole(record.role);
    const roleDisabled =
      !actorIsAdmin || isSelf || (targetIsSuper && !actorIsSuper);
    const canDelete =
      actorIsAdmin && !isSelf && !isSuperAdminRole(record.role);

    return (
      <article className="h-full flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs hover:border-amber-300 transition-colors space-y-3">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar
                size={36}
                style={{ backgroundColor: "#0f172a", color: "#f59e0b" }}
                className="font-bold shrink-0 text-xs"
              >
                {(record.fullname || record.email || "U").charAt(0).toUpperCase()}
              </Avatar>
              <div className="min-w-0">
                <div className="font-bold text-xs text-slate-900 truncate">
                  {record.fullname}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {record.email}
                </div>
                <div className="text-[10px] font-mono text-slate-400 truncate">
                  {record.userId} {record.mobile ? `• ${record.mobile}` : ""}
                </div>
              </div>
            </div>
            <Tag
              color={
                record.status === "Active"
                  ? "success"
                  : record.status === "Pending"
                  ? "warning"
                  : "error"
              }
              className="m-0 text-[10px] font-semibold shrink-0"
            >
              {record.status}
            </Tag>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5 space-y-2 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold mb-1">
                  System Role
                </div>
                <Select
                  size="small"
                  value={record.role}
                  disabled={roleDisabled}
                  loading={updatingKey === `${record._id}-role`}
                  getPopupContainer={() => document.body}
                  onChange={(val) =>
                    handlePatchUser(
                      record,
                      { role: val },
                      `Role updated to ${formatUserRole(val)}`
                    )
                  }
                  className="w-full"
                  options={ROLE_OPTIONS.filter(
                    (opt) => opt.value !== UserRole.SUPER_ADMIN || actorIsSuper
                  )}
                />
              </div>
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold mb-1">
                  Account Status
                </div>
                <Select
                  size="small"
                  value={record.status}
                  disabled={isSelf}
                  loading={updatingKey === `${record._id}-status`}
                  getPopupContainer={() => document.body}
                  onChange={(val) =>
                    handlePatchUser(
                      record,
                      { status: val },
                      `Status changed to ${val}`
                    )
                  }
                  className="w-full"
                  options={[
                    { value: "Active", label: "Active" },
                    { value: "Pending", label: "Pending" },
                    { value: "Suspended", label: "Suspended" },
                  ]}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1 pt-0.5">
              {(record.territories || ["Doha"]).map((t) => (
                <Tag
                  key={t}
                  className="m-0 text-[10px] bg-white border-slate-200 text-slate-700"
                >
                  {t}
                </Tag>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[10px] text-slate-400 uppercase font-semibold">
              Active Services (5 Verticals)
            </div>
            {renderServiceMatrix(record)}
          </div>
        </div>

        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
          <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
            <Switch
              size="small"
              checked={Boolean(record.hasAllTemplatesAccessPass)}
              loading={updatingKey === `${record._id}-hasAllTemplatesAccessPass`}
              onChange={(checked) =>
                handlePatchUser(
                  record,
                  { hasAllTemplatesAccessPass: checked },
                  checked
                    ? `All-Templates Pass granted to ${record.fullname}`
                    : `All-Templates Pass revoked for ${record.fullname}`
                )
              }
            />
            <span>All-Pass</span>
          </label>

          <Space size="small">
            <Button
              size="small"
              type="primary"
              ghost
              icon={<EyeOutlined />}
              onClick={() => {
                setDrawerUser(record);
                setDrawerOpen(true);
              }}
            >
              360° Profile
            </Button>
            {canDelete && (
              <Popconfirm
                title={`Delete ${record.fullname}?`}
                description="Removes this user account permanently."
                onConfirm={() => handleDeleteUser(record)}
                okButtonProps={{ danger: true }}
                getPopupContainer={() => document.body}
              >
                <Button size="small" danger icon={<DeleteOutlined />} />
              </Popconfirm>
            )}
          </Space>
        </div>
      </article>
    );
  };

  return (
    <AdminSubShell
      title="Users & 5-Service RBAC Directory"
      subtitle="Unified client, owner, coordinator, broker & staff management across Templates, Agency Ads, Leads, Coordinators & Find-Room"
      headerExtra={
        <Space>
          <Button icon={<ReloadOutlined />} onClick={fetchUsers}>
            Refresh
          </Button>
          {actorIsAdmin && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                createForm.setFieldsValue({
                  role: UserRole.USER,
                  accountType: AccountType.FREE,
                  territories: ["Doha"],
                  hasAllTemplatesAccessPass: false,
                });
                setCreateOpen(true);
              }}
            >
              Add User
            </Button>
          )}
        </Space>
      }
    >
      <div className="space-y-5">
        {/* 6 Multi-Vertical KPI Cards */}
        <Row gutter={[12, 12]}>
          <Col xs={12} md={8} xl={4}>
            <Card size="small" className="shadow-xs">
              <div className="text-xs text-slate-500">Total Users</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {summary.total}
              </div>
            </Card>
          </Col>
          <Col xs={12} md={8} xl={4}>
            <Card size="small" className="shadow-xs border-amber-200 bg-amber-50/40">
              <div className="text-xs text-amber-800 font-semibold">
                Templates / Pass
              </div>
              <div className="text-2xl font-black text-amber-700 mt-1">
                {summary.templatesUsers}{" "}
                <span className="text-xs font-semibold text-amber-600">
                  ({summary.allPassHolders} pass)
                </span>
              </div>
            </Card>
          </Col>
          <Col xs={12} md={8} xl={4}>
            <Card size="small" className="shadow-xs">
              <div className="text-xs text-slate-500">Agency Ads Clients</div>
              <div className="text-2xl font-black text-purple-700 mt-1">
                {summary.agencyClients}
              </div>
            </Card>
          </Col>
          <Col xs={12} md={8} xl={4}>
            <Card size="small" className="shadow-xs">
              <div className="text-xs text-slate-500">Lead Subscribers</div>
              <div className="text-2xl font-black text-emerald-700 mt-1">
                {summary.leadSubscribers}
              </div>
            </Card>
          </Col>
          <Col xs={12} md={8} xl={4}>
            <Card size="small" className="shadow-xs">
              <div className="text-xs text-slate-500">Coordinators (70/30)</div>
              <div className="text-2xl font-black text-cyan-700 mt-1">
                {summary.coordinators}
              </div>
            </Card>
          </Col>
          <Col xs={12} md={8} xl={4}>
            <Card size="small" className="shadow-xs">
              <div className="text-xs text-slate-500">Find-Room (Doha+)</div>
              <div className="text-2xl font-black text-orange-600 mt-1">
                {summary.findRoomUsers}
              </div>
            </Card>
          </Col>
        </Row>

        <Card className="shadow-xs space-y-4">
          {/* 5-Service Segmented Filter */}
          <div className="overflow-x-auto pb-1">
            <Segmented
              value={serviceTab}
              onChange={(val) => setServiceTab(String(val))}
              options={[
                { label: `All (${summary.total})`, value: "all" },
                { label: `Templates (${summary.templatesUsers})`, value: "templates" },
                { label: `Agency Ads (${summary.agencyClients})`, value: "agency" },
                { label: `Leads Plans (${summary.leadSubscribers})`, value: "leads" },
                { label: `Coordinators (${summary.coordinators})`, value: "coordinators" },
                { label: `Find-Room (${summary.findRoomUsers})`, value: "find-room" },
                { label: `Staff (${summary.staff})`, value: "staff" },
              ]}
            />
          </div>

          {/* Search & Dropdown Filters */}
          <div className="flex flex-wrap items-center gap-2.5 my-3">
            <div className="w-full sm:w-64 shrink-0">
              <Input
                placeholder="Search name, email, ID, phone..."
                prefix={<SearchOutlined className="text-slate-400" />}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                allowClear
              />
            </div>
            <Select
              value={territoryFilter}
              onChange={setTerritoryFilter}
              className="w-40"
              getPopupContainer={() => document.body}
              options={[
                { value: "all", label: "All Territories" },
                { value: "Doha", label: "Doha (Qatar)" },
                { value: "Madeira", label: "Madeira" },
                { value: "Dubai", label: "Dubai" },
                { value: "Global", label: "Global" },
              ]}
            />
            <Select
              value={roleFilter}
              onChange={setRoleFilter}
              className="w-44"
              getPopupContainer={() => document.body}
              options={[
                { value: "all", label: "All Roles" },
                ...ROLE_OPTIONS,
              ]}
            />
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              className="w-32"
              getPopupContainer={() => document.body}
              options={[
                { value: "all", label: "All Status" },
                { value: "Active", label: "Active" },
                { value: "Pending", label: "Pending" },
                { value: "Suspended", label: "Suspended" },
              ]}
            />
            <Select
              value={passFilter}
              onChange={setPassFilter}
              className="w-40"
              getPopupContainer={() => document.body}
              options={[
                { value: "all", label: "All Tiers" },
                { value: "only", label: "All-Pass Holders" },
              ]}
            />
          </div>

          <AdminCardGrid
            items={users}
            rowKey={(r) => r._id}
            renderCard={renderUserCard}
            loading={loading}
            emptyDescription="No users matched your filters"
            defaultPageSize={12}
          />
        </Card>
      </div>

      {/* Create User Modal */}
      <Modal
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={() => createForm.submit()}
        confirmLoading={creating}
        title="Create Account (Client / Broker / Owner / Staff)"
        okText="Create Account"
        width={600}
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={handleCreateUser}
          className="pt-2"
        >
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item
                name="fullname"
                label="Full Name"
                rules={[{ required: true }]}
              >
                <Input placeholder="e.g. Tariq Al-Mansoor" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="email"
                label="Email Address"
                rules={[{ required: true, type: "email" }]}
              >
                <Input placeholder="user@example.com" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="mobile" label="WhatsApp / Mobile">
                <Input placeholder="+974..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="password" label="Initial Password (Optional)">
                <Input.Password placeholder="Leave empty for Google / Reset" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="role" label="Platform Role">
                <Select
                  options={ROLE_OPTIONS.filter(
                    (o) => o.value !== UserRole.SUPER_ADMIN || actorIsSuper
                  )}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="territories" label="Territories">
                <Select
                  mode="tags"
                  options={[
                    { value: "Doha", label: "Doha (Qatar)" },
                    { value: "Madeira", label: "Madeira" },
                    { value: "Dubai", label: "Dubai" },
                    { value: "Global", label: "Global" },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="hasAllTemplatesAccessPass"
            label="Grant All-Templates Lifetime Pass"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>
        </Form>
      </Modal>

      {/* Full 5-Vertical User 360° Drawer */}
      <User360Drawer
        open={drawerOpen}
        user={drawerUser}
        actorIsAdmin={actorIsAdmin}
        actorIsSuper={actorIsSuper}
        isSelf={
          Boolean(drawerUser) &&
          drawerUser!.email.toLowerCase() === currentEmail
        }
        onClose={() => setDrawerOpen(false)}
        onUserUpdated={silentReloadUsers}
      />
    </AdminSubShell>
  );
}
