migrate((app) => {
  const questions = app.findCollectionByNameOrId('questions');
  questions.fields.add(new BoolField({ name: 'is_sample' }));
  app.save(questions);

  for (let index = 1; index <= 12; index++) {
    const code = `prob-${String(index).padStart(2, '0')}`;
    const sample = app.findFirstRecordByFilter('questions', 'code = {:code}', { code });
    sample.set('is_sample', true);
    app.save(sample);
  }
});
