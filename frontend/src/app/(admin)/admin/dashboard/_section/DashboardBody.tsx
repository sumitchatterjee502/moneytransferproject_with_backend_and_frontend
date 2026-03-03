// src/app/(admin)/admin/dashboard/_section/DashboardBody.tsx
"use client";
import React, { useEffect } from "react";
import { useSession } from "next-auth/react";
import ChartComponent from "./ChartComponent";
import CardComponents from "./CardComponents";
import Services from "./Services";
import Analytics from "./Analytics";
import CustomerAnalytics from "../CustomerAnalytics";
import { fetchDashboardStats, DashboardStats } from "../../../../../lib/api/admin/dashboad";

const DashboardBody = () => {
  const { data: session } = useSession();
  console.log("Session Data:", session);

  const [stats, setStats] = React.useState<DashboardStats | null>(null);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);

  // ✅ read from both possible shapes
  const token =
    (session as any)?.user?.token ??
    (session as any)?.token ??
    undefined;

  const role =
    (session as any)?.user?.usertype ??
    (session as any)?.usertype ??
    undefined; // "ADMIN" | "OPERATOR" | "USER"

  useEffect(() => {
    if (!token || !role) {
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const res = await fetchDashboardStats(token, role);
        setStats(res.responseData);
        setError(null);
      } catch (e: any) {
        setError(e.message ?? "Failed to load dashboard");
        setStats(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [token, role]);

  return (
    <section className="p-4 lg:p-6 space-y-6 w-full">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <ChartComponent stats={stats} loading={loading} userType={role} />
        <CardComponents stats={stats} loading={loading} error={error} userType={role} />
      </div>
      <Services />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        <Analytics />
        <CustomerAnalytics />
      </div>
    </section>
  );
};

export default DashboardBody;
