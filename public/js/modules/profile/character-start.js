// Keep partial answers useful without filling in the character for the visitor.
export function characterSnackSeed(answers) {
  return [
    ['Snack', answers.snack],
    ['Texture or flavor', answers.sensation],
    ['Found', answers.place],
  ].flatMap(([label, value]) => {
    const answer = String(value || '').trim();
    return answer ? [`${label}: ${answer}`] : [];
  }).join(' · ');
}

// A guided answer is an edit to one field, not a replacement character.
export function applyCharacterAnswers(profile, answers) {
  const header = { ...profile.header };
  const changed = [];
  for (const field of ['name', 'role', 'tagline']) {
    const value = String(answers[field] || '').trim();
    if (!value) continue;
    header[field] = value;
    changed.push(field);
  }
  return { profile: { ...profile, header }, changed };
}
