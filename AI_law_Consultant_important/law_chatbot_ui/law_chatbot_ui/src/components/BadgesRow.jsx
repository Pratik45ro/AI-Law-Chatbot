const items = [
  'Ask Your Legal Query',
  'Be Specific',
  "It's Free!",
]

function BadgesRow() {
  return (
    <ul className="badges">
      {items.map((label, idx) => (
        <li key={idx} className="badge-item">
          <span className="badge-icon">●</span>
          <span>{label}</span>
        </li>
      ))}
    </ul>
  )
}

export default BadgesRow

