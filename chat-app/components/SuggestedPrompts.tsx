import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface Prompt {
  label: string;
  text: string;
  icon: string;
}

const PROMPTS: Prompt[] = [
  { icon: "📝", label: "Due this week", text: "What is due this week?" },
  { icon: "⚠️", label: "Overdue", text: "Which tasks are overdue?" },
  { icon: "🔀", label: "Clashes", text: "Do I have any timetable clashes?" },
  { icon: "📅", label: "Monday", text: "What classes do I have on Monday?" },
  { icon: "📊", label: "Grades", text: "Show my grades and GPA." },
  { icon: "🎓", label: "Exams", text: "Any exams coming up?" },
  { icon: "🇻🇳", label: "Tiếng Việt", text: "Tuần này tôi có bài tập nào sắp đến hạn?" },
];

interface Props {
  onSelect: (text: string) => void;
}

export function SuggestedPrompts({ onSelect }: Props) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.heading}>Ask about your week (fake demo data)</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {PROMPTS.map((p) => (
          <TouchableOpacity
            key={p.text}
            style={styles.chip}
            onPress={() => onSelect(p.text)}
            activeOpacity={0.7}
          >
            <Text style={styles.chipIcon}>{p.icon}</Text>
            <Text style={styles.chipLabel}>{p.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingBottom: 8,
  },
  heading: {
    fontSize: 12,
    fontWeight: "600",
    color: "#9ca3af",
    letterSpacing: 0.4,
    textTransform: "uppercase",
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  row: {
    paddingHorizontal: 12,
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  chipIcon: {
    fontSize: 14,
  },
  chipLabel: {
    fontSize: 13,
    color: "#374151",
    fontWeight: "500",
  },
});
