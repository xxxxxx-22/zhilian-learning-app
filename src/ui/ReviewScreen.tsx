import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { confidenceLabels, type KnowledgePoint } from '../learning';
import type { OnlineAttempt } from '../online';
import type { Attempt, Option } from '../practice';
import {
  buildReviewItems,
  getBookmarkedQuestions,
  getMistakeSummary,
  type ReviewItem,
  type ReviewQuestion,
} from '../study';
import { AnimatedReveal, GlassButton, GlassCard, StatusChip, TopBar } from './components';
import { BookmarkIcon, CheckIcon, ChevronIcon, CloseIcon, ReviewIcon, TopicIcon } from './Icons';
import { knowledgeShortNames, palette, radius, space, tabularNums, touchMin, type } from './tokens';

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

type DisplayEntry = ReviewQuestion & Partial<ReviewItem> & {
  key: string;
  mastered?: boolean;
};

function needsReview(entry: DisplayEntry) {
  return entry.confidence === 'sure' && entry.is_correct === false;
}

function Explanation({ entry }: { entry: DisplayEntry }) {
  return (
    <AnimatedReveal style={styles.detail}>
      {options.map(option => {
        const correct = option === entry.correct_option;
        const wrong = !correct && entry.selected_option === option;
        return (
          <View key={option} style={[styles.option, correct && styles.correct, wrong && styles.wrong]}>
            <Text style={type.subtitle}>{option}</Text>
            <Text style={[type.body, styles.flex]}>{entry.options[option]}</Text>
            {correct ? <CheckIcon color={palette.success} size={18} /> : null}
            {wrong ? <CloseIcon color={palette.error} size={18} /> : null}
          </View>
        );
      })}
      <Text style={styles.primary}>解析</Text>
      <Text style={type.body}>{entry.explanation || '本题暂无解析。'}</Text>
    </AnimatedReveal>
  );
}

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
  const [tab, setTab] = useState<ReviewTab>(preset?.tab ?? 'mistakes');
  const [kpFilter, setKpFilter] = useState<KpFilter>(preset?.kp ?? 'all');
  const [onlyReview, setOnlyReview] = useState(preset?.onlyHighConfWrong ?? false);
  const [showTopics, setShowTopics] = useState(false);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!preset) return;
    if (preset.tab) setTab(preset.tab);
    if (preset.kp !== undefined) setKpFilter(preset.kp);
    if (preset.onlyHighConfWrong !== undefined) setOnlyReview(preset.onlyHighConfWrong);
    setExpandedKey(null);
    setShowTopics(false);
  }, [preset]);

  const items = useMemo(() => buildReviewItems(attempts), [attempts]);
  const mistakes = useMemo(() => getMistakeSummary(items, masteredIds), [items, masteredIds]);
  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);
  const saved = useMemo(() => {
    const latest = new Map<string, ReviewItem>();
    for (const item of items) {
      if (!latest.has(item.question_id)) latest.set(item.question_id, item);
    }
    return getBookmarkedQuestions(items, bookmarks).map(q => ({
      ...q, ...latest.get(q.question_id), key: `bookmark:${q.question_id}`,
    }));
  }, [items, bookmarks]);

  const tabs: { id: ReviewTab; label: string; count: number }[] = [
    { id: 'mistakes', label: '错题', count: mistakes.allMistakes.length },
    { id: 'bookmarks', label: '收藏', count: saved.length },
    { id: 'all', label: '全部', count: items.length },
  ];

  const entries: DisplayEntry[] = tab === 'mistakes' ? mistakes.allMistakes : tab === 'bookmarks' ? saved : items;
  const byTopic = kpFilter === 'all' ? entries : entries.filter(entry => entry.knowledge_point === kpFilter);
  const worthReview = byTopic.filter(needsReview);
  const filtered = onlyReview ? worthReview : byTopic;
  const drill = tab === 'mistakes' ? filtered.filter(entry => !entry.mastered) : tab === 'bookmarks' ? filtered : [];
  const hasFilter = kpFilter !== 'all' || onlyReview;

  function clearFilters() {
    setOnlyReview(false);
    setKpFilter('all');
    setShowTopics(false);
  }

  const header = (
    <View style={styles.header}>
      <TopBar
        title="错题本"
        right={(
          <Text style={type.label}>待攻克 {mistakes.pendingMistakes.length}　已攻克 {mistakes.masteredCount}</Text>
        )}
      />
      <View accessibilityRole="tablist" style={styles.tabs}>
        {tabs.map(({ id, label, count }) => {
          const active = tab === id;
          return (
            <Pressable
              key={id}
              accessibilityRole="tab"
              aria-selected={active}
              onPress={() => {
                setTab(id);
                setExpandedKey(null);
                setShowTopics(false);
              }}
              style={({ pressed }) => [styles.tab, active && styles.activeTab, pressed && styles.pressed]}
            >
              <Text style={[styles.tabText, active && styles.activeTabText]}>{label} {count}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.filters}>
        <Pressable
          accessibilityRole="button"
          aria-expanded={showTopics}
          onPress={() => setShowTopics(current => !current)}
          style={({ pressed }) => [styles.filter, (showTopics || kpFilter !== 'all') && styles.selected, pressed && styles.pressed]}
        >
          <Text style={type.label}>{kpFilter === 'all' ? '全部考点' : knowledgeShortNames[kpFilter]}</Text>
          <ChevronIcon color={palette.ink} size={16} direction={showTopics ? 'up' : 'down'} />
        </Pressable>
        <Pressable
          accessibilityRole="checkbox"
          aria-checked={onlyReview}
          onPress={() => setOnlyReview(current => !current)}
          style={({ pressed }) => [styles.filter, onlyReview && styles.selected, pressed && styles.pressed]}
        >
          <View style={[styles.checkbox, onlyReview && styles.activeTab]}>
            {onlyReview ? <CheckIcon color={palette.onPrimary} size={14} /> : null}
          </View>
          <Text style={type.label}>值得复查 {worthReview.length}</Text>
        </Pressable>
      </View>

      {showTopics ? (
        <AnimatedReveal style={styles.topicGrid}>
          {kpList.map(id => (
            <Pressable
              key={id}
              accessibilityRole="button"
              aria-pressed={id === kpFilter}
              onPress={() => {
                setKpFilter(id === kpFilter ? 'all' : id);
                setShowTopics(false);
              }}
              style={({ pressed }) => [styles.topic, kpFilter === id && styles.selected, pressed && styles.pressed]}
            >
              <TopicIcon id={id} size={25} />
              <Text style={type.label}>{knowledgeShortNames[id]}</Text>
            </Pressable>
          ))}
        </AnimatedReveal>
      ) : null}

      {hasFilter ? (
        <View style={styles.between}>
          <Text aria-live="polite" style={type.label}>已筛出 {filtered.length} 条记录</Text>
          <Pressable
            accessibilityRole="button"
            onPress={clearFilters}
            style={({ pressed }) => [styles.clear, pressed && styles.pressed]}
          >
            <Text style={styles.primary}>清除筛选</Text>
            <CloseIcon color={palette.primary} size={14} />
          </Pressable>
        </View>
      ) : null}

      {drill.length > 0 ? (
        <View style={styles.drill}>
          <View style={styles.flex}>
            <Text style={type.subtitle}>{tab === 'mistakes' ? '待攻克' : '已收藏'} {drill.length} 题</Text>
            <Text style={type.caption}>本地重练不计入作答统计</Text>
          </View>
          <GlassButton
            compact
            label={tab === 'mistakes' ? '专项重练' : '重练收藏'}
            onPress={() => onStartDrill(drill)}
          />
        </View>
      ) : null}
    </View>
  );

  const emptyTitle = hasFilter
    ? '没有符合条件的记录'
    : tab === 'mistakes' ? '还没有错题' : tab === 'bookmarks' ? '还没有收藏' : '还没有作答记录';
  const emptyHint = onlyReview
    ? '选择「很有把握」却答错的题目会标记为「值得复查」。'
    : kpFilter !== 'all'
      ? '试试其他考点，或清除筛选查看全部记录。'
      : tab === 'mistakes'
        ? '答错的题会收在这里。重练答对后，题目会标为「已攻克」。'
        : tab === 'bookmarks'
          ? '在答题解析或作答记录中点按书签，就能把想再练的题收在这里。'
          : '完成第一题后，就能在这里回顾选项、把握度和解析。';

  return (
    <FlatList
      data={filtered}
      contentContainerStyle={styles.column}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={header}
      ListEmptyComponent={(
        <View style={styles.empty}>
          {tab === 'bookmarks'
            ? <BookmarkIcon color={palette.primary} size={46} filled />
            : <ReviewIcon color={palette.primary} size={50} filled />}
          <Text style={type.title}>{emptyTitle}</Text>
          <Text style={styles.emptyHint}>{emptyHint}</Text>
          {items.length === 0 || (!hasFilter && tab === 'mistakes') ? (
            <GlassButton label="去练习" onPress={onGoPractice} />
          ) : null}
        </View>
      )}
      renderItem={({ item: entry }) => {
        const expanded = expandedKey === entry.key;
        const bookmarked = bookmarkSet.has(entry.question_id);
        const roleLabel = entry.item_role === 'variant' ? '变式' : entry.item_role === 'probe' ? '探针' : '';
        return (
          <GlassCard style={styles.item}>
            <View style={styles.between}>
              <View style={styles.badges}>
                {tab === 'mistakes' ? (
                  <StatusChip label={entry.mastered ? '已攻克' : '待攻克'} tone={entry.mastered ? 'success' : 'warning'} />
                ) : entry.is_correct !== undefined ? (
                  <StatusChip label={entry.is_correct ? '答对' : '答错'} tone={entry.is_correct ? 'success' : 'error'} />
                ) : null}
                {needsReview(entry) ? <StatusChip label="值得复查" tone="review" /> : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={bookmarked ? '取消收藏' : '收藏本题'}
                aria-pressed={bookmarked}
                onPress={() => onToggleBookmark(entry.question_id)}
                style={({ pressed }) => [styles.bookmark, pressed && styles.pressed]}
              >
                <BookmarkIcon color={bookmarked ? palette.primary : palette.inkMuted} size={23} filled={bookmarked} />
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="button"
              aria-expanded={expanded}
              onPress={() => setExpandedKey(expanded ? null : entry.key)}
              style={({ pressed }) => [styles.body, pressed && styles.pressed]}
            >
              <Text style={type.label}>
                {knowledgeShortNames[entry.knowledge_point]} · {entry.difficulty_level === 1 ? '基础' : '进阶'}
                {roleLabel ? ` · ${roleLabel}` : ''}
                {entry.response_time_ms !== undefined ? ` · ${(entry.response_time_ms / 1000).toFixed(1)} 秒` : ''}
              </Text>
              <Text style={styles.stem}>{entry.stem}</Text>
              <View style={styles.between}>
                <Text style={[type.label, tabularNums, styles.flex]}>
                  {entry.selected_option ? `选 ${entry.selected_option}　` : ''}答案 {entry.correct_option}
                  {entry.confidence ? `　${confidenceLabels[entry.confidence]}` : ''}
                </Text>
                <View style={styles.expand}>
                  <Text style={styles.primary}>{expanded ? '收起' : '解析'}</Text>
                  <ChevronIcon color={palette.primary} direction={expanded ? 'up' : 'down'} />
                </View>
              </View>
            </Pressable>
            {expanded ? <Explanation entry={entry} /> : null}
          </GlassCard>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  column: {
    padding: space.xl,
    paddingBottom: space.xxl,
  },
  header: {
    gap: space.md,
  },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  flex: {
    flex: 1,
  },
  tabs: {
    flexDirection: 'row',
    padding: 3,
    backgroundColor: palette.surfaceOption,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radius.md,
  },
  tab: {
    minHeight: touchMin,
    flex: 1,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: {
    ...type.body,
    fontSize: 15,
    fontWeight: '700',
  },
  activeTab: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  activeTabText: {
    color: palette.onPrimary,
  },
  filters: {
    flexDirection: 'row',
    gap: space.sm,
  },
  filter: {
    flex: 1,
    minHeight: touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    alignContent: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: space.sm,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radius.sm,
    backgroundColor: palette.surfaceOption,
  },
  checkbox: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: palette.inkSecondary,
    borderRadius: 5,
  },
  topicGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  topic: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    alignContent: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: space.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
    borderColor: palette.border,
    backgroundColor: palette.surfaceOption,
  },
  selected: {
    backgroundColor: palette.primaryContainer,
    borderColor: palette.primary,
  },
  clear: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: touchMin,
  },
  primary: {
    ...type.label,
    color: palette.primary,
    fontWeight: '700',
  },
  drill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: palette.primaryContainer,
  },
  empty: {
    marginTop: space.xxxl,
    padding: space.lg,
    gap: space.lg,
    alignItems: 'center',
  },
  emptyHint: {
    ...type.body,
    color: palette.inkSecondary,
    textAlign: 'center',
  },
  item: {
    marginTop: space.md,
    gap: 4,
    paddingTop: space.xs,
    paddingHorizontal: space.lg,
    paddingBottom: space.lg,
  },
  badges: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.xs,
  },
  bookmark: {
    width: touchMin,
    height: touchMin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    gap: space.sm,
  },
  stem: {
    ...type.subtitle,
    lineHeight: 25,
  },
  expand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  detail: {
    marginTop: space.md,
    paddingTop: space.md,
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
    gap: space.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: palette.borderSubtle,
  },
  correct: {
    backgroundColor: palette.successContainer,
    borderColor: palette.successBorder,
  },
  wrong: {
    backgroundColor: palette.errorContainer,
    borderColor: palette.errorBorder,
  },
  pressed: {
    opacity: 0.7,
  },
});
