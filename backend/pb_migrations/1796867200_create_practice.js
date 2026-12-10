migrate((app) => {
  const points = ['classical_prob', 'conditional_prob', 'independence', 'expectation_variance'];
  const choices = ['A', 'B', 'C', 'D'];
  const modes = ['collect_only', 'cold_start', 'model_active'];
  const created = { name: 'created', type: 'autodate', onCreate: true };

  const questions = new Collection({
    type: 'base',
    name: 'questions',
    fields: [
      { name: 'code', type: 'text', required: true },
      { name: 'topic', type: 'text', required: true },
      { name: 'knowledge_point', type: 'select', required: true, values: points, maxSelect: 1 },
      { name: 'difficulty_level', type: 'number', required: true, min: 1, max: 2, onlyInt: true },
      { name: 'stem', type: 'text', required: true },
      { name: 'options', type: 'json', required: true, maxSize: 20000 },
      { name: 'correct_option', type: 'select', required: true, values: choices, maxSelect: 1 },
      { name: 'hint_text', type: 'text', required: true },
      { name: 'explanation', type: 'text', required: true },
      created,
    ],
    indexes: ['CREATE UNIQUE INDEX idx_questions_code ON questions (code)'],
  });
  app.save(questions);

  const sessions = new Collection({
    type: 'base',
    name: 'sessions',
    fields: [
      { name: 'user_id', type: 'text', required: true },
      { name: 'topic', type: 'text', required: true },
      { name: 'mode', type: 'select', required: true, values: modes, maxSelect: 1 },
      { name: 'limit_count', type: 'number', required: true, min: 1, onlyInt: true },
      { name: 'started_at', type: 'date', required: true },
      { name: 'ended_at', type: 'date' },
      { name: 'pending', type: 'json', maxSize: 100000 },
      { name: 'is_test', type: 'bool' },
      created,
    ],
    indexes: ["CREATE UNIQUE INDEX idx_sessions_open ON sessions (user_id, topic) WHERE ended_at = ''"],
  });
  app.save(sessions);

  app.save(new Collection({
    type: 'base',
    name: 'attempts',
    fields: [
      { name: 'session_id', type: 'relation', required: true, collectionId: sessions.id, maxSelect: 1 },
      { name: 'question_id', type: 'relation', required: true, collectionId: questions.id, maxSelect: 1 },
      { name: 'user_id', type: 'text', required: true },
      { name: 'knowledge_point', type: 'select', required: true, values: points, maxSelect: 1 },
      { name: 'difficulty_level', type: 'number', required: true, min: 1, max: 2, onlyInt: true },
      { name: 'step_index', type: 'number', required: true, min: 1, onlyInt: true },
      { name: 'selected_option', type: 'select', required: true, values: choices, maxSelect: 1 },
      { name: 'is_correct', type: 'bool' },
      { name: 'response_time_ms', type: 'number', min: 0, onlyInt: true },
      { name: 'used_hint', type: 'bool' },
      { name: 'option_change_count', type: 'number', min: 0, onlyInt: true },
      { name: 'has_prediction', type: 'bool' },
      { name: 'predicted_prob', type: 'number', min: 0, max: 1 },
      { name: 'decision_reason', type: 'text', required: true },
      { name: 'mode', type: 'select', required: true, values: modes, maxSelect: 1 },
      { name: 'feedback', type: 'json', required: true, maxSize: 20000 },
      { name: 'is_test', type: 'bool' },
      created,
    ],
    indexes: [
      'CREATE UNIQUE INDEX idx_attempts_step ON attempts (session_id, step_index)',
      'CREATE UNIQUE INDEX idx_attempts_question ON attempts (session_id, question_id)',
      'CREATE INDEX idx_attempts_history ON attempts (user_id, created)',
    ],
  }));

  const users = app.findCollectionByNameOrId('users');
  users.createRule = null;
  users.updateRule = null;
  users.deleteRule = null;
  app.save(users);
});
