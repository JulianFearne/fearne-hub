import { Component } from 'react'
import Button from './ds/Button.jsx'
import Message from './Message.jsx'

// Catches a page that crashes, so the header and tabs stay put and there's a
// way out. Give it a `key` that changes with the page to clear it on moving on.
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Page crashed:', error, info?.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <Message
        icon="alert-triangle"
        title="Something went wrong"
        body="This page hit a problem. Anything already saved is safe."
      >
        <Button icon="rotate-ccw" onClick={() => window.location.reload()}>
          Try again
        </Button>
        <Button as="a" href="/" variant="quiet" icon="house">
          Go home
        </Button>
      </Message>
    )
  }
}
