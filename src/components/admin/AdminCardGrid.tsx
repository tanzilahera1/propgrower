"use client";

import React, { useState } from "react";
import { Empty, Pagination, Spin } from "antd";

interface AdminCardGridProps<T> {
  items: T[];
  rowKey: (item: T) => string;
  renderCard: (item: T) => React.ReactNode;
  loading?: boolean;
  emptyDescription?: string;
  defaultPageSize?: number;
  pageSizeOptions?: number[];
  columnsClassName?: string;
}

/**
 * Reusable responsive card-grid with client-side pagination for admin consoles.
 * Renders a consistent card layout across mobile, tablet, and desktop viewports
 * with zero horizontal table clipping.
 */
export default function AdminCardGrid<T>({
  items,
  rowKey,
  renderCard,
  loading = false,
  emptyDescription = "No matching records found",
  defaultPageSize = 12,
  pageSizeOptions = [12, 24, 48],
  columnsClassName = "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4",
}: AdminCardGridProps<T>) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pagedItems = items.slice(startIdx, startIdx + pageSize);

  return (
    <Spin spinning={loading}>
      {items.length === 0 && !loading ? (
        <div className="py-10">
          <Empty description={emptyDescription} />
        </div>
      ) : (
        <div className="space-y-4">
          <div className={columnsClassName}>
            {pagedItems.map((item) => (
              <div key={rowKey(item)} className="min-w-0 flex">
                <div className="w-full flex flex-col">{renderCard(item)}</div>
              </div>
            ))}
          </div>

          {items.length > 0 && (
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-100">
              <span className="text-xs text-slate-500">
                Showing {startIdx + 1}–{Math.min(startIdx + pageSize, items.length)} of{" "}
                {items.length}
              </span>
              <Pagination
                size="small"
                current={safePage}
                pageSize={pageSize}
                total={items.length}
                showSizeChanger
                pageSizeOptions={pageSizeOptions.map(String)}
                onChange={(nextPage, nextSize) => {
                  if (nextSize !== pageSize) {
                    setPageSize(nextSize);
                    setPage(1);
                  } else {
                    setPage(nextPage);
                  }
                }}
              />
            </div>
          )}
        </div>
      )}
    </Spin>
  );
}
