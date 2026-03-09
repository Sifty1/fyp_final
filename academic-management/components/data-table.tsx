"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { motion } from "framer-motion";
import { ReactNode } from "react";

interface Column<T> {
  key: string;
  label: string;
  className?: string;
  render: (item: T, index: number) => ReactNode;
}

interface DataTableProps<T> {
  title?: string | ReactNode;
  description?: string;
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  emptyMessage?: string;
  emptyIcon?: ReactNode;
  className?: string;
  cardHeader?: ReactNode;
}

export function DataTable<T extends { id?: string }>({
  title,
  description,
  columns,
  data,
  loading = false,
  emptyMessage = "No data found",
  emptyIcon,
  className = "",
  cardHeader,
}: DataTableProps<T>) {
  return (
    <Card className={`shadow-lg border-2 py-0 gap-0 ${className}`}>
      {(title || cardHeader) && (
        <CardHeader className="bg-linear-to-b from-primary/5 to-primary/10 border-b rounded-t-2xl py-3 sm:py-4 px-3 sm:px-6">
          {cardHeader || (
            <CardTitle className="flex items-center justify-between text-base sm:text-lg">
              {title &&
                (typeof title === "string" ? <span>{title}</span> : title)}
            </CardTitle>
          )}
          {description && (
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              {description}
            </p>
          )}
        </CardHeader>
      )}
      <CardContent className="p-0">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-[300px] sm:h-[400px] space-y-4 p-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-sm sm:text-base text-muted-foreground">
              Loading...
            </p>
          </div>
        ) : data.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[300px] sm:h-[400px] space-y-4 p-4">
            {emptyIcon}
            <p className="text-sm sm:text-base text-muted-foreground text-center px-4">
              {emptyMessage}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    {columns.map((column) => (
                      <TableHead
                        key={column.key}
                        className={`font-semibold text-sm sm:text-base ${column.className || ""}`}
                      >
                        {column.label}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((item, index) => (
                    <motion.tr
                      key={item.id || index}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.2 }}
                      className="hover:bg-muted/50 transition-colors"
                    >
                      {columns.map((column) => (
                        <TableCell
                          key={column.key}
                          className="py-2 sm:py-3 text-sm sm:text-base"
                        >
                          {column.render(item, index)}
                        </TableCell>
                      ))}
                    </motion.tr>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-3 p-4">
              {data.map((item, index) => (
                <motion.div
                  key={item.id || index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: index * 0.05 }}
                  className="border rounded-lg p-4 space-y-2 bg-card hover:bg-muted/30 transition-colors"
                >
                  {columns.map((column) => (
                    <div
                      key={column.key}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2"
                    >
                      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        {column.label}:
                      </span>
                      <div className="flex-1 text-sm sm:text-base">
                        {column.render(item, index)}
                      </div>
                    </div>
                  ))}
                </motion.div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
