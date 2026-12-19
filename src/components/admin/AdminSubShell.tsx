"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  Layout,
  Menu,
  Button,
  Drawer,
  Avatar,
  Dropdown,
  Breadcrumb,
  Tag,
  Tooltip,
} from "antd";
import type { MenuProps } from "antd";
import {
  DashboardOutlined,
  ThunderboltOutlined,
  ApartmentOutlined,
  ShoppingCartOutlined,
  AppstoreOutlined,
  TeamOutlined,
  GlobalOutlined,
  DollarOutlined,
  CompassOutlined,
  KeyOutlined,
  MenuOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  ArrowRightOutlined,
  LogoutOutlined,
  ExportOutlined,
} from "@ant-design/icons";
import SidebarEdgeToggle from "@/components/admin/SidebarEdgeToggle";

const { Sider } = Layout;

interface AdminSubShellProps {
  title: string;
  subtitle?: string;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}

export default function AdminSubShell({
  title,
  subtitle,
  headerExtra,
  children,
}: AdminSubShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setCollapsed((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const currentUserName = session?.user?.name || "Admin Staff";
  const currentUserEmail = session?.user?.email || "";
  const currentUserRole = session?.user?.role || "Staff";
  const currentInitial = currentUserName.slice(0, 2).toUpperCase();

  const selectedKey = pathname.startsWith("/admin/purchases")
    ? "/admin/purchases"
    : pathname.startsWith("/admin/templates")
    ? "/admin/templates"
    : pathname.startsWith("/admin/rooms")
    ? "/admin/rooms"
    : pathname.startsWith("/admin/users")
    ? "/admin/users"
    : "/admin";

  const menuItems: MenuProps["items"] = [
    {
      key: "/admin",
      icon: <DashboardOutlined className="text-base" />,
      label: "Overview Studio",
    },
    {
      type: "divider",
    },
    {
      key: "/admin?tab=leads",
      icon: <ThunderboltOutlined className="text-base" />,
      label: "Leads Dispatch",
    },
    {
      key: "/admin?tab=subscriptions",
      icon: <ApartmentOutlined className="text-base" />,
      label: "Broker Quotas",
    },
    {
      key: "/admin/purchases",
      icon: <ShoppingCartOutlined className="text-base" />,
      label: "Template Purchases",
    },
    {
      key: "/admin/templates",
      icon: <AppstoreOutlined className="text-base" />,
      label: "Template Catalog",
    },
    {
      key: "/admin/rooms",
      icon: <GlobalOutlined className="text-base" />,
      label: "Find-Room Doha",
    },
    {
      key: "/admin/users",
      icon: <TeamOutlined className="text-base" />,
      label: "Users Directory",
    },
    {
      type: "divider",
    },
    {
      key: "/admin?tab=templates",
      icon: <KeyOutlined className="text-base" />,
      label: "Licenses & Code",
    },
    {
      key: "/admin?tab=agency",
      icon: <GlobalOutlined className="text-base" />,
      label: "Direct Stay Fleet",
    },
    {
      key: "/admin?tab=deals",
      icon: <DollarOutlined className="text-base" />,
      label: "70/30 Escrow Deals",
    },
    {
      key: "/admin?tab=territories",
      icon: <CompassOutlined className="text-base" />,
      label: "5-Lvl Territories",
    },
    {
      type: "divider",
    },
    {
      key: "/admin?tab=users",
      icon: <TeamOutlined className="text-base" />,
      label: "Admin & RBAC",
    },
  ];

  const handleNavigate = (key: string) => {
    setMobileDrawerOpen(false);
    router.push(key);
  };

  const userMenuItems: MenuProps["items"] = [
    {
      key: "info",
      disabled: true,
      label: (
        <div className="py-1">
          <div className="font-bold text-slate-900 text-xs">{currentUserName}</div>
          <div className="text-[11px] text-amber-600 font-mono">{currentUserEmail}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">{currentUserRole}</div>
        </div>
      ),
    },
    { type: "divider" },
    {
      key: "users-dir",
      icon: <TeamOutlined />,
      label: <Link href="/admin/users">Users & RBAC Directory</Link>,
    },
    {
      key: "dashboard",
      icon: <ExportOutlined />,
      label: <Link href="/dashboard">Switch to Client Portal</Link>,
    },
    { type: "divider" },
    {
      key: "logout",
      danger: true,
      icon: <LogoutOutlined />,
      label: "Sign Out",
      onClick: () => signOut({ callbackUrl: "/login" }),
    },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Collapsible Sidebar (Vercel-Style Hover Border Collapse) */}
      <aside className="hidden lg:block shrink-0 relative group/sidebar border-r border-slate-200 bg-white">
        <SidebarEdgeToggle
          collapsed={collapsed}
          onToggle={() => setCollapsed((prev) => !prev)}
        />
        <Sider
          width={240}
          collapsible
          collapsed={collapsed}
          onCollapse={(val) => setCollapsed(val)}
          collapsedWidth={76}
          trigger={null}
          theme="light"
          className="h-screen sticky top-0 overflow-y-auto no-scrollbar flex flex-col justify-between bg-white"
        >
          <div>
            <div
              className={`py-3 border-b border-slate-100 flex items-center transition-all ${
                collapsed ? "justify-center px-2" : "justify-between px-5"
              }`}
            >
              <Link href="/" className="flex items-center gap-2.5 no-underline min-w-0">
                <div className="w-8 h-8 rounded-full overflow-hidden flex items-center justify-center shrink-0">
                  <Image
                    src="/logo.png"
                    alt="PropGrower"
                    width={32}
                    height={32}
                    unoptimized
                    className="w-full h-full object-contain"
                  />
                </div>
                {!collapsed && (
                  <div>
                    <span className="font-bold text-slate-900 tracking-tight text-sm block leading-none">
                      PropGrower
                    </span>
                    <span className="text-[10px] text-amber-600 uppercase tracking-widest font-mono font-semibold">
                      Admin Studio
                    </span>
                  </div>
                )}
              </Link>
              {!collapsed && (
                <Tag color="gold" className="text-[10px] m-0 font-mono font-bold">
                  v1.2
                </Tag>
              )}
            </div>

            <div className="py-1">
              <Menu
                mode="inline"
                selectedKeys={[selectedKey]}
                onClick={(e) => handleNavigate(e.key)}
                items={menuItems}
                className="border-none"
              />
            </div>
          </div>

          <div className="p-2.5 border-t border-slate-100">
            {!collapsed ? (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                <div className="flex items-center gap-1.5 text-slate-700 font-semibold mb-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  <span>6 Engines Live</span>
                </div>
                <p className="text-[11px] text-slate-500 mb-2 leading-relaxed">
                  Real-time WhatsApp & Stripe webhook router.
                </p>
                <Link
                  href="/dashboard"
                  className="text-[11px] font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1"
                >
                  Client Portal <ArrowRightOutlined className="text-[9px]" />
                </Link>
              </div>
            ) : (
              <div className="flex justify-center py-1">
                <Tooltip title="6 Direct Engines Active — Visit Client Portal" placement="right">
                  <Link
                    href="/dashboard"
                    className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600"
                  >
                    <GlobalOutlined className="text-sm" />
                  </Link>
                </Tooltip>
              </div>
            )}
          </div>
        </Sider>
      </aside>

      {/* Mobile Drawer */}
      <Drawer
        placement="left"
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        size={280}
        title={
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full overflow-hidden flex items-center justify-center shrink-0">
              <Image
                src="/logo.png"
                alt="PropGrower"
                width={28}
                height={28}
                unoptimized
                className="w-full h-full object-contain"
              />
            </div>
            <span className="font-bold text-slate-900 text-sm">
              PropGrower Studio
            </span>
          </div>
        }
      >
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          onClick={(e) => handleNavigate(e.key)}
          items={menuItems}
          className="border-none"
        />
        <div className="mt-8 pt-4 border-t border-slate-100">
          <Link
            href="/dashboard"
            onClick={() => setMobileDrawerOpen(false)}
            className="flex items-center justify-between text-xs font-semibold text-amber-700 p-2.5 rounded-lg bg-amber-50"
          >
            <span>Visit Client Dashboard</span>
            <ArrowRightOutlined />
          </Link>
        </div>
      </Drawer>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen w-full max-w-full overflow-x-hidden">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-20 px-3 sm:px-6 py-2.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 w-full max-w-full overflow-hidden">
          <div className="flex items-center justify-between gap-2 min-w-0 lg:flex-1">
            <div className="flex items-center gap-2 sm:gap-2.5 flex-1 min-w-0">
              <div className="lg:hidden shrink-0">
                <Button
                  type="text"
                  icon={<MenuOutlined className="text-lg text-slate-700" />}
                  onClick={() => setMobileDrawerOpen(true)}
                  className="p-1 h-8 w-8 flex items-center justify-center"
                />
              </div>

              <div className="hidden lg:block shrink-0">
                <Tooltip title={collapsed ? "Expand Sidebar (Ctrl+B)" : "Collapse Sidebar (Ctrl+B)"}>
                  <Button
                    type="text"
                    icon={
                      collapsed ? (
                        <MenuUnfoldOutlined className="text-base text-slate-700" />
                      ) : (
                        <MenuFoldOutlined className="text-base text-slate-700" />
                      )
                    }
                    onClick={() => setCollapsed((prev) => !prev)}
                    className="p-1 h-8 w-8 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  />
                </Tooltip>
              </div>

              <div className="min-w-0 flex-1">
                <Breadcrumb
                  className="text-[11px] mb-0.5"
                  items={[
                    { title: <Link href="/admin">Studio</Link> },
                    { title: <span className="font-semibold text-slate-800">{title}</span> },
                  ]}
                />
                <h1 className="text-base sm:text-lg font-bold text-slate-900 m-0 truncate">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs text-slate-500 m-0 truncate">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="lg:hidden shrink-0">
              <Dropdown
                menu={{ items: userMenuItems }}
                trigger={["click"]}
                placement="bottomRight"
                getPopupContainer={() => document.body}
              >
                <Button
                  type="text"
                  className="h-9 px-1.5 flex items-center gap-1.5 rounded-lg hover:bg-slate-100"
                >
                  <Avatar size={28} style={{ backgroundColor: "#0f172a", color: "#f59e0b" }}>
                    {currentInitial}
                  </Avatar>
                </Button>
              </Dropdown>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap lg:flex-nowrap lg:shrink-0 lg:justify-end">
            {headerExtra}
            <div className="hidden lg:inline-flex shrink-0">
              <Dropdown
                menu={{ items: userMenuItems }}
                trigger={["click"]}
                placement="bottomRight"
                getPopupContainer={() => document.body}
              >
                <Button
                  type="text"
                  className="h-9 px-2 flex items-center gap-2 rounded-lg hover:bg-slate-100"
                >
                  <Avatar size={28} style={{ backgroundColor: "#0f172a", color: "#f59e0b" }}>
                    {currentInitial}
                  </Avatar>
                  <span className="text-xs font-semibold text-slate-700">
                    {currentUserName}
                  </span>
                </Button>
              </Dropdown>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        <footer className="border-t border-slate-200 bg-white py-4 px-4 sm:px-6 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2 mt-auto">
          <span>&copy; 2026 PropGrower. Enterprise Operations Center.</span>
          <div className="flex items-center gap-3 font-medium">
            <Link href="/dashboard" className="text-amber-700 hover:underline">
              Switch to Client Dashboard
            </Link>
            <span>•</span>
            <span className="text-emerald-600">Zero-Wastage SLA Guaranteed</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
