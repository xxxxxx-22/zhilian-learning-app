import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formulaGuideList } from '../formulas';
import type { KnowledgePoint } from '../learning';
import { AnimatedReveal, GlassCard, NavPill, StatusChip, TopBar } from './components';
import { palette, radius, space, touchMin, type } from './tokens';

export function FormulaAccordionList({ defaultOpenFirst = false }: { defaultOpenFirst?: boolean }) {
  const [openId, setOpenId] = useState<KnowledgePoint | null>(
    defaultOpenFirst ? formulaGuideList[0].id : null,
  );

  return (
    <View style={styles.list}>
      {formulaGuideList.map(guide => {
        const expanded = openId === guide.id;
        return (
          <GlassCard key={guide.id} variant="elevated" style={styles.card}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${guide.name}，${expanded ? '收起' : '展开'}`}
              aria-expanded={expanded}
              onPress={() => setOpenId(current => (current === guide.id ? null : guide.id))}
              android_ripple={{ color: palette.rippleTonal }}
              style={({ pressed }) => [styles.headerPress, pressed && styles.pressed]}
            >
              <View style={styles.headerCopy}>
                <View style={styles.headerTitleRow}>
                  <Text style={type.subtitle}>{guide.name}</Text>
                  <StatusChip label={`${guide.formulas.length} 条公式`} tone="primary" />
                </View>
                <Text numberOfLines={expanded ? undefined : 2} style={styles.summary}>
                  {guide.summary}
                </Text>
              </View>
              <Text style={styles.chevron}>{expanded ? '收起 ▴' : '展开 ▾'}</Text>
            </Pressable>

            {expanded ? (
              <AnimatedReveal style={styles.body}>
                <View style={styles.formulaList}>
                  {guide.formulas.map(entry => (
                    <View key={entry.label} style={styles.formulaBox}>
                      <Text style={styles.formulaLabel}>{entry.label}</Text>
                      <Text style={styles.formulaExpr}>{entry.expr}</Text>
                      <Text style={styles.formulaNote}>{entry.note}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.pitfallBox}>
                  <StatusChip label="常见易错点" tone="warning" />
                  {guide.pitfalls.map(item => (
                    <Text key={item} style={styles.pitfallText}>
                      · {item}
                    </Text>
                  ))}
                </View>

                <View style={styles.exampleBox}>
                  <StatusChip label="例题速览" tone="info" />
                  <Text style={styles.examplePrompt}>{guide.example.prompt}</Text>
                  <Text style={styles.exampleSolution}>{guide.example.solution}</Text>
                </View>
              </AnimatedReveal>
            ) : null}
          </GlassCard>
        );
      })}
    </View>
  );
}

export function FormulaScreen({ onBack }: { onBack: () => void }) {
  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <View style={styles.column}>
        <TopBar
          left={<NavPill label="‹ 返回" onPress={onBack} accessibilityLabel="返回上一页" />}
          title="公式与易错点速查"
          subtitle="覆盖概率基础 4 大核心考点，随时查公式与典型陷阱"
        />
        <FormulaAccordionList defaultOpenFirst />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.xxl,
  },
  column: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: space.lg,
  },
  list: {
    gap: space.md,
  },
  card: {
    padding: 0,
    overflow: 'hidden',
  },
  headerPress: {
    minHeight: touchMin,
    padding: space.lg,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: space.md,
  },
  headerCopy: {
    flex: 1,
    gap: 6,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  summary: {
    color: palette.inkSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  chevron: {
    color: palette.primary,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '700',
    paddingTop: 2,
  },
  body: {
    paddingHorizontal: space.lg,
    paddingBottom: space.lg,
    gap: space.md,
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
    paddingTop: space.md,
  },
  formulaList: {
    gap: space.sm,
  },
  formulaBox: {
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: palette.surfaceTonal,
    borderWidth: 1,
    borderColor: palette.borderSubtle,
    gap: 4,
  },
  formulaLabel: {
    color: palette.primary,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },
  formulaExpr: {
    color: palette.ink,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '800',
  },
  formulaNote: {
    color: palette.inkSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  pitfallBox: {
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: palette.warningContainer,
    borderWidth: 1,
    borderColor: palette.warningBorder,
    gap: 6,
  },
  pitfallText: {
    color: palette.ink,
    fontSize: 13,
    lineHeight: 20,
  },
  exampleBox: {
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: palette.infoContainer,
    borderWidth: 1,
    borderColor: palette.infoBorder,
    gap: 6,
  },
  examplePrompt: {
    color: palette.ink,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
  },
  exampleSolution: {
    color: palette.inkSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  pressed: {
    opacity: 0.86,
  },
});
