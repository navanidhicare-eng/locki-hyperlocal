'use client';

import { useRouter } from 'next/navigation';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  totalListings: number;
  activeListings: number;
  unusedBootstrapCodes: number;
  pendingWithdrawals: number;
  activeMilestonePlans: number;
}

export interface AdminUserRow {
  id: string;
  name: string;
  phone: string;
  email?: string;
  role: string;
  permanentId?: string;
  referralCode: string;
  depth: number;
  accountStatus: string;
  walletBalance: number;
  levelCounts?: { l1: number; l2: number; l3: number; l4: number; l5: number };
  createdAt?: string;
}

export interface AdminCodeRow {
  id: string;
  code: string;
  status: string;
  isBootstrap?: boolean;
  paymentNote?: string;
  amount: number;
  generatedByName?: string;
  redeemedByUserId?: string | null;
  redeemedByName?: string | null;
  usedAt?: string | null;
  createdAt: string;
}

export interface AdminWithdrawalRow {
  id: string;
  userId: string;
  userName: string;
  userCode: string;
  amount: number;
  payoutMethod: string;
  payoutDetails: string;
  status: string;
  reviewNote?: string;
  createdAt: string;
}

export interface AdminMilestoneRow {
  id: string;
  profileId: string;
  userName: string;
  userCode: string;
  levelReached: number;
  monthlyAmount: number;
  monthsTotal: number;
  monthsPaid: number;
  status: string;
  nextPayoutDate: string | null;
  unlockedAt: string;
  supersededAt?: string | null;
  supersededByLevel?: number | null;
}

export interface AdminTransactionRow {
  id: string;
  profileId: string;
  userName: string;
  userCode: string;
  txType: string;
  direction: 'CREDIT' | 'DEBIT';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  levelDepth?: number | null;
  note: string;
  createdAt: string;
}

export interface AdminListingRow {
  id: string;
  ownerName: string;
  ownerCode: string;
  businessName: string;
  businessType: string;
  categoryName: string;
  subCategoryName: string;
  mandal: string;
  address: string;
  phone: string;
  status: 'PENDING_ACTIVATION' | 'ACTIVE';
  isActive: boolean;
  isVisible: boolean;
  lokiBusinessId: string;
  createdAt: string;
}

export interface AdminOverviewData {
  stats: AdminStats;
  users: AdminUserRow[];
  bootstrapCodes: AdminCodeRow[];
  allCodes: AdminCodeRow[];
  withdrawals: AdminWithdrawalRow[];
  activeMilestones: AdminMilestoneRow[];
  recentTransactions: AdminTransactionRow[];
  listings: AdminListingRow[];
}

interface AdminContextValue {
  data: AdminOverviewData | null;
  loading: boolean;
  busy: boolean;
  setBusy: React.Dispatch<React.SetStateAction<boolean>>;
  banner: { type: 'success' | 'error'; text: string } | null;
  setBanner: React.Dispatch<
    React.SetStateAction<{ type: 'success' | 'error'; text: string } | null>
  >;
  reload: () => Promise<void>;
  logout: () => Promise<void>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const reload = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/overview');
      if (res.status === 401 || res.status === 403) {
        router.push('/login');
        return;
      }
      const json = await res.json();
      if (json.success) {
        setData(json);
      } else {
        setBanner({ type: 'error', text: json.message || 'Failed to load admin overview.' });
      }
    } catch {
      setBanner({ type: 'error', text: 'Network error while loading admin console.' });
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    reload();
  }, [reload]);

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }, [router]);

  return (
    <AdminContext.Provider
      value={{ data, loading, busy, setBusy, banner, setBanner, reload, logout }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdminContext(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error('useAdminContext must be used inside AdminProvider');
  }
  return ctx;
}
