import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { KnowledgePoint } from '../learning';
import type { Option } from '../practice';
import {
  buildReviewItems,
  getBookmarkedQuestions,
  getMistakeSummary,
  type ReviewItem,
  type ReviewQuestion,
} from '../study';
import type { OnlineAttempt } from '../online';
import type { Attempt } from '../practice';
import { AnimatedReveal, BrandLockup, GlassButton, GlassCard, StatusChip, TopBar } from './components';
import { BookmarkIcon } from './Icons';
import { knowledgeShortNames, palette, radius, space, tabularNums, touchMin, type } from './tokens';

type ReviewTab = 'mistakes' | 'bookmarks' | 'all';
type KpFilter = 'all' | KnowledgePoint;
const options: Option[] = ['A', 'B', 'C', 'D'];
const kpList = Object.keys(knowledgeShortNames) as KnowledgePoint[];

type DisplayEntry = ReviewQuestion & {
  key: string;
  selected_option?: Option;
  is_correct?: boolean;
  response_time_ms?: number;
  used_hint?: boolean;
  option_change_count?: number;
  mastered?: boolean;
};

export function ReviewScreen({
  attempts,
  bookmarks,
  masteredIds,
  onToggleBookmark,
  onStartDrill,
  onGoPractice,
}: {
  attempts: readonly (Attempt | OnlineAttempt)[];
  bookmarks: readonly string[];
  masteredIds: readonly string[];
  onToggleBookmark: (questionId: string) => void;
  onStartDrill: (items: ReviewQuestion[]) => void;
  onGoPractice: () => void;
}) {
  const [tab, setTab] = useState<ReviewTab>('mistakes');
  const [kpFilter, setKpFilter] = useState<KpFilter>('all');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const items = useMemo(() => buildReviewItems(attempts), [attempts]);
  const mistakeSummary = useMemo(() => getMistakeSummary(items, masteredIds), [items, masteredIds]);
  const bookmarkedQuestions = useMemo(() => getBookmarkedQuestions(items, bookmarks), [items, bookmarks]);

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
        };
      });
    }
    return items;
  }, [tab, mistakeSummary.allMistakes, bookmarkedQuestions, items]);

  const filtered = useMemo(
    () => (kpFilter === 'all' ? rawEntries : rawEntries.filter(entry => entry.knowledge_point === kpFilter)),
    [rawEntries, kpFilter],
  );

  const pendingMistakes = mistakeSummary.pendingMistakes;
  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <View style={styles.column}>
        <TopBar
          left={<BrandLockup />}
          right={
            mistakeSummary.masteredCount > 0 ? (
              <StatusChip label={`已攻克 ${mistakeSummary.masteredCount} 题`} tone="success" />
            ) : null
          }
          title="错题本与记录"
          subtitle={`已记录 ${items.length} 次作答 · 待攻克 ${pendingMistakes.length} 题`}
        />

        <View accessibilityRole="tablist" style={styles.segmentRow}>
          {[
            { id: 'mistakes' as const, label: `错题本 (${mistakeSummary.allMistakes.length})` },
            { id: 'bookmarks' as const, label: `收藏夹 (${bookmarkedQuestions.length})` },
            { id: 'all' as const, label: `全部 (${items.length})` },
          ].map(item => {
            const active = tab === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="tab"
                aria-selected={active}
                onPress={() => setTab(item.id)}
                android_ripple={{ color: palette.rippleTonal }}
                style={({ pressed }) => [
                  styles.segmentBtn,
                  active && styles.segmentBtnActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text numberOfLines={1} style={[styles.segmentLabel, active && styles.segmentLabelActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.filterRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setKpFilter('all')}
            style={({ pressed }) => [
              styles.filterChip,
              kpFilter === 'all' && styles.filterChipActive,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.filterText, kpFilter === 'all' && styles.filterTextActive]}>全部</Text>
          </Pressable>
          {kpList.map(id => {
            const active = kpFilter === id;
            return (
              <Pressable
                key={id}
                accessibilityRole="button"
                onPress={() => setKpFilter(id)}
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
        </View>

        {tab === 'mistakes' && pendingMistakes.length > 0 ? (
          <GlassCard variant="glass" style={styles.drillBanner}>
            <View style={styles.drillBannerCopy}>
              <Text style={type.subtitle}>错题专项巩固</Text>
              <Text style={styles.helperText}>
                还有 {pendingMistakes.length} 道错题待攻克。重练为本地巩固练习，不计入正式采集记录。
              </Text>
            </View>
            <GlassButton
              label={`开始错题重练（${pendingMistakes.length} 题）`}
              onPress={() => onStartDrill(pendingMistakes)}
            />
          </GlassCard>
        ) : null}

        {tab === 'bookmarks' && bookmarkedQuestions.length > 0 ? (
          <GlassButton
            label={`重练收藏题（${bookmarkedQuestions.length} 题）`}
            variant="tonal"
            onPress={() => onStartDrill(bookmarkedQuestions)}
          />
        ) : null}

        {filtered.length === 0 ? (
          <GlassCard variant="elevated" style={styles.emptyCard}>
            <Text style={type.subtitle}>
              {tab === 'mistakes'
                ? '当前筛选下没有错题'
                : tab === 'bookmarks'
                  ? '还没有收藏的题目'
                  : '还没有作答记录'}
            </Text>
            <Text style={styles.helperText}>
              {tab === 'mistakes'
                ? '保持当前节奏！答错的题目会自动汇总到这里，方便反复巩固。'
                : tab === 'bookmarks'
                  ? '在答题解析页或全部记录中点击书签图标，即可把重点题收进收藏夹。'
                  : '完成第 1 道概率基础练习题后，这里会保存每道题的选项与完整解析。'}
            </Text>
            {items.length === 0 ? (
              <GlassButton label="去练习" onPress={onGoPractice} />
            ) : null}
          </GlassCard>
        ) : (
          <View style={styles.list}>
            {filtered.map(entry => {
              const expanded = expandedKey === entry.key;
              const bookmarked = bookmarkSet.has(entry.question_id);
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

              return (
                <GlassCard key={entry.key} variant="elevated" style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <View style={styles.itemBadges}>
                      <StatusChip label={knowledgeShortNames[entry.knowledge_point]} tone="primary" />
                      <StatusChip label={entry.difficulty_level === 1 ? '基础' : '进阶'} tone="neutral" />
                      {statusChip ? <StatusChip label={statusChip.label} tone={statusChip.tone} /> : null}
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={bookmarked ? '取消收藏' : '收藏本题'}
                      onPress={() => onToggleBookmark(entry.question_id)}
                      android_ripple={{ color: palette.rippleTonal, borderless: true }}
                      style={({ pressed }) => [styles.bookmarkBtn, pressed && styles.pressed]}
                    >
                      <BookmarkIcon
                        color={bookmarked ? palette.primary : palette.inkMuted}
                        filled={bookmarked}
                      />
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
                          ? `你的选择 ${entry.selected_option} · 正确答案 ${entry.correct_option}`
                          : `正确答案 ${entry.correct_option}`}
                        {entry.response_time_ms !== undefined
                          ? ` · ${(entry.response_time_ms / 1000).toFixed(1)} 秒`
                          : ''}
                      </Text>
                      <Text style={styles.expandText}>{expanded ? '收起解析 ▴' : '查看解析 ▾'}</Text>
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

                      <View style={styles.explanationBox}>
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
    paddingBottom: space.xxl,
  },
  column: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: space.md,
  },
  segmentRow: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.lg,
    backgroundColor: palette.surfaceTonal,
    borderWidth: 1,
    borderColor: palette.borderSubtle,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: touchMin,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    overflow: 'hidden',
  },
  segmentBtnActive: {
    backgroundColor: palette.surfaceElevated,
    borderWidth: 1,
    borderColor: palette.borderSubtle,
  },
  segmentLabel: {
    color: palette.inkSecondary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  segmentLabelActive: {
    color: palette.primary,
    fontWeight: '800',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  filterChip: {
    minHeight: 38,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: '#F5FCFA',
    borderWidth: 1,
    borderColor: palette.borderSubtle,
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  filterText: {
    color: palette.inkSecondary,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },
  filterTextActive: {
    color: palette.onPrimary,
  },
  drillBanner: {
    gap: space.md,
  },
  drillBannerCopy: {
    gap: 4,
  },
  helperText: {
    color: palette.inkSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  emptyCard: {
    padding: space.xl,
    gap: space.md,
  },
  list: {
    gap: space.md,
  },
  itemCard: {
    padding: space.md,
    gap: space.sm,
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
    flexWrap: 'wrap',
    gap: 6,
  },
  bookmarkBtn: {
    width: touchMin,
    height: touchMin,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
    marginTop: -6,
  },
  itemPress: {
    gap: space.sm,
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
    color: palette.inkSecondary,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
  },
  expandText: {
    color: palette.primary,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
  detailBox: {
    paddingTop: space.sm,
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
    gap: space.md,
  },
  optionList: {
    gap: 6,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: 8,
    borderRadius: radius.sm,
    backgroundColor: '#F8FCFB',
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
  explanationBox: {
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: palette.surfaceTonal,
    gap: 4,
  },
  explanationTitle: {
    color: palette.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
