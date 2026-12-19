import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formulaGuideList, formulaGuides, type KnowledgeFormulaGuide } from '../formulas';
import type { KnowledgePoint } from '../learning';
import { AnimatedReveal, NavPill } from './components';
import { AlertIcon, ChevronIcon, TopicIcon } from './Icons';
import { palette, radius, space, tabularNums, touchMin, type } from './tokens';

function FormulaDetails({ guide }: { guide: KnowledgeFormulaGuide }) {
  return (
    <View style={styles.details}>
      <Text style={styles.description}>{guide.summary}</Text>
      {guide.formulas.map(entry => (
        <View key={entry.label} style={styles.formula}>
          <Text style={type.subtitle}>{entry.label}</Text>
          <Text selectable style={[styles.expression, tabularNums]}>{entry.expr}</Text>
          <Text style={styles.description}>{entry.note}</Text>
        </View>
      ))}
      <View style={styles.pitfalls}>
        <View style={styles.warningHeading}>
          <AlertIcon color={palette.warning} size={18} />
          <Text style={[type.subtitle, styles.warningText]}>易错点</Text>
        </View>
        {guide.pitfalls.map(item => (
          <View key={item} style={styles.bulletLine}>
            <Text style={styles.warningText}>•</Text>
            <Text style={styles.hint}>{item}</Text>
          </View>
        ))}
      </View>
      <View style={styles.example}>
        <Text style={styles.exampleLabel}>例题</Text>
        <Text style={type.subtitle}>{guide.example.prompt}</Text>
        <Text selectable style={styles.description}>{guide.example.solution}</Text>
      </View>
    </View>
  );
}

function FormulaSection({ guide, defaultOpen }: { guide: KnowledgeFormulaGuide; defaultOpen: boolean }) {
  // Keep earlier sections in place when another topic opens further down the page.
  const [expanded, setExpanded] = useState(defaultOpen);
  return (
    <View style={[styles.section, expanded && styles.sectionOpen]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={guide.name}
        aria-expanded={expanded}
        onPress={() => setExpanded(current => !current)}
        android_ripple={{ color: palette.rippleTonal }}
        style={({ pressed }) => [styles.sectionHeader, pressed && styles.pressed]}
      >
        <TopicIcon id={guide.id} size={34} />
        <View style={styles.sectionTitle}>
          <Text style={type.subtitle}>{guide.shortName}</Text>
          <Text style={type.caption}>{guide.formulas.length} 条公式 · {guide.pitfalls.length} 个易错点</Text>
        </View>
        <ChevronIcon color={palette.ink} size={18} direction={expanded ? 'up' : 'down'} />
      </Pressable>
      {expanded ? (
        <AnimatedReveal style={styles.sectionContent}>
          <FormulaDetails guide={guide} />
        </AnimatedReveal>
      ) : null}
    </View>
  );
}

export function FormulaAccordionList({ defaultOpenFirst = false }: { defaultOpenFirst?: boolean }) {
  return (
    <View style={styles.list}>
      {formulaGuideList.map((guide, index) => (
        <FormulaSection key={guide.id} guide={guide} defaultOpen={defaultOpenFirst && index === 0} />
      ))}
    </View>
  );
}

export function FormulaScreen({ onBack, initialTopic }: { onBack: () => void; initialTopic?: KnowledgePoint }) {
  const [topic, setTopic] = useState(initialTopic ?? formulaGuideList[0].id);
  const currentGuide = formulaGuides[topic];

  return (
    <View style={styles.screen}>
      <View style={styles.toolbar}>
        <NavPill back label="返回" onPress={onBack} accessibilityLabel="返回上一页" />
        <Text accessibilityRole="header" style={type.title}>公式速查</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View accessibilityRole="tablist" style={styles.selector}>
          {formulaGuideList.map(guide => {
            const selected = topic === guide.id;
            return (
              <Pressable
                key={guide.id}
                accessibilityRole="tab"
                accessibilityLabel={guide.shortName}
                aria-selected={selected}
                onPress={() => setTopic(guide.id)}
                android_ripple={{ color: palette.rippleTonal }}
                style={({ pressed }) => [
                  styles.topic,
                  selected && styles.selected,
                  pressed && styles.pressed,
                ]}
              >
                <TopicIcon id={guide.id} size={30} />
                <Text style={[styles.topicLabel, selected && styles.selectedText]}>{guide.shortName}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.headingRow}>
          <View style={styles.mark} />
          <Text accessibilityRole="header" aria-live="polite" style={styles.heading}>{currentGuide.name}</Text>
        </View>
        <FormulaDetails guide={currentGuide} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xl,
    paddingVertical: space.xs,
    borderBottomWidth: 1,
    borderColor: palette.borderSubtle,
  },
  scrollContent: {
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    paddingBottom: space.xxl,
  },
  selector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  topic: {
    flexBasis: '45%',
    flexGrow: 1,
    minHeight: 58,
    padding: space.sm,
    gap: space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: palette.border,
    borderRadius: radius.sm,
    backgroundColor: palette.surfaceOption,
  },
  topicLabel: {
    ...type.subtitle,
    flexShrink: 1,
    fontSize: 15,
  },
  selected: {
    borderColor: palette.primary,
    backgroundColor: palette.surfaceOptionSelected,
  },
  selectedText: { color: palette.primary },
  headingRow: {
    marginTop: space.xxl,
    marginBottom: space.sm,
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'center',
  },
  mark: { width: 5, height: 22, borderRadius: 3, backgroundColor: palette.accent },
  heading: { ...type.title, fontSize: 21, lineHeight: 30, flex: 1 },
  list: { gap: space.sm },
  section: {
    backgroundColor: palette.surfaceOption,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  sectionOpen: { borderColor: palette.primary },
  sectionHeader: {
    minHeight: touchMin,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radius.md,
  },
  sectionTitle: { flex: 1, gap: 2 },
  sectionContent: {
    paddingHorizontal: space.lg,
    paddingBottom: space.lg,
  },
  details: { gap: space.lg },
  description: {
    color: palette.inkSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
  formula: {
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
    paddingTop: space.lg,
    gap: 6,
  },
  expression: {
    color: palette.primary,
    fontSize: 18,
    lineHeight: 27,
    fontWeight: '700',
  },
  pitfalls: {
    backgroundColor: palette.warningContainer,
    borderRadius: radius.sm,
    padding: space.md,
    gap: space.sm,
  },
  warningHeading: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  warningText: { color: palette.warning },
  bulletLine: { flexDirection: 'row', gap: space.sm },
  hint: { flex: 1, color: palette.ink, fontSize: 14, lineHeight: 22 },
  example: { gap: space.sm },
  exampleLabel: { ...type.label, color: palette.primary },
  pressed: { opacity: 0.72 },
});
