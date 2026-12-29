export default function Steps({ items, compact = false }) {
  return (
    <ol className={compact ? 'flow' : 'steps'}>
      {items.map(({ title, text }, index) => (
        <li key={title} className={compact ? undefined : 'step'}>
          <small>{String(index + 1).padStart(2, '0')}</small>
          {compact ? (
            title
          ) : (
            <>
              <h2>{title}</h2>
              <p>{text}</p>
            </>
          )}
        </li>
      ))}
    </ol>
  )
}
