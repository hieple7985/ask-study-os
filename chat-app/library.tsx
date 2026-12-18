import { createLibrary, defineComponent } from "@openuidev/react-lang";
import React, { createContext } from "react";
import { Linking, Pressable, Text as RNText, StyleSheet, View } from "react-native";
import Svg, { Circle, G, Line, Path, Polyline, Rect, Text as SVGText } from "react-native-svg";
import { z } from "zod";

// ─── Shared chart constants ───────────────────────────────────────────────────

const CHART_W = 320;
const CHART_H = 196;
const TOP_PAD = 16; // room above the plot so value labels of the tallest bar are not clipped
const AXIS_L = 32;
const AXIS_B = 28;
const PLOT_W = CHART_W - AXIS_L;
const PLOT_H = CHART_H - AXIS_B - TOP_PAD;


const DataPointSchema = z.object({
  label: z.string().describe("X-axis or slice label"),
  value: z.number().describe("Numeric value"),
});

export const AskContext = createContext<(q: string) => void>(() => {});

const TONE = { good: "#16a34a", warn: "#d97706", bad: "#dc2626", neutral: "#2563eb" } as const;
const STATUS: Record<string, string> = { overdue: "#dc2626", today: "#d97706", soon: "#2563eb", done: "#9ca3af" };

// ─── Text ────────────────────────────────────────────────────────────────────

const TextComponent = defineComponent({
  name: "Text",
  description: "Renders a line of text. Use variant to control emphasis.",
  props: z.object({
    content: z.string().describe("The text to display"),
    variant: z.enum(["body", "heading", "caption"]).optional().describe("Visual style of the text"),
  }),
  component: ({ props }) => {
    const { content, variant = "body" } = props;
    const style =
      variant === "heading"
        ? styles.textHeading
        : variant === "caption"
          ? styles.textCaption
          : styles.textBody;
    return <RNText style={style}>{content}</RNText>;
  },
});

// ─── BarChart ─────────────────────────────────────────────────────────────────

const BarChartComponent = defineComponent({
  name: "BarChart",
  description: "Renders a vertical bar chart for comparing discrete values across categories.",
  props: z.object({
    data: z.array(DataPointSchema).describe("Array of { label, value } data points"),
    title: z.string().optional().describe("Chart title displayed above the bars"),
    color: z
      .string()
      .optional()
      .describe('Hex color for bars, e.g. "#6366f1". Defaults to indigo.'),
  }),
  component: ({ props }) => {
    const { data, title, color = "#6366f1" } = props;
    const validData = (data ?? []).filter(
      (d) => d != null && d.value != null && !isNaN(Number(d.value)),
    );
    if (validData.length === 0) return null;

    const max = Math.max(...validData.map((d) => Number(d.value)));
    const barW = PLOT_W / validData.length;
    const pad = barW * 0.2;

    return (
      <View style={styles.chartContainer}>
        {title ? <RNText style={styles.chartTitle}>{title}</RNText> : null}
        <Svg width={CHART_W} height={CHART_H}>
          <G transform={`translate(0,${TOP_PAD})`}>
          <Line x1={AXIS_L} y1={0} x2={AXIS_L} y2={PLOT_H} stroke="#e5e7eb" strokeWidth={1} />
          <Line x1={AXIS_L} y1={PLOT_H} x2={CHART_W} y2={PLOT_H} stroke="#e5e7eb" strokeWidth={1} />
          {validData.map((d, i) => {
            const v = Number(d.value);
            const barH = max > 0 ? (v / max) * PLOT_H : 0;
            const x = AXIS_L + i * barW + pad;
            const y = PLOT_H - barH;
            const w = barW - pad * 2;
            const midX = AXIS_L + i * barW + barW / 2;
            return (
              <G key={i}>
                <Rect x={x} y={y} width={w} height={barH} fill={color} rx={3} />
                <SVGText x={midX} y={PLOT_H + 18} fontSize={9} fill="#6b7280" textAnchor="middle">
                  {d.label}
                </SVGText>
                <SVGText x={midX} y={y - 3} fontSize={9} fill="#374151" textAnchor="middle">
                  {v}
                </SVGText>
              </G>
            );
          })}
          </G>
        </Svg>
      </View>
    );
  },
});

// ─── LineChart ────────────────────────────────────────────────────────────────

const LineChartComponent = defineComponent({
  name: "LineChart",
  description: "Renders a line chart to visualise trends across an ordered sequence of values.",
  props: z.object({
    data: z.array(DataPointSchema).describe("Ordered array of { label, value } data points"),
    title: z.string().optional().describe("Chart title"),
    color: z
      .string()
      .optional()
      .describe('Hex color for the line, e.g. "#10b981". Defaults to emerald.'),
  }),
  component: ({ props }) => {
    const { data, title, color = "#10b981" } = props;
    const validData = (data ?? []).filter(
      (d) => d != null && d.value != null && !isNaN(Number(d.value)),
    );
    if (validData.length === 0) return null;

    const max = Math.max(...validData.map((d) => Number(d.value)));
    const min = Math.min(...validData.map((d) => Number(d.value)));
    const range = max - min || 1;
    const xStep = validData.length > 1 ? PLOT_W / (validData.length - 1) : 0;

    const points = validData.map((d, i) => ({
      x: AXIS_L + i * xStep,
      y: PLOT_H - ((Number(d.value) - min) / range) * PLOT_H,
      label: d.label,
    }));

    const polylineStr = points.map((p) => `${p.x},${p.y}`).join(" ");

    return (
      <View style={styles.chartContainer}>
        {title ? <RNText style={styles.chartTitle}>{title}</RNText> : null}
        <Svg width={CHART_W} height={CHART_H}>
          <G transform={`translate(0,${TOP_PAD})`}>
          <Line x1={AXIS_L} y1={0} x2={AXIS_L} y2={PLOT_H} stroke="#e5e7eb" strokeWidth={1} />
          <Line x1={AXIS_L} y1={PLOT_H} x2={CHART_W} y2={PLOT_H} stroke="#e5e7eb" strokeWidth={1} />
          <Polyline
            points={polylineStr}
            fill="none"
            stroke={color}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {points.map((p, i) => (
            <G key={i}>
              <Circle cx={p.x} cy={p.y} r={3} fill={color} />
              <SVGText x={p.x} y={PLOT_H + 18} fontSize={9} fill="#6b7280" textAnchor="middle">
                {p.label}
              </SVGText>
            </G>
          ))}
          </G>
        </Svg>
      </View>
    );
  },
});


// ─── Card ────────────────────────────────────────────────────────────────────

const StatTileComponent = defineComponent({
  name: "StatTile",
  description: "A big number with a label, for one key figure (GPA, count of overdue tasks, attendance rate).",
  props: z.object({
    label: z.string().describe("What the number is"),
    value: z.string().describe("The number or short value, already formatted, e.g. \"8.3\" or \"3 overdue\""),
    caption: z.string().optional().describe("Small secondary line"),
    tone: z.enum(["good", "warn", "bad", "neutral"]).optional().describe("Colour cue: good green, warn amber, bad red"),
  }),
  component: ({ props }) => {
    const { label, value, caption, tone = "neutral" } = props;
    return (
      <View style={[styles.tile, { borderLeftColor: TONE[tone] }]}>
        <RNText style={styles.tileLabel}>{label}</RNText>
        <RNText style={[styles.tileValue, { color: TONE[tone] }]}>{value}</RNText>
        {caption ? <RNText style={styles.textCaption}>{caption}</RNText> : null}
      </View>
    );
  },
});

const AgendaListComponent = defineComponent({
  name: "AgendaList",
  description: "A list of assignments, tasks or exams with due dates and status. Use for 'what is due', 'overdue work', 'exams this week'.",
  props: z.object({
    items: z
      .array(
        z.object({
          title: z.string().describe("Task or exam name"),
          subject: z.string().describe("Subject it belongs to"),
          due: z.string().describe("Due date text, e.g. \"Tue 17 Dec\""),
          status: z.enum(["overdue", "today", "soon", "done"]).describe("overdue | today | soon | done"),
        }),
      )
      .describe("Agenda rows, most urgent first"),
    title: z.string().optional().describe("List heading"),
  }),
  component: ({ props }) => {
    const { title, items } = props;
    const rows = (items ?? []).filter((r) => r && r.title);
    if (rows.length === 0) return null;
    return (
      <View style={styles.block}>
        {title ? <RNText style={styles.chartTitle}>{title}</RNText> : null}
        {rows.map((r, i) => (
          <View key={i} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: STATUS[r.status] ?? TONE.neutral }]} />
            <View style={styles.flex}>
              <RNText style={[styles.rowTitle, r.status === "done" && styles.done]}>{r.title}</RNText>
              <RNText style={styles.textCaption}>{r.subject}</RNText>
            </View>
            <RNText style={[styles.rowRight, { color: STATUS[r.status] ?? TONE.neutral }]}>{r.due}</RNText>
          </View>
        ))}
      </View>
    );
  },
});

const ClassListComponent = defineComponent({
  name: "ClassList",
  description: "A day's timetable: classes with time and room.",
  props: z.object({
    items: z
      .array(
        z.object({
          time: z.string().describe("Time range, e.g. \"08:00 - 09:30\""),
          subject: z.string().describe("Subject or class name"),
          room: z.string().optional().describe("Room or place"),
        }),
      )
      .describe("Classes in time order"),
    title: z.string().optional().describe("Heading, e.g. the day"),
  }),
  component: ({ props }) => {
    const { title, items } = props;
    const rows = (items ?? []).filter((r) => r && r.subject);
    if (rows.length === 0) return null;
    return (
      <View style={styles.block}>
        {title ? <RNText style={styles.chartTitle}>{title}</RNText> : null}
        {rows.map((r, i) => (
          <View key={i} style={styles.row}>
            <RNText style={styles.timeCol}>{r.time}</RNText>
            <View style={styles.flex}>
              <RNText style={styles.rowTitle}>{r.subject}</RNText>
              {r.room ? <RNText style={styles.textCaption}>{r.room}</RNText> : null}
            </View>
          </View>
        ))}
      </View>
    );
  },
});

const ConflictCardComponent = defineComponent({
  name: "ConflictCard",
  description: "Warns that two or more classes or events overlap, and offers a fix. Use only when overlaps really exist in the data.",
  props: z.object({
    day: z.string().describe("Day of the clash, e.g. \"Monday\""),
    message: z.string().describe("One sentence explaining the clash"),
    items: z
      .array(z.object({ title: z.string().describe("Event name"), time: z.string().describe("Time range") }))
      .describe("The events that overlap"),
    suggestion: z.string().optional().describe("A free slot or move that would fix it"),
  }),
  component: ({ props }) => {
    const { day, message, items, suggestion } = props;
    return (
      <View style={styles.conflict}>
        <RNText style={styles.conflictHead}>{"\u26A0 Clash on " + day}</RNText>
        <RNText style={styles.textBody}>{message}</RNText>
        {(items ?? []).map((r, i) => (
          <View key={i} style={styles.row}>
            <RNText style={styles.timeCol}>{r?.time}</RNText>
            <RNText style={[styles.rowTitle, styles.flex]}>{r?.title}</RNText>
          </View>
        ))}
        {suggestion ? <RNText style={styles.suggestion}>{suggestion}</RNText> : null}
      </View>
    );
  },
});

const FollowUpsComponent = defineComponent({
  name: "FollowUps",
  description: "Tappable follow-up questions the user may ask next. Put at most 3 at the end of the answer.",
  props: z.object({
    questions: z.array(z.string()).describe("Short follow-up questions, in the user's language"),
  }),
  component: ({ props }) => {
    const { questions } = props;
    return (
      <AskContext.Consumer>
        {(ask) => (
          <View style={styles.chips}>
            {(questions ?? []).slice(0, 3).map((q, i) => (
              <Pressable key={i} style={styles.chip} onPress={() => ask(q)} accessibilityRole="button">
                <RNText style={styles.chipText}>{q}</RNText>
              </Pressable>
            ))}
          </View>
        )}
      </AskContext.Consumer>
    );
  },
});

const ResourceListComponent = defineComponent({
  name: "ResourceList",
  description: "Tappable study links (web pages, videos). Use ONLY with links given in RESOURCES, never invent a URL.",
  props: z.object({
    items: z
      .array(
        z.object({
          title: z.string().describe("Link title, copied from RESOURCES"),
          source: z.string().describe("Where it is from, e.g. Web or YouTube"),
          url: z.string().describe("Full https link, copied from RESOURCES exactly"),
        }),
      )
      .describe("Study resources, at most 6"),
    title: z.string().optional().describe("Heading"),
  }),
  component: ({ props }) => {
    const { title, items } = props;
    const rows = (items ?? []).filter((r) => r && r.url && /^https?:\/\//.test(r.url));
    if (rows.length === 0) return null;
    return (
      <View style={styles.block}>
        {title ? <RNText style={styles.chartTitle}>{title}</RNText> : null}
        {rows.slice(0, 6).map((r, i) => (
          <Pressable key={i} style={styles.row} onPress={() => Linking.openURL(r.url)} accessibilityRole="link">
            <View style={[styles.dot, { backgroundColor: r.source === "YouTube" ? "#dc2626" : "#2563eb" }]} />
            <View style={styles.flex}>
              <RNText style={styles.linkTitle}>{r.title}</RNText>
              <RNText style={styles.textCaption}>{r.source}</RNText>
            </View>
          </Pressable>
        ))}
      </View>
    );
  },
});

const CardComponent = defineComponent({
  name: "Card",
  description: "A container card that holds a list of child components.",
  props: z.object({
    children: z
      .array(
        z.union([
          TextComponent.ref,
          StatTileComponent.ref,
          AgendaListComponent.ref,
          ClassListComponent.ref,
          ConflictCardComponent.ref,
          BarChartComponent.ref,
          LineChartComponent.ref,
          FollowUpsComponent.ref,
          ResourceListComponent.ref,
        ]),
      )
      .optional()
      .describe("Child components rendered inside the card"),
  }),
  component: ({ props, renderNode }) => {
    const { children } = props;
    return (
      <View style={styles.card}>
        <View style={styles.cardBody}>
          {Array.isArray(children)
            ? children.map((child, i) => <View key={i}>{renderNode(child)}</View>)
            : null}
        </View>
      </View>
    );
  },
});

// ─── Library ─────────────────────────────────────────────────────────────────

export const library = createLibrary({
  components: [
    TextComponent,
    StatTileComponent,
    AgendaListComponent,
    ClassListComponent,
    ConflictCardComponent,
    BarChartComponent,
    LineChartComponent,
    FollowUpsComponent,
    ResourceListComponent,
    CardComponent,
  ],
  root: "Card",
});

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  flex: { flex: 1 },
  block: { marginVertical: 6, gap: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  rowTitle: { fontSize: 15, color: "#111827", fontWeight: "500" },
  rowRight: { fontSize: 13, fontWeight: "600" },
  done: { textDecorationLine: "line-through", color: "#9ca3af" },
  timeCol: { width: 104, fontSize: 13, color: "#374151", fontVariant: ["tabular-nums"] },
  tile: { borderLeftWidth: 4, paddingLeft: 12, paddingVertical: 6, marginVertical: 4 },
  tileLabel: { fontSize: 13, color: "#6b7280" },
  tileValue: { fontSize: 30, fontWeight: "700" },
  conflict: { backgroundColor: "#fffbeb", borderColor: "#fcd34d", borderWidth: 1, borderRadius: 10, padding: 12, marginVertical: 6, gap: 4 },
  conflictHead: { fontSize: 15, fontWeight: "700", color: "#92400e" },
  suggestion: { fontSize: 14, color: "#065f46", marginTop: 4 },
  linkTitle: { fontSize: 15, color: "#1d4ed8", fontWeight: "500", textDecorationLine: "underline" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  chip: { borderColor: "#c7d2fe", borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: "#eef2ff" },
  chipText: { fontSize: 13, color: "#3730a3" },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    alignSelf: "stretch",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 10,
  },
  cardBody: {
    gap: 6,
    alignSelf: "stretch",
  },
  textHeading: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
  },
  textBody: {
    fontSize: 15,
    color: "#374151",
    lineHeight: 22,
  },
  textCaption: {
    fontSize: 12,
    color: "#9ca3af",
  },
  chartContainer: {
    alignSelf: "stretch",
    paddingVertical: 4,
  },
  chartTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 6,
  },
  pieRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  pieLegend: {
    flex: 1,
    gap: 6,
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    flex: 1,
    fontSize: 11,
    color: "#374151",
  },
  legendPct: {
    fontSize: 11,
    fontWeight: "600",
    color: "#111827",
  },
});
