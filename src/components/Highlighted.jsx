export function Highlighted({ text, phrase, active }) {
  if (!active || !phrase) return text;
  const index = text.indexOf(phrase);
  if (index < 0) return text;
  return (
    <>
      {text.slice(0, index)}
      <mark>{phrase}</mark>
      {text.slice(index + phrase.length)}
    </>
  );
}
