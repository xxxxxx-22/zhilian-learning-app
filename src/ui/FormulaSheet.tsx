import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formulaGuideList } from '../formulas';
import type { KnowledgePoint } from '../learning';
import { AnimatedReveal, GlassCard, NavPill, TopBar } from './components';
import { ChevronIcon } from './Icons';
import { palette, radius, space, tabularNums, touchMin, type } from './tokens';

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
                  <Text style={styles.countMeta}>{guide.formulas.length} 条</Text>
                </View>
                <Text numberOfLines={expanded ? undefined : 2} style={styles.summary}>
                  {guide.summary}
                </Text>
              </View>
              <View style={styles.chevronWrap}>
                <ChevronIcon color={palette.primary} size={16} direction={expanded ? 'up' : 'down'} />
              </View>
            </Pressable>

            {expanded ? (
              <AnimatedReveal style={styles.body}>
                {guide.formulas.map((entry, idx) => (
                  <View key={entry.label} style={[styles.formulaRow, idx > 0 && styles.rowDivider]}>
                    <Text style={styles.formulaLabel}>{entry.label}</Text>
                    <Text style={[styles.formulaExpr, tabularNums]}>{entry.expr}</Text>
                    <Text style={styles.formulaNote}>{entry.note}</Text>
                  </View>
                ))}

                <View style={[styles.calloutRow, styles.rowDivider]}>
                  <Text style={styles.pitfallHeading}>常见易错点</Text>
                  {guide.pitfalls.map(item => (
                    <Text key={item} style={styles.calloutBody}>
                      · {item}
                    </Text>
                  ))}
                </View>

                <View style={[styles.calloutRow, styles.rowDivider]}>
                  <Text style={styles.exampleHeading}>例题速览</Text>
                  <Text style={styles.examplePrompt}>{guide.example.prompt}</Text>
                  <Text style={styles.calloutSub}>{guide.example.solution}</Text>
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
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.column}>
        <TopBar
          left={<NavPill back label="返回" onPress={onBack} accessibilityLabel="返回上一页" />}
          title="公式速查"
          subtitle="覆盖概率基础 4 大核心考点与典型易错点"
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
    paddingBottom: 40,
  },
  column: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: 16,
  },
  list: {
    gap: 12,
  },
  card: {
    padding: 0,
    gap: 0,
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  headerPress: {
    minHeight: touchMin,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerCopy: {
    flex: 1,
    gap: 4,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  countMeta: {
    color: palette.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  summary: {
    color: palette.inkSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  chevronWrap: {
    paddingTop: 4,
  },
  body: {
    paddingHorizontal: 18,
    paddingBottom: 18,
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
  },
  formulaRow: {
    paddingVertical: 14,
    gap: 4,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
  },
  formulaLabel: {
    color: palette.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  formulaExpr: {
    color: palette.ink,
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '800',
    letterSpacing: 0.2,
    paddingVertical: 2,
  },
  formulaNote: {
    color: palette.inkSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  calloutRow: {
    paddingTop: 14,
    paddingBottom: 4,
    gap: 6,
  },
  pitfallHeading: {
    color: palette.warning,
    fontSize: 12,
    fontWeight: '800',
  },
  exampleHeading: {
    color: palette.cerulean,
    fontSize: 12,
    fontWeight: '800',
  },
  calloutBody: {
    color: palette.ink,
    fontSize: 13,
    lineHeight: 20,
  },
  examplePrompt: {
    color: palette.ink,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
  },
  calloutSub: {
    color: palette.inkSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  pressed: {
    opacity: 0.86,
  },
});
