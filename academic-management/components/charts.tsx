"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";

interface ChartData {
  name: string;
  value: number;
  [key: string]: string | number;
}

// Attendance Trend Chart - Last 7 Days
const attendanceTrendConfig = {
  present: {
    label: "Present",
    color: "hsl(142, 76%, 36%)", // green
  },
  absent: {
    label: "Absent",
    color: "hsl(0, 72%, 51%)", // red
  },
  late: {
    label: "Late",
    color: "hsl(38, 92%, 50%)", // amber
  },
} satisfies ChartConfig;

interface AttendanceTrendChartProps {
  data: Array<{ date: string; present: number; absent: number; late: number }>;
  title?: string;
  className?: string;
  loading?: boolean;
}

export function AttendanceTrendChart({
  data,
  title = "Attendance Trend (Last 7 Days)",
  className,
  loading = false,
}: AttendanceTrendChartProps) {
  if (loading) {
    return (
      <Card className={`overflow-hidden ${className}`}>
        <CardHeader className="pb-3 sm:pb-6 px-3 sm:px-6">
          <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Daily attendance breakdown
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 overflow-hidden max-w-full">
          <div className="flex flex-col items-center justify-center h-[250px] sm:h-[300px] space-y-4">
            <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin text-primary" />
            <p className="text-xs sm:text-sm text-muted-foreground">
              Loading chart...
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const chartData = data.map((item) => ({
    date: new Date(item.date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
    present: item.present,
    absent: item.absent,
    late: item.late,
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`min-w-0 w-full ${className || ""}`}
    >
      <Card className="overflow-hidden w-full max-w-full">
        <CardHeader className="pb-3 sm:pb-6 px-3 sm:px-6">
          <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Daily attendance breakdown over the past week
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 overflow-hidden max-w-full">
          <div className="w-full max-w-full overflow-x-auto -mx-3 sm:-mx-6 px-3 sm:px-6 min-w-0">
            {chartData && chartData.length > 0 ? (
              <ChartContainer
                config={attendanceTrendConfig}
                className="h-[250px] sm:h-[300px] w-full min-w-0"
              >
                <BarChart data={chartData} width={undefined} height={undefined}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-muted"
                  />
                  <XAxis
                    dataKey="date"
                    className="text-[10px] sm:text-xs"
                    tick={{ fontSize: 10 }}
                  />
                  <YAxis
                    className="text-[10px] sm:text-xs"
                    tick={{ fontSize: 10 }}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar
                    dataKey="present"
                    fill="var(--color-present)"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="absent"
                    fill="var(--color-absent)"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="late"
                    fill="var(--color-late)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ChartContainer>
            ) : (
              <div className="flex items-center justify-center h-[250px] sm:h-[300px]">
                <p className="text-xs sm:text-sm text-muted-foreground text-center px-4">
                  No attendance data available
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// Quiz Performance Over Time
const quizPerformanceConfig = {
  averageScore: {
    label: "Average Score",
    color: "hsl(217, 91%, 60%)", // blue
  },
  totalAttempts: {
    label: "Total Attempts",
    color: "hsl(271, 81%, 56%)", // purple
  },
} satisfies ChartConfig;

interface QuizPerformanceChartProps {
  data: Array<{ date: string; averageScore: number; totalAttempts: number }>;
  title?: string;
  className?: string;
  loading?: boolean;
}

export function QuizPerformanceChart({
  data,
  title = "Quiz Performance Over Time",
  className,
  loading = false,
}: QuizPerformanceChartProps) {
  if (loading) {
    return (
      <Card className={className}>
        <CardHeader className="pb-3 sm:pb-6 px-3 sm:px-6">
          <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Weekly quiz performance trends
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6">
          <div className="flex flex-col items-center justify-center h-[250px] sm:h-[300px] space-y-4">
            <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin text-primary" />
            <p className="text-xs sm:text-sm text-muted-foreground">
              Loading chart...
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const chartData = data.map((item) => ({
    date: new Date(item.date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
    averageScore: item.averageScore,
    totalAttempts: item.totalAttempts,
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`min-w-0 w-full ${className || ""}`}
    >
      <Card className="overflow-hidden w-full max-w-full">
        <CardHeader className="pb-3 sm:pb-6 px-3 sm:px-6">
          <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Weekly quiz performance and submission trends
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 overflow-hidden max-w-full">
          <div className="w-full max-w-full overflow-x-auto -mx-3 sm:-mx-6 px-3 sm:px-6 min-w-0">
            {chartData && chartData.length > 0 ? (
              <ChartContainer
                config={quizPerformanceConfig}
                className="h-[250px] sm:h-[300px] w-full min-w-0"
              >
                <AreaChart
                  data={chartData}
                  width={undefined}
                  height={undefined}
                >
                  <defs>
                    <linearGradient id="fillScore" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor="var(--color-averageScore)"
                        stopOpacity={0.8}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--color-averageScore)"
                        stopOpacity={0.1}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-muted"
                  />
                  <XAxis
                    dataKey="date"
                    className="text-[10px] sm:text-xs"
                    tick={{ fontSize: 10 }}
                  />
                  <YAxis
                    yAxisId="left"
                    className="text-[10px] sm:text-xs"
                    domain={[0, 100]}
                    tick={{ fontSize: 10 }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    className="text-[10px] sm:text-xs"
                    tick={{ fontSize: 10 }}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="averageScore"
                    stroke="var(--color-averageScore)"
                    fill="url(#fillScore)"
                    strokeWidth={2}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="totalAttempts"
                    stroke="var(--color-totalAttempts)"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </AreaChart>
              </ChartContainer>
            ) : (
              <div className="flex items-center justify-center h-[250px] sm:h-[300px]">
                <p className="text-xs sm:text-sm text-muted-foreground text-center px-4">
                  No quiz data available
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// Attendance Distribution Pie Chart
const attendanceDistConfig = {
  present: {
    label: "Present",
    color: "hsl(142, 76%, 36%)", // green
  },
  absent: {
    label: "Absent",
    color: "hsl(0, 72%, 51%)", // red
  },
  late: {
    label: "Late",
    color: "hsl(38, 92%, 50%)", // amber
  },
  excused: {
    label: "Excused",
    color: "hsl(217, 91%, 60%)", // blue
  },
} satisfies ChartConfig;

interface AttendanceDistributionChartProps {
  data: { present: number; absent: number; late: number; excused: number };
  title?: string;
  className?: string;
  loading?: boolean;
}

export function AttendanceDistributionChart({
  data,
  title = "Attendance Distribution",
  className,
  loading = false,
}: AttendanceDistributionChartProps) {
  if (loading) {
    return (
      <Card className={className}>
        <CardHeader className="pb-3 sm:pb-6 px-3 sm:px-6">
          <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Overall attendance breakdown
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6">
          <div className="flex flex-col items-center justify-center h-[250px] sm:h-[300px] space-y-4">
            <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin text-primary" />
            <p className="text-xs sm:text-sm text-muted-foreground">
              Loading chart...
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const chartData = [
    { name: "present", value: data.present },
    { name: "absent", value: data.absent },
    { name: "late", value: data.late },
    { name: "excused", value: data.excused },
  ].filter((item) => item.value > 0);

  const total = chartData.reduce((sum, item) => sum + item.value, 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`min-w-0 w-full ${className || ""}`}
    >
      <Card className="overflow-hidden w-full max-w-full">
        <CardHeader className="pb-3 sm:pb-6 px-3 sm:px-6">
          <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Total records: {total}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 overflow-hidden max-w-full">
          <div className="w-full max-w-full overflow-x-auto -mx-3 sm:-mx-6 px-3 sm:px-6 min-w-0">
            {chartData && chartData.length > 0 ? (
              <ChartContainer
                config={attendanceDistConfig}
                className="h-[250px] sm:h-[300px] w-full min-w-0"
              >
                <PieChart width={undefined} height={undefined}>
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={75}
                    label={({ name, percent }) =>
                      `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={`var(--color-${entry.name})`}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
            ) : (
              <div className="flex items-center justify-center h-[250px] sm:h-[300px]">
                <p className="text-xs sm:text-sm text-muted-foreground text-center px-4">
                  No attendance data available
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// Student Activity Chart - Lessons and Quizzes Created
const activityConfig = {
  lessons: {
    label: "Lessons Created",
    color: "hsl(217, 91%, 60%)", // blue
  },
  quizzes: {
    label: "Quizzes Created",
    color: "hsl(271, 81%, 56%)", // purple
  },
} satisfies ChartConfig;

interface ActivityChartProps {
  data: Array<{ date: string; lessons: number; quizzes: number }>;
  title?: string;
  className?: string;
  loading?: boolean;
}

export function ActivityChart({
  data,
  title = "Your Activity (Last 30 Days)",
  className,
  loading = false,
}: ActivityChartProps) {
  if (loading) {
    return (
      <Card className={className}>
        <CardHeader className="pb-3 sm:pb-6 px-3 sm:px-6">
          <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Content creation trends
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6">
          <div className="flex flex-col items-center justify-center h-[250px] sm:h-[300px] space-y-4">
            <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin text-primary" />
            <p className="text-xs sm:text-sm text-muted-foreground">
              Loading chart...
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const chartData = data.map((item) => ({
    date: new Date(item.date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
    lessons: item.lessons,
    quizzes: item.quizzes,
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`min-w-0 w-full ${className || ""}`}
    >
      <Card className="overflow-hidden w-full max-w-full">
        <CardHeader className="pb-3 sm:pb-6 px-3 sm:px-6">
          <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Lessons and quizzes you've created over time
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 overflow-hidden max-w-full">
          <div className="w-full max-w-full overflow-x-auto -mx-3 sm:-mx-6 px-3 sm:px-6 min-w-0">
            {chartData && chartData.length > 0 ? (
              <ChartContainer
                config={activityConfig}
                className="h-[250px] sm:h-[300px] w-full min-w-0"
              >
                <LineChart
                  data={chartData}
                  width={undefined}
                  height={undefined}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-muted"
                  />
                  <XAxis
                    dataKey="date"
                    className="text-[10px] sm:text-xs"
                    tick={{ fontSize: 10 }}
                  />
                  <YAxis
                    className="text-[10px] sm:text-xs"
                    tick={{ fontSize: 10 }}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Line
                    type="monotone"
                    dataKey="lessons"
                    stroke="var(--color-lessons)"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="quizzes"
                    stroke="var(--color-quizzes)"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ChartContainer>
            ) : (
              <div className="flex items-center justify-center h-[250px] sm:h-[300px]">
                <p className="text-xs sm:text-sm text-muted-foreground text-center px-4">
                  No activity data available
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// Attendance Chart - Simple Bar Chart
interface AttendanceChartProps {
  data: Array<{ name: string; value: number }>;
  title?: string;
  className?: string;
}

export function AttendanceChart({
  data,
  title = "Attendance Overview",
  className,
}: AttendanceChartProps) {
  const chartConfig = {
    value: {
      label: "Count",
      color: "hsl(217, 91%, 60%)",
    },
  } satisfies ChartConfig;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`min-w-0 w-full ${className || ""}`}
    >
      <Card className="overflow-hidden w-full max-w-full">
        <CardHeader className="pb-3 sm:pb-6 px-3 sm:px-6">
          <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 overflow-hidden max-w-full">
          <div className="w-full max-w-full overflow-x-auto -mx-3 sm:-mx-6 px-3 sm:px-6 min-w-0">
            {data && data.length > 0 ? (
              <ChartContainer
                config={chartConfig}
                className="h-[250px] sm:h-[300px] w-full min-w-0"
              >
                <BarChart data={data} width={undefined} height={undefined}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-muted"
                  />
                  <XAxis
                    dataKey="name"
                    className="text-[10px] sm:text-xs"
                    tick={{ fontSize: 10 }}
                  />
                  <YAxis
                    className="text-[10px] sm:text-xs"
                    tick={{ fontSize: 10 }}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar
                    dataKey="value"
                    fill="var(--color-value)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ChartContainer>
            ) : (
              <div className="flex items-center justify-center h-[250px] sm:h-[300px]">
                <p className="text-xs sm:text-sm text-muted-foreground text-center px-4">
                  No data available
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// Attendance Pie Chart
interface AttendancePieChartProps {
  data: Array<{ name: string; value: number }>;
  title?: string;
  className?: string;
}

export function AttendancePieChart({
  data,
  title = "Attendance Distribution",
  className,
}: AttendancePieChartProps) {
  const pieConfig = {
    present: {
      label: "Present",
      color: "hsl(142, 76%, 36%)",
    },
    absent: {
      label: "Absent",
      color: "hsl(0, 72%, 51%)",
    },
    late: {
      label: "Late",
      color: "hsl(38, 92%, 50%)",
    },
    excused: {
      label: "Excused",
      color: "hsl(217, 91%, 60%)",
    },
  } satisfies ChartConfig;

  const chartData = data.map((item) => ({
    name: item.name.toLowerCase(),
    value: item.value,
  }));

  const total = chartData.reduce((sum, item) => sum + item.value, 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`min-w-0 w-full ${className || ""}`}
    >
      <Card className="overflow-hidden w-full max-w-full">
        <CardHeader className="pb-3 sm:pb-6 px-3 sm:px-6">
          <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Total records: {total}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 overflow-hidden max-w-full">
          <div className="w-full max-w-full overflow-x-auto -mx-3 sm:-mx-6 px-3 sm:px-6 min-w-0">
            {chartData && chartData.length > 0 ? (
              <ChartContainer
                config={pieConfig}
                className="h-[250px] sm:h-[300px] w-full min-w-0"
              >
                <PieChart width={undefined} height={undefined}>
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={75}
                    label={({ name, percent }) =>
                      `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={`var(--color-${entry.name})`}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
            ) : (
              <div className="flex items-center justify-center h-[250px] sm:h-[300px]">
                <p className="text-xs sm:text-sm text-muted-foreground text-center px-4">
                  No data available
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// Simple Activity Chart - Bar Chart (for page.tsx usage)
interface SimpleActivityChartProps {
  data: Array<{ name: string; value: number }>;
  title?: string;
  className?: string;
}

export function SimpleActivityChart({
  data,
  title = "System Activity",
  className,
}: SimpleActivityChartProps) {
  const chartConfig = {
    value: {
      label: "Count",
      color: "hsl(217, 91%, 60%)",
    },
  } satisfies ChartConfig;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`min-w-0 w-full ${className || ""}`}
    >
      <Card className="overflow-hidden w-full max-w-full">
        <CardHeader className="pb-3 sm:pb-6 px-3 sm:px-6">
          <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 overflow-hidden max-w-full">
          <div className="w-full max-w-full overflow-x-auto -mx-3 sm:-mx-6 px-3 sm:px-6 min-w-0">
            {data && data.length > 0 ? (
              <ChartContainer
                config={chartConfig}
                className="h-[250px] sm:h-[300px] w-full min-w-0"
              >
                <BarChart data={data} width={undefined} height={undefined}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-muted"
                  />
                  <XAxis
                    dataKey="name"
                    className="text-[10px] sm:text-xs"
                    tick={{ fontSize: 10 }}
                  />
                  <YAxis
                    className="text-[10px] sm:text-xs"
                    tick={{ fontSize: 10 }}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar
                    dataKey="value"
                    fill="var(--color-value)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ChartContainer>
            ) : (
              <div className="flex items-center justify-center h-[250px] sm:h-[300px]">
                <p className="text-xs sm:text-sm text-muted-foreground text-center px-4">
                  No data available
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// Trend Chart - Line Chart
interface TrendChartProps {
  data: Array<{ name: string; value: number }>;
  title?: string;
  className?: string;
}

export function TrendChart({
  data,
  title = "Performance Trend",
  className,
}: TrendChartProps) {
  const chartConfig = {
    value: {
      label: "Value",
      color: "hsl(217, 91%, 60%)",
    },
  } satisfies ChartConfig;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`min-w-0 w-full ${className || ""}`}
    >
      <Card className="overflow-hidden w-full max-w-full">
        <CardHeader className="pb-3 sm:pb-6 px-3 sm:px-6">
          <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 overflow-hidden max-w-full">
          <div className="w-full max-w-full overflow-x-auto -mx-3 sm:-mx-6 px-3 sm:px-6 min-w-0">
            {data && data.length > 0 ? (
              <ChartContainer
                config={chartConfig}
                className="h-[250px] sm:h-[300px] w-full min-w-0"
              >
                <LineChart data={data} width={undefined} height={undefined}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-muted"
                  />
                  <XAxis
                    dataKey="name"
                    className="text-[10px] sm:text-xs"
                    tick={{ fontSize: 10 }}
                  />
                  <YAxis
                    className="text-[10px] sm:text-xs"
                    tick={{ fontSize: 10 }}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="var(--color-value)"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ChartContainer>
            ) : (
              <div className="flex items-center justify-center h-[250px] sm:h-[300px]">
                <p className="text-xs sm:text-sm text-muted-foreground text-center px-4">
                  No data available
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
