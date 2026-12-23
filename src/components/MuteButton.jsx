import { useSyncExternalStore } from 'react'
import IconButton from './ds/IconButton.jsx'
import { isMuted, onMuteChange, play, setMuted } from '../lib/sound'

// The speaker in every game's header.
export default function MuteButton() {
  const muted = useSyncExternalStore(onMuteChange, isMuted)
  return (
    <IconButton
      icon={muted ? 'volume-x' : 'volume-2'}
      label={muted ? 'Turn sounds on' : 'Turn sounds off'}
      onClick={() => {
        setMuted(!muted)
        play('tap')
      }}
    />
  )
}
