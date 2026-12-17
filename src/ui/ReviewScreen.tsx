import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { confidenceLabels, isHighConfWrong, type KnowledgePoint } from '../learning';
import type { OnlineAttempt } from '../online';
import type { Attempt, Confidence, ItemRole, Option } from '../practice';
import {
  buildReviewItems,
  getBookmarkedQuestions,
  getMistakeSummary,
  type ReviewItem,
  type ReviewQuestion,
} from '../study';
import { AnimatedReveal, BrandLockup, GlassButton, GlassCard, StatusChip, TopBar } from './components';
import { BookmarkIcon, ChevronIcon } from './Icons';
import {
  ReduceMotion,
  floatingNavClearance,
  glassShadow,
  knowledgeShortNames,
  palette,
  radius,
  space,
  tabularNums,
  touchMin,
  type,
  webGlassBlur,
} from './tokens';

export type ReviewTab = 'mistakes' | 'bookmarks' | 'all';
export type KpFilter = 'all' | KnowledgePoint;
export type ReviewPreset = {
  tab?: ReviewTab;
  kp?: KpFilter;
  onlyHighConfWrong?: boolean;
  nonce: number;
};

const options: Option[] = ['A', 'B', 'C', 'D'];
const kpList = Object.keys(knowledgeShortNames) as KnowledgePoint[];
const SEG_PAD = 4;

type DisplayEntry = ReviewQuestion & {
  key: string;
  selected_option?: Option;
  is_correct?: boolean;
  response_time_ms?: number;
  used_hint?: boolean;
  option_change_count?: number;
  confidence?: Confidence | null;
  item_role?: ItemRole;
  mastered?: boolean;
};

export function ReviewScreen({
  attempts,
  bookmarks,
  masteredIds,
  preset = null,
  onToggleBookmark,
  onStartDrill,
  onGoPractice,
}: {
  attempts: readonly (Attempt | OnlineAttempt)[];
  bookmarks: readonly string[];
  masteredIds: readonly string[];
  preset?: ReviewPreset | null;
  onToggleBookmark: (questionId: string) => void;
  onStartDrill: (items: ReviewQuestion[]) => void;
  onGoPractice: () => void;
}) {
  const reduceMotion = useContext(ReduceMotion);
  const [tab, setTab] = useState<ReviewTab>('mistakes');
  const [kpFilter, setKpFilter] = useState<KpFilter>('all');
  const [onlyReview, setOnlyReview] = useState(false);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [segWidth, setSegWidth] = useState(0);
  const thumbX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!preset) return;
    if (preset.tab) setTab(preset.tab);
    if (preset.kp !== undefined) setKpFilter(preset.kp);
    if (preset.onlyHighConfWrong !== undefined) setOnlyReview(preset.onlyHighConfWrong);
  }, [preset]);

  const items = useMemo(() => buildReviewItems(attempts), [attempts]);
  const mistakeSummary = useMemo(() => getMistakeSummary(items, masteredIds), [items, masteredIds]);
  const bookmarkedQuestions = useMemo(() => getBookmarkedQuestions(items, bookmarks), [items, bookmarks]);
  const highConfWrongCount = useMemo(
    () => mistakeSummary.allMistakes.filter(item => isHighConfWrong(item)).length,
    [mistakeSummary.allMistakes],
  );

  const tabs: { id: ReviewTab; label: string }[] = [
    { id: 'mistakes', label: `错题 (${mistakeSummary.allMistakes.length})` },
    { id: 'bookmarks', label: `收藏 (${bookmarkedQuestions.length})` },
    { id: 'all', label: `全部 (${items.length})` },
  ];
  const activeTabIdx = tabs.findIndex(item => item.id === tab);
  const eachSegW = segWidth > 0 ? segWidth / tabs.length : 0;

  useEffect(() => {
    if (eachSegW <= 0) return;
    const target = activeTabIdx * eachSegW;
    if (reduceMotion) {
      thumbX.setValue(target);
      return;
    }
    Animated.spring(thumbX, {
      toValue: target,
      speed: 28,
      bounciness: 4,
      isInteraction: false,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [activeTabIdx, eachSegW, reduceMotion, thumbX]);

  const rawEntries: DisplayEntry[] = useMemo(() => {
    if (tab === 'mistakes') return mistakeSummary.allMistakes;
    if (tab === 'bookmarks') {
      const latestByQ = new Map<string, ReviewItem>();
      for (const item of items) {
        if (!latestByQ.has(item.question_id)) latestByQ.set(item.question_id, item);
      }
      return bookmarkedQuestions.map(q => {
        const latest = latestByQ.get(q.question_id);
        return {
          ...q,
          key: `bookmark:${q.question_id}`,
          selected_option: latest?.selected_option,
          is_correct: latest?.is_correct,
          response_time_ms: latest?.response_time_ms,
          used_hint: latest?.used_hint,
          option_change_count: latest?.option_change_count,
          confidence: latest?.confidence ?? null,
          item_role: latest?.item_role ?? 'base',
        };
      });
    }
    return items;
  }, [tab, mistakeSummary.allMistakes, bookmarkedQuestions, items]);

  const filtered = useMemo(
    () => rawEntries.filter(entry => {
      if (onlyReview && !(entry.confidence === 'sure' && entry.is_correct === false)) return false;
      if (kpFilter !== 'all' && entry.knowledge_point !== kpFilter) return false;
      return true;
    }),
    [rawEntries, kpFilter, onlyReview],
  );

  const pendingMistakes = mistakeSummary.pendingMistakes;
  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.column}>
        <TopBar
          left={<BrandLockup />}
          right={
            mistakeSummary.masteredCount > 0 ? (
              <StatusChip label={`已攻克 ${mistakeSummary.masteredCount}`} tone="success" />
            ) : null
          }
          title="错题本"
          subtitle={`已记录 ${items.length} 次作答 · 待攻克 ${pendingMistakes.length} 题`}
        />

        <View
          accessibilityRole="tablist"
          style={styles.segmentRow}
          onLayout={event => {
            const next = Math.max(0, event.nativeEvent.layout.width - SEG_PAD * 2 - 2);
            if (Math.abs(next - segWidth) > 0.5) {
              setSegWidth(next);
              thumbX.setValue((next / tabs.length) * activeTabIdx);
            }
          }}
        >
          {eachSegW > 0 ? (
            <Animated.View aria-hidden style={[styles.segmentThumb, { width: eachSegW, transform: [{ translateX: thumbX }] }]} />
          ) : null}
          {tabs.map(item => {
            const active = tab === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="tab"
                aria-selected={active}
                onPress={() => setTab(item.id)}
                android_ripple={{ color: palette.rippleTonal }}
                style={({ pressed }) => [styles.segmentBtn, pressed && styles.pressed]}
              >
                <Text numberOfLines={1} style={[styles.segmentLabel, active && styles.segmentLabelActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRail}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setKpFilter('all');
              setOnlyReview(false);
            }}
            style={({ pressed }) => [
              styles.filterChip,
              kpFilter === 'all' && !onlyReview && styles.filterChipActive,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.filterText, kpFilter === 'all' && !onlyReview && styles.filterTextActive]}>全部</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => setOnlyReview(current => !current)}
            style={({ pressed }) => [
              styles.filterChip,
              onlyReview && styles.filterChipReview,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.filterText, onlyReview && styles.filterTextReview]}>
              值得复查{highConfWrongCount > 0 ? ` · ${highConfWrongCount}` : ''}
            </Text>
          </Pressable>

          {kpList.map(id => {
            const active = kpFilter === id;
            return (
              <Pressable
                key={id}
                accessibilityRole="button"
                onPress={() => setKpFilter(current => (current === id ? 'all' : id))}
                style={({ pressed }) => [
                  styles.filterChip,
                  active && styles.filterChipActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {knowledgeShortNames[id]}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {tab === 'mistakes' && pendingMistakes.length > 0 ? (
          <View style={styles.drillStrip}>
            <View style={styles.drillStripCopy}>
              <Text style={styles.drillStripTitle}>待攻克 {pendingMistakes.length} 道错题</Text>
              <Text style={type.caption}>本地巩固，不计入正式采集记录</Text>
            </View>
            <GlassButton compact label="专项重练" onPress={() => onStartDrill(pendingMistakes)} />
          </View>
        ) : null}

        {tab === 'bookmarks' && bookmarkedQuestions.length > 0 ? (
          <View style={styles.drillStrip}>
            <View style={styles.drillStripCopy}>
              <Text style={styles.drillStripTitle}>已收藏 {bookmarkedQuestions.length} 道重点题</Text>
              <Text style={type.caption}>含主动收藏与建议巩固题</Text>
            </View>
            <GlassButton compact variant="tonal" label="重练收藏" onPress={() => onStartDrill(bookmarkedQuestions)} />
          </View>
        ) : null}

        {filtered.length === 0 ? (
          <GlassCard variant="elevated" style={styles.emptyCard}>
            <Text style={type.subtitle}>
              {onlyReview
                ? '当前没有“值得复查”的题目'
                : tab === 'mistakes'
                  ? '当前筛选下没有错题'
                  : tab === 'bookmarks'
                    ? '还没有收藏的题目'
                    : '还没有作答记录'}
            </Text>
            <Text style={styles.helperText}>
              {onlyReview
                ? '“很有把握”但答错的题目会自动汇总在此，方便优先复查。'
                : tab === 'mistakes'
                  ? '保持当前节奏！答错的题目会自动汇总到这里，方便反复巩固。'
                  : tab === 'bookmarks'
                    ? '在答题解析页或记录中点击书签图标，即可把重点或低信心题收进收藏夹。'
                    : '完成第 1 道概率基础练习题后，这里会保存每道题的选项与完整解析。'}
            </Text>
            {items.length === 0 ? <GlassButton label="去练习" onPress={onGoPractice} /> : null}
          </GlassCard>
        ) : (
          <View style={styles.list}>
            {filtered.map(entry => {
              const expanded = expandedKey === entry.key;
              const bookmarked = bookmarkSet.has(entry.question_id);
              const highConfWrong = entry.confidence === 'sure' && entry.is_correct === false;
              const statusChip =
                tab === 'mistakes'
                  ? entry.mastered
                    ? { label: '已攻克', tone: 'success' as const }
                    : { label: '待攻克', tone: 'warning' as const }
                  : entry.is_correct === undefined
                    ? null
                    : entry.is_correct
                      ? { label: '答对', tone: 'success' as const }
                      : { label: '答错', tone: 'error' as const };
              const roleLabel = entry.item_role === 'variant' ? '变式' : entry.item_role === 'probe' ? '探针' : '';

              return (
                <GlassCard key={entry.key} variant="elevated" style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <View style={styles.itemBadges}>
                      <Text style={styles.itemMetaText}>
                        {knowledgeShortNames[entry.knowledge_point]} · {entry.difficulty_level === 1 ? '基础' : '进阶'}
                        {roleLabel ? ` · ${roleLabel}` : ''}
                      </Text>
                      {highConfWrong ? <StatusChip label="值得复查" tone="review" /> : null}
                      {statusChip ? <StatusChip label={statusChip.label} tone={statusChip.tone} /> : null}
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={bookmarked ? '取消收藏' : '收藏本题'}
                      onPress={() => onToggleBookmark(entry.question_id)}
                      android_ripple={{ color: palette.rippleTonal, borderless: true }}
                      style={({ pressed }) => [styles.bookmarkBtn, pressed && styles.pressed]}
                    >
                      <BookmarkIcon color={bookmarked ? palette.primary : palette.inkMuted} filled={bookmarked} />
                    </Pressable>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    aria-expanded={expanded}
                    onPress={() => setExpandedKey(current => (current === entry.key ? null : entry.key))}
                    style={({ pressed }) => [styles.itemPress, pressed && styles.pressed]}
                  >
                    <Text style={styles.stem}>{entry.stem}</Text>
                    <View style={styles.metaRow}>
                      <Text style={[styles.metaText, tabularNums]}>
                        {entry.selected_option
                          ? `选 ${entry.selected_option} / 答 ${entry.correct_option}`
                          : `答案 ${entry.correct_option}`}
                        {entry.confidence ? ` · ${confidenceLabels[entry.confidence]}` : ''}
                        {entry.response_time_ms !== undefined
                          ? ` · ${(entry.response_time_ms / 1000).toFixed(1)}s`
                          : ''}
                      </Text>
                      <View style={styles.expandRow}>
                        <Text style={styles.expandText}>{expanded ? '收起' : '解析'}</Text>
                        <ChevronIcon color={palette.primary} size={13} direction={expanded ? 'up' : 'down'} />
                      </View>
                    </View>
                  </Pressable>

                  {expanded ? (
                    <AnimatedReveal style={styles.detailBox}>
                      <View style={styles.optionList}>
                        {options.map(opt => {
                          const isCorrect = opt === entry.correct_option;
                          const isWrongSelected = entry.selected_option === opt && !isCorrect;
                          return (
                            <View
                              key={opt}
                              style={[
                                styles.optionRow,
                                isCorrect && styles.optionRowCorrect,
                                isWrongSelected && styles.optionRowWrong,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.optionLetter,
                                  isCorrect && styles.optionLetterCorrect,
                                  isWrongSelected && styles.optionLetterWrong,
                                ]}
                              >
                                {opt}
                              </Text>
                              <Text style={styles.optionText}>{entry.options[opt]}</Text>
                            </View>
                          );
                        })}
                      </View>

                      <View style={styles.explanationBlock}>
                        <Text style={styles.explanationTitle}>解析</Text>
                        <Text style={type.body}>{entry.explanation}</Text>
                      </View>
                    </AnimatedReveal>
                  ) : null}
                </GlassCard>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: floatingNavClearance,
  },
  column: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: 14,
  },
  segmentRow: {
    flexDirection: 'row',
    padding: SEG_PAD,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.56)',
    borderWidth: 1,
    borderColor: palette.glassRim,
    ...webGlassBlur(18, 170),
    ...glassShadow,
  },
  segmentThumb: {
    position: 'absolute',
    left: SEG_PAD,
    top: SEG_PAD,
    bottom: SEG_PAD,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1,
    borderColor: palette.glassRimTop,
    boxShadow: '0px 3px 10px rgba(8, 99, 86, 0.12)',
  },
  segmentBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    zIndex: 1,
  },
  segmentLabel: {
    color: palette.inkSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  segmentLabelActive: {
    color: palette.primary,
    fontWeight: '800',
  },
  filterRail: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    minHeight: 36,
    paddingHorizontal: 13,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.62)',
    borderWidth: 1,
    borderColor: palette.glassRim,
    justifyContent: 'center',
    ...webGlassBlur(14, 155),
  },
  filterChipActive: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  filterChipReview: {
    backgroundColor: palette.reviewContainer,
    borderColor: palette.reviewBorder,
  },
  filterText: {
    color: palette.inkSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  filterTextActive: {
    color: palette.onPrimary,
  },
  filterTextReview: {
    color: palette.review,
  },
  drillStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.xl,
    backgroundColor: 'rgba(255, 255, 255, 0.68)',
    borderWidth: 1,
    borderColor: palette.glassRim,
    ...webGlassBlur(18, 170),
    ...glassShadow,
  },
  drillStripCopy: {
    flex: 1,
    gap: 2,
  },
  drillStripTitle: {
    color: palette.ink,
    fontSize: 14,
    fontWeight: '800',
  },
  helperText: {
    color: palette.inkSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  emptyCard: {
    padding: 24,
    gap: 12,
    borderRadius: radius.xl,
  },
  list: {
    gap: 12,
  },
  itemCard: {
    padding: 16,
    gap: 10,
    borderRadius: radius.xl,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  itemBadges: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  itemMetaText: {
    color: palette.inkSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  bookmarkBtn: {
    width: touchMin,
    height: touchMin,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -10,
    marginVertical: -10,
  },
  itemPress: {
    gap: 10,
  },
  stem: {
    color: palette.ink,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  metaText: {
    color: palette.inkMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  expandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  expandText: {
    color: palette.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  detailBox: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
    gap: 12,
  },
  optionList: {
    gap: 6,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.56)',
    borderWidth: 1,
    borderColor: palette.borderSubtle,
  },
  optionRowCorrect: {
    backgroundColor: palette.successContainer,
    borderColor: palette.successBorder,
  },
  optionRowWrong: {
    backgroundColor: palette.errorContainer,
    borderColor: palette.errorBorder,
  },
  optionLetter: {
    color: palette.inkSecondary,
    fontSize: 13,
    fontWeight: '800',
    minWidth: 18,
  },
  optionLetterCorrect: {
    color: palette.success,
  },
  optionLetterWrong: {
    color: palette.error,
  },
  optionText: {
    flex: 1,
    color: palette.ink,
    fontSize: 14,
    lineHeight: 21,
  },
  explanationBlock: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
    gap: 4,
  },
  explanationTitle: {
    color: palette.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.85,
  },
});
