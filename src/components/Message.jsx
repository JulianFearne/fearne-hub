import Icon from './ds/Icon.jsx'

// A whole-page message: page not found, something broke, no signal.
export default function Message({ icon = 'info', title, body, children }) {
  return (
    <div className="fh-empty" role="status">
      <span className="fh-empty__mark">
        <Icon name={icon} size={22} />
      </span>
      <p className="fh-empty__title">{title}</p>
      {body && <p className="fh-empty__body">{body}</p>}
      {children && <div className="fh-message__actions">{children}</div>}
    </div>
  )
}
