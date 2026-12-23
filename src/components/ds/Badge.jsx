export default function Badge({ tone, className = '', children, ...rest }) {
  const classes = ['fh-badge', tone ? `fh-badge--${tone}` : '', className].filter(Boolean).join(' ')
  return (
    <span className={classes} {...rest}>
      {children}
    </span>
  )
}
