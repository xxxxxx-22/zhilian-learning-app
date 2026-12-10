import type { KnowledgePoint } from './learning.ts';

export type FormulaEntry = {
  label: string;
  expr: string;
  note: string;
};

export type KnowledgeFormulaGuide = {
  id: KnowledgePoint;
  name: string;
  shortName: string;
  summary: string;
  formulas: FormulaEntry[];
  pitfalls: string[];
  example: {
    prompt: string;
    solution: string;
  };
};

export const formulaGuides: Record<KnowledgePoint, KnowledgeFormulaGuide> = {
  classical_prob: {
    id: 'classical_prob',
    name: '古典概型与事件运算',
    shortName: '古典概型',
    summary: '在等可能有限样本空间中，事件概率等于有利基本事件数与总基本事件数之比；事件并集需用容斥扣除重叠部分。',
    formulas: [
      {
        label: '古典概型定义',
        expr: 'P(A) = n(A) / n(Ω)',
        note: '前提：样本空间有限且每个基本事件等可能出现。',
      },
      {
        label: '加法容斥公式',
        expr: 'P(A∪B) = P(A) + P(B) - P(A∩B)',
        note: '当 A 与 B 互斥时，P(A∩B) = 0，退化为 P(A) + P(B)。',
      },
      {
        label: '对立事件补集',
        expr: 'P(Ā) = 1 - P(A)',
        note: '遇到“至少一个”“至多一个”时，优先考虑先算反面。',
      },
    ],
    pitfalls: [
      '把非互斥事件的并集直接相加，漏减交集 P(A∩B)。',
      '混淆“放回”与“不放回”抽样，组合数分母应分别为 n^k 与 C(n, k)。',
    ],
    example: {
      prompt: '袋中有 3 红 2 白共 5 球，不放回任取 2 球，两球同色的概率？',
      solution: '总取法 C(5,2) = 10；全红 C(3,2)=3，全白 C(2,2)=1，故概率为 (3+1)/10 = 0.4。',
    },
  },
  conditional_prob: {
    id: 'conditional_prob',
    name: '条件概率与乘法公式',
    shortName: '条件概率',
    summary: '已知事件 A 发生后，样本空间缩小为 A，再在该缩减空间内评估 B 发生的比例。',
    formulas: [
      {
        label: '条件概率定义',
        expr: 'P(B|A) = P(A∩B) / P(A)  (P(A) > 0)',
        note: '分母永远是“已知已经发生的条件事件”的概率。',
      },
      {
        label: '乘法公式',
        expr: 'P(A∩B) = P(A) · P(B|A)',
        note: '适用于按先后顺序分步抽取或接连发生的事件。',
      },
      {
        label: '全概率公式（二划分）',
        expr: 'P(B) = P(A)P(B|A) + P(Ā)P(B|Ā)',
        note: '先按原因划分样本空间，再加权求和。',
      },
    ],
    pitfalls: [
      '把 P(B|A) 的分母错写成 P(B)，混淆条件与目标事件。',
      '连续不放回抽样第二步忘记把总数和对应类别数同步减 1。',
    ],
    example: {
      prompt: '掷均匀骰子已知出现偶数，则点数大于 3 的概率是多少？',
      solution: '样本空间缩减为 {2, 4, 6}，其中大于 3 有 {4, 6} 共 2 个，因此 P = 2/3。',
    },
  },
  independence: {
    id: 'independence',
    name: '事件独立性与互斥辨析',
    shortName: '独立与互斥',
    summary: '独立描述“是否互相影响”，互斥描述“能否同时发生”；正概率的互斥事件一定不独立。',
    formulas: [
      {
        label: '相互独立定义',
        expr: 'P(A∩B) = P(A) · P(B)',
        note: '等价于 P(B|A) = P(B)（当 P(A) > 0 时）。',
      },
      {
        label: '互斥（互不相容）',
        expr: 'A∩B = ∅  ⇒  P(A∩B) = 0',
        note: '若 P(A)>0 且 P(B)>0，互斥事件必有 P(A)·P(B) > 0 ≠ 0，故一定不独立。',
      },
      {
        label: '至少命中/发生一次',
        expr: 'P(A∪B) = 1 - (1 - P(A))(1 - P(B))',
        note: '仅当 A 与 B 相互独立时，可用两个未发生概率的乘积求反面。',
      },
    ],
    pitfalls: [
      '误以为“互斥 = 独立”，实际二者在正概率下互相排斥。',
      '把“至少一次发生”错算为 P(A) + P(B) 或 P(A)·P(B)。',
    ],
    example: {
      prompt: '甲、乙独立射击同一目标，命中率 0.6 和 0.5，至少命中一次的概率？',
      solution: '两人都未命中概率 (1-0.6)×(1-0.5) = 0.2，故至少命中一次概率为 1 - 0.2 = 0.8。',
    },
  },
  expectation_variance: {
    id: 'expectation_variance',
    name: '期望与方差性质',
    shortName: '期望与方差',
    summary: '期望刻画分布的平均中心且具有完全线性性；方差刻画波动程度，受尺度平方影响且不受平移影响。',
    formulas: [
      {
        label: '离散型期望',
        expr: 'E(X) = ∑ xᵢ · P(X = xᵢ)',
        note: '0-1 分布（两点分布）满足 E(X) = P(X=1) = p，D(X) = p(1-p)。',
      },
      {
        label: '期望线性性质',
        expr: 'E(aX + b) = a·E(X) + b',
        note: '无论随机变量是否独立，期望总满足线性可加。',
      },
      {
        label: '方差平移与伸缩',
        expr: 'D(aX + b) = a² · D(X)',
        note: '常数平移 b 不改变离散程度，系数 a 需先平方；且 D(X) = E(X²) - [E(X)]²。',
      },
    ],
    pitfalls: [
      '计算 D(aX + b) 时忘记把系数 a 平方，或误把常数 +b 直接加进方差。',
      '把 D(X) 错当成标准差 √D(X)，或忽略 0-1 分布中 x=0 项乘积为 0。',
    ],
    example: {
      prompt: '已知 D(X) = 4，求 D(3X + 2) 的值？',
      solution: '平移 +2 不影响方差，系数 3 平方得 9，因此 D(3X+2) = 9 × 4 = 36。',
    },
  },
};

export const formulaGuideList: KnowledgeFormulaGuide[] = [
  formulaGuides.classical_prob,
  formulaGuides.conditional_prob,
  formulaGuides.independence,
  formulaGuides.expectation_variance,
];
