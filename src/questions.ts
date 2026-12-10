export const questions = [
  {
    "topic": "probability_basics",
    "knowledge_point": "classical_prob",
    "difficulty_level": 1,
    "stem": "掷一枚质地均匀的六面骰子，出现点数大于 4 的概率是多少？",
    "options": { "A": "1/6", "B": "1/3", "C": "1/2", "D": "2/3" },
    "correct_option": "B",
    "hint_text": "先列出样本空间 {1, 2, 3, 4, 5, 6}，再数出大于 4 的点数有几个。",
    "explanation": "点数大于 4 的结果只有 5 和 6，共 2 种；总结果有 6 种，因此概率为 2/6 = 1/3。"
  },
  {
    "topic": "probability_basics",
    "knowledge_point": "classical_prob",
    "difficulty_level": 1,
    "stem": "已知事件 A 与 B 满足 P(A)=0.5，P(B)=0.4，P(A∩B)=0.2，则 P(A∪B) 等于多少？",
    "options": { "A": "0.9", "B": "0.7", "C": "0.6", "D": "0.3" },
    "correct_option": "B",
    "hint_text": "使用加法容斥公式：P(A∪B) = P(A) + P(B) - P(A∩B)。",
    "explanation": "代入容斥公式得 P(A∪B) = 0.5 + 0.4 - 0.2 = 0.7。"
  },
  {
    "topic": "probability_basics",
    "knowledge_point": "classical_prob",
    "difficulty_level": 2,
    "stem": "袋中有 3 个红球和 2 个白球，不放回地任取 2 个球，两球颜色相同的概率是多少？",
    "options": { "A": "0.3", "B": "0.4", "C": "0.5", "D": "0.6" },
    "correct_option": "B",
    "hint_text": "分别计算“两球全红”和“两球全白”的组合数，再除以总组合数 C(5,2)。",
    "explanation": "总取法 C(5,2)=10；全红有 C(3,2)=3 种，全白有 C(2,2)=1 种，同色概率为 (3+1)/10 = 0.4。"
  },
  {
    "topic": "probability_basics",
    "knowledge_point": "conditional_prob",
    "difficulty_level": 1,
    "stem": "已知 P(A)=0.6，P(A∩B)=0.24，则条件概率 P(B|A) 等于多少？",
    "options": { "A": "0.144", "B": "0.36", "C": "0.4", "D": "0.6" },
    "correct_option": "C",
    "hint_text": "条件概率定义为 P(B|A) = P(A∩B) / P(A)。",
    "explanation": "由条件概率定义，P(B|A) = 0.24 / 0.6 = 0.4。"
  },
  {
    "topic": "probability_basics",
    "knowledge_point": "conditional_prob",
    "difficulty_level": 1,
    "stem": "掷一枚均匀骰子，已知出现的点数是偶数，则该点数大于 3 的概率是多少？",
    "options": { "A": "1/3", "B": "1/2", "C": "2/3", "D": "5/6" },
    "correct_option": "C",
    "hint_text": "已知是偶数后，样本空间缩小为 {2, 4, 6}。",
    "explanation": "在缩减样本空间 {2, 4, 6} 中，大于 3 的结果有 {4, 6} 共 2 个，故条件概率为 2/3。"
  },
  {
    "topic": "probability_basics",
    "knowledge_point": "conditional_prob",
    "difficulty_level": 2,
    "stem": "盒中有 4 件合格品和 2 件次品，不放回依次抽取 2 件，已知第 1 次抽到合格品，第 2 次也抽到合格品的概率是多少？",
    "options": { "A": "0.4", "B": "0.5", "C": "0.6", "D": "2/3" },
    "correct_option": "C",
    "hint_text": "不放回抽样：第 1 次抽走 1 件合格品后，盒中还剩几件产品、其中几件合格？",
    "explanation": "第 1 次抽走 1 件合格品后，剩余 3 件合格品和 2 件次品共 5 件，故第 2 次抽到合格品的概率为 3/5 = 0.6。"
  },
  {
    "topic": "probability_basics",
    "knowledge_point": "independence",
    "difficulty_level": 1,
    "stem": "若事件 A 与 B 相互独立，且 P(A)=0.5，P(B)=0.6，则 P(A∩B) 等于多少？",
    "options": { "A": "0.1", "B": "0.3", "C": "0.8", "D": "1.1" },
    "correct_option": "B",
    "hint_text": "两事件相互独立时，同时发生的概率等于各自概率的乘积。",
    "explanation": "因为 A 与 B 独立，所以 P(A∩B) = P(A)·P(B) = 0.5 × 0.6 = 0.3。"
  },
  {
    "topic": "probability_basics",
    "knowledge_point": "independence",
    "difficulty_level": 1,
    "stem": "若事件 A 与 B 互斥，且 P(A)=0.3，P(B)=0.4，则下列说法正确的是？",
    "options": {
      "A": "A 与 B 一定相互独立",
      "B": "P(A∩B) = 0.12",
      "C": "P(A∪B) = 0.7 且 A 与 B 不独立",
      "D": "P(A∪B) = 0.58"
    },
    "correct_option": "C",
    "hint_text": "互斥意味着 P(A∩B)=0，检验它是否等于 P(A)·P(B)。",
    "explanation": "互斥推出 P(A∩B)=0，故 P(A∪B)=0.3+0.4=0.7；而 P(A)·P(B)=0.12≠0，因此 A 与 B 不独立。"
  },
  {
    "topic": "probability_basics",
    "knowledge_point": "independence",
    "difficulty_level": 2,
    "stem": "甲、乙两人独立射击同一目标，命中率分别为 0.6 和 0.5，则目标至少被命中一次的概率是多少？",
    "options": { "A": "0.3", "B": "0.7", "C": "0.8", "D": "0.9" },
    "correct_option": "C",
    "hint_text": "正难则反：用 1 减去“两人都未命中”的概率。",
    "explanation": "两人都未命中的概率为 (1-0.6)×(1-0.5)=0.2，因此至少命中一次的概率为 1 - 0.2 = 0.8。"
  },
  {
    "topic": "probability_basics",
    "knowledge_point": "expectation_variance",
    "difficulty_level": 1,
    "stem": "随机变量 X 只取 0 和 1 两个值，且 P(X=1)=0.7，P(X=0)=0.3，则数学期望 E(X) 等于多少？",
    "options": { "A": "0.3", "B": "0.5", "C": "0.7", "D": "1.0" },
    "correct_option": "C",
    "hint_text": "按离散型期望定义计算：0×P(X=0) + 1×P(X=1)。",
    "explanation": "E(X) = 0×0.3 + 1×0.7 = 0.7。"
  },
  {
    "topic": "probability_basics",
    "knowledge_point": "expectation_variance",
    "difficulty_level": 1,
    "stem": "已知随机变量 X 的数学期望 E(X)=3，则 E(2X - 1) 等于多少？",
    "options": { "A": "5", "B": "6", "C": "7", "D": "2" },
    "correct_option": "A",
    "hint_text": "数学期望满足线性性质：E(aX + b) = a·E(X) + b。",
    "explanation": "由期望线性性质得 E(2X - 1) = 2×3 - 1 = 5。"
  },
  {
    "topic": "probability_basics",
    "knowledge_point": "expectation_variance",
    "difficulty_level": 2,
    "stem": "已知随机变量 X 的方差 D(X)=4，则 D(3X + 2) 等于多少？",
    "options": { "A": "12", "B": "14", "C": "36", "D": "38" },
    "correct_option": "C",
    "hint_text": "注意方差公式中的系数要平方，常数平移不改变方差：D(aX + b) = a²·D(X)。",
    "explanation": "代入方差性质得 D(3X + 2) = 3² × D(X) = 9 × 4 = 36。"
  }
] as const;
