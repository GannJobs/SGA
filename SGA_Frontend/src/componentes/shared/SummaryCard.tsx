import React from 'react';
import { Card, CardContent } from "@/components/ui/card";

type SummaryCardProps = {
  title: string;
  value: string;
  icon: React.ElementType;
  color?: "emerald" | "blue" | "amber" | "red";
};

export default function SummaryCard({ title, value, icon: Icon, color = "emerald" }: SummaryCardProps) {
  const colorClasses = {
    emerald: "text-emerald-600",
    blue: "text-blue-600",
    amber: "text-amber-600",
    red: "text-red-600"
  };

  return (
    <Card className="bg-white/90 backdrop-blur-sm border border-emerald-100 shadow-sm hover:shadow-md transition-all duration-300">
      <CardContent className="p-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-800">{value}</p>
        </div>
        <div className={`p-3 bg-emerald-50 rounded-lg`}>
          <Icon className={`w-6 h-6 ${colorClasses[color]}`} />
        </div>
      </CardContent>
    </Card>
  );
}