import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function ScoreChart({ data, unit, yMin, yMax, color, reversed }) {
  const domain = reversed
    ? [yMax, yMin]
    : yMin !== undefined
      ? [yMin, yMax]
      : [0, yMax ?? "auto"];

  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={340}>
        <LineChart data={data} margin={{ top: 10, right: 24, bottom: 4, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2c3040" />
          <XAxis
            dataKey="date"
            tickFormatter={(d) => new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
            stroke="#8b91a5"
            tickMargin={8}
          />
          <YAxis
            stroke="#8b91a5"
            label={{ value: unit, angle: -90, position: "insideLeft", offset: 8, fill: "#c6cbd8" }}
            domain={domain}
            reversed={reversed}
          />
          <Tooltip
            labelFormatter={(d) => new Date(`${d}T00:00:00`).toLocaleDateString()}
            formatter={(value) => [value, unit]}
            contentStyle={{ background: "#212065", border: "1px solid #2c3040", borderRadius: 8, color: "#B6CEF8" }}
          />
          <Line type="monotone" dataKey="score" stroke={color || "#4f8cff"} strokeWidth={2.5} dot={{ r: 3, fill: color || "#4f8cff" }} activeDot={{ r: 6 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
