import { useState } from "react";
import { format } from "date-fns";
import { History, ArrowDownLeft, ArrowUpRight, Zap, Wifi, Send, Store } from "lucide-react";

import { useListTransactions, TransactionType, TransactionStatus } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table, TableCell, TableHead, TableHeader, TableRow, TableBody
} from "@/components/ui/table";

const PAGE_SIZE = 15;

const TYPE_META: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; iconClass: string }> = {
  [TransactionType.deposit]: { label: "Wallet Top-Up", icon: ArrowDownLeft, iconClass: "bg-green-50 text-green-600" },
  [TransactionType.p2p_send]: { label: "Sent to User", icon: Send, iconClass: "bg-gray-100 text-gray-500" },
  [TransactionType.p2p_receive]: { label: "Received from User", icon: ArrowDownLeft, iconClass: "bg-green-50 text-green-600" },
  [TransactionType.token_purchase]: { label: "Units Purchase", icon: Zap, iconClass: "bg-primary/10 text-primary" },
  [TransactionType.merchant_payment]: { label: "Merchant Payment", icon: Store, iconClass: "bg-gray-100 text-gray-500" },
};

export function Transactions() {
  const [page, setPage] = useState(1);

  const { data: transactions, isLoading } = useListTransactions();

  const all = transactions ?? [];
  const totalPages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const pageItems = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const getStatusColor = (status: string) => {
    switch (status) {
      case TransactionStatus.completed: return "bg-green-100 text-green-800 border-green-200";
      case TransactionStatus.pending: return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case TransactionStatus.failed: return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Transaction History</h1>
        <p className="text-gray-500 mt-1">Your wallet funding, transfers, and meter deliveries.</p>
      </div>

      <Card className="border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-gray-50/50">
              <TableRow className="border-gray-100 hover:bg-transparent">
                <TableHead className="font-semibold text-gray-600 h-12">Transaction</TableHead>
                <TableHead className="font-semibold text-gray-600 h-12 hidden md:table-cell">Date</TableHead>
                <TableHead className="font-semibold text-gray-600 h-12 text-right">Amount</TableHead>
                <TableHead className="font-semibold text-gray-600 h-12 text-center">Status</TableHead>
                <TableHead className="font-semibold text-gray-600 h-12 hidden md:table-cell">Note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                    <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                    <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-32" /></TableCell>
                  </TableRow>
                ))
              ) : pageItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-gray-500">
                    <div className="flex flex-col items-center justify-center">
                      <History className="w-8 h-8 text-gray-300 mb-2" />
                      <p>No transactions yet</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                pageItems.map((tx) => {
                  const meta = TYPE_META[tx.type] ?? { label: tx.type, icon: ArrowUpRight, iconClass: "bg-gray-100 text-gray-500" };
                  const Icon = meta.icon;
                  const isCredit = tx.amount > 0;
                  return (
                    <TableRow key={tx.id} className="border-gray-100 hover:bg-gray-50/50 transition-colors">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${meta.iconClass}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{meta.label}</p>
                            <p className="text-xs text-gray-400 md:hidden">{format(new Date(tx.created_at), "MMM d • h:mm a")}</p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="text-gray-600 hidden md:table-cell text-sm">
                        {format(new Date(tx.created_at), "MMM d, yyyy • h:mm a")}
                      </TableCell>

                      <TableCell className="text-right">
                        <span className={`font-bold tabular-nums ${isCredit ? "text-green-600" : "text-gray-900"}`}>
                          {isCredit ? "+" : "-"}₦{Math.abs(tx.amount).toLocaleString()}
                        </span>
                      </TableCell>

                      <TableCell className="text-center">
                        <Badge variant="outline" className={`capitalize border ${getStatusColor(tx.status)} font-medium`}>
                          {tx.status}
                        </Badge>
                      </TableCell>

                      <TableCell className="hidden md:table-cell">
                        {tx.type === TransactionType.token_purchase ? (
                          <div className="flex items-center gap-1.5 text-green-700 bg-green-50 border border-green-100 rounded-full px-3 py-1 w-fit">
                            <Wifi className="w-3.5 h-3.5" />
                            <span className="text-xs font-semibold">Sent to meter</span>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-400">{tx.note || "—"}</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {!isLoading && all.length > PAGE_SIZE && (
        <div className="flex justify-center gap-2 mt-6">
          <Button variant="outline" disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</Button>
          <div className="flex items-center justify-center px-4 text-sm font-medium text-gray-600">
            Page {page} of {totalPages}
          </div>
          <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}
