"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Spin,
  Switch,
  Tag,
} from "antd";
import {
  CameraOutlined,
  CheckCircleOutlined,
  CloudSyncOutlined,
  DeleteOutlined,
  EditOutlined,
  ExportOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import AdminCardGrid from "@/components/admin/AdminCardGrid";
import AdminSubShell from "@/components/admin/AdminSubShell";
import { ITemplateProductClient, ProductStatus, StorageType } from "@/types/template";
import { getBdPrice, getDiscountedPrice } from "@/utils/templatePrice";
import { getTemplateId } from "@/utils/templateIds";

interface SyncStatusData {
  totalShowcase: number;
  totalInDb: number;
  missingCount: number;
  needingThumbnailCount: number;
  fullySyncedCount: number;
}

interface SyncResultRow {
  id: string;
  title: string;
  status: "success" | "error";
  thumbnail?: string;
  error?: string;
}

export default function AdminTemplatesClient() {
  const { message } = App.useApp();
  const [templates, setTemplates] = useState<ITemplateProductClient[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    published: 0,
    featured: 0,
    totalSales: 0,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [subCategoryFilter, setSubCategoryFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] =
    useState<ITemplateProductClient | null>(null);
  const [form] = Form.useForm();

  // Showcase Sync & Re-Snap states
  const [resnappingSlug, setResnappingSlug] = useState<string | null>(null);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [syncStatusLoading, setSyncStatusLoading] = useState(false);
  const [syncProcessing, setSyncProcessing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatusData | null>(null);
  const [syncBatchLimit, setSyncBatchLimit] = useState<number>(5);
  const [captureThumbnail, setCaptureThumbnail] = useState<boolean>(true);
  const [forceCapture, setForceCapture] = useState<boolean>(false);
  const [syncProgressMsg, setSyncProgressMsg] = useState<string>("");
  const [syncResults, setSyncResults] = useState<SyncResultRow[]>([]);

  const [refreshKey, setRefreshKey] = useState(0);

  const fetchTemplates = useCallback(() => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (subCategoryFilter !== "all")
      params.set("subCategory", subCategoryFilter);
    if (search.trim()) params.set("search", search.trim());

    fetch(`/api/admin/templates?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (controller.signal.aborted) return;
        if (!ok) throw new Error(data.error || "Failed to load catalog");
        setTemplates(data.templates || []);
        if (data.summary) setSummary(data.summary);
      })
      .catch((error) => {
        if (error instanceof Error && error.name === "AbortError") return;
        message.error(
          error instanceof Error ? error.message : "Could not load templates."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [statusFilter, subCategoryFilter, search, refreshKey, message]);

  const subCategories = useMemo(() => {
    const set = new Set<string>();
    for (const item of templates) {
      if (item.subCategory) set.add(item.subCategory);
    }
    return Array.from(set).sort();
  }, [templates]);

  const openSyncModal = async () => {
    setSyncModalOpen(true);
    setSyncResults([]);
    setSyncProgressMsg("");
    setSyncStatusLoading(true);
    try {
      const res = await fetch("/api/admin/templates/sync");
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to load sync status");
      }
      setSyncStatus(data.status);
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : "Could not load showcase sync status."
      );
    } finally {
      setSyncStatusLoading(false);
    }
  };

  const handleStartSync = async () => {
    setSyncProcessing(true);
    setSyncProgressMsg("Syncing templates from showcase...");
    try {
      const res = await fetch("/api/admin/templates/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          limit: syncBatchLimit,
          captureThumbnail,
          forceCapture,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || "Sync failed");
      }
      setSyncResults(data.results || []);
      if (data.status) setSyncStatus(data.status);
      setSyncProgressMsg(
        data.processed > 0
          ? `Successfully synced ${data.processed} template(s)!`
          : data.message || "All templates are already synced!"
      );
      message.success(`Processed ${data.processed || 0} template(s).`);
      if (data.processed > 0) {
        setRefreshKey((k) => k + 1);
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Sync failed";
      setSyncProgressMsg(`Error: ${msg}`);
      message.error(msg);
    } finally {
      setSyncProcessing(false);
    }
  };

  const handleReSnap = async (slug: string) => {
    setResnappingSlug(slug);
    message.loading({
      content: `Capturing fresh snapshot for ${slug}...`,
      key: `resnap-${slug}`,
      duration: 0,
    });
    try {
      const res = await fetch("/api/admin/templates/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          specificId: slug,
          captureThumbnail: true,
          forceCapture: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Re-Snap failed");
      }
      const newThumb = data.results?.[0]?.thumbnail;
      if (newThumb) {
        setTemplates((prev) =>
          prev.map((t) =>
            t.slug === slug ? { ...t, thumbnail: newThumb } : t
          )
        );
      }
      message.success({
        content: `Snapshot refreshed for ${slug}!`,
        key: `resnap-${slug}`,
      });
    } catch (error) {
      message.error({
        content: error instanceof Error ? error.message : "Re-Snap failed.",
        key: `resnap-${slug}`,
      });
    } finally {
      setResnappingSlug(null);
    }
  };

  const openCreateModal = () => {
    setEditingTemplate(null);
    form.resetFields();
    form.setFieldsValue({
      subCategory: "business",
      regularPriceUSD: 49,
      salePriceUSD: 19,
      salePriceBDT: 2280,
      storageType: StorageType.GOOGLE_DRIVE,
      fileFormat: "ZIP / Next.js Source",
      version: "1.0.0",
      status: ProductStatus.PUBLISHED,
      manualEnabled: true,
      gumroadEnabled: false,
      featured: false,
      trending: false,
      bestseller: false,
    });
    setModalOpen(true);
  };

  const openEditModal = (item: ITemplateProductClient) => {
    setEditingTemplate(item);
    form.setFieldsValue({
      title: item.title,
      slug: item.slug,
      subtitle: item.subtitle || "",
      description: item.description,
      subCategory: item.subCategory || "business",
      thumbnail: item.thumbnail,
      websiteRoute: item.previewConfig?.websiteRoute || "",
      regularPriceUSD: item.regularPriceUSD,
      salePriceUSD: item.salePriceUSD,
      salePriceBDT: item.salePriceBDT,
      storageType: item.downloadConfig?.storageType || StorageType.GOOGLE_DRIVE,
      downloadUrl: item.downloadConfig?.externalUrl || "",
      fileFormat: item.downloadConfig?.fileFormat || "ZIP / Next.js Source",
      version: item.version || "1.0.0",
      status: item.status,
      featured: Boolean(item.featured),
      trending: Boolean(item.trending),
      bestseller: Boolean(item.bestseller),
      manualEnabled: item.payment?.manual?.enabled !== false,
      bkashNumber: item.payment?.manual?.bkashNumber || "",
      nagadNumber: item.payment?.manual?.nagadNumber || "",
      gumroadEnabled: Boolean(item.payment?.gumroad?.enabled),
      gumroadUrl: item.payment?.gumroad?.productUrl || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (values: Record<string, unknown>) => {
    setSaving(true);
    try {
      const url = editingTemplate
        ? `/api/admin/templates/${editingTemplate._id}`
        : "/api/admin/templates";
      const method = editingTemplate ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");

      message.success(
        editingTemplate
          ? "Template updated & live cache refreshed!"
          : "New template published!"
      );
      setModalOpen(false);
      setRefreshKey((k) => k + 1);
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : "Failed to save template."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPatch = async (
    item: ITemplateProductClient,
    patch: Record<string, unknown>,
    successMsg: string
  ) => {
    try {
      const res = await fetch(`/api/admin/templates/${item._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error("Quick update failed");
      message.success(successMsg);
      setTemplates((prev) =>
        prev.map((t) => (t._id === item._id ? { ...t, ...patch } : t))
      );
    } catch {
      message.error("Could not update template.");
    }
  };

  const handleDelete = async (item: ITemplateProductClient) => {
    try {
      const res = await fetch(`/api/admin/templates/${item._id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      message.success(`Removed "${item.title}"`);
      setTemplates((prev) => prev.filter((t) => t._id !== item._id));
    } catch {
      message.error("Failed to remove template.");
    }
  };

  const renderTemplateCard = (record: ITemplateProductClient) => {
    const tmplId = getTemplateId(record.slug);
    const usd = getDiscountedPrice(record.regularPriceUSD, record.salePriceUSD);
    const bdt = getBdPrice(usd, record.salePriceBDT);

    return (
      <article className="h-full flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs hover:border-amber-300 transition-colors space-y-3">
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={record.thumbnail}
              alt={record.title}
              className="w-20 h-14 object-cover object-top rounded-lg border border-slate-200 bg-slate-100 shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="font-bold text-xs text-slate-900 line-clamp-2">
                {record.title}
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {tmplId && (
                  <Tag color="blue" className="text-[10px] font-mono m-0 px-1 py-0">
                    {tmplId}
                  </Tag>
                )}
                <Tag className="capitalize m-0 text-[10px]">
                  {record.subCategory || "website"}
                </Tag>
              </div>
              <div className="font-mono text-[11px] text-slate-500 truncate">
                /{record.slug}
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 flex items-center justify-between gap-2 text-xs">
            <div>
              <div className="font-bold text-slate-900">
                ${usd}{" "}
                {record.regularPriceUSD > usd && (
                  <span className="line-through text-slate-400 font-normal ml-1">
                    ${record.regularPriceUSD}
                  </span>
                )}
              </div>
              <div className="font-mono text-[11px] text-emerald-700 font-semibold">
                Tk {bdt.toLocaleString()}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-slate-400 uppercase font-medium">
                Sales
              </div>
              <div className="font-mono text-sm font-black text-slate-800">
                {record.stats?.sales || 0}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 text-xs px-1">
            <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
              <Switch
                size="small"
                checked={record.status === ProductStatus.PUBLISHED}
                onChange={(checked) =>
                  handleQuickPatch(
                    record,
                    {
                      status: checked
                        ? ProductStatus.PUBLISHED
                        : ProductStatus.DRAFT,
                    },
                    checked ? "Template published" : "Moved to draft"
                  )
                }
              />
              <span>Published</span>
            </label>
            <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
              <Switch
                size="small"
                checked={Boolean(record.featured)}
                onChange={(checked) =>
                  handleQuickPatch(
                    record,
                    { featured: checked },
                    checked ? "Marked featured" : "Removed featured badge"
                  )
                }
              />
              <span>Featured</span>
            </label>
          </div>
        </div>

        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
          <Space size="small" wrap>
            <Button
              size="small"
              icon={<CameraOutlined />}
              loading={resnappingSlug === record.slug}
              onClick={() => handleReSnap(record.slug)}
              title="Capture fresh showcase snapshot"
            >
              Re-Snap
            </Button>
            <Button
              size="small"
              icon={<EditOutlined />}
              onClick={() => openEditModal(record)}
              title="Edit Template"
            >
              Edit
            </Button>
            <Link href={`/templates/${record.slug}`} target="_blank">
              <Button
                size="small"
                icon={<ExportOutlined />}
                title="View Live Page"
              />
            </Link>
          </Space>
          <Popconfirm
            title="Delete this template?"
            description="This removes it permanently from MongoDB and /templates."
            onConfirm={() => handleDelete(record)}
            okButtonProps={{ danger: true }}
            getPopupContainer={() => document.body}
          >
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </div>
      </article>
    );
  };

  return (
    <AdminSubShell
      title="Template Catalog Manager"
      subtitle="Sync from Showcase, Re-Snap thumbnails, edit USD/BDT pricing, download URLs, and publish status"
      headerExtra={
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={fetchTemplates}>
            Refresh
          </Button>
          <Button
            icon={<CloudSyncOutlined />}
            onClick={openSyncModal}
            className="border-emerald-500 text-emerald-700 hover:text-emerald-800 hover:border-emerald-600 font-semibold"
          >
            Sync from Showcase
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={openCreateModal}
          >
            New Template
          </Button>
        </Space>
      }
    >
      <div className="space-y-5">
        <Row gutter={[14, 14]}>
          <Col xs={12} lg={6}>
            <Card size="small" className="shadow-xs">
              <div className="text-xs text-slate-500">Total Templates</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {summary.total}
              </div>
            </Card>
          </Col>
          <Col xs={12} lg={6}>
            <Card size="small" className="shadow-xs">
              <div className="text-xs text-slate-500">Published Live</div>
              <div className="text-2xl font-black text-emerald-700 mt-1">
                {summary.published}
              </div>
            </Card>
          </Col>
          <Col xs={12} lg={6}>
            <Card size="small" className="shadow-xs">
              <div className="text-xs text-slate-500">Featured Items</div>
              <div className="text-2xl font-black text-amber-600 mt-1">
                {summary.featured}
              </div>
            </Card>
          </Col>
          <Col xs={12} lg={6}>
            <Card size="small" className="shadow-xs">
              <div className="text-xs text-slate-500">Recorded Sales</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {summary.totalSales}
              </div>
            </Card>
          </Col>
        </Row>

        <Card className="shadow-xs">
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <div className="w-full sm:w-72 shrink-0">
              <Input
                placeholder="Search title, slug, or category..."
                prefix={<SearchOutlined className="text-slate-400" />}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                allowClear
              />
            </div>
            <Select
              value={subCategoryFilter}
              onChange={setSubCategoryFilter}
              className="w-44"
              getPopupContainer={() => document.body}
              options={[
                { value: "all", label: "All Categories" },
                ...subCategories.map((c) => ({ value: c, label: c })),
              ]}
            />
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              className="w-36"
              getPopupContainer={() => document.body}
              options={[
                { value: "all", label: "All Status" },
                { value: ProductStatus.PUBLISHED, label: "Published" },
                { value: ProductStatus.DRAFT, label: "Draft" },
                { value: ProductStatus.ARCHIVED, label: "Archived" },
              ]}
            />
          </div>

          <AdminCardGrid
            items={templates}
            rowKey={(r) => r._id}
            renderCard={renderTemplateCard}
            loading={loading}
            emptyDescription="No templates matched your filter"
            defaultPageSize={15}
            pageSizeOptions={[15, 30, 60]}
          />
        </Card>
      </div>

      {/* Create / Edit Template Modal */}
      <Modal
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={saving}
        title={editingTemplate ? `Edit: ${editingTemplate.title}` : "Add New Template"}
        okText={editingTemplate ? "Save Changes" : "Publish Template"}
        width={760}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSave}
          className="pt-2"
        >
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="title"
                label="Template Title"
                rules={[{ required: true }]}
              >
                <Input placeholder="e.g. Modern PropTech Agency" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="slug" label="URL Slug">
                <Input
                  disabled={Boolean(editingTemplate)}
                  placeholder="auto-generated-from-title"
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="subCategory" label="Sub-Category">
                <Input placeholder="agency, real-estate, saas, portfolio" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="status" label="Visibility Status">
                <Select
                  options={[
                    { value: ProductStatus.PUBLISHED, label: "Published" },
                    { value: ProductStatus.DRAFT, label: "Draft" },
                    { value: ProductStatus.ARCHIVED, label: "Archived" },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="thumbnail"
            label="Thumbnail Image URL"
            rules={[{ required: true }]}
          >
            <Input placeholder="https://res.cloudinary.com/..." />
          </Form.Item>

          <Form.Item
            name="description"
            label="Description"
            rules={[{ required: true }]}
          >
            <Input.TextArea rows={3} />
          </Form.Item>

          <Row gutter={12}>
            <Col xs={24} sm={8}>
              <Form.Item
                name="regularPriceUSD"
                label="Regular Price (USD)"
                rules={[{ required: true }]}
              >
                <InputNumber className="w-full" min={1} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="salePriceUSD" label="Sale Price (USD)">
                <InputNumber className="w-full" min={1} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="salePriceBDT" label="Sale Price (Tk / BDT)">
                <InputNumber className="w-full" min={1} />
              </Form.Item>
            </Col>
          </Row>

          <Divider className="my-3 text-xs">Delivery & Live Demo Links</Divider>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="websiteRoute" label="Live Demo URL or Route">
                <Input placeholder="/web-templates/... or https://..." />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="downloadUrl"
                label="Verified Buyer Download / GitHub URL"
              >
                <Input placeholder="https://drive.google.com/... or https://github.com/..." />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={8}>
              <Form.Item name="storageType" label="Storage Type">
                <Select
                  options={[
                    { value: StorageType.GOOGLE_DRIVE, label: "Google Drive" },
                    { value: StorageType.VERCEL_BLOB, label: "Vercel Blob" },
                    { value: StorageType.GUMROAD, label: "Gumroad" },
                    { value: StorageType.LOCAL, label: "Local / GitHub" },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="fileFormat" label="File Format">
                <Input placeholder="ZIP / Next.js Source" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="version" label="Version">
                <Input placeholder="1.0.0" />
              </Form.Item>
            </Col>
          </Row>

          <Divider className="my-3 text-xs">Payment & Flags</Divider>

          <Row gutter={12}>
            <Col xs={24} sm={8}>
              <Form.Item
                name="manualEnabled"
                label="Manual bKash/Nagad"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="bkashNumber" label="Custom bKash (Optional)">
                <Input placeholder="Default 01742413416" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="gumroadUrl" label="Gumroad URL (Optional)">
                <Input placeholder="https://gumroad.com/l/..." />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="featured" label="Featured" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="trending" label="Trending" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="gumroadEnabled"
                label="Enable Gumroad"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* Sync from Showcase Modal */}
      <Modal
        open={syncModalOpen}
        onCancel={() => {
          if (!syncProcessing) setSyncModalOpen(false);
        }}
        title={
          <div className="flex items-center gap-2">
            <CloudSyncOutlined className="text-emerald-600 text-lg" />
            <span className="font-bold text-base">
              Sync Templates from Showcase
            </span>
          </div>
        }
        footer={
          <Space>
            <Button
              disabled={syncProcessing}
              onClick={() => setSyncModalOpen(false)}
            >
              Close
            </Button>
            <Button
              type="primary"
              icon={<CloudSyncOutlined />}
              loading={syncProcessing}
              disabled={syncStatusLoading}
              onClick={handleStartSync}
              className="bg-emerald-600 hover:bg-emerald-500"
            >
              Start Sync
            </Button>
          </Space>
        }
        width={620}
      >
        <div className="py-2 space-y-4">
          {syncStatusLoading ? (
            <div className="flex flex-col items-center justify-center gap-2.5 py-8 text-center">
              <Spin size="default" />
              <span className="text-xs text-slate-500">
                Checking Showcase & PropGrower Database status...
              </span>
            </div>
          ) : syncStatus ? (
            <>
              <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <div>
                  <span className="text-[11px] text-slate-500 uppercase font-semibold block">
                    Total in Showcase
                  </span>
                  <span className="text-xl font-black text-slate-900">
                    {syncStatus.totalShowcase}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 uppercase font-semibold block">
                    In PropGrower DB
                  </span>
                  <span className="text-xl font-black text-blue-600">
                    {syncStatus.totalInDb}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 uppercase font-semibold block">
                    Ready to Sync
                  </span>
                  <span className="text-xl font-black text-emerald-600">
                    {syncStatus.missingCount}
                  </span>
                </div>
              </div>

              {syncStatus.missingCount > 0 ? (
                <Alert
                  type="info"
                  showIcon
                  title={`${syncStatus.missingCount} template(s) in Showcase are ready to import into PropGrower.`}
                  className="text-xs"
                />
              ) : (
                <Alert
                  type="success"
                  showIcon
                  title="All showcase templates are synced in PropGrower!"
                  className="text-xs"
                />
              )}

              <div className="p-3.5 rounded-xl border border-slate-200 space-y-3 bg-white">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-semibold text-slate-800 block">
                      Auto-capture Live Snapshot
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Captures 1440×900 desktop preview locally (or Cloudinary if configured)
                    </span>
                  </div>
                  <Switch
                    checked={captureThumbnail}
                    onChange={setCaptureThumbnail}
                    disabled={syncProcessing}
                  />
                </div>

                <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100">
                  <div>
                    <span className="text-xs font-semibold text-slate-800 block">
                      Force Re-capture Existing
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Overwrites existing thumbnails with fresh screenshots
                    </span>
                  </div>
                  <Switch
                    checked={forceCapture}
                    onChange={setForceCapture}
                    disabled={syncProcessing || !captureThumbnail}
                  />
                </div>

                <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100">
                  <span className="text-xs font-semibold text-slate-800">
                    Sync Batch Size
                  </span>
                  <Select
                    value={syncBatchLimit}
                    onChange={setSyncBatchLimit}
                    disabled={syncProcessing}
                    size="small"
                    className="w-36"
                    options={[
                      { value: 1, label: "1 template (test)" },
                      { value: 5, label: "5 templates" },
                      { value: 10, label: "10 templates" },
                      { value: 25, label: "25 templates" },
                      { value: 100, label: "All pending" },
                    ]}
                  />
                </div>
              </div>

              {syncProgressMsg && (
                <Alert
                  type={syncProgressMsg.startsWith("Error:") ? "error" : "info"}
                  showIcon
                  title={syncProgressMsg}
                  className="text-xs"
                />
              )}

              {syncResults.length > 0 && (
                <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl p-2.5 space-y-1.5 bg-slate-50">
                  {syncResults.map((res) => (
                    <div
                      key={res.id}
                      className="flex items-center justify-between text-xs px-2 py-1 rounded bg-white border border-slate-100"
                    >
                      <span className="font-mono truncate max-w-[340px]">
                        {res.title} ({res.id})
                      </span>
                      {res.status === "success" ? (
                        <Tag
                          color="success"
                          icon={<CheckCircleOutlined />}
                          className="m-0"
                        >
                          Synced
                        </Tag>
                      ) : (
                        <Tag color="error" className="m-0">
                          {res.error || "Error"}
                        </Tag>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : null}
        </div>
      </Modal>
    </AdminSubShell>
  );
}
