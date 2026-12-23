import { Link } from 'react-router-dom'
import Button from '../components/ds/Button.jsx'
import Message from '../components/Message.jsx'

export default function NotFound() {
  return (
    <Message icon="search-x" title="Page not found" body="That link doesn't lead anywhere in the hub. It may be old or mistyped.">
      <Button as={Link} to="/" icon="house">
        Go home
      </Button>
    </Message>
  )
}
