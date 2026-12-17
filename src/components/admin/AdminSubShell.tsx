"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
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
  HomeOutlined,
  MenuOutlined,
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
      icon: <DashboardOutlined />,
      label: "Operations Overview",
    },
    {
      key: "/admin?tab=leads",
      icon: <ThunderboltOutlined />,
      label: "Leads Dispatch",
    },
    {
      key: "/admin?tab=subscriptions",
      icon: <ApartmentOutlined />,
      label: "Broker Quotas",
    },
    {
      type: "divider",
    },
    {
      key: "/admin/purchases",
      icon: <ShoppingCartOutlined />,
      label: "Template Purchases",
    },
    {
      key: "/admin/templates",
      icon: <AppstoreOutlined />,
      label: "Template Catalog",
    },
    {
      key: "/admin/rooms",
      icon: <HomeOutlined />,
      label: "Find-Room Doha+",
    },
    {
      key: "/admin/users",
      icon: <TeamOutlined />,
      label: "Users & RBAC",
    },
    {
      type: "divider",
    },
    {
      key: "/admin?tab=agency",
      icon: <GlobalOutlined />,
      label: "Direct Stay Fleet",
    },
    {
      key: "/admin?tab=deals",
      icon: <DollarOutlined />,
      label: "70/30 Escrow Deals",
    },
    {
      key: "/admin?tab=territories",
      icon: <CompassOutlined />,
      label: "5-Lvl Territories",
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
      key: "public-templates",
      icon: <ExportOutlined />,
      label: <Link href="/templates">Public Templates Store</Link>,
    },
    {
      key: "dashboard",
      icon: <ArrowRightOutlined />,
      label: <Link href="/dashboard">Client Portal</Link>,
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
          width={248}
          collapsible
          collapsed={collapsed}
          collapsedWidth={72}
          trigger={null}
          theme="light"
          className="h-screen sticky top-0 overflow-y-auto no-scrollbar flex flex-col justify-between bg-white"
        >
          <div>
            <div
              className={`h-14 flex items-center border-b border-slate-100 ${
                collapsed ? "justify-center px-2" : "justify-between px-3.5"
              }`}
            >
              <Link href="/admin" className="flex items-center gap-2 no-underline min-w-0">
                <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center text-white font-black text-sm shadow-xs shrink-0">
                  P
                </div>
                {!collapsed && (
                  <div className="leading-tight min-w-0">
                    <span className="font-bold text-slate-900 text-sm block whitespace-nowrap">
                      PropGrower Studio
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono block">
                      Admin Sub-Portal
                    </span>
                  </div>
                )}
              </Link>
            </div>

            <div className="py-1.5">
              <Menu
                mode="inline"
                selectedKeys={[selectedKey]}
                onClick={(e) => handleNavigate(e.key)}
                items={menuItems}
                className="border-none"
              />
            </div>
          </div>

          <div className="p-3 border-t border-slate-100">
            {!collapsed ? (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-2">
                <div className="font-semibold text-slate-700">Quick Store Links</div>
                <div className="flex flex-col gap-1">
                  <Link
                    href="/templates"
                    className="text-[11px] font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1"
                  >
                    <span>Templates Catalog</span>
                    <ArrowRightOutlined className="text-[9px]" />
                  </Link>
                  <Link
                    href="/dashboard?tab=templates"
                    className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1"
                  >
                    <span>User Downloads View</span>
                    <ArrowRightOutlined className="text-[9px]" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="flex justify-center py-1">
                <Link
                  href="/templates"
                  title="Visit Public Templates Catalog"
                  className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600"
                >
                  <GlobalOutlined className="text-sm" />
                </Link>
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
        size={270}
        title={
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500 flex items-center justify-center text-white font-black text-xs">
              P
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
      </Drawer>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-20 px-4 sm:px-6 py-3 flex flex-wrap lg:flex-nowrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="lg:hidden shrink-0">
              <Button
                type="text"
                icon={<MenuOutlined className="text-lg text-slate-700" />}
                onClick={() => setMobileDrawerOpen(true)}
              />
            </div>
            <div className="min-w-0 flex-1">
              <Breadcrumb
                className="text-[11px] mb-0.5"
                items={[
                  { title: <Link href="/admin">Admin</Link> },
                  { title },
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

          <div className="flex items-center gap-2.5 flex-wrap ml-auto shrink-0 justify-end">
            {headerExtra}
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
                <span className="hidden sm:inline text-xs font-semibold text-slate-700">
                  {currentUserName}
                </span>
              </Button>
            </Dropdown>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
