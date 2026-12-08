import {Component, type ReactNode} from 'react'

type Props = {children: ReactNode; onError?: ReactNode}
type State = {error: Error | null}

export class ErrorBoundary extends Component<Props, State> {
  public constructor(props: Props) {
    super(props)
    this.state = {error: null}
  }

  public static getDerivedStateFromError(error: Error): State {
    // Update state so the next render shows the fallback UI.
    return {error}
  }

  public render(): ReactNode {
    const {error} = this.state
    if (!error) return this.props.children
    if (this.props.onError) return this.props.onError
    return <code>Something went wrong. {error.message}</code>
  }
}
