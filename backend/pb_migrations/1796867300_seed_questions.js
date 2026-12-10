migrate((app) => {
  const questions = app.findCollectionByNameOrId('questions');
  const bank = [
    {
      "code": "prob-01",
      "topic": "probability_basics",
      "knowledge_point": "classical_prob",
      "difficulty_level": 1,
      "stem": "掷一枚质地均匀的六面骰子，出现点数大于 4 的概率是多少？",
      "options": {
        "A": "1/6",
        "B": "1/3",
        "C": "1/2",
        "D": "2/3"
      },
      "correct_option": "B",
      "hint_text": "先列出样本空间 {1, 2, 3, 4, 5, 6}，再数出大于 4 的点数有几个。",
      "explanation": "点数大于 4 的结果只有 5 和 6，共 2 种；总结果有 6 种，因此概率为 2/6 = 1/3。"
    },
    {
      "code": "prob-02",
      "topic": "probability_basics",
      "knowledge_point": "classical_prob",
      "difficulty_level": 1,
      "stem": "已知事件 A 与 B 满足 P(A)=0.5，P(B)=0.4，P(A∩B)=0.2，则 P(A∪B) 等于多少？",
      "options": {
        "A": "0.9",
        "B": "0.7",
        "C": "0.6",
        "D": "0.3"
      },
      "correct_option": "B",
      "hint_text": "使用加法容斥公式：P(A∪B) = P(A) + P(B) - P(A∩B)。",
      "explanation": "代入容斥公式得 P(A∪B) = 0.5 + 0.4 - 0.2 = 0.7。"
    },
    {
      "code": "prob-03",
      "topic": "probability_basics",
      "knowledge_point": "classical_prob",
      "difficulty_level": 2,
      "stem": "袋中有 3 个红球和 2 个白球，不放回地任取 2 个球，两球颜色相同的概率是多少？",
      "options": {
        "A": "0.3",
        "B": "0.4",
        "C": "0.5",
        "D": "0.6"
      },
      "correct_option": "B",
      "hint_text": "分别计算“两球全红”和“两球全白”的组合数，再除以总组合数 C(5,2)。",
      "explanation": "总取法 C(5,2)=10；全红有 C(3,2)=3 种，全白有 C(2,2)=1 种，同色概率为 (3+1)/10 = 0.4。"
    },
    {
      "code": "prob-04",
      "topic": "probability_basics",
      "knowledge_point": "conditional_prob",
      "difficulty_level": 1,
      "stem": "已知 P(A)=0.6，P(A∩B)=0.24，则条件概率 P(B|A) 等于多少？",
      "options": {
        "A": "0.144",
        "B": "0.36",
        "C": "0.4",
        "D": "0.6"
      },
      "correct_option": "C",
      "hint_text": "条件概率定义为 P(B|A) = P(A∩B) / P(A)。",
      "explanation": "由条件概率定义，P(B|A) = 0.24 / 0.6 = 0.4。"
    },
    {
      "code": "prob-05",
      "topic": "probability_basics",
      "knowledge_point": "conditional_prob",
      "difficulty_level": 1,
      "stem": "掷一枚均匀骰子，已知出现的点数是偶数，则该点数大于 3 的概率是多少？",
      "options": {
        "A": "1/3",
        "B": "1/2",
        "C": "2/3",
        "D": "5/6"
      },
      "correct_option": "C",
      "hint_text": "已知是偶数后，样本空间缩小为 {2, 4, 6}。",
      "explanation": "在缩减样本空间 {2, 4, 6} 中，大于 3 的结果有 {4, 6} 共 2 个，故条件概率为 2/3。"
    },
    {
      "code": "prob-06",
      "topic": "probability_basics",
      "knowledge_point": "conditional_prob",
      "difficulty_level": 2,
      "stem": "盒中有 4 件合格品和 2 件次品，不放回依次抽取 2 件，已知第 1 次抽到合格品，第 2 次也抽到合格品的概率是多少？",
      "options": {
        "A": "0.4",
        "B": "0.5",
        "C": "0.6",
        "D": "2/3"
      },
      "correct_option": "C",
      "hint_text": "不放回抽样：第 1 次抽走 1 件合格品后，盒中还剩几件产品、其中几件合格？",
      "explanation": "第 1 次抽走 1 件合格品后，剩余 3 件合格品和 2 件次品共 5 件，故第 2 次抽到合格品的概率为 3/5 = 0.6。"
    },
    {
      "code": "prob-07",
      "topic": "probability_basics",
      "knowledge_point": "independence",
      "difficulty_level": 1,
      "stem": "若事件 A 与 B 相互独立，且 P(A)=0.5，P(B)=0.6，则 P(A∩B) 等于多少？",
      "options": {
        "A": "0.1",
        "B": "0.3",
        "C": "0.8",
        "D": "1.1"
      },
      "correct_option": "B",
      "hint_text": "两事件相互独立时，同时发生的概率等于各自概率的乘积。",
      "explanation": "因为 A 与 B 独立，所以 P(A∩B) = P(A)·P(B) = 0.5 × 0.6 = 0.3。"
    },
    {
      "code": "prob-08",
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
      "code": "prob-09",
      "topic": "probability_basics",
      "knowledge_point": "independence",
      "difficulty_level": 2,
      "stem": "甲、乙两人独立射击同一目标，命中率分别为 0.6 和 0.5，则目标至少被命中一次的概率是多少？",
      "options": {
        "A": "0.3",
        "B": "0.7",
        "C": "0.8",
        "D": "0.9"
      },
      "correct_option": "C",
      "hint_text": "正难则反：用 1 减去“两人都未命中”的概率。",
      "explanation": "两人都未命中的概率为 (1-0.6)×(1-0.5)=0.2，因此至少命中一次的概率为 1 - 0.2 = 0.8。"
    },
    {
      "code": "prob-10",
      "topic": "probability_basics",
      "knowledge_point": "expectation_variance",
      "difficulty_level": 1,
      "stem": "随机变量 X 只取 0 和 1 两个值，且 P(X=1)=0.7，P(X=0)=0.3，则数学期望 E(X) 等于多少？",
      "options": {
        "A": "0.3",
        "B": "0.5",
        "C": "0.7",
        "D": "1.0"
      },
      "correct_option": "C",
      "hint_text": "按离散型期望定义计算：0×P(X=0) + 1×P(X=1)。",
      "explanation": "E(X) = 0×0.3 + 1×0.7 = 0.7。"
    },
    {
      "code": "prob-11",
      "topic": "probability_basics",
      "knowledge_point": "expectation_variance",
      "difficulty_level": 1,
      "stem": "已知随机变量 X 的数学期望 E(X)=3，则 E(2X - 1) 等于多少？",
      "options": {
        "A": "5",
        "B": "6",
        "C": "7",
        "D": "2"
      },
      "correct_option": "A",
      "hint_text": "数学期望满足线性性质：E(aX + b) = a·E(X) + b。",
      "explanation": "由期望线性性质得 E(2X - 1) = 2×3 - 1 = 5。"
    },
    {
      "code": "prob-12",
      "topic": "probability_basics",
      "knowledge_point": "expectation_variance",
      "difficulty_level": 2,
      "stem": "已知随机变量 X 的方差 D(X)=4，则 D(3X + 2) 等于多少？",
      "options": {
        "A": "12",
        "B": "14",
        "C": "36",
        "D": "38"
      },
      "correct_option": "C",
      "hint_text": "注意方差公式中的系数要平方，常数平移不改变方差：D(aX + b) = a²·D(X)。",
      "explanation": "代入方差性质得 D(3X + 2) = 3² × D(X) = 9 × 4 = 36。"
    },
    {
      "code": "prob-13",
      "topic": "probability_basics",
      "knowledge_point": "classical_prob",
      "difficulty_level": 1,
      "stem": "连续抛两次均匀的硬币，恰好出现一次正面的概率是多少？",
      "options": {
        "A": "1/2",
        "B": "1/4",
        "C": "3/4",
        "D": "1"
      },
      "correct_option": "A",
      "hint_text": "把两次抛掷的结果按先后顺序列出来。",
      "explanation": "等可能结果有正正、正反、反正、反反四种，其中正反和反正符合条件，故概率为 2/4 = 1/2。"
    },
    {
      "code": "prob-14",
      "topic": "probability_basics",
      "knowledge_point": "classical_prob",
      "difficulty_level": 1,
      "stem": "从 1 到 10 的整数中等可能地抽取一个，抽到 2 的倍数或 3 的倍数的概率是多少？",
      "options": {
        "A": "1/2",
        "B": "3/5",
        "C": "4/5",
        "D": "7/10"
      },
      "correct_option": "D",
      "hint_text": "同时是 2 和 3 的倍数的数只能算一次。",
      "explanation": "2 的倍数有 5 个，3 的倍数有 3 个，共同的倍数只有 6。符合条件的数有 5+3−1=7 个，故概率为 7/10。"
    },
    {
      "code": "prob-15",
      "topic": "probability_basics",
      "knowledge_point": "classical_prob",
      "difficulty_level": 1,
      "stem": "一副去掉大小王的扑克牌有 52 张。任抽一张，抽到红桃或 A 的概率是多少？",
      "options": {
        "A": "17/52",
        "B": "4/13",
        "C": "3/13",
        "D": "1/4"
      },
      "correct_option": "B",
      "hint_text": "红桃 A 同时属于两个事件。",
      "explanation": "13 张红桃与 4 张 A 共有 1 张重复，故概率为 (13+4−1)/52 = 4/13。"
    },
    {
      "code": "prob-16",
      "topic": "probability_basics",
      "knowledge_point": "classical_prob",
      "difficulty_level": 2,
      "stem": "袋中有 4 个蓝球和 3 个红球，不放回任取 2 个球。至少有一个红球的概率是多少？",
      "options": {
        "A": "2/7",
        "B": "3/7",
        "C": "4/7",
        "D": "5/7"
      },
      "correct_option": "D",
      "hint_text": "考虑“两个球都是蓝球”的补事件。",
      "explanation": "总取法有 C(7,2)=21 种，两球全蓝有 C(4,2)=6 种，故所求概率为 1−6/21 = 5/7。"
    },
    {
      "code": "prob-17",
      "topic": "probability_basics",
      "knowledge_point": "classical_prob",
      "difficulty_level": 2,
      "stem": "同时掷两枚可区分的均匀骰子，点数之和至少为 10 的概率是多少？",
      "options": {
        "A": "1/6",
        "B": "1/12",
        "C": "5/36",
        "D": "1/4"
      },
      "correct_option": "A",
      "hint_text": "分别数和为 10、11、12 的有序结果。",
      "explanation": "和为 10、11、12 的结果分别有 3、2、1 种。36 种等可能结果中有 6 种符合条件，故概率为 1/6。"
    },
    {
      "code": "prob-18",
      "topic": "probability_basics",
      "knowledge_point": "classical_prob",
      "difficulty_level": 2,
      "stem": "9 名同学中有 5 人来自甲组，其余 4 人来自乙组。随机选 2 人，两人来自不同组的概率是多少？",
      "options": {
        "A": "4/9",
        "B": "1/2",
        "C": "5/8",
        "D": "5/9"
      },
      "correct_option": "D",
      "hint_text": "从甲组、乙组分别选 1 人，再除以所有选法。",
      "explanation": "不同组的选法有 5×4=20 种，所有选法有 C(9,2)=36 种，故概率为 20/36 = 5/9。"
    },
    {
      "code": "prob-19",
      "topic": "probability_basics",
      "knowledge_point": "conditional_prob",
      "difficulty_level": 1,
      "stem": "依次掷两枚均匀骰子。已知第一枚掷出 4，点数之和至少为 9 的概率是多少？",
      "options": {
        "A": "1/3",
        "B": "1/6",
        "C": "5/12",
        "D": "1/2"
      },
      "correct_option": "A",
      "hint_text": "第一枚点数已确定，只需考虑第二枚。",
      "explanation": "第二枚的点数 5 或 6 时总和至少为 9，在 6 种等可能结果中有 2 种符合，故概率为 1/3。"
    },
    {
      "code": "prob-20",
      "topic": "probability_basics",
      "knowledge_point": "conditional_prob",
      "difficulty_level": 1,
      "stem": "已知 P(B)=0.45，P(A∩B)=0.18，则 P(A|B) 等于多少？",
      "options": {
        "A": "0.18",
        "B": "0.27",
        "C": "0.63",
        "D": "0.4"
      },
      "correct_option": "D",
      "hint_text": "把已知发生的事件 B 放在分母。",
      "explanation": "P(A|B)=P(A∩B)/P(B)=0.18/0.45=0.4。"
    },
    {
      "code": "prob-21",
      "topic": "probability_basics",
      "knowledge_point": "conditional_prob",
      "difficulty_level": 1,
      "stem": "某班有 20 人参加球类活动，其中 12 人参加乒乓球，8 人既参加乒乓球也参加篮球。从参加乒乓球的同学中随机选 1 人，此人也参加篮球的概率是多少？",
      "options": {
        "A": "2/5",
        "B": "2/3",
        "C": "3/5",
        "D": "3/4"
      },
      "correct_option": "B",
      "hint_text": "已知选自参加乒乓球的人，分母是 12。",
      "explanation": "12 名参加乒乓球的同学中有 8 人也参加篮球，故条件概率为 8/12 = 2/3。"
    },
    {
      "code": "prob-22",
      "topic": "probability_basics",
      "knowledge_point": "conditional_prob",
      "difficulty_level": 2,
      "stem": "某人有 60% 的日子走甲路线，其他日子走乙路线。走甲、乙路线时迟到的概率分别为 0.1、0.3。已知某天迟到，该天走甲路线的概率是多少？",
      "options": {
        "A": "1/5",
        "B": "2/5",
        "C": "2/3",
        "D": "1/3"
      },
      "correct_option": "D",
      "hint_text": "先算两条路线各自导致迟到的联合概率。",
      "explanation": "走甲且迟到的概率为 0.6×0.1=0.06；走乙且迟到为 0.4×0.3=0.12。故所求为 0.06/(0.06+0.12)=1/3。"
    },
    {
      "code": "prob-23",
      "topic": "probability_basics",
      "knowledge_point": "conditional_prob",
      "difficulty_level": 2,
      "stem": "一枚均匀硬币连续抛 3 次。已知至少一次出现正面，恰好出现两次正面的概率是多少？",
      "options": {
        "A": "3/7",
        "B": "3/8",
        "C": "1/2",
        "D": "4/7"
      },
      "correct_option": "A",
      "hint_text": "从 8 个等可能结果中去掉全反面的结果。",
      "explanation": "满足已知条件的结果有 7 个，其中恰好两次正面的结果有 C(3,2)=3 个，故概率为 3/7。"
    },
    {
      "code": "prob-24",
      "topic": "probability_basics",
      "knowledge_point": "conditional_prob",
      "difficulty_level": 2,
      "stem": "袋中有 2 个红球和 3 个白球，不放回任取 2 个球。已知至少取到一个红球，两球均为红球的概率是多少？",
      "options": {
        "A": "1/10",
        "B": "2/7",
        "C": "1/7",
        "D": "1/5"
      },
      "correct_option": "C",
      "hint_text": "先数出所有“至少一个红球”的组合。",
      "explanation": "总组合有 C(5,2)=10 种，全白有 C(3,2)=3 种，因此条件样本空间有 7 种，其中全红只有 1 种，故概率为 1/7。"
    },
    {
      "code": "prob-25",
      "topic": "probability_basics",
      "knowledge_point": "independence",
      "difficulty_level": 1,
      "stem": "若事件 A 与 B 相互独立，且 P(A)=0.3，P(B)=0.4，二者都不发生的概率是多少？",
      "options": {
        "A": "0.42",
        "B": "0.12",
        "C": "0.30",
        "D": "0.70"
      },
      "correct_option": "A",
      "hint_text": "独立事件的补事件也相互独立。",
      "explanation": "A 不发生与 B 不发生的概率分别为 0.7 和 0.6，故两者都不发生的概率为 0.7×0.6=0.42。"
    },
    {
      "code": "prob-26",
      "topic": "probability_basics",
      "knowledge_point": "independence",
      "difficulty_level": 1,
      "stem": "若 P(A)=0.4，P(B)=0.5，P(A∩B)=0.2，下列判断哪项正确？",
      "options": {
        "A": "互斥且独立",
        "B": "互斥且不独立",
        "C": "既不互斥也不独立",
        "D": "相互独立且不互斥"
      },
      "correct_option": "D",
      "hint_text": "分别检查交集为零和交集等于概率乘积这两个条件。",
      "explanation": "0.2=0.4×0.5，所以 A 与 B 独立；交集概率大于 0，所以它们不互斥。"
    },
    {
      "code": "prob-27",
      "topic": "probability_basics",
      "knowledge_point": "independence",
      "difficulty_level": 1,
      "stem": "事件 A、B 相互独立，P(A)=0.6，P(B)=0.5，则 P(A∪B) 等于多少？",
      "options": {
        "A": "0.3",
        "B": "0.8",
        "C": "0.9",
        "D": "1.0"
      },
      "correct_option": "B",
      "hint_text": "先按独立性求交集概率，再用容斥公式。",
      "explanation": "P(A∩B)=0.6×0.5=0.3，因此 P(A∪B)=0.6+0.5−0.3=0.8。"
    },
    {
      "code": "prob-28",
      "topic": "probability_basics",
      "knowledge_point": "independence",
      "difficulty_level": 2,
      "stem": "某项操作独立执行 3 次，每次成功概率均为 0.8。恰好成功 2 次的概率是多少？",
      "options": {
        "A": "0.128",
        "B": "0.192",
        "C": "0.512",
        "D": "0.384"
      },
      "correct_option": "D",
      "hint_text": "先算某个固定次序下“两次成功、一次失败”的概率，再数次序。",
      "explanation": "失败可以出现在 3 个位置，每种次序的概率为 0.8²×0.2，故所求为 3×0.8²×0.2=0.384。"
    },
    {
      "code": "prob-29",
      "topic": "probability_basics",
      "knowledge_point": "independence",
      "difficulty_level": 2,
      "stem": "若事件 A 与 B 相互独立，已知 P(A)=0.6 且 P(A∪B)=0.76，则 P(B) 等于多少？",
      "options": {
        "A": "0.16",
        "B": "0.24",
        "C": "0.4",
        "D": "0.6"
      },
      "correct_option": "C",
      "hint_text": "把 P(A∩B) 写成 0.6×P(B)，再代入容斥公式。",
      "explanation": "令 p=P(B)，则 0.76=0.6+p−0.6p=0.6+0.4p，解得 p=0.4。"
    },
    {
      "code": "prob-30",
      "topic": "probability_basics",
      "knowledge_point": "independence",
      "difficulty_level": 2,
      "stem": "两台设备能否通过检测相互独立，分别以 0.8、0.9 的概率通过。已知至少有一台通过，恰好有一台通过的概率是多少？",
      "options": {
        "A": "13/49",
        "B": "13/50",
        "C": "36/49",
        "D": "9/10"
      },
      "correct_option": "A",
      "hint_text": "分别求“恰好一台通过”和“至少一台通过”的概率，再相除。",
      "explanation": "恰好一台通过的概率为 0.8×0.1+0.2×0.9=0.26，至少一台通过的概率为 1−0.2×0.1=0.98。故所求为 0.26/0.98=13/49。"
    },
    {
      "code": "prob-31",
      "topic": "probability_basics",
      "knowledge_point": "expectation_variance",
      "difficulty_level": 1,
      "stem": "随机变量 X 取 0、1、2 的概率分别为 0.2、0.5、0.3。E(X) 等于多少？",
      "options": {
        "A": "1.1",
        "B": "0.8",
        "C": "1.0",
        "D": "1.3"
      },
      "correct_option": "A",
      "hint_text": "把每个取值乘以对应概率，再求和。",
      "explanation": "E(X)=0×0.2+1×0.5+2×0.3=1.1。"
    },
    {
      "code": "prob-32",
      "topic": "probability_basics",
      "knowledge_point": "expectation_variance",
      "difficulty_level": 1,
      "stem": "从写有 1、2、3 的三张卡片中等可能地抽一张，X 为抽到的数字。E(X) 等于多少？",
      "options": {
        "A": "1.5",
        "B": "2",
        "C": "2.5",
        "D": "3"
      },
      "correct_option": "B",
      "hint_text": "三个取值的权重都是 1/3。",
      "explanation": "E(X)=(1+2+3)/3=2。"
    },
    {
      "code": "prob-33",
      "topic": "probability_basics",
      "knowledge_point": "expectation_variance",
      "difficulty_level": 1,
      "stem": "已知 D(X)=9，则 D(−X+4) 等于多少？",
      "options": {
        "A": "5",
        "B": "13",
        "C": "81",
        "D": "9"
      },
      "correct_option": "D",
      "hint_text": "常数平移不改变方差，乘以 −1 时要平方该系数。",
      "explanation": "D(−X+4)=(−1)²D(X)=9。"
    },
    {
      "code": "prob-34",
      "topic": "probability_basics",
      "knowledge_point": "expectation_variance",
      "difficulty_level": 2,
      "stem": "随机变量 X 以相同概率取 1 和 3。D(X) 等于多少？",
      "options": {
        "A": "1",
        "B": "2",
        "C": "4",
        "D": "5"
      },
      "correct_option": "A",
      "hint_text": "先算 E(X)，再看两个可能取值距平均值多远。",
      "explanation": "E(X)=2，两个取值各偏离均值 1，故平均平方偏差 D(X)=1。"
    },
    {
      "code": "prob-35",
      "topic": "probability_basics",
      "knowledge_point": "expectation_variance",
      "difficulty_level": 2,
      "stem": "已知 E(X)=2，D(X)=4，则 E(X²) 等于多少？",
      "options": {
        "A": "6",
        "B": "8",
        "C": "4",
        "D": "16"
      },
      "correct_option": "B",
      "hint_text": "使用 D(X)=E(X²)−[E(X)]²。",
      "explanation": "由方差公式 E(X²)=D(X)+[E(X)]²=4+2²=8。"
    },
    {
      "code": "prob-36",
      "topic": "probability_basics",
      "knowledge_point": "expectation_variance",
      "difficulty_level": 2,
      "stem": "随机变量 X 以 0.25 的概率取 1，以 0.75 的概率取 0。D(2X+3) 等于多少？",
      "options": {
        "A": "0.1875",
        "B": "0.375",
        "C": "1",
        "D": "0.75"
      },
      "correct_option": "D",
      "hint_text": "先用 X²=X 求 D(X)，再应用方差缩放性质。",
      "explanation": "D(X)=0.25−0.25²=0.1875，而 D(2X+3)=4D(X)=0.75。"
    }
  ];
  for (const fields of bank) {
    const question = new Record(questions);
    for (const key of Object.keys(fields)) question.set(key, fields[key]);
    app.save(question);
  }
});
