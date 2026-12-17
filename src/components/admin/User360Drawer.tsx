"use client";

import React, { useEffect, useState } from "react";
import {
  App,
  Button,
  Col,
  Descriptions,
  Divider,
  Drawer,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
} from "antd";
import { CrownOutlined, SaveOutlined } from "@ant-design/icons";
import { AccountType, UserRole, formatUserRole } from "@/types/enums";

export interface User360Summary {
  _id: string;
  userId: string;
  fullname: string;
  email: string;
  mobile?: string;
  role: string;
  accountType: string;
  territories: string[];
  agreedSplit?: string;
  adminNotes?: string;
  status: "Active" | "Suspended" | "Pending";
  hasAllTemplatesAccessPass: boolean;
}

interface Profile360Data {
  templateOrders: Array<{
    _id: string;
    orderId: string;
    productTitle: string;
    amount: number;
    currency: string;
    status: string;
    manualPaymentInfo?: { transactionId?: string };
  }>;
  agencyProperties: Array<{
    _id: string;
    propertyId: string;
    name: string;
    engineDomain: string;
    adPlatform?: string;
    monthlyAdBudget?: number;
    directGmv: number;
    status: string;
  }>;
  subscriptions: Array<{
    _id: string;
    planTier: string;
    territory: string;
    dailyQuota: number;
    monthlyQuota: number;
    leadsDeliveredToday: number;
    priceMonthly: number;
    status: string;
  }>;
  partnerApplications: Array<{
    _id: string;
    territory: string;
    agreedSplit: string;
    status: string;
    dealsClosed: number;
    totalCommissionPaid: number;
  }>;
  escrowDeals: Array<{
    _id: string;
    dealRef: string;
    dealTitle: string;
    dealValue: number;
    brokerCommission: number;
    escrowCustodyStatus: string;
  }>;
  roomListings: Array<{
    _id: string;
    listingCode: string;
    city: string;
    neighborhood: string;
    title: string;
    monthlyRent: number;
    currency: string;
    status: string;
    commissionStatus: string;
  }>;
  roomRequests: Array<{
    _id: string;
    ticketId?: string;
    territory: string;
    propertyType: string;
    budget: string;
    status: string;
  }>;
}

interface User360DrawerProps {
  open: boolean;
  user: User360Summary | null;
  actorIsSuper: boolean;
  actorIsAdmin: boolean;
  isSelf: boolean;
  onClose: () => void;
  onUserUpdated: () => void;
}

export default function User360Drawer({
  open,
  user,
  actorIsSuper,
  actorIsAdmin,
  isSelf,
  onClose,
  onUserUpdated,
}: User360DrawerProps) {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [savingOverview, setSavingOverview] = useState(false);
  const [savingService, setSavingService] = useState(false);
  const [profile, setProfile] = useState<Profile360Data | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [overviewForm] = Form.useForm();
  const [agencyForm] = Form.useForm();
  const [leadsForm] = Form.useForm();
  const [coordForm] = Form.useForm();
  const [roomForm] = Form.useForm();

  useEffect(() => {
    if (!open || !user) return;
    const controller = new AbortController();

    fetch(`/api/admin/users/${user._id}`, { signal: controller.signal })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (controller.signal.aborted) return;
        if (!ok) throw new Error(d.error || "Failed to load user profile");
        setProfile(d.profile360 || null);
        const u = d.user;
        if (u) {
          overviewForm.setFieldsValue({
            fullname: u.fullname,
            mobile: u.mobile || "",
            role: u.role,
            accountType: u.accountType,
            status: u.status,
            territories:
              Array.isArray(u.territories) && u.territories.length > 0
                ? u.territories
                : ["Doha"],
            agreedSplit: u.agreedSplit || "70/30",
            hasAllTemplatesAccessPass: Boolean(u.hasAllTemplatesAccessPass),
            adminNotes: u.adminNotes || "",
          });
        }
        const activeSub = d.profile360?.subscriptions?.[0];
        leadsForm.setFieldsValue({
          planTier: activeSub?.planTier || "silver",
          status: activeSub?.status || "active",
          dailyQuota: activeSub?.dailyQuota || 2,
          monthlyQuota: activeSub?.monthlyQuota || 60,
          priceMonthly: activeSub?.priceMonthly || 490,
        });
        const partner = d.profile360?.partnerApplications?.[0];
        coordForm.setFieldsValue({
          status: partner?.status || "active",
          agreedSplit: partner?.agreedSplit || u?.agreedSplit || "70/30",
        });
        roomForm.setFieldsValue({
          city: "doha",
          currency: "QAR",
          roomType: "Private Room",
          commissionAgreed: "50% First Month Rent",
        });
      })
      .catch((err) => {
        if (err instanceof Error && err.name === "AbortError") return;
        message.error("Could not load user 360 details.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [
    open,
    user,
    refreshTick,
    message,
    overviewForm,
    leadsForm,
    coordForm,
    roomForm,
  ]);

  const handleSaveOverview = async (values: Record<string, unknown>) => {
    if (!user) return;
    setSavingOverview(true);
    try {
      const res = await fetch(`/api/admin/users/${user._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      message.success("User overview & territories saved!");
      onUserUpdated();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSavingOverview(false);
    }
  };

  const handleServiceAction = async (
    action: string,
    payload: Record<string, unknown>,
    successMsg: string,
    resetTarget?: "agency" | "room"
  ) => {
    if (!user) return;
    setSavingService(true);
    try {
      const res = await fetch(`/api/admin/users/${user._id}/services`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Service action failed");
      message.success(successMsg);
      if (resetTarget === "agency") agencyForm.resetFields();
      if (resetTarget === "room") roomForm.resetFields();
      setRefreshTick((t) => t + 1);
      onUserUpdated();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setSavingService(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size={760}
      title={
        user ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-base font-bold text-slate-900">
                User 360° Profile: {user.fullname}
              </div>
              <div className="text-xs text-slate-500 font-mono">
                {user.userId} • {user.email}
              </div>
            </div>
            <Space size="small">
              <Tag color="blue">{formatUserRole(user.role)}</Tag>
              {user.hasAllTemplatesAccessPass && (
                <Tag color="gold" icon={<CrownOutlined />}>
                  All-Templates Pass
                </Tag>
              )}
            </Space>
          </div>
        ) : (
          "User 360° Profile"
        )
      }
    >
      {user && (
        <Tabs
          items={[
            {
              key: "overview",
              label: "Overview & Access",
              children: (
                <Form
                  form={overviewForm}
                  layout="vertical"
                  onFinish={handleSaveOverview}
                >
                  <Row gutter={12}>
                    <Col span={12}>
                      <Form.Item name="fullname" label="Full Name">
                        <Input />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item name="mobile" label="WhatsApp / Mobile">
                        <Input placeholder="+974..." />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Row gutter={12}>
                    <Col span={12}>
                      <Form.Item name="role" label="Platform Role">
                        <Select
                          disabled={!actorIsAdmin || isSelf}
                          getPopupContainer={() => document.body}
                          options={[
                            { value: UserRole.USER, label: "Registered User" },
                            { value: UserRole.BROKER, label: "Licensed Broker (/leads)" },
                            { value: UserRole.CLIENT, label: "Agency Ads Client (/agency)" },
                            { value: UserRole.COORDINATOR, label: "Coordinator 70/30 (/coordinators)" },
                            { value: UserRole.PROPERTY_OWNER, label: "Property / Room Owner (/find-room)" },
                            { value: UserRole.OPERATOR, label: "Operations Staff" },
                            { value: UserRole.ADMIN, label: "Platform Admin" },
                            ...(actorIsSuper
                              ? [{ value: UserRole.SUPER_ADMIN, label: "Super Admin" }]
                              : []),
                          ]}
                        />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item name="status" label="Account Status">
                        <Select
                          disabled={isSelf}
                          getPopupContainer={() => document.body}
                          options={[
                            { value: "Active", label: "Active" },
                            { value: "Pending", label: "Pending" },
                            { value: "Suspended", label: "Suspended" },
                          ]}
                        />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Row gutter={12}>
                    <Col span={12}>
                      <Form.Item
                        name="territories"
                        label="Active Territories / Cities"
                      >
                        <Select
                          mode="tags"
                          getPopupContainer={() => document.body}
                          options={[
                            { value: "Doha", label: "Doha (Qatar)" },
                            { value: "Madeira", label: "Madeira (Portugal)" },
                            { value: "Dubai", label: "Dubai (UAE)" },
                            { value: "Global", label: "Global" },
                          ]}
                        />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item name="accountType" label="Account Tier">
                        <Select
                          getPopupContainer={() => document.body}
                          options={[
                            { value: AccountType.FREE, label: "Free" },
                            { value: AccountType.VERIFIED, label: "Verified" },
                            { value: AccountType.PRO, label: "Pro" },
                            { value: AccountType.ENTERPRISE, label: "Enterprise" },
                          ]}
                        />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Row gutter={12}>
                    <Col span={12}>
                      <Form.Item
                        name="agreedSplit"
                        label="Commission Split (Coord / Owner)"
                      >
                        <Input placeholder="70/30" />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item
                        name="hasAllTemplatesAccessPass"
                        label="All-Templates Lifetime Pass"
                        valuePropName="checked"
                      >
                        <Switch />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Form.Item name="adminNotes" label="Internal Staff Notes">
                    <Input.TextArea rows={2} />
                  </Form.Item>

                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={savingOverview}
                    icon={<SaveOutlined />}
                  >
                    Save Profile & Access
                  </Button>
                </Form>
              ),
            },
            {
              key: "templates",
              label: `Templates (${profile?.templateOrders.length || 0})`,
              children: (
                <Table
                  rowKey="_id"
                  loading={loading}
                  size="small"
                  pagination={false}
                  dataSource={profile?.templateOrders || []}
                  columns={[
                    {
                      title: "Order ID",
                      dataIndex: "orderId",
                      render: (v: string) => (
                        <span className="font-mono text-xs font-bold">{v}</span>
                      ),
                    },
                    { title: "Product", dataIndex: "productTitle" },
                    {
                      title: "TrxID",
                      render: (_, r) => (
                        <span className="font-mono text-xs">
                          {r.manualPaymentInfo?.transactionId || "-"}
                        </span>
                      ),
                    },
                    {
                      title: "Amount",
                      render: (_, r) =>
                        r.currency === "BDT"
                          ? `Tk ${r.amount.toLocaleString()}`
                          : `$${r.amount}`,
                    },
                    {
                      title: "Status",
                      dataIndex: "status",
                      render: (s: string) => (
                        <Tag
                          color={
                            s === "verified"
                              ? "success"
                              : s === "rejected"
                              ? "error"
                              : "warning"
                          }
                        >
                          {s.toUpperCase()}
                        </Tag>
                      ),
                    },
                  ]}
                />
              ),
            },
            {
              key: "agency",
              label: `Agency Ads (${profile?.agencyProperties.length || 0})`,
              children: (
                <div className="space-y-4">
                  <Table
                    rowKey="_id"
                    size="small"
                    pagination={false}
                    dataSource={profile?.agencyProperties || []}
                    columns={[
                      { title: "ID", dataIndex: "propertyId" },
                      { title: "Campaign / Business", dataIndex: "name" },
                      { title: "Domain", dataIndex: "engineDomain" },
                      { title: "Platform", dataIndex: "adPlatform" },
                      {
                        title: "Budget",
                        dataIndex: "monthlyAdBudget",
                        render: (v: number) => `$${(v || 0).toLocaleString()}/mo`,
                      },
                      {
                        title: "Status",
                        dataIndex: "status",
                        render: (s: string) => <Tag color="blue">{s}</Tag>,
                      },
                    ]}
                  />

                  <Divider className="my-2 text-xs">
                    Assign Paid Ads / Marketing Campaign
                  </Divider>
                  <Form
                    form={agencyForm}
                    layout="vertical"
                    onFinish={(vals) =>
                      handleServiceAction(
                        "create_agency_campaign",
                        vals,
                        "Agency ad campaign assigned!",
                        "agency"
                      )
                    }
                  >
                    <Row gutter={12}>
                      <Col span={12}>
                        <Form.Item
                          name="name"
                          label="Client Brand / Property"
                          rules={[{ required: true }]}
                        >
                          <Input placeholder="e.g. Lusail Luxury Suites" />
                        </Form.Item>
                      </Col>
                      <Col span={12}>
                        <Form.Item
                          name="engineDomain"
                          label="Target Website / Funnel"
                          rules={[{ required: true }]}
                        >
                          <Input placeholder="lusailsuites.qa" />
                        </Form.Item>
                      </Col>
                    </Row>
                    <Row gutter={12}>
                      <Col span={12}>
                        <Form.Item
                          name="adPlatform"
                          label="Ad Platform"
                          initialValue="Meta Ads"
                        >
                          <Select
                            options={[
                              { value: "Meta Ads", label: "Meta Ads (FB/IG)" },
                              { value: "Google Ads", label: "Google Search Ads" },
                              { value: "Multi-Channel", label: "Meta + Google + TikTok" },
                            ]}
                          />
                        </Form.Item>
                      </Col>
                      <Col span={12}>
                        <Form.Item
                          name="monthlyAdBudget"
                          label="Monthly Ad Budget (USD)"
                          initialValue={500}
                        >
                          <InputNumber className="w-full" min={50} />
                        </Form.Item>
                      </Col>
                    </Row>
                    <Button
                      type="primary"
                      htmlType="submit"
                      loading={savingService}
                    >
                      Add Ads Campaign
                    </Button>
                  </Form>
                </div>
              ),
            },
            {
              key: "leads",
              label: `Leads Quota (${profile?.subscriptions.length || 0})`,
              children: (
                <div className="space-y-4">
                  {(profile?.subscriptions || []).map((sub) => (
                    <Descriptions
                      key={sub._id}
                      bordered
                      size="small"
                      column={2}
                      title={`Active Plan (${sub.planTier.toUpperCase()})`}
                    >
                      <Descriptions.Item label="Status">
                        <Tag color={sub.status === "active" ? "success" : "warning"}>
                          {sub.status.toUpperCase()}
                        </Tag>
                      </Descriptions.Item>
                      <Descriptions.Item label="Territory">
                        {sub.territory}
                      </Descriptions.Item>
                      <Descriptions.Item label="Daily / Monthly Quota">
                        {sub.dailyQuota}/day • {sub.monthlyQuota}/mo
                      </Descriptions.Item>
                      <Descriptions.Item label="Monthly Fee">
                        ${sub.priceMonthly}/mo
                      </Descriptions.Item>
                    </Descriptions>
                  ))}

                  <Divider className="my-2 text-xs">
                    Assign or Update Monthly Lead Subscription
                  </Divider>
                  <Form
                    form={leadsForm}
                    layout="vertical"
                    onFinish={(vals) =>
                      handleServiceAction(
                        "upsert_lead_subscription",
                        vals,
                        "Lead quota subscription updated!"
                      )
                    }
                  >
                    <Row gutter={12}>
                      <Col span={8}>
                        <Form.Item name="planTier" label="Tier">
                          <Select
                            options={[
                              { value: "silver", label: "Silver" },
                              { value: "gold", label: "Gold" },
                              { value: "platinum", label: "Platinum" },
                            ]}
                          />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item name="status" label="Status">
                          <Select
                            options={[
                              { value: "active", label: "Active" },
                              { value: "paused", label: "Paused" },
                              { value: "canceled", label: "Canceled" },
                            ]}
                          />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item name="priceMonthly" label="Monthly Fee ($)">
                          <InputNumber className="w-full" min={50} />
                        </Form.Item>
                      </Col>
                    </Row>
                    <Row gutter={12}>
                      <Col span={12}>
                        <Form.Item name="dailyQuota" label="Daily Lead Quota">
                          <InputNumber className="w-full" min={1} />
                        </Form.Item>
                      </Col>
                      <Col span={12}>
                        <Form.Item name="monthlyQuota" label="Monthly Lead Contract">
                          <InputNumber className="w-full" min={1} />
                        </Form.Item>
                      </Col>
                    </Row>
                    <Button
                      type="primary"
                      htmlType="submit"
                      loading={savingService}
                    >
                      Save Lead Subscription
                    </Button>
                  </Form>
                </div>
              ),
            },
            {
              key: "coordinators",
              label: `Coordinators (${
                (profile?.partnerApplications.length || 0) +
                (profile?.escrowDeals.length || 0)
              })`,
              children: (
                <div className="space-y-4">
                  {(profile?.partnerApplications || []).map((p) => (
                    <Descriptions key={p._id} bordered size="small" column={2}>
                      <Descriptions.Item label="Partner Status">
                        <Tag color="gold">{p.status.toUpperCase()}</Tag>
                      </Descriptions.Item>
                      <Descriptions.Item label="Agreed Split">
                        {p.agreedSplit}
                      </Descriptions.Item>
                      <Descriptions.Item label="Deals Closed">
                        {p.dealsClosed}
                      </Descriptions.Item>
                      <Descriptions.Item label="Commission Paid">
                        ${(p.totalCommissionPaid || 0).toLocaleString()}
                      </Descriptions.Item>
                    </Descriptions>
                  ))}

                  <Table
                    rowKey="_id"
                    size="small"
                    pagination={false}
                    dataSource={profile?.escrowDeals || []}
                    columns={[
                      { title: "Deal Ref", dataIndex: "dealRef" },
                      { title: "Property", dataIndex: "dealTitle" },
                      {
                        title: "Value",
                        dataIndex: "dealValue",
                        render: (v: number) => `$${v.toLocaleString()}`,
                      },
                      {
                        title: "Broker Share",
                        dataIndex: "brokerCommission",
                        render: (v: number) => `$${v.toLocaleString()}`,
                      },
                      {
                        title: "Custody",
                        dataIndex: "escrowCustodyStatus",
                        render: (s: string) => <Tag>{s}</Tag>,
                      },
                    ]}
                  />

                  <Divider className="my-2 text-xs">
                    Coordinator Partnership & Split Setup
                  </Divider>
                  <Form
                    form={coordForm}
                    layout="inline"
                    onFinish={(vals) =>
                      handleServiceAction(
                        "upsert_coordinator_partner",
                        vals,
                        "Coordinator partnership saved!"
                      )
                    }
                  >
                    <Form.Item name="status" label="Status">
                      <Select
                        className="w-40"
                        options={[
                          { value: "pending_review", label: "Pending Review" },
                          { value: "approved", label: "Approved" },
                          { value: "active", label: "Active Partner" },
                          { value: "rejected", label: "Rejected" },
                        ]}
                      />
                    </Form.Item>
                    <Form.Item name="agreedSplit" label="Split Ratio">
                      <Input placeholder="70/30" className="w-28" />
                    </Form.Item>
                    <Form.Item>
                      <Button
                        type="primary"
                        htmlType="submit"
                        loading={savingService}
                      >
                        Save Partner
                      </Button>
                    </Form.Item>
                  </Form>
                </div>
              ),
            },
            {
              key: "find-room",
              label: `Find-Room (${
                (profile?.roomListings.length || 0) +
                (profile?.roomRequests.length || 0)
              })`,
              children: (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
                      Owner Room Listings ({profile?.roomListings.length || 0})
                    </h4>
                    <Table
                      rowKey="_id"
                      size="small"
                      pagination={false}
                      dataSource={profile?.roomListings || []}
                      columns={[
                        { title: "Code", dataIndex: "listingCode" },
                        {
                          title: "City",
                          dataIndex: "city",
                          render: (c: string) => <Tag color="gold">{c.toUpperCase()}</Tag>,
                        },
                        { title: "Area", dataIndex: "neighborhood" },
                        {
                          title: "Rent",
                          render: (_, r) => `${r.monthlyRent} ${r.currency}`,
                        },
                        {
                          title: "Status",
                          dataIndex: "status",
                          render: (s: string) => <Tag>{s}</Tag>,
                        },
                      ]}
                    />
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
                      Tenant Room Requests ({profile?.roomRequests.length || 0})
                    </h4>
                    <Table
                      rowKey="_id"
                      size="small"
                      pagination={false}
                      dataSource={profile?.roomRequests || []}
                      columns={[
                        { title: "Ticket", dataIndex: "ticketId" },
                        { title: "Area", dataIndex: "territory" },
                        { title: "Type", dataIndex: "propertyType" },
                        { title: "Budget", dataIndex: "budget" },
                        { title: "Status", dataIndex: "status" },
                      ]}
                    />
                  </div>

                  <Divider className="my-2 text-xs">
                    Quick Add Room Listing for Owner
                  </Divider>
                  <Form
                    form={roomForm}
                    layout="vertical"
                    onFinish={(vals) =>
                      handleServiceAction(
                        "create_room_listing",
                        vals,
                        "Room listing published!",
                        "room"
                      )
                    }
                  >
                    <Row gutter={12}>
                      <Col span={8}>
                        <Form.Item name="city" label="City Hub">
                          <Select
                            onChange={(c) =>
                              roomForm.setFieldValue(
                                "currency",
                                c === "doha" ? "QAR" : c === "madeira" ? "EUR" : "AED"
                              )
                            }
                            options={[
                              { value: "doha", label: "Doha (Qatar)" },
                              { value: "madeira", label: "Madeira" },
                              { value: "dubai", label: "Dubai" },
                            ]}
                          />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item
                          name="neighborhood"
                          label="Area"
                          rules={[{ required: true }]}
                        >
                          <Input placeholder="Najma / Al Sadd" />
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
                    </Row>
                    <Row gutter={12}>
                      <Col span={16}>
                        <Form.Item
                          name="title"
                          label="Room Title"
                          rules={[{ required: true }]}
                        >
                          <Input placeholder="Master Room near Metro" />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item name="currency" label="Currency">
                          <Select
                            options={[
                              { value: "QAR", label: "QAR" },
                              { value: "EUR", label: "EUR" },
                              { value: "AED", label: "AED" },
                              { value: "USD", label: "USD" },
                            ]}
                          />
                        </Form.Item>
                      </Col>
                    </Row>
                    <Button
                      type="primary"
                      htmlType="submit"
                      loading={savingService}
                    >
                      Publish Owner Room
                    </Button>
                  </Form>
                </div>
              ),
            },
          ]}
        />
      )}
    </Drawer>
  );
}
