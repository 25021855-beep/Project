"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export type ScorePoint = {
  label: string;
  total: number | null;
  listening: number | null;
  reading: number | null;
};

export type PartAccuracyPoint = {
  part: string;
  accuracy: number;
  correct: number;
  total: number;
};

export function ProgressCharts({
  scoreData,
  partData,
}: {
  scoreData: ScorePoint[];
  partData: PartAccuracyPoint[];
}) {
  const hasListening = scoreData.some((d) => d.listening !== null);
  const hasTotal = scoreData.some((d) => d.total !== null);
  const maxY = hasTotal ? 990 : 495;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {hasTotal
              ? "Tiến bộ điểm ước tính (10–990)"
              : "Tiến bộ điểm Reading ước tính (5–495)"}
          </CardTitle>
          <CardDescription>
            {hasTotal
              ? "Theo dõi xu hướng điểm Listening, Reading và Tổng điểm"
              : "Theo dõi xu hướng điểm Reading ước tính qua các bài đã nộp"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {scoreData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-muted-foreground">
              Hãy hoàn thành ít nhất 1 bài luyện tập để vẽ biểu đồ tiến bộ.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={scoreData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, maxY]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  {hasTotal && (
                    <Line
                      type="monotone"
                      dataKey="total"
                      name="Tổng (ước tính)"
                      stroke="#3730a3"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                      connectNulls
                    />
                  )}
                  {hasListening && (
                    <Line
                      type="monotone"
                      dataKey="listening"
                      name="Listening"
                      stroke="#0284c7"
                      strokeWidth={2}
                      connectNulls
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="reading"
                    name="Reading (ước tính)"
                    stroke="#059669"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                    connectNulls
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tỷ lệ đúng theo từng Part</CardTitle>
          <CardDescription>
            Tổng hợp toàn bộ câu trả lời trong lịch sử của bạn
          </CardDescription>
        </CardHeader>
        <CardContent>
          {partData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-muted-foreground">
              Chưa có dữ liệu trả lời theo Part.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={partData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="part" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(value) => [`${value}%`, "Độ chính xác"]}
                  />
                  <Bar
                    dataKey="accuracy"
                    name="Tỷ lệ đúng (%)"
                    fill="#4f46e5"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
